import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";

// キー（メジャーキー）の選択。設定するとルート選択ボタンと InfoBar に
// キーから見た度数（ローマ数字）が表示される。ダイアトニックパネルとも共有。
export default function KeySelector() {
  const { keyRoot, notation, update } = useApp();
  const names = notation === "do" ? NOTES_DO : NOTES_EN;

  return (
    <div className="control-group">
      <span className="control-label">キー</span>
      <select
        className="type-select key-select"
        value={keyRoot ?? ""}
        onChange={(e) => update({ keyRoot: e.target.value === "" ? null : Number(e.target.value) })}
        aria-label="キーの選択"
      >
        <option value="">未設定</option>
        {names.map((n, pc) => (
          <option key={pc} value={pc}>{n} メジャー</option>
        ))}
      </select>
    </div>
  );
}
