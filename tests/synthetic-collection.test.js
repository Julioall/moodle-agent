import assert from "node:assert/strict";
import { test } from "node:test";
import { collectSyntheticPages } from "../dist/agent-core/synthetic-collection.js";

const scope = { installationId: "fixture", accountScope: "synthetic", taskId: "test", filterKey: "all" };
const firstUrl = "https://fixture.invalid/table?page=1";
const secondUrl = "https://fixture.invalid/table?page=2";

function response(url) {
  const first = url === firstUrl;
  return {
    url,
    nextHref: first ? "/table?page=2" : null,
    observation: {
      status: "observed", page: first ? 1 : 2, nextPage: first ? 2 : null,
      expectedRecords: 2, filters: "all", columns: ["Atividade"],
      records: [{ id: first ? "a" : "b", cells: ["Simulação"] }],
    },
  };
}

test("traverses an observed next link and reconciles exact source URLs", async () => {
  const result = await collectSyntheticPages(async url => response(url), scope, 2);
  assert.equal(result.reason, "end");
  assert.equal(result.coverage.status, "complete");
  assert.deepEqual(result.pages.map(page => page.url), [firstUrl, secondUrl]);
});

test("rejects any destination outside the permitted next route before requesting it", async () => {
  for (const nextHref of ["/table?page=1", "/table?page=2&mode=edit", "https://other.invalid/", null]) {
    const requests = [];
    const result = await collectSyntheticPages(async url => {
      requests.push(url);
      return { ...response(url), nextHref };
    }, scope, 3);
    assert.equal(result.reason, "failed");
    assert.deepEqual(requests, [firstUrl]);
    assert.equal(result.pages.length, 0);
  }
});

test("stops on page budget, redirected response, or access denial", async () => {
  assert.equal((await collectSyntheticPages(async url => response(url), scope, 1)).reason, "budget");
  assert.equal((await collectSyntheticPages(async url => ({ ...response(url), url: secondUrl }), scope, 2)).reason, "failed");
  const denied = await collectSyntheticPages(async url => url === firstUrl ? response(url) : {
    url, nextHref: null, observation: { status: "forbidden" },
  }, scope, 2);
  assert.equal(denied.reason, "forbidden");
  assert.equal(denied.coverage.status, "partial");
});

test("reports conflicting evidence even after reaching the final page", async () => {
  const { checkpoint } = await collectSyntheticPages(async url => response(url), scope, 1);
  const result = await collectSyntheticPages(async url => {
    const page = response(url);
    if (url === secondUrl) page.observation.expectedRecords += 1;
    return page;
  }, scope, 2, undefined, checkpoint);
  assert.equal(result.reason, "inconsistent");
  assert.equal(result.coverage.status, "inconsistent");
  assert.equal(result.coverage.expectedRecords, null);
  assert.deepEqual(result.checkpoint, checkpoint);
});

test("stops before following another page after seeing duplicate records", async () => {
  const visits = [];
  const result = await collectSyntheticPages(async url => {
    visits.push(url);
    assert.ok(url === firstUrl || url === secondUrl);
    const page = response(url);
    if (url === secondUrl) {
      page.observation.records[0].id = "a";
      page.observation.nextPage = 3;
      page.nextHref = "/table?page=3";
    }
    return page;
  }, scope, 3);
  assert.deepEqual(visits, [firstUrl, secondUrl]);
  assert.equal(result.reason, "inconsistent");
  assert.equal(result.coverage.duplicates, 1);
  assert.deepEqual(result.checkpoint.pageDigests, []);
});

test("discards an in-flight observation after cancellation", async () => {
  const controller = new AbortController();
  const result = await collectSyntheticPages(async (url, signal) => {
    assert.equal(signal, controller.signal);
    controller.abort();
    return response(url);
  }, scope, 2, controller.signal);
  assert.equal(result.reason, "cancelled");
  assert.equal(result.pages.length, 0);
});

test("revalidates the checkpoint prefix and resumes without duplicate records", async () => {
  const first = await collectSyntheticPages(async url => response(url), scope, 1);
  const checkpoint = JSON.parse(JSON.stringify(first.checkpoint));
  const visited = [];
  const resumed = await collectSyntheticPages(async url => {
    visited.push(url);
    return response(url);
  }, scope, 2, undefined, checkpoint);
  assert.deepEqual(visited, [firstUrl, secondUrl]);
  assert.equal(resumed.coverage.status, "complete");
  assert.equal(resumed.coverage.duplicates, 0);
});

test("rejects a different scope and stops on changed content in the checkpoint prefix", async () => {
  const { checkpoint } = await collectSyntheticPages(async url => response(url), scope, 1);
  await assert.rejects(
    collectSyntheticPages(async () => assert.fail("unexpected visit"),
      { ...scope, accountScope: "different" }, 2, undefined, checkpoint),
    /Invalid laboratory checkpoint/,
  );
  const changed = await collectSyntheticPages(async url => {
    assert.equal(url, firstUrl);
    const page = response(url);
    page.observation.records[0].cells[0] = "Changed";
    return page;
  }, scope, 2, undefined, checkpoint);
  assert.equal(changed.reason, "inconsistent");
  assert.equal(changed.pages.length, 0);
  assert.deepEqual(changed.checkpoint, checkpoint);
});
