import assert from "node:assert/strict";
import { open } from "node:fs/promises";
import { readTableDraft } from "../dist/tool-builder/table-draft.js";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";
import { tableReviewFixture } from "../dist/tool-runtime/table-review-fixture.js";

export function verifyDraftReference({ draft, expected }) {
  const [reference] = tableReviewFixture;
  const recipe = draft.manifest.recipe;
  assert.deepEqual(runTableRecipe(recipe, [reference]), expected);
  assert.throws(() => runTableRecipe(recipe, [{ ...reference, records: reference.records.slice(0, 2) }]),
    /Incomplete table input/);
  const changedColumns = reference.columns.map(column => column === recipe.column ? "Mudou" : column);
  assert.throws(() => runTableRecipe(recipe, [{ ...reference, columns: changedColumns }]),
    /Recipe column is missing or ambiguous/);
  return ["reference-output", "reject-incomplete-input", "reject-missing-column"];
}

const expectedResults = new Map([
  ["Estado", [{ value: "Encerrada", count: 2 }, { value: "Aberta", count: 1 }]],
  ["Atividade", [{ value: "Oficina", count: 1 }, { value: "Simulação", count: 1 }, { value: "Prática", count: 1 }]],
]);

export async function loadDraftForReview(path, digest, column = "Estado", operation = "count-by-column") {
  const counts = expectedResults.get(column);
  if (!path || !/^[a-f0-9]{64}$/.test(digest ?? "") || !counts ||
      !["count-by-column", "distinct-by-column"].includes(operation)) {
    throw new Error("Provide the proposal file, its digest, and optionally the expected column and operation.");
  }
  const file = await open(path, "r");
  let input;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size === 0 || stat.size > 4096) throw new Error("Invalid laboratory draft file");
    const data = Buffer.alloc(4097);
    const { bytesRead } = await file.read(data, 0, data.length, 0);
    if (bytesRead !== stat.size) throw new Error("Laboratory draft file changed during read");
    try {
      input = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(data.subarray(0, bytesRead)));
    } catch {
      throw new Error("Invalid laboratory draft JSON");
    }
  } finally {
    await file.close();
  }
  const draft = readTableDraft(input);
  assert.equal(draft.digest, digest, "Proposal does not match the recorded digest");
  assert.equal(draft.manifest.recipe.column, column, "The proposal did not match the independently selected column");
  assert.equal(draft.manifest.recipe.operation, operation, "The proposal did not match the independently selected operation");
  const expected = operation === "count-by-column" ? counts : counts.map(({ value }) => value);
  return { draft, expected };
}
