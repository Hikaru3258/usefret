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
