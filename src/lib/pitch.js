// ピッチ検出（F23 チューナー）。自己相関法で基本周波数を推定する純粋関数。
import { NOTES_EN } from "../data/notes.js";

// buffer: Float32Array（-1..1）, sampleRate: Hz。基本周波数(Hz)を返す。無音/不明瞭なら -1。
export function autoCorrelate(buffer, sampleRate) {
  const size = buffer.length;

  // RMS（音量）が小さすぎるものは無視
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return -1;

  // 端の無音を除去（相関計算の対象範囲を絞る）
  const thres = 0.2;
  let start = 0;
  let end = size - 1;
  while (start < size / 2 && Math.abs(buffer[start]) < thres) start++;
  while (end > size / 2 && Math.abs(buffer[end]) < thres) end--;
  const trimmed = buffer.slice(start, end);
  const n = trimmed.length;
  if (n < 8) return -1;

  // 自己相関
  const c = new Array(n).fill(0);
  for (let lag = 0; lag < n; lag++) {
    for (let i = 0; i < n - lag; i++) c[lag] += trimmed[i] * trimmed[i + lag];
  }

  // 最初の谷を越えてから最大のピークを探す
  let d = 0;
  while (d < n - 1 && c[d] > c[d + 1]) d++;
  let maxVal = -1;
  let maxLag = -1;
  for (let lag = d; lag < n; lag++) {
    if (c[lag] > maxVal) { maxVal = c[lag]; maxLag = lag; }
  }
  if (maxLag <= 0) return -1;

  // 放物線補間でピーク位置を精密化
  const x0 = c[maxLag - 1] ?? c[maxLag];
  const x1 = c[maxLag];
  const x2 = c[maxLag + 1] ?? c[maxLag];
  const a = (x0 + x2 - 2 * x1) / 2;
  const b = (x2 - x0) / 2;
  const shift = a ? -b / (2 * a) : 0;

  return sampleRate / (maxLag + shift);
}

// 周波数 → { midi, note, octave, cents }（cents は最寄り音からのずれ、±50）
export function freqToNote(freq) {
  const midiFloat = 69 + 12 * Math.log2(freq / 440);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  return {
    midi,
    note: NOTES_EN[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
    cents,
  };
}
