import { useEffect, useRef, useState } from "react";
import { startMetronome, stopMetronome, setMetronomeBpm } from "../lib/audio.js";

const BPM_MIN = 40;
const BPM_MAX = 240;
const BEAT_OPTIONS = [2, 3, 4, 6];

// メトロノーム（F13）。Tone.Transport + Loop（lib/audio.js に実装）。
export default function Metronome() {
  const [bpm, setBpm] = useState(120);
  const [beats, setBeats] = useState(4);
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);

  // アンマウント時に停止
  useEffect(() => () => { if (runningRef.current) stopMetronome(); }, []);

  const toggle = async () => {
    if (running) {
      stopMetronome();
      setRunning(false);
      runningRef.current = false;
    } else {
      await startMetronome(bpm, beats);
      setRunning(true);
      runningRef.current = true;
    }
  };

  const changeBpm = (v) => {
    const clamped = Math.min(BPM_MAX, Math.max(BPM_MIN, v));
    setBpm(clamped);
    if (runningRef.current) setMetronomeBpm(clamped);
  };

  const changeBeats = async (v) => {
    setBeats(v);
    if (runningRef.current) await startMetronome(bpm, v); // 拍子はループ再構築
  };

  return (
    <section className="panel tool-panel" aria-label="メトロノーム">
      <div className="tool-head">
        <h3 className="tool-title">メトロノーム</h3>
        <span className="tool-note">{bpm} BPM・{beats}拍子</span>
      </div>
      <div className="metro-controls">
        <input
          type="range"
          className="metro-slider"
          min={BPM_MIN} max={BPM_MAX} value={bpm}
          onChange={(e) => changeBpm(Number(e.target.value))}
          aria-label="テンポ（BPM）"
        />
        <div className="metro-row">
          <button type="button" className="tuning-step" aria-label="テンポを下げる" onClick={() => changeBpm(bpm - 1)}>−</button>
          <span className="metro-bpm">{bpm}</span>
          <button type="button" className="tuning-step" aria-label="テンポを上げる" onClick={() => changeBpm(bpm + 1)}>＋</button>
          <div className="tab-strip tab-strip-sm" role="tablist" aria-label="拍子">
            {BEAT_OPTIONS.map(b => (
              <button
                key={b}
                type="button" role="tab" aria-selected={beats === b}
                className={`tab-btn${beats === b ? " is-active" : ""}`}
                onClick={() => changeBeats(b)}
              >
                {b}
              </button>
            ))}
          </div>
          <button type="button" className={`play-btn metro-toggle${running ? " is-running" : ""}`} onClick={toggle}>
            <span className="play-icon" aria-hidden="true">{running ? "■" : "▶"}</span>
            {running ? "停止" : "スタート"}
          </button>
        </div>
      </div>
    </section>
  );
}
