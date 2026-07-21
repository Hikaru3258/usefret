import { useApp } from "../state/AppContext.jsx";
import { CHORDS, CHORD_KEYS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";

export default function TypeSelect() {
  const { mode, chordType, scaleType, update } = useApp();
  const isChord = mode === "chord";
  const table = isChord ? CHORDS : SCALES;
  const keys = isChord ? CHORD_KEYS : Object.keys(SCALES);
  const value = isChord ? chordType : scaleType;

  const handleChange = (e) => {
    update(isChord ? { chordType: e.target.value } : { scaleType: e.target.value });
  };

  return (
    <div className="control-group">
      <span className="control-label">{isChord ? "コード種類" : "スケール種類"}</span>
      <select
        className="type-select"
        value={value}
        onChange={handleChange}
        aria-label={isChord ? "コード種類の選択" : "スケール種類の選択"}
      >
        {keys.map(key => (
          <option key={key} value={key}>
            {isChord ? `${table[key].name}（${key}）` : table[key].name}
          </option>
        ))}
      </select>
    </div>
  );
}
