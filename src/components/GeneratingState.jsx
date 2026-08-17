import { useEffect, useState } from "react";

const STEPS = ["Reading the brief", "Cutting the structure", "Writing voice-over", "Picking visuals"];

export default function GeneratingState({ topic }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((current) => (current + 1) % STEPS.length), 1100);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="panel generating-panel viewfinder" aria-live="polite">
      <div className="rec-big" />
      <div>
        <p className="generating-kicker">{STEPS[step]}</p>
        <p className="generating-copy">{topic || "Your vlog"}</p>
      </div>
      <div className="film" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
        <span />
        <span />
      </div>
    </section>
  );
}
