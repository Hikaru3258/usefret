import { useMemo, useState } from "react";
import { useApp } from "../state/AppContext.jsx";
import { activeIntervals } from "../lib/selection.js";
import { resolveOpenMidis } from "../lib/fretboard.js";
import { midiAt, pitchClass } from "../lib/fretboard.js";
import { pcSet, labelFor } from "../lib/theory.js";
import { playNote } from "../lib/audio.js";

// ---- ジオメトリ定数 ----
const OPEN_X = 54;      // 開放弦サークルの中心X
const NUT_X = 84;       // ナットの位置
const BOARD_W = 1060;   // ナット〜最終フレットの幅
const STR_TOP = 44;     // 1弦（最上段）のY
const STR_GAP = 30;     // 弦の間隔
const BOARD_PAD = 16;   // 指板の上下余白
const BOARD_TOP = STR_TOP - BOARD_PAD;
const MARKER_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21];
const SVG_W = 1170;

const stringY = (i) => STR_TOP + i * STR_GAP;

// 実物に近いフレット間隔（平均律: 位置 = 1 - 2^(-n/12)）。
// 表示ウィンドウ [baseIdx..fretEnd] を指板幅に正規化した位置関数を返す。
function makePosAt(baseIdx, fretEnd) {
  const raw = n => 1 - Math.pow(2, -n / 12);
  const span = raw(fretEnd) - raw(baseIdx);
  return n => NUT_X + ((raw(n) - raw(baseIdx)) / span) * BOARD_W;
}

