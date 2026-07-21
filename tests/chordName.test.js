// コード命名エンジン（lib/chordName.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";

import { chordSymbol, analyzeChord } from "../src/lib/chordName.js";
import { CHORDS } from "../src/data/chords.js";

test("基本コード: トライアド・セブンス", () => {
  assert.equal(chordSymbol(0, [0, 4, 7]), "C");
  assert.equal(chordSymbol(0, [0, 3, 7]), "Cm");
  assert.equal(chordSymbol(0, [0, 4, 7, 10]), "C7");
  assert.equal(chordSymbol(0, [0, 4, 7, 11]), "CM7");
  assert.equal(chordSymbol(9, [0, 3, 7, 10]), "Am7");
});

test("テンションコード: 9 / 11 / 13", () => {
  assert.equal(chordSymbol(4, [0, 2, 3, 7, 10]), "Em9");
  assert.equal(chordSymbol(0, [0, 2, 4, 7, 11]), "CM9");
  assert.equal(chordSymbol(0, [0, 2, 4, 5, 7, 10]), "C11");
  assert.equal(chordSymbol(0, [0, 2, 4, 5, 7, 9, 10]), "C13");
  assert.equal(chordSymbol(0, [0, 2, 3, 5, 7, 9, 10]), "Cm13");
});

test("6th系・add系", () => {
  assert.equal(chordSymbol(0, [0, 4, 7, 9]), "C6");
  assert.equal(chordSymbol(0, [0, 2, 4, 7, 9]), "C69");
  assert.equal(chordSymbol(0, [0, 2, 4, 7]), "Cadd9");
  assert.equal(chordSymbol(0, [0, 2, 3, 7]), "Cm(add9)");
});

test("dim / aug / mM7 / sus", () => {
  assert.equal(chordSymbol(0, [0, 3, 6]), "Cdim");
  assert.equal(chordSymbol(0, [0, 3, 6, 9]), "Cdim7");
  assert.equal(chordSymbol(0, [0, 3, 6, 10]), "Cm7♭5");
  assert.equal(chordSymbol(0, [0, 4, 8]), "Caug");
  assert.equal(chordSymbol(0, [0, 3, 7, 11]), "CmM7");
  assert.equal(chordSymbol(0, [0, 5, 7]), "Csus4");
  assert.equal(chordSymbol(0, [0, 5, 7, 10]), "C7sus4");
  assert.equal(chordSymbol(0, [0, 2, 5, 7, 10]), "C9sus4");
});

test("オルタードテンション", () => {
  assert.equal(chordSymbol(7, [0, 1, 4, 7, 10]), "G7(♭9)");
  assert.equal(chordSymbol(0, [0, 3, 4, 7, 10]), "C7(#9)");
  assert.equal(chordSymbol(0, [0, 4, 6, 7, 10]), "C7(#11)");
  assert.equal(chordSymbol(0, [0, 4, 7, 8, 10]), "C7(♭13)");
});

test("パワーコード・単音・省略形", () => {
  assert.equal(chordSymbol(0, [0, 7]), "C5");
  assert.equal(chordSymbol(5, [0]), "F");
  assert.equal(chordSymbol(0, [0, 4]), "C(no5)");
});

test("分数コード: ベースと違う音がルートに選ばれる", () => {
  // E + G + C（ベースE）→ C/E
  assert.equal(chordSymbol(4, [0, 3, 8]), "C/E");
  // B + D + G（ベースB）→ G/B
  assert.equal(chordSymbol(11, [0, 3, 8]), "G/B");
  const a = analyzeChord(4, [0, 3, 8]);
  assert.equal(a.slash, true);
  assert.equal(a.chordRoot, 0); // C
  assert.equal(a.bassPc, 4);    // E
});

test("同じ構成音でも選んだルート（ベース）の解釈を優先する", () => {
  // C E G A: ベースC → C6、ベースA → Am7
  assert.equal(chordSymbol(0, [0, 4, 7, 9]), "C6");
  assert.equal(chordSymbol(9, [0, 3, 7, 10]), "Am7");
});

test("CHORDS テーブル全エントリがルート位置で解釈される（分数にならない）", () => {
  for (const [key, def] of Object.entries(CHORDS)) {
    const a = analyzeChord(0, def.iv);
    assert.equal(a.slash, false, `CHORDS.${key} が分数コード扱いになった`);
    assert.equal(a.chordRoot, 0, `CHORDS.${key} のルートがずれた`);
  }
});

test("表記モード: ドレミでもシンボルが出る", () => {
  assert.equal(chordSymbol(4, [0, 2, 3, 7, 10], "do"), "ミm9");
});
