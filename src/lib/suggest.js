// 進行→スケール提案（F22）。純粋関数。
// 進行（またはコード）の構成音をすべて含む/最もよくカバーするスケールを提案する。
import { SCALES } from "../data/scales.js";
import { pcSet } from "./theory.js";

// よく使われるスケールを優先するための順位（小さいほど優先）
const COMMON_RANK = {
  major: 0, minor: 1, majPenta: 2, minPenta: 3, blues: 4,
  mixolydian: 5, dorian: 6, lydian: 7, phrygian: 8,
  harmMinor: 9, melMinor: 10, locrian: 11,
};

// steps: [{ root, iv, bass }]。使われるピッチクラスの集合を返す
export function progressionPitchClasses(steps) {
  const pcs = new Set();
  for (const s of steps) {
    for (const i of s.iv) pcs.add((s.root + i) % 12);
    if (s.bass != null) pcs.add(((s.bass % 12) + 12) % 12);
  }
  return pcs;
}

// 提案を返す。[{ root, scaleType, covered, total, full }]（full=全構成音を含む）
export function suggestScales(steps, limit = 6) {
  const pcs = progressionPitchClasses(steps);
  const total = pcs.size;
  if (total === 0) return [];

  const firstRoot = steps[0]?.root ?? 0;
  const rootSet = new Set(steps.map(s => s.root));
  const candidates = [];

  for (const [scaleType, def] of Object.entries(SCALES)) {
    for (let root = 0; root < 12; root++) {
      const set = pcSet(root, def.iv);
      let covered = 0;
      for (const pc of pcs) if (set.has(pc)) covered += 1;
      candidates.push({
        root,
        scaleType,
        covered,
        total,
        full: covered === total,
        size: def.iv.length,
        rootIsFirst: root === firstRoot,
        rootIsChord: rootSet.has(root),
        common: COMMON_RANK[scaleType] ?? 99,
      });
    }
  }

  candidates.sort((a, b) => {
    if (b.covered !== a.covered) return b.covered - a.covered;      // カバー数が多い順
    if (a.rootIsFirst !== b.rootIsFirst) return a.rootIsFirst ? -1 : 1; // 最初のコードのルート優先
    if (a.rootIsChord !== b.rootIsChord) return a.rootIsChord ? -1 : 1; // コードのルート優先
    if (a.size !== b.size) return a.size - b.size;                  // 音数が少ない＝より特定的
    if (a.common !== b.common) return a.common - b.common;          // 一般的なスケール優先
    return a.root - b.root;
  });

  return candidates.slice(0, limit).map(({ root, scaleType, covered, total, full }) => ({
    root, scaleType, covered, total, full,
  }));
}
