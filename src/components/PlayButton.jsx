import { useApp } from "../state/AppContext.jsx";
import { playChord, playScale } from "../lib/audio.js";
import { activeIntervals } from "../lib/selection.js";

export default function PlayButton() {
  const app = useApp();
  const { root, mode, bass } = app;
  const isChord = mode !== "scale"; // カスタムも和音として再生

  const handlePlay = () => {
    const iv = activeIntervals(app);
    if (isChord) {
      playChord(root, iv, bass != null && bass !== root ? bass : null);
    } else {
      playScale(root, iv);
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
