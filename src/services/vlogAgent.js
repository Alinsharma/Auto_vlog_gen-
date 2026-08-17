const DEFAULT_ENDPOINT = "/api/vlog/generate";

function agentUrl(path) {
  const configured = import.meta.env.VITE_AGENT_API_URL;
  if (!configured) return path;
  if (path === "/api/vlog/generate") return configured;
  return `${configured.replace(/\/generate\/?$/, "")}${path.replace("/api/vlog", "")}`;
}

async function postAgent(path, body, signal) {
  const response = await fetch(agentUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "The agent could not complete this request.");
  }
  return data;
}

export async function generateVlogWithAgent(input, { signal } = {}) {
  return postAgent("/api/vlog/generate", input, signal);
}

export async function regenerateVlogWithAgent(input, previous, { signal } = {}) {
  return postAgent("/api/vlog/regenerate", { ...input, previous }, signal);
}

export async function regenerateSceneWithAgent(input, vlog, sceneIndex, { signal } = {}) {
  return postAgent(
    "/api/vlog/regenerate-scene",
    { ...input, vlog, sceneIndex },
    signal
  );
}

export { DEFAULT_ENDPOINT };
