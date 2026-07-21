import { useApp } from "../state/AppContext.jsx";

const OPTIONS = [
  { key: "right", label: "右利き" },
  { key: "left", label: "左利き" },
];

// 利き手（指板の左右反転, F25）
export default function HandedToggle() {
  const { handed, update } = useApp();

  return (
    <div className="control-group">
      <span className="control-label">利き手</span>
      <div className="tab-strip" role="tablist" aria-label="利き手（指板の反転）">
        {OPTIONS.map(o => (
          <button
            key={o.key}
            type="button"
            role="tab"
            aria-selected={handed === o.key}
            className={`tab-btn${handed === o.key ? " is-active" : ""}`}
            onClick={() => update({ handed: o.key })}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
