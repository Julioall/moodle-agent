import type { TablePage } from "../perception/synthetic-table.js";

export const tableReviewFixture: readonly TablePage[] = [{
  status: "observed", page: 1, nextPage: null, filters: "all", expectedRecords: 3,
  columns: ["Atividade", "Estado"],
  records: [
    { id: "r1", cells: ["Oficina", "Encerrada"] },
    { id: "r2", cells: ["Simulação", "Encerrada"] },
    { id: "r3", cells: ["Prática", "Aberta"] },
  ],
}];
