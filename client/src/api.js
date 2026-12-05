const BASE = process.env.REACT_APP_API_URL || "https://prompt-playground-w9vd.onrender.com";

const handle = async (res) => {
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Server did not return JSON (status ${res.status}).`);
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
};

export const getSample = () => fetch(`${BASE}/api/sample`).then(handle);
export const listRuns = () => fetch(`${BASE}/api/runs`).then(handle);
export const getRun = (id) => fetch(`${BASE}/api/runs/${id}`).then(handle);
export const runExperiment = (body) =>
  fetch(`${BASE}/api/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(handle);
export const optimizePrompt = (body) =>
  fetch(`${BASE}/api/optimize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(handle);