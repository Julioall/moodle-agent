import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { loadSyntheticCheckpoint, saveSyntheticCheckpoint } from "../dist/memory/synthetic-checkpoints.js";

const scope = { installationId: "fixture", accountScope: "synthetic", taskId: "task", filterKey: "all" };
const checkpoint = { version: 1, scope, pageDigests: ["a".repeat(64)] };

async function temporaryRoot(run) {
  const prefix = join(tmpdir(), "moodle-agent-checkpoint-");
  const root = await mkdtemp(prefix);
  try {
    await run(root);
  } finally {
    assert.ok(root.startsWith(prefix) && root.length > prefix.length);
    await rm(root, { recursive: true, force: true });
  }
}

test("persists a checkpoint readable by a new process", () => temporaryRoot(async root => {
  const reference = await saveSyntheticCheckpoint(root, checkpoint);
  const moduleUrl = new URL("../dist/memory/synthetic-checkpoints.js", import.meta.url);
  const output = execFileSync(process.execPath, ["--input-type=module", "-e", `
    const [moduleUrl, root, scope, reference] = process.argv.slice(1);
    const { loadSyntheticCheckpoint } = await import(moduleUrl);
    const result = await loadSyntheticCheckpoint(root, JSON.parse(scope), reference);
    process.stdout.write(JSON.stringify(result));
  `, moduleUrl.href, root, JSON.stringify(scope), reference], { encoding: "utf8", timeout: 5000 });
  assert.deepEqual(JSON.parse(output), checkpoint);
}));

test("partitions checkpoints by scope and disallows invalid references", () => temporaryRoot(async root => {
  const reference = await saveSyntheticCheckpoint(root, checkpoint);
  for (const field of Object.keys(scope)) {
    assert.equal(await loadSyntheticCheckpoint(root, { ...scope, [field]: "different" }, reference), undefined);
  }
  await assert.rejects(loadSyntheticCheckpoint(root, scope, "../outside"), /Invalid checkpoint reference/);
  await assert.rejects(saveSyntheticCheckpoint(root, { ...checkpoint, version: 2 }), /Invalid laboratory checkpoint/);
}));

test("keeps concurrent snapshots distinct and rejects corrupted bytes", () => temporaryRoot(async root => {
  const updated = { ...checkpoint, pageDigests: ["a".repeat(64), "b".repeat(64)] };
  const [first, second] = await Promise.all([
    saveSyntheticCheckpoint(root, checkpoint),
    saveSyntheticCheckpoint(root, updated),
  ]);
  assert.notEqual(first, second);
  const [partition] = await readdir(root);
  const directory = join(root, partition);
  assert.deepEqual((await readdir(directory)).sort(), [first + ".json", second + ".json"].sort());
  assert.deepEqual(await loadSyntheticCheckpoint(root, scope, second), updated);
  await writeFile(join(directory, first + ".json"), "tampered");
  await assert.rejects(loadSyntheticCheckpoint(root, scope, first), /Checkpoint integrity mismatch/);
}));
