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
