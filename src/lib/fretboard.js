// 表示するフレット数（0=開放弦を含む）。デフォルト22、最大24まで。
export const DEFAULT_FRETS = 22;

// 指定した弦・フレットの音のMIDIノート番号
export function midiAt(openMidiOfString, fret) {
  return openMidiOfString + fret;
}

// MIDI → ピッチクラス(0..11)
export function pitchClass(midi) {
  return ((midi % 12) + 12) % 12;
}

// tuning 状態（TUNINGSのキー or 各弦MIDI配列）→ 開放弦MIDI配列
import { TUNINGS } from "../data/tunings.js";
export function resolveOpenMidis(tuning) {
  return Array.isArray(tuning) ? tuning : TUNINGS[tuning].open;
}

// MIDI → 表示名（例: 64 → "E4"）。オクターブは国際式（C4=60）
const PC_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
export function midiName(midi) {
  return PC_NAMES[pitchClass(midi)] + (Math.floor(midi / 12) - 1);
}
