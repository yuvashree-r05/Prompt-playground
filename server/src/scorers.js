export function extractJson(text) {
  if (!text) return null;
  const cleaned = text.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[{[]/);
    const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

const scorers = {
  json_valid: ({ output }) => {
    const ok = extractJson(output) !== null;
    return { pass: ok, detail: ok ? "valid JSON" : "output is not valid JSON" };
  },

  label_match: ({ output, expected }, cfg = {}) => {
    const field = cfg.field || "label";
    const parsed = extractJson(output);
    const got = parsed?.[field];
    const want = expected?.[field];
    const pass = got !== undefined && String(got).toLowerCase() === String(want).toLowerCase();
    return { pass, detail: `expected "${want}", got "${got ?? "nothing"}"` };
  },

  required_fields: ({ output }, cfg = {}) => {
    const parsed = extractJson(output);
    const missing = (cfg.fields || []).filter((f) => parsed?.[f] === undefined);
    return { pass: parsed !== null && missing.length === 0, detail: missing.length ? `missing: ${missing.join(", ")}` : "all fields present" };
  },

  max_length: ({ output }, cfg = {}) => {
    const max = cfg.chars || 500;
    return { pass: output.length <= max, detail: `${output.length}/${max} chars` };
  },

  contains: ({ output }, cfg = {}) => {
    const missing = (cfg.keywords || []).filter((k) => !output.toLowerCase().includes(k.toLowerCase()));
    return { pass: missing.length === 0, detail: missing.length ? `missing: ${missing.join(", ")}` : "all keywords found" };
  },
    // Passes if the expected label appears as a word anywhere in the output
  label_in_text: ({ output, expected }, cfg = {}) => {
    const want = String(expected?.[cfg.field || "label"] ?? "").toLowerCase();
    const pass = want !== "" && new RegExp(`\\b${want}\\b`, "i").test(output);
    return { pass, detail: pass ? `found "${want}" in text` : `"${want}" not found in text` };
  },
};

export function runScorers(scorerConfigs, ctx) {
  return scorerConfigs.map((s) => {
    const fn = scorers[s.type];
    if (!fn) return { name: s.type, pass: false, detail: "unknown scorer" };
    return { name: s.type, ...fn(ctx, s) };
  });
}