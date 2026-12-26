#!/usr/bin/env python3
# Copyright (c) 2026 wahidyankf
"""Descriptor-based formatter copyback primitives, called by oxfmt-safe-apply.mjs."""

import ctypes
import hashlib
import json
import os
import re
import stat
import sys
import uuid
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any, NamedTuple, NoReturn, cast

type Record = dict[str, Any]
type ExchangeCall = Callable[[int, str, int, str], None]
type PathLike = str | os.PathLike[str]

# The flag that makes renameat2 and renameatx_np swap two names instead of replacing one.
RENAME_EXCHANGE = 2
READ_BLOCK_BYTES = 65536
# A file identity holds the device, inode, and mode before its digest.
IDENTITY_FIELDS = 3
MAX_MODE = 0o177777
MOVED_MESSAGE = "Formatter path moved; recovery location may have moved"
MANIFEST_KEYS = frozenset({"root", "mirror", "records"})
RECORD_KEYS = frozenset({"root", "parent", "original", "path", "changed"})


class ConflictError(RuntimeError):
    """A path changed during the copyback, so the copyback stopped and kept the evidence it needs."""


def fail(message: str, cause: BaseException | None = None) -> NoReturn:
    """Raise a conflict error with the message, chained to the error that caused it when there is one."""
    error = ConflictError(message)
    if cause is None:
        raise error
    raise error from cause


def reject(reason: str) -> NoReturn:
    """Stop reading a manifest with a reason, which the entry point prints."""
    raise ValueError(reason)


def native_exchange(parent: int, name: str, scratch: int, candidate: str) -> None:
    """Swap two names in two directories with the platform's atomic exchange call."""
    libc = ctypes.CDLL(None, use_errno=True)
    symbol = "renameatx_np" if sys.platform == "darwin" else "renameat2"
    if sys.platform != "darwin" and not sys.platform.startswith("linux"):
        message = "Unsupported exchange platform"
        raise OSError(message)
    operation = getattr(libc, symbol)
    operation.argtypes = [
        ctypes.c_int,
        ctypes.c_char_p,
        ctypes.c_int,
        ctypes.c_char_p,
        ctypes.c_uint,
    ]
    operation.restype = ctypes.c_int
    if operation(parent, os.fsencode(name), scratch, os.fsencode(candidate), RENAME_EXCHANGE) != 0:
        code = ctypes.get_errno()
        raise OSError(code, os.strerror(code))


def identity(fd: int, name: str) -> tuple[int, int, int, str]:
    """Return the device, inode, mode, and SHA-256 digest of a regular file that does not change while read."""
    file_fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    try:
        before = os.fstat(file_fd)
        if not (stat.S_ISREG(before.st_mode)):
            fail("Input is not a regular file")
        digest = hashlib.sha256()
        while True:
            block = os.read(file_fd, READ_BLOCK_BYTES)
            if not block:
                break
            digest.update(block)
        after = os.fstat(file_fd)
        entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
        value = (before.st_dev, before.st_ino, before.st_mode, digest.hexdigest())
        stable = (after.st_dev, after.st_ino, after.st_mode, after.st_size, after.st_mtime_ns) == (
            before.st_dev,
            before.st_ino,
            before.st_mode,
            before.st_size,
            before.st_mtime_ns,
        )
        if stable and (entry.st_dev, entry.st_ino, entry.st_mode) != value[:IDENTITY_FIELDS]:
            fail("Input changed while reading")
        return value
    finally:
        os.close(file_fd)


def open_parent(root_fd: int, relative: str) -> tuple[int, str]:
    """Open the directory that holds a relative path, without following any symbolic link."""
    parts = Path(relative).parts
    if not parts or any(part in (".", "..", "/") for part in parts):
        fail("Invalid relative path")
    fd = os.dup(root_fd)
    try:
        for part in parts[:-1]:
            child = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd, parts[-1]
    except BaseException:
        os.close(fd)
        raise


def capture(root: PathLike, relative: str, result: bytes | None) -> Record:
    """Record the identity of a file, its directories, and the formatted bytes that will replace it."""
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


def descriptor_identity(fd: int) -> tuple[int, int]:
    """Return the device and inode of an open descriptor."""
    info = os.fstat(fd)
    return info.st_dev, info.st_ino


