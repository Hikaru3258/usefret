import { useApp } from "../state/AppContext.jsx";

const NOTATIONS = [
  { key: "en", label: "英語" },
  { key: "do", label: "ドレミ" },
  { key: "deg", label: "度数" },
];

export default function NotationTabs() {
  const { notation, update } = useApp();

  return (
    <div className="control-group">
      <span className="control-label">表記</span>
      <div className="tab-strip" role="tablist" aria-label="表記切替">
        {NOTATIONS.map(n => (
          <button
            key={n.key}
            type="button"
            role="tab"
            aria-selected={notation === n.key}
            className={`tab-btn${notation === n.key ? " is-active" : ""}`}
            onClick={() => update({ notation: n.key })}
          >
            {n.label}
          </button>
        ))}
      </div>
    </div>
  );
}
