import VlogForm from "./components/VlogForm";
import GeneratingState from "./components/GeneratingState";
import VlogPreview from "./components/VlogPreview";
import { useVlogGenerator } from "./hooks/useVlogGenerator";

export default function App() {
  const {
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
  } = useVlogGenerator();

  return (
    <div className="app">
      <div className="stage" aria-hidden="true" />
      <header className="topbar">
        <div className="brand">
          <span className="rec" />
          Alin
        </div>
        <span className="brand-tag">Vlog studio</span>
      </header>

      <main>
        {status === "generating" ? (
          <GeneratingState topic={input.topic} />
        ) : status === "ready" && vlog ? (
          <VlogPreview
            vlog={vlog}
            input={input}
            error={error}
            busyScene={busyScene}
            onFieldChange={updateVlogField}
            onSceneChange={updateScene}
            onRegenerate={regenerate}
            onRegenerateScene={regenerateScene}
            onBack={resetToForm}
            onStartOver={startOver}
          />
        ) : (
          <VlogForm input={input} onChange={setInput} onSubmit={generate} error={error} />
        )}
      </main>
    </div>
  );
}
