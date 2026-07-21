// URL共有（F24）。アプリ状態の共有可能な部分をURLハッシュにエンコード/デコードする。
import { CHORDS } from "../data/chords.js";

// 共有対象のフィールドだけを短いキーのオブジェクトにする
export function serializeState(s) {
  const o = { r: s.root, m: s.mode, n: s.notation };
  if (s.mode === "chord") o.c = s.chordType;
  else if (s.mode === "scale") o.sc = s.scaleType;
  else o.iv = s.customIv;
  if (s.bass != null) o.b = s.bass;
  if (Array.isArray(s.tuning)) o.tu = s.tuning;
  else if (s.tuning && s.tuning !== "standard") o.tk = s.tuning;
  if (s.keyRoot != null) o.k = s.keyRoot;
  if (s.handed && s.handed !== "right") o.h = s.handed;
  if (s.progression && s.progression.length) {
    // 各ステップ: [root, chordType|"", bass|-1, ivのみカスタム時]
    o.p = s.progression.map(x => {
      const arr = [x.root, x.chordType ?? "", x.bass ?? -1];
      if (!x.chordType) arr.push(x.iv);
      return arr;
    });
  }
  return o;
}

// serialize の逆。アプリの update に渡せる patch を返す。
export function deserializeState(o) {
  const patch = {};
  if (o.r != null) patch.root = o.r;
  if (o.m) patch.mode = o.m;
  if (o.n) patch.notation = o.n;
  if (o.c) patch.chordType = o.c;
  if (o.sc) patch.scaleType = o.sc;
  if (o.iv) patch.customIv = o.iv;
  patch.bass = o.b != null ? o.b : null;
  if (o.tu) patch.tuning = o.tu;
  else if (o.tk) patch.tuning = o.tk;
  if (o.k != null) patch.keyRoot = o.k;
  patch.handed = o.h || "right";
  if (o.p) {
    patch.progression = o.p.map(([root, ct, bass, iv]) => ({
      root,
      chordType: ct || null,
      bass: bass < 0 ? null : bass,
      iv: ct ? CHORDS[ct].iv : (iv || []),
    }));
  }
  return patch;
}

// UTF-8 セーフな base64
function b64encode(str) {
  return btoa(unescape(encodeURIComponent(str)));
}
function b64decode(str) {
  return decodeURIComponent(escape(atob(str)));
}

export function encodeHash(state) {
  return "s=" + b64encode(JSON.stringify(serializeState(state)));
}

// "#s=..." または "s=..." を受け取り patch を返す。失敗時 null
export function decodeHash(hash) {
  if (!hash) return null;
  const clean = hash.replace(/^#/, "");
  const m = /(?:^|&)s=([^&]+)/.exec(clean);
  if (!m) return null;
  try {
    const obj = JSON.parse(b64decode(decodeURIComponent(m[1])));
    return deserializeState(obj);
  } catch {
    return null;
  }
}

export function shareUrl(state, origin) {
  const base = origin || (typeof location !== "undefined" ? location.origin + location.pathname : "");
  return `${base}#${encodeHash(state)}`;
}
