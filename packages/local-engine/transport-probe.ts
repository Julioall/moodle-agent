import { randomBytes } from "node:crypto";
import { decodeNativeFrames, encodeNativeFrame } from "../browser-bridge/native-frame.js";
import { acknowledgeCourseEvidence } from "../browser-bridge/course-evidence.js";

function isMessage(message: unknown, type: string, fields = 2): message is Record<string, unknown> {
  return typeof message === "object" && message !== null && !Array.isArray(message) &&
    Object.keys(message).length === fields &&
    Object.hasOwn(message, "version") && "version" in message && message.version === 1 &&
    Object.hasOwn(message, "type") && "type" in message && message.type === type;
}

let challenge: string | undefined;
let deadline: NodeJS.Timeout | undefined;
try {
  for await (const message of decodeNativeFrames(process.stdin)) {
    if (challenge !== undefined) {
      if (!isMessage(message, "transport.session.verify", 3) || !Object.hasOwn(message, "challenge") ||
          message.challenge !== challenge) throw new Error("Invalid connection challenge");
      challenge = undefined;
      process.stdout.write(encodeNativeFrame({ version: 1, type: "transport.session.verified" }));
      break;
    }
    if (isMessage(message, "transport.session.open")) {
      challenge = randomBytes(16).toString("hex");
      deadline = setTimeout(() => process.stdin.destroy(new Error("Connection challenge expired")), 5000);
      process.stdout.write(encodeNativeFrame({ version: 1, type: "transport.session.challenge", challenge }));
      continue;
    }
    const reply = isMessage(message, "transport.probe")
      ? { version: 1, type: "transport.ready" }
      : acknowledgeCourseEvidence(message);
    process.stdout.write(encodeNativeFrame(reply));
    break;
  }
  if (challenge !== undefined) throw new Error("Connection closed before verification");
} catch {
  process.exitCode = 1;
  process.stderr.write("Native transport probe rejected input.\n");
} finally {
  clearTimeout(deadline);
}
