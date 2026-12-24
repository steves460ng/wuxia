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
