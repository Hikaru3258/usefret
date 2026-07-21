// 付録A-8「検証済みの期待値」の回帰テスト（node --test で実行）
import { test } from "node:test";
import assert from "node:assert/strict";

import { NOTES_EN } from "../src/data/notes.js";
import { CHORDS } from "../src/data/chords.js";
import { SCALES } from "../src/data/scales.js";
import { TUNINGS } from "../src/data/tunings.js";
import { midiAt, pitchClass } from "../src/lib/fretboard.js";
import { pcSet, labelFor, chordToneLabels } from "../src/lib/theory.js";

test("開放弦のピッチクラス（標準チューニング）: E B G D A E", () => {
  // Arrange
  const open = TUNINGS.standard.open;

  // Act
  const names = open.map(m => NOTES_EN[pitchClass(m)]);

  // Assert
  assert.deepEqual(names, ["E", "B", "G", "D", "A", "E"]);
});

test("Cメジャー[0,4,7]の構成音は C, E, G", () => {
  const tones = pcSet(0, CHORDS.M.iv);
  const names = [...tones].sort((a, b) => a - b).map(pc => NOTES_EN[pc]);
  assert.deepEqual(names, ["C", "E", "G"]);
});

test("6弦（低E, open=40）上のCメジャー位置は 0,3,8,12 フレット（12F以下）", () => {
  const tones = pcSet(0, CHORDS.M.iv);
  const open = TUNINGS.standard.open[5]; // 6弦
  assert.equal(open, 40);

  const hits = [];
  for (let f = 0; f <= 12; f++) {
    if (tones.has(pitchClass(midiAt(open, f)))) hits.push(f);
  }
  assert.deepEqual(hits, [0, 3, 8, 12]);
});

test("クリック音のMIDI: 5弦3フレット=48(C3) / 1弦0フレット=64(E4)", () => {
  const open = TUNINGS.standard.open;
  assert.equal(midiAt(open[4], 3), 48); // 5弦3フレット
  assert.equal(midiAt(open[0], 0), 64); // 1弦0フレット
});

test("Gメジャースケールの構成音と度数: G(1) A(2) B(3) C(4) D(5) E(6) F#(7)", () => {
  const root = 7; // G
  const iv = SCALES.major.iv;

  const noteNames = chordToneLabels(root, iv, "en");
  assert.deepEqual(noteNames, ["G", "A", "B", "C", "D", "E", "F#"]);

  const degrees = iv.map(i => labelFor((root + i) % 12, root, "deg"));
  assert.deepEqual(degrees, ["1", "2", "3", "4", "5", "6", "7"]);
});

test("度数ラベルはルートに連動する（例: root=A のとき C は ♭3）", () => {
  assert.equal(labelFor(0, 9, "deg"), "♭3"); // C from A
  assert.equal(labelFor(9, 9, "deg"), "1");  // ルートは常に 1
});

test("ドレミ表記: C→ド, G→ソ", () => {
  assert.equal(labelFor(0, 0, "do"), "ド");
  assert.equal(labelFor(7, 0, "do"), "ソ");
});
