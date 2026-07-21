import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { SCALES } from "../data/scales.js";
import { activeIntervals } from "../lib/selection.js";
import { suggestScales } from "../lib/suggest.js";

// 進行→スケール提案（F22）。進行があればそれを、無ければ現在のコードを対象に
// 相性のよいスケールを提示。タップでスケールモードに切り替えて指板に表示する。
export default function ScaleSuggestPanel() {
  const app = useApp();
  const { progression, root, notation, update } = app;
  const names = notation === "do" ? NOTES_DO : NOTES_EN;

  // 対象ステップ：進行があれば進行、無ければ現在のコード1つ
  const steps = progression.length > 0
    ? progression
    : [{ root, iv: activeIntervals(app), bass: app.bass }];

  const suggestions = suggestScales(steps, 6);
  const source = progression.length > 0 ? `進行（${progression.length}コード）` : "現在のコード";

  const applyScale = (s) => {
    update({ mode: "scale", root: s.root, scaleType: s.scaleType });
  };

  return (
    <section className="panel tool-panel" aria-label="スケール提案">
      <div className="tool-head">
        <h3 className="tool-title">スケール提案</h3>
        <span className="tool-note">{source} に合う候補</span>
      </div>
      {suggestions.length > 0 ? (
        <div className="equiv-chips" role="group" aria-label="おすすめスケール">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              className={`alt-chip${s.full ? " is-full" : ""}`}
              onClick={() => applyScale(s)}
              title={s.full ? "全構成音をカバー" : `${s.covered}/${s.total} 音カバー`}
            >
              <span className="alt-symbol">{names[s.root]} {SCALES[s.scaleType].name.replace(/（.*）/, "")}</span>
              <span className="alt-sub">{s.full ? "全音カバー" : `${s.covered}/${s.total}`}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="prog-empty">コードを選ぶと候補が出ます。</p>
      )}
    </section>
  );
}
