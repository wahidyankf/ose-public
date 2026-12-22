#!/usr/bin/env python3
"""Install the pinned Java formatter with its audited shaded dependencies."""

import argparse
import hashlib
import io
import json
import os
import re
import stat
import subprocess
import tempfile
import urllib.request
from pathlib import Path, PurePosixPath
from zipfile import ZIP_STORED, ZipFile, ZipInfo

INPUTS = {
    "google-java-format-2.0.0-all-deps.jar": (
        "c78feb48c549fa7114b7ea11db3b456808f7b371ffe84e6643a44dd2f9588639",
        2492,
    ),
    "guava-33.6.0-jre.jar": (
        "dc573e1fca4fd5454f4a5fd3d7da2df03002876a4175bafc14a95980dd7713b3",
        1980,
    ),
    "error_prone_annotations-2.50.0.jar": (
        "4667724877f1d37a689202da191e23efa7657c62eef93ccdac406eccfe5cdd0a",
        33,
    ),
    "guava-33.8.0-jre.jar": (
        "97b79ec3f2c0a6313a0c2df51ce1abdf8907e6531803467b81efcaaf99b35161",
        1983,
    ),
    "error_prone_annotations-2.52.0.jar": (
        "24822b246a2da324006fc5a1c940b1d2cf9cd716e530155c39fea695d5ab01c4",
        34,
    ),
}
URLS = {
    "google-java-format-2.0.0-all-deps.jar": (
        "https://github.com/google/google-java-format/releases/download/v2.0.0/"
        "google-java-format-2.0.0-all-deps.jar"
    ),
    "guava-33.6.0-jre.jar": (
        "https://repo.maven.apache.org/maven2/com/google/guava/guava/33.6.0-jre/guava-33.6.0-jre.jar"
    ),
    "error_prone_annotations-2.50.0.jar": (
        "https://repo.maven.apache.org/maven2/com/google/errorprone/error_prone_annotations/2.50.0/"
        "error_prone_annotations-2.50.0.jar"
    ),
    "guava-33.8.0-jre.jar": (
        "https://repo.maven.apache.org/maven2/com/google/guava/guava/33.8.0-jre/guava-33.8.0-jre.jar"
    ),
    "error_prone_annotations-2.52.0.jar": (
        "https://repo.maven.apache.org/maven2/com/google/errorprone/error_prone_annotations/2.52.0/"
        "error_prone_annotations-2.52.0.jar"
    ),
}
INSTALL_NAME = "2.0.0-guava-33.8.0-jre"
INSTALL_SHA256 = "75db5f51c0c31cd077806e322ffe38400924f8cef6df64deccbc1f1b093bb40c"
MANIFEST = "META-INF/MANIFEST.MF"
OLD_SHARED_DESCRIPTOR = "META-INF/versions/9/module-info.class"
NEW_GUAVA_DESCRIPTOR = "module-info.class"
PROTECTED_NAME = re.compile(
    r"(^|/)(\.ssh|\.env[^/]*|id_rsa[^/]*|id_ed25519[^/]*|"
    r"[^/]+\.(pem|key|p12|pfx)|credentials?)(/|$)",
    re.IGNORECASE,
)
SIGNATURE_NAME = re.compile(r"^META-INF/[^/]+\.(SF|DSA|RSA|EC)$", re.IGNORECASE)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def pinned_input(root, filename):
    expected, count = INPUTS[filename]
    path = root / filename
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and path.resolve() == path, "invalid input file")
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, "rb") as stream:
        require(os.fstat(stream.fileno()).st_ino == info.st_ino, "input changed")
        data = stream.read()
    require(sha256(data) == expected, f"checksum mismatch for {filename}")
    return archive_files(data, count), expected


def archive_files(data, count):
    with ZipFile(io.BytesIO(data)) as archive:
        entries = archive.infolist()
        names = set()
        for entry in entries:
            name = entry.filename
            parts = PurePosixPath(name).parts
            require(
                name not in names
                and not name.startswith("/")
                and "\\" not in name
                and ".." not in parts
                and "." not in name.rstrip("/").split("/")
                and not PROTECTED_NAME.search(name)
                and not SIGNATURE_NAME.search(name)
                and not entry.flag_bits & 1,
                "unexpected archive member metadata",
            )
            kind = stat.S_IFMT(entry.external_attr >> 16)
            require(kind in (0, stat.S_IFREG, stat.S_IFDIR), "non-regular member")
            names.add(name)
        files = {
            entry.filename: archive.read(entry)
            for entry in entries
            if not entry.is_dir()
        }
    require(len(files) == count, "archive entry count changed")
    return files


def metadata(files):
    return {
        name: sha256(content)
        for name, content in files.items()
        if name.startswith("META-INF/maven/") and name.endswith("/pom.properties")
    }


