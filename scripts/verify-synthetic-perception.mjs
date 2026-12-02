import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { assessCoverage } from "../dist/validation/coverage.js";
import { collectSyntheticPages } from "../dist/agent-core/synthetic-collection.js";
import {
  exportSyntheticCheckpointBackup, loadSyntheticCheckpoint, restoreSyntheticCheckpointBackup, saveSyntheticCheckpoint,
} from "../dist/memory/synthetic-checkpoints.js";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";
import { proposeSyntheticRecipe } from "../dist/model-providers/ollama-probe.js";
import { prepareTableDraft, readTableDraft } from "../dist/tool-builder/table-draft.js";

const playwrightPath = process.argv[2];
if (!playwrightPath) throw new Error("Pass the full path to Playwright's index.mjs.");
const proposalOption = process.argv.indexOf("--proposal-file");
const proposalFile = proposalOption === -1 ? undefined : process.argv[proposalOption + 1];
if (proposalOption !== -1 && (!proposalFile || proposalFile.startsWith("--") || !process.argv.includes("--propose"))) {
  throw new Error("Use --propose with --proposal-file followed by an unused destination file.");
}
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const fixture = await readFile(new URL("../laboratory/fixtures/table-page.html", import.meta.url), "utf8");
const moduleSource = await readFile(new URL("../dist/perception/synthetic-table.js", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage();
  let html = fixture;
  const requestedPages = [];
  let paginatedFixtures = new Map();
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "https://fixture.invalid/") {
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    }
    if (url === "https://fixture.invalid/synthetic-table.js") {
      return route.fulfill({ contentType: "text/javascript; charset=utf-8", body: moduleSource });
    }
    if (paginatedFixtures.has(url)) {
      requestedPages.push(url);
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: paginatedFixtures.get(url) });
    }
    return route.abort();
  });

  async function observe(variant) {
    html = variant;
    await page.goto("https://fixture.invalid/");
    return page.evaluate(async () => {
      const { observeSyntheticTable } = await import("/synthetic-table.js");
      return observeSyntheticTable(document.querySelector("main"));
    });
  }

  const first = await observe(fixture);
  assert.deepEqual(first, {
    status: "observed", page: 1, nextPage: 2, expectedRecords: 3, filters: "all",
    columns: ["Atividade", "Estado"],
    records: [
      { id: "a", cells: ["Simulação A", "Aberta"] },
      { id: "b", cells: ["Simulação B", "Encerrada"] },
    ],
  });
  const secondFixture = fixture.replace('data-page="1"', 'data-page="2"')
    .replace('data-next="2"', 'data-next="end"')
    .replace(/<tbody>.*?<\/tbody>/s, '<tbody><tr data-record-id="c"><td>Simulação C</td><td>Aberta</td></tr></tbody>')
    .replace('<a rel="next" href="/table?page=2">Próxima página</a>', "");
  const second = await observe(secondFixture);
  assert.equal(second.status, "observed");
  html = secondFixture.replace("<main ", '<main aria-busy="true" ')
    .replace(/<tbody>.*?<\/tbody>/s, "<tbody></tbody>");
  await page.goto("https://fixture.invalid/");
  const delayed = await page.evaluate(async () => {
    const { observeSyntheticTable } = await import("/synthetic-table.js");
    const root = document.querySelector("main");
    const before = observeSyntheticTable(root);
    await new Promise(resolve => requestAnimationFrame(resolve));
    const row = root.querySelector("tbody").insertRow();
    row.dataset.recordId = "c";
    row.insertCell().textContent = "Simulação C";
    row.insertCell().textContent = "Aberta";
    const whileBusy = observeSyntheticTable(root);
    root.setAttribute("aria-busy", "false");
    return { before, whileBusy, after: observeSyntheticTable(root) };
  });
  assert.deepEqual(delayed, {
    before: { status: "unknown" }, whileBusy: { status: "unknown" }, after: second,
  });
  const scope = { installationId: "fixture", accountScope: "synthetic", taskId: "test", filterKey: "all" };
  const evidence = observation => ({
    scope: { ...scope, filterKey: observation.filters },
    page: observation.page,
    nextPage: observation.nextPage,
    expectedRecords: observation.expectedRecords,
    recordIds: observation.records.map(record => record.id),
  });
  assert.equal(assessCoverage(scope, [evidence(first)]).status, "partial");
  assert.equal(assessCoverage(scope, [evidence(first), evidence(second)]).status, "complete");
  const duplicate = await observe(secondFixture.replace('record-id="c"', 'record-id="b"'));
  assert.equal(assessCoverage(scope, [evidence(first), evidence(duplicate)]).status, "inconsistent");
  const filtered = await observe(secondFixture.replace('filters="all"', 'filters="open"'));
  assert.throws(() => assessCoverage(scope, [evidence(first), evidence(filtered)]), /different collection scope/);

  const firstUrl = "https://fixture.invalid/table?page=1";
  const secondUrl = "https://fixture.invalid/table?page=2";
  paginatedFixtures = new Map([[firstUrl, fixture], [secondUrl, secondFixture]]);
  async function visit(url) {
    await page.goto(url, { timeout: 5000 });
    return page.evaluate(async () => {
      const { observeSyntheticTable } = await import("/synthetic-table.js");
      const root = document.querySelector("main");
      const links = root.querySelectorAll(':scope > a[rel="next"]');
      return {
        url: location.href,
        nextHref: links.length === 0 ? null :
          links.length === 1 ? links[0].getAttribute("href") ?? "" : "",
        observation: observeSyntheticTable(root),
      };
    });
  }
  const traversed = await collectSyntheticPages(visit, scope, 2);
  assert.equal(traversed.reason, "end");
  assert.equal(traversed.coverage.status, "complete");
  assert.deepEqual(requestedPages, [firstUrl, secondUrl]);
  const expectedRecipe = { version: 1, operation: "count-by-column", column: "Estado" };
  let recipe = expectedRecipe;
  let proposal;
  if (process.argv.includes("--propose")) {
    const draft = await proposeSyntheticRecipe();
    assert.equal(draft.status, "proposed");
    assert.deepEqual(draft.recipe, expectedRecipe);
    const staged = prepareTableDraft(draft.recipe, "synthetic-counts", "0.1.0");
    proposal = readTableDraft(JSON.parse(JSON.stringify(staged)));
    recipe = proposal.manifest.recipe;
  }
  assert.deepEqual(runTableRecipe(recipe, traversed.pages.map(({ table }) => table)),
    [{ value: "Aberta", count: 2 }, { value: "Encerrada", count: 1 }]);
  requestedPages.length = 0;
  const partial = await collectSyntheticPages(visit, scope, 1);
  const prefix = join(tmpdir(), "moodle-agent-perception-");
  const checkpointDirectory = await mkdtemp(prefix);
  try {
    const reference = await saveSyntheticCheckpoint(checkpointDirectory, partial.checkpoint);
    const key = randomBytes(32);
    const backup = await exportSyntheticCheckpointBackup(checkpointDirectory, scope, reference, key);
    const backupFile = join(checkpointDirectory, "checkpoint.backup");
    await writeFile(backupFile, backup, { flag: "wx" });
    const destination = join(checkpointDirectory, "restored");
    assert.equal(await restoreSyntheticCheckpointBackup(destination, scope, reference, key, await readFile(backupFile)), reference);
    const stored = await loadSyntheticCheckpoint(destination, scope, reference);
    assert.ok(stored);
    const resumed = await collectSyntheticPages(visit, scope, 2, undefined, stored);
    assert.equal(resumed.coverage.status, "complete");
    assert.equal(resumed.coverage.duplicates, 0);
  } finally {
    assert.ok(checkpointDirectory.startsWith(prefix) && checkpointDirectory.length > prefix.length);
    await rm(checkpointDirectory, { recursive: true, force: true });
  }
  assert.deepEqual(requestedPages, [firstUrl, firstUrl, secondUrl]);
  requestedPages.length = 0;
  const thirdUrl = "https://fixture.invalid/table?page=3";
  paginatedFixtures.set(thirdUrl, secondFixture);
  paginatedFixtures.set(secondUrl, secondFixture
    .replace('record-id="c"', 'record-id="b"')
    .replace('data-next="end"', 'data-next="3"')
    .replace("</main>", '<a rel="next" href="/table?page=3">Próxima página</a></main>'));
  const conflicting = await collectSyntheticPages(visit, scope, 3);
  assert.equal(conflicting.reason, "inconsistent");
  assert.equal(conflicting.coverage.duplicates, 1);
  assert.deepEqual(conflicting.checkpoint.pageDigests, []);
  assert.deepEqual(requestedPages, [firstUrl, secondUrl]);

  requestedPages.length = 0;
  paginatedFixtures.set(firstUrl, fixture.replace('href="/table?page=2"', 'href="/table?page=2&mode=edit"'));
  const rejected = await collectSyntheticPages(visit, scope, 2);
  assert.equal(rejected.reason, "failed");
  assert.deepEqual(requestedPages, [firstUrl]);

  for (const [variant, status] of [
    [fixture.replace('fixture="moodle-table-v1"', 'fixture="different"'), "unknown"],
    [fixture.replace('state="ready"', 'state="denied"'), "forbidden"],
    [fixture.replace('state="ready"', 'state="expired"'), "unavailable"],
    [fixture.replace("<main ", '<main aria-busy="true" '), "unknown"],
    [fixture.replace("<td>Aberta</td>", '<td hidden>Aberta</td>'), "failed"],
    [fixture.replace("<td>Aberta</td>", '<td><input value="synthetic-secret"></td>'), "failed"],
    [fixture.replace("<td>Aberta</td>", '<td colspan="2">Aberta</td>'), "failed"],
    [fixture.replace('data-next="2"', 'data-next="4"'), "failed"],
  ]) {
    assert.deepEqual(await observe(variant), { status });
  }
  console.log(`PASS: DOM observation and coverage in Chromium ${browser.version()}`);
  if (proposal) {
    if (proposalFile) await writeFile(proposalFile, JSON.stringify(proposal, null, 2) + "\n", { flag: "wx" });
    console.log(`Verified laboratory draft: ${proposal.digest}`);
  }
} finally {
  await browser.close();
}
