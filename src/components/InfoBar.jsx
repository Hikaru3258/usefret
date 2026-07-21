import { useApp } from "../state/AppContext.jsx";
import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { chordToneLabels, labelFor } from "../lib/theory.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { analyzeChord, formatChordSymbol, nameIntervals } from "../lib/chordName.js";
import { romanForChord } from "../lib/diatonic.js";

export default function InfoBar() {
  const app = useApp();
  const { root, mode, chordType, scaleType, notation, bass, keyRoot } = app;

  const iv = activeIntervals(app);
  const symbolNotation = notation === "deg" ? "en" : notation;
  const symbolNames = symbolNotation === "do" ? NOTES_DO : NOTES_EN;
  const hasBass = mode !== "scale" && bass != null && bass !== root;

  // タイトルのルート名：度数表記のときは英語音名で示す（"1 メジャー" では意味が通らないため）
  let rootLabel = notation === "deg" ? NOTES_EN[root] : labelFor(root, root, notation);
  let name;
  if (mode === "chord") {
    // カスタムモードと表記を統一：ルート欄にコード記号（例 C7）、名前欄に「日本語名（キー）」
    rootLabel = `${symbolNames[root]}${nameIntervals(iv).suffix}`;
    name = `${CHORDS[chordType].name}（${chordType}）`;
    if (hasBass) {
      rootLabel += `/${symbolNames[bass]}`;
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

  // キー設定時: キーから見た度数（ローマ数字）バッジ
  const roman = keyRoot != null && mode !== "scale" && iv.length >= 2
    ? romanForChord(keyRoot, root, iv, nameIntervals(iv).suffix)
    : null;

  return (
    <section className="panel info-bar" aria-label="選択中の情報">
      <h2 className="info-title">
        <span className="info-root">{rootLabel}</span>
        <span>{name}</span>
        {roman && (
          <span className="degree-badge" title="選択中のキーから見た度数">
            {NOTES_EN[keyRoot]}キー: {roman}
          </span>
        )}
      </h2>
      <div className="info-tones" aria-label="構成音">
        {showBassChip && (
          <span className="tone-chip is-bass" title="ベース音">
            {labelFor(bass, root, notation)}
          </span>
        )}
        {tones.map((t, i) => {
          const isBassTone = hasBass && tonePcs[i] === bass;
          return (
            <span
              key={i}
              className={`tone-chip${i === 0 ? " is-root" : ""}${isBassTone ? " is-bass" : ""}`}
              title={isBassTone ? "ベース音" : undefined}
            >
              {t}
            </span>
          );
        })}
      </div>
    </section>
  );
}
