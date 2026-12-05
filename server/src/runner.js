import { callLLM } from "./llm.js";
import { runScorers } from "./scorers.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DELAY = Number(process.env.CALL_DELAY_MS || 4500);

const fillTemplate = (template, input) => template.replaceAll("{{input}}", input);

export async function runExperiment({ prompts, tests, scorers }, onProgress) {
  const results = [];

  for (const prompt of prompts) {
    const cases = [];
    for (const test of tests) {
      let output = "";
      let error = null;
      try {
        output = await callLLM(fillTemplate(prompt.template, test.input));
      } catch (e) {
        error = e.message;
      }

      const checks = error ? [{ name: "llm_call", pass: false, detail: error }] : runScorers(scorers, { output, expected: test.expected });
      const pass = !error && checks.every((c) => c.pass);
      cases.push({ testId: test.id, input: test.input, expected: test.expected, output, checks, pass, error: !!error });

      onProgress?.({ prompt: prompt.name, testId: test.id, pass, error: !!error });
      await sleep(DELAY);
    }

    // Cases where the API itself failed are excluded from accuracy
    const scored = cases.filter((c) => !c.error);
    const passed = scored.filter((c) => c.pass).length;
    results.push({
      promptId: prompt.id,
      promptName: prompt.name,
      template: prompt.template,
      passed,
      total: scored.length,
      errored: cases.length - scored.length,
      accuracy: scored.length ? +((passed / scored.length) * 100).toFixed(1) : 0,
      cases,
    });
  }

  return { createdAt: new Date().toISOString(), results };
}