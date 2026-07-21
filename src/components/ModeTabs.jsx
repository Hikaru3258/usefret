import { useApp } from "../state/AppContext.jsx";

const MODES = [
  { key: "chord", label: "コード" },
  { key: "scale", label: "スケール" },
  { key: "custom", label: "カスタム" },
];

export default function ModeTabs() {
  const { mode, update } = useApp();

  return (
    <div className="control-group">
      <span className="control-label">モード</span>
      <div className="tab-strip" role="tablist" aria-label="コード / スケール切替">
        {MODES.map(m => (
          <button
            key={m.key}
            type="button"
            role="tab"
            aria-selected={mode === m.key}
            className={`tab-btn${mode === m.key ? " is-active" : ""}`}
            onClick={() => update({ mode: m.key })}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
