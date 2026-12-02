import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodeNativeFrames, encodeNativeFrame } from "../dist/browser-bridge/native-frame.js";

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
    const origin = `http://127.0.0.1:${port}`;
    const context = await browser.newContext();
    try {
      await context.route("**/*", route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (observer && url.href === origin + "/__moodle-agent-lab-observer.js") {
          return route.fulfill({ contentType: "text/javascript; charset=utf-8", body: observer });
        }
        return route.continue();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(60000);
      page.setDefaultNavigationTimeout(60000);
      const response = await page.goto(`${origin}/login/index.php`, { waitUntil: "domcontentloaded" });
      assert.equal(response?.status(), 200);
      const login = page.locator("form#login");
      await login.locator('input[name="username"]').waitFor();
      await login.locator('input[type="password"]').waitFor();
      const landmarks = await page.locator("body").evaluate(body => ({
        pageId: body.id,
        language: document.documentElement.lang,
        mainRegions: body.querySelectorAll('#region-main').length,
        fixtureMarkers: body.querySelectorAll('[data-fixture="moodle-table-v1"]').length,
      }));
      assert.equal(landmarks.pageId, "page-login-index");
      assert.ok(landmarks.language);
      assert.equal(landmarks.mainRegions, 1);
      assert.equal(landmarks.fixtureMarkers, 0);
      let courseHeading = null;
      let changedInterface = null;
      let missingSession = null;
      if (authenticated) {
        await page.goto(`${origin}/my/courses.php`, { waitUntil: "domcontentloaded" });
        await page.waitForURL(`${origin}/login/index.php`);
        await login.locator('input[name="username"]').fill("ma-lab-teacher");
        await login.locator('input[type="password"]').fill("SyntheticTeacher!2026");
        await login.locator('button[type="submit"]').click();
        await page.waitForURL(`${origin}/my/courses.php`);
        const courseTitle = "Moodle Agent Synthetic Course";
        const course = page.getByRole("link", { name: courseTitle, exact: true });
        await course.waitFor({ timeout: 60000 });
        const destination = new URL(await course.getAttribute("href"), origin);
        assert.equal(destination.origin, origin);
        assert.match(destination.pathname + destination.search, /^\/course\/view\.php\?id=[1-9][0-9]*$/);
        await course.click();
        await page.waitForURL(destination.href);
        const heading = page.getByRole("heading", { name: courseTitle, exact: true, level: 1 });
        await heading.waitFor();
        courseHeading = await heading.textContent();
        assert.equal(courseHeading?.trim(), courseTitle);
        const observation = await page.evaluate(async expectedUrl => {
          const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
          return observeCoursePage(document, expectedUrl);
        }, destination.href);
        assert.deepEqual(observation, {
          status: "observed", courseId: destination.searchParams.get("id"),
          heading: courseTitle, language: landmarks.language,
        });
        await verifyEvidenceTransport(destination.href, observation);
        changedInterface = await page.evaluate(async expectedUrl => {
          const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
          document.querySelector("header#page-header h1").hidden = true;
          return observeCoursePage(document, expectedUrl);
        }, destination.href);
        assert.deepEqual(changedInterface, { status: "degraded" });
        await verifyEvidenceTransport(destination.href, changedInterface);

        await context.clearCookies();
        await page.goto(destination.href, { waitUntil: "domcontentloaded" });
        await page.waitForURL(`${origin}/login/index.php`);
        missingSession = await page.evaluate(async expectedUrl => {
          const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
          return observeCoursePage(document, expectedUrl);
        }, destination.href);
        assert.deepEqual(missingSession, { status: "unavailable" });
        await verifyEvidenceTransport(destination.href, missingSession);
      }
      console.log(JSON.stringify({
        port, browser: browser.version(), ...landmarks, courseHeading, changedInterface, missingSession,
      }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
