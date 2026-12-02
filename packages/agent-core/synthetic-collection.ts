import { createHash } from "node:crypto";
import type { Observation, TablePage } from "../perception/synthetic-table.js";
import { assessCoverage, type Scope } from "../validation/coverage.js";

type Visit = (url: string, signal?: AbortSignal) => Promise<{
  url: string;
  nextHref: string | null;
  observation: Observation;
}>;

const origin = "https://fixture.invalid";

export type SyntheticCheckpoint = Readonly<{
  version: 1;
  scope: Scope;
  pageDigests: readonly string[];
}>;

function pageDigest(table: TablePage): string {
  return createHash("sha256").update(JSON.stringify([
    table.page, table.nextPage, table.expectedRecords, table.filters, table.columns,
    table.records.map(({ id, cells }) => [id, cells]),
  ])).digest("hex");
}

export async function collectSyntheticPages(
  visit: Visit,
  scope: Scope,
  maxPages: number,
  signal?: AbortSignal,
  resume?: SyntheticCheckpoint,
) {
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > 20) {
    throw new RangeError("Invalid laboratory page budget");
  }
  scope = { ...scope };
  if (resume && (resume.version !== 1 ||
      resume.scope.installationId !== scope.installationId || resume.scope.accountScope !== scope.accountScope ||
      resume.scope.taskId !== scope.taskId || resume.scope.filterKey !== scope.filterKey ||
      !Array.isArray(resume.pageDigests) || resume.pageDigests.length > maxPages ||
      !Array.from(resume.pageDigests).every(digest => typeof digest === "string" && /^[a-f0-9]{64}$/.test(digest)))) {
    throw new Error("Invalid laboratory checkpoint");
  }
  const priorDigests = resume ? [...resume.pageDigests] : [];
  const pages: { url: string; table: TablePage }[] = [];
  const pageDigests: string[] = [];
  function currentCoverage() {
    return assessCoverage(scope, pages.map(({ table }) => ({
      scope,
      page: table.page,
      nextPage: table.nextPage,
      expectedRecords: table.expectedRecords,
      recordIds: table.records.map(record => record.id),
    })));
  }
  function finish(reason: "end" | "budget" | "cancelled" | "failed" |
    "forbidden" | "unavailable" | "unknown" | "inconsistent", coverage = currentCoverage()) {
    const keepPrior = reason === "inconsistent" || pageDigests.length < priorDigests.length;
    const checkpoint: SyntheticCheckpoint = { version: 1, scope, pageDigests: keepPrior ? priorDigests : pageDigests };
    return { reason, coverage, pages, checkpoint };
  }

  for (let number = 1; number <= maxPages; number += 1) {
    if (signal?.aborted) return finish("cancelled");
    const path = `/table?page=${number}`;
    const url = origin + path;
    let result: Awaited<ReturnType<Visit>>;
    try {
      result = await visit(url, signal);
    } catch {
      return finish(signal?.aborted ? "cancelled" : "failed");
    }
    if (signal?.aborted) return finish("cancelled");
    if (result.url !== url) return finish("failed");
    const table = result.observation;
    if (table.status !== "observed") return finish(table.status);
    if (table.page !== number || table.filters !== scope.filterKey) return finish("inconsistent");
    const firstColumns = pages[0]?.table.columns;
    if (firstColumns && (firstColumns.length !== table.columns.length ||
        firstColumns.some((column, index) => column !== table.columns[index]))) {
      return finish("inconsistent");
    }
    const nextPath = table.nextPage === null ? null : `/table?page=${number + 1}`;
    if (result.nextHref !== nextPath) return finish("failed");
    const digest = pageDigest(table);
    if (number <= priorDigests.length && priorDigests[number - 1] !== digest) return finish("inconsistent");
    if (nextPath === null && number < priorDigests.length) return finish("inconsistent");
    pages.push({ url, table });
    const coverage = currentCoverage();
    if (coverage.status === "inconsistent") return finish("inconsistent", coverage);
    pageDigests.push(digest);
    if (nextPath === null) return finish("end", coverage);
  }
  return finish("budget");
}
