// Phase 2 ロジック（チューニング解決・ダイアトニック）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";

import { resolveOpenMidis, midiName, pitchClass } from "../src/lib/fretboard.js";
import { NOTES_EN } from "../src/data/notes.js";
import { CHORDS } from "../src/data/chords.js";
import { diatonicChords, romanForChord } from "../src/lib/diatonic.js";

test("resolveOpenMidis: キーはテーブル参照、配列はそのまま返す", () => {
  assert.deepEqual(resolveOpenMidis("standard"), [64, 59, 55, 50, 45, 40]);
  assert.deepEqual(resolveOpenMidis("dropD"), [64, 59, 55, 50, 45, 38]);
  const custom = [63, 58, 54, 49, 44, 39];
  assert.equal(resolveOpenMidis(custom), custom);
});

test("チューニング切替で開放弦のピッチクラスが正しく変わる", () => {
  // 半音下げ: E♭ B♭ G♭(F#) D♭(C#) A♭(G#) E♭(D#)
  const names = resolveOpenMidis("halfDown").map(m => NOTES_EN[pitchClass(m)]);
  assert.deepEqual(names, ["D#", "A#", "F#", "C#", "G#", "D#"]);
  // DADGAD: 上から D A G D A D
  const dadgad = resolveOpenMidis("dadgad").map(m => NOTES_EN[pitchClass(m)]);
  assert.deepEqual(dadgad, ["D", "A", "G", "D", "A", "D"]);
});

test("midiName: 64=E4, 40=E2, 48=C3", () => {
  assert.equal(midiName(64), "E4");
  assert.equal(midiName(40), "E2");
  assert.equal(midiName(48), "C3");
});

test("ダイアトニック（Cメジャー・三和音）: C Dm Em F G Am Bdim", () => {
  const chords = diatonicChords(0, false);
  const names = chords.map(c => `${NOTES_EN[c.pc]}${c.chordKey === "M" ? "" : c.chordKey}`);
  assert.deepEqual(names, ["C", "Dm", "Em", "F", "G", "Am", "Bdim"]);
  assert.deepEqual(chords.map(c => c.roman), ["I", "ii", "iii", "IV", "V", "vi", "vii°"]);
});

test("ダイアトニック（Gメジャー・セブンス）: GM7 Am7 Bm7 CM7 D7 Em7 F#m7b5", () => {
  const chords = diatonicChords(7, true);
  const names = chords.map(c => `${NOTES_EN[c.pc]}${c.chordKey}`);
  assert.deepEqual(names, ["GM7", "Am7", "Bm7", "CM7", "D7", "Em7", "F#m7b5"]);
});

test("ダイアトニックのコード種類はすべて CHORDS に存在する", () => {
  for (const seventh of [false, true]) {
    for (const c of diatonicChords(0, seventh)) {
      assert.ok(CHORDS[c.chordKey], `CHORDS.${c.chordKey} が未定義`);
    }
  }
});

test("romanForChord: キーCでの度数表記", () => {
  // C → I, Dm → ii, G7 → V7, FM7 → IVM7, Bdim → vii°
  assert.equal(romanForChord(0, 0, [0, 4, 7], ""), "I");
  assert.equal(romanForChord(0, 2, [0, 3, 7], "m"), "ii");
  assert.equal(romanForChord(0, 7, [0, 4, 7, 10], "7"), "V7");
  assert.equal(romanForChord(0, 5, [0, 4, 7, 11], "M7"), "IVM7");
  assert.equal(romanForChord(0, 11, [0, 3, 6], "dim"), "vii°");
  assert.equal(romanForChord(0, 11, [0, 3, 6, 10], "m7♭5"), "vii7♭5");
});

test("romanForChord: 非ダイアトニックは変化記号付き（キーCの E♭ → ♭III、A♭ → ♭VI）", () => {
  assert.equal(romanForChord(0, 3, [0, 4, 7], ""), "♭III");
  assert.equal(romanForChord(0, 8, [0, 4, 7], ""), "♭VI");
  assert.equal(romanForChord(0, 3, [0, 3, 7], "m"), "♭iii");
});

test("romanForChord: キーが変われば度数も変わる（Dm は キーC で ii、キーF で vi）", () => {
  assert.equal(romanForChord(0, 2, [0, 3, 7], "m"), "ii");
  assert.equal(romanForChord(5, 2, [0, 3, 7], "m"), "vi");
});