def write_jar(path, files):
    directories = {
        str(parent) + "/"
        for name in files
        for parent in PurePosixPath(name).parents
        if str(parent) != "."
    }
    order = ["META-INF/", MANIFEST]
    order.extend(sorted((set(files) | directories) - set(order)))
    with (
        path.open("xb") as stream,
        ZipFile(stream, "w", compression=ZIP_STORED) as archive,
    ):
        for name in order:
            info = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            mode = stat.S_IFDIR | 0o755 if name.endswith("/") else stat.S_IFREG | 0o644
            info.external_attr = mode << 16
            if name.endswith("/"):
                info.external_attr |= 0x10
            archive.writestr(info, files.get(name, b""))


def compose(root, output, receipt):
    archives = [pinned_input(root, name)[0] for name in INPUTS]
    original, old_guava, old_annotations, new_guava, new_annotations = archives
    require(
        set(old_guava) & set(old_annotations) == {MANIFEST, OLD_SHARED_DESCRIPTOR},
        "old dependency ownership overlap changed",
    )
    require(
        set(new_guava) & set(new_annotations) == {MANIFEST},
        "new dependency ownership overlap changed",
    )
    require(
        all(
            original.get(name) == content
            for name, content in old_guava.items()
            if name != MANIFEST
        ),
        "old Guava ownership differs",
    )
    require(
        all(
            original.get(name) == content
            for name, content in old_annotations.items()
            if name not in {MANIFEST, OLD_SHARED_DESCRIPTOR}
        ),
        "old annotation ownership differs",
    )
    require(
        old_guava[OLD_SHARED_DESCRIPTOR] != old_annotations[OLD_SHARED_DESCRIPTOR],
        "shared descriptor is not independently attributable",
    )
    require(
        original[OLD_SHARED_DESCRIPTOR] == old_guava[OLD_SHARED_DESCRIPTOR],
        "old shared descriptor is not owned by old Guava",
    )
    require(
        b"Automatic-Module-Name: com.google.googlejavaformat" in original[MANIFEST]
        and b"Multi-Release:" not in original[MANIFEST],
        "unexpected original executable manifest",
    )
    owned = (set(old_guava) | set(old_annotations)) - {MANIFEST}
    unchanged = {name: data for name, data in original.items() if name not in owned}
    updated_guava = {
        name: data
        for name, data in new_guava.items()
        if name not in {MANIFEST, NEW_GUAVA_DESCRIPTOR}
    }
    updated_annotations = {
        name: data for name, data in new_annotations.items() if name != MANIFEST
    }
    require(
        NEW_GUAVA_DESCRIPTOR in new_guava
        and OLD_SHARED_DESCRIPTOR in updated_annotations,
        "new descriptor layout changed",
    )
    require(
        not (set(unchanged) & (set(updated_guava) | set(updated_annotations))),
        "new dependency would replace an unowned member",
    )
    require(
        not (set(updated_guava) & set(updated_annotations)), "new dependency collision"
    )
    final = unchanged | updated_guava | updated_annotations
    require(final[MANIFEST] == original[MANIFEST], "executable manifest changed")
    require(
        NEW_GUAVA_DESCRIPTOR not in final,
        "standalone descriptor entered executable jar",
    )
    require(
        final[OLD_SHARED_DESCRIPTOR] == new_annotations[OLD_SHARED_DESCRIPTOR],
        "versioned descriptor differs from updated annotations",
    )
    removed = owned - set(final)
    require(not (removed & set(final)), "retired member remained")
    require(
        set(metadata(final)) == set(metadata(original)),
        "embedded Maven metadata roster changed",
    )
    guava_properties = "META-INF/maven/com.google.guava/guava/pom.properties"
    annotation_properties = (
        "META-INF/maven/com.google.errorprone/error_prone_annotations/pom.properties"
    )
    require(
        b"version=33.8.0-jre" in final[guava_properties], "incorrect Guava metadata"
    )
    require(
        b"version=2.52.0" in final[annotation_properties],
        "incorrect annotation metadata",
    )
    for name, digest in metadata(original).items():
        if name not in {guava_properties, annotation_properties}:
            require(
                metadata(final)[name] == digest,
                f"unrelated Maven metadata changed: {name}",
            )
    write_jar(output, final)
    result = output.read_bytes()
    require(archive_files(result, len(final)) == final, "composition readback mismatch")
    report = {
        "inputs": {name: expected for name, (expected, _) in INPUTS.items()},
        "outputSha256": sha256(result),
        "outputBytes": len(result),
        "outputFiles": len(final),
        "unchangedOriginalMembers": len(unchanged),
        "updatedGuavaMembers": len(updated_guava),
        "updatedAnnotationsMembers": len(updated_annotations),
        "removedOldMembers": sorted(removed),
        "newMembers": sorted(set(final) - set(original)),
        "excludedNewGuavaDescriptor": NEW_GUAVA_DESCRIPTOR,
        "versionedDescriptorOwner": "error_prone_annotations-2.52.0.jar",
        "preservedExecutableManifestSha256": sha256(final[MANIFEST]),
        "memberSha256": {name: sha256(data) for name, data in sorted(final.items())},
        "mavenPropertiesSha256": metadata(final),
    }
    with receipt.open("x", encoding="utf-8") as stream:
        json.dump(report, stream, indent=2, sort_keys=True)
        stream.write("\n")
    print(report["outputSha256"], report["outputBytes"], report["outputFiles"])


