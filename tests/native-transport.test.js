import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { endianness } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { decodeNativeFrames, encodeNativeFrame } from "../dist/browser-bridge/native-frame.js";

const probePath = fileURLToPath(new URL("../dist/local-engine/transport-probe.js", import.meta.url));

function header(length) {
  const bytes = Buffer.alloc(4);
  new DataView(bytes.buffer, bytes.byteOffset, 4).setUint32(0, length, endianness() === "LE");
  return bytes;
}

function wire(payload) {
  const bytes = Buffer.from(payload);
  return Buffer.concat([header(bytes.length), bytes]);
}

async function read(...chunks) {
  return Array.fromAsync(decodeNativeFrames(chunks));
}

function runProbe(input) {
  const result = spawnSync(process.execPath, [probePath], { input, timeout: 5000 });
  assert.ifError(result.error);
  return result;
}

test("encodes native length in bytes and decodes split or contiguous frames", async () => {
  const first = wire('{"label":"leitura sintética"}');
  const second = wire('{"label":"fim"}');
  assert.deepEqual(encodeNativeFrame({ label: "leitura sintética" }), first);
  assert.deepEqual(await read(...Array.from(first, byte => Buffer.from([byte])), Buffer.concat([second, first])), [
    { label: "leitura sintética" }, { label: "fim" }, { label: "leitura sintética" },
  ]);
});

test("rejects empty or oversized lengths, malformed JSON and invalid UTF-8", async () => {
  await assert.rejects(read(header(0)), /Invalid native frame length/);
  await assert.rejects(read(header(65537)), /Invalid native frame length/);
  await assert.rejects(read(wire("{")), /Malformed native frame/);
  await assert.rejects(read(wire([0x22, 0xff, 0x22])), /Malformed native frame/);
  assert.throws(() => encodeNativeFrame({ text: "x".repeat(65536) }), /Invalid native frame length/);
});

test("distinguishes clean EOF from an incomplete header or body", async () => {
  assert.deepEqual(await read(), []);
  await assert.rejects(read(header(3).subarray(0, 3)), /Truncated native frame/);
  await assert.rejects(read(header(3), Buffer.from("{}")), /Truncated native frame/);
});

test("round-trips a versioned probe through local process pipes", () => {
  const result = runProbe(wire('{"version":1,"type":"transport.probe"}'));
  assert.equal(result.status, 0);
  assert.equal(result.stderr.length, 0);
  assert.deepEqual(result.stdout, wire('{"version":1,"type":"transport.ready"}'));
});

test("rejects invalid envelopes and keeps input out of diagnostics", () => {
  for (const input of [
    wire('{"version":2,"type":"transport.probe"}'),
    wire('{"version":1,"type":"read"}'),
    wire('{"version":1,"type":"transport.probe","extra":"synthetic-secret"}'),
    header(65537),
    header(3),
  ]) {
    const result = runProbe(input);
    assert.equal(result.status, 1);
    assert.equal(result.stdout.length, 0);
    assert.equal(result.stderr.toString(), "Native transport probe rejected input.\n");
  }
});

test("rejects a challenge response without a session", () => {
  const result = runProbe(wire('{"version":1,"type":"transport.session.verify","challenge":"synthetic-secret"}'));
  assert.equal(result.status, 1);
  assert.equal(result.stdout.length, 0);
  assert.equal(result.stderr.toString(), "Native transport probe rejected input.\n");
});

test("rejects a session closed before verification", async () => {
  const result = runProbe(wire('{"version":1,"type":"transport.session.open"}'));
  assert.equal(result.status, 1);
  const [challenge, ...remaining] = await read(result.stdout);
  assert.equal(challenge.type, "transport.session.challenge");
  assert.match(challenge.challenge, /^[a-f0-9]{32}$/);
  assert.deepEqual(remaining, []);
});

test("expires the challenge while the peer keeps its pipe open", { timeout: 12000 }, async () => {
  const child = spawn(process.execPath, [probePath], { timeout: 10000 });
  try {
    const closed = once(child, "close");
    const messages = Array.fromAsync(decodeNativeFrames(child.stdout));
    child.stderr.resume();
    child.stdin.write(wire('{"version":1,"type":"transport.session.open"}'));

    assert.deepEqual(await closed, [1, null]);
    const [challenge, ...remaining] = await messages;
    assert.equal(challenge.type, "transport.session.challenge");
    assert.match(challenge.challenge, /^[a-f0-9]{32}$/);
    assert.deepEqual(remaining, []);
  } finally {
    child.stdin.destroy();
    child.kill();
  }
});
