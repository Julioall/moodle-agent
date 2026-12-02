import { runTableRecipe } from "./table-recipe.mjs";
import { tableReviewFixture } from "./table-review-fixture.mjs";

try {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of process.stdin) {
    bytes += chunk.length;
    if (bytes > 4096) throw new Error("Input too large");
    chunks.push(chunk);
  }
  const recipe = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  const result = runTableRecipe(recipe, tableReviewFixture);
  process.stdout.write(JSON.stringify(result) + "\n");
} catch {
  process.stderr.write("Laboratory recipe rejected.\n");
  process.exitCode = 1;
}
