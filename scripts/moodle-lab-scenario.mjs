import assert from "node:assert/strict";

async function checkSelfProfile(page, origin, courseUrl, expectedAccount) {
  const profiles = page.locator('#user-action-menu a[href$="/user/profile.php"]');
  assert.equal(await profiles.count(), 1);
  const href = new URL(await profiles.getAttribute("href"), courseUrl);
  assert.equal(href.href, origin + "/user/profile.php");
  await page.goto(href.href, { waitUntil: "domcontentloaded" });
  const account = await page.evaluate(async expectedOrigin => {
    const { observeLabSelfProfile } = await import("/__moodle-agent-lab-observer.js");
    return observeLabSelfProfile(document, expectedOrigin);
  }, origin);
  assert.deepEqual(account, { status: "observed", accountId: expectedAccount });
  await page.goto(courseUrl, { waitUntil: "domcontentloaded" });
  assert.equal(page.url(), courseUrl);
}

export async function runMoodleLabScenario(context, browserVersion, port, observer, verifyEvidenceTransport) {
  assert.ok(["18045", "18051"].includes(port));
  const origin = "http://127.0.0.1:" + port;
  const authenticated = observer !== null;
  const page = await context.newPage();
  try {
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (observer && url.href === origin + "/__moodle-agent-lab-observer.js") {
        return route.fulfill({ contentType: "text/javascript; charset=utf-8", body: observer });
      }
      return route.continue();
    });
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
    let accountObservationStatus = null;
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
      const expectedAccount = process.env["MOODLE_LAB_ACCOUNT_" + port];
      if (expectedAccount !== undefined) {
        assert.match(expectedAccount, /^(unknown|[1-9][0-9]{0,15})$/);
        const account = await page.evaluate(async expectedOrigin => {
          const { observeLabAccount } = await import("/__moodle-agent-lab-observer.js");
          return observeLabAccount(document, expectedOrigin);
        }, origin);
        assert.deepEqual(account, { status: "unknown" });
        accountObservationStatus = "unknown";
        if (expectedAccount !== "unknown") {
          await checkSelfProfile(page, origin, destination.href, expectedAccount);
          accountObservationStatus = "observed";
        }
      }
      const observation = await page.evaluate(async expectedUrl => {
        const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
        return observeCoursePage(document, expectedUrl);
      }, destination.href);
      assert.deepEqual(observation, {
        status: "observed", courseId: destination.searchParams.get("id"),
        heading: courseTitle, language: landmarks.language,
      });
        if (accountObservationStatus === "observed") {
          await checkSelfProfile(page, origin, destination.href, expectedAccount);
        }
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
      if (accountObservationStatus !== null) {
        const account = await page.evaluate(async expectedOrigin => {
          const { observeLabAccount } = await import("/__moodle-agent-lab-observer.js");
          return observeLabAccount(document, expectedOrigin);
        }, origin);
        assert.deepEqual(account, { status: "unavailable" });
      }
    }
    return {
      port, browser: browserVersion, ...landmarks, courseHeading, changedInterface, missingSession, accountObservationStatus,
    };
  } finally {
    await page.close();
  }
}
