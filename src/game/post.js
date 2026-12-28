// 거점: 수비병, 점령, 쟁탈전
import { G, log, emit, toast } from '../core/g.js';
import { rint, rnd, josa, dist2, R, chance } from '../core/util.js';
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
let flags = [], postCap = 0;
export const clearPosts = () => { postCap = 0; emit('cap', null); flags = []; }; // 맵을 옮길 때
const postLv = () => { const l = G.map.lv; return Math.round(l[0] + (l[1] - l[0]) * .55); };
const troopFac = o => o === 'player' ? G.s.cls : o;
const troops = d => 4 + (d.o === 'player' ? Math.min(POST.more, d.g) : 0); // 거점 수비병의 수
export function setupPost(i) {
  const m = G.map, P = m.posts[i], d = G.s.posts[m.reg][i]; flags[i]?.remove(); flags[i] = G.gfx.flag(P.x, P.z, d.o); for (const e of G.ents.filter(e => e.post === i)) removeEnt(e); const f = troopFac(d.o), L = postLv(), my = d.o === 'player';
  for (let k = 0; k < troops(d); k++) { const a = k / 4 * 6.28 + .8, [x, z] = m.near(P.x + Math.sin(a) * 3.2, P.z + Math.cos(a) * 3.2, .5), cap = k === 0; const e = mkMob(f + (cap ? 8 + (i % 3) : [0, 3, 5, 6][k % 4]), L + (cap ? 1 : 0), x, z, { post: i, still: 1, side: my ? 'P' : undefined, ...(my ? { fac: 'player', title: '방파 수비병', mul: 1.5 * (1 + POST.up * d.g) } : {}) }); e.dir = a; if (cap) e.cap = 1; }
}
export function setPost(i, o, reg = G.map.reg) { const d = G.s.posts[reg][i], old = d.o; d.o = o; d.g = 0; if (o === 'player') { step('post'); if (!G.s.gn) { G.s.gn = 1; toast('메뉴의 [인물]에서 방파 이름을 바꿀 수 있습니다', 'good'); } if (!isDemon(old)) addRep(old, -60); else log(`마교의 거점을 되찾아 ${give({ herb: 1 })}를 받았다.`, 'good'); toast(`${REGIONS[reg].n} ${POSTN[i]} 거점 점령!`, 'good'); sfx('gong'); } else if (old === 'player') toast(`${josa(FAC[o].n, '이/가')} ${REGIONS[reg].n} ${POSTN[i]} 거점을 빼앗았습니다!`, 'bad'); if (G.map.reg === reg && G.map.type === 'field') { setupPost(i); G.ents.forEach(label); } calc(); emit('terr'); }
export function updPosts(dt) {
  const m = G.map, p = G.p; let near = -1; m.posts.forEach((P, i) => { if (dist2(p.x, p.z, P.x, P.z) < 3.4) near = i; }); if (near < 0 || p.dead || G.war?.i === near) { if (postCap) { postCap = 0; emit('cap', null); } return; } const d = G.s.posts[m.reg][near]; if (d.o === 'player' || isFriendFac(d.o)) { if (postCap) { postCap = 0; emit('cap', null); } return; } const df = guards(near).length > 0; if (df) { if (postCap) { postCap = 0; emit('cap', null); } return; } postCap += dt / POST.hold; emit('cap', { t: Math.min(1, postCap), n: `${POSTN[near]} 거점 점령 중` }); if (R() < dt * 20) part(m.posts[near].x + rnd(-1, 1), .3, m.posts[near].z + rnd(-1, 1), 0, 3, 0, .8, .4, '#ffd76a', 1); if (postCap >= 1) { postCap = 0; emit('cap', null); setPost(near, 'player'); }
}
export function startWar(i, f) { // 현재 맵에서 실시간 쟁탈전
  const m = G.map, d = G.s.posts[m.reg][i], P = m.posts[i], my = d.o === 'player'; if (G.war || d.o === f) return; const a = rnd(0, 6.28), [x, z] = m.near(P.x + Math.sin(a) * 17, P.z + Math.cos(a) * 17, 3), us = [], n = 7; for (let k = 0; k < n; k++) { const [X, Z] = m.near(x, z, 2.5); us.push(mkMob(f + (k === 0 ? rint(8, 11) : rint(0, 7)), postLv(), X, Z, { side: my ? 'E' : undefined, war: 'A', goal: { x: P.x, z: P.z, r: 2.4 }, noRespawn: 1 })); }
  for (const e of G.ents) if (e.post === i) e.war = 'D'; G.war = { i, f, us, o: d.o, t: 0, hold: 0, joined: 0 }; if (my) { G.s.wr = { r: m.reg, i, f, a: us.length, d: guards(i).length, a0: us.length, d0: troops(d) }; save(); } const t = `[쟁탈전] ${josa(FAC[f].n, '이/가')} ${josa(FAC[d.o].n, '이/가')} 지키는 ${POSTN[i]} 거점을 공격한다!`; log(t, 'war'); toast(t, 'war'); sfx('horn'); emit('war', G.war); say(us[0], '깃발을 빼앗아라!');
}
export function updWar(dt) {
  const w = G.war; if (!w) return; w.t += dt; const P = G.map.posts[w.i], at = w.us.filter(alive).length, df = guards(w.i).length; if (G.s.wr) { G.s.wr.a = at; G.s.wr.d = df; } if (dist2(G.p.x, G.p.z, P.x, P.z) < 14) w.joined += dt; const end = (win, msg) => { G.war = null; G.s.wr = null; for (const e of w.us) if (alive(e)) { e.goal = null; e.war = undefined; e.home = { x: P.x, z: P.z }; if (e.side === 'E') e.side = undefined; e.life = 40; } for (const e of G.ents) if (e.post === w.i) e.war = undefined; if (w.up) setupPost(w.i); /* 싸우는 동안 산 수비 강화를 이제 적용한다 */ log(msg, 'war'); emit('war', null); if (w.joined > 5 && win) { const L = G.p.lv; const t = give({ gold: Math.round(L * L * 4 + 200), gem: 25, ...(win !== 'player' && { herb: 2 }) }); toast(`쟁탈전 공로 보상: ${t}`, 'good'); } };
  if (!at) return end(w.o, `[쟁탈전] ${josa(FAC[w.o].n, '이/가')} ${POSTN[w.i]} 거점을 지켜냈다.`); if (!df) { w.hold += dt; if (w.hold > 7) { end(isFriendFac(w.f) ? w.f : null, `[쟁탈전] ${josa(FAC[w.f].n, '이/가')} ${POSTN[w.i]} 거점을 점령했다!`); setPost(w.i, w.f); } } if (w.t > 360) end(w.o, '[쟁탈전] 공격 측이 물러갔다.');
}
// 내 거점의 쟁탈전을 끝까지 보지 않으면 그때의 형세로 결판낸다: 한쪽이 전멸했으면 그대로, 아니면 다른 지역에 있을 때 지킬 확률에 남은 병력의 비율을 곱한다
export const fallP = d => POST.lose - d.g * POST.keep; // 곁에 없을 때 빼앗길 확률
// 처음 수(a0, d0)는 떠난 때가 아니라 정원과 견주기 위한 것이다. 이 값이 없던 저장은 온전한 것으로 본다
export const holdP = (q, d) => !q.a ? 1 : !q.d ? 0 : (1 - fallP(d)) * (q.d0 ? Math.min(1, q.d / q.d0 / (q.a / q.a0)) : 1);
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
