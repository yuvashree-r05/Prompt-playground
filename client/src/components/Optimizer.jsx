import { useMemo, useState } from "react";
import { optimizePrompt } from "../api.js";

export default function Optimizer({ run, onAddPrompt }) {
  const fixable = useMemo(
    () => run.results.filter((r) => r.cases.some((c) => !c.pass && !c.error)),
    [run]
  );
  const [selId, setSelId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState(null);

  if (!fixable.length) {
    return <p className="hint">Every prompt passed all its cases, so there is nothing to optimize.</p>;
  }

  const chosen = fixable.find((r) => r.promptId === selId) || fixable[0];

  const handleOptimize = async () => {
    const failures = chosen.cases
      .filter((c) => !c.pass && !c.error)
      .map((c) => ({
        input: c.input,
        expected: c.expected,
        output: c.output,
        checks: c.checks.filter((k) => !k.pass).map((k) => `${k.name}: ${k.detail}`),
      }));

    setLoading(true);
    setError("");
    setSuggestion(null);
    try {
      setSuggestion(await optimizePrompt({ template: chosen.template, failures }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    onAddPrompt({
      id: `v${Date.now()}`,
      name: `${chosen.promptName} (optimized)`,
      template: suggestion.improvedTemplate,
    });
  };

  return (
    <div>
      <h2>Improve a prompt</h2>
      <p className="hint">
        Sends the prompt and its failed cases to Gemini and asks for a better version. Re-run it to check it really helps.
      </p>
      <div className="row">
        <select
          value={chosen.promptId}
          onChange={(e) => {
            setSelId(e.target.value);
            setSuggestion(null);
            setError("");
          }}
        >
          {fixable.map((r) => (
            <option key={r.promptId} value={r.promptId}>
              {r.promptName} ({r.total - r.passed} failed)
            </option>
          ))}
        </select>
        <button className="primary" onClick={handleOptimize} disabled={loading}>
          {loading ? "Thinking…" : "Suggest improvement"}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {suggestion && (
        <div className="card">
          <p><b>What changed:</b> {suggestion.explanation}</p>
          <textarea
            className="code"
            rows={10}
            value={suggestion.improvedTemplate}
            onChange={(e) => setSuggestion({ ...suggestion, improvedTemplate: e.target.value })}
          />
          <div className="row">
            <button onClick={handleAdd}>Add as new version</button>
            <span className="hint">It goes to the Setup tab. Run again to compare.</span>
          </div>
        </div>
      )}
    </div>
  );
}