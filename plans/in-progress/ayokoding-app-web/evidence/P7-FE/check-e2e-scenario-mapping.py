#!/usr/bin/env python3
"""Check the E2E scenario mapping against the old scenario ledger and the feature files.

Usage:
  python3 -I check-e2e-scenario-mapping.py --old OLD.csv --mapping MAPPING.csv --behaviours DIR
      [--expected-rows 509]

Exit 0 and a short summary when every check passes. Exit 1 otherwise, with the total finding
count and the first 25 findings, one per line. Exit 2 when an input cannot be read.
"""

import argparse
import csv
import pathlib
import sys

NEW_COLUMNS = ["final_home", "final_scenario_title", "drop_reason"]
BE_HOME = "ayokoding-web-be-e2e"
FE_HOME = "ayokoding-web-fe-e2e"
DROPPED = "dropped"
HOMES = (BE_HOME, FE_HOME, DROPPED)
BE_FEATURES = frozenset(
    {
        "content/content-tree-routes.feature",
        "content/content-rendering-http.feature",
        "navigation/url-compatibility.feature",
        "navigation/routes-and-navigation-http.feature",
        "navigation/entry-pages-http.feature",
        "search/search-http.feature",
        "discovery/discovery-documents.feature",
        "discovery/http-caching.feature",
        "local-development/local-development-http.feature",
    }
)
DROP_ALLOWED_MARKERS = ("/behaviours/backend/", "/behaviours/build-tools/")
DROP_ALLOWED_SUFFIX = "frontend/content/static-delivery.feature"
DROP_REASON_MARKERS = ("replacement proof", "no product outcome is removed")
SCENARIO_KEYWORDS = ("Scenario Outline:", "Scenario:")
DEFAULT_EXPECTED_ROWS = 509
MAX_LISTED_FINDINGS = 25


def read_csv(path):
    """Return (header, data_rows) for a CSV file."""
    with open(path, encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))
    return (rows[0] if rows else []), rows[1:]


def new_cells(row, width):
    """Return the three new cells of a mapping row, padded with empty strings."""
    cells = row[width : width + len(NEW_COLUMNS)]
    return cells + [""] * (len(NEW_COLUMNS) - len(cells))


def row_finding(number, check, message):
    return f"row {number}: check {check}: {message}"


def scenario_titles(path):
    """Return the titles of the Scenario and Scenario Outline lines in one feature file."""
    titles = []
    with open(path, encoding="utf-8") as handle:
        for line in handle:
            stripped = line.strip()
            for keyword in SCENARIO_KEYWORDS:
                if stripped.startswith(keyword):
                    titles.append(stripped[len(keyword) :].strip())
                    break
    return titles


def home_for_feature(relative_path):
    return BE_HOME if relative_path in BE_FEATURES else FE_HOME


def scenario_owners(behaviours):
    """Map each scenario title to the set of homes whose feature files contain it."""
    root = pathlib.Path(behaviours)
    owners = {}
    for path in sorted(root.rglob("*.feature")):
        if not path.is_file():
            continue
        home = home_for_feature(path.relative_to(root).as_posix())
        for title in scenario_titles(path):
            owners.setdefault(title, set()).add(home)
    return owners


def check_header_and_counts(
    old_header, old_rows, mapping_header, mapping_rows, expected
):
    findings = []
    if mapping_header != old_header + NEW_COLUMNS:
        findings.append(
            "check a: mapping header must be the old header followed by "
            "final_home,final_scenario_title,drop_reason"
        )
    if len(mapping_rows) != len(old_rows):
        findings.append(
            f"check a: mapping has {len(mapping_rows)} rows but old has {len(old_rows)}"
        )
    for label, count in (("old", len(old_rows)), ("mapping", len(mapping_rows))):
        if count != expected:
            findings.append(f"check a: {label} has {count} rows, expected {expected}")
    return findings


def check_old_columns(number, old_header, old_row, row):
    """Check b: the old columns of a mapping row equal the old row exactly."""
    width = len(old_header)
    findings = []
    if len(row) != width + len(NEW_COLUMNS):
        findings.append(
            row_finding(
                number,
                "b",
                f"row has {len(row)} cells, expected {width + len(NEW_COLUMNS)}",
            )
        )
    if row[:width] == old_row:
        return findings
    for index in range(max(len(old_row), width)):
        name = old_header[index] if index < width else f"column {index + 1}"
        before = old_row[index] if index < len(old_row) else None
        after = row[index] if index < len(row) else None
        if before != after:
            findings.append(
                row_finding(
                    number,
                    "b",
                    f"old column {name!r} changed from {before!r} to {after!r}",
                )
            )
    return findings


