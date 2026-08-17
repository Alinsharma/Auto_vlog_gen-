import "dotenv/config";
import express from "express";
import cors from "cors";
import {
  generateVlogWithAgent,
  regenerateVlogWithAgent,
  regenerateSceneWithAgent,
} from "./agent.js";

const app = express();
const port = Number(process.env.PORT) || 8787;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

function requireTopic(req, res, next) {
  const topic = req.body?.topic;
  if (!topic || String(topic).trim().length < 3) {
    res.status(400).json({ message: "Add a vlog topic so the agent has something to work with." });
    return;
  }
  next();
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    agent: process.env.EXISTING_AGENT_URL
      ? "existing-agent"
      : process.env.OPENAI_API_KEY
        ? "llm-agent"
        : "local-agent",
  });
});

app.post("/api/vlog/generate", requireTopic, async (req, res) => {
  try {
    const vlog = await generateVlogWithAgent(req.body);
    res.json(vlog);
  } catch (error) {
    res.status(502).json({ message: error.message || "The agent could not generate this vlog." });
  }
});

app.post("/api/vlog/regenerate", requireTopic, async (req, res) => {
  try {
    const { previous, ...input } = req.body;
    const vlog = await regenerateVlogWithAgent(input, previous);
    res.json(vlog);
  } catch (error) {
    res.status(502).json({ message: error.message || "The agent could not regenerate this vlog." });
  }
});

app.post("/api/vlog/regenerate-scene", requireTopic, async (req, res) => {
  try {
    const { vlog, sceneIndex, ...input } = req.body;
    if (!vlog?.scenes || typeof sceneIndex !== "number") {
      res.status(400).json({ message: "A vlog and scene index are required." });
      return;
    }
    const next = await regenerateSceneWithAgent(input, vlog, sceneIndex);
    res.json(next);
  } catch (error) {
    res.status(502).json({ message: error.message || "The agent could not regenerate that scene." });
  }
});

app.listen(port, () => {
  console.log(`Vlog agent listening on http://127.0.0.1:${port}`);
});