def safe_identity(fd: int, name: str) -> tuple[int, int, int, str] | None:
    """Return the identity of a named file, or None when it cannot be read as a regular file."""
    try:
        return identity(fd, name)
    except OSError, ConflictError:
        return None


def entry_token(fd: int, name: str) -> tuple[int, int, int] | None:
    """Return the device, inode, and mode of a directory entry without following it, or None when absent."""
    try:
        entry = os.stat(name, dir_fd=fd, follow_symlinks=False)
    except OSError:
        return None
    return entry.st_dev, entry.st_ino, entry.st_mode


class Target(NamedTuple):
    """The directory, the name in it, and the scratch directory that one exchange works on."""

    parent: int
    name: str
    scratch: int


def checked_parent(root_fd: int, record: Record) -> tuple[int, str]:
    """Open the parent of a recorded path after confirming the root and the parent are the ones recorded."""
    if descriptor_identity(root_fd) != record["root"]:
        fail(f"Root identity changed: {record['path']}")
    parent, name = open_parent(root_fd, record["path"])
    if descriptor_identity(parent) != record["parent"]:
        os.close(parent)
        fail(f"Parent identity changed: {record['path']}")
    return parent, name


def check_live_paths(root: PathLike, root_fd: int, records: Sequence[Record]) -> None:
    """Confirm that the root path still names the opened root and that every recorded parent is unchanged."""
    try:
        current = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    except OSError as error:
        fail("Formatter root is unavailable", error)
    try:
        if descriptor_identity(current) != descriptor_identity(root_fd):
            fail("Formatter root moved")
        for record in records:
            parent, _ = checked_parent(current, record)
            os.close(parent)
    finally:
        os.close(current)


