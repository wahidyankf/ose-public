#!/usr/bin/env python3
"""Retire the bundled npm from the selected mise-managed CI Node image."""

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys

WRAPPERS = {
    "b5b9e4ea55578d78472243a8c65cf0d27264a226d4596ea7203379b42a167192",
    "0a6f43cb58b81269aad0d3eff77f68b5d06ea7c241c199a63bee8b0dd337effc",
}


def selected_node(mise):
    records = json.loads(
        subprocess.check_output([mise, "ls", "--current", "--json", "node"], text=True)
    )
    if (
        not isinstance(records, list)
        or len(records) != 1
        or not isinstance(records[0], dict)
    ):
        raise ValueError("one active Node selection required")
    record = records[0]
    version = record.get("version")
    if (
        not isinstance(version, str)
        or not re.fullmatch(
            r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)", version
        )
        or record.get("requested_version") != version
        or record.get("installed") is not True
        or record.get("active") is not True
    ):
        raise ValueError("exact installed Node selection required")
    source = record.get("source")
    if (
        not isinstance(source, dict)
        or source.get("type") != "mise.toml"
        or not isinstance(source.get("path"), str)
    ):
        raise ValueError("project mise configuration required")
    source_path = Path(source["path"])
    if not source_path.is_absolute() or source_path.resolve() != (
        Path.cwd() / ".mise.toml"
    ).resolve(strict=True):
        raise ValueError("unexpected Node selection source")
    if (
        not isinstance(record.get("install_path"), str)
        or not Path(record["install_path"]).is_absolute()
    ):
        raise ValueError("unexpected Node install path")
    return version, Path(record["install_path"])


def owned_directory(path):
    info = path.lstat()
    if (
        not stat.S_ISDIR(info.st_mode)
        or info.st_uid != os.getuid()
        or info.st_mode & 0o022
    ):
        raise ValueError("unsafe directory")


def repair_owned_mode(path, directory=False):
    info = path.lstat()
    valid_type = stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode)
    if (
        not valid_type
        or info.st_uid != os.getuid()
        or (not directory and info.st_nlink != 1)
    ):
        raise ValueError("unsafe permission repair target")
    if not info.st_mode & 0o022:
        return
    flags = os.O_RDONLY | os.O_NOFOLLOW | (os.O_DIRECTORY if directory else 0)
    fd = os.open(path, flags)
    try:
        current = os.fstat(fd)
        if (current.st_dev, current.st_ino, current.st_mode, current.st_uid) != (
            info.st_dev,
            info.st_ino,
            info.st_mode,
            info.st_uid,
        ):
            raise ValueError("permission repair target changed")
        os.fchmod(fd, stat.S_IMODE(info.st_mode) & ~0o022)
    finally:
        os.close(fd)


def inspect_shims(data, mise):
    root = data / "shims"
    if root.is_symlink():
        raise ValueError("unsafe shims directory")
    if not root.exists():
        return []
    owned_directory(root)
    executable = Path(mise).resolve(strict=True)
    info = executable.stat()
    if (
        not stat.S_ISREG(info.st_mode)
        or info.st_uid not in (0, os.getuid())
        or info.st_mode & 0o022
        or not os.access(executable, os.X_OK)
    ):
        raise ValueError("unsafe mise executable")
    found = []
    for name in ("npm", "npx"):
        path = root / name
        try:
            info = path.lstat()
        except FileNotFoundError:
            continue
        if (
            not stat.S_ISLNK(info.st_mode)
            or info.st_uid != os.getuid()
            or path.resolve(strict=True) != executable
        ):
            raise ValueError("unexpected mise shim")
        found.append(path)
    return found


