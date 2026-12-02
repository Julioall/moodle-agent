import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const [playwrightPath, ...ports] = process.argv.slice(2);
assert.ok(playwrightPath && ports.length > 0 && ports.every(port => ["18045", "18051"].includes(port)));
const { chromium } = await import(pathToFileURL(playwrightPath).href);
const browser = await chromium.launch({ channel: "chromium" });
try {
  for (const port of ports) {
    const origin = `http://127.0.0.1:${port}`;
    const context = await browser.newContext();
    try {
      await context.route("**/*", route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const response = await page.goto(`${origin}/login/index.php`, { waitUntil: "domcontentloaded" });
      assert.equal(response?.status(), 200);
      const login = page.locator("form#login");
      await login.locator('input[name="username"]').waitFor();
      await login.locator('input[type="password"]').waitFor();
      const landmarks = await page.locator("body").evaluate(body => ({
        pageId: body.id,
        language: document.documentElement.lang,
        mainRegions: body.querySelectorAll('main, [role="main"]').length,
        fixtureMarkers: body.querySelectorAll('[data-fixture="moodle-table-v1"]').length,
      }));
      assert.equal(landmarks.pageId, "page-login-index");
      assert.ok(landmarks.language);
      assert.equal(landmarks.mainRegions, 1);
      assert.equal(landmarks.fixtureMarkers, 0);
      console.log(JSON.stringify({ port, browser: browser.version(), ...landmarks }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
