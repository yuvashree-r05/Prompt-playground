import "dotenv/config";
import express from "express";
import cors from "cors";
import runsRouter from "./routes/runs.js";

const app = express();
app.use(cors({
  origin: process.env.CLIENT_URL
}));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", runsRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Playground server running on http://localhost:${PORT}`));