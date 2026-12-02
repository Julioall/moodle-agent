import { createHash } from "node:crypto";
import { parseProposedManifest, tableManifest, type Manifest } from "./table-manifest.js";

function draftFor(manifest: Manifest) {
  return Object.freeze({
    state: "proposed",
    manifest,
    digest: createHash("sha256").update(JSON.stringify(manifest)).digest("hex"),
  } as const);
}

export function prepareTableDraft(candidate: unknown, id: string, version: string) {
  return draftFor(tableManifest(candidate, id, version));
}

export function readTableDraft(input: unknown) {
  const { manifest, digest } = parseProposedManifest(input);
  const verified = draftFor(manifest);
  if (verified.digest !== digest) throw new Error("Table draft digest mismatch");
  return verified;
}

export function reviewTableDraftRevision(previousInput: unknown, candidateInput: unknown) {
  const previous = readTableDraft(previousInput);
  const candidate = readTableDraft(candidateInput);
  if (previous.manifest.id !== candidate.manifest.id || previous.manifest.scope !== candidate.manifest.scope) {
    throw new Error("Table draft revision changed identity or scope");
  }
  const priorVersion = previous.manifest.version.split(".").map(Number);
  const candidateVersion = candidate.manifest.version.split(".").map(Number);
  const firstDifference = candidateVersion.findIndex((part, index) => part !== priorVersion[index]);
  if (firstDifference === -1 || candidateVersion[firstDifference]! < priorVersion[firstDifference]!) {
    throw new Error("Table draft revision must increase the version");
  }
  return { state: "proposed", previousDigest: previous.digest, candidateDigest: candidate.digest } as const;
}

export function proposeRenamedTableColumn(
  previousInput: unknown,
  version: string,
  observedColumns: readonly string[],
  replacementColumn: string,
) {
  const previous = readTableDraft(previousInput);
  const { id, recipe } = previous.manifest;
  if (observedColumns.includes(recipe.column) || !observedColumns.includes(replacementColumn) ||
      new Set(observedColumns).size !== observedColumns.length) {
    throw new Error("Table column rename is missing or ambiguous");
  }
  const candidate = prepareTableDraft({ ...recipe, column: replacementColumn }, id, version);
  reviewTableDraftRevision(previous, candidate);
  return candidate;
}
