// 길 찾기: 지도나 임무로 이동할 때는 순간이동 부적을 한 장 쓴다. 없으면 캐릭터 둘레에 화살표를 띄워 길을 알려 준다
import { G, on, emit, toast } from '../core/g.js';
import { dist2, josa } from '../core/util.js';
import { REGIONS, DUNGEONS, DENS } from '../data/world.js';
import { isDemon } from '../data/factions.js';
import { alive, foe } from './combat.js';
import { isFriendFac } from './faction.js';
import { goTo, travelTo } from './player.js';
import { curQ, qDone } from './quest.js';
const NEAR = 14;
const close_ = l => l.sort((a, b) => dist2(a.x, a.z, G.p.x, G.p.z) - dist2(b.x, b.z, G.p.x, G.p.z))[0];
const mob = (ok, n) => { const e = close_(G.ents.filter(e => e.kind === 'mob' && !e.side && e.post == null && alive(e) && foe(G.p, e) && G.map.reachable(e.x, e.z) && ok(e))); return e && { x: e.x, z: e.z, n: n || e.name, off: 6 }; };
const enemyPost = () => { const T = G.s.posts[G.map.reg], P = close_(G.map.posts.map((P, i) => ({ x: P.x, z: P.z, i })).filter(P => T[P.i].o !== 'player' && !isFriendFac(T[P.i].o))); return P && { x: P.x, z: P.z, n: '빼앗을 거점', off: 6 }; };
// 임무의 목적지. { x, z, n } 또는 다른 지역이면 { reg }, 갈 곳이 없는 임무면 null
export function goal(q) {
  const m = G.map, field = m.type === 'field'; if (G.siege || G.trial) return null;
  if (q === 'w') { const P = G.war && m.posts[G.war.i]; return P ? { x: P.x, z: P.z, n: '쟁탈전', off: 6 } : null; }
  if (q === 'b') { const b = G.s.bounty; if (!b || b.n >= b.c) return null; if (m.reg !== b.reg) return { reg: b.reg }; return mob(e => e.fac === b.f && (!b.elite || e.rank === 1)) || (field ? { none: 1 } : { reg: b.reg }); }
  const Q = curQ(); if (!Q || qDone()) return null;
  if (Q.t === 'demon') return mob(e => isDemon(e.fac) && e.rank < 2) || { none: 1 };
  if (Q.t === 'elite') return mob(e => e.rank === 1) || { none: 1 };
  if (Q.t === 'boss') return mob(e => e.rank === 2) || { none: 1 };
  if (Q.t === 'post') return field ? enemyPost() || { none: 1 } : { reg: m.reg };
  if (Q.t === 'dungeon') {
    const D = [...DUNGEONS, ...DENS].find(d => d.id === Q.k), by = f => { const P = m.portals.find(f); return P && { x: P.x, z: P.z, n: P.n, off: 2.4 }; };
    if (m.id.split('_')[0] === D.id) return by(P => !P.up) || mob(e => e.rank === 2) || { none: 1 };
    if (m.reg !== D.reg) return { reg: D.reg }; return by(P => P.to === D.id + '_0') || by(P => P.up) || { reg: D.reg };
  } return null;
}
// 부적을 쓰거나, 가까우면 걷거나, 부적이 없으면 화살표를 띄운다. 움직였으면 true
export function fare(x, z, then, t) {
  const p = G.p, s = G.s; if (G.siege || G.trial) { travelTo(x, z, then); return true; }
  if (dist2(p.x, p.z, x, z) < NEAR) { G.postGoal = G.back = G.spot = null; goTo(x, z, then); stop(); return true; }
  if (s.bag.tele > 0) { s.bag.tele--; emit('bag'); emit('used', 'tele'); stop(); travelTo(x, z, then); return true; }
  toast('순간이동 부적이 없습니다. 화살표를 따라가세요', 'bad'); start(t); return false;
}
export function start(t) { G.track = { ...t, t: 0, aim: null }; upd(); emit('quest'); }
export function stop() { if (!G.track) return; G.track = null; emit('quest'); }
// 임무를 눌렀을 때. 갈 곳이 없는 임무면 null, 다른 지역이면 그 번호를 돌려준다
export function questGo(q) {
  const g = goal(q); if (!g) return null; if (g.none) { toast('이 지역에는 지금 찾는 적이나 장소가 없습니다. 지도에서 다른 지역을 골라 보세요', 'bad'); return { none: 1 }; }
  if (g.reg != null) { start({ q }); toast(`${josa(REGIONS[g.reg].n, '으로/로')} 먼저 가야 합니다`); return g; }
  const [x, z] = G.map.near(g.x, g.z + (g.off || 0) * .7, g.off > 3 ? 3 : .8); g.here = dist2(G.p.x, G.p.z, g.x, g.z) < NEAR; g.moved = g.here && g.off > 3 ? (stop(), true) : fare(x, z, null, { q }); return g;
}
function upd() {
  const t = G.track, p = G.p, m = G.map; if (!t) return; let g = t.q === 'p' ? (t.m === m.id ? t : null) : goal(t.q);
  const d = g && g.x != null ? dist2(p.x, p.z, g.x, g.z) : 0; if (!g || t.q === 'p' && d < 4) { stop(); return; }
  const n = g.reg != null ? `${josa(REGIONS[g.reg].n, '으로/로')} 가야 합니다` : g.none ? '이 지역에 없음' : g.n; if (n !== t.label) { t.label = n; emit('quest'); }
  if (g.x == null || d < (t.q === 'p' ? 4 : 7)) { t.aim = null; return; }
  let ax = g.x, az = g.z, left = 7, x = p.x, z = p.z, len = 0; const path = m.path(p.x, p.z, g.x, g.z, 9000) || []; let done = 0;
  for (const [X, Z] of path) { const l = dist2(x, z, X, Z); if (!done && l >= left) { ax = x + (X - x) * left / l; az = z + (Z - z) * left / l; done = 1; } left -= l; len += l; x = X; z = Z; }
  t.aim = { x: ax, z: az, d: Math.round(Math.max(d, len)) };
}
export function trackTick(dt) { const t = G.track; if (t && (t.t -= dt) <= 0) { t.t = .4; upd(); } }
on('siege', stop);
