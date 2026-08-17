import { AUDIENCES, DURATIONS, LANGUAGES, TONES } from "../data/options";

function ChipRow({ label, value, options, onChange, shorten }) {
  return (
    <fieldset className="field">
      <legend>{label}</legend>
      <div className="chip-row">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={option === value ? "chip is-on" : "chip"}
            onClick={() => onChange(option)}
          >
            {shorten ? shorten(option) : option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function VlogForm({ input, onChange, onSubmit, error, busy }) {
  const update = (patch) => onChange({ ...input, ...patch });

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!input.topic.trim() || busy) return;
    onSubmit(input);
  };

  return (
    <form className="panel form-panel viewfinder" onSubmit={handleSubmit}>
      <div className="rundown">
        <span className="rundown-kicker">Run of show</span>
        <strong>{input.topic.trim() || "Untitled vlog"}</strong>
        <span>
          {input.duration} · 5 sections · more content in each · {input.tone}
        </span>
      </div>

      <label className="field topic-field">
        <span>Topic</span>
        <input
          className="topic-input"
          value={input.topic}
          onChange={(event) => update({ topic: event.target.value })}
          placeholder="What’s the vlog about?"
          autoFocus
          required
          minLength={3}
        />
      </label>

      <ChipRow
        label="Duration"
        value={input.duration}
        options={DURATIONS}
        onChange={(duration) => update({ duration })}
        shorten={(option) => option.replace(" min", "m")}
      />

      <fieldset className="field">
        <legend>Tone</legend>
        <div className="chip-row">
          {TONES.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip tone-chip tone-${option.toLowerCase()} ${option === input.tone ? "is-on" : ""}`}
              onClick={() => update({ tone: option })}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>

      <ChipRow
        label="Language"
        value={input.language}
        options={LANGUAGES}
        onChange={(language) => update({ language })}
      />

      <label className="field">
        <span>Audience</span>
        <select value={input.audience} onChange={(event) => update({ audience: event.target.value })}>
          {AUDIENCES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Preferences (optional)</span>
        <input
          value={input.preferences}
          onChange={(event) => update({ preferences: event.target.value })}
          placeholder="Night shoots, no talking-head…"
        />
      </label>

      {error ? <p className="banner banner-error">{error}</p> : null}

      <button className="primary-btn" type="submit" disabled={busy || input.topic.trim().length < 3}>
        <span className="play" />
        {busy ? "Generating…" : "Generate vlog"}
      </button>
    </form>
  );
}
