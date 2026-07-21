import { useEffect, useRef, useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { TUNINGS } from "../data/tunings.js";
import { resolveOpenMidis, midiName } from "../lib/fretboard.js";
import { autoCorrelate, freqToNote } from "../lib/pitch.js";

// チューナー（F23）。マイク入力のピッチをリアルタイムに検出し、
// 現在のチューニングの各弦の目標音に対するズレを表示する。
// ※ マイク許可が必要。ブラウザのgetUserMediaに依存。
export default function Tuner() {
  const { tuning } = useApp();
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(null); // { note, octave, cents, freq }

  const ctxRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);

  const targetMidis = resolveOpenMidis(tuning);

  const stop = () => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close();
      ctxRef.current = null;
    }
    setActive(false);
    setReading(null);
  };

  useEffect(() => () => stop(), []); // アンマウントで解放

  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      const buffer = new Float32Array(analyser.fftSize);
      setActive(true);

      const tick = () => {
        analyser.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq > 0) {
          const n = freqToNote(freq);
          setReading({ ...n, freq });
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      setError(
        e && e.name === "NotAllowedError"
          ? "マイクの使用が許可されませんでした。"
          : "マイクを開始できませんでした（対応ブラウザで許可が必要です）。"
      );
      setActive(false);
    }
  };

  const cents = reading?.cents ?? 0;
  const inTune = reading && Math.abs(cents) <= 5;
  // 針の位置（-50..+50 cents → 0..100%）
  const needlePct = Math.max(0, Math.min(100, 50 + cents));

  return (
    <section className="panel tool-panel" aria-label="チューナー">
      <div className="tool-head">
        <h3 className="tool-title">チューナー</h3>
        <span className="tool-note">{TUNINGS[tuning]?.name || "カスタム"}</span>
      </div>

      {!active ? (
        <button type="button" className="prog-btn" onClick={start}>
          マイクで開始
        </button>
      ) : (
        <>
          <div className="tuner-display">
            <span className={`tuner-note${inTune ? " is-intune" : ""}`}>
              {reading ? `${reading.note}${reading.octave}` : "—"}
            </span>
            <span className="tuner-cents">
              {reading ? `${cents >= 0 ? "+" : ""}${cents}¢` : "音を鳴らしてください"}
            </span>
          </div>
          <div className="tuner-meter" aria-hidden="true">
            <div className="tuner-center" />
            <div
              className={`tuner-needle${inTune ? " is-intune" : ""}`}
              style={{ left: `${needlePct}%` }}
            />
          </div>
          <button type="button" className="prog-btn" onClick={stop}>停止</button>
        </>
      )}

      {error && <p className="prog-warn">{error}</p>}

      <div className="tuner-targets">
        {targetMidis.map((m, i) => (
          <span
            key={i}
            className={`tuner-target${reading && reading.midi === m ? " is-hit" : ""}`}
          >
            {midiName(m)}
          </span>
        ))}
      </div>
    </section>
  );
}
