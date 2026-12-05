export default function RunHistory({ history, onOpen }) {
  if (!history.length) return <p className="hint">No saved runs yet.</p>;
  return (
    <div>
      <h2>Past runs</h2>
      {history.map((h) => (
        <div className="card clickable" key={h.id} onClick={() => onOpen(h.id)}>
          <strong>{new Date(h.createdAt).toLocaleString()}</strong>
          <div className="hint">{h.summary.map((s) => `${s.name}: ${s.accuracy}%`).join("  ·  ")}</div>
        </div>
      ))}
    </div>
  );
}