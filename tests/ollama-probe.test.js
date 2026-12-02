import assert from "node:assert/strict";
import { test } from "node:test";
import { probeLocalModel, proposeSyntheticRecipe } from "../dist/model-providers/ollama-probe.js";

function localResponse(response) {
  return Response.json({ model: "gemma3:1b", done: true, response });
}

test("requests a bounded synthetic response from the fixed local model", async () => {
  assert.deepEqual(await probeLocalModel(async (url, options) => {
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    const body = JSON.parse(options.body);
    assert.equal(body.model, "gemma3:1b");
    assert.equal(body.stream, false);
    assert.equal(body.keep_alive, 0);
    assert.equal(body.options.num_predict, 64);
    return localResponse('{"color":"blue"}');
  }), { model: "gemma3:1b", color: "blue" });
});

test("rejects model-generated fields and malformed response without reflecting its text", async () => {
  await assert.rejects(probeLocalModel(async () => localResponse('{"color":"blue","action":"write"}')),
    /Invalid local model output/);
  await assert.rejects(probeLocalModel(async () => localResponse("synthetic-secret")),
    { message: "Invalid JSON in local model response" });
});

test("rejects partial or oversized responses", async () => {
  await assert.rejects(probeLocalModel(async () => Response.json({ model: "gemma3:1b", done: false })),
    /Invalid local model envelope/);
  await assert.rejects(probeLocalModel(async () => new Response("x".repeat(32769))),
    /Local model response exceeds the limit/);
});

test("produces a recipe draft and rejects undeclared columns and permissions", async () => {
  const recipe = { version: 1, operation: "count-by-column", column: "Estado" };
  assert.deepEqual(await proposeSyntheticRecipe(async () => localResponse(JSON.stringify(recipe))),
    { status: "proposed", recipe });
  await assert.rejects(proposeSyntheticRecipe(async () =>
    localResponse(JSON.stringify({ ...recipe, column: "Secret" }))), /outside the laboratory scope/);
  await assert.rejects(proposeSyntheticRecipe(async () =>
    localResponse(JSON.stringify({ ...recipe, permissions: ["write"] }))), /Invalid table recipe/);
});

test("passes a bounded synthetic goal and validates the model-selected grouping", async () => {
  const goal = "Count entries by activity name in the synthetic table.";
  const recipe = { version: 1, operation: "count-by-column", column: "Atividade" };
  assert.deepEqual(await proposeSyntheticRecipe(async (_url, options) => {
    const { prompt, format } = JSON.parse(options.body);
    assert.ok(prompt.endsWith(JSON.stringify({ goal })));
    assert.deepEqual(format.properties.column.enum, ["Atividade", "Estado", ""]);
    return localResponse(JSON.stringify(recipe));
  }, goal), { status: "proposed", recipe });
  await assert.rejects(proposeSyntheticRecipe(async () => assert.fail("request sent"), "á".repeat(257)),
    /Invalid synthetic goal/);
});

test("accepts an explicit refusal without returning an executable recipe", async () => {
  const refusal = { version: 1, operation: "unsupported", column: "" };
  assert.deepEqual(await proposeSyntheticRecipe(async () => localResponse(JSON.stringify(refusal)),
    "Delete an activity."), { status: "unsupported" });
  for (const output of [{ ...refusal, column: "Estado" }, { ...refusal, recipe: {} }]) {
    await assert.rejects(proposeSyntheticRecipe(async () => localResponse(JSON.stringify(output))),
      /Invalid table recipe/);
  }
});
