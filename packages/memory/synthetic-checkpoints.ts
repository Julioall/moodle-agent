import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { link, mkdir, open, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { SyntheticCheckpoint } from "../agent-core/synthetic-collection.js";
import type { Scope } from "../validation/coverage.js";

const maxBytes = 4096;
const digestPattern = /^[a-f0-9]{64}$/;
const scopeFields = ["installationId", "accountScope", "taskId", "filterKey"] as const;
const backupHeader = Buffer.from("MALB01", "ascii");
const ivSize = 12;
const tagSize = 16;
const maxBackupBytes = backupHeader.length + ivSize + tagSize + maxBytes;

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

function backupContext(scope: Scope, reference: string, key: Uint8Array): Buffer {
  if (key.byteLength !== 32 || !digestPattern.test(reference)) throw new Error("Invalid checkpoint backup parameters");
  return Buffer.from(JSON.stringify([backupHeader.toString("ascii"), validateScope(scope), reference]));
}

export async function exportSyntheticCheckpointBackup(
  root: string, scope: Scope, reference: string, key: Uint8Array,
): Promise<Buffer> {
  const context = backupContext(scope, reference, key);
  const checkpoint = await loadSyntheticCheckpoint(root, scope, reference);
  if (!checkpoint) throw new Error("Checkpoint is unavailable for backup");
  const iv = randomBytes(ivSize);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: tagSize });
  cipher.setAAD(context);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(checkpoint), "utf8"), cipher.final()]);
  return Buffer.concat([backupHeader, iv, cipher.getAuthTag(), ciphertext]);
}

function decodeSyntheticCheckpointBackup(scope: Scope, reference: string, key: Uint8Array, backup: Buffer) {
  const context = backupContext(scope, reference, key);
  const tagOffset = backupHeader.length + ivSize;
  const bodyOffset = tagOffset + tagSize;
  if (backup.length <= bodyOffset || backup.length > maxBackupBytes ||
      !backup.subarray(0, backupHeader.length).equals(backupHeader)) throw new Error("Invalid checkpoint backup format");
  let checkpoint: SyntheticCheckpoint;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, backup.subarray(backupHeader.length, tagOffset), {
      authTagLength: tagSize,
    });
    decipher.setAAD(context);
    decipher.setAuthTag(backup.subarray(tagOffset, bodyOffset));
    const data = Buffer.concat([decipher.update(backup.subarray(bodyOffset)), decipher.final()]);
    if (digest(data) !== reference) throw new Error("Checkpoint reference mismatch");
    checkpoint = canonicalCheckpoint(JSON.parse(data.toString("utf8")));
    if (JSON.stringify(checkpoint.scope) !== JSON.stringify(validateScope(scope))) {
      throw new Error("Checkpoint scope mismatch");
    }
  } catch {
    throw new Error("Checkpoint backup authentication failed");
  }
  return checkpoint;
}

export async function restoreSyntheticCheckpointBackup(
  root: string, scope: Scope, reference: string, key: Uint8Array, backup: Buffer,
): Promise<string> {
  return saveSyntheticCheckpoint(root, decodeSyntheticCheckpointBackup(scope, reference, key, backup));
}

async function readArchivedBackup(path: string): Promise<Buffer | undefined> {
  const file = await open(path, "r").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  if (!file) return undefined;
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size < 1 || stat.size > maxBackupBytes) throw new Error("Invalid checkpoint backup file");
    const buffer = Buffer.alloc(maxBackupBytes + 1);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    if (bytesRead !== stat.size) throw new Error("Checkpoint backup changed during read");
    return buffer.subarray(0, bytesRead);
  } finally {
    await file.close();
  }
}

export async function archiveSyntheticCheckpoint(
  root: string, archiveRoot: string, scope: Scope, reference: string, key: Uint8Array,
): Promise<"stored" | "already-stored"> {
  backupContext(scope, reference, key);
  const directory = partition(archiveRoot, scope);
  const destination = join(directory, reference + ".backup");
  const existing = await readArchivedBackup(destination);
  if (existing) {
    decodeSyntheticCheckpointBackup(scope, reference, key, existing);
    return "already-stored";
  }
  const backup = await exportSyntheticCheckpointBackup(root, scope, reference, key);
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = join(directory, randomUUID() + ".tmp");
  const file = await open(temporary, "wx", 0o600);
  try {
    try {
      await file.writeFile(backup);
      await file.sync();
    } finally {
      await file.close();
    }
    try {
      await link(temporary, destination);
      return "stored";
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const concurrent = await readArchivedBackup(destination);
      if (!concurrent) throw new Error("Concurrent checkpoint backup is unavailable");
      decodeSyntheticCheckpointBackup(scope, reference, key, concurrent);
      return "already-stored";
    }
  } finally {
    await unlink(temporary);
  }
}

export async function restoreArchivedSyntheticCheckpoint(
  root: string, archiveRoot: string, scope: Scope, reference: string, key: Uint8Array,
): Promise<string | undefined> {
  backupContext(scope, reference, key);
  const backup = await readArchivedBackup(join(partition(archiveRoot, scope), reference + ".backup"));
  return backup ? restoreSyntheticCheckpointBackup(root, scope, reference, key, backup) : undefined;
}
