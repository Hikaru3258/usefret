import { useEffect, useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";
import { CHORDS } from "../data/chords.js";
import { activeIntervals, matchChordKey } from "../lib/selection.js";
import { nameIntervals } from "../lib/chordName.js";
import { loadLibrary, addLibraryItem, removeLibraryItem, newId } from "../lib/storage.js";
import { shareUrl } from "../lib/share.js";

// マイライブラリ（F19 保存）＋ URL共有（F24）
export default function LibraryPanel() {
  const app = useApp();
  const { notation, progression, update } = app;
  const names = notation === "do" ? NOTES_DO : NOTES_EN;

  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => { setItems(loadLibrary()); }, []);

  const currentChordLabel = () => {
    const iv = activeIntervals(app);
    const suffix = nameIntervals(iv).suffix;
    return names[app.root] + suffix;
  };

  const saveChord = () => {
    const iv = activeIntervals(app);
    const chordType = app.mode === "chord" ? app.chordType : matchChordKey(iv);
    const item = {
      id: newId(),
      name: name.trim() || currentChordLabel(),
      kind: "chord",
      data: {
        root: app.root, mode: app.mode, chordType: chordType ?? app.chordType,
        scaleType: app.scaleType, customIv: app.customIv, bass: app.bass,
      },
    };
    setItems(addLibraryItem(item));
    setName("");
  };

  const saveProgression = () => {
    if (progression.length === 0) return;
    const item = {
      id: newId(),
      name: name.trim() || `進行 (${progression.length})`,
      kind: "progression",
      data: progression.map(s => ({ root: s.root, chordType: s.chordType, bass: s.bass, iv: s.iv })),
    };
    setItems(addLibraryItem(item));
    setName("");
  };

  const loadItem = (item) => {
    if (item.kind === "chord") {
      const d = item.data;
      update({
        mode: d.mode, root: d.root, chordType: d.chordType,
        scaleType: d.scaleType, customIv: d.customIv, bass: d.bass,
      });
    } else {
      update({ progression: item.data });
    }
  };

  const remove = (id) => setItems(removeLibraryItem(id));

  const share = async () => {
    const url = shareUrl(app);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // クリップボードが使えない場合はURLバーのハッシュだけ更新
      if (typeof location !== "undefined") location.hash = url.split("#")[1] || "";
    }
  };

  return (
    <section className="panel tool-panel" aria-label="マイライブラリと共有">
      <div className="tool-head">
        <h3 className="tool-title">マイライブラリ</h3>
        <span className="tool-note">{items.length} 件保存</span>
      </div>

      <div className="lib-save-row">
        <input
          type="text"
          className="prog-text"
          placeholder="名前（任意）"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-label="保存名"
        />
        <button type="button" className="prog-btn" onClick={saveChord}>コードを保存</button>
        <button
          type="button" className="prog-btn"
          onClick={saveProgression}
          disabled={progression.length === 0}
        >
          進行を保存
        </button>
      </div>

      <div className="lib-share-row">
        <button type="button" className="prog-btn" onClick={share}>
          {copied ? "URLをコピーしました" : "URLで共有"}
        </button>
      </div>

      {items.length > 0 ? (
        <ul className="lib-list">
          {items.map(item => (
            <li key={item.id} className="lib-item">
              <button
                type="button"
                className="lib-item-load"
                onClick={() => loadItem(item)}
                aria-label={`${item.name} を読み込む`}
              >
                <span className={`lib-badge lib-badge-${item.kind}`}>
                  {item.kind === "chord" ? "コード" : "進行"}
                </span>
                <span className="lib-item-name">{item.name}</span>
              </button>
              <button
                type="button"
                className="prog-chip-del"
                onClick={() => remove(item.id)}
                aria-label={`${item.name} を削除`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="prog-empty">保存したコード・進行がここに並びます（端末内に保存）。</p>
      )}
    </section>
  );
}
