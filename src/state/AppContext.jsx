import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { decodeHash } from "../lib/share.js";

const initialState = {
  root: 0,            // ルートのピッチクラス 0..11 （0=C）
  mode: "chord",      // "chord" | "scale" | "custom"
  chordType: "M",     // data/chords.js のキー
  scaleType: "major", // data/scales.js のキー
  customIv: [0, 4, 7], // カスタムコードのインターバル（0=ルートは常に含む）
  bass: null,         // オンコードのベース音ピッチクラス（null=ルートと同じ）
  keyRoot: null,      // 選択中のキー（メジャーキーのルートpc。null=未設定）
  notation: "en",     // "en"(英語) | "do"(ドレミ) | "deg"(度数)
  tuning: "standard", // data/tunings.js のキー（Phase 2〜）
  soundType: "synth", // "synth" | "guitar"（Phase 2〜）
  fretStart: 0,       // 表示開始フレット（スマホ用。Phase 2〜）
  fretEnd: 22,        // 表示終端フレット
  progression: [],    // コード進行 [{root, type}]（Phase 3〜）
  handed: "right",    // "right" | "left"（左利き反転。Phase 4〜）
};

const AppContext = createContext(null);

// URLハッシュに共有状態があれば初期状態に反映する（F24）
function seededInitialState() {
  if (typeof location === "undefined" || !location.hash) return initialState;
  const patch = decodeHash(location.hash);
  return patch ? { ...initialState, ...patch } : initialState;
}

export function AppProvider({ children }) {
  const [state, setState] = useState(seededInitialState);

  // 部分更新。常に新しいオブジェクトを返す（イミュータブル）
  const update = useCallback((patch) => {
    setState(prev => ({ ...prev, ...patch }));
  }, []);

  const value = useMemo(() => ({ ...state, update }), [state, update]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp は AppProvider の内側で使うこと");
  return ctx;
}
