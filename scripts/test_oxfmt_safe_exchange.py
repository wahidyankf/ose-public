# Copyright (c) 2026 wahidyankf
"""Tests for the formatter copyback primitives in oxfmt_safe_exchange.py."""

import contextlib
import copy
import errno
import importlib.util
import io
import json
import os
import re
import runpy
import stat
import sys
import tempfile
import types
import unittest
from pathlib import Path
from typing import TYPE_CHECKING, Any
from unittest import mock

if TYPE_CHECKING:
    from collections.abc import Generator

EXCHANGE_PATH = Path(__file__).with_name("oxfmt_safe_exchange.py")
spec = importlib.util.spec_from_file_location("exchange", EXCHANGE_PATH)
if spec is None or spec.loader is None:
    msg = "the exchange module must load"
    raise AssertionError(msg)
exchange = importlib.util.module_from_spec(spec)
spec.loader.exec_module(exchange)

# The call counts at which the fake exchanges fail or change the tree.
SECOND_CALL = 2
THIRD_CALL = 3
FOURTH_CALL = 4


def expect_equal(actual: object, expected: object) -> None:
    """Fail the running test unless the two values are equal; unlike assert, this check survives python -O."""
    if actual != expected:
        detail = f"{actual!r} != {expected!r}"
        raise AssertionError(detail)


def expect_true(condition: object) -> None:
    """Fail the running test unless the condition is true; unlike assert, this check survives python -O."""
    if not condition:
        detail = f"condition is false: {condition!r}"
        raise AssertionError(detail)


class RaisedError:
    """Hold the exception that an expect_raises block caught, so the test can read its text."""

    def __init__(self) -> None:
        """Start with no exception caught."""
        self.exception: BaseException | None = None


@contextlib.contextmanager
def expect_raises(exception_type: type[BaseException], pattern: str = "") -> Generator[RaisedError]:
    """Fail unless the block raises the exception type, with text that matches the pattern when one is given."""
    holder = RaisedError()
    try:
        yield holder
    except exception_type as error:
        holder.exception = error
        if pattern and re.search(pattern, str(error)) is None:
            detail = f"{error!s} does not match {pattern}"
            raise AssertionError(detail) from error
        return
    detail = f"{exception_type.__name__} was not raised"
    raise AssertionError(detail)


FILE_MODE = 0o644


def descriptor_pair(fd: int) -> tuple[int, int]:
    """Return the device and inode of an open descriptor, as the copyback records them."""
    info = os.fstat(fd)
    return info.st_dev, info.st_ino


def run_main(text: str) -> BaseException | None:
    """Run the entry point in-process over the manifest text, so coverage measures it; return what it raised."""
    with mock.patch.object(sys, "stdin", io.StringIO(text)):
        try:
            exchange.main()
        except (OSError, RuntimeError, ValueError, KeyError, TypeError) as error:
            return error
    return None


def mutated_manifests(good: dict[str, Any], record: dict[str, Any]) -> list[dict[str, Any]]:
    """Return copies of a valid manifest, each carrying one unsafe change."""
    bad: list[dict[str, Any]] = []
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
    return bad


