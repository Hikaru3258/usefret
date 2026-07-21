import { useApp } from "../state/AppContext.jsx";
import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";
import { NOTES_EN } from "../data/notes.js";
import { chordToneLabels, labelFor } from "../lib/theory.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";

export default function InfoBar() {
  const app = useApp();
  const { root, mode, chordType, scaleType, notation } = app;

  const iv = activeIntervals(app);
  let name;
  if (mode === "chord") {
    name = CHORDS[chordType].name;
  } else if (mode === "scale") {
    name = SCALES[scaleType].name;
  } else {
    // カスタム：既知のコードと一致すればその名前を出す
    const match = matchChordKey(iv);
    name = match ? `${CHORDS[match].name}（${match}）` : "カスタムコード";
  }

  // タイトルのルート名：度数表記のときは英語音名で示す（"1 メジャー" では意味が通らないため）
  const rootLabel = notation === "deg" ? NOTES_EN[root] : labelFor(root, root, notation);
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
