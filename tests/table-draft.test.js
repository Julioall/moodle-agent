import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  prepareTableDraft, proposeRenamedTableColumn, readTableDraft, reviewTableDraftRevision,
} from "../dist/tool-builder/table-draft.js";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";
import { tableReviewFixture } from "../dist/tool-runtime/table-review-fixture.js";

const recipe = { version: 1, operation: "count-by-column", column: "Estado" };

test("proposes a same-scope revision for an explicitly mapped renamed column", () => {
  const previous = prepareTableDraft(recipe, "synthetic-counts", "1.0.0");
  const changed = { ...tableReviewFixture[0], columns: ["Atividade", "Situação"] };
  assert.throws(() => runTableRecipe(previous.manifest.recipe, [changed]), /missing or ambiguous/);
  const candidate = proposeRenamedTableColumn(previous, "1.0.1", changed.columns, "Situação");
  assert.equal(candidate.state, "proposed");
  assert.equal(candidate.manifest.recipe.operation, recipe.operation);
  assert.deepEqual(runTableRecipe(candidate.manifest.recipe, [changed]), [
    { value: "Encerrada", count: 2 }, { value: "Aberta", count: 1 },
  ]);
  for (const columns of [["Atividade"], ["Estado", "Situação"], ["Situação", "Situação"]]) {
    assert.throws(() => proposeRenamedTableColumn(previous, "1.0.1", columns, "Situação"),
      /rename is missing or ambiguous/);
  }
});

test("reviews a later version of the same proposed tool", () => {
  const previous = prepareTableDraft(recipe, "synthetic-counts", "1.9.3");
  const candidate = prepareTableDraft({ ...recipe, column: "Atividade" }, "synthetic-counts", "1.10.0");
  assert.deepEqual(reviewTableDraftRevision(previous, candidate), {
    state: "proposed", previousDigest: previous.digest, candidateDigest: candidate.digest,
  });
  for (const version of ["1.9.3", "1.9.2", "0.99.99"]) {
    assert.throws(() => reviewTableDraftRevision(previous, prepareTableDraft(recipe, "synthetic-counts", version)),
      /increase the version/);
  }
  assert.throws(() => reviewTableDraftRevision(previous, prepareTableDraft(recipe, "other-tool", "2.0.0")),
    /changed identity or scope/);
  assert.throws(() => reviewTableDraftRevision(previous, { ...candidate, digest: previous.digest }),
    /digest mismatch/);
});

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

test("revalidates serialized drafts and rejects substitution or activation claims", () => {
  const draft = prepareTableDraft(recipe, "synthetic-counts", "1.0.0");
  const envelope = JSON.parse(JSON.stringify(draft));
  assert.deepEqual(readTableDraft(envelope), draft);
  assert.throws(() => readTableDraft({ ...envelope, state: "active" }), /Invalid proposed table draft/);
  assert.throws(() => readTableDraft({ ...envelope, manifest: { ...envelope.manifest, scope: "moodle" } }),
    /Invalid table draft manifest/);
  envelope.manifest.recipe.column = "Atividade";
  assert.throws(() => readTableDraft(envelope), /Table draft digest mismatch/);
});
