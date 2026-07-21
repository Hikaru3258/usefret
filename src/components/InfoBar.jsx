import { useApp } from "../state/AppContext.jsx";
import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";
import { NOTES_EN } from "../data/notes.js";
import { chordToneLabels, labelFor } from "../lib/theory.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { analyzeChord, formatChordSymbol } from "../lib/chordName.js";

export default function InfoBar() {
  const app = useApp();
  const { root, mode, chordType, scaleType, notation } = app;

  const iv = activeIntervals(app);
  const symbolNotation = notation === "deg" ? "en" : notation;

  // タイトルのルート名：度数表記のときは英語音名で示す（"1 メジャー" では意味が通らないため）
  let rootLabel = notation === "deg" ? NOTES_EN[root] : labelFor(root, root, notation);
  let name;
  if (mode === "chord") {
    name = CHORDS[chordType].name;
  } else if (mode === "scale") {
    name = SCALES[scaleType].name;
  } else {
    // カスタム：命名エンジンで解釈（分数コード含む）。タイトルはシンボル表示にする
    const analysis = analyzeChord(root, iv);
    rootLabel = formatChordSymbol(analysis, symbolNotation);
    const match = matchChordKey(iv);
    if (analysis.single) name = "単音";
    else if (analysis.slash) name = "分数コード（オンコード）";
    else if (match) name = `${CHORDS[match].name}（${match}）`;
    else name = "カスタムコード";
  }

  const tones = chordToneLabels(root, iv, notation);

  return (
    <section className="panel info-bar" aria-label="選択中の情報">
      <h2 className="info-title">
        <span className="info-root">{rootLabel}</span>
        <span>{name}</span>
      </h2>
      <div className="info-tones" aria-label="構成音">
        {tones.map((t, i) => (
          <span key={i} className={`tone-chip${i === 0 ? " is-root" : ""}`}>
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}
