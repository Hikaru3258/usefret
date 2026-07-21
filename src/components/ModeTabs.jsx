import { useApp } from "../state/AppContext.jsx";
import { activeIntervals } from "../lib/selection.js";

const MODES = [
  { key: "chord", label: "コード" },
  { key: "scale", label: "スケール" },
  { key: "custom", label: "カスタム" },
];

export default function ModeTabs() {
  const app = useApp();
  const { mode, update } = app;

  const switchTo = (target) => {
    if (target === mode) return;
    // カスタムへ切り替えるときは、現在表示中のコード/スケールの構成音を引き継ぐ
    if (target === "custom") {
      update({ mode: "custom", customIv: activeIntervals(app) });
    } else {
      update({ mode: target });
    }
  };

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
            onClick={() => switchTo(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
