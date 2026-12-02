import { parseProposedManifest } from "./shared/tool-builder/table-manifest.js";
import { runTableRecipe } from "./shared/tool-runtime/table-recipe.js";
import { tableReviewFixture } from "./shared/tool-runtime/table-review-fixture.js";

const input = document.querySelector("#proposal-file");
const status = document.querySelector("#proposal-status");
const details = document.querySelector("#proposal-details");
const preview = document.querySelector("#proposal-preview");
const previewStatus = document.querySelector("#preview-status");
const previewResults = document.querySelector("#preview-results");
let recipe;
let selection = 0;

input.addEventListener("change", async () => {
  const revision = ++selection;
  const file = input.files[0];
  details.hidden = true;
  preview.hidden = true;
  previewResults.hidden = true;
  previewResults.replaceChildren();
  previewStatus.textContent = "";
  recipe = undefined;
  status.textContent = "";
  if (!file) return;

  try {
    if (file.size > 4096) throw new Error("Proposal too large");
    const proposal = JSON.parse(await file.text());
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
    recipe = manifest.recipe;
    preview.hidden = false;
  } catch {
    if (revision === selection) status.textContent = "Arquivo inválido ou conteúdo alterado.";
  }
});


preview.addEventListener("click", () => {
  if (!recipe) return;
  previewResults.replaceChildren();
  previewResults.hidden = true;
  try {
    const rows = runTableRecipe(recipe, tableReviewFixture);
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

async function validateProposal(proposal) {
  const { manifest, digest: expected } = parseProposedManifest(proposal);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(manifest)));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  if (digest !== expected) throw new Error("Digest mismatch");
  return manifest;
}
