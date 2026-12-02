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
