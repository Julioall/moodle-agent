import { reviewTableDraftRevision } from "../dist/tool-builder/table-draft.js";
import { loadDraftForReview } from "./table-draft-reference.mjs";

const args = process.argv.slice(2);
if (args.length !== 8) {
  throw new Error("Provide file, digest, column and operation for the previous draft and then for the candidate.");
}
const { draft: previous } = await loadDraftForReview(...args.slice(0, 4));
const { draft: candidate } = await loadDraftForReview(...args.slice(4));
console.log(JSON.stringify(reviewTableDraftRevision(previous, candidate)));
