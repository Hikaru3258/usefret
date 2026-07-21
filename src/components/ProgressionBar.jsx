import { useEffect, useRef, useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { CHORDS } from "../data/chords.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { nameIntervals } from "../lib/chordName.js";
import { parseProgression } from "../lib/parseChord.js";
import { startProgression, stopProgression } from "../lib/audio.js";

const BPM_MIN = 40;
const BPM_MAX = 240;
const BEATS_OPTIONS = [2, 4];

// 進行の1ステップの表示記号
function stepSymbol(step, names) {
  const suffix = nameIntervals(step.iv).suffix;
  const slash = step.bass != null && step.bass !== step.root ? `/${names[step.bass]}` : "";
  return names[step.root] + suffix + slash;
}

// コード進行の入力・再生（F15〜F18）
export default function ProgressionBar() {
  const app = useApp();
  const { progression, notation, update } = app;
  const names = notation === "do" ? NOTES_DO : NOTES_EN;

  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState([]);
  const [bpm, setBpm] = useState(100);
  const [beatsPerChord, setBeatsPerChord] = useState(4);
  const [loop, setLoop] = useState(true);
  const [withClick, setWithClick] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playIndex, setPlayIndex] = useState(-1);
  const playingRef = useRef(false);

  useEffect(() => () => { if (playingRef.current) stopProgression(); }, []);

  const setProgression = (steps) => update({ progression: steps });

  // ステップをアプリ状態へ反映（指板・InfoBarが追従）
  const loadStep = (step) => {
    if (step.chordType) {
      update({ mode: "chord", root: step.root, chordType: step.chordType, bass: step.bass });
    } else {
      update({ mode: "custom", root: step.root, customIv: step.iv, bass: step.bass });
    }
  };

  // 現在選択中のコードを進行の末尾に追加
  const addCurrent = () => {
    const iv = activeIntervals(app);
    const chordType = app.mode === "chord" ? app.chordType : matchChordKey(iv);
    const bass = app.bass != null && app.bass !== app.root ? app.bass : null;
    const step = { root: app.root, chordType: chordType ?? null, bass, iv };
    setProgression([...progression, step]);
  };

  // テキストを進行として読み込む
  const loadText = () => {
    const { steps, unknown: unk } = parseProgression(text);
    setUnknown(unk);
    const withIv = steps.map(s => ({ ...s, iv: CHORDS[s.chordType].iv }));
    setProgression(withIv);
  };

  const removeStep = (i) => setProgression(progression.filter((_, idx) => idx !== i));
  const clearAll = () => { stop(); setProgression([]); };

  // 移調（進行全体を±半音）
  const transpose = (delta) => {
    setProgression(progression.map(s => ({
      ...s,
      root: (s.root + delta + 12) % 12,
      bass: s.bass != null ? (s.bass + delta + 12) % 12 : null,
    })));
  };

  const stop = () => {
    stopProgression();
    setPlaying(false);
    playingRef.current = false;
    setPlayIndex(-1);
  };

  const play = async () => {
    if (progression.length === 0) return;
    setPlaying(true);
    playingRef.current = true;
    await startProgression(progression, {
      bpm, beatsPerChord, withClick, loop,
      onStep: (i) => { setPlayIndex(i); loadStep(progression[i]); },
    });
    // startProgression 内で最後に stopProgression が呼ばれた場合の後始末は onStep 経由では拾えないため、
    // ループ無し終了は Transport 停止後の状態同期を次の描画に任せる（playing は stop ボタンで解除）
  };

  return (
    <section className="panel tool-panel prog-panel" aria-label="コード進行">
      <div className="tool-head">
        <h3 className="tool-title">コード進行</h3>
        <span className="tool-note">{progression.length} コード</span>
      </div>

      {/* 入力 */}
      <div className="prog-input-row">
        <input
          type="text"
          className="prog-text"
          placeholder="例: C G Am F  /  Dm7 G7 Cmaj7"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") loadText(); }}
          aria-label="コード進行のテキスト入力"
        />
        <button type="button" className="prog-btn" onClick={loadText}>読み込み</button>
        <button type="button" className="prog-btn" onClick={addCurrent}>現在のコードを追加</button>
      </div>
      {unknown.length > 0 && (
        <p className="prog-warn">認識できないコード: {unknown.join(" ")}</p>
      )}

      {/* 進行チップ */}
      {progression.length > 0 ? (
        <div className="prog-chips" role="list" aria-label="コード進行">
          {progression.map((step, i) => (
            <div
              key={i}
              className={`prog-chip${i === playIndex ? " is-playing" : ""}`}
              role="listitem"
            >
              <button
                type="button"
                className="prog-chip-load"
                onClick={() => loadStep(step)}
                aria-label={`${stepSymbol(step, NOTES_EN)} を指板に表示`}
              >
                <span className="prog-chip-num">{i + 1}</span>
                <span className="prog-chip-sym">{stepSymbol(step, names)}</span>
              </button>
              <button
                type="button"
                className="prog-chip-del"
                onClick={() => removeStep(i)}
                aria-label={`${i + 1}番目を削除`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="prog-empty">コードを追加するか、テキストで入力してください。</p>
      )}

      {/* 再生・移調コントロール */}
      {progression.length > 0 && (
        <div className="prog-controls">
          <button
            type="button"
            className={`play-btn prog-play${playing ? " is-running" : ""}`}
            onClick={playing ? stop : play}
          >
            <span className="play-icon" aria-hidden="true">{playing ? "■" : "▶"}</span>
            {playing ? "停止" : "再生"}
          </button>

          <label className="prog-field">
            <span>テンポ</span>
            <input
              type="range" min={BPM_MIN} max={BPM_MAX} value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              aria-label="テンポ（BPM）"
            />
            <span className="prog-bpm">{bpm}</span>
          </label>

          <div className="tab-strip tab-strip-sm" role="group" aria-label="1コードの拍数">
            {BEATS_OPTIONS.map(b => (
              <button
                key={b}
                type="button"
                className={`tab-btn${beatsPerChord === b ? " is-active" : ""}`}
                onClick={() => setBeatsPerChord(b)}
              >
                {b}拍
              </button>
            ))}
          </div>

          <label className="prog-check">
            <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} />
            ループ
          </label>
          <label className="prog-check">
            <input type="checkbox" checked={withClick} onChange={(e) => setWithClick(e.target.checked)} />
            クリック
          </label>

          <div className="prog-transpose" role="group" aria-label="移調">
            <span className="prog-field-label">移調</span>
            <button type="button" className="tuning-step" onClick={() => transpose(-1)} aria-label="半音下げる">−</button>
            <button type="button" className="tuning-step" onClick={() => transpose(+1)} aria-label="半音上げる">＋</button>
          </div>

          <button type="button" className="prog-btn prog-clear" onClick={clearAll}>クリア</button>
        </div>
      )}
    </section>
  );
}
