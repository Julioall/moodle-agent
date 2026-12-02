import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { prepareTableDraft } from "../dist/tool-builder/table-draft.js";

const recipe = { version: 1, operation: "count-by-column", column: "Estado" };

test("binds a proposed manifest to the exact recipe, identity, version and scope", () => {
  const draft = prepareTableDraft(recipe, "synthetic-counts", "1.0.0");
  assert.equal(draft.state, "proposed");
  assert.deepEqual(draft.manifest, {
    schemaVersion: 1, id: "synthetic-counts", version: "1.0.0", scope: "synthetic-table", recipe,
  });
  const canonical = '{"schemaVersion":1,"id":"synthetic-counts","version":"1.0.0","scope":"synthetic-table",' +
    '"recipe":{"version":1,"operation":"count-by-column","column":"Estado"}}';
  assert.equal(draft.digest, createHash("sha256").update(canonical).digest("hex"));
  assert.notEqual(prepareTableDraft(recipe, "synthetic-counts", "1.0.1").digest, draft.digest);
  assert.notEqual(prepareTableDraft(recipe, "other", "1.0.0").digest, draft.digest);
  assert.notEqual(prepareTableDraft({ ...recipe, column: "Atividade" }, "synthetic-counts", "1.0.0").digest, draft.digest);
  assert.throws(() => { draft.manifest.recipe.column = "Alterado"; }, TypeError);
});

test("invalid identity and unexpected authority claims do not become a draft", () => {
  assert.throws(() => prepareTableDraft(recipe, "../unsafe", "1.0.0"), /Invalid draft identity/);
  assert.throws(() => prepareTableDraft(recipe, "synthetic-counts", "1.0"), /Invalid draft identity/);
  assert.throws(() => prepareTableDraft({ ...recipe, state: "active" }, "synthetic-counts", "1.0.0"),
    /Invalid table recipe/);
});
