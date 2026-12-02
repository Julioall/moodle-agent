import { endianness } from "node:os";

export const MAX_FRAME_BYTES = 64 * 1024;
const HEADER_BYTES = 4;
const littleEndian = endianness() === "LE";

function checkLength(length: number): void {
  if (length < 1 || length > MAX_FRAME_BYTES) {
    throw new Error("Invalid native frame length");
  }
}

export function encodeNativeFrame(value: object): Buffer {
  const payload = Buffer.from(JSON.stringify(value), "utf8");
  checkLength(payload.length);
  const header = Buffer.alloc(HEADER_BYTES);
  if (littleEndian) header.writeUInt32LE(payload.length);
  else header.writeUInt32BE(payload.length);
  return Buffer.concat([header, payload]);
}

export async function* decodeNativeFrames(
  input: AsyncIterable<Buffer>,
): AsyncGenerator<unknown> {
  const header = Buffer.alloc(HEADER_BYTES);
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let headerBytes = 0;
  let payload: Buffer | undefined;
  let payloadBytes = 0;

  for await (const chunk of input) {
    let offset = 0;
    while (offset < chunk.length) {
      if (payload === undefined) {
        const copied = chunk.copy(header, headerBytes, offset, offset + HEADER_BYTES - headerBytes);
        offset += copied;
        headerBytes += copied;
        if (headerBytes < HEADER_BYTES) continue;
        const length = littleEndian ? header.readUInt32LE() : header.readUInt32BE();
        checkLength(length);
        payload = Buffer.alloc(length);
      }

      const copied = chunk.copy(payload, payloadBytes, offset, offset + payload.length - payloadBytes);
      offset += copied;
      payloadBytes += copied;
      if (payloadBytes === payload.length) {
        let message: unknown;
        try {
          message = JSON.parse(decoder.decode(payload));
        } catch {
          throw new Error("Malformed native frame");
        }
        payload = undefined;
        payloadBytes = 0;
        headerBytes = 0;
        yield message;
      }
    }
  }

  if (headerBytes !== 0) throw new Error("Truncated native frame");
}
