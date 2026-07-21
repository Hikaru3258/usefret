import { useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { CHORDS } from "../data/chords.js";
import { diatonicChords } from "../lib/diatonic.js";
import { nameIntervals } from "../lib/chordName.js";

// ダイアトニックコード表示（F11）。パネル独自のキー選択（メジャーキー）を持ち、
// タップでそのコードを指板に反映する（キーは変わらない）。
export default function DiatonicPanel() {
  const { root, mode, chordType, notation, update } = useApp();
  const [useSeventh, setUseSeventh] = useState(false);
  const [key, setKey] = useState(root); // 初期値は現在のルート。以後はパネル内で選択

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
          onChange={(e) => setKey(Number(e.target.value))}
          aria-label="ダイアトニックのキー選択"
        >
          {names.map((n, pc) => (
            <option key={pc} value={pc}>{n} メジャー</option>
          ))}
        </select>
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
