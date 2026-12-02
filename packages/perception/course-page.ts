export type CoursePageObservation =
  | Readonly<{ status: "observed"; courseId: string; heading: string; language: string }>
  | Readonly<{ status: "unknown" | "unavailable" | "degraded" }>;

export function observeCoursePage(document: Document, expectedUrl: string): CoursePageObservation {
  const actual = new URL(document.URL);
  const expected = new URL(expectedUrl);
  if (actual.origin !== expected.origin) return { status: "unknown" };
  if (actual.pathname === "/login/index.php" && document.body?.id === "page-login-index") {
    return { status: "unavailable" };
  }
  const courseId = /^\/course\/view\.php\?id=([1-9][0-9]*)$/.exec(actual.pathname + actual.search)?.[1];
  if (!courseId || actual.href !== expected.href || !document.body?.id.startsWith("page-course-view-")) {
    return { status: "unknown" };
  }
  const headings = document.querySelectorAll<HTMLElement>("header#page-header h1");
  const heading = headings[0];
  const regions = document.querySelectorAll("#region-main");
  const language = document.documentElement.lang;
  if (!heading || headings.length !== 1 || regions.length !== 1 ||
      !heading.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
      !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(language)) {
    return { status: "degraded" };
  }
  const text = heading.innerText.trim();
  if (!text || text.length > 256) return { status: "degraded" };
  return { status: "observed", courseId, heading: text, language };
}
