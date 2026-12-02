import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const [playwrightPath, ...options] = process.argv.slice(2);
const authenticated = options.includes("--teacher");
const ports = options.filter(option => option !== "--teacher");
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
      }
      console.log(JSON.stringify({ port, browser: browser.version(), ...landmarks, courseHeading }));
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
