// コード進行のテキストをパースする（例: "C G Am F" / "Dm7 G7 Cmaj7" / "C/E"）。
// 純粋関数。戻り値の各要素は { root, chordType, bass }（bass は null か pc）。

const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

// サフィックス（大文字小文字は保持したまま照合）→ CHORDS のキー
const SUFFIX_ALIASES = {
  "": "M", "maj": "M", "major": "M", "M": "M",
  "m": "m", "min": "m", "-": "m",
  "7": "7", "dom7": "7",
  "maj7": "M7", "M7": "M7", "Ma7": "M7",
  "m7": "m7", "min7": "m7", "-7": "m7",
  "m7b5": "m7b5", "m7-5": "m7b5", "halfdim": "m7b5", "ø": "m7b5",
  "dim": "dim", "o": "dim",
  "dim7": "dim7", "o7": "dim7",
  "aug": "aug", "+": "aug", "+5": "aug",
  "sus4": "sus4", "sus": "sus4",
  "sus2": "sus2",
  "7sus4": "7sus4", "7sus": "7sus4",
  "add9": "add9",
  "6": "6",
  "m6": "m6", "min6": "m6",
  "69": "69", "6/9": "69",
  "mM7": "mM7", "mmaj7": "mM7", "minmaj7": "mM7", "mMaj7": "mM7",
  "9": "9",
  "M9": "M9", "maj9": "M9",
  "m9": "m9", "min9": "m9",
  "11": "11", "m11": "m11",
  "13": "13", "m13": "m13",
  "7b9": "7b9", "7#9": "7#9",
};

// 音名文字列（"C", "F#", "Bb", "E♭"）→ ピッチクラス。無効なら null
function noteToPc(str) {
  const m = /^([A-Ga-g])([#♯b♭]?)$/.exec(str);
  if (!m) return null;
  let pc = NOTE_PC[m[1].toLowerCase()];
  if (m[2] === "#" || m[2] === "♯") pc += 1;
  if (m[2] === "b" || m[2] === "♭") pc -= 1;
  return ((pc % 12) + 12) % 12;
}

// 単一トークンを { root, chordType, bass } にパース。失敗時は null
export function parseChordToken(token) {
  const t = token.trim();
  if (!t) return null;

  // 分数コード: 末尾の "/NOTE"（NOTE が音名のときのみベース扱い。"6/9" は除外）
  let bass = null;
  let body = t;
  const slash = /^(.*)\/([A-Ga-g][#♯b♭]?)$/.exec(t);
  if (slash) {
    const b = noteToPc(slash[2]);
    if (b != null) {
      bass = b;
      body = slash[1];
    }
  }

  // ルート音名（先頭）
  const rootMatch = /^([A-Ga-g][#♯b♭]?)(.*)$/.exec(body);
  if (!rootMatch) return null;
  const root = noteToPc(rootMatch[1]);
  if (root == null) return null;

  // サフィックス → コード種類（未知なら null で失敗扱い）
  const suffix = rootMatch[2].trim();
  const chordType = SUFFIX_ALIASES[suffix];
  if (chordType == null) return null;

  return { root, chordType, bass };
}

// 進行テキスト全体をパース。区切りは空白・カンマ・縦棒（小節線）。
// { steps, unknown }（unknown = 解釈できなかったトークンの配列）を返す。
export function parseProgression(text) {
  const tokens = text.split(/[\s,|]+/).map(s => s.trim()).filter(Boolean);
  const steps = [];
  const unknown = [];
  for (const tok of tokens) {
    const parsed = parseChordToken(tok);
    if (parsed) steps.push(parsed);
    else unknown.push(tok);
  }
  return { steps, unknown };
}
