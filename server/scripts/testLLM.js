import { callLLM } from "../src/llm.js";

const start = Date.now();
try {
  const out = await callLLM('Reply with only this JSON: {"label": "positive"}');
  console.log(`SUCCESS in ${((Date.now() - start) / 1000).toFixed(1)}s:`, out);
} catch (e) {
  console.log("ERROR:", e.message);
}