// Phase 4 ロジック（共有シリアライズ・スケール提案）のテスト
import { test } from "node:test";
import assert from "node:assert/strict";

import { serializeState, deserializeState } from "../src/lib/share.js";
import { suggestScales, progressionPitchClasses } from "../src/lib/suggest.js";
import { autoCorrelate, freqToNote } from "../src/lib/pitch.js";
import { CHORDS } from "../src/data/chords.js";

function sine(freq, sr = 44100, n = 2048) {
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = Math.sin((2 * Math.PI * freq * i) / sr);
  return buf;
}

const chordStep = (root, chordType, bass = null) => ({
  root, chordType, bass, iv: CHORDS[chordType].iv,
});

test("share: コード選択のラウンドトリップ", () => {
  const state = {
    root: 7, mode: "chord", chordType: "m7", scaleType: "major",
    customIv: [0, 4, 7], bass: 2, keyRoot: 0, notation: "deg",
    tuning: "dropD", handed: "left", progression: [],
  };
  const back = deserializeState(serializeState(state));
  assert.equal(back.root, 7);
  assert.equal(back.mode, "chord");
  assert.equal(back.chordType, "m7");
  assert.equal(back.bass, 2);
  assert.equal(back.keyRoot, 0);
  assert.equal(back.notation, "deg");
  assert.equal(back.tuning, "dropD");
  assert.equal(back.handed, "left");
});

test("share: カスタムチューニング（配列）と進行のラウンドトリップ", () => {
  const state = {
    root: 0, mode: "custom", customIv: [0, 3, 7, 10], bass: null,
    notation: "en", tuning: [63, 58, 54, 49, 44, 39], keyRoot: null,
    handed: "right",
    progression: [chordStep(0, "M"), chordStep(9, "m7"), chordStep(2, "m7", 7)],
  };
  const back = deserializeState(serializeState(state));
  assert.deepEqual(back.tuning, [63, 58, 54, 49, 44, 39]);
  assert.deepEqual(back.customIv, [0, 3, 7, 10]);
  assert.equal(back.progression.length, 3);
  assert.deepEqual(back.progression[0], { root: 0, chordType: "M", bass: null, iv: CHORDS.M.iv });
  assert.equal(back.progression[2].bass, 7);
});

test("share: bass 未設定は null に戻る", () => {
  const state = { root: 0, mode: "chord", chordType: "M", notation: "en", tuning: "standard" };
  const back = deserializeState(serializeState(state));
  assert.equal(back.bass, null);
});

test("suggest: I-IV-V (C F G) は Cメジャーが全カバー候補に入る", () => {
  const steps = [chordStep(0, "M"), chordStep(5, "M"), chordStep(7, "M")];
  const res = suggestScales(steps);
  const cmajor = res.find(r => r.root === 0 && r.scaleType === "major");
  assert.ok(cmajor, "Cメジャーが提案に含まれる");
  assert.equal(cmajor.full, true);
});

test("suggest: 使用ピッチクラスの集計", () => {
  const steps = [chordStep(0, "M")]; // C E G
  const pcs = progressionPitchClasses(steps);
  assert.deepEqual([...pcs].sort((a, b) => a - b), [0, 4, 7]);
});

test("suggest: 全候補が full カバーを優先し、covered 降順で並ぶ", () => {
  const steps = [chordStep(9, "m"), chordStep(2, "m"), chordStep(4, "m")]; // Am Dm Em
  const res = suggestScales(steps, 6);
  // 先頭は covered 最大
  for (let i = 1; i < res.length; i++) {
    assert.ok(res[i - 1].covered >= res[i].covered);
  }
  assert.ok(res[0].full, "先頭は全構成音をカバー");
});

test("pitch: 合成正弦波から正しい音名を検出（A4/E2/A2）", () => {
  const a4 = freqToNote(autoCorrelate(sine(440), 44100));
  assert.equal(a4.note, "A");
  assert.equal(a4.octave, 4);
  assert.ok(Math.abs(a4.cents) <= 5);

  const e2 = freqToNote(autoCorrelate(sine(82.41), 44100));
  assert.equal(e2.note, "E");
  assert.equal(e2.octave, 2);

  const a2 = freqToNote(autoCorrelate(sine(110), 44100));
  assert.equal(a2.note, "A");
  assert.equal(a2.octave, 2);
});

test("pitch: 無音（RMS小）は -1", () => {
  const silence = new Float32Array(2048);
  assert.equal(autoCorrelate(silence, 44100), -1);
});

test("pitch: freqToNote の cents は最寄り音からのずれ", () => {
  const flat = freqToNote(440 * Math.pow(2, -20 / 1200)); // 20セント低いA
  assert.equal(flat.note, "A");
  assert.ok(flat.cents < 0 && flat.cents > -30);
});
