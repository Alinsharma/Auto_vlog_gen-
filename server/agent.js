import { generateLocalVlog } from "./localAgent.js";
import { normalizeVlog } from "./normalize.js";

function env(name, fallback = "") {
  return process.env[name] || fallback;
}

export function buildInternalBrief(input, extra = {}) {
  return {
    role: "You are the Vlog Producer Agent for Alin. You turn basic creative settings into a complete, shootable vlog — not a generic YouTube script.",
    task: extra.task || "Generate a full vlog package as JSON.",
    userSettings: {
      topic: input.topic,
      language: input.language || "English",
      duration: input.duration,
      audience: input.audience,
      tone: input.tone,
      preferences: input.preferences || "",
    },
    creativeRules: [
      "Always write exactly 5 scenes. Never more. Never fewer.",
      "Each scene is a long chapter of the vlog: 18–30 spoken sentences (about 2 minutes of talk). Pack the content into those 5 sections.",
      "voiceOver is the vlog itself, first person, sayable out loud. This is a FULL vlog, not a teaser.",
      "Do not write director notes like 'handheld walk-up', 'open on a wide', or 'don't greet the camera'.",
      "Do not use empty openers like 'Welcome to my vlog', 'Hey guys', or 'Today we are going to'.",
      "Do not paste the full topic into every sentence. Name it once, then talk like a person.",
      "Invent concrete, plausible details from the topic.",
      "Write spoken copy in the requested language.",
      "Scene titles: 2–6 words.",
      "Hook: a strong opening line. Introduction: a full spoken paragraph (4–6 sentences).",
      "CTA: two spoken sentences. Ending: two spoken sentences.",
    ],
    outputSchema: {
      title: "string",
      hook: "string",
      introduction: "string",
      scenes: [
        {
          title: "string",
          description: "string",
          voiceOver: "string",
          visualSuggestion: "string",
          transition: "string",
          durationSeconds: "number",
        },
      ],
      cta: "string",
      ending: "string",
    },
    extra,
  };
}

function extractJson(text) {
  if (!text) throw new Error("The agent returned an empty response.");
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("The agent did not return JSON.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function callExistingAgent(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Existing agent failed (${response.status}): ${body.slice(0, 240)}`);
  }
  return response.json();
}

async function callOpenAI(brief) {
  const apiKey = env("OPENAI_API_KEY");
  if (!apiKey) return null;

  const baseUrl = env("OPENAI_BASE_URL", "https://api.openai.com/v1").replace(/\/$/, "");
  const model = env("OPENAI_MODEL", "gpt-4o-mini");

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.85,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a working vlog producer. Write shootable, specific scripts with natural spoken voice-over. Return only JSON. Never ask the user for a prompt.",
        },
        {
          role: "user",
          content: JSON.stringify(brief, null, 2),
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Language model failed (${response.status}): ${body.slice(0, 240)}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  return extractJson(text);
}

export async function generateVlogWithAgent(input) {
  const existingUrl = env("EXISTING_AGENT_URL");
  if (existingUrl) {
    const raw = await callExistingAgent(existingUrl, input);
    return { ...normalizeVlog(raw, input), meta: { ...normalizeVlog(raw, input).meta, source: "existing-agent" } };
  }

  const brief = buildInternalBrief(input);
  const llm = await callOpenAI(brief);
  if (llm) {
    const normalized = normalizeVlog(llm, input);
    normalized.meta.source = "llm-agent";
    return normalized;
  }

  const local = generateLocalVlog(input);
  local.meta.source = "local-agent";
  return local;
}

export async function regenerateVlogWithAgent(input, previous) {
  const existingUrl = env("EXISTING_AGENT_URL");
  if (existingUrl) {
    const raw = await callExistingAgent(existingUrl, {
      ...input,
      regenerate: true,
      previous,
    });
    return normalizeVlog(raw, input);
  }

  const brief = buildInternalBrief(input, {
    task: "Create a fresh alternative take on this vlog. Do not copy the previous title, hook, or scene list.",
    previousTitle: previous?.title,
    previousSceneCount: previous?.scenes?.length,
  });
  const llm = await callOpenAI(brief);
  if (llm) {
    const normalized = normalizeVlog(llm, input);
    normalized.meta.source = "llm-agent";
    return normalized;
  }

  const local = generateLocalVlog({
    ...input,
    preferences: `${input.preferences || ""} Alternative take. Avoid repeating: ${previous?.title || ""}.`.trim(),
  });
  local.meta.source = "local-agent";
  return local;
}

export async function regenerateSceneWithAgent(input, vlog, sceneIndex) {
  const existingUrl = env("EXISTING_AGENT_URL");
  if (existingUrl) {
    const raw = await callExistingAgent(existingUrl, {
      ...input,
      regenerateScene: true,
      vlog,
      sceneIndex,
    });
    const normalized = normalizeVlog(raw, input);
    if (normalized.scenes?.[0] && (!raw.scenes || raw.scenes.length === 1)) {
      const next = { ...vlog, scenes: [...vlog.scenes] };
      next.scenes[sceneIndex] = { ...vlog.scenes[sceneIndex], ...normalized.scenes[0] };
      return next;
    }
    return normalized;
  }

  const target = vlog.scenes[sceneIndex];
  const brief = buildInternalBrief(input, {
    task: `Rewrite only scene ${sceneIndex + 1} so it still fits the vlog, but is a new idea. Return JSON with a single scene in scenes[0], plus the existing title/hook/introduction/cta/ending unchanged.`,
    currentScene: target,
    vlogTitle: vlog.title,
    totalScenes: vlog.scenes.length,
  });

  const llm = await callOpenAI(brief);
  if (llm) {
    const normalized = normalizeVlog(
      {
        ...vlog,
        scenes: llm.scenes?.length === 1
          ? vlog.scenes.map((scene, index) => (index === sceneIndex ? llm.scenes[0] : scene))
          : llm.scenes,
      },
      input
    );
    normalized.meta.source = "llm-agent";
    return normalized;
  }

  const local = generateLocalVlog(input);
  const replacement = local.scenes[Math.min(sceneIndex, local.scenes.length - 1)];
  const next = {
    ...vlog,
    scenes: vlog.scenes.map((scene, index) =>
      index === sceneIndex
        ? { ...replacement, id: scene.id || `scene-${index + 1}` }
        : scene
    ),
    meta: { ...(vlog.meta || {}), source: "local-agent" },
  };
  return next;
}
