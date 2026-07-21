import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { CHORDS } from "../data/chords.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { nameIntervals } from "../lib/chordName.js";

// 選択中のコードの「転回形」と「同じ構成音を持つ別名コード」を表示するパネル。
// - 転回形: 構成音を順にベースへ回した C → C/E → C/G。タップで bass に適用。
// - 別名: 各構成音をルートと読み替えて既知のコードになるもの（C6 ↔ Am7 等）。タップで読み替えを適用。
export default function InversionsPanel() {
  const app = useApp();
  const { root, mode, notation, bass, update } = app;

  if (mode === "scale") return null;
  const iv = activeIntervals(app);
  if (iv.length < 2) return null;

  const symbolNotation = notation === "deg" ? "en" : notation;
  const names = symbolNotation === "do" ? NOTES_DO : NOTES_EN;
  const baseSymbol = names[root] + nameIntervals(iv).suffix;
  const activeBass = bass ?? root;

  // 転回形（構成音の並び順に、第N転回としてベースを回す）
  const inversions = iv.map((interval, idx) => {
    const pc = (root + interval) % 12;
    return {
      pc,
      label: idx === 0 ? "基本形" : `第${idx}転回`,
      symbol: idx === 0 ? baseSymbol : `${baseSymbol}/${names[pc]}`,
      isActive: pc === activeBass,
    };
  });

  // 別名（構成音をルートに読み替えて、既知のコード定義に一致するもの）
  const alternates = iv
    .slice(1)
    .map((interval) => {
      const pc = (root + interval) % 12;
      const rel = iv.map(x => (x - interval + 12) % 12).sort((a, b) => a - b);
      const key = matchChordKey(rel);
      if (!key) return null;
      return {
        pc,
        key,
        rel,
        symbol: names[pc] + nameIntervals(rel).suffix,
        jaName: CHORDS[key].name,
      };
    })
    .filter(Boolean);

  const applyInversion = (inv) => {
    update({ bass: inv.pc === root ? null : inv.pc });
  };

  const applyAlternate = (alt) => {
    if (mode === "chord") {
      update({ root: alt.pc, chordType: alt.key });
    } else {
      update({ root: alt.pc, customIv: alt.rel });
    }
  };

  return (
    <section className="panel equiv-panel" aria-label="転回形と別名コード">
      <div className="equiv-row">
        <span className="control-label">転回形</span>
        <div className="equiv-chips" role="group" aria-label="転回形の選択">
          {inversions.map(inv => (
            <button
              key={inv.pc}
              type="button"
              className={`alt-chip${inv.isActive ? " is-active" : ""}`}
              aria-pressed={inv.isActive}
              onClick={() => applyInversion(inv)}
            >
              <span className="alt-symbol">{inv.symbol}</span>
              <span className="alt-sub">{inv.label}</span>
            </button>
          ))}
        </div>
      </div>
      {alternates.length > 0 && (
        <div className="equiv-row">
          <span className="control-label">同じ構成音の別名</span>
          <div className="equiv-chips" role="group" aria-label="別名コードの選択">
            {alternates.map(alt => (
              <button
                key={alt.pc}
                type="button"
                className="alt-chip"
                title={`ルートを ${NOTES_EN[alt.pc]} と読み替える`}
                onClick={() => applyAlternate(alt)}
              >
                <span className="alt-symbol">{alt.symbol}</span>
                <span className="alt-sub">{alt.jaName}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