def main():
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_absolute():
        raise ValueError("absolute mise executable required")
    home = Path(os.environ["HOME"])
    data = Path(
        os.environ.get("MISE_DATA_DIR")
        or (Path(os.environ.get("XDG_DATA_HOME") or home / ".local/share") / "mise")
    )
    if not home.is_absolute() or not data.is_absolute() or ".." in data.parts:
        raise ValueError("invalid mise data directory")
    data = data.parent.resolve(strict=True) / data.name
    version, install_path = selected_node(sys.argv[1])
    expected = data / "installs/node" / version
    selected = Path(
        subprocess.check_output([sys.argv[1], "where", "node"], text=True).strip()
    )
    if (
        install_path.resolve(strict=True) != expected
        or selected.resolve(strict=True) != expected
    ):
        raise ValueError("unexpected Node install path")
    current = data
    owned_directory(current)
    for part in ("installs", "node", version):
        current /= part
        if part == version:
            repair_owned_mode(current, directory=True)
        owned_directory(current)
    for part in ("bin", "lib", "lib/node_modules"):
        owned_directory(expected / part)
    node = expected / "bin/node"
    info = node.lstat()
    if (
        not stat.S_ISREG(info.st_mode)
        or info.st_uid != os.getuid()
        or info.st_mode & 0o022
    ):
        raise ValueError("unsafe Node binary")
    if (
        subprocess.check_output([str(node), "--version"], text=True).strip()
        != "v" + version
    ):
        raise ValueError("unexpected Node version")
    package = expected / "lib/node_modules/npm"
    marker = expected / ".ci-npm-retirement-pending"
    quarantine = marker / "npm"
    if marker.is_symlink():
        raise ValueError("unsafe marker")
    if marker.exists():
        owned_directory(marker)
        if stat.S_IMODE(marker.stat().st_mode) != 0o700 or any(
            p.name != "npm" for p in marker.iterdir()
        ):
            raise ValueError("unexpected marker contents")
    if quarantine.is_symlink():
        raise ValueError("unsafe quarantine")
    if quarantine.exists():
        owned_directory(quarantine)
        if package.exists() or package.is_symlink():
            raise ValueError("duplicate npm tree")
    if package.is_symlink():
        raise ValueError("unsafe package")
    if package.exists():
        owned_directory(package)
        metadata = package / "package.json"
        info = metadata.lstat()
        if (
            not stat.S_ISREG(info.st_mode)
            or info.st_uid != os.getuid()
            or info.st_mode & 0o022
        ):
            raise ValueError("unexpected npm package")
        manifest = json.loads(metadata.read_text())
        if not isinstance(manifest, dict) or manifest.get("name") != "npm":
            raise ValueError("unexpected npm package")
    shims = inspect_shims(data, sys.argv[1])
    launchers = []
    for name in ("npm", "npx"):
        path = expected / "bin" / name
        if path.is_symlink():
            if os.readlink(path) != "../lib/node_modules/npm/bin/" + name + "-cli.js":
                raise ValueError("unexpected launcher link")
        elif path.exists():
            info = path.lstat()
            if (
                name != "npm"
                or not stat.S_ISREG(info.st_mode)
                or info.st_uid != os.getuid()
                or info.st_nlink != 1
                or hashlib.sha256(path.read_bytes()).hexdigest() not in WRAPPERS
            ):
                raise ValueError("unexpected launcher")
            repair_owned_mode(path)
        else:
            continue
        launchers.append(path)
    if launchers or package.exists() or marker.exists() or shims:
        if not shutil.rmtree.avoids_symlink_attacks:
            raise ValueError("safe removal unavailable")
        marker.mkdir(mode=0o700, exist_ok=True)
        for launcher in launchers:
            launcher.unlink()
        if package.exists():
            os.rename(package, quarantine)
        if quarantine.exists():
            shutil.rmtree(quarantine)
        subprocess.run([sys.argv[1], "reshim"], check=True, timeout=60)
        for shim in inspect_shims(data, sys.argv[1]):
            shim.unlink()
        if inspect_shims(data, sys.argv[1]):
            raise ValueError("mise shims remain")
        marker.rmdir()
    print("bundled npm retired")


if __name__ == "__main__":
    try:
        main()
    except (
        OSError,
        ValueError,
        KeyError,
        subprocess.SubprocessError,
        json.JSONDecodeError,
    ) as error:
        print("npm retirement refused: " + str(error), file=sys.stderr)
        sys.exit(1)
