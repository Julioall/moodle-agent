import assert from "node:assert/strict";
import { test } from "node:test";
import { probeOpenAI } from "../dist/model-providers/openai-probe.js";

test("sends only a constant synthetic probe to the OpenAI Responses API", async () => {
  const result = await probeOpenAI("fixture-key", "fixture-model", async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.authorization, "Bearer fixture-key");
    const body = JSON.parse(options.body);
    assert.equal(body.store, false);
    assert.doesNotMatch(options.body, /fixture-key/);
    return Response.json({ status: "completed", output: [{
      type: "message", role: "assistant", content: [{ type: "output_text", text: "BLUE" }],
    }] });
  });
  assert.deepEqual(result, { status: "verified" });
});

test("reports failed requests without echoing the provider response", async () => {
  await assert.rejects(probeOpenAI("fixture-key", "fixture-model", async () => new Response("private", { status: 401 })),
    { message: "OpenAI laboratory probe failed (HTTP 401)" });
  await assert.rejects(probeOpenAI("fixture-key", "fixture-model", async () => new Response("private")),
    { message: "Invalid OpenAI laboratory response" });
});
