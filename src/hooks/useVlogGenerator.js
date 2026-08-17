import { useCallback, useRef, useState } from "react";
import {
  generateVlogWithAgent,
  regenerateSceneWithAgent,
  regenerateVlogWithAgent,
} from "../services/vlogAgent";
import { EMPTY_INPUT } from "../data/options";

export function useVlogGenerator() {
  const [input, setInput] = useState(EMPTY_INPUT);
  const [vlog, setVlog] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [busyScene, setBusyScene] = useState(null);
  const abortRef = useRef(null);

  const cancelInFlight = () => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    return abortRef.current.signal;
  };

  const generate = useCallback(async (nextInput = input) => {
    setInput(nextInput);
    setError("");
    setStatus("generating");
    const signal = cancelInFlight();
    try {
      const result = await generateVlogWithAgent(nextInput, { signal });
      setVlog(result);
      setStatus("ready");
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "The agent could not generate this vlog.");
      setStatus(vlog ? "ready" : "idle");
    }
  }, [input, vlog]);

  const regenerate = useCallback(async () => {
    if (!vlog) return generate(input);
    setError("");
    setStatus("generating");
    const signal = cancelInFlight();
    try {
      const result = await regenerateVlogWithAgent(input, vlog, { signal });
      setVlog(result);
      setStatus("ready");
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "The agent could not regenerate this vlog.");
      setStatus("ready");
    }
  }, [generate, input, vlog]);

  const regenerateScene = useCallback(async (sceneIndex) => {
    if (!vlog) return;
    setError("");
    setBusyScene(sceneIndex);
    const signal = cancelInFlight();
    try {
      const result = await regenerateSceneWithAgent(input, vlog, sceneIndex, { signal });
      setVlog(result);
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "The agent could not regenerate that scene.");
    } finally {
      setBusyScene(null);
    }
  }, [input, vlog]);

  const updateVlogField = useCallback((field, value) => {
    setVlog((current) => (current ? { ...current, [field]: value } : current));
  }, []);

  const updateScene = useCallback((index, patch) => {
    setVlog((current) => {
      if (!current) return current;
      return {
        ...current,
        scenes: current.scenes.map((scene, i) => (i === index ? { ...scene, ...patch } : scene)),
      };
    });
  }, []);

  const resetToForm = useCallback(() => {
    abortRef.current?.abort();
    setStatus("idle");
    setError("");
    setBusyScene(null);
  }, []);

  const startOver = useCallback(() => {
    abortRef.current?.abort();
    setInput(EMPTY_INPUT);
    setVlog(null);
    setStatus("idle");
    setError("");
    setBusyScene(null);
  }, []);

  return {
    input,
    setInput,
    vlog,
    status,
    error,
    busyScene,
    generate,
    regenerate,
    regenerateScene,
    updateVlogField,
    updateScene,
    resetToForm,
    startOver,
    clearError: () => setError(""),
  };
}
