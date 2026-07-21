import { NOTES_EN, NOTES_DO } from "../data/notes.js";

// ルールベースのコード命名エンジン。
// ルートからのインターバル集合（0..11、0=ルート）を、コード名の規則
// 「3度 → 5度 → 7度 → テンション（9/11/13）→ オルタード → 省略」で解釈する。
// さらに構成音それぞれをルート候補として試し、最も単純な解釈を選ぶ。
// 選ばれたルートが最初に選んだ音（ベース）と違う場合は分数コード（C/E など）になる。

// スコア = 名前の複雑さ。小さいほど「自然な」コード名。
const SCORE = {
  SINGLE: 5,
  POWER: 1,
  EXT: { 7: 0.1, 9: 0.2, 11: 0.45, 13: 0.6 },
  SIXTH: 0.15,
  SIX_NINE: 0.1,
  SUS2: 0.4,
  AUG: 0.2,
  ADD9: 0.3,
  ADD11: 0.5,
  ALT: 1,          // ♭9 / #9 / #11 / ♭13
  FLAT5_ALT: 0.6,  // dim系以外の♭5
  SHARP5_WITH7: 0.8,
  SHARP5_ODD: 1.5, // マイナー/susに#5（分数コード解釈を優先させる）
  NO_THIRD: 1,
  NO_FIFTH: 0.3,
  SLASH: 1.2,      // 分数コードのペナルティ
};

// 単一ルート解釈での命名。{ suffix, score, single? } を返す。
export function nameIntervals(intervals) {
  const S = new Set(intervals);
  S.add(0);
  const n = S.size;
  const has = (x) => S.has(x);

  if (n === 1) return { suffix: "", score: SCORE.SINGLE, single: true };
  if (n === 2 && has(7)) return { suffix: "5", score: SCORE.POWER };

  const used = new Set([0]);
  let score = 0;

  // 3度
  let third = null; // "M" | "m" | null
  if (has(4)) { third = "M"; used.add(4); }
  else if (has(3)) { third = "m"; used.add(3); }

  // 7度
  let seventh = null; // "M7" | "b7" | "bb7" | null
  if (has(11)) { seventh = "M7"; used.add(11); }
  else if (has(10)) { seventh = "b7"; used.add(10); }

  // 5度（完全5度がなければ 6=♭5 / 8=#5 と解釈）
  let fifth = null; // "P5" | "b5" | "#5" | null
  if (has(7)) { fifth = "P5"; used.add(7); }
  else if (has(6)) { fifth = "b5"; used.add(6); }
  else if (has(8)) { fifth = "#5"; used.add(8); }

  // ディミニッシュセブンス（減三和音 + 減7度 = 9半音）
  if (third === "m" && fifth === "b5" && !seventh && has(9)) {
    seventh = "bb7"; used.add(9);
  }

  // sus（3度がないとき。4度→sus4 優先、次に2度→sus2）
  let sus = null;
  if (!third) {
    if (has(5)) { sus = "sus4"; used.add(5); }
    else if (has(2)) { sus = "sus2"; used.add(2); score += SCORE.SUS2; }
  }

  // テンションの階段（7度があるとき、2→9 / 5→11 / 9→13 と数字が伸びる）
  let ext = null;
  if (seventh === "M7" || seventh === "b7") {
    let e = 7;
    if (has(2) && !used.has(2)) { e = 9; used.add(2); }
    if (has(5) && !used.has(5)) { e = 11; used.add(5); }
    if (has(9) && !used.has(9)) { e = 13; used.add(9); }
    ext = e;
    score += SCORE.EXT[e];
  }

  // 6thコード（7度がないときの長6度）と 69
  let sixth = false;
  let sixNine = false;
  if (!seventh && has(9) && !used.has(9)) {
    sixth = true; used.add(9); score += SCORE.SIXTH;
    if (has(2) && !used.has(2)) { sixNine = true; used.add(2); score += SCORE.SIX_NINE; }
  }

  // add9 / add11（7度がないときの残り）
  const adds = [];
  if (!seventh) {
    if (has(2) && !used.has(2)) { adds.push("9"); used.add(2); score += SCORE.ADD9; }
    if (has(5) && !used.has(5)) { adds.push("11"); used.add(5); score += SCORE.ADD11; }
  }

  // オルタードテンション（残った音）と変化5度
  // dim系（dim / dim7 / m7♭5）は♭5を名前自体が含むが、mM7(♭5)などは含まないため区別する
  const alts = [];
  const isDimFamily = third === "m" && fifth === "b5" && seventh !== "M7";
  if (fifth === "b5" && !isDimFamily) { alts.push("♭5"); score += SCORE.FLAT5_ALT; }
  if (fifth === "#5") {
    const isAug = third === "M" && !seventh && !sixth && adds.length === 0;
    if (isAug) {
      score += SCORE.AUG;
    } else if (third === "M" && seventh) {
      alts.push("#5"); score += SCORE.SHARP5_WITH7;
    } else {
      alts.push("#5"); score += SCORE.SHARP5_ODD;
    }
  }
  if (has(1)) { alts.push("♭9"); used.add(1); score += SCORE.ALT; }
  if (has(3) && !used.has(3)) { alts.push("#9"); used.add(3); score += SCORE.ALT; }
  if (has(6) && !used.has(6)) { alts.push("#11"); used.add(6); score += SCORE.ALT; }
  if (has(8) && !used.has(8)) { alts.push("♭13"); used.add(8); score += SCORE.ALT; }

  // 省略
  const noThird = !third && !sus;
  if (noThird) score += SCORE.NO_THIRD;
  if (!fifth) score += SCORE.NO_FIFTH;

  // ---- 名前の組み立て ----
  let core;
  if (seventh === "bb7") {
    core = "dim7";
  } else if (isDimFamily && seventh === "b7") {
    core = ext === 7 ? "m7♭5" : `m${ext}♭5`;
  } else if (isDimFamily && !seventh) {
    core = "dim";
  } else if (third === "M" && fifth === "#5" && !seventh && !sixth && adds.length === 0) {
    core = "aug";
  } else {
    core = third === "m" ? "m" : "";
    if (seventh === "M7") core += `M${ext === 7 ? 7 : ext}`;
    else if (seventh === "b7") core += String(ext);
    else if (sixth) core += sixNine ? "69" : "6";
  }
  if (sus) core += sus;
  for (const a of adds) {
    core += core === "" ? `add${a}` : `(add${a})`;
  }
  if (alts.length) core += `(${alts.join(",")})`;
  if (noThird) core += "(no3)";
  if (!fifth && n <= 3) core += "(no5)";

  return { suffix: core, score };
}

