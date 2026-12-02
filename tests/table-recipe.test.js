import assert from "node:assert/strict";
import { test } from "node:test";
import { runTableRecipe } from "../dist/tool-runtime/table-recipe.js";

const recipe = { version: 1, operation: "count-by-column", column: "Estado" };
const table = {
  status: "observed", page: 1, nextPage: null, expectedRecords: 3, filters: "all",
  columns: ["Estado", "Local"],
  records: [
    { id: "a", cells: ["Aberto", "A"] },
    { id: "b", cells: ["Fechado", "B"] },
    { id: "c", cells: ["Aberto", "C"] },
  ],
};

test("runs a declarative grouping offline from a complete input", () => {
  const result = runTableRecipe(JSON.parse(JSON.stringify(recipe)), [table]);
  assert.deepEqual(result, [{ value: "Aberto", count: 2 }, { value: "Fechado", count: 1 }]);
  const empty = runTableRecipe(recipe, [{ ...table, expectedRecords: 0, records: [] }]);
  assert.deepEqual(empty, []);
});

test("lists distinct values in observation order and rejects partial input", () => {
  const distinct = { ...recipe, operation: "distinct-by-column" };
  assert.deepEqual(runTableRecipe(distinct, [table]), ["Aberto", "Fechado"]);
  assert.throws(() => runTableRecipe(distinct, [{ ...table, expectedRecords: 4 }]), /Incomplete table input/);
});

test("rejects extra fields, unknown operations and ambiguous columns", () => {
  assert.throws(() => runTableRecipe({ ...recipe, args: ["unsafe"] }, [table]), /Invalid table recipe/);
  assert.throws(() => runTableRecipe({ ...recipe, operation: "write" }, [table]), /Invalid table recipe/);
  assert.throws(() => runTableRecipe(recipe, [{ ...table, columns: ["Estado", "Estado"] }]), /ambiguous/);
});

test("rejects partial, duplicate and divergent data", () => {
  assert.throws(() => runTableRecipe(recipe, [{ ...table, expectedRecords: 4 }]), /Incomplete table input/);
  assert.throws(() => runTableRecipe(recipe, [{ ...table, expectedRecords: null }]), /Unknown table coverage/);
  assert.throws(() => runTableRecipe(recipe, [{ ...table, records: [table.records[0], table.records[0]] }]), /Invalid table record/);
  assert.throws(() => runTableRecipe(recipe, [
    { ...table, nextPage: 2 },
    { ...table, page: 2, filters: "closed" },
  ]), /Inconsistent table input/);
});

test("rejects non-text grouping values and invalid record identities", () => {
  for (const record of [
    { id: "a", cells: [42, "A"] },
    { id: "a", cells: [null, "A"] },
    { id: 42, cells: ["Aberto", "A"] },
    { id: "", cells: ["Aberto", "A"] },
  ]) {
    const input = [{ ...table, expectedRecords: 1, records: [record] }];
    assert.throws(() => runTableRecipe(recipe, input), /Invalid table record/);
    assert.throws(() => runTableRecipe({ ...recipe, operation: "distinct-by-column" }, input), /Invalid table record/);
  }
});
