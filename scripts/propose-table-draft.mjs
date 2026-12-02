import { writeFile } from "node:fs/promises";
import { proposeSyntheticRecipe } from "../dist/model-providers/ollama-probe.js";
import { prepareTableDraft } from "../dist/tool-builder/table-draft.js";

const [goal, destination, ...extra] = process.argv.slice(2);
if (!goal?.trim() || !destination || extra.length) {
  throw new Error("Usage: node scripts/propose-table-draft.mjs 'synthetic goal' new-proposal.json");
}

const proposal = await proposeSyntheticRecipe(fetch, goal);
if (proposal.status === "unsupported") {
  console.log(JSON.stringify(proposal));
} else {
  const draft = prepareTableDraft(proposal.recipe, "synthetic-counts", "0.1.0");
  await writeFile(destination, JSON.stringify(draft, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ state: draft.state, digest: draft.digest }));
}
