"""Descriptor-based formatter copyback primitives, called by oxfmt-safe-apply.mjs."""

import ctypes
import hashlib
import os
import stat
import sys
import uuid
from pathlib import Path


class Conflict(RuntimeError):
    pass


def native_exchange(parent, name, scratch, candidate):
    libc = ctypes.CDLL(None, use_errno=True)
    symbol = "renameatx_np" if sys.platform == "darwin" else "renameat2"
    if sys.platform != "darwin" and not sys.platform.startswith("linux"):
        raise OSError("Unsupported exchange platform")
    operation = getattr(libc, symbol)
    operation.argtypes = [
        ctypes.c_int,
        ctypes.c_char_p,
        ctypes.c_int,
        ctypes.c_char_p,
        ctypes.c_uint,
    ]
    operation.restype = ctypes.c_int
    if operation(parent, os.fsencode(name), scratch, os.fsencode(candidate), 2) != 0:
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code))


def identity(fd, name):
    file_fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    try:
        before = os.fstat(file_fd)
        if not stat.S_ISREG(before.st_mode):
            raise Conflict("Input is not a regular file")
        digest = hashlib.sha256()
        while True:
            block = os.read(file_fd, 65536)
            if not block:
                break
            digest.update(block)
        after = os.fstat(file_fd)
        entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
        value = (before.st_dev, before.st_ino, before.st_mode, digest.hexdigest())
        if (
            after.st_dev,
            after.st_ino,
            after.st_mode,
            after.st_size,
            after.st_mtime_ns,
        ) != (
            before.st_dev,
            before.st_ino,
            before.st_mode,
            before.st_size,
            before.st_mtime_ns,
        ) or (entry.st_dev, entry.st_ino, entry.st_mode) != value[:3]:
            raise Conflict("Input changed while reading")
        return value
    finally:
        os.close(file_fd)


def open_parent(root_fd, relative):
    parts = Path(relative).parts
    if not parts or any(part in (".", "..", "/") for part in parts):
        raise Conflict("Invalid relative path")
    fd = os.dup(root_fd)
    try:
        for part in parts[:-1]:
            child = os.open(
                part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd
            )
            os.close(fd)
            fd = child
        return fd, parts[-1]
    except BaseException:
        os.close(fd)
        raise


def capture(root, relative, result):
    root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        parent, name = open_parent(root_fd, relative)
        try:
            return {
                "path": relative,
                "original": identity(parent, name),
                "result": result,
                "parent": (os.fstat(parent).st_dev, os.fstat(parent).st_ino),
                "root": (os.fstat(root_fd).st_dev, os.fstat(root_fd).st_ino),
            }
        finally:
            os.close(parent)
    finally:
        os.close(root_fd)


def descriptor_identity(fd):
    info = os.fstat(fd)
    return info.st_dev, info.st_ino


def safe_identity(fd, name):
    try:
        return identity(fd, name)
    except (OSError, Conflict):
        return None


def entry_token(fd, name):
    try:
        entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
        return entry.st_dev, entry.st_ino, entry.st_mode
    except OSError:
        return None


def checked_parent(root_fd, record):
    if descriptor_identity(root_fd) != record["root"]:
        raise Conflict("Root identity changed: " + record["path"])
    parent, name = open_parent(root_fd, record["path"])
    if descriptor_identity(parent) != record["parent"]:
        os.close(parent)
        raise Conflict("Parent identity changed: " + record["path"])
    return parent, name


def check_live_paths(root, root_fd, records):
    try:
        current = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    except OSError as error:
        raise Conflict("Formatter root is unavailable") from error
    try:
        if descriptor_identity(current) != descriptor_identity(root_fd):
            raise Conflict("Formatter root moved")
        for record in records:
            parent, _ = checked_parent(current, record)
            os.close(parent)
    finally:
        os.close(current)


def open_scratch(parent, item):
    fd = os.open(
        item["scratch_name"],
        os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW,
        dir_fd=parent,
    )
    if descriptor_identity(fd) != item["scratch_id"]:
        os.close(fd)
        raise Conflict("Scratch identity changed")
    return fd


def recovery(item):
    return str(Path(item["record"]["path"]).parent / item["scratch_name"] / "result")


def remove_known(parent, scratch, item, expected):
    if safe_identity(scratch, "result") != expected:
        raise Conflict("Unexpected recovery entry: " + recovery(item))
    os.unlink("result", dir_fd=scratch)
    entry = os.stat(item["scratch_name"], dir_fd=parent, follow_symlinks=False)
    if (entry.st_dev, entry.st_ino) != item["scratch_id"]:
        raise Conflict("Scratch path changed: " + recovery(item))
    os.rmdir(item["scratch_name"], dir_fd=parent)


