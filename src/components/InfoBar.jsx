import { useApp } from "../state/AppContext.jsx";
import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { chordToneLabels, labelFor } from "../lib/theory.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { analyzeChord, formatChordSymbol, nameIntervals } from "../lib/chordName.js";

export default function InfoBar() {
  const app = useApp();
  const { root, mode, chordType, scaleType, notation, bass } = app;

  const iv = activeIntervals(app);
  const symbolNotation = notation === "deg" ? "en" : notation;
  const symbolNames = symbolNotation === "do" ? NOTES_DO : NOTES_EN;
  const hasBass = mode !== "scale" && bass != null && bass !== root;

  // タイトルのルート名：度数表記のときは英語音名で示す（"1 メジャー" では意味が通らないため）
  let rootLabel = notation === "deg" ? NOTES_EN[root] : labelFor(root, root, notation);
  let name;
  if (mode === "chord") {
    name = CHORDS[chordType].name;
    if (hasBass) {
      rootLabel = `${symbolNames[root]}${nameIntervals(iv).suffix}/${symbolNames[bass]}`;
      name += "・オンコード";
    }
  } else if (mode === "scale") {
    name = SCALES[scaleType].name;
  } else if (hasBass) {
    // カスタム＋ベース指定：コード部はユーザーが選んだルートで命名し、ベースを付ける
    const named = nameIntervals(iv);
    rootLabel = `${symbolNames[root]}${named.suffix}/${symbolNames[bass]}`;
    name = "分数コード（オンコード）";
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
  const tonePcs = iv.map(i => (root + i) % 12);
  const showBassChip = hasBass && !tonePcs.includes(bass);

  return (
    <section className="panel info-bar" aria-label="選択中の情報">
      <h2 className="info-title">
        <span className="info-root">{rootLabel}</span>
        <span>{name}</span>
      </h2>
      <div className="info-tones" aria-label="構成音">
        {showBassChip && (
          <span className="tone-chip is-bass" title="ベース音">
            {labelFor(bass, root, notation)}
          </span>
        )}
        {tones.map((t, i) => (
          <span key={i} className={`tone-chip${i === 0 ? " is-root" : ""}`}>
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}
