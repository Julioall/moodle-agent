import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const extension = join(root, "dist", "extension");
const registrationScript = join(root, "scripts", "register-windows-probe.ps1");
const registryKey = "HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\org.moodle_agent.transport_probe";
const playwrightPath = process.argv[2];
if (process.platform !== "win32" || !playwrightPath) {
  throw new Error("Run on Windows with the full path to Playwright's index.mjs.");
}

const existing = spawnSync("reg.exe", ["query", registryKey], { encoding: "utf8" });
if (existing.error) throw existing.error;
assert.equal(existing.status, 1, "The test requires an unused Chrome host registration.");

const { chromium } = await import(pathToFileURL(playwrightPath).href);
const profilePrefix = join(root, "build", "probe-profile-");
const profile = await mkdtemp(profilePrefix);
let context;
let registered = false;

function register(action, extensionId) {
  const args = ["-NoProfile", "-File", registrationScript, "-Action", action, "-Browser", "Chrome"];
  if (extensionId) args.push("-ExtensionId", extensionId);
  execFileSync("pwsh.exe", args, { timeout: 15000, stdio: "inherit" });
}

async function openPanel() {
  context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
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

try {
  const { id } = await openPanel();
  register("Install", id);
  registered = true;
  await context.close();
  const success = await openPanel();
  assert.equal(success.id, id);
  await checkStatus(success.page, "O motor local respondeu ao teste.");
  console.log(`Browser: ${await success.page.evaluate(() => navigator.userAgent)}`);
  console.log("Chrome started the registered host and the panel displayed the response.");
  await context.close();

  register("Remove");
  registered = false;
  const missing = await openPanel();
  await checkStatus(missing.page, "O teste falhou. Verifique a instalação do motor local.");
  console.log("The panel reported the missing host after removal.");
} finally {
  try {
    if (registered) register("Remove");
  } finally {
    await context?.close();
    assert.ok(profile.startsWith(profilePrefix) && profile.length > profilePrefix.length);
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
