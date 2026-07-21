// コード進行パーサー（lib/parseChord.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";

import { parseChordToken, parseProgression } from "../src/lib/parseChord.js";
import { CHORDS } from "../src/data/chords.js";

test("基本トークン: メジャー/マイナー/セブンス", () => {
  assert.deepEqual(parseChordToken("C"), { root: 0, chordType: "M", bass: null });
  assert.deepEqual(parseChordToken("Am"), { root: 9, chordType: "m", bass: null });
  assert.deepEqual(parseChordToken("G7"), { root: 7, chordType: "7", bass: null });
  assert.deepEqual(parseChordToken("Dm7"), { root: 2, chordType: "m7", bass: null });
});

test("シャープ・フラット・別名表記", () => {
  assert.deepEqual(parseChordToken("F#"), { root: 6, chordType: "M", bass: null });
  assert.deepEqual(parseChordToken("Bb"), { root: 10, chordType: "M", bass: null });
  assert.deepEqual(parseChordToken("E♭"), { root: 3, chordType: "M", bass: null });
  assert.deepEqual(parseChordToken("Cmaj7"), { root: 0, chordType: "M7", bass: null });
  assert.deepEqual(parseChordToken("Cmin7"), { root: 0, chordType: "m7", bass: null });
});

test("分数コード: 末尾の /音名 をベースに", () => {
  assert.deepEqual(parseChordToken("C/E"), { root: 0, chordType: "M", bass: 4 });
  assert.deepEqual(parseChordToken("G/B"), { root: 7, chordType: "M", bass: 11 });
  assert.deepEqual(parseChordToken("Dm7/G"), { root: 2, chordType: "m7", bass: 7 });
});

test("6/9 のスラッシュはベースではなくコード種類", () => {
  assert.deepEqual(parseChordToken("C6/9"), { root: 0, chordType: "69", bass: null });
});

test("未知のサフィックスは null", () => {
  assert.equal(parseChordToken("Cxyz"), null);
  assert.equal(parseChordToken("H"), null); // Hは音名として無効
  assert.equal(parseChordToken(""), null);
});

test("進行全体: 空白・カンマ・縦棒で区切る", () => {
  const { steps, unknown } = parseProgression("C G Am F");
  assert.equal(unknown.length, 0);
  assert.deepEqual(steps.map(s => s.root), [0, 7, 9, 5]);
  assert.deepEqual(steps.map(s => s.chordType), ["M", "M", "m", "M"]);
});

test("進行: 区切り混在と未知トークンの分離", () => {
  const { steps, unknown } = parseProgression("Dm7 | G7 | Cmaj7, ???");
  assert.deepEqual(steps.map(s => s.chordType), ["m7", "7", "M7"]);
  assert.deepEqual(unknown, ["???"]);
});

test("パース結果の chordType はすべて CHORDS に存在する", () => {
  const { steps } = parseProgression("C Am Dm G7 Cmaj7 F#m7b5 Bdim Caug Csus4 C6 Am7 Cadd9");
  for (const s of steps) {
    assert.ok(CHORDS[s.chordType], `CHORDS.${s.chordType} が未定義`);
  }
});
