import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

assert.notEqual(process.getuid(), 0);
const status = await readFile("/proc/self/status", "utf8");
assert.match(status, /^NoNewPrivs:\s+1$/m);
assert.match(status, /^CapEff:\s+0+$/m);

const interfaces = Object.values(networkInterfaces()).flat();
assert.ok(interfaces.length > 0 && interfaces.every(address => address.internal));
await assert.rejects(
  writeFile("/tmp/moodle-agent-lab-write-check", "synthetic", { flag: "wx" }),
  { code: "EROFS" },
);

console.log(JSON.stringify({
  uid: process.getuid(),
  interfaces: "loopback-only",
  write: "EROFS",
  effectiveCapabilities: 0,
  noNewPrivileges: true,
}));
