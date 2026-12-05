import "dotenv/config";
import fs from "node:fs";
import { runExperiment } from "../src/runner.js";

const task = JSON.parse(fs.readFileSync(new URL("../data/sample-task.json", import.meta.url)));
const run = await runExperiment(task, (p) => console.log(`${p.pass ? "PASS" : "FAIL"}  ${p.prompt}  ${p.testId}`));

console.log("\n=== Summary ===");
for (const r of run.results) console.log(`${r.promptName}: ${r.passed}/${r.total} (${r.accuracy}%)`);

const firstFail = run.results.flatMap((r) => r.cases).find((c) => !c.pass);
if (firstFail) {
  console.log("\n=== First failure ===");
  console.log("Output:", JSON.stringify(firstFail.output));
  console.log("Checks:", JSON.stringify(firstFail.checks, null, 2));
}   