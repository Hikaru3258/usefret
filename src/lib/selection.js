import { CHORDS } from "../data/chords.js";
import { SCALES } from "../data/scales.js";

// 現在のモードで指板・再生に使うインターバル配列を返す
export function activeIntervals({ mode, chordType, scaleType, customIv }) {
  if (mode === "chord") return CHORDS[chordType].iv;
  if (mode === "scale") return SCALES[scaleType].iv;
  return customIv;
}

// インターバル配列が既知のコードと一致すればそのキーを返す（なければ null）
export function matchChordKey(intervals) {
  const sorted = [...intervals].sort((a, b) => a - b);
  for (const [key, def] of Object.entries(CHORDS)) {
    const iv = [...def.iv].sort((a, b) => a - b);
    if (iv.length === sorted.length && iv.every((v, i) => v === sorted[i])) {
      return key;
    }
  }
  return null;
}
