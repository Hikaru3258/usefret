import * as Tone from "tone";

let synth = null;
let guitar = null;        // Tone.Sampler（実音源）または撥弦風フォールバック
let guitarLoading = null;
let currentSound = "synth"; // "synth" | "guitar"
let reverb = null;
let ready = false;

export async function ensureAudio() {
  if (ready) return;
  await Tone.start(); // 必ずユーザー操作イベント内で呼ばれること
  reverb = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).toDestination();
  synth = new Tone.PolySynth(Tone.Synth).connect(reverb);
  synth.set({
    oscillator: { type: "triangle" },
    envelope: { attack: 0.004, decay: 0.35, sustain: 0.18, release: 0.9 },
  });
  ready = true;
}

// ---- ギター音源（F9） ----
// public/samples/guitar/ に E2.mp3 A2.mp3 D3.mp3 G3.mp3 B3.mp3 E4.mp3 を置くと
// Tone.Sampler が読み込む（DAWプラグイン等から書き出したファイルでよい）。
// 無い場合は撥弦風シンセにフォールバックする。
const SAMPLE_URLS = {
  E2: "E2.mp3", A2: "A2.mp3", D3: "D3.mp3",
  G3: "G3.mp3", B3: "B3.mp3", E4: "E4.mp3",
};

function makePluckFallback() {
  const p = new Tone.PolySynth(Tone.Synth).connect(reverb);
  p.set({
    oscillator: { type: "fmtriangle", modulationType: "sine", harmonicity: 2.5, modulationIndex: 8 },
    envelope: { attack: 0.002, decay: 0.6, sustain: 0.03, release: 0.7 },
  });
  return p;
}

async function ensureGuitar() {
  if (guitar) return;
  if (!guitarLoading) {
    guitarLoading = new Promise((resolve) => {
      const sampler = new Tone.Sampler({
        urls: SAMPLE_URLS,
        baseUrl: "/samples/guitar/",
        onload: () => resolve(sampler.connect(reverb)),
        onerror: () => resolve(null),
      });
      // 読み込みが返らないケースの保険
      setTimeout(() => resolve(null), 5000);
    }).then((loaded) => {
      guitar = loaded ?? makePluckFallback();
    });
  }
  await guitarLoading;
}

export async function setSoundType(type) {
  currentSound = type;
  if (type === "guitar") {
    await ensureAudio();
    await ensureGuitar();
  }
}

function inst() {
  return currentSound === "guitar" && guitar ? guitar : synth;
}

const noteName = (midi) => Tone.Frequency(midi, "midi").toNote();

export async function playNote(midi) {
  await ensureAudio();
  inst().triggerAttackRelease(noteName(midi), "8n");
}

// コード（同時に鳴らす）。ルートは C3(MIDI48) を基準にする。
// bassPc を指定すると、そのピッチクラスをコードの下（C2オクターブ）に重ねる（オンコード用）。
export async function playChord(root, intervals, bassPc = null) {
  await ensureAudio();
  const base = 48 + root;
  const notes = intervals.map(i => noteName(base + i));
  if (bassPc !== null && bassPc !== root) {
    notes.unshift(noteName(36 + bassPc)); // 36..47 は常にコードのルート(48+)より低い
  }
  inst().triggerAttackRelease(notes, "2n");
}

// スケール（1音ずつ順番に。最後にオクターブ上のルートまで）
export async function playScale(root, intervals) {
  await ensureAudio();
  const base = 48 + root;
  const seq = [...intervals, 12];
  const now = Tone.now();
  seq.forEach((i, idx) => inst().triggerAttackRelease(noteName(base + i), "8n", now + idx * 0.26));
}

// ---- メトロノーム（F13） ----
let metroSynth = null;
let metroLoop = null;

export async function startMetronome(bpm, beatsPerBar) {
  await ensureAudio();
  stopMetronome();
  if (!metroSynth) {
    metroSynth = new Tone.MembraneSynth({
      octaves: 2,
      pitchDecay: 0.015,
      envelope: { attack: 0.001, decay: 0.12, sustain: 0 },
      volume: -4,
    }).toDestination();
  }
  Tone.Transport.bpm.value = bpm;
  let beat = 0;
  metroLoop = new Tone.Loop((time) => {
    const accent = beat % beatsPerBar === 0;
    metroSynth.triggerAttackRelease(accent ? "C5" : "C4", "16n", time, accent ? 1 : 0.55);
    beat += 1;
  }, "4n").start(0);
  Tone.Transport.start();
}

export function stopMetronome() {
  if (metroLoop) {
    metroLoop.dispose();
    metroLoop = null;
  }
  Tone.Transport.stop();
  Tone.Transport.cancel();
}

export function setMetronomeBpm(bpm) {
  Tone.Transport.bpm.value = bpm;
}

export function isMetronomeRunning() {
  return metroLoop !== null;
}
