import { useState } from "react";
import SceneCard from "./SceneCard";
import { formatVlogScript } from "../data/options";

function EditableBlock({ label, value, field, editing, onChange, as = "p" }) {
  if (editing) {
    return (
      <label className="edit-block">
        <span>{label}</span>
        <textarea
          rows={as === "h1" ? 2 : 3}
          value={value || ""}
          onChange={(event) => onChange(field, event.target.value)}
        />
      </label>
    );
  }
  if (!value) return null;
  const Tag = as;
  return (
    <div className={`copy-block ${as === "h1" ? "is-title" : ""}`}>
      {editing ? <span>{label}</span> : null}
      <Tag>{value}</Tag>
    </div>
  );
}

export default function VlogPreview({
  vlog,
  input,
  error,
  busyScene,
  onFieldChange,
  onSceneChange,
  onRegenerate,
  onRegenerateScene,
  onBack,
  onStartOver,
}) {
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const scenes = Array.isArray(vlog?.scenes) ? vlog.scenes : [];
  const totalSeconds = scenes.reduce((sum, scene) => sum + (Number(scene.durationSeconds) || 0), 0);

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(formatVlogScript(vlog));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="preview">
      <div className="preview-toolbar">
        <button type="button" className="ghost-btn" onClick={onBack}>
          Back
        </button>
        <div className="toolbar-right">
          <button
            type="button"
            className={`ghost-btn ${editing ? "is-on" : ""}`}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? "Done" : "Edit"}
          </button>
          <button type="button" className="ghost-btn" onClick={copyScript}>
            {copied ? "Copied" : "Copy script"}
          </button>
          <button type="button" className="ghost-btn" onClick={onRegenerate}>
            Regenerate
          </button>
          <button type="button" className="ghost-btn" onClick={onStartOver}>
            New
          </button>
        </div>
      </div>

      {error ? <p className="banner banner-error">{error}</p> : null}

      <header className="preview-hero panel viewfinder">
        <div className="hero-pills">
          <span className="pill pill-rec">REC</span>
          <span className="pill">{scenes.length} scenes</span>
          {totalSeconds ? <span className="pill">{Math.round(totalSeconds / 60)}:{String(totalSeconds % 60).padStart(2, "0")}</span> : null}
          {input?.tone ? <span className="pill">{input.tone}</span> : null}
          {input?.language ? <span className="pill">{input.language}</span> : null}
        </div>
        <EditableBlock
          label="Title"
          field="title"
          value={vlog.title}
          editing={editing}
          onChange={onFieldChange}
          as="h1"
        />
        <EditableBlock
          label="Hook"
          field="hook"
          value={vlog.hook}
          editing={editing}
          onChange={onFieldChange}
          as="blockquote"
        />
        <EditableBlock
          label="Intro"
          field="introduction"
          value={vlog.introduction}
          editing={editing}
          onChange={onFieldChange}
        />
      </header>

      {scenes.length > 0 ? (
        <ol className="timeline">
          {scenes.map((scene, index) => (
            <li key={scene.id || `tick-${index}`}>
              <a href={`#scene-${index + 1}`}>
                <em>{String(index + 1).padStart(2, "0")}</em>
                <span>{scene.title || `Scene ${index + 1}`}</span>
              </a>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="scene-list">
        {scenes.map((scene, index) => (
          <SceneCard
            key={scene.id || `scene-${index}`}
            scene={scene}
            index={index}
            total={scenes.length}
            editing={editing}
            busy={busyScene === index}
            onChange={(patch) => onSceneChange(index, patch)}
            onRegenerate={() => onRegenerateScene(index)}
          />
        ))}
      </div>

      {(vlog.cta || vlog.ending || editing) && (
        <footer className="preview-close panel end-card">
          <EditableBlock label="CTA" field="cta" value={vlog.cta} editing={editing} onChange={onFieldChange} />
          <EditableBlock label="Ending" field="ending" value={vlog.ending} editing={editing} onChange={onFieldChange} />
        </footer>
      )}
    </section>
  );
}
