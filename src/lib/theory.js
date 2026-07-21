import { NOTES_EN, NOTES_DO, DEGREES } from "../data/notes.js";

// ルート(0..11)とインターバル配列から、構成音ピッチクラスのSetを作る
export function pcSet(root, intervals) {
  return new Set(intervals.map(i => (root + i) % 12));
}

// あるピッチクラスの表示ラベルを、表記モードに応じて返す
export function labelFor(pc, root, notation) {
  if (notation === "en") return NOTES_EN[pc];
  if (notation === "do") return NOTES_DO[pc];
  return DEGREES[(pc - root + 12) % 12]; // "deg"
}

// 構成音を「ルートからの並び順」でラベル化（InfoBar用）
export function chordToneLabels(root, intervals, notation) {
  return intervals.map(i => labelFor((root + i) % 12, root, notation));
}
