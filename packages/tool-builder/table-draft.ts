import { createHash } from "node:crypto";
import { parseTableRecipe, type TableRecipe } from "../tool-runtime/table-recipe.js";

type Manifest = Readonly<{
  schemaVersion: 1;
  id: string;
  version: string;
  scope: "synthetic-table";
  recipe: TableRecipe;
}>;

function fingerprint(manifest: Manifest): string {
  return createHash("sha256").update(JSON.stringify(manifest)).digest("hex");
}

export function prepareTableDraft(candidate: unknown, id: string, version: string) {
  if (!/^[a-z][a-z0-9-]{0,47}$/.test(id) ||
      !/^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$/.test(version)) {
    throw new Error("Invalid draft identity");
  }
  const manifest: Manifest = Object.freeze({
    schemaVersion: 1,
    id,
    version,
    scope: "synthetic-table",
    recipe: Object.freeze(parseTableRecipe(candidate)),
  });
  return Object.freeze({
    state: "proposed",
    manifest,
    digest: fingerprint(manifest),
  } as const);
}

export function readTableDraft(input: unknown) {
  if (!input || typeof input !== "object" || Object.keys(input).length !== 3 ||
      !("state" in input) || input.state !== "proposed" ||
      !("manifest" in input) || !input.manifest || typeof input.manifest !== "object" ||
      !("digest" in input) || typeof input.digest !== "string") {
    throw new Error("Invalid proposed table draft");
  }
  const manifest = input.manifest;
  if (Object.keys(manifest).length !== 5 ||
      !("schemaVersion" in manifest) || manifest.schemaVersion !== 1 ||
      !("scope" in manifest) || manifest.scope !== "synthetic-table" ||
      !("id" in manifest) || typeof manifest.id !== "string" ||
      !("version" in manifest) || typeof manifest.version !== "string" ||
      !("recipe" in manifest)) throw new Error("Invalid table draft manifest");
  const verified = prepareTableDraft(manifest.recipe, manifest.id, manifest.version);
  if (verified.digest !== input.digest) throw new Error("Table draft digest mismatch");
  return verified;
}
