import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("retire-ci-node-npm.py")
WRAPPER_BODY = b"#!/bin/sh\necho stand-in launcher\n"


class Retirement(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.home = Path(self.temp.name).resolve()
        self.version = "24.24.0"
        self.config = self.home / ".mise.toml"
        self.write(self.config, '[tools]\nnode = "' + self.version + '"\n')
        self.image = self.home / ".local/share/mise/installs/node" / self.version
        self.directory(self.image / "bin")
        self.directory(self.image / "lib/node_modules/npm")
        self.directory(self.home / ".local/share/mise")
        self.write(self.image / "lib/node_modules/npm/package.json", '{"name":"npm"}')
        self.write(self.image / "bin/node", "#!/bin/sh\necho v24.24.0\n", 0o755)
        for name in ("npm", "npx"):
            (self.image / "bin" / name).symlink_to(
                "../lib/node_modules/npm/bin/" + name + "-cli.js"
            )
        self.mise = self.home / "mise"
        self.write_mise()
        self.env = dict(
            os.environ,
            HOME=str(self.home),
            TEST_IMAGE=str(self.image),
            PATH="/usr/bin:/bin",
        )
        self.env.pop("MISE_DATA_DIR", None)
        self.env.pop("XDG_DATA_HOME", None)

    def directory(self, path):
        """Create path and any missing parents, each pinned to 0755 so the process umask cannot widen them."""
        missing = []
        current = path
        while not current.exists():
            missing.append(current)
            current = current.parent
        for made in reversed(missing):
            made.mkdir()
            made.chmod(0o755)
        return path

    def write(self, path, text, mode=0o644):
        """Write a fixture file and pin its mode, so the process umask cannot widen it."""
        path.write_text(text)
        path.chmod(mode)

    def write_mise(self, reshim=":"):
        self.write(
            self.mise,
            '#!/bin/sh\ncase "$1" in\n'
            'ls) printf "%s\\n" "$TEST_SELECTION" ;;\n'
            'where) printf "%s\\n" "$TEST_IMAGE" ;;\n'
            "reshim) " + reshim + " ;;\n"
            "*) exit 1 ;;\nesac\n",
            0o755,
        )

    def selection(self):
        return {
            "version": self.version,
            "requested_version": self.version,
            "install_path": str(self.image),
            "source": {"type": "mise.toml", "path": str(self.config)},
            "installed": True,
            "active": True,
        }

    def run_script(self, selection=None, script=SCRIPT):
        env = dict(
            self.env,
            TEST_SELECTION=json.dumps(
                [self.selection()] if selection is None else selection
            ),
        )
        return subprocess.run(
            ["python3", "-I", "-B", str(script), str(self.mise)],
            cwd=self.home,
            env=env,
            capture_output=True,
            text=True,
        )

    def script_allowing(self, *digests):
        """A copy of the helper whose launcher allow-list holds only the given digests, since the real wrapper bodies are not available here."""
        text = SCRIPT.read_text()
        start = text.index("WRAPPERS = {")
        end = text.index("\n}\n", start) + 3
        allowed = "".join("    '" + digest + "',\n" for digest in digests)
        path = self.home / "retire-with-allow-list.py"
        path.write_text(text[:start] + "WRAPPERS = {\n" + allowed + "}\n" + text[end:])
        return path

    def test_removes_bundled_tools_and_is_idempotent(self):
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((self.image / "bin/npm").is_symlink())
        self.assertFalse((self.image / "bin/npx").is_symlink())
        self.assertTrue((self.image / "bin/node").is_file())
        self.assertEqual(self.run_script().returncode, 0)

    def test_repin_retires_only_the_selected_image(self):
        old_image = self.image
        self.version = "24.99.1"
        self.image = old_image.with_name(self.version)
        shutil.copytree(old_image, self.image, symlinks=True)
        self.write(
            self.image / "bin/node", "#!/bin/sh\necho v" + self.version + "\n", 0o755
        )
        self.write(self.config, '[tools]\nnode = "' + self.version + '"\n')
        self.env["TEST_IMAGE"] = str(self.image)
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((self.image / "bin/npm").is_symlink())
        self.assertFalse((self.image / "lib/node_modules/npm").exists())
        self.assertTrue((old_image / "bin/npm").is_symlink())
        self.assertTrue((old_image / "lib/node_modules/npm").is_dir())

    def test_selection_requires_one_exact_active_project_pin(self):
        selection = self.selection()
        for invalid in (
            [],
            [selection, selection],
            [dict(selection, requested_version="24")],
            [dict(selection, version="24", requested_version="24")],
            [dict(selection, installed=False)],
            [dict(selection, active=False)],
            [
                dict(
                    selection,
                    source={"type": "mise.toml", "path": str(self.home / "other.toml")},
                )
            ],
        ):
            with self.subTest(selection=invalid):
                self.assertNotEqual(self.run_script(invalid).returncode, 0)
                self.assertTrue((self.image / "bin/npm").is_symlink())
                self.assertTrue((self.image / "lib/node_modules/npm").is_dir())

    def test_selection_install_path_must_agree_with_where(self):
        self.assertNotEqual(
            self.run_script(
                [dict(self.selection(), install_path=str(self.home))]
            ).returncode,
            0,
        )
        self.assertTrue((self.image / "bin/npm").is_symlink())
        self.assertTrue((self.image / "lib/node_modules/npm").is_dir())

    def test_stale_owned_shims_are_removed_without_package(self):
        self.assertEqual(self.run_script().returncode, 0)
        shims = self.directory(self.image.parents[2] / "shims")
        for name in ("npm", "npx"):
            (shims / name).symlink_to(self.mise)
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((shims / "npm").is_symlink())
        self.assertFalse((shims / "npx").is_symlink())

    def test_foreign_shim_refuses_before_changes(self):
        shims = self.directory(self.image.parents[2] / "shims")
        (shims / "npm").symlink_to("/bin/sh")
        self.assertNotEqual(self.run_script().returncode, 0)
        self.assertTrue((self.image / "bin/npm").is_symlink())

    def test_group_writable_owned_image_is_repaired(self):
        self.image.chmod(0o775)
        self.assertEqual(self.run_script().returncode, 0)
        self.assertEqual(self.image.stat().st_mode & 0o022, 0)

    def test_foreign_launcher_is_refused_before_changes(self):
        (self.image / "bin/npm").unlink()
        self.write(self.image / "bin/npm", "foreign", 0o755)
        self.assertNotEqual(self.run_script().returncode, 0)
        self.assertTrue((self.image / "bin/npx").is_symlink())

    def test_listed_regular_file_launcher_is_retired(self):
        launcher = self.image / "bin/npm"
        launcher.unlink()
        self.write(launcher, WRAPPER_BODY.decode(), 0o755)
        digest = hashlib.sha256(WRAPPER_BODY).hexdigest()
        self.assertNotEqual(
            self.run_script().returncode,
            0,
            "the shipped allow-list must not hold this body",
        )
        self.assertTrue(launcher.is_file())
        result = self.run_script(script=self.script_allowing(digest))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(launcher.exists() or launcher.is_symlink())
        self.assertFalse((self.image / "bin/npx").is_symlink())
        self.assertFalse((self.image / "lib/node_modules/npm").exists())
        self.assertTrue((self.image / "bin/node").is_file())

    def test_non_object_package_manifest_is_refused_cleanly(self):
        manifest = self.image / "lib/node_modules/npm/package.json"
        for body in ("[]", '"npm"', "1", "null", "{"):
            with self.subTest(body=body):
                self.write(manifest, body)
                result = self.run_script()
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("npm retirement refused: ", result.stderr)
                self.assertNotIn("Traceback", result.stderr)
                self.assertTrue((self.image / "bin/npm").is_symlink())
                self.assertTrue((self.image / "lib/node_modules/npm").is_dir())
        self.write(manifest, '{"name":"npm"}')

    def test_external_image_is_refused(self):
        self.env["MISE_DATA_DIR"] = str(self.home / "other")
        self.assertNotEqual(self.run_script().returncode, 0)
        self.assertTrue((self.image / "bin/npx").is_symlink())

    def test_symlinked_data_ancestor_is_supported(self):
        alias = self.home / "ancestor-alias"
        alias.symlink_to(self.home / ".local", target_is_directory=True)
        self.env["MISE_DATA_DIR"] = str(alias / "share/mise")
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((self.image / "bin/npm").is_symlink())

    def test_custom_mise_data_directory_is_supported(self):
        old = self.home / ".local/share/mise"
        new = self.home / "custom-data"
        old.rename(new)
        self.image = new / "installs/node/24.24.0"
        self.env.update(MISE_DATA_DIR=str(new), TEST_IMAGE=str(self.image))
        shims = self.directory(new / "shims")
        (shims / "npm").symlink_to(self.mise)
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((shims / "npm").is_symlink())

    def test_foreign_shim_after_reshim_is_not_removed(self):
        shims = self.directory(self.image.parents[2] / "shims")
        self.write_mise('ln -s /bin/sh "$MISE_SHIMS/npm"')
        self.env["MISE_SHIMS"] = str(shims)
        self.assertNotEqual(self.run_script().returncode, 0)
        self.assertEqual(os.readlink(shims / "npm"), "/bin/sh")
        self.assertTrue((self.image / ".ci-npm-retirement-pending").is_dir())

    def test_xdg_data_directory_is_supported(self):
        old = self.home / ".local/share/mise"
        new = self.home / "xdg/mise"
        self.directory(new.parent)
        old.rename(new)
        self.image = new / "installs/node/24.24.0"
        self.env.update(XDG_DATA_HOME=str(new.parent), TEST_IMAGE=str(self.image))
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((self.image / "bin/npm").is_symlink())

    def test_failed_reshim_is_retried(self):
        self.write_mise("exit 9")
        self.assertNotEqual(self.run_script().returncode, 0)
        self.assertTrue((self.image / ".ci-npm-retirement-pending").is_dir())
        self.write_mise()
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse((self.image / ".ci-npm-retirement-pending").exists())

    def test_partial_quarantine_is_recovered(self):
        marker = self.image / ".ci-npm-retirement-pending"
        marker.mkdir(mode=0o700)
        (self.image / "lib/node_modules/npm").rename(marker / "npm")
        (marker / "npm/package.json").unlink()
        self.assertEqual(self.run_script().returncode, 0)
        self.assertFalse(marker.exists())


if __name__ == "__main__":
    unittest.main()
