import type { TablePage } from "../perception/synthetic-table.js";

export type TableRecipe = Readonly<{
  version: 1;
  operation: "count-by-column" | "distinct-by-column";
  column: string;
}>;

export function parseTableRecipe(value: unknown): TableRecipe {
  if (typeof value !== "object" || value === null || Array.isArray(value) ||
      Object.keys(value).length !== 3 || !Object.hasOwn(value, "version") ||
      !Object.hasOwn(value, "operation") || !Object.hasOwn(value, "column") ||
      !("version" in value) || value.version !== 1 ||
      !("operation" in value) || (value.operation !== "count-by-column" && value.operation !== "distinct-by-column") ||
      !("column" in value) || typeof value.column !== "string" ||
      !value.column.trim() || value.column.length > 256) {
    throw new Error("Invalid table recipe");
  }
  return { version: 1, operation: value.operation, column: value.column };
}

export function runTableRecipe(candidate: unknown, pages: readonly TablePage[]) {
  const recipe = parseTableRecipe(candidate);
  const first = pages[0];
  if (!first || pages.length > 20) throw new Error("Invalid table input");
  const grouped = new Map<string, number>();
  const seen = new Set<string>();
  if (first.expectedRecords === null) throw new Error("Unknown table coverage");
  const column = first.columns.indexOf(recipe.column);
  if (column < 0 || first.columns.lastIndexOf(recipe.column) !== column) {
    throw new Error("Recipe column is missing or ambiguous");
  }
  for (const [index, page] of pages.entries()) {
    const number = index + 1;
    const next = number === pages.length ? null : number + 1;
    if (page.page !== number || page.nextPage !== next || page.filters !== first.filters ||
        page.expectedRecords !== first.expectedRecords || page.columns.length !== first.columns.length ||
        page.columns.some((name, position) => name !== first.columns[position]) || page.records.length > 100) {
      throw new Error("Inconsistent table input");
    }
    for (const record of page.records) {
      const cell = record.cells[column];
      if (record.cells.length !== page.columns.length || typeof cell !== "string" ||
          cell.length > 256 || typeof record.id !== "string" ||
          !/^[A-Za-z0-9_-]{1,64}$/.test(record.id) || seen.has(record.id)) {
        throw new Error("Invalid table record");
      }
      seen.add(record.id);
      grouped.set(cell, (grouped.get(cell) ?? 0) + 1);
    }
  }
  if (seen.size !== first.expectedRecords) throw new Error("Incomplete table input");
  if (recipe.operation === "distinct-by-column") return [...grouped.keys()];
  return Array.from(grouped, ([value, count]) => ({ value, count }));
}
