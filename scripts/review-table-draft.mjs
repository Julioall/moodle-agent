import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readTableDraft } from "../dist/tool-builder/table-draft.js";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";

const [path, expectedDigest, expectedColumn = "Estado", expectedOperation = "count-by-column", ...extra] = process.argv.slice(2);
const expectedResults = new Map([
  ["Estado", [{ value: "Encerrada", count: 2 }, { value: "Aberta", count: 1 }]],
  ["Atividade", [{ value: "Oficina", count: 1 }, { value: "Simulação", count: 1 }, { value: "Prática", count: 1 }]],
]);
if (!path || !/^[a-f0-9]{64}$/.test(expectedDigest ?? "") || !expectedResults.has(expectedColumn) ||
    !["count-by-column", "distinct-by-column"].includes(expectedOperation) || extra.length) {
  throw new Error("Provide the proposal file, its digest, and optionally the expected column and operation.");
}
const draft = readTableDraft(JSON.parse(await readFile(path, "utf8")));
assert.equal(draft.digest, expectedDigest, "Proposal does not match the recorded digest");

const reference = {
  status: "observed", page: 1, nextPage: null, filters: "all", expectedRecords: 3,
  columns: ["Atividade", "Estado"],
  records: [
    { id: "r1", cells: ["Oficina", "Encerrada"] },
    { id: "r2", cells: ["Simulação", "Encerrada"] },
    { id: "r3", cells: ["Prática", "Aberta"] },
  ],
};
const recipe = draft.manifest.recipe;
assert.equal(recipe.column, expectedColumn, "The proposal did not match the independently selected column");
assert.equal(recipe.operation, expectedOperation, "The proposal did not match the independently selected operation");
const expectedCounts = expectedResults.get(expectedColumn);
const expected = expectedOperation === "count-by-column" ? expectedCounts : expectedCounts.map(({ value }) => value);
assert.deepEqual(runTableRecipe(recipe, [reference]), expected);
assert.throws(() => runTableRecipe(recipe, [{ ...reference, records: reference.records.slice(0, 2) }]),
  /Incomplete table input/);
const changedColumns = reference.columns.map(column => column === expectedColumn ? "Mudou" : column);
assert.throws(() => runTableRecipe(recipe, [{ ...reference, columns: changedColumns }]),
  /Recipe column is missing or ambiguous/);

console.log(JSON.stringify({
  state: draft.state,
  digest: draft.digest,
  manifest: draft.manifest,
  checks: ["reference-output", "reject-incomplete-input", "reject-missing-column"],
}, null, 2));
