import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { SyntheticCheckpoint } from "../agent-core/synthetic-collection.js";
import type { Scope } from "../validation/coverage.js";

const maxBytes = 4096;
const digestPattern = /^[a-f0-9]{64}$/;
const scopeFields = ["installationId", "accountScope", "taskId", "filterKey"] as const;

function digest(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function validateScope(scope: Scope): Scope {
  const { installationId, accountScope, taskId, filterKey } = scope;
  for (const key of scopeFields) {
    if (typeof scope[key] !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(scope[key])) {
      throw new Error("Invalid laboratory scope");
    }
  }
  return { installationId, accountScope, taskId, filterKey };
}

function canonicalCheckpoint(value: SyntheticCheckpoint): SyntheticCheckpoint {
  if (value?.version !== 1 || !Array.isArray(value.pageDigests) ||
      value.pageDigests.length > 20 || !Array.from(value.pageDigests).every(
        entry => typeof entry === "string" && digestPattern.test(entry),
      )) throw new Error("Invalid laboratory checkpoint");
  return { version: 1, scope: validateScope(value.scope), pageDigests: [...value.pageDigests] };
}

function partition(root: string, scope: Scope): string {
  return join(root, digest(JSON.stringify(validateScope(scope))));
}

export async function saveSyntheticCheckpoint(root: string, input: SyntheticCheckpoint): Promise<string> {
  const checkpoint = canonicalCheckpoint(input);
  const data = JSON.stringify(checkpoint);
  const reference = digest(data);
  const directory = partition(root, checkpoint.scope);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = join(directory, randomUUID() + ".tmp");
  const destination = join(directory, reference + ".json");
  const file = await open(temporary, "wx", 0o600);
  try {
    try {
      await file.writeFile(data, "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    await rename(temporary, destination);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
  return reference;
}

export async function loadSyntheticCheckpoint(
  root: string, scope: Scope, reference: string,
): Promise<SyntheticCheckpoint | undefined> {
  if (!digestPattern.test(reference)) throw new Error("Invalid checkpoint reference");
  const directory = partition(root, scope);
  const path = join(directory, reference + ".json");
  const file = await open(path, "r").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  if (!file) return undefined;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size < 1 || stat.size > maxBytes) throw new Error("Invalid checkpoint file");
    const buffer = Buffer.alloc(maxBytes + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    const data = buffer.subarray(0, bytesRead);
    if (bytesRead !== stat.size || digest(data) !== reference) throw new Error("Checkpoint integrity mismatch");
    const checkpoint = canonicalCheckpoint(JSON.parse(data.toString("utf8")));
    if (partition(root, checkpoint.scope) !== directory) throw new Error("Checkpoint scope mismatch");
    return checkpoint;
  } finally {
    await file.close();
  }
}
