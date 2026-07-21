// ダイアトニックコードの導出（メジャーキー）。純粋関数。
// degrees: メジャースケール上の各度の（ルートからの半音数・コード種類・ローマ数字）

const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const TRIAD_KEYS   = ["M", "m", "m", "M", "M", "m", "dim"];
const SEVENTH_KEYS = ["M7", "m7", "m7", "M7", "7", "m7", "m7b5"];
const ROMANS       = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
const ROMANS_7TH   = ["IM7", "iim7", "iiim7", "IVM7", "V7", "vim7", "viim7♭5"];

// keyRoot(0..11) のメジャーキーのダイアトニックコード7つを返す。
// useSeventh=true なら四和音（セブンス）で返す。
export function diatonicChords(keyRoot, useSeventh = false) {
  return MAJOR_STEPS.map((step, i) => ({
    pc: (keyRoot + step) % 12,
    chordKey: useSeventh ? SEVENTH_KEYS[i] : TRIAD_KEYS[i],
    roman: useSeventh ? ROMANS_7TH[i] : ROMANS[i],
    degree: i + 1,
  }));
}
