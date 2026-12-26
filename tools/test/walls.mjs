// 마을 건물 속으로 들어갈 수 없는지: 여덟 지역에서 건물마다 막힌 칸을 보고, 열여섯 방향에서 실제로 걸어 들어가 본다
import { prep, verdict } from './prep.mjs';
export default async p => { await prep(p, 'dang', 60); for (let r = 0; r < 8; r++) { const o = await p.evaluate(async r => {
  const E = await import('/src/game/ents.js'), SZ = { hall0: [5, 4], hall1: [6.6, 4.6], hall2: [4, 3.6], hall3: [5.6, 4], pagoda: [5, 5], keep: [11, 7] }; M.go('r' + r); const m = G.map, l = G.p, bad = []; let n = 0;
  for (const q of m.props) { if (!SZ[q.k]) continue; n++; let [w, d] = SZ[q.k]; if (q.r) [w, d] = [d, w]; const at = (x, z) => Math.abs(x - q.x) < w / 2 && Math.abs(z - q.z) < d / 2; let open = 0, in_ = 0; for (let z = q.z - d / 2 + .1; z < q.z + d / 2; z += .5) for (let x = q.x - w / 2 + .1; x < q.x + w / 2; x += .5) open += m.ok(x, z);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = q.x + Math.sin(a) * 7, z = q.z + Math.cos(a) * 7; if (!m.reachable(x, z)) continue; M.place(l, x, z); for (let t = 0; t < 90; t++) { E.glide(l, a + Math.PI, .13); if (at(l.x, l.z)) { in_++; break; } } M.place(l, x, z); }
    if (open || in_) bad.push([q.k, q.x, q.z, open, in_]); }
  return { 건물: n, 뚫림: bad, 이정표: m.portals.every(q => m.path(m.start.x, m.start.z, q.x, q.z).length) && m.posts.every(q => { const [x, z] = m.near(q.x, q.z, 2); return m.reachable(x, z); }) }; }, r); verdict('건물 r' + r, o.건물 >= 8 && !o.뚫림.length && o.이정표, o); } };
