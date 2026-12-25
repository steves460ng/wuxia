// 둘레의 개체 찾기. 들판에는 적이 약 2,700명 있어, 전체를 훑는 대신 맵을 칸으로 나눠 가까운 칸만 본다
// 가까운 적을 찾을 때는 G.ents를 직접 돌지 말고 near()를 쓴다. 자리를 옮길 때는 place()나 ents.js의 moveBy()를 쓴다
import { G } from '../core/g.js';
const cells = new Map(); let seq = 0;
export const MAXRAD = 3; // 몸집(rad)의 상한. 몸집까지 따지는 검색은 이만큼 넓게 찾는다
const key = (x, z) => (Math.floor(x) >> 3) * 4096 + (Math.floor(z) >> 3); // 한 칸은 8×8
const leave = e => { const a = cells.get(e.cell), i = a ? a.indexOf(e) : -1; if (i >= 0) { a[i] = a[a.length - 1]; a.pop(); } };
// 자리에 맞는 칸으로 옮긴다
export function put(e) { const k = key(e.x, e.z); if (e.cell === k || e.gone) return; if (e.cell != null) leave(e); e.no ??= ++seq; e.cell = k; const a = cells.get(k); if (a) a.push(e); else cells.set(k, [e]); }
export function place(e, x, z) { e.x = x; e.z = z; put(e); }
export function add(e) { G.ents.push(e); put(e); return e; }
export function drop(e) { const i = G.ents.indexOf(e); if (i >= 0) G.ents.splice(i, 1); leave(e); e.cell = null; }
export function clear() { G.ents.length = 0; cells.clear(); }
// (x, z)에서 거리 r 안(경계 포함)의 개체를 만들어진 순서로. 새 배열이라 도는 중에 개체가 죽거나 생겨도 된다
export function near(x, z, r) {
  const o = [], q = r * r + 1e-6; for (let i = Math.floor(x - r) >> 3; i <= Math.floor(x + r) >> 3; i++) for (let j = Math.floor(z - r) >> 3; j <= Math.floor(z + r) >> 3; j++) { const a = cells.get(i * 4096 + j); if (a) for (const e of a) { const dx = e.x - x, dz = e.z - z; if (dx * dx + dz * dz <= q) o.push(e); } }
  return o.length > 1 ? o.sort((a, b) => a.no - b.no) : o;
}
// 맵 전체에서 조건에 맞는 가장 가까운 개체. 거리를 먼저 보고 조건을 나중에 따진다
export function closest(x, z, ok) { let b, bd = 1e9; for (const e of G.ents) { const d = Math.hypot(e.x - x, e.z - z); if (d < bd && ok(e)) { bd = d; b = e; } } return b; }
