import { reviewTableDraftRevision } from "../dist/tool-builder/table-draft.js";
import { loadDraftForReview, verifyDraftReference } from "./table-draft-reference.mjs";

const args = process.argv.slice(2);
if (args.length !== 8) {
  throw new Error("Provide file, digest, column and operation for the previous draft and then for the candidate.");
}
const previous = await loadDraftForReview(...args.slice(0, 4));
const candidate = await loadDraftForReview(...args.slice(4));
const revision = reviewTableDraftRevision(previous.draft, candidate.draft);
console.log(JSON.stringify({
  ...revision, previousChecks: verifyDraftReference(previous), candidateChecks: verifyDraftReference(candidate),
}));
