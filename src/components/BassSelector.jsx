import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO, DEGREES } from "../data/notes.js";

// オンコード（分数コード）のベース音ピッカー。
// ルートからの度数順に12音を並べ、音名＋度数を見ながらベースを選ぶ。
// デフォルトはルート（=通常のコード）。選択中をもう一度押すと解除。
export default function BassSelector() {
  const { root, bass, notation, update } = useApp();
  const noteNames = notation === "do" ? NOTES_DO : NOTES_EN;
  const activePc = bass ?? root;

  const select = (pc) => {
    update({ bass: pc === root || pc === bass ? null : pc });
  };

  return (
    <div className="control-group">
      <span className="control-label">ベース音（オンコード）</span>
      <div className="iv-grid" role="group" aria-label="オンコードのベース音選択">
        {DEGREES.map((deg, interval) => {
          const pc = (root + interval) % 12;
          const isActive = pc === activePc;
          return (
            <button
              key={interval}
              type="button"
              className={`iv-btn${isActive ? " is-bass-active" : ""}`}
              aria-pressed={isActive}
              aria-label={`ベース音 ${NOTES_EN[pc]}（度数 ${deg}）`}
              onClick={() => select(pc)}
            >
              <span className="iv-note">{noteNames[pc]}</span>
              <span className="iv-deg">{deg}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
