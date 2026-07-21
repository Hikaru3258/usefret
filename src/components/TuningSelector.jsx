import { useApp } from "../state/AppContext.jsx";
import { TUNINGS } from "../data/tunings.js";
import { resolveOpenMidis, midiName } from "../lib/fretboard.js";

const MIDI_MIN = 28; // E1
const MIDI_MAX = 72; // C5

// チューニング切替。プリセット＋「カスタム」（各弦を半音単位で上下）。
// カスタム時は state.tuning が MIDI 配列になる（1弦→6弦の順）。
export default function TuningSelector() {
  const { tuning, update } = useApp();
  const isCustom = Array.isArray(tuning);
  const openMidis = resolveOpenMidis(tuning);

  const handleSelect = (e) => {
    const v = e.target.value;
    update({ tuning: v === "custom" ? [...openMidis] : v });
  };

  const shiftString = (idx, delta) => {
    const next = openMidis.map((m, i) =>
      i === idx ? Math.min(MIDI_MAX, Math.max(MIDI_MIN, m + delta)) : m
    );
    update({ tuning: next });
  };

  return (
    <div className="control-group">
      <span className="control-label">チューニング</span>
      <select
        className="type-select tuning-select"
        value={isCustom ? "custom" : tuning}
        onChange={handleSelect}
        aria-label="チューニングの選択"
      >
        {Object.entries(TUNINGS).map(([key, def]) => (
          <option key={key} value={key}>{def.name}</option>
        ))}
        <option value="custom">カスタム（各弦指定）</option>
      </select>
      {isCustom && (
        <div className="tuning-strings" role="group" aria-label="各弦のチューニング">
          {openMidis.map((midi, i) => (
            <div key={i} className="tuning-string">
              <span className="tuning-string-label">{i + 1}弦</span>
              <button
                type="button"
                className="tuning-step"
                aria-label={`${i + 1}弦を半音下げる`}
                onClick={() => shiftString(i, -1)}
              >
                −
              </button>
              <span className="tuning-note">{midiName(midi)}</span>
              <button
                type="button"
                className="tuning-step"
                aria-label={`${i + 1}弦を半音上げる`}
                onClick={() => shiftString(i, +1)}
              >
                ＋
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
