import { callLLM } from "./llm.js";
import { extractJson } from "./scorers.js";

const clip = (s, n) => {
  const text = String(s ?? "");
  return text.length > n ? text.slice(0, n) + "…" : text;
};

export function buildMetaPrompt(template, failures) {
  const cases = failures
    .slice(0, 8)
    .map(
      (f, i) =>
        `Case ${i + 1}\nInput: ${clip(f.input, 300)}\nExpected: ${JSON.stringify(f.expected)}\nModel output: ${clip(f.output, 400)}\nWhy it failed: ${(f.checks || []).join("; ")}`
    )
    .join("\n\n");

  return `You are an expert prompt engineer. Below is a prompt template and the test cases it failed.

CURRENT PROMPT TEMPLATE:
"""
${template}
"""

FAILED CASES:
${cases}

Rewrite the template so it would handle these failures correctly.
Rules:
- Keep the placeholder {{input}} exactly once, written exactly like that.
- State general rules or clarify the output format. Never copy the specific test inputs or hard-code answers for them.
- Keep any output format requirement the current prompt has (for example JSON only), and add one if the failures show the format was wrong.
- Keep it concise.

Reply with ONLY a JSON object, no markdown:
{"improvedTemplate": "<the full new template>", "explanation": "<2-4 sentences: what you changed and why>"}`;
}

export async function optimizePrompt(template, failures) {
  const reply = await callLLM(buildMetaPrompt(template, failures), { temperature: 0.3 });
  const parsed = extractJson(reply);
  const improved = parsed?.improvedTemplate;

  if (typeof improved !== "string" || !improved.trim()) {
    throw new Error("The model did not return a usable template. Try again.");
  }
  const count = improved.split("{{input}}").length - 1;
  if (count !== 1) {
    throw new Error(`The suggested template has {{input}} ${count} times (it needs exactly 1). Try again.`);
  }
  return { improvedTemplate: improved.trim(), explanation: String(parsed.explanation || "") };
}