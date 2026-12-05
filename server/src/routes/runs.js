import { Router } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runExperiment } from "../runner.js";
import { optimizePrompt } from "../optimizer.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "../../data");
const RUNS_DIR = path.join(DATA_DIR, "runs");

const router = Router();

router.get("/sample", async (_req, res) => {
  res.json(JSON.parse(await fs.readFile(path.join(DATA_DIR, "sample-task.json"), "utf8")));
});

router.post("/optimize", async (req, res) => {
  const { template, failures } = req.body;
  if (typeof template !== "string" || !template.includes("{{input}}")) {
    return res.status(400).json({ error: "template containing {{input}} is required" });
  }
  if (!Array.isArray(failures) || !failures.length) {
    return res.status(400).json({ error: "failures are required" });
  }
  try {
    res.json(await optimizePrompt(template, failures));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/run", async (req, res) => {
  const { prompts, tests, scorers } = req.body;
  if (!prompts?.length || !tests?.length || !scorers?.length) {
    return res.status(400).json({ error: "prompts, tests and scorers are required" });
  }
  try {
    const run = await runExperiment({ prompts, tests, scorers });
    run.id = Date.now().toString();
    await fs.mkdir(RUNS_DIR, { recursive: true });
    await fs.writeFile(path.join(RUNS_DIR, `${run.id}.json`), JSON.stringify(run, null, 2));
    res.json(run);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get("/runs", async (_req, res) => {
  await fs.mkdir(RUNS_DIR, { recursive: true });
  const files = (await fs.readdir(RUNS_DIR)).filter((f) => f.endsWith(".json")).sort().reverse();
  const list = await Promise.all(
    files.map(async (f) => {
      const run = JSON.parse(await fs.readFile(path.join(RUNS_DIR, f), "utf8"));
      return { id: run.id, createdAt: run.createdAt, summary: run.results.map((r) => ({ name: r.promptName, accuracy: r.accuracy })) };
    })
  );
  res.json(list);
});

router.get("/runs/:id", async (req, res) => {
  try {
    const file = path.join(RUNS_DIR, `${path.basename(req.params.id)}.json`);
    res.json(JSON.parse(await fs.readFile(file, "utf8")));
  } catch {
    res.status(404).json({ error: "Run not found" });
  }
});

export default router;