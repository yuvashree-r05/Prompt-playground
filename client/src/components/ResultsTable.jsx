import { useState } from "react";

export default function ResultsTable({ run }) {
  const [sel, setSel] = useState(null); // { r: promptIndex, c: caseIndex }
  const results = run.results;
  const rows = results[0]?.cases ?? [];
  const best = Math.max(...results.map((r) => r.accuracy));
  const chosen = sel ? results[sel.r]?.cases[sel.c] : null;

  return (
    <div>
      <h2>Results</h2>
      <div className="summary">
        {results.map((r) => (
          <div className={r.accuracy === best ? "card best" : "card"} key={r.promptId}>
            <strong>{r.promptName}</strong>
            <div className="big">{r.accuracy}%</div>
            <div className="bar"><div style={{ width: `${r.accuracy}%` }} /></div>
            <small>
              {r.passed}/{r.total} passed{r.errored ? ` · ${r.errored} API errors (not counted)` : ""}
            </small>
          </div>
        ))}
      </div>

      <h3>Case by case <small className="hint">(click a cell for details)</small></h3>
      <table>
        <thead>
          <tr>
            <th>Test</th>
            {results.map((r) => <th key={r.promptId}>{r.promptName}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, c) => (
            <tr key={row.testId}>
              <td title={row.input}>
                {row.testId}: {row.input.slice(0, 40)}{row.input.length > 40 ? "…" : ""}
              </td>
              {results.map((r, ri) => {
                const cell = r.cases[c];
                const cls = cell.error ? "err" : cell.pass ? "ok" : "fail";
                const isSel = sel && sel.r === ri && sel.c === c;
                return (
                  <td key={r.promptId} className={`cell ${cls} ${isSel ? "sel" : ""}`} onClick={() => setSel({ r: ri, c })}>
                    {cell.error ? "API error" : cell.pass ? "✓ pass" : "✗ fail"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {chosen && (
        <div className="card detail">
          <h3>{results[sel.r].promptName} · {chosen.testId}</h3>
          <p><b>Input:</b> {chosen.input}</p>
          <p><b>Expected:</b> <code>{JSON.stringify(chosen.expected)}</code></p>
          <p><b>Model output:</b></p>
          <pre>{chosen.output || "(empty)"}</pre>
          <p><b>Checks:</b></p>
          <ul>
            {chosen.checks.map((k, i) => (
              <li key={i} className={k.pass ? "okText" : "failText"}>
                {k.pass ? "✓" : "✗"} {k.name} — {k.detail}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}