import { useApp } from "../state/AppContext.jsx";
import { setSoundType } from "../lib/audio.js";

const SOUNDS = [
  { key: "synth", label: "シンセ" },
  { key: "guitar", label: "ギター" },
];

// 音色切替。ギターは public/samples/guitar/ の音源（無ければ撥弦風シンセ）。
export default function SoundToggle() {
  const { soundType, update } = useApp();

  const select = (key) => {
    update({ soundType: key });
    setSoundType(key); // ギター初回選択時に音源の読み込みを開始
  };

  return (
    <div className="control-group">
      <span className="control-label">音色</span>
      <div className="tab-strip" role="tablist" aria-label="音色切替">
        {SOUNDS.map(s => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={soundType === s.key}
            className={`tab-btn${soundType === s.key ? " is-active" : ""}`}
            onClick={() => select(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
