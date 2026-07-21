// カスタムコード（lib/selection.js）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";

import { activeIntervals, matchChordKey } from "../src/lib/selection.js";
import { CHORDS } from "../src/data/chords.js";

test("activeIntervals: chordモードはコード定義、scaleモードはスケール定義を返す", () => {
  assert.deepEqual(
    activeIntervals({ mode: "chord", chordType: "m7", scaleType: "major", customIv: [0] }),
    [0, 3, 7, 10]
  );
  assert.deepEqual(
    activeIntervals({ mode: "scale", chordType: "M", scaleType: "minPenta", customIv: [0] }),
    [0, 3, 5, 7, 10]
  );
});

test("activeIntervals: customモードは customIv をそのまま返す", () => {
  const customIv = [0, 4, 7, 11];
  assert.deepEqual(
    activeIntervals({ mode: "custom", chordType: "M", scaleType: "major", customIv }),
    customIv
  );
});

test("matchChordKey: 既知のコードと一致すればキーを返す", () => {
  assert.equal(matchChordKey([0, 4, 7]), "M");
  assert.equal(matchChordKey([0, 3, 7, 10]), "m7");
  assert.equal(matchChordKey([0, 2, 4, 7, 10]), "9");
});

test("matchChordKey: 並び順に依存しない", () => {
  assert.equal(matchChordKey([7, 0, 4]), "M");
});

test("matchChordKey: 一致しなければ null", () => {
  assert.equal(matchChordKey([0, 1, 2]), null);
  assert.equal(matchChordKey([0]), null);
});

test("matchChordKey: 全コード定義が自分自身に一致する（自己整合性）", () => {
  for (const [key, def] of Object.entries(CHORDS)) {
    assert.equal(matchChordKey(def.iv), key, `CHORDS.${key}`);
  }
});
