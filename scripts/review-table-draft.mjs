import { loadDraftForReview, verifyDraftReference } from "./table-draft-reference.mjs";

const [path, expectedDigest, expectedColumn = "Estado", expectedOperation = "count-by-column", ...extra] = process.argv.slice(2);
if (extra.length) throw new Error("Unexpected review arguments");
const { draft, expected } = await loadDraftForReview(path, expectedDigest, expectedColumn, expectedOperation);

console.log(JSON.stringify({
  state: draft.state,
  digest: draft.digest,
  manifest: draft.manifest,
  checks: verifyDraftReference({ draft, expected }),
}, null, 2));
