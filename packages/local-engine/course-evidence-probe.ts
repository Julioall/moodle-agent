import { acknowledgeCourseEvidence } from "../browser-bridge/course-evidence.js";
import { decodeNativeFrames, encodeNativeFrame } from "../browser-bridge/native-frame.js";

try {
  for await (const frame of decodeNativeFrames(process.stdin)) {
    process.stdout.write(encodeNativeFrame(acknowledgeCourseEvidence(frame)));
    break;
  }
} catch {
  process.exitCode = 1;
  process.stderr.write("Course evidence probe rejected input.\n");
}
