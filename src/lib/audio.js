import * as Tone from "tone";

let synth = null;
let ready = false;

export async function ensureAudio() {
  if (ready) return;
  await Tone.start(); // 必ずユーザー操作イベント内で呼ばれること
  const reverb = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).toDestination();
  synth = new Tone.PolySynth(Tone.Synth).connect(reverb);
  synth.set({
    oscillator: { type: "triangle" },
    envelope: { attack: 0.004, decay: 0.35, sustain: 0.18, release: 0.9 },
  });
  ready = true;
}

const noteName = (midi) => Tone.Frequency(midi, "midi").toNote();

export async function playNote(midi) {
  await ensureAudio();
  synth.triggerAttackRelease(noteName(midi), "8n");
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
  synth.triggerAttackRelease(notes, "2n");
}

// スケール（1音ずつ順番に。最後にオクターブ上のルートまで）
export async function playScale(root, intervals) {
  await ensureAudio();
  const base = 48 + root;
  const seq = [...intervals, 12];
  const now = Tone.now();
  seq.forEach((i, idx) => synth.triggerAttackRelease(noteName(base + i), "8n", now + idx * 0.26));
}
