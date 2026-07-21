import { useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { CHORDS } from "../data/chords.js";
import { diatonicChords } from "../lib/diatonic.js";
import { nameIntervals } from "../lib/chordName.js";

// ダイアトニックコード表示（F11）。キーはグローバルの keyRoot と共有
// （未設定なら現在のルートを仮のキーとして表示）。タップでコードを指板に反映。
export default function DiatonicPanel() {
  const { root, mode, chordType, notation, keyRoot, update } = useApp();
  const [useSeventh, setUseSeventh] = useState(false);
  const key = keyRoot ?? root;

  const names = notation === "do" ? NOTES_DO : NOTES_EN;
  const chords = diatonicChords(key, useSeventh);

  const apply = (c) => {
    update({ mode: "chord", root: c.pc, chordType: c.chordKey, bass: null });
  };

  return (
    <section className="panel tool-panel" aria-label="ダイアトニックコード">
      <div className="tool-head">
        <h3 className="tool-title">ダイアトニック</h3>
        <label className="tool-note" htmlFor="diatonic-key">キー:</label>
        <select
          id="diatonic-key"
          className="type-select key-select"
          value={key}
          onChange={(e) => update({ keyRoot: Number(e.target.value) })}
          aria-label="ダイアトニックのキー選択"
        >
          {names.map((n, pc) => (
            <option key={pc} value={pc}>{n} メジャー</option>
          ))}
        </select>
        {keyRoot == null && <span className="tool-note">（未設定: ルートを仮キー表示）</span>}
        <div className="tab-strip tab-strip-sm" role="tablist" aria-label="三和音/四和音">
          <button
            type="button" role="tab" aria-selected={!useSeventh}
            className={`tab-btn${!useSeventh ? " is-active" : ""}`}
            onClick={() => setUseSeventh(false)}
          >
            三和音
          </button>
          <button
            type="button" role="tab" aria-selected={useSeventh}
            className={`tab-btn${useSeventh ? " is-active" : ""}`}
            onClick={() => setUseSeventh(true)}
          >
            セブンス
          </button>
        </div>
      </div>
      <div className="equiv-chips" role="group" aria-label="ダイアトニックコードの選択">
        {chords.map(c => {
          const symbol = names[c.pc] + nameIntervals(CHORDS[c.chordKey].iv).suffix;
          const isActive = mode === "chord" && c.pc === root && c.chordKey === chordType;
          return (
            <button
              key={c.degree}
              type="button"
              className={`alt-chip${isActive ? " is-active" : ""}`}
              onClick={() => apply(c)}
            >
              <span className="alt-symbol">{symbol}</span>
              <span className="alt-sub">{c.roman}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
