import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { prepareTableDraft } from "../dist/tool-builder/table-draft.js";
import { courseEvidenceExchange, runMoodleLabScenario } from "./moodle-lab-scenario.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundleOption = process.argv.indexOf("--bundle");
const bundle = bundleOption < 0 ? null : process.argv[bundleOption + 1];
if (bundleOption >= 0 && (!bundle || !isAbsolute(bundle))) throw new Error("Use an absolute extracted bundle path");
const extension = join(bundle ?? root, "dist", "extension");
const registrationScript = join(bundle ?? root, "scripts", "register-windows-probe.ps1");
const edge = process.argv.includes("--edge");
const browser = edge ? "Edge" : "Chrome";
const registryVendor = edge ? "Microsoft\\Edge" : "Google\\Chrome";
const registryKey = `HKCU\\Software\\${registryVendor}\\NativeMessagingHosts\\org.moodle_agent.transport_probe`;
const playwrightPath = process.argv[2];
if (process.platform !== "win32" || !playwrightPath) {
  throw new Error("Run on Windows with the full path to Playwright's index.mjs.");
}

const existing = spawnSync("reg.exe", ["query", registryKey], { encoding: "utf8" });
if (existing.error) throw existing.error;
assert.equal(existing.status, 1, `The test requires an unused ${browser} host registration.`);
if (edge) {
  const chromeKey = registryKey.replace(registryVendor, "Google\\Chrome");
  const chromeFallback = spawnSync("reg.exe", ["query", chromeKey]);
  if (chromeFallback.error) throw chromeFallback.error;
  assert.equal(chromeFallback.status, 1, "The Edge test requires the Chrome fallback registration to be absent.");
}

const { chromium } = await import(pathToFileURL(playwrightPath).href);
const profilePrefix = join(root, "build", "probe-profile-");
const profile = await mkdtemp(profilePrefix);
let context;
let registered = false;

function register(action, extensionId) {
  const args = ["-NoProfile", "-File", registrationScript, "-Action", action, "-Browser", browser];
  if (extensionId) args.push("-ExtensionId", extensionId);
  execFileSync("pwsh.exe", args, { timeout: 15000, stdio: "inherit" });
}

async function openPanel() {
  context = await chromium.launchPersistentContext(profile, {
    channel: edge ? "msedge" : "chromium",
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    timeout: 20000,
  });
  const isExtensionWorker = worker => worker.url().startsWith("chrome-extension://") &&
    new URL(worker.url()).pathname === "/background.js";
  const worker = context.serviceWorkers().find(isExtensionWorker) ??
    await context.waitForEvent("serviceworker", { predicate: isExtensionWorker, timeout: 10000 });
  const id = new URL(worker.url()).hostname;
  assert.match(id, /^[a-p]{32}$/);
  const page = await context.newPage();
  await page.goto(`chrome-extension://${id}/panel.html`);
  return { id, page };
}

async function checkStatus(page, expected) {
  await page.getByRole("button", { name: "Testar conexão" }).click();
  await page.getByText(expected, { exact: true }).waitFor({ timeout: 8000 });
}

async function checkProposal(page) {
  const input = page.getByLabel("Arquivo da proposta");
  const draft = prepareTableDraft(
    { version: 1, operation: "count-by-column", column: "Estado" }, "synthetic-counts", "0.1.0",
  );
  const upload = value => input.setInputFiles({
    name: "proposal.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)),
  });
  await upload(draft);
  await page.getByText("Proposta disponível para revisão.", { exact: true }).waitFor();
  await page.getByText(draft.digest, { exact: true }).waitFor();
  await page.getByText("Contar por valor", { exact: true }).waitFor();
  const preview = page.getByRole("button", { name: "Testar com dados sintéticos" });
  const results = page.getByRole("list", { name: "Resultado da prévia" });
  await preview.click();
  assert.deepEqual(await results.getByRole("listitem").allTextContents(), ["Encerrada (2)", "Aberta (1)"]);
  const distinct = prepareTableDraft(
    { version: 1, operation: "distinct-by-column", column: "Estado" }, "synthetic-counts", "0.1.0",
  );
  await upload(distinct);
  await page.getByText("Listar valores distintos", { exact: true }).waitFor();
  await page.getByText(distinct.digest, { exact: true }).waitFor();
  await preview.click();
  assert.deepEqual(await results.getByRole("listitem").allTextContents(), ["Encerrada", "Aberta"]);
  const reportInput = page.getByLabel("Relatório de verificação sem assinatura");
  const report = {
    version: 1, kind: "laboratory-recipe-verification", state: "proposed",
    draftDigest: distinct.digest, scope: "synthetic-table", image: "sha256:" + "a".repeat(64),
    operation: "distinct-by-column", column: "Estado", verifiedAt: "2026-12-02T05:49:23.232Z",
    passed: ["reference-output", "reject-unknown-operation", "reject-oversized-input", "observe-confinement"],
  };
  const uploadReport = value => reportInput.setInputFiles({
    name: "report.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)),
  });
  await uploadReport(report);
  await page.getByText("Relatório corresponde à proposta. A proposta segue em revisão.", { exact: true }).waitFor();
  await page.getByText(report.image, { exact: true }).waitFor();
  await reportInput.setInputFiles({
    name: "oversized-report.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(report) + " ".repeat(4096)),
  });
  await page.getByText("Relatório inválido ou incompatível com a proposta.", { exact: true }).waitFor();
  assert.equal(await page.locator("#verification-details").isVisible(), false);
  await uploadReport(report);
  await page.getByText("Relatório corresponde à proposta. A proposta segue em revisão.", { exact: true }).waitFor();
  await uploadReport({ ...report, draftDigest: draft.digest });
  await page.getByText("Relatório inválido ou incompatível com a proposta.", { exact: true }).waitFor();
  assert.equal(await page.locator("#verification-details").isVisible(), false);
  await upload({ ...draft, digest: "0".repeat(64) });
  await page.getByText("Arquivo inválido ou conteúdo alterado.", { exact: true }).waitFor();
  assert.equal(await page.locator("#proposal-details").isVisible(), false);
  assert.equal(await preview.isVisible(), false);
  assert.equal(await results.isVisible(), false);
  assert.equal(await reportInput.isVisible(), false);
}

