import type { CoursePageObservation } from "../perception/course-page.js";

type CourseEvidence = Readonly<{
  version: 1;
  type: "lab.course-evidence";
  sourceUrl: string;
  observation: CoursePageObservation;
}>;

function objectFields(value: unknown, fields: readonly string[]): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

export function parseCourseEvidence(value: unknown): CourseEvidence {
  if (!objectFields(value, ["version", "type", "sourceUrl", "observation"]) ||
      value.version !== 1 || value.type !== "lab.course-evidence" || typeof value.sourceUrl !== "string") {
    throw new Error("Invalid course evidence envelope");
  }
  const sourceUrl = value.sourceUrl;
  const route = /^http:\/\/127\.0\.0\.1:(?:18045|18051)\/course\/view\.php\?id=([1-9][0-9]{0,15})$/.exec(sourceUrl);
  const courseId = route?.[1];
  if (!courseId || route[0] !== sourceUrl) throw new Error("Course evidence source is outside the laboratory");

  const observation = value.observation;
  if (objectFields(observation, ["status"]) &&
      (observation.status === "unknown" || observation.status === "unavailable" ||
       observation.status === "forbidden" || observation.status === "degraded")) {
    return { version: 1, type: "lab.course-evidence", sourceUrl, observation: { status: observation.status } };
  }
  if (!objectFields(observation, ["status", "courseId", "heading", "language"]) ||
      observation.status !== "observed" || observation.courseId !== courseId ||
      typeof observation.heading !== "string" || !observation.heading.trim() || observation.heading.length > 256 ||
      typeof observation.language !== "string" || observation.language.length > 35 ||
      !/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(observation.language)) {
    throw new Error("Invalid course observation");
  }
  return {
    version: 1, type: "lab.course-evidence", sourceUrl,
    observation: { status: "observed", courseId, heading: observation.heading, language: observation.language },
  };
}

export function acknowledgeCourseEvidence(value: unknown) {
  if (objectFields(value, ["version", "type", "sourceUrl", "observation"]) && value.type === "lab.course-sections") {
    const route = parseCourseEvidence({
      version: value.version, type: "lab.course-evidence", sourceUrl: value.sourceUrl, observation: { status: "unknown" },
    });
    const observation = value.observation;
    if (!objectFields(observation, ["status", "courseId", "sections"]) ||
        observation.status !== "observed" || observation.courseId !== new URL(route.sourceUrl).searchParams.get("id") ||
        !Array.isArray(observation.sections) || !observation.sections.length || observation.sections.length > 100) {
      throw new Error("Invalid course section observation");
    }
    const ids = new Set<string>();
    const numbers = new Set<number>();
    for (const section of observation.sections as unknown[]) {
      if (!objectFields(section, ["id", "number", "title"]) ||
          typeof section.id !== "string" || !/^[1-9][0-9]{0,15}$/.test(section.id) || ids.has(section.id) ||
          typeof section.number !== "number" || !Number.isSafeInteger(section.number) ||
          section.number < 0 || section.number > 99_999_999 || numbers.has(section.number) ||
          typeof section.title !== "string" || !section.title.trim() || section.title.length > 256) {
        throw new Error("Invalid course section record");
      }
      ids.add(section.id);
      numbers.add(section.number);
    }
    return { version: 1, type: "lab.course-sections.accepted", count: ids.size };
  }
  const evidence = parseCourseEvidence(value);
  return { version: 1, type: "lab.course-evidence.accepted", status: evidence.observation.status };
}
