import { useRef, useState } from "react";

function validate(data) {
  if (!Array.isArray(data)) return "Test set must be a JSON array.";
  const bad = data.findIndex((t) => !t || t.id === undefined || typeof t.input !== "string");
  return bad === -1 ? "" : `Test #${bad + 1} needs an "id" and a text "input".`;
}

export default function TestSetEditor({ tests, onChange }) {
  const [text, setText] = useState(() => JSON.stringify(tests, null, 2));
  const [err, setErr] = useState("");
  const fileRef = useRef();

  const apply = (raw) => {
    setText(raw);
    try {
      const data = JSON.parse(raw);
      const problem = validate(data);
      setErr(problem);
      if (!problem) onChange(data);
    } catch {
      setErr("Not valid JSON yet.");
    }
  };

  const upload = async (e) => {
    const file = e.target.files[0];
    if (file) apply(await file.text());
    e.target.value = "";
  };

  return (
    <div>
      <p className="hint">
        Format: {`[{ "id": "t1", "input": "text", "expected": { "label": "positive" } }]`}
      </p>
      <textarea className="code" rows={12} value={text} onChange={(e) => apply(e.target.value)} />
      <div className="row">
        <button onClick={() => fileRef.current.click()}>Upload .json</button>
        <input ref={fileRef} type="file" accept=".json" hidden onChange={upload} />
        {err ? <span className="warn">{err}</span> : <span className="hint">{tests.length} test cases loaded</span>}
      </div>
    </div>
  );
}