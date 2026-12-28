// 거점: 수비병, 점령, 쟁탈전
import WAR from '../config/war.js';
import { G, log, emit, toast } from '../core/g.js';
import { rint, rnd, josa, dist2, R, chance, square } from '../core/util.js';
import { sfx } from '../core/audio.js';
import { isDemon, FAC } from '../data/factions.js';
import { REGIONS, POSTN } from '../data/world.js';
import { POST } from '../data/rules.js';
import { part } from '../gfx/fx.js';
import { say } from '../gfx/overlay.js';
import { mkMob, removeEnt, label } from './ents.js';
import { guards, alive } from './combat.js';
import { calc } from './stats.js';
import { step, give } from './quest.js';
import { addRep, isFriendFac } from './faction.js';
import { respawn } from './spawn.js';
import { save } from './save.js';
const RAID = WAR.raid;
let flags = [], full = [], postCap = 0;
export const clearPosts = () => { postCap = 0; emit('cap', null); flags = []; }; // 맵을 옮길 때
const postLv = () => { const l = G.map.lv; return Math.round(l[0] + (l[1] - l[0]) * POST.lv); };
const troopFac = o => o === 'player' ? G.s.cls : o;
const troops = d => POST.n + (d.o === 'player' ? Math.min(POST.more, d.g) : 0); // 거점 수비병의 수
// 남은 병력: 생명력의 합과 초당 피해의 합
const force = l => { let hp = 0, dps = 0; for (const e of l) { hp += e.hp; dps += e.base.atk / e.as; } return { hp, dps }; };
export function setupPost(i) {
  const m = G.map, P = m.posts[i], d = G.s.posts[m.reg][i]; flags[i]?.remove(); flags[i] = G.gfx.flag(P.x, P.z, d.o); for (const e of G.ents.filter(e => e.post === i)) removeEnt(e); const f = troopFac(d.o), L = postLv(), my = d.o === 'player';
  for (let k = 0; k < troops(d); k++) { const a = k / 4 * 6.28 + .8, [x, z] = m.near(P.x + Math.sin(a) * 3.2, P.z + Math.cos(a) * 3.2, .5), cap = k === 0; const e = mkMob(f + (cap ? 8 + (my ? 1 : i % 3) : [0, 3, 5, 6][k % 4]), L + (cap && !my ? 1 : 0), x, z, { post: i, still: 1, side: my ? 'P' : undefined, ...(my ? { fac: 'player', title: '방파 수비병', mul: POST.base[f] * (1 + POST.up * d.g) } : {}) }); e.dir = a; if (cap) e.cap = 1; }
  full[i] = force(guards(i));
}
export function setPost(i, o, reg = G.map.reg) { const d = G.s.posts[reg][i], old = d.o; d.o = o; d.g = 0; if (o === 'player') { step('post'); if (!G.s.gn) { G.s.gn = 1; toast('메뉴의 [인물]에서 방파 이름을 바꿀 수 있습니다', 'good'); } if (!isDemon(old)) addRep(old, -POST.rep); else log(`마교의 거점을 되찾아 ${give({ herb: POST.herb })}를 받았다.`, 'good'); toast(`${REGIONS[reg].n} ${POSTN[i]} 거점 점령!`, 'good'); sfx('gong'); } else if (old === 'player') toast(`${josa(FAC[o].n, '이/가')} ${REGIONS[reg].n} ${POSTN[i]} 거점을 빼앗았습니다!`, 'bad'); if (G.map.reg === reg && G.map.type === 'field') { setupPost(i); G.ents.forEach(label); } calc(); emit('terr'); }
export function updPosts(dt) {
  const m = G.map, p = G.p; let near = -1; m.posts.forEach((P, i) => { if (dist2(p.x, p.z, P.x, P.z) < 3.4) near = i; }); if (near < 0 || p.dead || G.war?.i === near) { if (postCap) { postCap = 0; emit('cap', null); } return; } const d = G.s.posts[m.reg][near]; if (d.o === 'player' || isFriendFac(d.o)) { if (postCap) { postCap = 0; emit('cap', null); } return; } const df = guards(near).length > 0; if (df) { if (postCap) { postCap = 0; emit('cap', null); } return; } postCap += dt / POST.hold; emit('cap', { t: Math.min(1, postCap), n: `${POSTN[near]} 거점 점령 중` }); if (R() < dt * 20) part(m.posts[near].x + rnd(-1, 1), .3, m.posts[near].z + rnd(-1, 1), 0, 3, 0, .8, .4, '#ffd76a', 1); if (postCap >= 1) { postCap = 0; emit('cap', null); setPost(near, 'player'); }
}
// 공격대가 나타날 자리. 호수 건너편처럼 멀리 돌아야 하는 곳이면 병사가 길을 못 찾고 멈추므로 다시 뽑는다. 끝내 없으면 걷는 거리가 가장 짧은 곳
function warSpot(m, P) {
  let best, min = Infinity;
  for (let k = 0; k < POST.tries && min > POST.walk; k++) {
    const a = rnd(0, 6.28), at = m.near(P.x + Math.sin(a) * 17, P.z + Math.cos(a) * 17, 3); let [x, z] = at, d = 0;
    for (const [X, Z] of m.path(x, z, P.x, P.z, 1400)) { d += dist2(x, z, X, Z); x = X; z = Z; }
    if (dist2(x, z, P.x, P.z) > 3) d += 1e6; /* 거점에 닿지 못하는 길 */ if (d < min) { min = d; best = at; }
  }
  return best;
}
export function startWar(i, f) { // 현재 맵에서 실시간 쟁탈전
  const m = G.map, d = G.s.posts[m.reg][i], P = m.posts[i], my = d.o === 'player'; if (G.war || d.o === f) return; const [x, z] = warSpot(m, P), us = [], n = RAID.n + (my ? d.g : 0); for (let k = 0; k < n; k++) { const [X, Z] = m.near(x, z, 2.5); us.push(mkMob(f + (k === 0 ? rint(8, 11) : rint(0, 7)), postLv(), X, Z, { side: my ? 'E' : undefined, mul: my ? POST.foe[d.g] : 1, war: 'A', goal: { x: P.x, z: P.z, r: 2.4 }, noRespawn: 1 })); }
  for (const e of G.ents) if (e.post === i) e.war = 'D'; G.war = { i, f, us, o: d.o, g: d.g, t: 0, hold: 0, joined: 0 }; if (my) { G.war.f0 = force(us); /* 처음 병력. 싸우는 중에 산 강화는 치지 않으려고 단계도 처음 것(g)을 쓴다 */ G.s.wr = { r: m.reg, i, f }; tally(G.war); save(); } const t = `[쟁탈전] ${josa(FAC[f].n, '이/가')} ${josa(FAC[d.o].n, '이/가')} 지키는 ${POSTN[i]} 거점을 공격한다!`; log(t, 'war'); toast(t, 'war'); sfx('horn'); emit('war', G.war); say(us[0], '깃발을 빼앗아라!');
}
// 내 거점의 형세를 저장에 적어 둔다: 남은 양쪽 수(a, d)와 이대로 두면 지킬 확률(p)
// 처음에는 정한 확률 그대로이고, 처음보다 어느 쪽이 더 줄었는지에 따라 오르내린다. 끝까지 둔 싸움들에 맞춘 식이다(POST.sway, #189)
function tally(w) {
  const A = w.us.filter(alive), D = guards(w.i), q = G.s.wr; q.a = A.length; q.d = D.length; if (!q.a || !q.d) return;
  const p = 1 - fallP(w), a = force(A), b = force(D), A0 = w.f0, D0 = full[w.i], h = b.hp / D0.hp, k = a.hp / A0.hp, [r, x, y] = POST.sway;
  q.p = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + r * Math.log(h * b.dps / D0.dps / (k * a.dps / A0.dps)) - x * (1 - h) + y * (1 - k))));
}
export function updWar(dt) {
  const w = G.war; if (!w) return; w.t += dt; const P = G.map.posts[w.i], at = w.us.filter(alive).length, df = guards(w.i).length; if (G.s.wr) tally(w); if (dist2(G.p.x, G.p.z, P.x, P.z) < 14) w.joined += dt; const end = (win, msg) => { G.war = null; G.s.wr = null; for (const e of w.us) if (alive(e)) { e.goal = null; e.war = undefined; e.home = { x: P.x, z: P.z }; if (e.side === 'E') e.side = undefined; e.life = 40; } for (const e of G.ents) if (e.post === w.i) e.war = undefined; if (w.up) setupPost(w.i); /* 싸우는 동안 산 수비 강화를 이제 적용한다 */ log(msg, 'war'); emit('war', null); if (w.joined > 5 && win) { const L = G.p.lv; const t = give({ gold: Math.round(square(RAID.gold, L)), gem: RAID.gem, ...(win !== 'player' && { herb: RAID.herb }) }); toast(`쟁탈전 공로 보상: ${t}`, 'good'); } };
  if (!at) return end(w.o, `[쟁탈전] ${josa(FAC[w.o].n, '이/가')} ${POSTN[w.i]} 거점을 지켜냈다.`); if (!df) { w.hold += dt; if (w.hold > RAID.hold) { end(isFriendFac(w.f) ? w.f : null, `[쟁탈전] ${josa(FAC[w.f].n, '이/가')} ${POSTN[w.i]} 거점을 점령했다!`); setPost(w.i, w.f); } } if (w.t > RAID.t) end(w.o, '[쟁탈전] 공격 측이 물러갔다.');
}
// 내 거점의 쟁탈전을 끝까지 보지 않으면 그때의 형세로 결판낸다: 한쪽이 전멸했으면 그대로, 아니면 이어서 싸웠을 때 지킬 확률로. 플레이어가 있고 없고는 수비 전력을 바꾸지 않는다
export const fallP = d => POST.lose - d.g * POST.keep; // 다른 지역에 있을 때 빼앗길 확률
export const holdP = (q, d) => !q.a ? 1 : !q.d ? 0 : q.p ?? 1 - fallP(d); // p가 없던 저장은 싸움이 막 시작된 것으로 본다
const settle = () => {
  const s = G.s, q = s.wr; s.wr = null; if (!q) return; const d = s.posts[q.r][q.i]; if (d.o !== 'player') return;
  const n = `${REGIONS[q.r].n} ${POSTN[q.i]} 거점`, lost = !chance(holdP(q, d)), t = lost ? `자리를 비운 사이 ${josa(FAC[q.f].n, '이/가')} ${josa(n, '을/를')} 빼앗았습니다` : `자리를 비운 사이 수비병이 ${josa(n, '을/를')} 지켜냈습니다`;
  if (lost) { d.o = q.f; d.g = 0; } toast(t, lost ? 'bad' : 'good'); log(`[쟁탈전] ${t}`, 'war'); return { ...q, lost };
};
// 맵을 떠날 때. 새 맵을 열기 전이라 깃발과 수비병은 go가 다시 세운다. 남의 거점끼리의 싸움은 그대로 사라진다
export function leaveWar() { const w = G.war; if (!w) return; G.war = null; if (w.o === 'player' && settle()) { calc(); save(); emit('terr'); } }
// 쟁탈전 도중에 닫힌 게임을 다시 열었을 때
export function settleWar() { const q = settle(); if (!q) return; if (q.lost && G.map.type === 'field' && G.map.reg === q.r) { setupPost(q.i); G.ents.forEach(label); } calc(); save(); emit('terr'); }
// 수비병이 쓰러졌다
export function postDown(b) {
  const i = b.post, d = G.s.posts[G.map.reg][i], o = d.o, my = o === 'player';
  // 남의 거점은 모두 쓰러져야 다시 나온다. 내 거점은 몇 명만 쓰러져도 채워지고, 쟁탈전 중이면 끝난 뒤에 채운다
  const f = () => { if (d.o !== o) return; if (my && G.war?.i === i) respawn.push({ t: 5, f }); else if (my ? guards(i).length < troops(d) : !guards(i).length) setupPost(i); }; respawn.push({ t: POST.back, f });
}