def open_scratch(parent: int, item: Record) -> int:
    """Open the scratch directory of a journal item after confirming it is the one that was created."""
    fd = os.open(item["scratch_name"], os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    if descriptor_identity(fd) != item["scratch_id"]:
        os.close(fd)
        fail("Scratch identity changed")
    return fd


def recovery(item: Record) -> str:
    """Return the path where a retained original can be found by hand."""
    return str(Path(item["record"]["path"]).parent / item["scratch_name"] / "result")


def remove_known(parent: int, scratch: int, item: Record, expected: object) -> None:
    """Remove the retained entry and its scratch directory only when both are exactly the ones expected."""
    if safe_identity(scratch, "result") != expected:
        fail(f"Unexpected recovery entry: {recovery(item)}")
    os.unlink("result", dir_fd=scratch)
    entry = os.stat(item["scratch_name"], dir_fd=parent, follow_symlinks=False)
    if (entry.st_dev, entry.st_ino) != item["scratch_id"]:
        fail(f"Scratch path changed: {recovery(item)}")
    os.rmdir(item["scratch_name"], dir_fd=parent)


def compensate(target: Target, expected_live: object, expected_displaced: object, exchange_call: ExchangeCall) -> bool:
    """Swap back a displaced entry when the live name still holds what this copyback installed."""
    if safe_identity(target.parent, target.name) != expected_live:
        return False
    exchange_call(target.parent, target.name, target.scratch, "result")
    return (
        safe_identity(target.scratch, "result") == expected_live
        and entry_token(target.parent, target.name) == expected_displaced
        and expected_displaced is not None
    )


def rollback(root_fd: int, item: Record, exchange_call: ExchangeCall) -> None:
    """Put one original back in place, after confirming the installed and retained entries are the recorded ones."""
    record = item["record"]
    parent, name = checked_parent(root_fd, record)
    try:
        scratch = open_scratch(parent, item)
        try:
            if not (
                safe_identity(parent, name) == item["installed"]
                and safe_identity(scratch, "result") == record["original"]
            ):
                fail("Rollback inputs changed")
            exchange_call(parent, name, scratch, "result")
            restored = safe_identity(scratch, "result") == item["installed"]
            if not restored:
                # Preserve the displaced entry and restore it only while our original remains live.
                compensate(
                    Target(parent, name, scratch), record["original"], entry_token(scratch, "result"), exchange_call
                )
            if not (restored):
                fail("Concurrent rollback change")
            remove_known(parent, scratch, item, item["installed"])
        finally:
            os.close(scratch)
    finally:
        os.close(parent)


@dataclass
class Slot:
    """One record's exchange: the directories it works in, its journal item, and how far it got."""

    root: PathLike
    root_fd: int
    record: Record
    item: Record
    exchange_call: ExchangeCall
    parent: int
    name: str
    scratch: int | None = None
    exchanged: bool = False
    resolved: bool = False


def _stage_candidate(slot: Slot) -> int:
    """Write the formatted bytes into a fresh scratch directory and record the identities that prove them."""
    parent, record, item = slot.parent, slot.record, slot.item
    if identity(parent, slot.name) != record["original"]:
        fail(f"Formatter input changed: {record['path']}")
    os.mkdir(item["scratch_name"], 0o700, dir_fd=parent)
    scratch = os.open(item["scratch_name"], os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=parent)
    slot.scratch = scratch
    item["scratch_id"] = descriptor_identity(scratch)
    output = os.open("result", os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600, dir_fd=scratch)
    candidate_stat = os.fstat(output)
    item["candidate_token"] = (candidate_stat.st_dev, candidate_stat.st_ino, candidate_stat.st_mode)
    with os.fdopen(output, "wb") as stream:
        stream.write(record["result"])
        stream.flush()
        os.fchmod(stream.fileno(), stat.S_IMODE(record["original"][2]))
    item["installed"] = identity(scratch, "result")
    return scratch


def restore_moved_path(slot: Slot, scratch: int) -> None:
    """Swap the installed file back into the scratch directory when the checkout moved under it."""
    if (
        safe_identity(slot.parent, slot.name) == slot.item["installed"]
        and safe_identity(scratch, "result") == slot.record["original"]
    ):
        native_exchange(slot.parent, slot.name, scratch, "result")
        if safe_identity(scratch, "result") == slot.item["installed"]:
            remove_known(slot.parent, scratch, slot.item, slot.item["installed"])
            slot.resolved = True


def _confirm_exchange(slot: Slot, scratch: int) -> None:
    """Confirm that the exchange installed exactly the candidate and that the live path did not move."""
    try:
        check_live_paths(slot.root, slot.root_fd, [slot.record])
    except (OSError, ConflictError) as error:
        restore_moved_path(slot, scratch)
        fail(MOVED_MESSAGE, error)
    displaced = safe_identity(scratch, "result")
    if displaced != slot.record["original"]:
        if compensate(
            Target(slot.parent, slot.name, scratch),
            slot.item["installed"],
            entry_token(scratch, "result"),
            slot.exchange_call,
        ):
            remove_known(slot.parent, scratch, slot.item, slot.item["installed"])
            slot.resolved = True
        else:
            fail(f"Concurrent change; recovery: {recovery(slot.item)}")
        fail(f"Formatter input changed: {slot.record['path']}")


def discard_candidate(slot: Slot, scratch: int) -> None:
    """Remove the scratch directory of a failed exchange, keeping it when it holds an entry it cannot prove."""
    item, parent = slot.item, slot.parent
    if "installed" in item:
        remove_known(parent, scratch, item, item["installed"])
    elif entry_token(scratch, "result") == item.get("candidate_token") and item.get("candidate_token") is not None:
        os.unlink("result", dir_fd=scratch)
        os.rmdir(item["scratch_name"], dir_fd=parent)
    elif not os.listdir(scratch):
        os.rmdir(item["scratch_name"], dir_fd=parent)
    else:
        fail("Incomplete candidate retained")


def unwind_slot(slot: Slot, journal: list[Record], error: BaseException) -> None:
    """Report or clean up after a failed record, before the failure is raised again."""
    if slot.exchanged and not slot.resolved and slot.item not in journal:
        fail(f"Formatter conflict; recovery: {recovery(slot.item)}", error)
    if slot.scratch is not None and not slot.exchanged:
        try:
            discard_candidate(slot, slot.scratch)
        except (OSError, ConflictError) as cleanup_error:
            fail(f"Cleanup failed; recovery: {recovery(slot.item)}", cleanup_error)


def _exchange_record(
    root: PathLike, root_fd: int, record: Record, exchange_call: ExchangeCall, journal: list[Record]
) -> None:
    """Install the formatted bytes for one record, and journal the exchange so a later failure can roll it back."""
    check_live_paths(root, root_fd, [record])
    parent, name = checked_parent(root_fd, record)
    slot = Slot(
        root=root,
        root_fd=root_fd,
        record=record,
        item={"record": record, "scratch_name": ".oxfmt-" + uuid.uuid4().hex},
        exchange_call=exchange_call,
        parent=parent,
        name=name,
    )
    try:
        scratch = _stage_candidate(slot)
        exchange_call(parent, name, scratch, "result")
        slot.exchanged = True
        _confirm_exchange(slot, scratch)
        journal.append(slot.item)
    except BaseException as error:
        unwind_slot(slot, journal, error)
        raise
    finally:
        if slot.scratch is not None:
            os.close(slot.scratch)
        os.close(parent)


def check_originals(root_fd: int, records: Sequence[Record]) -> None:
    """Confirm that every file to replace still has the identity captured before the batch started."""
    for record in records:
        parent, name = checked_parent(root_fd, record)
        try:
            if identity(parent, name) != record["original"]:
                fail(f"Formatter input changed: {record['path']}")
        finally:
            os.close(parent)


def _exchange_all(
    root: PathLike, root_fd: int, records: Sequence[Record], exchange_call: ExchangeCall, journal: list[Record]
) -> None:
    """Install every record that has formatted bytes, in order."""
    for record in records:
        if record["result"] is not None:
            _exchange_record(root, root_fd, record, exchange_call, journal)


def _roll_back(root_fd: int, journal: list[Record], exchange_call: ExchangeCall) -> list[str]:
    """Undo the journal in reverse order and return the recovery location of each entry that could not be undone."""
    failures: list[str] = []
    for item in reversed(journal):
        try:
            rollback(root_fd, item, exchange_call)
        except OSError, ConflictError:
            failures.append(recovery(item))
    return failures


def _verify_journal(root: PathLike, root_fd: int, records: Sequence[Record], journal: list[Record]) -> None:
    """Confirm that every retained original is intact before any cleanup starts."""
    try:
        check_live_paths(root, root_fd, records)
        for item in journal:
            parent, _ = checked_parent(root_fd, item["record"])
            try:
                scratch = open_scratch(parent, item)
                try:
                    if identity(scratch, "result") != item["record"]["original"]:
                        fail("Original changed")
                finally:
                    os.close(scratch)
            finally:
                os.close(parent)
    except (OSError, ConflictError) as error:
        retained = ", ".join(recovery(entry) for entry in journal)
        fail(f"Original verification failed; recovery: {retained}", error)


def _clean_journal(root: PathLike, root_fd: int, journal: list[Record]) -> None:
    """Remove each retained original, reporting every entry that was left behind if one step fails."""
    for index, item in enumerate(journal):
        cleaned = False
        try:
            check_live_paths(root, root_fd, [item["record"]])
            parent, _ = checked_parent(root_fd, item["record"])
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
        except (OSError, ConflictError) as error:
            retained = ", ".join(recovery(entry) for entry in journal[index + int(cleaned) :])
            fail(f"Cleanup or path verification failed; remaining recovery entries: {retained or 'none'}", error)


def apply(root: PathLike, records: list[Record], exchange_call: ExchangeCall = native_exchange) -> None:
    """Install the formatted bytes for every record, or roll the whole batch back and report what remains."""
    root_fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    journal: list[Record] = []
    try:
        check_live_paths(root, root_fd, records)
        check_originals(root_fd, records)
        try:
            _exchange_all(root, root_fd, records, exchange_call, journal)
        except BaseException as error:
            failures = _roll_back(root_fd, journal, exchange_call)
            if failures:
                fail(f"Recovery required: {', '.join(failures)}", error)
            raise
        # Keep every original until the entire batch has been checked.
        _verify_journal(root, root_fd, records, journal)
        _clean_journal(root, root_fd, journal)
        # The exchange cannot prevent a later actor from moving the checkout after this check.
        check_live_paths(root, root_fd, records)
    finally:
        os.close(root_fd)


def _as_list(value: object) -> list[object] | None:
    """Return the value as a JSON array, or None when it is not one."""
    return cast("list[object]", value) if isinstance(value, list) else None


def _as_dict(value: object) -> dict[str, object] | None:
    """Return the value as a JSON object, or None when it is not one."""
    return cast("dict[str, object]", value) if isinstance(value, dict) else None


def _validate_path(path: object) -> str:
    """Refuse a manifest path that is not a plain relative path inside the root, and return it."""
    if (
        not isinstance(path, str)
        or not path
        or Path(path).is_absolute()
        or "\0" in path
        or any(part in ("", ".", "..") for part in path.split("/"))
    ):
        reject("Invalid formatter path")
    return path


def _validate_identity(value: object, length: int) -> list[object]:
    """Refuse an identity list that does not hold the expected number of numeric fields, and return it."""
    fields = _as_list(value)
    if fields is None or len(fields) != length:
        reject("Invalid formatter identity")
    if any(
        not isinstance(item, str) or re.fullmatch(r"[0-9]+", item) is None
        for item in fields[: min(length, IDENTITY_FIELDS)]
    ):
        reject("Invalid formatter identity")
    return fields


def _validate_record(entry: object, seen: set[str]) -> None:
    """Refuse one manifest record that is malformed, duplicated, or names an unsafe file."""
    record = _as_dict(entry)
    if record is None or frozenset(record) != RECORD_KEYS:
        reject("Invalid formatter record")
    path = _validate_path(record["path"])
    if path in seen:
        reject("Invalid formatter path")
    seen.add(path)
    _validate_identity(record["root"], 2)
    _validate_identity(record["parent"], 2)
    original = _validate_identity(record["original"], 4)
    mode = int(str(original[2]))
    digest = original[3]
    if (
        mode > MAX_MODE
        or not stat.S_ISREG(mode)
        or not isinstance(digest, str)
        or re.fullmatch(r"[0-9a-f]{64}", digest) is None
    ):
        reject("Invalid formatter original")
    if type(record["changed"]) is not bool:
        reject("Invalid formatter change flag")


def validate_manifest(manifest: object) -> None:
    """Refuse a formatter manifest that is not exactly the shape the copyback accepts."""
    fields = _as_dict(manifest)
    if fields is None or frozenset(fields) != MANIFEST_KEYS:
        reject("Invalid formatter manifest")
    root, mirror, entries = fields["root"], fields["mirror"], _as_list(fields["records"])
    if any(
        not isinstance(value, str) or not Path(value).is_absolute() or os.path.normpath(value) != value
        for value in (root, mirror)
    ):
        reject("Invalid formatter root")
    if root == mirror or entries is None:
        reject("Invalid formatter roots or records")
    seen: set[str] = set()
    for entry in entries:
        _validate_record(entry, seen)


def _read_result(mirror: int, path: str) -> bytes:
    """Read the formatted bytes for one record from the mirror, refusing anything that is not a regular file."""
    parent, name = open_parent(mirror, path)
    try:
        fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=parent)
        try:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                reject("Invalid formatter result")
            with os.fdopen(fd, "rb") as stream:
                fd = -1
                return stream.read()
        finally:
            if fd != -1:
                os.close(fd)
    finally:
        os.close(parent)


def load_record(mirror: int, entry: Record) -> Record:
    """Turn one validated manifest entry into the record that apply consumes."""
    if frozenset(entry) != RECORD_KEYS:
        reject("Invalid formatter record")
    original = (*(int(value) for value in entry["original"][:3]), entry["original"][3])
    result = _read_result(mirror, entry["path"]) if entry["changed"] else None
    return {
        "path": entry["path"],
        "root": tuple(map(int, entry["root"])),
        "parent": tuple(map(int, entry["parent"])),
        "original": original,
        "result": result,
    }


def main() -> None:
    """Read the formatter manifest from standard input and copy the formatted files back."""
    manifest = json.load(sys.stdin)
    validate_manifest(manifest)
    mirror = os.open(manifest["mirror"], os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        records = [load_record(mirror, entry) for entry in manifest["records"]]
    finally:
        os.close(mirror)
    apply(manifest["root"], records)


if __name__ == "__main__":
    main()
