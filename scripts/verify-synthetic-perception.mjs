import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { assessCoverage } from "../dist/validation/coverage.js";

const playwrightPath = process.argv[2];
if (!playwrightPath) throw new Error("Pass the full path to Playwright's index.mjs.");
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const fixture = await readFile(new URL("../laboratory/fixtures/table-page.html", import.meta.url), "utf8");
const moduleSource = await readFile(new URL("../dist/perception/synthetic-table.js", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage();
  let html = fixture;
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "https://fixture.invalid/") {
      return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    }
    if (url === "https://fixture.invalid/synthetic-table.js") {
      return route.fulfill({ contentType: "text/javascript; charset=utf-8", body: moduleSource });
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
    .replace(/<tbody>.*?<\/tbody>/s, '<tbody><tr data-record-id="c"><td>Simulação C</td><td>Aberta</td></tr></tbody>');
  const second = await observe(secondFixture);
  assert.equal(second.status, "observed");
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
} finally {
  await browser.close();
}
