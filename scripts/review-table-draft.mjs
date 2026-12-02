import assert from "node:assert/strict";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";
import { tableReviewFixture } from "../dist/tool-runtime/table-review-fixture.js";
import { loadDraftForReview } from "./table-draft-reference.mjs";

const [path, expectedDigest, expectedColumn = "Estado", expectedOperation = "count-by-column", ...extra] = process.argv.slice(2);
if (extra.length) throw new Error("Unexpected review arguments");
const { draft, expected } = await loadDraftForReview(path, expectedDigest, expectedColumn, expectedOperation);

const [reference] = tableReviewFixture;
const recipe = draft.manifest.recipe;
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
