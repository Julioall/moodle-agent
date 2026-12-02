import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  archiveSyntheticCheckpoint, exportSyntheticCheckpointBackup, loadSyntheticCheckpoint,
  restoreArchivedSyntheticCheckpoint, restoreSyntheticCheckpointBackup, saveSyntheticCheckpoint,
} from "../dist/memory/synthetic-checkpoints.js";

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

test("restores a selected checkpoint from an authenticated local backup", () => temporaryRoot(async root => {
  const key = randomBytes(32);
  const source = join(root, "source");
  const destination = join(root, "restored");
  const reference = await saveSyntheticCheckpoint(source, checkpoint);
  const backup = await exportSyntheticCheckpointBackup(source, scope, reference, key);
  assert.equal(backup.includes(Buffer.from(scope.accountScope)), false);
  assert.notDeepEqual(await exportSyntheticCheckpointBackup(source, scope, reference, key), backup);
  assert.equal(await loadSyntheticCheckpoint(destination, scope, reference), undefined);
  assert.equal(await restoreSyntheticCheckpointBackup(destination, scope, reference, key, backup), reference);
  assert.deepEqual(await loadSyntheticCheckpoint(destination, scope, reference), checkpoint);
}));

test("refuses corrupted backups, wrong keys and incompatible scopes before persistence", () => temporaryRoot(async root => {
  const key = randomBytes(32);
  const reference = await saveSyntheticCheckpoint(root, checkpoint);
  const backup = await exportSyntheticCheckpointBackup(root, scope, reference, key);
  const entries = await readdir(root);
  const corrupted = Buffer.from(backup);
  corrupted[corrupted.length - 1] ^= 1;
  const destination = join(root, "restored");
  for (const [expectedScope, expectedReference, expectedKey, bytes] of [
    [scope, reference, key, corrupted],
    [scope, reference, randomBytes(32), backup],
    [{ ...scope, accountScope: "different" }, reference, key, backup],
    [scope, "0".repeat(64), key, backup],
  ]) await assert.rejects(restoreSyntheticCheckpointBackup(destination, expectedScope, expectedReference, expectedKey, bytes),
    /Checkpoint backup authentication failed/);
  assert.equal(await loadSyntheticCheckpoint(destination, scope, reference), undefined);
  assert.deepEqual(await readdir(root), entries);
}));

test("archives only new references and selectively restores an earlier version", () => temporaryRoot(async root => {
  const key = randomBytes(32);
  const source = join(root, "source");
  const archive = join(root, "archive");
  const destination = join(root, "restored");
  const earlier = await saveSyntheticCheckpoint(source, checkpoint);
  const later = await saveSyntheticCheckpoint(source, { ...checkpoint, pageDigests: ["b".repeat(64)] });
  const results = await Promise.all([
    archiveSyntheticCheckpoint(source, archive, scope, earlier, key),
    archiveSyntheticCheckpoint(source, archive, scope, earlier, key),
  ]);
  assert.deepEqual(results.sort(), ["already-stored", "stored"]);
  assert.equal(await archiveSyntheticCheckpoint(source, archive, scope, later, key), "stored");
  const [partition] = await readdir(archive);
  assert.deepEqual((await readdir(join(archive, partition))).sort(), [earlier + ".backup", later + ".backup"].sort());
  await assert.rejects(archiveSyntheticCheckpoint(source, archive, scope, earlier, randomBytes(32)),
    /Checkpoint backup authentication failed/);
  assert.equal(await restoreArchivedSyntheticCheckpoint(destination, archive, scope, earlier, key), earlier);
  assert.deepEqual(await loadSyntheticCheckpoint(destination, scope, earlier), checkpoint);
  assert.equal(await loadSyntheticCheckpoint(destination, scope, later), undefined);
  assert.equal(await restoreArchivedSyntheticCheckpoint(destination, archive,
    { ...scope, accountScope: "other" }, earlier, key), undefined);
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