def source_allows_drop(source):
    if source.endswith(DROP_ALLOWED_SUFFIX):
        return True
    return any(marker in source for marker in DROP_ALLOWED_MARKERS)


def check_dropped(number, source, title, reason):
    """Check d: only the Next- or tRPC-only scenarios may be dropped, with a proof reason."""
    findings = []
    if not source_allows_drop(source):
        findings.append(
            row_finding(number, "d", f"user-facing row dropped ({source!r})")
        )
    if not any(marker in reason.lower() for marker in DROP_REASON_MARKERS):
        findings.append(
            row_finding(
                number,
                "d",
                "dropped row needs a drop_reason containing "
                "'Replacement proof' or 'No product outcome is removed'",
            )
        )
    if title:
        findings.append(
            row_finding(
                number, "d", "dropped row must have an empty final_scenario_title"
            )
        )
    return findings


def check_kept(number, home, title, reason, owners):
    """Checks e and f: a kept row has a title bound to its own home and no drop reason."""
    findings = []
    if reason:
        findings.append(
            row_finding(number, "e", "non-dropped row must have an empty drop_reason")
        )
    if not title:
        findings.append(
            row_finding(
                number, "e", "non-dropped row needs a non-empty final_scenario_title"
            )
        )
        return findings
    if home in owners.get(title, set()):
        return findings
    if title in owners:
        findings.append(
            row_finding(number, "f", f"title is bound by the other home ({title!r})")
        )
    else:
        findings.append(
            row_finding(number, "f", f"title missing from every feature ({title!r})")
        )
    return findings


def check_row(number, old_header, old_row, row, owners, source_index):
    if old_row is None:
        findings = [row_finding(number, "b", "mapping row has no old row to compare")]
    else:
        findings = check_old_columns(number, old_header, old_row, row)
    home, title, reason = new_cells(row, len(old_header))
    if home not in HOMES:
        if home == "":
            findings.append(
                row_finding(number, "c", "unfilled row (final_home is empty)")
            )
        else:
            findings.append(row_finding(number, "c", f"unknown final_home {home!r}"))
        return findings
    source = (
        row[source_index]
        if source_index is not None and source_index < len(row)
        else ""
    )
    if home == DROPPED:
        return findings + check_dropped(number, source, title, reason)
    return findings + check_kept(number, home, title, reason, owners)


def collect_findings(
    old_header, old_rows, mapping_header, mapping_rows, owners, expected
):
    findings = check_header_and_counts(
        old_header, old_rows, mapping_header, mapping_rows, expected
    )
    source_index = (
        old_header.index("source_feature") if "source_feature" in old_header else None
    )
    if source_index is None:
        findings.append("check d: old header has no source_feature column")
    for number, row in enumerate(mapping_rows, start=1):
        old_row = old_rows[number - 1] if number <= len(old_rows) else None
        findings += check_row(number, old_header, old_row, row, owners, source_index)
    return findings


def print_findings(findings):
    suffix = (
        f" (first {MAX_LISTED_FINDINGS} shown)"
        if len(findings) > MAX_LISTED_FINDINGS
        else ""
    )
    print(f"FAIL: {len(findings)} findings{suffix}")
    for finding in findings[:MAX_LISTED_FINDINGS]:
        print(finding)


def print_summary(mapping_rows, width):
    homes = [new_cells(row, width)[0] for row in mapping_rows]
    print(f"OK: {len(mapping_rows)} rows")
    for home in HOMES:
        print(f"{home}: {homes.count(home)}")


def parse_args(argv):
    parser = argparse.ArgumentParser(description="Check the E2E scenario mapping file.")
    parser.add_argument("--old", required=True, help="old scenario ledger CSV")
    parser.add_argument(
        "--mapping", required=True, help="mapping CSV with the three new columns"
    )
    parser.add_argument(
        "--behaviours", required=True, help="directory of .feature files"
    )
    parser.add_argument("--expected-rows", type=int, default=DEFAULT_EXPECTED_ROWS)
    return parser.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    try:
        old_header, old_rows = read_csv(args.old)
        mapping_header, mapping_rows = read_csv(args.mapping)
    except OSError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    if not pathlib.Path(args.behaviours).is_dir():
        print(
            f"error: behaviours directory not found: {args.behaviours}", file=sys.stderr
        )
        return 2
    owners = scenario_owners(args.behaviours)
    findings = collect_findings(
        old_header, old_rows, mapping_header, mapping_rows, owners, args.expected_rows
    )
    if findings:
        print_findings(findings)
        return 1
    print_summary(mapping_rows, len(old_header))
    return 0


if __name__ == "__main__":
    sys.exit(main())
