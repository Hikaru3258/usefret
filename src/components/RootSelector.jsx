import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { ROMAN_DEGREES } from "../lib/diatonic.js";

export default function RootSelector() {
  const { root, notation, keyRoot, update } = useApp();
  const labels = notation === "do" ? NOTES_DO : NOTES_EN;

  return (
    <div className="control-group">
      <span className="control-label">
        ルート{keyRoot != null && <span className="control-label-note">（下段: キーでの度数）</span>}
      </span>
      <div className="root-grid" role="group" aria-label="ルート音の選択">
        {labels.map((label, pc) => (
          <button
            key={pc}
            type="button"
            className={`root-btn${pc === root ? " is-active" : ""}${keyRoot != null ? " has-deg" : ""}`}
            aria-pressed={pc === root}
            onClick={() => update({ root: pc })}
          >
            <span className="root-note">{label}</span>
            {keyRoot != null && (
              <span className="root-deg">{ROMAN_DEGREES[(pc - keyRoot + 12) % 12]}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
