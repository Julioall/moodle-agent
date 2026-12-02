import { writeFile } from "node:fs/promises";
import { proposeSyntheticRecipe } from "../dist/model-providers/ollama-probe.js";
import { prepareTableDraft, reviewTableDraftRevision } from "../dist/tool-builder/table-draft.js";
import { loadDraftForReview } from "./table-draft-reference.mjs";

const [goal, destination, ...extra] = process.argv.slice(2);
if (!goal?.trim() || !destination || (extra.length && (extra.length !== 6 || extra[0] !== "--revise"))) {
  throw new Error("Usage: node scripts/propose-table-draft.mjs 'synthetic goal' new-proposal.json [--revise previous.json DIGEST COLUMN OPERATION NEW_VERSION]");
}

const previous = extra.length ? await loadDraftForReview(...extra.slice(1, 5)) : undefined;
const id = previous?.draft.manifest.id ?? "synthetic-counts";
const version = previous ? extra[5] : "0.1.0";
if (previous) {
  const versionCheck = prepareTableDraft(previous.draft.manifest.recipe, id, version);
  reviewTableDraftRevision(previous.draft, versionCheck);
}
const proposal = await proposeSyntheticRecipe(fetch, goal);
if (proposal.status === "unsupported") {
  console.log(JSON.stringify(proposal));
} else {
  const draft = prepareTableDraft(proposal.recipe, id, version);
  await writeFile(destination, JSON.stringify(draft, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ state: draft.state, digest: draft.digest }));
}