def download_inputs(directory):
    require(set(URLS) == set(INPUTS), "download and pin inventories differ")
    for filename, url in URLS.items():
        # The superseded archives establish exact shaded ownership. They are never executed.
        # Verify official artifact identity before an input is parsed or composed.
        with urllib.request.urlopen(url, timeout=90) as response:
            require(response.url.startswith("https://"), "non-HTTPS artifact response")
            data = response.read(16 * 1024 * 1024 + 1)
        require(len(data) <= 16 * 1024 * 1024, "artifact exceeds fixed input bound")
        require(
            sha256(data) == INPUTS[filename][0], f"checksum mismatch for {filename}"
        )
        with (directory / filename).open("xb") as stream:
            stream.write(data)


def wrapper_text():
    # Resolve the installed executable path even when the local launcher is a symbolic link.
    # Python is already required by the repository and avoids platform-specific readlink flags.
    return """#!/usr/bin/env python3
import hashlib
import os
from pathlib import Path
import sys

artifact = Path(__file__).resolve().parent.parent / "formatter.jar"
if hashlib.sha256(artifact.read_bytes()).hexdigest() != "75db5f51c0c31cd077806e322ffe38400924f8cef6df64deccbc1f1b093bb40c":
    raise SystemExit("Java formatter checksum mismatch")
os.execvp("java", ["java", "-jar", str(artifact), *sys.argv[1:]])
"""


def check_install(prefix):
    wrapper = prefix / "bin" / "google-java-format"
    artifact = prefix / "formatter.jar"
    require(prefix.is_dir() and not prefix.is_symlink(), "invalid install directory")
    require(
        wrapper.is_file() and not wrapper.is_symlink() and os.access(wrapper, os.X_OK),
        "invalid installed launcher",
    )
    require(
        artifact.is_file() and not artifact.is_symlink(), "invalid installed archive"
    )
    require(wrapper.read_text() == wrapper_text(), "installed launcher differs")
    require(
        sha256(artifact.read_bytes()) == INSTALL_SHA256, "installed archive differs"
    )
    completed = subprocess.run(
        [str(wrapper), "--version"], check=True, capture_output=True, text=True
    )
    require(
        "google-java-format: Version 2.0.0" in completed.stdout + completed.stderr,
        "installed formatter version differs",
    )


def install(prefix, inputs):
    prefix = prefix.absolute()
    if prefix.exists() or prefix.is_symlink():
        check_install(prefix)
        return
    prefix.parent.mkdir(parents=True, exist_ok=True)
    require(
        prefix.parent.resolve() == prefix.parent, "install parent must not use symlinks"
    )
    with tempfile.TemporaryDirectory(
        prefix=".google-java-format-", dir=prefix.parent
    ) as temporary:
        staging = Path(temporary)
        prepared = staging / "install"
        prepared.mkdir()
        (prepared / "bin").mkdir()
        if inputs is None:
            inputs = staging / "inputs"
            inputs.mkdir()
            download_inputs(inputs)
        compose(
            inputs.resolve(strict=True),
            prepared / "formatter.jar",
            prepared / "composition-receipt.json",
        )
        require(
            sha256((prepared / "formatter.jar").read_bytes()) == INSTALL_SHA256,
            "composed executable identity differs",
        )
        launcher = prepared / "bin" / "google-java-format"
        launcher.write_text(wrapper_text(), encoding="utf-8")
        launcher.chmod(0o755)
        check_install(prepared)
        # Reserve the exact final directory without replacing any existing path.
        # Publish the wrapper last, after the byte-verified archive and receipt.
        try:
            prefix.mkdir()
        except FileExistsError:
            check_install(prefix)
            return
        installed_files = []
        bin_directory = prefix / "bin"
        try:
            bin_directory.mkdir()
            for relative in (
                "formatter.jar",
                "composition-receipt.json",
                "bin/google-java-format",
            ):
                destination = prefix / relative
                os.link(prepared / relative, destination, follow_symlinks=False)
                installed_files.append(destination)
            check_install(prefix)
        except Exception:
            for installed in reversed(installed_files):
                installed.unlink()
            if bin_directory.is_dir():
                bin_directory.rmdir()
            prefix.rmdir()
            raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prefix", required=True, type=Path)
    parser.add_argument(
        "--inputs",
        type=Path,
        help="Directory containing the five pinned public input archives",
    )
    args = parser.parse_args()
    install(args.prefix, args.inputs)


if __name__ == "__main__":
    main()