export default function Fretboard() {
  const app = useApp();
  const { root, mode, notation, tuning, fretStart, fretEnd, bass, handed, update } = app;
  const [pulse, setPulse] = useState(null); // { key, seq, isRoot, x, y }

  const openMidis = resolveOpenMidis(tuning);
  const numStrings = openMidis.length;
  const intervals = activeIntervals(app);
  const tones = useMemo(() => pcSet(root, intervals), [root, intervals]);
  const bassPc = mode !== "scale" && bass != null && bass !== root ? bass : null;

  // 弦数に応じた縦方向のジオメトリ
  const boardBottom = stringY(numStrings - 1) + BOARD_PAD;
  const boardMidY = (BOARD_TOP + boardBottom) / 2;
  const svgH = boardBottom + 30; // フレット番号の分の余白
  const grainLines = useMemo(
    () => [0.09, 0.21, 0.33, 0.44, 0.58, 0.69, 0.81, 0.92].map((t, i) => ({
      y: BOARD_TOP + t * (boardBottom - BOARD_TOP),
      bow: (i % 2 === 0 ? 1 : -1) * (2 + (i % 3)),
      opacity: 0.05 + (i % 3) * 0.02,
    })),
    [boardBottom]
  );

  // 左利き反転：X座標を水平ミラーする（テキストは反転せず位置だけ移す）
  const isLeft = handed === "left";
  const mx = (x) => (isLeft ? SVG_W - x : x);
  const rectX = (x, w) => (isLeft ? SVG_W - x - w : x);

  // 表示ウィンドウ。fretStart>0 のときは開放弦ゾーンとナットを隠し、手前のフレットを左端に置く
  const baseIdx = fretStart === 0 ? 0 : fretStart - 1;
  const posAt = useMemo(() => makePosAt(baseIdx, fretEnd), [baseIdx, fretEnd]);
  const fretList = useMemo(
    () => Array.from({ length: fretEnd - baseIdx }, (_, i) => baseIdx + 1 + i),
    [baseIdx, fretEnd]
  );

  const noteX = (fret) => (fret === 0 ? OPEN_X : (posAt(fret - 1) + posAt(fret)) / 2);

  const firePulse = (stringIdx, fret, isRoot) => {
    setPulse(prev => ({
      key: `${stringIdx}-${fret}`,
      seq: (prev?.seq ?? 0) + 1,
      isRoot,
      x: noteX(fret),
      y: stringY(stringIdx),
    }));
  };

  const handleTap = (stringIdx, fret, midi, isRoot) => {
    playNote(midi);
    firePulse(stringIdx, fret, isRoot);
  };

  // 指板タップで構成音を編集（コード/カスタムモード）。
  const canEdit = mode !== "scale";

  const addTone = (stringIdx, fret, midi, pc) => {
    const interval = (pc - root + 12) % 12;
    const next = [...intervals, interval].sort((a, b) => a - b);
    update({ mode: "custom", customIv: next });
    playNote(midi);
    firePulse(stringIdx, fret, false);
  };

  const removeTone = (stringIdx, fret, pc) => {
    const interval = (pc - root + 12) % 12;
    update({ mode: "custom", customIv: intervals.filter(i => i !== interval) });
    firePulse(stringIdx, fret, false);
  };

  const setRange = (patch) => update(patch);
  const startMin = 0;
  const startMax = Math.min(15, fretEnd - 5);
  const endMin = fretStart + 5;
  const endMax = 24;

  const openNameX = isLeft ? SVG_W - 16 : 16;
  const openNameAnchor = isLeft ? "end" : "start";

  return (
    <div className="panel fretboard-card">
      <div className="fret-range" role="group" aria-label="表示フレット範囲">
        <span className="control-label">表示フレット</span>
        <div className="fret-range-steppers">
          <button
            type="button" className="tuning-step" aria-label="開始フレットを下げる"
            disabled={fretStart <= startMin}
            onClick={() => setRange({ fretStart: Math.max(startMin, fretStart - 1) })}
          >−</button>
          <span className="fret-range-value">{fretStart === 0 ? "開放" : fretStart}</span>
          <button
            type="button" className="tuning-step" aria-label="開始フレットを上げる"
            disabled={fretStart >= startMax}
            onClick={() => setRange({ fretStart: Math.min(startMax, fretStart + 1) })}
          >＋</button>
          <span className="fret-range-sep">–</span>
          <button
            type="button" className="tuning-step" aria-label="終了フレットを下げる"
            disabled={fretEnd <= endMin}
            onClick={() => setRange({ fretEnd: Math.max(endMin, fretEnd - 1) })}
          >−</button>
          <span className="fret-range-value">{fretEnd}</span>
          <button
            type="button" className="tuning-step" aria-label="終了フレットを上げる"
            disabled={fretEnd >= endMax}
            onClick={() => setRange({ fretEnd: Math.min(endMax, fretEnd + 1) })}
          >＋</button>
        </div>
      </div>
      <div className="fretboard-scroll">
        <svg
          className="fretboard-svg"
          viewBox={`0 0 ${SVG_W} ${svgH}`}
          role="img"
          aria-label="ギター指板"
        >
          <defs>
            <linearGradient id="woodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--wood-hi)" />
              <stop offset="45%" stopColor="var(--wood-mid)" />
              <stop offset="100%" stopColor="var(--wood-lo)" />
            </linearGradient>
            <linearGradient id="brassGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brass-1)" />
              <stop offset="45%" stopColor="var(--brass-3)" />
              <stop offset="60%" stopColor="var(--brass-2)" />
              <stop offset="100%" stopColor="var(--brass-1)" />
            </linearGradient>
            <linearGradient id="nutGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffdf4" />
              <stop offset="50%" stopColor="var(--pearl)" />
              <stop offset="100%" stopColor="#c9bfa8" />
            </linearGradient>
            <radialGradient id="pearlGrad" cx="0.35" cy="0.3" r="0.9">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="var(--pearl)" />
              <stop offset="100%" stopColor="#b6ac95" />
            </radialGradient>
            <radialGradient id="rootGrad" cx="0.4" cy="0.35" r="0.85">
              <stop offset="0%" stopColor="#ffd28a" />
              <stop offset="55%" stopColor="var(--root)" />
              <stop offset="100%" stopColor="var(--root-deep)" />
            </radialGradient>
            <radialGradient id="toneGrad" cx="0.4" cy="0.35" r="0.85">
              <stop offset="0%" stopColor="#fff8e8" />
              <stop offset="60%" stopColor="var(--cream)" />
              <stop offset="100%" stopColor="#cbbb97" />
            </radialGradient>
            <radialGradient id="bassGrad" cx="0.4" cy="0.35" r="0.85">
              <stop offset="0%" stopColor="#4a3a24" />
              <stop offset="60%" stopColor="var(--panel-edge)" />
              <stop offset="100%" stopColor="#241b13" />
            </radialGradient>
            <filter id="rootGlow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 指板（木） */}
          <rect
            x={rectX(NUT_X, posAt(fretEnd) - NUT_X + 14)} y={BOARD_TOP}
            width={posAt(fretEnd) - NUT_X + 14} height={boardBottom - BOARD_TOP}
            rx="4" fill="url(#woodGrad)"
          />
          {grainLines.map((g, i) => (
            <path
              key={i}
              d={`M ${mx(NUT_X + 6)} ${g.y} Q ${mx(NUT_X + BOARD_W / 2)} ${g.y + g.bow} ${mx(posAt(fretEnd) + 6)} ${g.y}`}
              stroke="#1c120a" strokeWidth="1" fill="none" opacity={g.opacity}
            />
          ))}

          {/* ポジションマーク */}
          {MARKER_FRETS.filter(f => f > baseIdx && f <= fretEnd).map(f => {
            const cx = mx((posAt(f - 1) + posAt(f)) / 2);
            return f === 12 ? (
              <g key={f}>
                <circle cx={cx} cy={boardMidY - STR_GAP} r="6.5" fill="url(#pearlGrad)" opacity="0.9" />
                <circle cx={cx} cy={boardMidY + STR_GAP} r="6.5" fill="url(#pearlGrad)" opacity="0.9" />
              </g>
            ) : (
              <circle key={f} cx={cx} cy={boardMidY} r="6.5" fill="url(#pearlGrad)" opacity="0.85" />
            );
          })}

          {/* フレット（真鍮） */}
          {fretList.map(f => (
            <rect key={f} x={rectX(posAt(f) - 1.6, 3.2)} y={BOARD_TOP} width="3.2" height={boardBottom - BOARD_TOP} fill="url(#brassGrad)" rx="1.4" />
          ))}

          {/* ナット（開放弦を表示しているときだけ） */}
          {fretStart === 0 && (
            <rect x={rectX(NUT_X - 5, 9)} y={BOARD_TOP - 2} width="9" height={boardBottom - BOARD_TOP + 4} rx="3" fill="url(#nutGrad)" />
          )}

          {/* 弦（低音弦ほど太い） */}
          {openMidis.map((_, i) => (
            <line
              key={i}
              x1={mx(NUT_X - 5)} y1={stringY(i)}
              x2={mx(posAt(fretEnd) + 14)} y2={stringY(i)}
              stroke={i < 3 ? "#d9cdb4" : "#b39a6f"}
              strokeWidth={1.1 + i * 0.42}
              opacity="0.9"
            />
          ))}

          {/* フレット番号 */}
          {fretList.map(f => {
            const cx = mx((posAt(f - 1) + posAt(f)) / 2);
            const marked = MARKER_FRETS.includes(f);
            return (
              <text
                key={f} x={cx} y={boardBottom + 22}
                textAnchor="middle"
                fontFamily="var(--font-mono)" fontSize="10"
                fill={marked ? "var(--brass-2)" : "var(--text-dim)"}
              >
                {f}
              </text>
            );
          })}

          {/* 開放弦名（低音側端） */}
          {openMidis.map((m, i) => (
            <text
              key={i} x={openNameX} y={stringY(i) + 3.5}
              textAnchor={openNameAnchor}
              fontFamily="var(--font-mono)" fontSize="12"
              fill="var(--text-dim)"
            >
              {labelFor(pitchClass(m), root, notation === "deg" ? "en" : notation)}
            </text>
          ))}

          {/* タップ時のパルスリング */}
          {pulse && (
            <circle
              key={pulse.seq}
              className="pulse-ring"
              cx={mx(pulse.x)} cy={pulse.y} r="13"
              fill="none"
              stroke={pulse.isRoot ? "var(--root)" : "var(--cream)"}
              strokeWidth="2"
            />
          )}

          {/* 構成音の円 */}
          {openMidis.map((open, si) =>
            Array.from({ length: fretEnd - fretStart + 1 }, (_, k) => {
              const f = fretStart + k;
              const midi = midiAt(open, f);
              const pc = pitchClass(midi);
              const isBass = bassPc !== null && pc === bassPc;
              const isLit = tones.has(pc);
              const cx = mx(noteX(f));
              const cy = stringY(si);
              if (!isLit && !isBass) {
                // 空白ポジション：タップで構成音に追加（コード/カスタムモードのみ）
                if (!canEdit) return null;
                return (
                  <g
                    key={`${si}-${f}`}
                    className="ghost-dot"
                    onClick={() => addTone(si, f, midi, pc)}
                    role="button"
                    aria-label={`${labelFor(pc, root, notation)} を構成音に追加`}
                  >
                    <circle cx={cx} cy={cy} r="11.5" />
                    <text
                      x={cx} y={cy + 3.6}
                      textAnchor="middle"
                      fontFamily="var(--font-mono)"
                      fontSize={notation === "do" ? 9 : 10.5}
                      style={{ pointerEvents: "none", userSelect: "none" }}
                    >
                      {labelFor(pc, root, notation)}
                    </text>
                  </g>
                );
              }
              const isRoot = pc === root;
              const isRemovable = canEdit && isLit && !isRoot && !isBass;
              const onTap = isRemovable
                ? () => removeTone(si, f, pc)
                : () => handleTap(si, f, midi, isRoot);
              return (
                <g
                  key={`${si}-${f}`}
                  className="note-dot"
                  onClick={onTap}
                  role="button"
                  aria-label={
                    isRemovable
                      ? `${labelFor(pc, root, notation)} を構成音から外す`
                      : `${labelFor(pc, root, notation)}${isBass ? "（ベース音）" : ""} を再生`
                  }
                >
                  {isRoot && (
                    <circle cx={cx} cy={cy} r="12" fill="var(--root)" opacity="0.55" filter="url(#rootGlow)" />
                  )}
                  <circle
                    className="note-face"
                    cx={cx} cy={cy} r="11.5"
                    fill={isRoot ? "url(#rootGrad)" : isBass ? "url(#bassGrad)" : "url(#toneGrad)"}
                    stroke={isRoot ? "var(--root-deep)" : isBass ? "var(--brass-2)" : "#a3956f"}
                    strokeWidth={isBass ? 1.5 : 1}
                  />
                  <text
                    x={cx} y={cy + 3.6}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                    fontSize={notation === "do" ? 9 : 10.5}
                    fontWeight={isRoot ? 700 : 500}
                    fill={isBass ? "var(--brass-3)" : "#2a1c0c"}
                    style={{ pointerEvents: "none", userSelect: "none" }}
                  >
                    {labelFor(pc, root, notation)}
                  </text>
                </g>
              );
            })
          )}
        </svg>
      </div>
    </div>
  );
}
