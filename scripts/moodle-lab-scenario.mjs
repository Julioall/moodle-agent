import assert from "node:assert/strict";

export function courseEvidenceExchange(sourceUrl, observation) {
  const sections = observation.sections;
  return sections ? {
    request: { version: 1, type: "lab.course-sections", sourceUrl, observation },
    reply: { version: 1, type: "lab.course-sections.accepted", count: sections.length },
  } : {
    request: { version: 1, type: "lab.course-evidence", sourceUrl, observation },
    reply: { version: 1, type: "lab.course-evidence.accepted", status: observation.status },
  };
}

async function configureLabPage(page, origin, observer) {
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
}

async function readSelfProfile(page, origin, courseUrl, observer) {
  const profiles = page.locator('#user-action-menu a[href$="/user/profile.php"]');
  assert.equal(await profiles.count(), 1);
  const href = new URL(await profiles.getAttribute("href"), courseUrl);
  assert.equal(href.href, origin + "/user/profile.php");
  const profilePage = await page.context().newPage();
  try {
    await configureLabPage(profilePage, origin, observer);
    await profilePage.goto(href.href, { waitUntil: "domcontentloaded" });
    return await profilePage.evaluate(async expectedOrigin => {
      const { observeLabSelfProfile } = await import("/__moodle-agent-lab-observer.js");
      return observeLabSelfProfile(document, expectedOrigin);
    }, origin);
  } finally {
    await profilePage.close();
  }
}

async function readDocumentIdentity(session) {
  const { frameTree: { frame } } = await session.send("Page.getFrameTree");
  assert.ok(frame.id && frame.loaderId);
  return { frameId: frame.id, loaderId: frame.loaderId, url: frame.url };
}

function checkDocument(before, after) {
  if (before.frameId !== after.frameId || before.loaderId !== after.loaderId || before.url !== after.url) {
    throw new Error("Course document changed during capture.");
  }
}

function checkAccount(account, expectedAccount) {
  if (account.status !== "observed" || account.accountId !== expectedAccount) {
    throw new Error("Laboratory account did not match the authorized reference.");
  }
}

async function logIn(login, username) {
  await login.locator('input[name="username"]').fill(username);
  await login.locator('input[type="password"]').fill("SyntheticTeacher!2026");
  await login.locator('button[type="submit"]').click();
}

