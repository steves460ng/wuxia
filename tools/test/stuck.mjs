// 끼임 점검: 모든 맵에서 (1) 갇힌 자리 (2) 보이는 것과 막힌 곳의 어긋남 (3) 조이스틱과 길 찾기로 실제 걷기
import { prep } from './prep.mjs';
export default async (p, shot, [from = 0, to = 99]) => { await prep(p, 'dang', 99); console.log(await p.evaluate(async ([from, to]) => {
  const W = await import('/src/data/world.js'), P = await import('/src/gfx/props.js'), E = await import('/src/game/ents.js');
  const ids = [...W.REGIONS.map((_, i) => 'r' + i), ...W.DUNGEONS.flatMap(d => [0, 1, 2].map(f => d.id + '_' + f)), ...W.DENS.flatMap(d => [0, 1].map(f => d.id + '_' + f)), ...W.REGIONS.map((_, i) => 's' + i)].slice(+from, +to);
  // 소품이 발밑(높이 0.15~1.2)에서 차지하는 자리: 꼭짓점이 놓인 방향별 반지름
  const FP = {}, foot = q => FP[q.k + (q.v || 0)] ||= (() => { const g = P.prop(q.k, q.v || 0).s, a = Array(16).fill(0); if (!g?.attributes.position) return a; const b = g.attributes.position; for (let i = 0; i < b.count; i++) { const y = b.getY(i); if (y < .15 || y > 1.2) continue; const x = b.getX(i), z = b.getZ(i), k = Math.round(Math.atan2(x, z) / Math.PI * 8 + 16) % 16; a[k] = Math.max(a[k], Math.hypot(x, z)); } return a; })();
  const sum = [], bads = [];
  for (const id of ids) { try { if (id[0] === 's') { M.go('r' + id[1]); G.map = (await import('/src/game/map.js')).genMap(id); } else M.go(id); } catch (e) { bads.push(id + ' ' + e.message); continue; } const m = G.map, { W: w, H: h } = m; if (!m.reach) m.flood(m.start.x, m.start.z);
    const rc = c => m.reach[c] === 1; let trap = 0, pocket = 0, thin = 0, inside = 0, blind = 0, eg = [];
    const at = new Uint8Array(w * h); for (const q of m.props) if (['rock', 'boulder', 'crag'].includes(q.k)) { const f = foot(q), s = q.s || 1; for (let j = Math.floor(q.z - 5); j <= q.z + 5; j++) for (let i = Math.floor(q.x - 5); i <= q.x + 5; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; const dx = i + .5 - q.x, dz = j + .5 - q.z, d = Math.hypot(dx, dz), a = Math.round((Math.atan2(dx, dz) - q.r) / Math.PI * 8 + 64) % 16; if (d < f[a] * s) at[j * w + i] = 1; } }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const c = j * w + i; if (!m.walk[c]) { continue; } if (!rc(c)) { pocket++; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (rc(c + a + b * w)) { trap++; if (eg.length < 4) eg.push([i, j]); break; } } else { if (at[c]) inside++; if (!m.walk[c - 1] && !m.walk[c + 1] || !m.walk[c - w] && !m.walk[c + w]) thin++; } }
    // 물도 물건도 없는데 막힌 칸(투명 벽). 걸을 수 있는 땅과 맞닿은 것만 센다
    let wall = 0; if (m.type === 'field') { for (let j = 6; j < h - 6; j++) for (let i = 6; i < w - 6; i++) { const c = j * w + i; if (!m.walk[c] && !m.solid[c] && m.h(i + .5, j + .5) > -.38 && (m.walk[c - 1] || m.walk[c + 1] || m.walk[c - w] || m.walk[c + w])) { wall++; if (eg.length < 4) eg.push(['벽', i, j]); } } }
    // 물속인데 걸을 수 있는 칸
    let wet = 0; if (m.type === 'field') for (let c = 0; c < w * h; c++) if (m.walk[c] && m.h(c % w + .5, (c / w | 0) + .5) < -.38) wet++;
    // 실제로 걸어 보기
    const pl = G.p, R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), rnd = () => { for (;;) { const x = R() * w, z = R() * h; if (m.reachable(x, z)) return [x, z]; } }; let halt = 0, n = 0, esc = 0, fail = 0, big = 0;
    for (let k = 0; k < 400; k++) { M.place(pl,...rnd()); const x0 = pl.x, z0 = pl.z, a = k % 16 / 16 * 6.2832; let still = 0; for (let t = 0; t < 60; t++) { const x = pl.x, z = pl.z; E.glide(pl, a, .13); if (Math.hypot(pl.x - x, pl.z - z) < .02) still++; } if (still > 30) halt++; if (!m.reachable(pl.x, pl.z)) esc++; n++; }
    for (let k = 0; k < 120; k++) { M.place(pl,...rnd()); const [x, z] = rnd(); pl.path = m.path(pl.x, pl.z, x, z, 20000); let t = 0; pl.stuck = 0; let re = 0; while (pl.path?.length && t++ < 9000) { if (E.stepTo(pl, ...pl.path[0], .05)) pl.path.shift(); if (pl.stuck > .5) { pl.stuck = 0; re++; if (re > 8) break; pl.path = m.path(pl.x, pl.z, x, z, 20000); } } if (Math.hypot(pl.x - x, pl.z - z) > 1) { fail++; if (eg.length < 6) eg.push(['길', pl.x.toFixed(1), pl.z.toFixed(1), x.toFixed(1), z.toFixed(1)]); } big += re > 0; }
    sum.push(`${trap || pocket || wall || wet || esc || fail ? '!! ' : ''}${id} 투명벽 ${wall} 물속 ${wet} 갇히는칸 ${trap} 고립칸 ${pocket} 한칸틈 ${thin} 바위속 ${inside} | 조이스틱 멈춤 ${halt}/${n} 고립됨 ${esc} | 길 실패 ${fail}/120 다시찾음 ${big} ${JSON.stringify(eg)}`); }
  return [...sum, ...bads].join('\n'); }, [from, to])); };
