import assert from "node:assert/strict";
import { test } from "node:test";

import { oldSitePort } from "./parity-ports.ts";

test("the old site port defaults to 3101 when the override is unset or empty", () => {
  assert.equal(oldSitePort(undefined), 3101);
  assert.equal(oldSitePort(""), 3101);
});

test("the old site port takes a valid override", () => {
  assert.equal(oldSitePort("3292"), 3292);
});

test("the old site port rejects a value that is not a usable port", () => {
  for (const value of ["abc", "0", "70000", "3292.5", "-1"]) {
    assert.throws(() => oldSitePort(value), /DESIGN_PARITY_OLD_PORT/, `value ${value}`);
  }
});
