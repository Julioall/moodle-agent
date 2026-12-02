import { parseProposedManifest } from "./shared/tool-builder/table-manifest.js";
import { runTableRecipe } from "./shared/tool-runtime/table-recipe.js";
import { tableReviewFixture } from "./shared/tool-runtime/table-review-fixture.js";

const input = document.querySelector("#proposal-file");
const status = document.querySelector("#proposal-status");
const details = document.querySelector("#proposal-details");
const preview = document.querySelector("#proposal-preview");
const previewStatus = document.querySelector("#preview-status");
const previewResults = document.querySelector("#preview-results");
const reportReview = document.querySelector("#report-review");
const reportInput = document.querySelector("#verification-file");
const reportStatus = document.querySelector("#verification-status");
const reportDetails = document.querySelector("#verification-details");
let selectedDraft;
let selection = 0;

async function readReviewJson(file) {
  if (file.size === 0 || file.size > 4096) throw new Error("Invalid review file size");
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength !== file.size) throw new Error("Review file changed during read");
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

input.addEventListener("change", async () => {
  const revision = ++selection;
  const file = input.files[0];
  details.hidden = true;
  preview.hidden = true;
  previewResults.hidden = true;
  previewResults.replaceChildren();
  previewStatus.textContent = "";
  selectedDraft = undefined;
  reportReview.hidden = true;
  reportDetails.hidden = true;
  reportInput.value = "";
  reportStatus.textContent = "";
  status.textContent = "";
  if (!file) return;

  try {
    const proposal = await readReviewJson(file);
    const manifest = await validateProposal(proposal);
    if (revision !== selection) return;
    document.querySelector("#proposal-tool").textContent = `${manifest.id} · ${manifest.version}`;
    document.querySelector("#proposal-column").textContent = manifest.recipe.column;
    document.querySelector("#proposal-operation").textContent = manifest.recipe.operation === "count-by-column"
      ? "Contar por valor"
      : "Listar valores distintos";
    document.querySelector("#proposal-digest").textContent = proposal.digest;
    status.textContent = "Proposta disponível para revisão.";
    details.hidden = false;
    selectedDraft = { manifest, digest: proposal.digest };
    preview.hidden = false;
    reportReview.hidden = false;
  } catch {
    if (revision === selection) status.textContent = "Arquivo inválido ou conteúdo alterado.";
  }
});


preview.addEventListener("click", () => {
  if (!selectedDraft) return;
  previewResults.replaceChildren();
  previewResults.hidden = true;
  try {
    const rows = runTableRecipe(selectedDraft.manifest.recipe, tableReviewFixture);
    for (const row of rows) {
      const item = document.createElement("li");
      item.textContent = typeof row === "string" ? row : `${row.value} (${row.count})`;
      previewResults.append(item);
    }
    previewResults.hidden = rows.length === 0;
    previewStatus.textContent = rows.length ? "Prévia sintética concluída." : "A prévia não retornou valores.";
  } catch {
    previewStatus.textContent = "A proposta não pôde ser executada com a tabela sintética.";
  }
});

reportInput.addEventListener("change", async () => {
  reportDetails.hidden = true;
  reportStatus.textContent = "";
  const file = reportInput.files[0];
  const draft = selectedDraft;
  if (!file || !draft) return;
  const isCurrent = () => selectedDraft === draft && reportInput.files[0] === file;
  try {
    const report = await readReviewJson(file);
    if (!isCurrent()) return;
    const checks = ["reference-output", "reject-unknown-operation", "reject-oversized-input", "observe-confinement"];
    if (!report || typeof report !== "object" || Object.keys(report).length !== 10 ||
        report.version !== 1 || report.kind !== "laboratory-recipe-verification" || report.state !== "proposed" ||
        report.draftDigest !== draft.digest || report.scope !== draft.manifest.scope ||
        report.operation !== draft.manifest.recipe.operation || report.column !== draft.manifest.recipe.column ||
        typeof report.image !== "string" || !/^sha256:[a-f0-9]{64}$/.test(report.image) ||
        typeof report.verifiedAt !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(report.verifiedAt) ||
        !Array.isArray(report.passed) || report.passed.length !== checks.length ||
        !checks.every(check => report.passed.includes(check))) throw new Error("Invalid report");
    document.querySelector("#verification-image").textContent = report.image;
    document.querySelector("#verification-time").textContent = report.verifiedAt;
    reportDetails.hidden = false;
    reportStatus.textContent = "Relatório corresponde à proposta. A proposta segue em revisão.";
  } catch {
    if (isCurrent()) reportStatus.textContent = "Relatório inválido ou incompatível com a proposta.";
  }
});

async function validateProposal(proposal) {
  const { manifest, digest: expected } = parseProposedManifest(proposal);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(manifest)));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  if (digest !== expected) throw new Error("Digest mismatch");
  return manifest;
}
