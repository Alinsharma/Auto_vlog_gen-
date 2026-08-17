function asString(value) {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return String(value).trim();
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value && Array.isArray(value.scenes)) return value.scenes;
  return [];
}

function pick(obj, keys) {
  for (const key of keys) {
    if (obj && obj[key] != null && obj[key] !== "") return obj[key];
  }
  return undefined;
}

export function normalizeScene(raw, index) {
  const scene = raw && typeof raw === "object" ? raw : { title: asString(raw) };
  return {
    id: asString(pick(scene, ["id", "sceneId"])) || `scene-${index + 1}`,
    title: asString(pick(scene, ["title", "name", "heading", "sceneTitle"])) || `Scene ${index + 1}`,
    description: asString(
      pick(scene, ["description", "desc", "summary", "sceneDescription", "action"])
    ),
    voiceOver: asString(
      pick(scene, ["voiceOver", "voice_over", "vo", "narration", "script", "dialogue"])
    ),
    visualSuggestion: asString(
      pick(scene, [
        "visualSuggestion",
        "visual_suggestion",
        "visuals",
        "visual",
        "broll",
        "bRoll",
        "shot",
      ])
    ),
    transition: asString(pick(scene, ["transition", "transitionToNext", "cut"])),
    durationSeconds: Number(pick(scene, ["durationSeconds", "duration_seconds", "duration", "length"])) || undefined,
  };
}

export function normalizeVlog(raw, input = {}) {
  const source = raw && typeof raw === "object" ? raw : {};
  const nested = source.vlog || source.data || source.result || source.content || source;
  const scenesRaw = asArray(
    pick(nested, ["scenes", "beats", "segments", "shots", "chapters"]) || []
  );

  return {
    title: asString(pick(nested, ["title", "name", "headline"])) || asString(input.topic),
    hook: asString(pick(nested, ["hook", "opener", "coldOpen", "cold_open"])),
    introduction: asString(pick(nested, ["introduction", "intro", "opening"])),
    scenes: scenesRaw.map((scene, index) => normalizeScene(scene, index)),
    cta: asString(pick(nested, ["cta", "callToAction", "call_to_action"])),
    ending: asString(pick(nested, ["ending", "close", "outro", "conclusion"])),
    language: asString(pick(nested, ["language"])) || asString(input.language) || "English",
    meta: {
      topic: asString(input.topic),
      duration: asString(input.duration),
      audience: asString(input.audience),
      tone: asString(input.tone),
      source: source._source || nested._source || "agent",
    },
  };
}

export function sceneCountForDuration(_duration) {
  return 5;
}