class ExchangeTests(unittest.TestCase):
    """Exercise the formatter copyback against real files, races, and failing exchanges."""

    def test_cli_rejects_replaced_root_and_mirror(self) -> None:
        """Cli rejects replaced root and mirror."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (mirror / "a").write_bytes(b"formatted")
            record = exchange.capture(root, "a", b"formatted")
            manifest: dict[str, Any] = {
                "root": str(root),
                "mirror": str(mirror),
                "records": [
                    {
                        "path": "a",
                        "changed": True,
                        "root": list(map(str, record["root"])),
                        "parent": list(map(str, record["parent"])),
                        "original": [str(value) for value in record["original"][:3]] + [record["original"][3]],
                    }
                ],
            }
            moved = base / "moved"
            root.rename(moved)
            root.mkdir()
            (root / "a").write_bytes(b"replacement")

            expect_true(run_main(json.dumps(manifest)) is not None)
            expect_equal((root / "a").read_bytes(), b"replacement")
            expect_equal((moved / "a").read_bytes(), b"original")
            mirror.rename(base / "mirror-moved")
            mirror.symlink_to(base / "mirror-moved", target_is_directory=True)
            expect_true(run_main(json.dumps(manifest)) is not None)
            expect_equal((root / "a").read_bytes(), b"replacement")

    def test_cli_formats_under_restrictive_umask(self) -> None:
        """Cli formats under restrictive umask."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (root / "a").chmod(0o644)
            (mirror / "a").write_bytes(b"formatted")
            record = exchange.capture(root, "a", b"formatted")
            manifest: dict[str, Any] = {
                "root": str(root),
                "mirror": str(mirror),
                "records": [
                    {
                        "path": "a",
                        "changed": True,
                        "root": list(map(str, record["root"])),
                        "parent": list(map(str, record["parent"])),
                        "original": [str(value) for value in record["original"][:3]] + [record["original"][3]],
                    }
                ],
            }
            previous = os.umask(0o077)
            try:
                error = run_main(json.dumps(manifest))
            finally:
                os.umask(previous)
            expect_true(error is None)
            expect_equal((root / "a").read_bytes(), b"formatted")
            expect_equal((root / "a").stat().st_mode & 0o777, 0o644)

    def test_intervening_edit_preserved_with_original_in_recovery(self) -> None:
        """Intervening edit preserved with original in recovery."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    (root / "a").write_bytes(b"concurrent")
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError, "Recovery required"):
                exchange.apply(root, records, exchange_call=fail)
            expect_equal((root / "a").read_bytes(), b"concurrent")
            expect_equal((root / "b").read_bytes(), b"b")
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"a")

    def test_cli_rejects_invalid_manifest_and_mirror_symlink(self) -> None:
        """Cli rejects invalid manifest and mirror symlink."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root, mirror = base / "root", base / "mirror"
            root.mkdir()
            mirror.mkdir()
            (root / "a").write_bytes(b"original")
            (mirror / "a").symlink_to(root / "a")
            record = exchange.capture(root, "a", b"formatted")
            original = [str(value) for value in record["original"][:3]] + [record["original"][3]]
            manifest: dict[str, Any] = {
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
                expect_true(run_main(json.dumps(value)) is not None)
                expect_equal((root / "a").read_bytes(), b"original")
                expect_equal(list(root.glob(".oxfmt-*")), [])

    def test_failed_second_exchange_restores_mode_and_no_scratch(self) -> None:
        """Failed second exchange restores mode and no scratch."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
                (root / name).chmod(0o644)
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                exchange.native_exchange(parent, name, scratch, candidate)

            old = os.umask(0o077)
            try:
                with expect_raises(OSError):
                    exchange.apply(root, records, exchange_call=fail)
            finally:
                os.umask(old)
            expect_equal((root / "a").read_bytes(), b"a")
            expect_equal((root / "a").stat().st_mode & 0o777, 0o644)
            expect_equal(sorted(path.name for path in root.iterdir()), ["a", "b"])

    def test_failed_rollback_retains_original_and_reports_recovery(self) -> None:
        """Failed rollback retains original and reports recovery."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls >= SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError, "Recovery required"):
                exchange.apply(root, records, exchange_call=fail)
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"a")
            expect_equal((root / "b").read_bytes(), b"b")

    def test_manifest_schema_rejects_unsafe_values(self) -> None:
        """Manifest schema rejects unsafe values."""
        record: dict[str, Any] = {
            "root": ["1", "2"],
            "parent": ["1", "3"],
            "original": ["1", "4", "33188", "a" * 64],
            "path": "a.json",
            "changed": True,
        }
        good: dict[str, Any] = {"root": "/source", "mirror": "/mirror", "records": [record]}
        exchange.validate_manifest(good)
        bad: list[dict[str, Any]] = []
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
        bad.extend(mutated_manifests(good, record))
        for candidate in bad:
            with self.subTest(candidate=candidate), expect_raises(ValueError):
                exchange.validate_manifest(candidate)

    def test_success_and_mode_under_restrictive_umask(self) -> None:
        """Success and mode under restrictive umask."""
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
            expect_equal(source.read_bytes(), b"formatted")
            expect_equal(source.stat().st_mode & 0o777, 0o644)

    def test_directory_substitution_is_restored(self) -> None:
        """Directory substitution is restored."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.mkdir()
                    (source / "data").write_bytes(b"user data")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_equal((source / "data").read_bytes(), b"user data")

    def test_failure_rolls_back_prior_file(self) -> None:
        """Failure rolls back prior file."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def fail_second(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(OSError):
                exchange.apply(root, records, exchange_call=fail_second)
            expect_equal((root / "a").read_bytes(), b"a")
            expect_equal((root / "b").read_bytes(), b"b")

    def test_second_writer_during_compensation_preserves_both(self) -> None:
        """Second writer during compensation preserves both."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                source.unlink()
                source.write_bytes(b"first" if calls == 1 else b"second")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_equal(source.read_bytes(), b"first")
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"second")

    def test_symlink_substitution_is_restored(self) -> None:
        """Symlink substitution is restored."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            sentinel = root / "sentinel"
            source.write_bytes(b"original")
            sentinel.write_bytes(b"sentinel")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.symlink_to(sentinel)
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_true(source.is_symlink())
            expect_equal(sentinel.read_bytes(), b"sentinel")

    def test_directory_during_rollback_is_restored_and_original_retained(self) -> None:
        """Directory during rollback is restored and original retained."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                if calls == THIRD_CALL:
                    (root / "a").unlink()
                    (root / "a").mkdir()
                    (root / "a" / "data").write_bytes(b"user data")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_equal((root / "a" / "data").read_bytes(), b"user data")
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"a")

    def test_regular_file_substitution_is_restored(self) -> None:
        """Regular file substitution is restored."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == 1:
                    source.unlink()
                    source.write_bytes(b"concurrent")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_equal(source.read_bytes(), b"concurrent")
            expect_equal(list(root.glob(".oxfmt-*")), [])

    def test_second_writer_during_rollback_preserves_all_entries(self) -> None:
        """Second writer during rollback preserves all entries."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                if calls in (THIRD_CALL, FOURTH_CALL):
                    (root / "a").unlink()
                    (root / "a").write_bytes(b"first" if calls == THIRD_CALL else b"second")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_equal((root / "a").read_bytes(), b"first")
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"second")

    def test_pending_file_change_rolls_back_first(self) -> None:
        """Pending file change rolls back first."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                exchange.native_exchange(parent, name, scratch, candidate)
                if calls == 1:
                    (root / "b").write_bytes(b"concurrent")

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_equal((root / "a").read_bytes(), b"a")
            expect_equal((root / "b").read_bytes(), b"concurrent")

    def test_replaced_root_is_rejected(self) -> None:
        """Replaced root is rejected."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            root.rename(base / "old")
            root.mkdir()
            (root / "source").write_bytes(b"replacement")
            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record])
            expect_equal((root / "source").read_bytes(), b"replacement")

    def test_exchange_failure_cleans_owned_scratch(self) -> None:
        """Exchange failure cleans owned scratch."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")

            def unsupported(_parent: int, _name: str, _scratch: int, _candidate: str) -> None:
                raise OSError(errno.EIO, os.strerror(errno.EIO))

            with expect_raises(OSError):
                exchange.apply(root, [record], exchange_call=unsupported)
            expect_equal(source.read_bytes(), b"original")
            expect_equal(list(root.glob(".oxfmt-*")), [])

    def test_symlink_parent_is_rejected(self) -> None:
        """Symlink parent is rejected."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parent = root / "parent"
            parent.mkdir()
            (parent / "source").write_bytes(b"original")
            record = exchange.capture(root, "parent/source", b"formatted")
            parent.rename(root / "old")
            parent.symlink_to(root / "old", target_is_directory=True)
            with expect_raises(OSError):
                exchange.apply(root, [record])
            expect_equal((root / "old" / "source").read_bytes(), b"original")

    def test_cleanup_failure_after_first_cleanup_reports_remaining_original(self) -> None:
        """Cleanup failure after first cleanup reports remaining original."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            original_remove = exchange.remove_known
            calls = 0

            def fail_second(*args: object) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                return original_remove(*args)

            with (
                mock.patch.object(exchange, "remove_known", side_effect=fail_second),
                expect_raises(exchange.ConflictError) as raised,
            ):
                exchange.apply(root, records)
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 1)
            expect_equal(retained[0].read_bytes(), b"b")
            expect_true((str(retained[0].relative_to(root))) in (str(raised.exception)))

    def test_symlink_during_rollback_is_restored(self) -> None:
        """Symlink during rollback is restored."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b", "sentinel"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                if calls == THIRD_CALL:
                    (root / "a").unlink()
                    (root / "a").symlink_to(root / "sentinel")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_true((root / "a").is_symlink())
            expect_equal((root / "sentinel").read_bytes(), b"sentinel")
            expect_equal(next(root.glob(".oxfmt-*/result")).read_bytes(), b"a")

    def test_parent_changed_before_rollback_is_not_followed(self) -> None:
        """Parent changed before rollback is not followed."""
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

            def race(parent_fd: int, name: str, scratch: int, candidate: str) -> None:
                nonlocal calls
                calls += 1
                if calls == SECOND_CALL:
                    parent.rename(root / "old")
                    parent.symlink_to(root / "old", target_is_directory=True)
                    raise OSError(errno.EIO, os.strerror(errno.EIO))
                exchange.native_exchange(parent_fd, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_equal((root / "old" / "a").read_bytes(), b"new")
            expect_equal(next((root / "old").glob(".oxfmt-*/result")).read_bytes(), b"a")

    def test_missing_destination_during_exchange_is_not_recreated(self) -> None:
        """Missing destination during exchange is not recreated."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                source.unlink()
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(OSError):
                exchange.apply(root, [record], exchange_call=race)
            expect_true(not (source.exists()))
            expect_equal(list(root.glob(".oxfmt-*")), [])

    def test_open_descriptor_modification_of_retained_original_is_detected(self) -> None:
        """Open descriptor modification of retained original is detected."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")
            with source.open("r+b") as writer:

                def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                    exchange.native_exchange(parent, name, scratch, candidate)
                    writer.seek(0)
                    writer.write(b"modified")
                    writer.flush()

                with expect_raises(exchange.ConflictError):
                    exchange.apply(root, [record], exchange_call=race)
            expect_equal(source.read_bytes(), b"modified")

    def test_all_originals_verified_before_any_cleanup(self) -> None:
        """All originals verified before any cleanup."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).write_bytes(name.encode())
            records = [exchange.capture(root, name, b"new") for name in ("a", "b")]
            calls = 0
            with (root / "a").open("r+b") as writer:

                def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                    nonlocal calls
                    calls += 1
                    exchange.native_exchange(parent, name, scratch, candidate)
                    if calls == SECOND_CALL:
                        writer.seek(0)
                        writer.write(b"changed")
                        writer.flush()

                with expect_raises(exchange.ConflictError):
                    exchange.apply(root, records, exchange_call=race)
            retained = list(root.glob(".oxfmt-*/result"))
            expect_equal(len(retained), 2)
            expect_equal({entry.read_bytes() for entry in retained}, {b"b", b"changed"})

    def test_root_relocated_during_exchange_is_refused(self) -> None:
        """Root relocated during exchange is refused."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"new")

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                root.rename(base / "moved")
                root.mkdir()
                (root / "source").write_bytes(b"replacement")
                exchange.native_exchange(parent, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_equal((root / "source").read_bytes(), b"replacement")
            expect_equal((base / "moved" / "source").read_bytes(), b"original")

    def test_parent_relocated_during_exchange_is_refused(self) -> None:
        """Parent relocated during exchange is refused."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            parent = root / "parent"
            parent.mkdir()
            (parent / "source").write_bytes(b"original")
            record = exchange.capture(root, "parent/source", b"new")

            def race(parent_fd: int, name: str, scratch: int, candidate: str) -> None:
                parent.rename(root / "moved")
                parent.mkdir()
                (parent / "source").write_bytes(b"replacement")
                exchange.native_exchange(parent_fd, name, scratch, candidate)

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, [record], exchange_call=race)
            expect_equal((parent / "source").read_bytes(), b"replacement")
            expect_equal((root / "moved" / "source").read_bytes(), b"original")

    def test_root_relocation_during_cleanup_reports_conflict(self) -> None:
        """Root relocation during cleanup reports conflict."""
        with tempfile.TemporaryDirectory() as directory:
            base = Path(directory)
            root = base / "root"
            root.mkdir()
            (root / "source").write_bytes(b"original")
            record = exchange.capture(root, "source", b"formatted")
            original_remove = exchange.remove_known

            def move_root(*args: object) -> None:
                root.rename(base / "moved")
                root.mkdir()
                (root / "source").write_bytes(b"replacement")
                original_remove(*args)

            with (
                mock.patch.object(exchange, "remove_known", side_effect=move_root),
                expect_raises(exchange.ConflictError),
            ):
                exchange.apply(root, [record])
            expect_equal((root / "source").read_bytes(), b"replacement")
            expect_equal((base / "moved" / "source").read_bytes(), b"formatted")

    def test_other_parent_relocation_is_caught_before_cleanup(self) -> None:
        """Other parent relocation is caught before cleanup."""
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for name in ("a", "b"):
                (root / name).mkdir()
                (root / name / "source").write_bytes(name.encode())
            records = [
                exchange.capture(root, "a/source", b"formatted"),
                exchange.capture(root, "b/source", None),
            ]

            def race(parent: int, name: str, scratch: int, candidate: str) -> None:
                exchange.native_exchange(parent, name, scratch, candidate)
                (root / "b").rename(root / "moved")
                (root / "b").mkdir()
                (root / "b" / "source").write_bytes(b"replacement")

            with expect_raises(exchange.ConflictError):
                exchange.apply(root, records, exchange_call=race)
            expect_equal((root / "b" / "source").read_bytes(), b"replacement")
            expect_equal((root / "moved" / "source").read_bytes(), b"b")
            expect_equal(next((root / "a").glob(".oxfmt-*/result")).read_bytes(), b"a")


