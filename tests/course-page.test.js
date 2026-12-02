import assert from "node:assert/strict";
import { test } from "node:test";
import {
  observeCoursePage, observeCourseSections, observeLabAccount, observeLabSelfProfile, resolveCourseSectionUrl,
} from "../dist/perception/course-page.js";

const expected = "http://127.0.0.1:18045/course/view.php?id=12";

function pageFixture({
  url = expected, bodyId = "page-course-view-topics", headings = ["Synthetic course"],
  regionCount = 1, visible = true, lang = "en",
} = {}) {
  return {
    URL: url,
    body: { id: bodyId },
    documentElement: { lang },
    querySelector() { return null; },
    querySelectorAll(selector) {
      if (selector === "header#page-header h1") {
        return headings.map(innerText => ({ innerText, checkVisibility: () => visible }));
      }
      if (selector === "#region-main #notice.generalbox") return [];
      assert.equal(selector, "#region-main");
      return Array.from({ length: regionCount });
    },
  };
}

test("observes the course heading and identifier for the intended route", () => {
  assert.deepEqual(observeCoursePage(pageFixture(), expected), {
    status: "observed", courseId: "12", heading: "Synthetic course", language: "en",
  });
});

test("recognizes explicit visible denial only on the expected course route", () => {
  const document = pageFixture({ bodyId: "page-course-view", headings: [] });
  const query = document.querySelectorAll;
  const notice = { innerText: "This course is currently unavailable to students", checkVisibility: () => true };
  document.querySelectorAll = selector => selector === "#region-main #notice.generalbox" ? [notice] : query(selector);
  assert.deepEqual(observeCoursePage(document, expected), { status: "forbidden" });
  assert.deepEqual(observeCoursePage(document, expected.replace("id=12", "id=13")), { status: "unknown" });
  notice.checkVisibility = () => false;
  assert.deepEqual(observeCoursePage(document, expected), { status: "unknown" });
});

test("recognizes login without accepting a different origin, course or query", () => {
  assert.equal(observeCoursePage(pageFixture({
    url: "http://127.0.0.1:18045/login/index.php", bodyId: "page-login-index",
  }), expected).status, "unavailable");
  for (const url of [expected.replace("18045", "18051"), expected.replace("id=12", "id=13"), expected + "&edit=1"]) {
    assert.equal(observeCoursePage(pageFixture({ url }), expected).status, "unknown");
  }
});

test("reports degradation for ambiguous, hidden or missing structure", () => {
  for (const variant of [
    { headings: [] }, { headings: ["First", "Second"] }, { visible: false },
    { headings: [" "] }, { regionCount: 0 }, { lang: "" },
  ]) {
    assert.equal(observeCoursePage(pageFixture(variant), expected).status, "degraded");
  }
});

test("reports degradation when the browser cannot verify heading visibility", () => {
  const document = pageFixture();
  const query = document.querySelectorAll;
  document.querySelectorAll = selector => selector === "header#page-header h1"
    ? [{ innerText: "Synthetic course" }]
    : query(selector);
  assert.deepEqual(observeCourseSections(document, expected), { status: "degraded" });
});

test("observes only an unambiguous same-origin laboratory account link", () => {
  const origin = "http://127.0.0.1:18045";
  const document = links => ({
    URL: expected,
    body: { id: "page-course-view-topics" },
    querySelectorAll: () => links.map(href => ({ getAttribute: () => href })),
  });
  assert.deepEqual(observeLabAccount(document(["/user/profile.php?id=12"]), origin),
    { status: "observed", accountId: "12" });
  for (const links of [[], ["/user/profile.php?id=12", "/user/profile.php?id=14"],
    ["http://127.0.0.1:18051/user/profile.php?id=12"], ["/user/profile.php?id=12&other=1"]]) {
    assert.deepEqual(observeLabAccount(document(links), origin), { status: "unknown" });
  }
  assert.deepEqual(observeLabAccount({
    URL: origin + "/login/index.php", body: { id: "page-login-index" },
  }, origin), { status: "unavailable" });
});

test("uses only the profile marker on the exact self-profile page", () => {
  const origin = "http://127.0.0.1:18045";
  const self = origin + "/user/profile.php";
  const marker = "/user/edit.php?id=12&returnto=profile";
  const page = (url, links) => ({
    URL: url, body: { id: "page-user-profile" },
    querySelectorAll: () => links.map(href => ({ getAttribute: () => href })),
  });
  assert.deepEqual(observeLabSelfProfile(page(self, [marker]), origin), { status: "observed", accountId: "12" });
  for (const [url, links] of [
    [self + "?id=12", [marker]], [self, [marker, marker]], [self, [marker + "&extra=1"]],
    [self, ["http://127.0.0.1:18051" + marker]], [self, []],
  ]) assert.deepEqual(observeLabSelfProfile(page(url, links), origin), { status: "unknown" });
});

test("observes visible sections and refuses contradictory section numbering", () => {
  const document = pageFixture();
  const queryCourse = document.querySelectorAll;
  const section = (id, number, title, hidden = false) => ({
    dataset: { id, number },
    classList: { contains: name => name === "hidden" && hidden },
    checkVisibility: () => true,
    querySelectorAll: () => [{ innerText: title, checkVisibility: () => true }],
  });
  const elements = [
    section("51", "1", "Workshop"),
    section("52", "2", "Private", true),
  ];
  document.querySelectorAll = selector => selector === '#region-main li[data-for="section"]'
    ? elements
    : queryCourse(selector);
  assert.deepEqual(observeCourseSections(document, expected), {
    status: "observed", courseId: "12", sections: [{ id: "51", number: 1, title: "Workshop" }],
  });
  elements.push(section("53", "1", "Contradictory"));
  assert.deepEqual(observeCourseSections(document, expected), { status: "degraded" });
});

test("permits only the exact visible link for the known laboratory section", () => {
  const origin = "http://127.0.0.1:18045";
  const link = "/course/section.php?id=51";
  assert.equal(resolveCourseSectionUrl(expected, "51", link), origin + link);
  assert.equal(resolveCourseSectionUrl(expected, "51", origin + link), origin + link);
  for (const invalid of [
    link + "&edit=1", link + "#fragment", link.replace("51", "52"),
    "/course/../course/section.php?id=51", origin.replace("18045", "18051") + link,
  ]) assert.equal(resolveCourseSectionUrl(expected, "51", invalid), undefined);
  assert.equal(resolveCourseSectionUrl(expected + "\n", "51", link), undefined);
  assert.equal(resolveCourseSectionUrl(expected, "51\n", link), undefined);
});
