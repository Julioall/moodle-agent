import { decodeNativeFrames, encodeNativeFrame } from "../browser-bridge/native-frame.js";
import { acknowledgeCourseEvidence } from "../browser-bridge/course-evidence.js";

function isProbe(message: unknown): boolean {
  return typeof message === "object" && message !== null && !Array.isArray(message) &&
    Object.keys(message).length === 2 &&
    Object.hasOwn(message, "version") && "version" in message && message.version === 1 &&
    Object.hasOwn(message, "type") && "type" in message && message.type === "transport.probe";
}

try {
  for await (const message of decodeNativeFrames(process.stdin)) {
    const reply = isProbe(message)
      ? { version: 1, type: "transport.ready" }
      : acknowledgeCourseEvidence(message);
    process.stdout.write(encodeNativeFrame(reply));
    break;
  }
} catch {
  process.exitCode = 1;
  process.stderr.write("Native transport probe rejected input.\n");
}
