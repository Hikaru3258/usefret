import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";

export default function RootSelector() {
  const { root, notation, update } = useApp();
  const labels = notation === "do" ? NOTES_DO : NOTES_EN;

  return (
    <div className="control-group">
      <span className="control-label">ルート</span>
      <div className="root-grid" role="group" aria-label="ルート音の選択">
        {labels.map((label, pc) => (
          <button
            key={pc}
            type="button"
            className={`root-btn${pc === root ? " is-active" : ""}`}
            aria-pressed={pc === root}
            onClick={() => update({ root: pc })}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
