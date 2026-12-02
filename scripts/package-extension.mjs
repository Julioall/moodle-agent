import { cp, mkdir } from "node:fs/promises";

const destination = new URL("../dist/extension/", import.meta.url);
await mkdir(destination, { recursive: true });
await cp(new URL("../apps/extension/", import.meta.url), destination, { recursive: true });
for (const [folder, file] of [
  ["tool-builder", "table-manifest.js"],
  ["tool-runtime", "table-recipe.js"],
  ["tool-runtime", "table-review-fixture.js"],
]) {
  const target = new URL(`shared/${folder}/`, destination);
  await mkdir(target, { recursive: true });
  await cp(new URL(`../dist/${folder}/${file}`, import.meta.url), new URL(file, target));
}
