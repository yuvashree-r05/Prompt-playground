
import { useEffect, useState } from "react";
import { getSample, getRun, listRuns, runExperiment } from "./api.js";
import PromptEditor from "./components/PromptEditor.jsx";
import TestSetEditor from "./components/TestSetEditor.jsx";
import ResultsTable from "./components/ResultsTable.jsx";
import RunHistory from "./components/RunHistory.jsx";
import Optimizer from "./components/Optimizer.jsx";

const SECONDS_PER_CALL = 4.0;


const isIncluded = (prompt) => prompt.enabled !== false;

export default function App() {
  const [tab, setTab] = useState("setup");
  const [prompts, setPrompts] = useState([]);
  const [tests, setTests] = useState([]);
  const [testsVersion, setTestsVersion] = useState(0); 
  const [scorersText, setScorersText] = useState("[]");
  const [run, setRun] = useState(null);
  const [history, setHistory] = useState([]);

  // ----- Status -----
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Reload the list of saved runs from the server.
  const refreshHistory = () => {
    listRuns().then(setHistory).catch(() => {});
  };

  // Load the ready-made example (prompts, tests and scorers) from the server.
  const loadSample = async () => {
    try {
      const sample = await getSample();
      setPrompts(sample.prompts || []);
      setTests(sample.tests || []);
      setTestsVersion((version) => version + 1);
      setScorersText(JSON.stringify(sample.scorers || [], null, 2));
      setError("");
    } catch (e) {
      setError(`Could not load sample: ${e.message}`);
    }
  };

  // When the page first opens, load the example and the saved runs.
  useEffect(() => {
    loadSample();
    refreshHistory();
  }, []);

  // Send the ticked prompts, the tests and the scorers to the server, then show the results.
  const handleRun = async () => {
    let scorers;
    try {
      scorers = JSON.parse(scorersText);
    } catch {
      return setError("Scorers is not valid JSON.");
    }

    const promptsToRun = prompts.filter(isIncluded);
    if (!promptsToRun.length || !tests.length || !scorers.length) {
      return setError("Tick at least one prompt, and add test cases and a scorer.");
    }

    setError("");
    setLoading(true);
    try {
      const result = await runExperiment({ prompts: promptsToRun, tests, scorers });
      setRun(result);
      setTab("results");
      refreshHistory();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  // Open a past run from the History tab.
  const openRun = async (id) => {
    try {
      setRun(await getRun(id));
      setTab("results");
    } catch (e) {
      setError(e.message);
    }
  };

  // Add a prompt suggested by the optimizer, then go back to Setup so it can be run.
  const addPrompt = (newPrompt) => {
    setPrompts((current) => [...current, newPrompt]);
    setTab("setup");
  };

  // ----- Numbers shown next to the Run button -----
  const promptCount = prompts.filter(isIncluded).length;
  const totalCalls = promptCount * tests.length;
  const estimateSeconds = Math.round(totalCalls * SECONDS_PER_CALL);

  return (
    <div className="app">
      <header>
        <h1>Prompt Testing Playground</h1>
        <nav>
          {["setup", "results", "history"].map((name) => (
            <button key={name} className={tab === name ? "tab active" : "tab"} onClick={() => setTab(name)}>
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </nav>
      </header>

      {error && <div className="error">{error}</div>}

      {/* ---------- Setup tab ---------- */}
      {tab === "setup" && (
        <>
          <section>
            <h2>1. Prompt versions</h2>
            <PromptEditor prompts={prompts} onChange={setPrompts} />
          </section>

          <section>
            <h2>2. Test cases</h2>
            <TestSetEditor key={testsVersion} tests={tests} onChange={setTests} />
          </section>

          <section>
            <h2>3. Scorers</h2>
            <p className="hint">Types: json_valid, label_match, required_fields, max_length, contains</p>
            <textarea className="code" rows={8} value={scorersText} onChange={(e) => setScorersText(e.target.value)} />
          </section>

          <div className="actions">
            <button className="primary" onClick={handleRun} disabled={loading}>
              {loading ? "Running… please wait" : "Run experiment"}
            </button>
            <button onClick={loadSample} disabled={loading}>
              Reset to sample
            </button>
            <span className="hint">
              {promptCount} prompts × {tests.length} tests = {totalCalls} calls (at most about {estimateSeconds}s,
              saved answers are free)
            </span>
          </div>
        </>
      )}

      {/* ---------- Results tab ---------- */}
      {tab === "results" &&
        (run ? (
          <>
            <ResultsTable run={run} />
            <Optimizer run={run} onAddPrompt={addPrompt} />
          </>
        ) : (
          <p className="hint">No results yet. Run an experiment first.</p>
        ))}

      {/* ---------- History tab ---------- */}
      {tab === "history" && <RunHistory history={history} onOpen={openRun} />}
    </div>
  );
}