def compensate(parent, name, scratch, expected_live, expected_displaced, exchange_call):
    if safe_identity(parent, name) != expected_live:
        return False
    exchange_call(parent, name, scratch, "result")
    return (
        safe_identity(scratch, "result") == expected_live
        and entry_token(parent, name) == expected_displaced
        and expected_displaced is not None
    )


def rollback(root_fd, item, exchange_call):
    record = item["record"]
    parent, name = checked_parent(root_fd, record)
    try:
        scratch = open_scratch(parent, item)
        try:
            if (
                safe_identity(parent, name) != item["installed"]
                or safe_identity(scratch, "result") != record["original"]
            ):
                raise Conflict("Rollback inputs changed")
            exchange_call(parent, name, scratch, "result")
            if safe_identity(scratch, "result") != item["installed"]:
                # Preserve the displaced entry and restore it only while our original remains live.
                displaced = entry_token(scratch, "result")
                compensate(
                    parent, name, scratch, record["original"], displaced, exchange_call
                )
                raise Conflict("Concurrent rollback change")
            remove_known(parent, scratch, item, item["installed"])
        finally:
            os.close(scratch)
    finally:
        os.close(parent)


def apply(root, records, exchange_call=native_exchange):
    root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    journal = []
    try:
        check_live_paths(root, root_fd, records)
        for record in records:
            parent, name = checked_parent(root_fd, record)
            try:
                if identity(parent, name) != record["original"]:
                    raise Conflict("Formatter input changed: " + record["path"])
            finally:
                os.close(parent)
        try:
            for record in records:
                if record["result"] is None:
                    continue
                check_live_paths(root, root_fd, [record])
                parent, name = checked_parent(root_fd, record)
                item = {"record": record, "scratch_name": ".oxfmt-" + uuid.uuid4().hex}
                scratch = None
                exchanged = False
                resolved = False
                try:
                    if identity(parent, name) != record["original"]:
                        raise Conflict("Formatter input changed: " + record["path"])
                    os.mkdir(item["scratch_name"], 0o700, dir_fd=parent)
                    scratch = os.open(
                        item["scratch_name"],
                        os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW,
                        dir_fd=parent,
                    )
                    item["scratch_id"] = descriptor_identity(scratch)
                    output = os.open(
                        "result",
                        os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                        0o600,
                        dir_fd=scratch,
                    )
                    candidate_stat = os.fstat(output)
                    item["candidate_token"] = (
                        candidate_stat.st_dev,
                        candidate_stat.st_ino,
                        candidate_stat.st_mode,
                    )
                    with os.fdopen(output, "wb") as stream:
                        stream.write(record["result"])
                        stream.flush()
                        os.fchmod(stream.fileno(), stat.S_IMODE(record["original"][2]))
                    item["installed"] = identity(scratch, "result")
                    exchange_call(parent, name, scratch, "result")
                    exchanged = True
                    try:
                        check_live_paths(root, root_fd, [record])
                    except (OSError, Conflict) as error:
                        if (
                            safe_identity(parent, name) == item["installed"]
                            and safe_identity(scratch, "result") == record["original"]
                        ):
                            native_exchange(parent, name, scratch, "result")
                            if safe_identity(scratch, "result") == item["installed"]:
                                remove_known(parent, scratch, item, item["installed"])
                                resolved = True
                        raise Conflict(
                            "Formatter path moved; recovery location may have moved"
                        ) from error
                    displaced = safe_identity(scratch, "result")
                    if displaced != record["original"]:
                        if compensate(
                            parent,
                            name,
                            scratch,
                            item["installed"],
                            entry_token(scratch, "result"),
                            exchange_call,
                        ):
                            remove_known(parent, scratch, item, item["installed"])
                            resolved = True
                        else:
                            raise Conflict(
                                "Concurrent change; recovery: " + recovery(item)
                            )
                        raise Conflict("Formatter input changed: " + record["path"])
                    journal.append(item)
                except BaseException as error:
                    if exchanged and not resolved and item not in journal:
                        raise Conflict(
                            "Formatter conflict; recovery: " + recovery(item)
                        ) from error
                    if scratch is not None and not exchanged:
                        try:
                            if "installed" in item:
                                remove_known(parent, scratch, item, item["installed"])
                            elif (
                                entry_token(scratch, "result")
                                == item.get("candidate_token")
                                and item.get("candidate_token") is not None
                            ):
                                os.unlink("result", dir_fd=scratch)
                                os.rmdir(item["scratch_name"], dir_fd=parent)
                            elif not os.listdir(scratch):
                                os.rmdir(item["scratch_name"], dir_fd=parent)
                            else:
                                raise Conflict("Incomplete candidate retained")
                        except (OSError, Conflict) as cleanup_error:
                            raise Conflict(
                                "Cleanup failed; recovery: " + recovery(item)
                            ) from cleanup_error
                    raise
                finally:
                    if scratch is not None:
                        os.close(scratch)
                    os.close(parent)
        except BaseException as error:
            failures = []
            for item in reversed(journal):
                try:
                    rollback(root_fd, item, exchange_call)
                except (OSError, Conflict):
                    failures.append(recovery(item))
            if failures:
                raise Conflict("Recovery required: " + ", ".join(failures)) from error
            raise
        # Keep every original until the entire batch has been checked.
        try:
            check_live_paths(root, root_fd, records)
            for item in journal:
                parent, name = checked_parent(root_fd, item["record"])
                try:
                    scratch = open_scratch(parent, item)
                    try:
                        if identity(scratch, "result") != item["record"]["original"]:
                            raise Conflict("Original changed")
                    finally:
                        os.close(scratch)
                finally:
                    os.close(parent)
        except (OSError, Conflict) as error:
            retained = ", ".join(recovery(entry) for entry in journal)
            raise Conflict(
                "Original verification failed; recovery: " + retained
            ) from error

        for index, item in enumerate(journal):
            cleaned = False
            try:
                check_live_paths(root, root_fd, [item["record"]])
                parent, name = checked_parent(root_fd, item["record"])
                try:
                    scratch = open_scratch(parent, item)
                    try:
                        remove_known(parent, scratch, item, item["record"]["original"])
                        cleaned = True
                        check_live_paths(root, root_fd, [item["record"]])
                    finally:
                        os.close(scratch)
                finally:
                    os.close(parent)
            except (OSError, Conflict) as error:
                retained = ", ".join(
                    recovery(entry) for entry in journal[index + int(cleaned) :]
                )
                raise Conflict(
                    "Cleanup or path verification failed; remaining recovery entries: "
                    + (retained or "none")
                ) from error
        # The exchange cannot prevent a later actor from moving the checkout after this check.
        check_live_paths(root, root_fd, records)
    finally:
        os.close(root_fd)


