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