class PrimitiveTests(unittest.TestCase):
    """Exercise the copyback primitives' refusal paths directly, on small real trees."""

    def setUp(self) -> None:
        """Create a temporary root directory that the tests fill."""
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()

    def open_dir(self, path: Path) -> int:
        """Open a directory without following links, and close the descriptor when the test ends."""
        fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        self.addCleanup(os.close, fd)
        return fd

    def record_for(self, name: str, original: tuple[int, int, int, str], parent: int, root: int) -> dict[str, Any]:
        """Build a record for one name, with the identities of its root and its parent."""
        return {
            "path": name,
            "root": descriptor_pair(root),
            "parent": descriptor_pair(parent),
            "original": original,
            "result": None,
        }

    def test_native_exchange_refuses_an_unsupported_platform(self) -> None:
        """Refuse the exchange on a platform that has no atomic exchange call."""
        fd = self.open_dir(self.root)
        with mock.patch.object(sys, "platform", "win32"), expect_raises(OSError, "Unsupported exchange platform"):
            exchange.native_exchange(fd, "a", fd, "b")

    def test_identity_refuses_a_name_replaced_during_the_read(self) -> None:
        """Refuse a file whose name points at another entry once its bytes have been read."""
        (self.root / "a").write_bytes(b"x")
        fd = self.open_dir(self.root)
        other = types.SimpleNamespace(st_dev=0, st_ino=0, st_mode=stat.S_IFREG | FILE_MODE)
        with (
            mock.patch.object(exchange.os, "stat", return_value=other),
            expect_raises(exchange.ConflictError, "Input changed while reading"),
        ):
            exchange.identity(fd, "a")

    def test_open_parent_refuses_empty_absolute_and_dot_dot_paths(self) -> None:
        """Refuse a relative path that is empty, absolute, or names a parent directory."""
        fd = self.open_dir(self.root)
        for relative in ("", "/abs", "a/../b"):
            with self.subTest(relative=relative), expect_raises(exchange.ConflictError, "Invalid relative path"):
                exchange.open_parent(fd, relative)

    def test_entry_token_is_none_for_an_absent_name(self) -> None:
        """Report no token for a name that is not in the directory."""
        expect_equal(exchange.entry_token(self.open_dir(self.root), "missing"), None)

    def test_live_paths_refuse_an_unavailable_root(self) -> None:
        """Refuse a root path that cannot be opened."""
        fd = self.open_dir(self.root)
        with expect_raises(exchange.ConflictError, "Formatter root is unavailable"):
            exchange.check_live_paths(self.root / "missing", fd, [])

    def test_open_scratch_refuses_a_replaced_scratch_directory(self) -> None:
        """Refuse a scratch directory whose identity differs from the one that was created."""
        (self.root / ".oxfmt-s").mkdir()
        fd = self.open_dir(self.root)
        with expect_raises(exchange.ConflictError, "Scratch identity changed"):
            exchange.open_scratch(fd, {"scratch_name": ".oxfmt-s", "scratch_id": (0, 0)})

    def test_remove_known_refuses_an_unexpected_entry_and_a_moved_scratch(self) -> None:
        """Refuse a retained entry that is not the expected one, and a scratch directory that moved."""
        scratch_dir = self.root / ".oxfmt-r"
        scratch_dir.mkdir()
        (scratch_dir / "result").write_bytes(b"kept")
        parent = self.open_dir(self.root)
        scratch = self.open_dir(scratch_dir)
        item: dict[str, Any] = {
            "record": {"path": "a"},
            "scratch_name": ".oxfmt-r",
            "scratch_id": descriptor_pair(scratch),
        }
        with expect_raises(exchange.ConflictError, "Unexpected recovery entry"):
            exchange.remove_known(parent, scratch, item, (0, 0, 0, "x"))
        expected = exchange.safe_identity(scratch, "result")
        item["scratch_id"] = (0, 0)
        with expect_raises(exchange.ConflictError, "Scratch path changed"):
            exchange.remove_known(parent, scratch, item, expected)
        expect_true(scratch_dir.is_dir())

    def test_compensate_leaves_a_name_that_no_longer_holds_the_install(self) -> None:
        """Leave the live name alone when it no longer holds what this copyback installed."""
        (self.root / "a").write_bytes(b"live")
        (self.root / ".oxfmt-c").mkdir()
        calls: list[object] = []

        def record_call(*args: object) -> None:
            calls.append(args)

        parent = self.open_dir(self.root)
        scratch = self.open_dir(self.root / ".oxfmt-c")
        expect_true(
            exchange.compensate(exchange.Target(parent, "a", scratch), (0, 0, 0, "x"), None, record_call) is False
        )
        expect_equal(calls, [])

    def test_restore_moved_path_acts_only_on_the_expected_pair(self) -> None:
        """Swap back only when the live name holds the installed file and the scratch holds the original."""
        a_path = self.root / "a"
        a_path.write_bytes(b"orig")
        root_fd = self.open_dir(self.root)
        original = exchange.identity(root_fd, "a")
        scratch_dir = self.root / ".oxfmt-r"
        scratch_dir.mkdir()
        a_path.rename(scratch_dir / "result")
        a_path.write_bytes(b"new")
        installed = exchange.identity(root_fd, "a")
        scratch = self.open_dir(scratch_dir)
        record = self.record_for("a", original, root_fd, root_fd)
        item: dict[str, Any] = {"record": record, "scratch_name": ".oxfmt-r", "scratch_id": descriptor_pair(scratch)}
        item["installed"] = (0, 0, 0, "x")
        slot = exchange.Slot(self.root, root_fd, record, item, exchange.native_exchange, root_fd, "a")
        exchange.restore_moved_path(slot, scratch)
        expect_equal(a_path.read_bytes(), b"new")
        item["installed"] = installed
        with mock.patch.object(exchange, "native_exchange"):
            exchange.restore_moved_path(slot, scratch)
        expect_true(slot.resolved is False)
        expect_equal((scratch_dir / "result").read_bytes(), b"orig")

    def test_discard_candidate_removes_only_what_it_can_prove(self) -> None:
        """Remove a candidate that matches its token, an empty scratch, and keep a scratch with an unknown entry."""
        root_fd = self.open_dir(self.root)
        matching = self.root / ".oxfmt-m"
        matching.mkdir()
        (matching / "result").write_bytes(b"candidate")
        result_stat = (matching / "result").stat()
        token = (result_stat.st_dev, result_stat.st_ino, result_stat.st_mode)
        empty = self.root / ".oxfmt-e"
        empty.mkdir()
        stray = self.root / ".oxfmt-x"
        stray.mkdir()
        (stray / "stray").write_bytes(b"unknown")
        cases: tuple[tuple[str, dict[str, Any], Path, str | None], ...] = (
            (".oxfmt-m", {"candidate_token": token}, matching, None),
            (".oxfmt-e", {}, empty, None),
            (".oxfmt-x", {}, stray, "Incomplete candidate retained"),
        )
        for name, extra, directory, message in cases:
            with self.subTest(name=name):
                item: dict[str, Any] = {"record": {"path": "a"}, "scratch_name": name, **extra}
                slot = exchange.Slot(self.root, root_fd, {"path": "a"}, item, exchange.native_exchange, root_fd, "a")
                scratch = self.open_dir(directory)
                if message is None:
                    exchange.discard_candidate(slot, scratch)
                    expect_true(not directory.exists())
                else:
                    with expect_raises(exchange.ConflictError, message):
                        exchange.discard_candidate(slot, scratch)
                    expect_true(directory.is_dir())

    def test_unwind_reports_a_failed_cleanup(self) -> None:
        """Report the recovery location when cleaning up a failed candidate fails."""
        root_fd = self.open_dir(self.root)
        scratch = self.open_dir(self.root)
        item: dict[str, Any] = {"record": {"path": "a"}, "scratch_name": ".oxfmt-u"}
        slot = exchange.Slot(self.root, root_fd, {"path": "a"}, item, exchange.native_exchange, root_fd, "a")
        slot.scratch = scratch
        with (
            mock.patch.object(exchange, "discard_candidate", side_effect=OSError(errno.EIO, "failed")),
            expect_raises(exchange.ConflictError, "Cleanup failed; recovery:"),
        ):
            exchange.unwind_slot(slot, [], RuntimeError("exchange failed"))

    def test_check_originals_refuses_a_changed_input(self) -> None:
        """Refuse a file whose bytes changed after the batch captured it."""
        (self.root / "a").write_bytes(b"before")
        record = exchange.capture(self.root, "a", b"after")
        (self.root / "a").write_bytes(b"changed-content")
        with expect_raises(exchange.ConflictError, "Formatter input changed"):
            exchange.check_originals(self.open_dir(self.root), [record])

    def test_manifest_refuses_a_non_object_and_malformed_identities(self) -> None:
        """Refuse a manifest that is not an object, and an identity that is not a list of the right length."""
        with expect_raises(ValueError, "Invalid formatter manifest"):
            exchange.validate_manifest([])
        record: dict[str, Any] = {
            "root": ["1", "2"],
            "parent": ["1", "3"],
            "original": ["1", "4", "33188", "a" * 64],
            "path": "a.json",
            "changed": True,
        }
        for field, value in (("root", ["1"]), ("parent", "13")):
            with self.subTest(field=field):
                bad = dict(record, **{field: value})
                with expect_raises(ValueError, "Invalid formatter identity"):
                    exchange.validate_manifest({"root": "/source", "mirror": "/mirror", "records": [bad]})

    def test_load_record_refuses_a_result_that_is_not_a_regular_file(self) -> None:
        """Refuse a formatted result that is a directory, and an entry with unexpected keys."""
        (self.root / "a").mkdir()
        mirror = self.open_dir(self.root)
        entry: dict[str, Any] = {
            "root": ["1", "2"],
            "parent": ["1", "3"],
            "original": ["1", "4", "33188", "a" * 64],
            "path": "a",
            "changed": True,
        }
        with expect_raises(ValueError, "Invalid formatter result"):
            exchange.load_record(mirror, entry)
        with expect_raises(ValueError, "Invalid formatter record"):
            exchange.load_record(mirror, {"path": "a"})

    def test_entry_point_refuses_an_invalid_manifest_when_run_as_a_program(self) -> None:
        """Run the module as the program, which reads the manifest from standard input and refuses it."""
        with (
            mock.patch.object(sys, "stdin", io.StringIO("[]")),
            expect_raises(ValueError, "Invalid formatter manifest"),
        ):
            runpy.run_path(str(EXCHANGE_PATH), run_name="__main__")


if __name__ == "__main__":
    unittest.main()