def validate_manifest(manifest):
    import re

    if not isinstance(manifest, dict) or set(manifest) != {"root", "mirror", "records"}:
        raise ValueError("Invalid formatter manifest")
    root, mirror, entries = manifest["root"], manifest["mirror"], manifest["records"]
    if any(
        not isinstance(value, str)
        or not os.path.isabs(value)
        or os.path.normpath(value) != value
        for value in (root, mirror)
    ):
        raise ValueError("Invalid formatter root")
    if root == mirror or not isinstance(entries, list):
        raise ValueError("Invalid formatter roots or records")
    seen = set()
    for entry in entries:
        if not isinstance(entry, dict) or set(entry) != {
            "root",
            "parent",
            "original",
            "path",
            "changed",
        }:
            raise ValueError("Invalid formatter record")
        path = entry["path"]
        if (
            not isinstance(path, str)
            or not path
            or os.path.isabs(path)
            or "\0" in path
            or any(part in ("", ".", "..") for part in path.split("/"))
            or path in seen
        ):
            raise ValueError("Invalid formatter path")
        seen.add(path)
        for key, length in (("root", 2), ("parent", 2), ("original", 4)):
            value = entry[key]
            if (
                not isinstance(value, list)
                or len(value) != length
                or any(
                    not isinstance(item, str) or re.fullmatch(r"[0-9]+", item) is None
                    for item in value[: min(length, 3)]
                )
            ):
                raise ValueError("Invalid formatter identity")
        mode = int(entry["original"][2])
        digest = entry["original"][3]
        if (
            mode > 0o177777
            or not stat.S_ISREG(mode)
            or not isinstance(digest, str)
            or re.fullmatch(r"[0-9a-f]{64}", digest) is None
        ):
            raise ValueError("Invalid formatter original")
        if type(entry["changed"]) is not bool:
            raise ValueError("Invalid formatter change flag")


def main():
    import json
    import sys

    manifest = json.load(sys.stdin)
    validate_manifest(manifest)
    mirror = os.open(manifest["mirror"], os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    records = []
    try:
        for entry in manifest["records"]:
            if set(entry) != {"root", "parent", "original", "path", "changed"}:
                raise ValueError("Invalid formatter record")
            original = tuple(int(value) for value in entry["original"][:3]) + (
                entry["original"][3],
            )
            result = None
            if entry["changed"]:
                parent, name = open_parent(mirror, entry["path"])
                try:
                    fd = os.open(
                        name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent
                    )
                    try:
                        if not stat.S_ISREG(os.fstat(fd).st_mode):
                            raise ValueError("Invalid formatter result")
                        with os.fdopen(fd, "rb") as stream:
                            fd = -1
                            result = stream.read()
                    finally:
                        if fd != -1:
                            os.close(fd)
                finally:
                    os.close(parent)
            records.append(
                {
                    "path": entry["path"],
                    "root": tuple(map(int, entry["root"])),
                    "parent": tuple(map(int, entry["parent"])),
                    "original": original,
                    "result": result,
                }
            )
    finally:
        os.close(mirror)
    apply(manifest["root"], records)


if __name__ == "__main__":
    main()
