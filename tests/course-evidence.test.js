import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { acknowledgeCourseEvidence, parseCourseEvidence } from "../dist/browser-bridge/course-evidence.js";
import { encodeNativeFrame } from "../dist/browser-bridge/native-frame.js";

const evidence = {
  version: 1, type: "lab.course-evidence", sourceUrl: "http://127.0.0.1:18045/course/view.php?id=123",
  observation: { status: "observed", courseId: "123", heading: "Curso de teste", language: "pt-BR" },
};

test("acknowledges distinct course sections without echoing their content", () => {
  const first = { id: "1", number: 1, title: "Workshop" };
  const second = { id: "2", number: 2, title: "Practice" };
  const observation = { status: "observed", courseId: "123", sections: [first, second] };
  const message = { ...evidence, type: "lab.course-sections", observation };
  assert.deepEqual(acknowledgeCourseEvidence(message), {
    version: 1, type: "lab.course-sections.accepted", count: 2,
  });
  for (const section of [{ ...second, number: 1 }, { ...second, id: "1" }, { ...second, url: "/edit" }]) {
    assert.throws(() => acknowledgeCourseEvidence({
      ...message, observation: { ...observation, sections: [first, section] },
    }), /Invalid course section record/);
  }
  assert.throws(() => acknowledgeCourseEvidence({
    ...message, observation: { ...observation, courseId: "456" },
  }), /Invalid course section observation/);
});

test("accepts scoped course evidence and status-only failures", () => {
  assert.deepEqual(parseCourseEvidence(evidence), evidence);
  const unavailable = { ...evidence, observation: { status: "unavailable" } };
  assert.deepEqual(parseCourseEvidence(unavailable), unavailable);
});

test("rejects outside origins, additional query parameters and ambiguous identifiers", () => {
  for (const sourceUrl of [
    evidence.sourceUrl.replace("127.0.0.1", "moodle.example.invalid"),
    evidence.sourceUrl + "&sesskey=synthetic",
    evidence.sourceUrl.replace("id=123", "id=0123"),
    evidence.sourceUrl + "\n",
  ]) assert.throws(() => parseCourseEvidence({ ...evidence, sourceUrl }), /outside the laboratory/);
});

test("the evidence subprocess rejects unexpected commands without output payloads", () => {
  const entrypoint = fileURLToPath(new URL("../dist/local-engine/course-evidence-probe.js", import.meta.url));
  const result = spawnSync(process.execPath, [entrypoint], {
    input: encodeNativeFrame({ ...evidence, type: "write" }),
    timeout: 5000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  assert.equal(result.stdout.length, 0);
  assert.equal(result.stderr.toString(), "Course evidence probe rejected input.\n");
});

test("rejects mismatched observations, unexpected fields and commands", () => {
  for (const observation of [
    { ...evidence.observation, courseId: "999" },
    { ...evidence.observation, heading: "x".repeat(257) },
    { ...evidence.observation, sessionToken: "synthetic" },
    { status: "degraded", heading: "stale data" },
  ]) assert.throws(() => parseCourseEvidence({ ...evidence, observation }), /Invalid course observation/);
  assert.throws(() => parseCourseEvidence({ ...evidence, type: "write" }), /Invalid course evidence envelope/);
});
