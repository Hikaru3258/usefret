import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO, DEGREES } from "../data/notes.js";

// カスタムコードの構成音ピッカー。
// ルート（interval 0）からの度数順に12音を並べ、音名＋度数を見ながらトグルで選ぶ。
export default function ChordBuilder() {
  const { root, notation, customIv, update } = useApp();
  const noteNames = notation === "do" ? NOTES_DO : NOTES_EN;

  const toggle = (interval) => {
    if (interval === 0) return; // ルートは外せない
    const next = customIv.includes(interval)
      ? customIv.filter(i => i !== interval)
      : [...customIv, interval].sort((a, b) => a - b);
    update({ customIv: next });
  };

  return (
    <div className="control-group">
      <span className="control-label">構成音（タップで選択）</span>
      <div className="iv-grid" role="group" aria-label="カスタムコードの構成音選択">
        {DEGREES.map((deg, interval) => {
          const pc = (root + interval) % 12;
          const isRoot = interval === 0;
          const isActive = customIv.includes(interval);
          return (
            <button
              key={interval}
              type="button"
              className={`iv-btn${isActive ? " is-active" : ""}${isRoot ? " is-root" : ""}`}
              aria-pressed={isActive}
              aria-label={`${NOTES_EN[pc]}（度数 ${deg}）`}
              title={isRoot ? "ルート（ルート欄で変更）" : undefined}
              onClick={() => toggle(interval)}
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
