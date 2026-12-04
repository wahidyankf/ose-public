"""Black-box tests for check-e2e-scenario-mapping.py.

Each test writes small CSV and .feature fixtures into a temporary directory and runs the checker CLI in a
subprocess. The real 509-row ledger and mapping files are never read.
"""

import csv
import os
import re
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "check-e2e-scenario-mapping.py")

OLD_HEADER = ["scenario_id", "source_feature", "scenario_title"]
NEW_COLUMNS = ["final_home", "final_scenario_title", "drop_reason"]

BE_HOME = "ayokoding-web-be-e2e"
FE_HOME = "ayokoding-web-fe-e2e"
DROPPED = "dropped"

BE_FEATURE = "content/content-tree-routes.feature"
FE_FEATURE = "frontend/pages.feature"

BE_SOURCE = "specs/apps/ayokoding/web/behaviours/content/content-tree-routes.feature"
FE_SOURCE = "specs/apps/ayokoding/web/behaviours/frontend/pages.feature"
BACKEND_SOURCE = "specs/apps/ayokoding/web/behaviours/backend/api-only.feature"
BUILD_SOURCE = "specs/apps/ayokoding/web/behaviours/build-tools/bundler.feature"
STATIC_SOURCE = (
    "specs/apps/ayokoding/web/behaviours/frontend/content/static-delivery.feature"
)

DEFAULT_FEATURES = {
    BE_FEATURE: (
        "Feature: Content\n"
        "\n"
        "  Scenario: Route renders the tree\n"
        "    Given a tree\n"
        "\n"
        "  Scenario Outline: Search returns <n> hits\n"
        "    Given a query\n"
    ),
    FE_FEATURE: (
        "Feature: Pages\n\n  Scenario:   Page shows banner  \n    Given a page\n"
    ),
}


def mapped(old_row, home, final_title="", reason=""):
    """Return the mapping row for an old row: old columns followed by the three new columns."""
    return list(old_row) + [home, final_title, reason]


class CheckerCase(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = tmp.name
        self.behaviours = os.path.join(self.root, "behaviours")

    def write_features(self, features):
        for rel_path, text in features.items():
            path = os.path.join(self.behaviours, rel_path)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as handle:
                handle.write(text)

    def write_csv(self, name, rows):
        path = os.path.join(self.root, name)
        with open(path, "w", encoding="utf-8", newline="") as handle:
            csv.writer(handle).writerows(rows)
        return path

    def run_checker(
        self,
        old_rows,
        mapping_rows,
        *,
        expected=3,
        features=None,
        mapping_header=None,
    ):
        self.write_features(DEFAULT_FEATURES if features is None else features)
        old_path = self.write_csv("old.csv", [OLD_HEADER] + old_rows)
        header = OLD_HEADER + NEW_COLUMNS if mapping_header is None else mapping_header
        mapping_path = self.write_csv("mapping.csv", [header] + mapping_rows)
        args = [
            sys.executable,
            "-I",
            SCRIPT,
            "--old",
            old_path,
            "--mapping",
            mapping_path,
            "--behaviours",
            self.behaviours,
        ]
        if expected is not None:
            args += ["--expected-rows", str(expected)]
        return subprocess.run(args, capture_output=True, text=True, check=False)

    def assertPasses(self, result):
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def assertFinding(self, result, pattern):
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertRegex(
            result.stdout, re.compile(pattern, re.MULTILINE), result.stdout
        )


class PassingMappingTest(CheckerCase):
    def test_passing_mapping_exits_zero_and_prints_summary(self):
        old = [
            ["1", BE_SOURCE, "Route renders the tree"],
            ["2", FE_SOURCE, "Page shows banner"],
            ["3", BACKEND_SOURCE, "Api only route"],
        ]
        mapping = [
            mapped(old[0], BE_HOME, "Route renders the tree"),
            mapped(old[1], FE_HOME, "Page shows banner"),
            mapped(
                old[2], DROPPED, reason="Replacement proof: the content route covers it"
            ),
        ]
        result = self.run_checker(old, mapping)
        self.assertPasses(result)
        self.assertIn("3", result.stdout)
        self.assertIn(f"{BE_HOME}: 1", result.stdout)
        self.assertIn(f"{FE_HOME}: 1", result.stdout)
        self.assertIn(f"{DROPPED}: 1", result.stdout)

    def test_dropped_rows_from_allowed_sources_pass_with_either_reason_wording(self):
        old = [
            ["1", BACKEND_SOURCE, "Api only route"],
            ["2", BUILD_SOURCE, "Bundle output"],
            ["3", STATIC_SOURCE, "Static delivery"],
        ]
        mapping = [
            mapped(old[0], DROPPED, reason="Replacement proof: api tests cover it"),
            mapped(old[1], DROPPED, reason="no product outcome is removed"),
            mapped(old[2], DROPPED, reason="No product outcome is removed: tRPC only"),
        ]
        self.assertPasses(self.run_checker(old, mapping))

    def test_scenario_outline_title_is_matched(self):
        old = [["1", BE_SOURCE, "Search returns hits"]]
        mapping = [mapped(old[0], BE_HOME, "Search returns <n> hits")]
        self.assertPasses(self.run_checker(old, mapping, expected=1))


class RowCountTest(CheckerCase):
    def test_wrong_row_count_is_a_finding(self):
        old = [
            ["1", BE_SOURCE, "Route renders the tree"],
            ["2", FE_SOURCE, "Page shows banner"],
            ["3", BE_SOURCE, "Search returns <n> hits"],
        ]
        mapping = [
            mapped(old[0], BE_HOME, "Route renders the tree"),
            mapped(old[1], FE_HOME, "Page shows banner"),
        ]
        result = self.run_checker(old, mapping, expected=3)
        self.assertFinding(result, r"^.*check a")

    def test_wrong_expected_rows_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "Route renders the tree")]
        result = self.run_checker(old, mapping, expected=509)
        self.assertFinding(result, r"check a.*509")

    def test_expected_rows_defaults_to_509(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "Route renders the tree")]
        result = self.run_checker(old, mapping, expected=None)
        self.assertFinding(result, r"check a.*509")

    def test_mapping_header_must_extend_the_old_header(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "Route renders the tree")]
        header = OLD_HEADER + ["final_home", "final_scenario_title"]
        result = self.run_checker(old, mapping, expected=1, mapping_header=header)
        self.assertFinding(result, r"^check a")


