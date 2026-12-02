export type Scope = Readonly<{
  installationId: string;
  accountScope: string;
  taskId: string;
  filterKey: string;
}>;

export type PageEvidence = Readonly<{
  scope: Scope;
  page: number;
  nextPage: number | null;
  expectedRecords: number | null;
  recordIds: readonly string[];
}>;

export type Coverage = Readonly<{
  status: "complete" | "partial" | "unknown" | "inconsistent";
  expectedRecords: number | null;
  collectedRecords: number;
  pagesRead: number;
  duplicates: number;
  coverage: number | null;
  snapshotConsistency: "unknown";
}>;

function matchesScope(expected: Scope, actual: Scope): boolean {
  return expected.installationId === actual.installationId &&
    expected.accountScope === actual.accountScope &&
    expected.taskId === actual.taskId &&
    expected.filterKey === actual.filterKey;
}

function validatePage(page: PageEvidence, scope: Scope): void {
  if (!matchesScope(scope, page.scope)) {
    throw new Error("Page evidence has a different collection scope");
  }
  if (!Number.isSafeInteger(page.page) || page.page < 1 ||
      (page.nextPage !== null && (!Number.isSafeInteger(page.nextPage) || page.nextPage !== page.page + 1)) ||
      (page.expectedRecords !== null && (!Number.isSafeInteger(page.expectedRecords) || page.expectedRecords < 0)) ||
      !Array.isArray(page.recordIds) ||
      Array.from(page.recordIds).some(id => typeof id !== "string" || id.trim().length === 0)) {
    throw new Error("Invalid page evidence");
  }
}

export function assessCoverage(scope: Scope, pages: readonly PageEvidence[]): Coverage {
  const ids = new Set<string>();
  const pageNumbers = new Set<number>();
  const totals = new Set<number>();
  let duplicates = 0;
  let terminalPage: number | undefined;
  let maxPage = 0;
  let repeatedTerminal = false;

  for (const page of pages) {
    validatePage(page, scope);
    if (pageNumbers.has(page.page)) {
      throw new Error("Repeated page evidence");
    }
    pageNumbers.add(page.page);
    maxPage = Math.max(maxPage, page.page);
    if (page.nextPage === null) {
      repeatedTerminal ||= terminalPage !== undefined;
      terminalPage = page.page;
    }
    if (page.expectedRecords !== null) totals.add(page.expectedRecords);
    for (const id of page.recordIds) {
      if (ids.has(id)) duplicates += 1;
      ids.add(id);
    }
  }

  const expectedRecords = totals.size === 1 ? totals.values().next().value ?? null : null;
  const hasAllPages = terminalPage !== undefined && terminalPage === pageNumbers.size &&
    terminalPage === maxPage;
  const inconsistent = totals.size > 1 || duplicates > 0 || repeatedTerminal ||
    (terminalPage !== undefined && terminalPage < maxPage) ||
    (expectedRecords !== null && ids.size > expectedRecords);

  let status: Coverage["status"] = "unknown";
  if (inconsistent) status = "inconsistent";
  else if (expectedRecords !== null) {
    status = hasAllPages && ids.size === expectedRecords ? "complete" : "partial";
  }

  return {
    status,
    expectedRecords,
    collectedRecords: ids.size,
    pagesRead: pageNumbers.size,
    duplicates,
    coverage: inconsistent || expectedRecords === null || expectedRecords === 0
      ? null : ids.size / expectedRecords,
    snapshotConsistency: "unknown",
  };
}
