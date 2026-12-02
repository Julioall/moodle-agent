import { parseProposedManifest } from "./shared/tool-builder/table-manifest.js";

const input = document.querySelector("#proposal-file");
const status = document.querySelector("#proposal-status");
const details = document.querySelector("#proposal-details");
let selection = 0;

input.addEventListener("change", async () => {
  const revision = ++selection;
  const file = input.files[0];
  details.hidden = true;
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
  } catch {
    if (revision === selection) status.textContent = "Arquivo inválido ou conteúdo alterado.";
  }
});


async function validateProposal(proposal) {
  const { manifest, digest: expected } = parseProposedManifest(proposal);
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(manifest)));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
  if (digest !== expected) throw new Error("Digest mismatch");
  return manifest;
}