class RowChecksTest(CheckerCase):
    def test_unfilled_row_is_a_finding(self):
        old = [
            ["1", BE_SOURCE, "Route renders the tree"],
            ["2", FE_SOURCE, "Page shows banner"],
        ]
        mapping = [
            mapped(old[0], BE_HOME, "Route renders the tree"),
            mapped(old[1], "", "", ""),
        ]
        result = self.run_checker(old, mapping, expected=2)
        self.assertFinding(result, r"^row 2: check c: unfilled row")

    def test_mutated_old_column_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [
            [
                "1",
                FE_SOURCE,
                "Route renders the tree",
                BE_HOME,
                "Route renders the tree",
                "",
            ]
        ]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check b")

    def test_unknown_final_home_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], "ayokoding-web-api-e2e", "Route renders the tree")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check c: unknown final_home")

    def test_user_facing_row_dropped_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], DROPPED, reason="Replacement proof: elsewhere")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check d: user-facing row dropped")

    def test_dropped_row_with_empty_drop_reason_is_a_finding(self):
        old = [["1", BACKEND_SOURCE, "Api only route"]]
        mapping = [mapped(old[0], DROPPED, reason="")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check d: .*drop_reason")

    def test_dropped_row_that_gives_a_final_title_is_a_finding(self):
        old = [["1", BACKEND_SOURCE, "Api only route"]]
        mapping = [
            mapped(old[0], DROPPED, "Route renders the tree", "Replacement proof: x")
        ]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check d: .*final_scenario_title")

    def test_non_dropped_row_with_drop_reason_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "Route renders the tree", "not needed")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check e: .*drop_reason")

    def test_non_dropped_row_without_final_title_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check e: .*final_scenario_title")


class TitleBindingTest(CheckerCase):
    def test_title_missing_from_every_feature_is_a_finding(self):
        old = [["1", BE_SOURCE, "Route renders the tree"]]
        mapping = [mapped(old[0], BE_HOME, "No such scenario")]
        result = self.run_checker(old, mapping, expected=1)
        self.assertFinding(result, r"^row 1: check f: .*missing from every feature")

    def test_title_bound_only_by_the_other_home_is_a_finding(self):
        old = [
            ["1", BE_SOURCE, "Page shows banner"],
            ["2", FE_SOURCE, "Route renders the tree"],
        ]
        mapping = [
            mapped(old[0], BE_HOME, "Page shows banner"),
            mapped(old[1], FE_HOME, "Route renders the tree"),
        ]
        result = self.run_checker(old, mapping, expected=2)
        self.assertFinding(result, r"^row 1: check f: .*bound by the other home")
        self.assertRegex(
            result.stdout,
            re.compile(r"^row 2: check f: .*bound by the other home", re.MULTILINE),
        )


class FindingCapTest(CheckerCase):
    def test_findings_are_capped_at_25_lines_and_total_is_printed(self):
        count = 30
        old = [
            [str(i), BE_SOURCE, "Route renders the tree"] for i in range(1, count + 1)
        ]
        mapping = [mapped(row, "", "", "") for row in old]
        result = self.run_checker(old, mapping, expected=count)
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn(f"{count} findings", result.stdout)
        finding_lines = [
            line for line in result.stdout.splitlines() if line.startswith("row ")
        ]
        self.assertEqual(len(finding_lines), 25)


if __name__ == "__main__":
    unittest.main()
