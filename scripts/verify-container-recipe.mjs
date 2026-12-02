import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadDraftForReview } from "./table-draft-reference.mjs";

const args = process.argv.slice(2);
let reportPath;
const reportIndex = args.indexOf("--report");
if (reportIndex !== -1) {
  reportPath = args[reportIndex + 1];
  if (!reportPath || reportPath.startsWith("--") || reportIndex !== args.length - 2) {
    throw new Error("Use --report followed by a new destination file at the end of the command");
  }
  args.splice(reportIndex, 2);
}
if (args.length > 4) throw new Error("Unexpected verification arguments");
const review = args.length ? await loadDraftForReview(...args) : null;
if (reportPath && !review) throw new Error("A report requires a specific proposal and its digest");

const prefix = join(tmpdir(), "moodle-agent-container-");
const directory = await mkdtemp(prefix);
let report;

function docker(args, options = {}) {
  const result = spawnSync("docker", args, { encoding: "utf8", timeout: 15000, ...options });
  assert.ifError(result.error);
  return result;
}

function checked(args, options) {
  const result = docker(args, options);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function runWorker(image, input, confinementCheck = false) {
  const id = checked([
    "create", "-i", "--network", "none", "--read-only", "--cap-drop", "ALL",
    "--security-opt", "no-new-privileges", "--pids-limit", "32", "--memory", "128m",
    "--memory-swap", "128m", "--cpus", "0.5",
    ...(confinementCheck ? ["--entrypoint", "node", image, "confinement-check.mjs"] : [image]),
  ]);
  assert.match(id, /^[a-f0-9]{64}$/);
  try {
    const [container] = JSON.parse(checked(["inspect", id]));
    assert.equal(container.Config.User, "node");
    assert.equal(container.HostConfig.NetworkMode, "none");
    assert.equal(container.HostConfig.ReadonlyRootfs, true);
    assert.equal(container.HostConfig.Privileged, false);
    assert.deepEqual(container.HostConfig.CapDrop, ["ALL"]);
    assert.ok(container.HostConfig.SecurityOpt.includes("no-new-privileges"));
    assert.equal(container.HostConfig.PidsLimit, 32);
    assert.equal(container.HostConfig.Memory, 128 * 1024 * 1024);
    assert.equal(container.HostConfig.MemorySwap, container.HostConfig.Memory);
    assert.equal(container.HostConfig.NanoCpus, 500_000_000);
    assert.deepEqual(container.Mounts, []);
    return docker(["start", "-ai", id], { input, timeout: 10000, maxBuffer: 32768 });
  } finally {
    checked(["rm", "-f", id]);
  }
}

try {
  for (const [source, name] of [
    ["laboratory/container-runtime/Dockerfile", "Dockerfile"],
    ["laboratory/container-runtime/worker.mjs", "worker.mjs"],
    ["laboratory/container-runtime/confinement-check.mjs", "confinement-check.mjs"],
    ["dist/tool-runtime/table-recipe.js", "table-recipe.mjs"],
    ["dist/tool-runtime/table-review-fixture.js", "table-review-fixture.mjs"],
  ]) await copyFile(new URL("../" + source, import.meta.url), join(directory, name));

  const image = checked(["build", "--network", "none", "--quiet", directory], { timeout: 120000 });
  assert.match(image, /^sha256:[a-f0-9]{64}$/);
  const recipe = review?.draft.manifest.recipe ?? { version: 1, operation: "count-by-column", column: "Estado" };
  const expected = review?.expected ?? [{ value: "Encerrada", count: 2 }, { value: "Aberta", count: 1 }];
  const valid = runWorker(image, JSON.stringify(recipe));
  assert.equal(valid.status, 0, valid.stderr);
  assert.deepEqual(JSON.parse(valid.stdout), expected);
  for (const invalid of [
    JSON.stringify({ version: 1, operation: "write", column: "Estado" }),
    " ".repeat(4097),
  ]) {
    const result = runWorker(image, invalid);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.equal(result.stderr.trim(), "Laboratory recipe rejected.");
  }
  const confinement = runWorker(image, "", true);
  assert.equal(confinement.status, 0, confinement.stderr);
  assert.deepEqual(JSON.parse(confinement.stdout), {
    uid: 1000, interfaces: "loopback-only", write: "EROFS", effectiveCapabilities: 0, noNewPrivileges: true,
  });
  console.log("PASS: observed read-only /tmp, loopback-only interfaces and restricted process privileges");
  console.log("PASS: isolated declarative recipe, unknown operation and oversized input");
  console.log(image);
  if (review) {
    report = {
      version: 1,
      kind: "laboratory-recipe-verification",
      state: review.draft.state,
      draftDigest: review.draft.digest,
      scope: review.draft.manifest.scope,
      image,
      operation: recipe.operation,
      column: recipe.column,
      verifiedAt: new Date().toISOString(),
      passed: ["reference-output", "reject-unknown-operation", "reject-oversized-input", "observe-confinement"],
    };
  }
} finally {
  assert.ok(directory.startsWith(prefix) && directory.length > prefix.length);
  await rm(directory, { recursive: true, force: true });
}
if (report) {
  if (reportPath) await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify(report));
}
