import assert from "node:assert/strict";
import { test } from "node:test";
import { assessCoverage } from "../dist/validation/coverage.js";

const scope = {
  installationId: "synthetic-installation",
  accountScope: "synthetic-account",
  taskId: "synthetic-task",
  filterKey: "all",
};

function page(page, nextPage, expectedRecords, recordIds) {
  return { scope, page, nextPage, expectedRecords, recordIds };
}

test("reconciles out-of-order pages with an announced total", () => {
  assert.deepEqual(assessCoverage(scope, [
    page(2, null, 3, ["c"]),
    page(1, 2, 3, ["a", "b"]),
  ]), {
    status: "complete",
    expectedRecords: 3,
    collectedRecords: 3,
    pagesRead: 2,
    duplicates: 0,
    coverage: 1,
    snapshotConsistency: "unknown",
  });
});

test("distinguishes confirmed zero from an unknown denominator", () => {
  assert.equal(assessCoverage(scope, [page(1, null, 0, [])]).status, "complete");
  assert.equal(assessCoverage(scope, [page(1, null, null, [])]).status, "unknown");
  assert.equal(assessCoverage(scope, []).coverage, null);
});

test("keeps coverage partial across gaps even when counts match", () => {
  assert.equal(assessCoverage(scope, [
    page(1, 2, 2, ["a"]),
    page(3, null, 2, ["b"]),
  ]).status, "partial");
  assert.equal(assessCoverage(scope, [page(1, null, 2, ["a"])]).status, "partial");
});

test("identifies conflicting totals, terminal pages and duplicate records", () => {
  const duplicate = assessCoverage(scope, [page(1, 2, 2, ["a"]), page(2, null, 2, ["a"])]);
  assert.equal(duplicate.duplicates, 1);
  assert.equal(duplicate.status, "inconsistent");
  assert.equal(duplicate.coverage, null);
  assert.equal(assessCoverage(scope, [
    page(1, 2, 1, ["a"]),
    page(2, null, 2, ["b"]),
  ]).expectedRecords, null);
  assert.equal(assessCoverage(scope, [
    page(1, null, 2, ["a"]),
    page(2, null, 2, ["b"]),
  ]).status, "inconsistent");
  assert.equal(assessCoverage(scope, [page(1, null, 0, ["a"])]).status, "inconsistent");
});

test("rejects scope changes, invalid evidence and repeated pages", () => {
  for (const key of Object.keys(scope)) {
    assert.throws(() => assessCoverage({ ...scope, [key]: "other" }, [
      page(1, null, 0, []),
    ]), /different collection scope/);
  }
  assert.throws(() => assessCoverage(scope, [page(1, 1, 0, [])]), /Invalid page/);
  assert.throws(() => assessCoverage(scope, [page(1, null, -1, [])]), /Invalid page/);
  assert.throws(() => assessCoverage(scope, [page(1, null, 1, [" "])]), /Invalid page/);
  const first = page(1, null, 0, []);
  assert.throws(() => assessCoverage(scope, [first, first]), /Repeated page/);
});
