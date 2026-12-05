import "dotenv/config";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const TIMEOUT_MS = 30000;
const MAX_RETRIES = 3;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function request(prompt, temperature, key) {
  return fetch(API_URL, {
    method: "POST",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature },
    }),
  });
}

// Reads "retryDelay": "55s" from Google's 429 response; falls back to 10s
function retryDelayMs(bodyText) {
  const m = bodyText.match(/"retryDelay":\s*"(\d+(?:\.\d+)?)s"/);
  return m ? Math.ceil(Number(m[1]) * 1000) + 1000 : 10000;
}

export async function callLLM(prompt, { temperature = 0 } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is missing in .env");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const res = await request(prompt, temperature, key);

    if (res.ok) {
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
    }

    const body = await res.text();
    const retryable = res.status === 429 || res.status === 503;
    if (retryable && attempt < MAX_RETRIES) {
      await sleep(res.status === 429 ? retryDelayMs(body) : 3000 * (attempt + 1));
      continue;
    }
    throw new Error(`LLM error ${res.status}: ${body.slice(0, 300)}`);
  }
}