const MAX_ROWS = 100;
const MAX_COLUMNS = 12;
const MAX_CELL_CHARS = 256;

export type TablePage = Readonly<{
  status: "observed";
  page: number;
  nextPage: number | null;
  expectedRecords: number | null;
  filters: string;
  columns: readonly string[];
  records: readonly { id: string; cells: readonly string[] }[];
}>;

export type Observation = TablePage | Readonly<{
  status: "unknown" | "unavailable" | "forbidden" | "failed";
}>;

function positiveInteger(value: string | undefined): number | undefined {
  if (!value || !/^[1-9][0-9]*$/.test(value)) return undefined;
  const integer = Number(value);
  return Number.isSafeInteger(integer) ? integer : undefined;
}

function readCells(row: HTMLTableRowElement, tag: "TH" | "TD"): string[] | undefined {
  if (row.cells.length === 0 || row.cells.length > MAX_COLUMNS) return undefined;
  const cells: string[] = [];
  for (const cell of row.cells) {
    if (cell.tagName !== tag || cell.colSpan !== 1 || cell.rowSpan !== 1 ||
        cell.children.length !== 0 || !cell.checkVisibility({
          visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true,
        })) return undefined;
    const text = cell.innerText.trim();
    if (text.length > MAX_CELL_CHARS) return undefined;
    cells.push(text);
  }
  return cells;
}

export function observeSyntheticTable(root: HTMLElement): Observation {
  if (root.dataset.fixture !== "moodle-table-v1") return { status: "unknown" };
  if (root.dataset.state === "denied") return { status: "forbidden" };
  if (root.dataset.state === "expired") return { status: "unavailable" };
  if (root.dataset.state !== "ready" || root.getAttribute("aria-busy") === "true") {
    return { status: "unknown" };
  }

  const tables = root.querySelectorAll(":scope > table");
  const table = tables[0];
  if (tables.length !== 1 || !(table instanceof HTMLTableElement)) return { status: "failed" };
  const currentPage = positiveInteger(root.dataset.page);
  const nextPage = root.dataset.next === "end" ? null : positiveInteger(root.dataset.next);
  const total = root.dataset.total;
  const expectedRecords = total === "unknown" ? null : total === "0" ? 0 : positiveInteger(total);
  const filters = root.dataset.filters;
  if (!currentPage || nextPage === undefined || (nextPage !== null && nextPage !== currentPage + 1) ||
      expectedRecords === undefined || !filters || !/^[A-Za-z0-9_-]{1,64}$/.test(filters)) {
    return { status: "failed" };
  }

  const head = table.tHead;
  const body = table.tBodies[0];
  const header = head?.rows[0];
  if (head?.rows.length !== 1 || !header || table.tBodies.length !== 1 ||
      !body || body.rows.length > MAX_ROWS || table.tFoot) return { status: "failed" };
  const columns = readCells(header, "TH");
  if (!columns || columns.some(column => !column) || new Set(columns).size !== columns.length) {
    return { status: "failed" };
  }

  const records: TablePage["records"][number][] = [];
  for (const row of body.rows) {
    const id = row.dataset.recordId;
    const cells = readCells(row, "TD");
    if (!id || !/^[A-Za-z0-9_-]{1,64}$/.test(id) || cells?.length !== columns.length) {
      return { status: "failed" };
    }
    records.push({ id, cells });
  }
  return { status: "observed", page: currentPage, nextPage, expectedRecords, filters, columns, records };
}
