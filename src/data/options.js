export const LANGUAGES = [
  "English",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Japanese",
  "Korean",
  "Arabic",
];

export const DURATIONS = ["3 min", "5 min", "8 min", "10 min", "15 min", "20 min"];

export const AUDIENCES = [
  "General viewers",
  "Beginners",
  "Fans of the topic",
  "Friends & family",
  "Professionals",
  "Teens",
  "Creators",
];

export const TONES = [
  "Casual",
  "Educational",
  "Cinematic",
  "Energetic",
  "Professional",
  "Humorous",
  "Inspirational",
  "Storytelling",
];

export const EMPTY_INPUT = {
  topic: "",
  language: "English",
  duration: "10 min",
  audience: "General viewers",
  tone: "Casual",
  preferences: "",
};

export function estimateSceneCount(_duration) {
  return 5;
}

export function formatVlogScript(vlog) {
  if (!vlog) return "";
  const scenes = Array.isArray(vlog.scenes) ? vlog.scenes : [];
  return [
    vlog.title,
    vlog.hook,
    vlog.introduction,
    ...scenes.map((scene, index) => {
      const n = String(index + 1).padStart(2, "0");
      const spoken = scene.voiceOver || scene.description || "";
      return [`\n${n}. ${scene.title || ""}`, spoken].filter(Boolean).join("\n");
    }),
    vlog.cta,
    vlog.ending,
  ]
    .filter(Boolean)
    .join("\n");
}