function sendEvidence(page, message) {
  return page.evaluate(payload => new Promise(resolve => {
    chrome.runtime.sendNativeMessage("org.moodle_agent.transport_probe", payload, reply => {
      resolve(chrome.runtime.lastError ? { rejected: true } : { reply });
    });
  }), message);
}

async function checkCourseEvidence(page) {
  const input = {
    version: 1, type: "lab.course-evidence",
    sourceUrl: "http://127.0.0.1:18045/course/view.php?id=12",
    observation: { status: "observed", courseId: "12", heading: "Curso sintético", language: "en" },
  };
  const send = message => sendEvidence(page, message);
  assert.deepEqual(await send(input), {
    reply: { version: 1, type: "lab.course-evidence.accepted", status: "observed" },
  });
  assert.deepEqual(await send({ ...input, sourceUrl: input.sourceUrl + "&edit=1" }), { rejected: true });
}

async function checkTransportSession(page) {
  const result = await page.evaluate(async () => {
    async function verify(previousChallenge) {
      const port = chrome.runtime.connectNative("org.moodle_agent.transport_probe");
      return new Promise(resolve => {
        let challenge;
        let verified = false;
        const timer = setTimeout(() => {
          port.disconnect();
          resolve({ challenge, verified, timedOut: true });
        }, 8000);
        port.onMessage.addListener(message => {
          if (message.type === "transport.session.challenge") {
            challenge = message.challenge;
            port.postMessage({ version: 1, type: "transport.session.verify", challenge: previousChallenge ?? challenge });
          }
          if (message.type === "transport.session.verified") verified = true;
        });
        port.onDisconnect.addListener(() => {
          void chrome.runtime.lastError;
          clearTimeout(timer);
          resolve({ challenge, verified, timedOut: false });
        });
        port.postMessage({ version: 1, type: "transport.session.open" });
      });
    }
    const first = await verify();
    const replay = await verify(first.challenge);
    return { first, replay };
  });
  assert.equal(result.first.timedOut, false);
  assert.match(result.first.challenge, /^[a-f0-9]{32}$/);
  assert.equal(result.first.verified, true);
  assert.equal(result.replay.timedOut, false);
  assert.match(result.replay.challenge, /^[a-f0-9]{32}$/);
  assert.notEqual(result.replay.challenge, result.first.challenge);
  assert.equal(result.replay.verified, false);
}

async function checkMoodleLab(page) {
  const observer = await readFile(new URL("../dist/perception/course-page.js", import.meta.url), "utf8");
  for (const port of ["18045", "18051"]) {
    const outcome = await runMoodleLabScenario(context, context.browser().version(), port, observer,
      async (sourceUrl, observation) => {
        const exchange = courseEvidenceExchange(sourceUrl, observation);
        assert.deepEqual(await sendEvidence(page, exchange.request), { reply: exchange.reply });
        if (observation.sections) {
          const duplicate = { ...observation, sections: [...observation.sections, observation.sections[0]] };
          assert.deepEqual(await sendEvidence(page, courseEvidenceExchange(sourceUrl, duplicate).request),
            { rejected: true });
        }
      });
    console.log(JSON.stringify({ ...outcome, transport: "extension-native-messaging" }));
  }
}

try {
  const { id } = await openPanel();
  register("Install", id);
  registered = true;
  await context.close();
  const success = await openPanel();
  assert.equal(success.id, id);
  if (bundle) {
    const expectFailure = process.argv.includes("--expect-failure");
    await checkStatus(success.page, expectFailure
      ? "O teste falhou. Verifique a instalação do motor local."
      : "O motor local respondeu ao teste.");
    console.log(expectFailure ? "Registered bundle failed its health check as expected." : "Registered bundle passed its health check.");
  } else {
    await checkStatus(success.page, "O motor local respondeu ao teste.");
    await checkCourseEvidence(success.page);
    await checkTransportSession(success.page);
    console.log(`Browser: ${await success.page.evaluate(() => navigator.userAgent)}`);
    console.log(`${browser} started the registered host and the panel displayed the response.`);
    console.log("The registered host accepted scoped synthetic course evidence and rejected an altered route.");
    console.log("The registered host accepted a fresh challenge and rejected replay on another connection.");
    if (process.argv.includes("--moodle")) await checkMoodleLab(success.page);
  }
  await context.close();

  register("Remove");
  registered = false;
  const missing = await openPanel();
  await checkStatus(missing.page, "O teste falhou. Verifique a instalação do motor local.");
  console.log("The panel reported the missing host after removal.");
  if (!bundle) {
    await checkProposal(missing.page);
    console.log("The panel displayed a valid proposal and rejected an altered digest without the native host.");
  }
} finally {
  try {
    if (registered) register("Remove");
  } finally {
    await context?.close();
    assert.ok(profile.startsWith(profilePrefix) && profile.length > profilePrefix.length);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
