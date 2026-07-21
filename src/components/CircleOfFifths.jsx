import { useApp } from "../state/AppContext.jsx";
import { NOTES_EN, NOTES_DO } from "../data/notes.js";

// 五度圏（F12）。外周＝メジャーキー、内周＝平行短調。
// タップでルートを変更（内周はマイナーのコード/スケールも選ぶ）。
const FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]; // C G D A E B F# C# G# D# A# F

const SIZE = 300;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R_OUTER = 118;
const R_INNER = 74;

function polar(radius, indexOf12) {
  const angle = (indexOf12 / 12) * Math.PI * 2 - Math.PI / 2; // 12時方向がC
  return { x: CX + radius * Math.cos(angle), y: CY + radius * Math.sin(angle) };
}

export default function CircleOfFifths() {
  const { root, mode, notation, update } = useApp();
  const names = notation === "do" ? NOTES_DO : NOTES_EN;

  const selectMajor = (pc) => {
    update({
      root: pc,
      ...(mode === "chord" ? { chordType: "M" } : {}),
      ...(mode === "scale" ? { scaleType: "major" } : {}),
    });
  };

  const selectMinor = (pc) => {
    update({
      root: pc,
      ...(mode === "chord" ? { chordType: "m" } : {}),
      ...(mode === "scale" ? { scaleType: "minor" } : {}),
    });
  };

  return (
    <section className="panel tool-panel" aria-label="五度圏">
      <div className="tool-head">
        <h3 className="tool-title">五度圏</h3>
        <span className="tool-note">外: メジャー / 内: 平行短調</span>
      </div>
      <svg
        className="cof-svg"
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label="五度圏"
      >
        <circle cx={CX} cy={CY} r={R_OUTER + 22} fill="none" stroke="var(--line)" strokeWidth="1" />
        <circle cx={CX} cy={CY} r={(R_OUTER + R_INNER) / 2 + 1} fill="none" stroke="var(--line)" strokeWidth="1" opacity="0.6" />
        {FIFTHS.map((pc, i) => {
          const minorPc = (pc + 9) % 12;
          const po = polar(R_OUTER, i);
          const pi = polar(R_INNER, i);
          const majorActive = root === pc;
          const minorActive = root === minorPc;
          return (
            <g key={pc}>
              <g
                className={`cof-node${majorActive ? " is-active" : ""}`}
                role="button"
                aria-label={`${NOTES_EN[pc]} メジャーキーを選択`}
                onClick={() => selectMajor(pc)}
              >
                <circle cx={po.x} cy={po.y} r="19" />
                <text x={po.x} y={po.y + 4.5} textAnchor="middle">{names[pc]}</text>
              </g>
              <g
                className={`cof-node cof-minor${minorActive ? " is-active" : ""}`}
                role="button"
                aria-label={`${NOTES_EN[minorPc]} マイナーを選択`}
                onClick={() => selectMinor(minorPc)}
              >
                <circle cx={pi.x} cy={pi.y} r="14" />
                <text x={pi.x} y={pi.y + 3.8} textAnchor="middle">{names[minorPc]}m</text>
              </g>
            </g>
          );
        })}
      </svg>
    </section>
  );
}
