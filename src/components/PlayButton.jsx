import { useApp } from "../state/AppContext.jsx";
import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";
import { playChord, playScale } from "../lib/audio.js";

export default function PlayButton() {
  const { root, mode, chordType, scaleType } = useApp();
  const isChord = mode === "chord";

  const handlePlay = () => {
    if (isChord) {
      playChord(root, CHORDS[chordType].iv);
    } else {
      playScale(root, SCALES[scaleType].iv);
    }
  };

  return (
    <div className="control-group">
      <span className="control-label">再生</span>
      <button type="button" className="play-btn" onClick={handlePlay}>
        <span className="play-icon" aria-hidden="true">▶</span>
        {isChord ? "コードを再生" : "スケールを再生"}
      </button>
    </div>
  );
}
