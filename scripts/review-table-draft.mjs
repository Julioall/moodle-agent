import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { readTableDraft } from "../dist/tool-builder/table-draft.js";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";

const [path, expectedDigest] = process.argv.slice(2);
if (!path || !/^[a-f0-9]{64}$/.test(expectedDigest ?? "")) {
  throw new Error("Provide the proposal file and the digest recorded by the verification run.");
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
assert.deepEqual(runTableRecipe(recipe, [reference]), [
  { value: "Encerrada", count: 2 },
  { value: "Aberta", count: 1 },
]);
assert.throws(() => runTableRecipe(recipe, [{ ...reference, records: reference.records.slice(0, 2) }]),
  /Incomplete table input/);
assert.throws(() => runTableRecipe(recipe, [{ ...reference, columns: ["Atividade", "Mudou"] }]),
  /Recipe column is missing or ambiguous/);

console.log(JSON.stringify({
  state: draft.state,
  digest: draft.digest,
  manifest: draft.manifest,
  checks: ["reference-count", "reject-incomplete-input", "reject-missing-column"],
}, null, 2));
