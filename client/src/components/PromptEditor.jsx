
const isIncluded = (prompt) => prompt.enabled !== false;

export default function PromptEditor({ prompts, onChange }) {
 
  const updatePrompt = (index, changes) => {
    onChange(prompts.map((prompt, i) => (i === index ? { ...prompt, ...changes } : prompt)));
  };

  const removePrompt = (index) => {
    onChange(prompts.filter((_, i) => i !== index));
  };

  const addPrompt = () => {
    const newPrompt = {
      id: `v${Date.now()}`,
      name: `v${prompts.length + 1} - new`,
      template: "Your instructions here.\n\nFeedback: {{input}}",
    };
    onChange([...prompts, newPrompt]);
  };

  return (
    <div>
      {prompts.map((prompt, index) => (
        <div className="card" key={prompt.id}>
          <div className="row">
            <input value={prompt.name} onChange={(e) => updatePrompt(index, { name: e.target.value })} />

            <label className="include-label hint">
              <input
                type="checkbox"
                className="include-box"
                checked={isIncluded(prompt)}
                onChange={(e) => updatePrompt(index, { enabled: e.target.checked })}
              />
              include in run
            </label>

            <button className="danger" onClick={() => removePrompt(index)}>
              Remove
            </button>
          </div>

          <textarea
            className="code"
            rows={7}
            value={prompt.template}
            onChange={(e) => updatePrompt(index, { template: e.target.value })}
          />

          {!prompt.template.includes("{{input}}") && (
            <p className="warn">This prompt has no {"{{input}}"}, so the test text will never be sent.</p>
          )}
        </div>
      ))}

      <button onClick={addPrompt}>+ Add prompt version</button>
    </div>
  );
}