export async function runMoodleLabScenario(context, browserVersion, port, observer, verifyEvidenceTransport) {
  assert.ok(["18045", "18051"].includes(port));
  const origin = "http://127.0.0.1:" + port;
  const authenticated = observer !== null;
  const page = await context.newPage();
  try {
    await configureLabPage(page, origin, observer);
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
    let swappedAccountRejected = false;
    let replacedDocumentRejected = false;
    let sectionScenarioVerified = false;
    let hiddenCourseDenied = false;
    let sectionNavigationVerified = false;
    if (authenticated) {
      await page.goto(`${origin}/my/courses.php`, { waitUntil: "domcontentloaded" });
      await page.waitForURL(`${origin}/login/index.php`);
      await logIn(login, "ma-lab-teacher");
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
      const session = await context.newCDPSession(page);
      const before = await readDocumentIdentity(session);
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
          checkAccount(await readSelfProfile(page, origin, destination.href, observer), expectedAccount);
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
      let sections;
      let busySections;
      if (process.env.MOODLE_LAB_SECTIONS === "1") {
        sections = await page.evaluate(async expectedUrl => {
          const { observeCourseSections } = await import("/__moodle-agent-lab-observer.js");
          return observeCourseSections(document, expectedUrl);
        }, destination.href);
        assert.equal(sections.status, "observed");
        assert.equal(sections.courseId, observation.courseId);
        assert.deepEqual(sections.sections.filter(section => [1, 2].includes(section.number))
          .map(({ number, title }) => ({ number, title })), [
          { number: 1, title: "Synthetic Workshop" },
          { number: 2, title: "Synthetic Practice" },
        ]);
        busySections = await page.evaluate(async expectedUrl => {
          const { observeCourseSections } = await import("/__moodle-agent-lab-observer.js");
          const main = document.querySelector("#region-main");
          const previous = main.getAttribute("aria-busy");
          main.setAttribute("aria-busy", "true");
          try {
            return observeCourseSections(document, expectedUrl);
          } finally {
            if (previous === null) main.removeAttribute("aria-busy");
            else main.setAttribute("aria-busy", previous);
          }
        }, destination.href);
        assert.deepEqual(busySections, { status: "degraded" });
      }
      if (accountObservationStatus === "observed") {
        checkAccount(await readSelfProfile(page, origin, destination.href, observer), expectedAccount);
      }
      checkDocument(before, await readDocumentIdentity(session));
      if (sections) {
        await verifyEvidenceTransport(destination.href, busySections);
        await verifyEvidenceTransport(destination.href, sections);
        sectionScenarioVerified = true;
      }
      await verifyEvidenceTransport(destination.href, observation);

      await page.reload({ waitUntil: "domcontentloaded" });
      const replaced = await readDocumentIdentity(session);
      assert.equal(replaced.url, before.url);
      assert.equal(replaced.frameId, before.frameId);
      assert.throws(() => checkDocument(before, replaced), /Course document changed during capture/);
      replacedDocumentRejected = true;
      await session.detach();
      if (process.env.MOODLE_LAB_SECTION_NAVIGATION === "1") {
        const sectionUrl = await page.evaluate(async courseUrl => {
          const { observeCourseSections, resolveCourseSectionUrl } = await import("/__moodle-agent-lab-observer.js");
          const result = observeCourseSections(document, courseUrl);
          const section = result.sections?.find(section => section.number === 1);
          if (!section || section.title !== "Synthetic Workshop") return null;
          const links = document.querySelectorAll('#sectionid-' + section.id + '-title a[href]');
          if (links.length !== 1 || !links[0].checkVisibility()) return null;
          return resolveCourseSectionUrl(courseUrl, section.id, links[0].getAttribute("href"));
        }, destination.href);
        assert.ok(sectionUrl, "The course did not expose a confirmed link to its section");
        await page.goto(sectionUrl, { waitUntil: "domcontentloaded" });
        assert.equal(page.url(), sectionUrl);
        await page.getByRole("heading", { name: "Synthetic Workshop", exact: true, level: 1 }).waitFor();
        await page.goto(destination.href, { waitUntil: "domcontentloaded" });
        assert.equal(page.url(), destination.href);
        sectionNavigationVerified = true;
      }
      changedInterface = await page.evaluate(async expectedUrl => {
        const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
        document.querySelector("header#page-header h1").hidden = true;
        return observeCoursePage(document, expectedUrl);
      }, destination.href);
      assert.deepEqual(changedInterface, { status: "degraded" });
      await verifyEvidenceTransport(destination.href, changedInterface);

      const hiddenCourseId = process.env["MOODLE_LAB_DENIED_" + port];
      if (hiddenCourseId !== undefined) {
        assert.match(hiddenCourseId, /^[1-9][0-9]{0,15}$/);
        assert.notEqual(hiddenCourseId, observation.courseId);
        const hiddenUrl = origin + "/course/view.php?id=" + hiddenCourseId;
        await page.goto(hiddenUrl, { waitUntil: "domcontentloaded" });
        await page.getByText("This course is currently unavailable to students", { exact: true }).waitFor();
        const hidden = await page.evaluate(async expectedUrl => {
          const { observeCoursePage } = await import("/__moodle-agent-lab-observer.js");
          return observeCoursePage(document, expectedUrl);
        }, hiddenUrl);
        assert.deepEqual(hidden, { status: "forbidden" });
        await verifyEvidenceTransport(hiddenUrl, hidden);
        hiddenCourseDenied = true;
      }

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
      const alternateAccount = process.env["MOODLE_LAB_ALTERNATE_" + port];
      if (alternateAccount !== undefined) {
        assert.equal(accountObservationStatus, "observed");
        assert.match(alternateAccount, /^[1-9][0-9]{0,15}$/);
        assert.notEqual(alternateAccount, expectedAccount);
        await logIn(login, "ma-lab-alternate");
        await page.waitForURL(destination.href);
        await heading.waitFor();
        const alternate = await readSelfProfile(page, origin, destination.href, observer);
        checkAccount(alternate, alternateAccount);
        assert.throws(() => checkAccount(alternate, expectedAccount), /did not match the authorized reference/);
        swappedAccountRejected = true;
      }
    }
    return {
      port, browser: browserVersion, ...landmarks, courseHeading, changedInterface, missingSession,
      accountObservationStatus, swappedAccountRejected, replacedDocumentRejected, sectionScenarioVerified,
      sectionNavigationVerified, hiddenCourseDenied,
    };
  } finally {
    await page.close();
  }
}
