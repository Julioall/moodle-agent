import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  archiveSyntheticCheckpoint, loadSyntheticCheckpoint, restoreArchivedSyntheticCheckpoint, saveSyntheticCheckpoint,
} from "../../dist/memory/synthetic-checkpoints.js";

const [phase, directory] = process.argv.slice(2);
const scope = { installationId: "lab", accountScope: "synthetic", taskId: "checkpoint", filterKey: "all" };
const checkpoint = { version: 1, scope, pageDigests: ["a".repeat(64)] };
const keyChunks = [];
let size = 0;
for await (const chunk of process.stdin) {
  size += chunk.length;
  if (size > 64) throw new Error("Invalid laboratory key");
  keyChunks.push(chunk);
}
const key = Buffer.from(Buffer.concat(keyChunks).toString("ascii").trim(), "base64");
assert.equal(key.length, 32, "Invalid laboratory key length");
try {
  const source = join(directory, "source");
  const restored = join(directory, "restored");
  const referencePath = join(directory, "reference.txt");
  const archive = join(directory, "archive");
  if (phase === "export") {
    const reference = await saveSyntheticCheckpoint(source, checkpoint);
    assert.equal(await archiveSyntheticCheckpoint(source, archive, scope, reference, key), "stored");
    assert.equal(await archiveSyntheticCheckpoint(source, archive, scope, reference, key), "already-stored");
    await writeFile(referencePath, reference, { flag: "wx" });
  } else if (phase === "restore") {
    const reference = await readFile(referencePath, "ascii");
    assert.equal(await loadSyntheticCheckpoint(restored, scope, reference), undefined);
    assert.equal(await restoreArchivedSyntheticCheckpoint(restored, archive, scope, reference, key), reference);
    assert.deepEqual(await loadSyntheticCheckpoint(restored, scope, reference), checkpoint);
    console.log("PASS: restored the encrypted checkpoint in a fresh process");
  } else {
    throw new Error("Unknown laboratory backup phase");
  }
} finally {
  key.fill(0);
}
