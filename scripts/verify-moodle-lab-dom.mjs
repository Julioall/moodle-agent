import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodeNativeFrames, encodeNativeFrame } from "../dist/browser-bridge/native-frame.js";
import { runMoodleLabScenario } from "./moodle-lab-scenario.mjs";

const [playwrightPath, ...options] = process.argv.slice(2);
const authenticated = options.includes("--teacher");
const ports = options.filter(option => option !== "--teacher");
assert.ok(playwrightPath && ports.length > 0 && ports.every(port => ["18045", "18051"].includes(port)));
assert.equal(new Set(ports).size, ports.length, "Pass each Moodle port once.");
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const observer = authenticated
  ? await readFile(new URL("../dist/perception/course-page.js", import.meta.url), "utf8")
  : null;
const evidenceProbe = fileURLToPath(new URL("../dist/local-engine/course-evidence-probe.js", import.meta.url));

async function verifyEvidenceTransport(sourceUrl, observation) {
  const result = spawnSync(process.execPath, [evidenceProbe], {
    input: encodeNativeFrame({ version: 1, type: "lab.course-evidence", sourceUrl, observation }),
    timeout: 5000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr.toString());
  assert.deepEqual(await Array.fromAsync(decodeNativeFrames([result.stdout])), [{
    version: 1, type: "lab.course-evidence.accepted", status: observation.status,
  }]);
}
const browser = await chromium.launch({ channel: "chromium" });
try {
  for (const port of ports) {
    const context = await browser.newContext();
    try {
      console.log(JSON.stringify(await runMoodleLabScenario(context, browser.version(), port, observer, verifyEvidenceTransport)));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
