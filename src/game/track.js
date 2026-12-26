// 길 찾기: 순간이동은 들판의 이정표(마을, 거점, 성, 던전 입구)로만 되고 부적을 한 장 쓴다. 나머지는 캐릭터 둘레의 화살표를 따라 걸어간다
import { mode } from './mode.js';
import { closest } from './grid.js';
import { G, on, emit, toast } from '../core/g.js';
import { dist2 } from '../core/util.js';
import { REGIONS, DUNGEONS, DENS, NPCS, mapInfo } from '../data/world.js';
import { teachers, SECT_REQ } from '../data/skills.js';
import { isDemon } from '../data/factions.js';
import { alive, foe } from './combat.js';
import { POSTN } from '../data/world.js'; import { isFriendFac, herbRep } from './faction.js';
import { setAuto, setGoal, forget } from './auto.js'; import { huntable } from './hunt.js'; import { goTo, travelTo, inTown } from './act.js'; import { betterThan, INVMAX } from './bag.js';
import { curQ, qDone } from './quest.js';
const NEAR = 14;
const close_ = l => { let b, bd = 1e9; for (const e of l) { const d = dist2(e.x, e.z, G.p.x, G.p.z); if (d < bd) { bd = d; b = e; } } return b; };
const mob = (ok, n) => { const e = closest(G.p.x, G.p.z, e => e.kind === 'mob' && !e.side && e.post == null && alive(e) && ok(e) && foe(G.p, e) && G.map.reachable(e.x, e.z)); return e && { x: e.x, z: e.z, n: n || e.name, off: 6, mob: e }; };
const enemyPost = () => { const T = G.s.posts[G.map.reg], P = close_(G.map.posts.map((P, i) => ({ x: P.x, z: P.z, i })).filter(P => T[P.i].o !== 'player' && !isFriendFac(T[P.i].o))); return P && { x: P.x, z: P.z, n: '빼앗을 거점', off: 6, post: P.i }; };
// 이정표
export function waypoints() { const m = G.map; if (m.type !== 'field') return []; const T = m.town, C = m.castle; return [{ k: 'town', x: T.x, z: T.z, n: REGIONS[m.reg].town }, ...m.portals.map(q => ({ k: 'gate', x: q.x, z: q.z, n: q.n || mapInfo(q.to).n, q })), ...m.posts.map((P, i) => ({ k: 'post', x: P.x, z: P.z, n: POSTN[i] + ' 거점', i })), { k: 'castle', x: C.x, z: C.z + 14, n: REGIONS[m.reg].castle }]; }
const way = (x, z) => waypoints().sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z))[0];
// 마을 사람. 던전에 있으면 나가는 길부터 알려 준다
const npc = k => { const m = G.map, N = NPCS.find(n => n.k === k), n = `${N.t} ${N.n}`; if (m.type !== 'field') { const P = m.portals.find(P => P.up); return P && { x: P.x, z: P.z, n: `${P.n} → ${n}`, off: 2.4, por: P }; } const e = G.ents.find(e => e.kind === 'npc' && e.npc.k === k); return e && { x: e.x, z: e.z, n, npc: e }; };
const WHO = { x: 'smith', enh: 'smith', gacha: 'gacha', sect: 'envoy', castle: 'siege', castles: 'siege' };
const other = r => { const g = npc('tele'); return g && { ...g, n: `${g.n} (${REGIONS[r].n}행)`, reg: r }; };
// 임무의 목적지. 다른 지역이면 전송 술사에게 보낸다. 갈 곳이 없는 임무면 null
export function goal(q) {
  const m = G.map, field = m.type === 'field'; if (!mode().roam) return null; if (q === 'x') return npc('smith'); if (q === 'h') { const e = huntable(); return e && { x: e.x, z: e.z, n: '가까운 사냥터' }; } if (q === 'g') return G.s.inv.length >= INVMAX ? npc('gear') : null;
  if (q === 'w') { const P = G.war && m.posts[G.war.i]; return P ? { x: P.x, z: P.z, n: G.war.o === 'player' ? '내 거점 지키기' : '쟁탈전', off: 6 } : null; }
  if (q === 'b') { const b = G.s.bounty; if (!b) return null; if (b.n >= b.c) return npc('bounty'); if (m.reg !== b.reg) return other(b.reg); return mob(e => e.fac === b.f && (!b.elite || e.rank === 1)) || { none: 1 }; }
  const Q = curQ(); if (!Q || qDone()) return null; if (Q.t === 'equip') return G.s.inv.some(betterThan) ? null : npc('gear'); if (Q.t === 'sect' && !teachers(G.s.cls).some(f => G.s.rep[f] + (G.s.bag.herb || 0) * herbRep() >= SECT_REQ[0])) return mob(e => isDemon(e.fac) && e.rank < 2) || { none: 1 }; if (WHO[Q.t]) return npc(WHO[Q.t]);
  if (Q.t === 'demon') return mob(e => isDemon(e.fac) && e.rank < 2) || { none: 1 };
  if (Q.t === 'elite') return mob(e => e.rank === 1) || { none: 1 };
  if (Q.t === 'boss') return mob(e => e.rank === 2) || { none: 1 };
  if (Q.t === 'post') return field ? enemyPost() || { none: 1 } : npc('tele') && { ...npc('tele'), n: '바깥으로' };
  if (Q.t === 'dungeon') {
    const D = [...DUNGEONS, ...DENS].find(d => d.id === Q.k), by = f => { const P = m.portals.find(f); return P && { x: P.x, z: P.z, n: P.n, off: 2.4, por: P }; };
    if (m.id.split('_')[0] === D.id) return by(P => !P.up) || mob(e => e.rank === 2) || { none: 1 };
    if (D.apart) { const g = npc('tele'); return g && { ...g, n: `${g.n} (${D.n}행)`, reg: 8 }; } if (m.reg !== D.reg) return other(D.reg); return by(P => P.to === D.id + '_0') || by(P => P.up);
  } return null;
}
// 가까우면 걷고, 지도에서 고른 이정표면(t.q === 'p') 부적을 쓰고, 아니면 화살표를 띄운다. 임무를 눌러서는 순간이동하지 않는다. 움직였으면 true
export function fare(x, z, then, t, far) {
  const p = G.p, s = G.s; if (!mode().roam) { travelTo(x, z, then); return true; }
  if (!far && dist2(p.x, p.z, x, z) < NEAR) { forget(); goTo(x, z, then); stop(); return true; }
  const w = way(x, z), d = w && dist2(w.x, w.z, x, z), map = t.q === 'p', hit = map && w && d < 9;
  if (hit && s.bag.tele > 0) { s.bag.tele--; emit('bag'); emit('used', 'tele'); stop(); travelTo(x, z, then); return true; }
  toast(hit ? '순간이동 부적이 없습니다. 화살표를 따라가세요' : map && w ? '이정표가 아닌 곳은 걸어가야 합니다. 화살표를 따라가세요' : '화살표를 따라가세요', hit ? 'bad' : ''); start(t); return false;
}
export function start(t) { G.track = { ...t, t: 0, aim: null }; upd(); emit('quest'); }
// 마을에서 자동을 누르면 켜는 대신 가까운 사냥터를 알려 준다
export function huntGo() { toast('마을에서는 자동 사냥을 쓸 수 없습니다. 화살표를 따라 밖으로 나가 켜세요', 'bad'); start({ q: 'h' }); }
on('auto', () => { if (G.auto && G.track?.q === 'h') stop(); });
export function stop() { if (!G.track) return; G.track = null; emit('quest'); }
// 임무를 눌렀을 때. 갈 곳이 없는 임무면 null, 다른 지역이면 그 번호를 돌려준다
export function questGo(q) {
  const g = goal(q); if (!g) return null; if (g.none) { toast('이 지역에는 지금 찾는 적이나 장소가 없습니다. 마을의 전송 술사에게 다른 지역으로 보내 달라고 하세요', 'bad'); return { none: 1 }; }
  if (g.npc) { if (inTown()) { stop(); g.npc.want = g.reg; forget(); G.p.cmd = { t: 'talk', e: g.npc }; G.p.path = null; if (G.auto) { setAuto(false); } } else fare(g.x, g.z, null, { q }, 1); return g; }
  const [x, z] = G.map.near(g.x, g.z + (g.off || 0) * .7, g.off > 3 ? 3 : .8); g.here = dist2(G.p.x, G.p.z, g.x, g.z) < NEAR; const into = g.por && (() => { goTo(g.por.x, g.por.z); if (G.p.cmd) G.p.cmd.portal = g.por; });
  // 찾던 적이 곁에 있으면 바로 친다. 자동 사냥에만 맡기면 센 적을 비켜 간다
  if (g.here && g.mob) { G.p.cmd = { t: 'atk', e: g.mob, man: 1 }; G.p.path = null; G.p.target = g.mob; }
  g.moved = g.here && g.off > 3 ? (stop(), true) : fare(x, z, into, { q }); if (g.por && g.moved && G.auto) { setAuto(false); } if (g.post != null) { setGoal(g.post); toast(G.auto ? '수비병을 쓰러뜨리고 깃발을 빼앗습니다' : '수비병을 모두 쓰러뜨린 뒤 깃발 옆에 서세요'); } return g;
}
// 첫 꺾이는 점을 이미 지났는지. 다음 점이 모서리에 가려 있을 때 그대로 두면 되돌아갔다 오는 길이 되어 화살표가 제자리를 가리킨다
const passed = (p, [a, b]) => b && (p.x - a[0]) * (b[0] - a[0]) + (p.z - a[1]) * (b[1] - a[1]) > .5 * dist2(a[0], a[1], b[0], b[1]);
// 먼 길은 한 번 찾아 두고 따라간다. 목적지가 바뀌거나 길에서 벗어나면 다시 찾는다
function route(t, g) {
  const m = G.map, p = G.p, L = t.way; if (L && t.wm === m && dist2(t.wx, t.wz, g.x, g.z) < 5) { for (let i = Math.min(L.length, 3) - 1; i >= 0; i--) if (dist2(p.x, p.z, ...L[i]) < 26 && m.los(p.x, p.z, ...L[i])) { L.splice(0, i); if (passed(p, L)) break; return L; } }
  t.wm = m; t.wx = g.x; t.wz = g.z; return t.way = m.path(p.x, p.z, g.x, g.z, 9000) || [];
}
function upd() {
  const t = G.track, p = G.p, m = G.map; if (!t) return; let g = t.q === 'p' ? (t.m === m.id ? t : null) : goal(t.q);
  const d = g && g.x != null ? dist2(p.x, p.z, g.x, g.z) : 0; if (!g || t.q === 'p' && d < 4 || t.q === 'h' && d < 9 && !inTown()) { stop(); return; }
  const n = g.none ? '이 지역에 없음' : g.n; if (n !== t.label) { t.label = n; emit('quest'); }
  if (g.x == null || d < (t.q === 'p' ? 4 : t.q === 'h' ? 1 : 7) /* 사냥감이 마을 바로 밖에 있어도 나갈 때까지는 가리킨다 */) { t.aim = null; return; }
  let ax = g.x, az = g.z, left = 7, x = p.x, z = p.z, len = 0; const path = route(t, g); let done = 0;
  for (const [X, Z] of path) { const l = dist2(x, z, X, Z); if (!done && l >= left) { ax = x + (X - x) * left / l; az = z + (Z - z) * left / l; done = 1; } left -= l; len += l; x = X; z = Z; }
  t.aim = { x: ax, z: az, d: Math.round(Math.max(d, len)) };
}
export function trackTick(dt) { const t = G.track; if (t && (t.t -= dt) <= 0) { t.t = .4; upd(); } }
on('siege', stop);
