import type { Observation, TablePage } from "../perception/synthetic-table.js";
import { assessCoverage, type Scope } from "../validation/coverage.js";

type Visit = (url: string, signal?: AbortSignal) => Promise<{
  url: string;
  nextHref: string | null;
  observation: Observation;
}>;

const origin = "https://fixture.invalid";

export async function collectSyntheticPages(
  visit: Visit,
  scope: Scope,
  maxPages: number,
  signal?: AbortSignal,
) {
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > 20) {
    throw new RangeError("Invalid laboratory page budget");
  }
  const pages: { url: string; table: TablePage }[] = [];
  function finish(reason: "end" | "budget" | "cancelled" | "failed" |
    "forbidden" | "unavailable" | "unknown" | "inconsistent") {
    const coverage = assessCoverage(scope, pages.map(({ table }) => ({
      scope,
      page: table.page,
      nextPage: table.nextPage,
      expectedRecords: table.expectedRecords,
      recordIds: table.records.map(record => record.id),
    })));
    return { reason, coverage, pages };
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
    pages.push({ url, table });
    if (nextPath === null) return finish("end");
  }
  return finish("budget");
}