// ベース（最初に選んだ音）を固定し、構成音すべてをルート候補として最良の解釈を選ぶ。
// 戻り値: { chordRoot, bassPc, suffix, slash, score, single? }
export function analyzeChord(bassPc, intervals) {
  const pcs = [...new Set(intervals.map(i => (bassPc + i) % 12))];
  // ベース自身を先頭に：同スコアならベースをルートとする解釈が勝つ
  const candidates = [bassPc, ...pcs.filter(pc => pc !== bassPc)];

  let best = null;
  for (const c of candidates) {
    const rel = [...new Set(pcs.map(p => (p - c + 12) % 12))].sort((a, b) => a - b);
    const named = nameIntervals(rel);
    const slash = c !== bassPc;
    const score = named.score + (slash ? SCORE.SLASH : 0);
    if (!best || score < best.score) {
      best = { chordRoot: c, bassPc, suffix: named.suffix, slash, score, single: named.single };
    }
  }
  return best;
}

// 解析結果 → 表示用シンボル（例: "CM7", "Em9", "C/E", "G7(♭9)"）
export function formatChordSymbol(analysis, notation = "en") {
  const names = notation === "do" ? NOTES_DO : NOTES_EN;
  const rootName = names[analysis.chordRoot];
  const bass = analysis.slash ? `/${names[analysis.bassPc]}` : "";
  return rootName + analysis.suffix + bass;
}

// ワンストップ版：ベース＋インターバル → シンボル文字列
export function chordSymbol(bassPc, intervals, notation = "en") {
  return formatChordSymbol(analyzeChord(bassPc, intervals), notation);
}
