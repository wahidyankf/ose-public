import copy
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

spec = importlib.util.spec_from_file_location(
    "exchange", Path(__file__).with_name("oxfmt-safe-exchange.py")
)
exchange = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exchange)


class ExchangeTests(unittest.TestCase):
    def test_cli_rejects_replaced_root_and_mirror(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (mirror / "a").write_bytes(b"formatted")
            record = exchange.capture(root, "a", b"formatted")
            manifest = {
                "root": str(root),
                "mirror": str(mirror),
                "records": [
                    {
                        "path": "a",
                        "changed": True,
                        "root": list(map(str, record["root"])),
                        "parent": list(map(str, record["parent"])),
                        "original": [str(value) for value in record["original"][:3]]
                        + [record["original"][3]],
                    }
                ],
            }
            moved = base / "moved"
            root.rename(moved)
            root.mkdir()
            (root / "a").write_bytes(b"replacement")

            def run():
                return subprocess.run(
                    [sys.executable, "-I", "-B", str(Path(exchange.__file__))],
                    input=json.dumps(manifest),
                    text=True,
                    capture_output=True,
                    check=False,
                )

            self.assertNotEqual(run().returncode, 0)
            self.assertEqual((root / "a").read_bytes(), b"replacement")
            self.assertEqual((moved / "a").read_bytes(), b"original")
            mirror.rename(base / "mirror-moved")
            mirror.symlink_to(base / "mirror-moved", target_is_directory=True)
            self.assertNotEqual(run().returncode, 0)
            self.assertEqual((root / "a").read_bytes(), b"replacement")

    def test_cli_formats_under_restrictive_umask(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (root / "a").chmod(0o644)
            (mirror / "a").write_bytes(b"formatted")
            record = exchange.capture(root, "a", b"formatted")
            manifest = {
                "root": str(root),
                "mirror": str(mirror),
                "records": [
                    {
                        "path": "a",
                        "changed": True,
                        "root": list(map(str, record["root"])),
                        "parent": list(map(str, record["parent"])),
                        "original": [str(value) for value in record["original"][:3]]
                        + [record["original"][3]],
                    }
                ],
            }
            previous = os.umask(0o077)
            try:
                result = subprocess.run(
                    [sys.executable, "-I", "-B", str(Path(exchange.__file__))],
                    input=json.dumps(manifest),
                    text=True,
                    capture_output=True,
                    check=False,
                )
            finally:
                os.umask(previous)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual((root / "a").read_bytes(), b"formatted")
            self.assertEqual((root / "a").stat().st_mode & 0o777, 0o644)

    def test_intervening_edit_preserved_with_original_in_recovery(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    (root / "a").write_bytes(b"concurrent")
                    raise OSError("injected failure")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaisesRegex(exchange.Conflict, "Recovery required"):
                exchange.apply(root, records, exchange_call=fail)
            self.assertEqual((root / "a").read_bytes(), b"concurrent")
            self.assertEqual((root / "b").read_bytes(), b"b")
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"a")

    def test_cli_rejects_invalid_manifest_and_mirror_symlink(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (mirror / "a").symlink_to(root / "a")
            record = exchange.capture(root, "a", b"formatted")
            original = [str(value) for value in record["original"][:3]] + [
                record["original"][3]
            ]
            manifest = {
                "root": str(root),
                "mirror": str(mirror),
                "records": [
                    {
                        "path": "a",
                        "changed": True,
                        "root": list(map(str, record["root"])),
                        "parent": list(map(str, record["parent"])),
                        "original": original,
                    }
                ],
            }
            for value in (
                manifest,
                {
                    "root": str(root),
                    "mirror": str(mirror),
                    "records": [dict(manifest["records"][0], path="../escape")],
                },
            ):
                result = subprocess.run(
                    [sys.executable, "-I", "-B", str(Path(exchange.__file__))],
                    input=json.dumps(value),
                    text=True,
                    capture_output=True,
                    check=False,
                )
                self.assertNotEqual(result.returncode, 0)
                self.assertEqual((root / "a").read_bytes(), b"original")
                self.assertEqual(list(root.glob(".oxfmt-*")), [])

    def test_failed_second_exchange_restores_mode_and_no_scratch(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
                (root / name).chmod(0o644)
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("forward failure")
                exchange.native_exchange(parent, name, scratch, candidate)

            old = os.umask(0o077)
            try:
                with self.assertRaises(OSError):
                    exchange.apply(root, records, exchange_call=fail)
            finally:
                os.umask(old)
            self.assertEqual((root / "a").read_bytes(), b"a")
            self.assertEqual((root / "a").stat().st_mode & 0o777, 0o644)
            self.assertEqual(sorted(path.name for path in root.iterdir()), ["a", "b"])

    def test_failed_rollback_retains_original_and_reports_recovery(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls >= 2:
                    raise OSError("injected failure")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaisesRegex(exchange.Conflict, "Recovery required"):
                exchange.apply(root, records, exchange_call=fail)
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"a")
            self.assertEqual((root / "b").read_bytes(), b"b")

    def test_manifest_schema_rejects_unsafe_values(self):
        record = {
            "root": ["1", "2"],
            "parent": ["1", "3"],
            "original": ["1", "4", "33188", "a" * 64],
            "path": "a.json",
            "changed": True,
        }
        good = {"root": "/source", "mirror": "/mirror", "records": [record]}
        exchange.validate_manifest(good)
        bad = []
        for path in ("../escape", "/absolute", "a/../b", "a//b", "a/./b", ""):
            candidate = copy.deepcopy(good)
            candidate["records"][0]["path"] = path
            bad.append(candidate)
        for value in ("-1", "1.0", "1e3", "", 5):
            candidate = copy.deepcopy(good)
            candidate["records"][0]["original"][0] = value
            bad.append(candidate)
        for value in ("A" * 64, "a" * 63, "z" * 64):
            candidate = copy.deepcopy(good)
            candidate["records"][0]["original"][3] = value
            bad.append(candidate)
        for mutation in (
            "duplicate",
            "same-root",
            "relative-root",
            "mode",
            "changed",
            "extra",
        ):
            candidate = copy.deepcopy(good)
            if mutation == "duplicate":
                candidate["records"].append(copy.deepcopy(record))
            if mutation == "same-root":
                candidate["mirror"] = candidate["root"]
            if mutation == "relative-root":
                candidate["root"] = "relative"
            if mutation == "mode":
                candidate["records"][0]["original"][2] = "999999"
            if mutation == "changed":
                candidate["records"][0]["changed"] = 1
            if mutation == "extra":
                candidate["records"][0]["command"] = "ignored"
            bad.append(candidate)
        for candidate in bad:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                exchange.validate_manifest(candidate)

    def test_success_and_mode_under_restrictive_umask(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            source.chmod(0o644)
            record = exchange.capture(root, "source", b"formatted")
            old = os.umask(0o077)
            try:
                exchange.apply(root, [record])
            finally:
                os.umask(old)
            self.assertEqual(source.read_bytes(), b"formatted")
            self.assertEqual(source.stat().st_mode & 0o777, 0o644)

    def test_directory_substitution_is_restored(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.mkdir()
                    (source / "data").write_bytes(b"user data")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertEqual((source / "data").read_bytes(), b"user data")

    def test_failure_rolls_back_prior_file(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail_second(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("injected")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(OSError):
                exchange.apply(root, records, exchange_call=fail_second)
            self.assertEqual((root / "a").read_bytes(), b"a")
            self.assertEqual((root / "b").read_bytes(), b"b")

    def test_second_writer_during_compensation_preserves_both(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                source.unlink()
                source.write_bytes(b"first" if calls == 1 else b"second")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertEqual(source.read_bytes(), b"first")
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"second")

    def test_symlink_substitution_is_restored(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            sentinel = root / "sentinel"
            source.write_bytes(b"original")
            sentinel.write_bytes(b"sentinel")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.symlink_to(sentinel)
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertTrue(source.is_symlink())
            self.assertEqual(sentinel.read_bytes(), b"sentinel")

    def test_directory_during_rollback_is_restored_and_original_retained(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("second write failed")
                if calls == 3:
                    (root / "a").unlink()
                    (root / "a").mkdir()
                    (root / "a" / "data").write_bytes(b"user data")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertEqual((root / "a" / "data").read_bytes(), b"user data")
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"a")

    def test_regular_file_substitution_is_restored(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.write_bytes(b"concurrent")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertEqual(source.read_bytes(), b"concurrent")
            self.assertEqual(list(root.glob(".oxfmt-*")), [])

    def test_second_writer_during_rollback_preserves_all_entries(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("second write failed")
                if calls in (3, 4):
                    (root / "a").unlink()
                    (root / "a").write_bytes(b"first" if calls == 3 else b"second")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertEqual((root / "a").read_bytes(), b"first")
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"second")

    def test_pending_file_change_rolls_back_first(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                exchange.native_exchange(parent, name, scratch, candidate)
                if calls == 1:
                    (root / "b").write_bytes(b"concurrent")

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertEqual((root / "a").read_bytes(), b"a")
            self.assertEqual((root / "b").read_bytes(), b"concurrent")

    def test_replaced_root_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            root.rename(base / "old")
            root.mkdir()
            (root / "source").write_bytes(b"replacement")
            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record])
            self.assertEqual((root / "source").read_bytes(), b"replacement")

    def test_exchange_failure_cleans_owned_scratch(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")

            def unsupported(parent, name, scratch, candidate):
                raise OSError("unsupported")

            with self.assertRaises(OSError):
                exchange.apply(root, [record], exchange_call=unsupported)
            self.assertEqual(source.read_bytes(), b"original")
            self.assertEqual(list(root.glob(".oxfmt-*")), [])

    def test_symlink_parent_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parent = root / "parent"
            parent.mkdir()
            (parent / "source").write_bytes(b"original")
            record = exchange.capture(root, "parent/source", b"formatted")
            parent.rename(root / "old")
            parent.symlink_to(root / "old", target_is_directory=True)
            with self.assertRaises(OSError):
                exchange.apply(root, [record])
            self.assertEqual((root / "old" / "source").read_bytes(), b"original")

    def test_cleanup_failure_after_first_cleanup_reports_remaining_original(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            original_remove = exchange.remove_known
            calls = 0

            def fail_second(*args):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("cleanup failed")
                return original_remove(*args)

            with (
                mock.patch.object(exchange, "remove_known", side_effect=fail_second),
                self.assertRaises(exchange.Conflict) as raised,
            ):
                exchange.apply(root, records)
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 1)
            self.assertEqual(retained[0].read_bytes(), b"b")
            self.assertIn(str(retained[0].relative_to(root)), str(raised.exception))

    def test_symlink_during_rollback_is_restored(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b", "sentinel"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("second write failed")
                if calls == 3:
                    (root / "a").unlink()
                    (root / "a").symlink_to(root / "sentinel")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertTrue((root / "a").is_symlink())
            self.assertEqual((root / "sentinel").read_bytes(), b"sentinel")
            self.assertEqual(next(root.glob(".oxfmt-*/result")).read_bytes(), b"a")

    def test_parent_changed_before_rollback_is_not_followed(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parent = root / "parent"
            parent.mkdir()
            (parent / "a").write_bytes(b"a")
            (root / "b").write_bytes(b"b")
            records = [
                exchange.capture(root, "parent/a", b"new"),
                exchange.capture(root, "b", b"new"),
            ]
            calls = 0

            def race(parent_fd, name, scratch, candidate):
                nonlocal calls
                calls += 1
                if calls == 2:
                    parent.rename(root / "old")
                    parent.symlink_to(root / "old", target_is_directory=True)
                    raise OSError("second write failed")
                exchange.native_exchange(parent_fd, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertEqual((root / "old" / "a").read_bytes(), b"new")
            self.assertEqual(
                next((root / "old").glob(".oxfmt-*/result")).read_bytes(), b"a"
            )

    def test_missing_destination_during_exchange_is_not_recreated(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")

            def race(parent, name, scratch, candidate):
                source.unlink()
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(OSError):
                exchange.apply(root, [record], exchange_call=race)
            self.assertFalse(source.exists())
            self.assertEqual(list(root.glob(".oxfmt-*")), [])

    def test_open_descriptor_modification_of_retained_original_is_detected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")
            with source.open("r+b") as writer:

                def race(parent, name, scratch, candidate):
                    exchange.native_exchange(parent, name, scratch, candidate)
                    writer.seek(0)
                    writer.write(b"modified")
                    writer.flush()

                with self.assertRaises(exchange.Conflict):
                    exchange.apply(root, [record], exchange_call=race)
            self.assertEqual(source.read_bytes(), b"modified")

    def test_all_originals_verified_before_any_cleanup(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0
            with (root / "a").open("r+b") as writer:

                def race(parent, name, scratch, candidate):
                    nonlocal calls
                    calls += 1
                    exchange.native_exchange(parent, name, scratch, candidate)
                    if calls == 2:
                        writer.seek(0)
                        writer.write(b"changed")
                        writer.flush()

                with self.assertRaises(exchange.Conflict):
                    exchange.apply(root, records, exchange_call=race)
            retained = list(root.glob(".oxfmt-*/result"))
            self.assertEqual(len(retained), 2)
            self.assertEqual(
                {entry.read_bytes() for entry in retained}, {b"b", b"changed"}
            )

    def test_root_relocated_during_exchange_is_refused(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")

            def race(parent, name, scratch, candidate):
                root.rename(base / "moved")
                root.mkdir()
                (root / "source").write_bytes(b"replacement")
                exchange.native_exchange(parent, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertEqual((root / "source").read_bytes(), b"replacement")
            self.assertEqual((base / "moved" / "source").read_bytes(), b"original")

    def test_parent_relocated_during_exchange_is_refused(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parent = root / "parent"
            parent.mkdir()
            (parent / "source").write_bytes(b"original")
            record = exchange.capture(root, "parent/source", b"new")

            def race(parent_fd, name, scratch, candidate):
                parent.rename(root / "moved")
                parent.mkdir()
                (parent / "source").write_bytes(b"replacement")
                exchange.native_exchange(parent_fd, name, scratch, candidate)

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, [record], exchange_call=race)
            self.assertEqual((parent / "source").read_bytes(), b"replacement")
            self.assertEqual((root / "moved" / "source").read_bytes(), b"original")

    def test_root_relocation_during_cleanup_reports_conflict(self):
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            original_remove = exchange.remove_known

            def move_root(*args):
                root.rename(base / "moved")
                root.mkdir()
                (root / "source").write_bytes(b"replacement")
                original_remove(*args)

            with (
                mock.patch.object(exchange, "remove_known", side_effect=move_root),
                self.assertRaises(exchange.Conflict),
            ):
                exchange.apply(root, [record])
            self.assertEqual((root / "source").read_bytes(), b"replacement")
            self.assertEqual((base / "moved" / "source").read_bytes(), b"formatted")

    def test_other_parent_relocation_is_caught_before_cleanup(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).mkdir()
                (root / name / "source").write_bytes(name.encode())
            records = [
                exchange.capture(root, "a/source", b"formatted"),
                exchange.capture(root, "b/source", None),
            ]

            def race(parent, name, scratch, candidate):
                exchange.native_exchange(parent, name, scratch, candidate)
                (root / "b").rename(root / "moved")
                (root / "b").mkdir()
                (root / "b" / "source").write_bytes(b"replacement")

            with self.assertRaises(exchange.Conflict):
                exchange.apply(root, records, exchange_call=race)
            self.assertEqual((root / "b" / "source").read_bytes(), b"replacement")
            self.assertEqual((root / "moved" / "source").read_bytes(), b"b")
            self.assertEqual(
                next((root / "a").glob(".oxfmt-*/result")).read_bytes(), b"a"
            )


if __name__ == "__main__":
    unittest.main()
