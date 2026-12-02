export type CoursePageObservation =
  | Readonly<{ status: "observed"; courseId: string; heading: string; language: string }>
  | Readonly<{ status: "unknown" | "unavailable" | "forbidden" | "degraded" }>;

function isVisible(element: HTMLElement): boolean {
  return typeof element.checkVisibility === "function" &&
    element.checkVisibility({ visibilityProperty: true, opacityProperty: true });
}

export function observeLabAccount(document: Document, expectedOrigin: string) {
  const actual = new URL(document.URL);
  if (!["http://127.0.0.1:18045", "http://127.0.0.1:18051"].includes(expectedOrigin) ||
      actual.origin !== expectedOrigin) return { status: "unknown" } as const;
  if (actual.pathname === "/login/index.php" && document.body?.id === "page-login-index") {
    return { status: "unavailable" } as const;
  }
  const profiles = document.querySelectorAll<HTMLAnchorElement>(
    '#user-action-menu #carousel-item-main a[href*="/user/profile.php?id="]',
  );
  const href = profiles[0]?.getAttribute("href");
  if (profiles.length !== 1 || !href) return { status: "unknown" } as const;
  let profile: URL;
  try {
    profile = new URL(href, actual.href);
  } catch {
    return { status: "unknown" } as const;
  }
  const id = /^\/user\/profile\.php\?id=([1-9][0-9]{0,15})$/.exec(profile.pathname + profile.search)?.[1];
  if (!id || profile.href !== expectedOrigin + "/user/profile.php?id=" + id) return { status: "unknown" } as const;
  return { status: "observed", accountId: id } as const;
}

export function observeLabSelfProfile(document: Document, expectedOrigin: string) {
  if (!["http://127.0.0.1:18045", "http://127.0.0.1:18051"].includes(expectedOrigin) ||
      document.URL !== expectedOrigin + "/user/profile.php" || document.body?.id !== "page-user-profile") {
    return { status: "unknown" } as const;
  }
  const markers = document.querySelectorAll<HTMLAnchorElement>(
    '#region-main .editprofile a[href*="/user/edit.php?id="]',
  );
  const href = markers[0]?.getAttribute("href");
  if (markers.length !== 1 || !href) return { status: "unknown" } as const;
  let target: URL;
  try {
    target = new URL(href, document.URL);
  } catch {
    return { status: "unknown" } as const;
  }
  if (target.origin !== expectedOrigin || target.pathname !== "/user/edit.php" ||
      target.username || target.password || target.hash) return { status: "unknown" } as const;
  const query = /^\?id=([1-9][0-9]{0,15})(?:&course=1)?&returnto=profile$/.exec(target.search);
  return query?.[1] ? { status: "observed", accountId: query[1] } as const : { status: "unknown" } as const;
}

export function observeCoursePage(document: Document, expectedUrl: string): CoursePageObservation {
  const actual = new URL(document.URL);
  const expected = new URL(expectedUrl);
  if (actual.origin !== expected.origin) return { status: "unknown" };
  if (actual.pathname === "/login/index.php" && document.body?.id === "page-login-index") {
    return { status: "unavailable" };
  }
  const courseId = /^\/course\/view\.php\?id=([1-9][0-9]*)$/.exec(actual.pathname + actual.search)?.[1];
  if (!courseId || actual.href !== expected.href) {
    return { status: "unknown" };
  }
  const language = document.documentElement.lang;
  if (language === "en" && !document.querySelector('#region-main li[data-for="section"]')) {
    const notices = document.querySelectorAll<HTMLElement>("#region-main #notice.generalbox");
    if (notices.length === 1 && notices[0] && isVisible(notices[0]) &&
        notices[0].innerText.trim() === "This course is currently unavailable to students") {
      return { status: "forbidden" };
    }
  }
  if (!document.body?.id.startsWith("page-course-view-")) return { status: "unknown" };
  const headings = document.querySelectorAll<HTMLElement>("header#page-header h1");
  const heading = headings[0];
  const regions = document.querySelectorAll("#region-main");
  if (!heading || headings.length !== 1 || regions.length !== 1 ||
      !isVisible(heading) ||
      !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(language)) {
    return { status: "degraded" };
  }
  const text = heading.innerText.trim();
  if (!text || text.length > 256) return { status: "degraded" };
  return { status: "observed", courseId, heading: text, language };
}

export function observeCourseSections(document: Document, expectedUrl: string) {
  const course = observeCoursePage(document, expectedUrl);
  if (course.status !== "observed") return { status: course.status } as const;
  if (document.querySelector('#region-main[aria-busy="true"]')) return { status: "degraded" } as const;
  const elements = document.querySelectorAll<HTMLElement>('#region-main li[data-for="section"]');
  if (!elements.length || elements.length > 100) return { status: "degraded" } as const;
  const sections: { id: string; number: number; title: string }[] = [];
  const ids = new Set<string>();
  const numbers = new Set<number>();
  for (const element of elements) {
    if (element.dataset.orphan === "true" || element.classList.contains("hidden") || !isVisible(element)) continue;
    const { id, number: rawNumber } = element.dataset;
    if (!id || !/^[1-9][0-9]{0,15}$/.test(id) || rawNumber === undefined ||
        !/^(0|[1-9][0-9]{0,7})$/.test(rawNumber)) return { status: "degraded" } as const;
    const number = Number(rawNumber);
    const headings = element.querySelectorAll<HTMLElement>('.sectionname[id="sectionid-' + id + '-title"]');
    const heading = headings[0];
    if (!heading || headings.length !== 1 || ids.has(id) || numbers.has(number) ||
        !isVisible(heading)) {
      return { status: "degraded" } as const;
    }
    const title = heading.innerText.trim();
    if (!title || title.length > 256) return { status: "degraded" } as const;
    ids.add(id);
    numbers.add(number);
    sections.push({ id, number, title });
  }
  return sections.length
    ? { status: "observed", courseId: course.courseId, sections } as const
    : { status: "degraded" } as const;
}

export function resolveCourseSectionUrl(courseUrl: string, sectionId: string, href: string): string | undefined {
  const allowedCourse = /^http:\/\/127\.0\.0\.1:(18045|18051)\/course\/view\.php\?id=[1-9][0-9]{0,15}$/.exec(courseUrl);
  const allowedSection = /^[1-9][0-9]{0,15}$/.exec(sectionId);
  if (allowedCourse?.[0] !== courseUrl || allowedSection?.[0] !== sectionId) return undefined;
  const path = "/course/section.php?id=" + sectionId;
  const destination = new URL(courseUrl).origin + path;
  return href === destination || href === path ? destination : undefined;
}
