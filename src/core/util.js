// 공용 수학/난수/표기 유틸
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const R = Math.random;
export const rnd = (a, b) => a + R() * (b - a);
export const rint = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(R() * a.length)];
export const chance = p => R() < p;
// 설정의 [밑값, 레벨마다, 레벨의 제곱마다]와 [밑값, 제곱마다], [최소, 최대](둘이 같으면 난수를 쓰지 않는다)
export const curve = ([a, b, c = 0], x) => a + b * x + c * x * x;
export const square = ([a, b], x) => a + x ** 2 * b;
// 표 x에 적힌 자리마다의 값 y를 곧은 선으로 잇는다. 양 끝 너머는 끝 값이다
export const along = (x, y, v) => { let i = 1; while (i < x.length - 1 && v > x[i]) i++; const t = Math.min(1, Math.max(0, (v - x[i - 1]) / (x[i] - x[i - 1]))); return y[i - 1] + (y[i] - y[i - 1]) * t; };
export const span = ([a, b]) => a === b ? a : rnd(a, b);
export function weighted(list, w = x => x.w) {
  let s = 0; for (const x of list) s += w(x);
  let r = R() * s; for (const x of list) { r -= w(x); if (r <= 0) return x; }
  return list[list.length - 1];
}
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (x, y) => x + f() * (y - x);
  f.int = (x, y) => Math.floor(x + f() * (y - x + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}
export const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const h2 = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// period 가 있으면 타일링 가능한 값 노이즈
export function vnoise(x, y, seed = 0, period = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const m = v => period ? ((v % period) + period) % period : v;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(m(xi), m(yi), seed), b = h2(m(xi + 1), m(yi), seed), c = h2(m(xi), m(yi + 1), seed), d = h2(m(xi + 1), m(yi + 1), seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, seed = 0, oct = 4, period = 0) {
  let s = 0, a = .5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y, seed + i * 17, period); n += a; a *= .5; x *= 2; y *= 2; period *= 2; }
  return s / n;
}
// 한 줄씩 훑을 때의 fbm. 값은 fbm(X(i), y, ...)과 똑같고, 겹치는 격자점을 한 번만 구해 훨씬 빠르다. X는 i를 따라 커져야 한다
// 돌려주는 함수에 y를 주면 그 줄의 값 w개를 준다. 배열은 다음 줄에 다시 쓴다
export function fbmRow(w, X, seed = 0, oct = 4, period = 0) {
  const out = new Float64Array(w), O = []; let n = 0;
  for (let o = 0, a = .5, k = 1; o < oct; o++, a *= .5, k *= 2) {
    const at = new Int32Array(w), us = new Float64Array(w), x0 = Math.floor(X(0) * k), P = period * k; n += a;
    for (let i = 0; i < w; i++) { const x = X(i) * k, xi = Math.floor(x), f = x - xi; at[i] = xi - x0; us[i] = f * f * (3 - 2 * f); }
    const len = at[w - 1] + 2, m = P ? v => ((v % P) + P) % P : v => v, sd = seed + o * 17;
    O.push({ a, k, at, us, z: NaN, top: new Float64Array(len), bot: new Float64Array(len), line(l, z) { z = m(z); for (let i = 0; i < len; i++) l[i] = h2(m(x0 + i), z, sd); } });
  }
  return y => {
    out.fill(0);
    for (const q of O) {
      const Y = y * q.k, z = Math.floor(Y), f = Y - z, v = f * f * (3 - 2 * f), { a: g, at, us } = q;
      if (z !== q.z) { if (z === q.z + 1) { const t = q.top; q.top = q.bot; q.bot = t; } else q.line(q.top, z); q.line(q.bot, z + 1); q.z = z; }
      const t = q.top, l = q.bot;
      for (let i = 0; i < w; i++) { const j = at[i], u = us[i], a = t[j], b = t[j + 1], c = l[j], d = l[j + 1]; out[i] += g * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v); }
    }
    for (let i = 0; i < w; i++) out[i] /= n;
    return out;
  };
}
export function fmt(n) {
  n = Math.floor(n);
  if (n < 100000) return n.toLocaleString('ko-KR');
  if (n < 1e8) return (n / 1e4).toFixed(n < 1e6 ? 1 : 0).replace(/\.0$/, '') + '만';
  return (n / 1e8).toFixed(n < 1e10 ? 2 : 0) + '억';
}
export const pct = v => (v * 100).toFixed(v < .1 && v > 0 ? 1 : 0).replace(/\.0$/, '') + '%';
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// 받침에 따른 조사 처리: josa('소림','을/를')
export function josa(w, pair) {
  const [a, b] = pair.split('/'); let c = w.charCodeAt(w.length - 1); if (c >= 48 && c < 58) c = '영일이삼사오육칠팔구'.charCodeAt(c - 48);
  if (c < 0xAC00 || c > 0xD7A3) return w + b;
  const j = (c - 0xAC00) % 28;
  if (pair === '으로/로') return w + (j && j !== 8 ? a : b);
  return w + (j ? a : b);
}
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
