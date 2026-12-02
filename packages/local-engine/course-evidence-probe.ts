import { parseCourseEvidence } from "../browser-bridge/course-evidence.js";
import { decodeNativeFrames, encodeNativeFrame } from "../browser-bridge/native-frame.js";

try {
  for await (const frame of decodeNativeFrames(process.stdin)) {
    const evidence = parseCourseEvidence(frame);
    process.stdout.write(encodeNativeFrame({
      version: 1, type: "lab.course-evidence.accepted", status: evidence.observation.status,
    }));
    break;
  }
} catch {
  process.exitCode = 1;
  process.stderr.write("Course evidence probe rejected input.\n");
}
