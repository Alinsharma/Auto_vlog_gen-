export default function SceneCard({
  scene,
  index,
  total,
  editing,
  busy,
  onChange,
  onRegenerate,
}) {
  const number = String(index + 1).padStart(2, "0");
  const script = scene.voiceOver || scene.description || "";

  return (
    <article
      id={`scene-${index + 1}`}
      className={`scene-card accent-${index % 6} ${busy ? "is-busy" : ""}`}
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <header className="scene-head">
        <div className="scene-num">{number}</div>
        <div className="scene-head-copy">
          <p className="scene-index">
            {number} / {String(total).padStart(2, "0")}
          </p>
          {editing ? (
            <input
              className="scene-title-input"
              value={scene.title || ""}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          ) : (
            <h3>{scene.title}</h3>
          )}
        </div>
        <button type="button" className="ghost-btn" onClick={onRegenerate} disabled={busy}>
          {busy ? "…" : "Redo"}
        </button>
      </header>

      {editing ? (
        <label className="scene-block scene-voiceOver">
          <span>Vlog</span>
          <textarea rows={5} value={script} onChange={(event) => onChange({ voiceOver: event.target.value })} />
        </label>
      ) : (
        <p className="vlog-script">{script}</p>
      )}
    </article>
  );
}
