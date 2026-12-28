// 공성전: 신청, 성문과 옥좌, 원군과 증원, 결과. 화면은 w-realm.js에 있다
import WAR from '../config/war.js';
import FOE from '../config/foe.js';
import { G, log, emit, toast } from '../core/g.js';
import { fmt, rint, rnd, josa, dist2, R, pick, curve, square } from '../core/util.js';
import { setMood, sfx } from '../core/audio.js';
import { isDemon, FAC } from '../data/factions.js';
import { REGIONS } from '../data/world.js';
import { SIEGE, REP, AID } from '../data/rules.js';
import { part, burst } from '../gfx/fx.js';
import { mkMob, label } from './ents.js';
import { alive, after } from './combat.js';
import { add } from './grid.js';
import { calc } from './stats.js';
import { save } from './save.js';
import { give } from './quest.js';
import { addRep } from './faction.js';
import { go, attachNear } from './travel.js';
import { autoDefend } from './realm.js';
export const garCost = reg => square(WAR.garrison, REGIONS[reg].lv[0]); // 수비 강화의 밑값(금화)
// 공성전에 드는 군량. 그 지역에 맞는 레벨에서 몇 시간 사냥해 모을 만큼이다
export const siegeNeed = (reg, sq = 0) => { const v = WAR.need.k * REGIONS[reg].lv[1] ** 2 * (1 + sq * WAR.need.squad), k = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / k) * k; };
// 공성전 난이도: 수비군 능력(뒤 지역일수록 세다), 성주 생명력·공격, 증원 간격(초)과 인원
export const SGD = WAR.guard;
const sgMul = (reg, k = REGIONS[reg].tier) => SGD.mul * (1 + k * SGD.tier + (k / 7) ** 2 * SGD.late);
export const siegeLv = (reg, mode) => { const l = REGIONS[reg].lv; return mode === 'atk' ? l[1] : Math.round((l[0] + l[1]) / 2); };
export function startSiege(reg, mode, foeFac, squads = 0) {
  const s = G.s, R_ = REGIONS[reg], own = mode === 'atk' ? s.castle[reg].o : foeFac; let cost = 0; if (mode === 'atk') { const c = siegeNeed(reg, squads); if (s.gran < c) { toast('군량이 부족합니다', 'bad'); return; } s.gran -= cost = c; if (!isDemon(own)) addRep(own, -REP.siege); }
  s.sg = { m: mode, r: reg, f: own, g: cost }; /* 도중에 게임이 닫히면 settleSiege가 마무리한다 */ save(); const back = [G.map.id[0] === 's' ? 'r' + reg : G.map.id, [G.p.x, G.p.z]]; const friends = Object.keys(FAC).filter(f => f !== 'player' && f !== own && s.rep[f] >= REP.friend); G.siege = { reg, mode, f: own, t: SIEGE[mode], wave: 0, next: 3, squads, friends, back, cap: 0, phase: 0, kills: 0 }; go('s' + reg);
  const m = G.map, S = G.siege, C = m.cx, L = siegeLv(reg, mode), E = mode === 'atk'; const gate = (z, i) => { const o = G.gfx.mesh('gatedoor', C, z), e = { id: 9e5 + i, kind: 'gate', name: i ? '내성문' : '외성문', fac: E ? own : 'player', side: E ? 'E' : 'P', x: C, z, dir: 0, lv: L, hp: 1, rad: 1.5, atk: 0, def: FOE.def * L, st: 'idle', stT: 0, stD: 1, rank: 0, nameC: '#ffd0a0', obj: o }; e.maxhp = e.hp = curve(FOE.hp, L) * WAR.gate[mode]; e.m = { root: { visible: true }, height: 3.4, mesh: {}, type: 'gate', dispose() { o.removeFromParent(); }, bones: [] }; e.noAnim = 1; m.rect(C - 2, z - 1, C + 2, z + 1, 0); add(e); return e; }; S.gates = [gate(m.g1, 0), gate(m.g2, 1)];
  const D = (sp, x, z, o = {}) => { const [X, Z] = m.near(x, z, 1.2), e = mkMob(sp, L + (o.dl || 0), X, Z, { side: E ? 'E' : 'P', noRespawn: 1, still: 1, mul: E ? sgMul(reg) : 1, ...o }); if (!E) { e.fac = 'player'; e.title = '수성군'; } label(e); return e; }; const df = E ? own : s.cls, nG = E ? 0 : s.castle[reg].g;
  for (let i = 0; i < 8; i++) D(df + rint(0, 7), C + (i % 2 ? 1 : -1) * rnd(3, 13), m.g1 + (E ? -rnd(5, 13) : rnd(4, 9))); for (let i = 0; i < 4; i++) D(df + rint(1, 7), C + (i - 1.5) * 5, m.g1 + 5); D(df + 8, C, m.g1 - 8); D(df + 9, C - 6, m.g2 + 6); for (let i = 0; i < 9; i++) D(df + rint(0, 7), C + rnd(-13, 13), m.g2 + rnd(5, 18)); for (let i = 0; i < 6; i++) D(df + rint(3, 7), C + rnd(-8, 8), m.throne.z + rnd(6, 14)); D(df + 10, C - 4, m.throne.z + 6); D(df + 11, C + 4, m.throne.z + 6); if (!E) for (let i = 0; i < nG * 2; i++) D(df + rint(4, 9), C + rnd(-8, 8), m.g1 - rnd(5, 9));
  if (E) { S.lord = D(own + 14, C, m.throne.z + 1, { dl: SGD.lordLv }); S.lord.hp = S.lord.maxhp *= SGD.hp; S.lord.base.atk = S.lord.atk *= SGD.atk; } else { [G.p.x, G.p.z] = m.near(C, m.g1 - 6, 2); }
  G.siegeGoal = () => { if (!E) return { x: C, z: alive(S.gates[0]) ? m.g1 - 4 : alive(S.gates[1]) ? m.g2 - 4 : m.throne.z + 5 }; const g = S.gates.find(alive); if (g) return { x: C, z: g.z + 2.6 }; return alive(S.lord) ? { x: C, z: m.throne.z + 4 } : { x: m.throne.x, z: m.throne.z, hold: 1 }; }; sfx('horn'); setMood('war'); emit('siege', S); toast(E ? `${R_.castle} 공성전 개시! 성문을 부수고 옥좌를 차지하라` : `${R_.castle} 수성전! 옥좌를 끝까지 지켜라`, 'war'); attachNear(99);
}
function waveIn(S) { const m = G.map, C = m.cx, E = S.mode === 'atk', L = siegeLv(S.reg, S.mode); S.wave++; let n, src; if (E) { n = AID.n + S.squads * AID.squad + Math.min(AID.friends, S.friends.length); src = () => pick([G.s.cls, ...S.friends]); } else { n = WAR.wave.n + S.wave * WAR.wave.more; src = () => S.f; } n = Math.min(n, 34 - G.ents.filter(e => e.troop && alive(e)).length); for (let i = 0; i < n; i++) { const [x, z] = m.near(C + rnd(-6, 6), m.start.z + 1, 3), f = src(), el = i === 0 && (E ? S.squads > 1 : S.wave > 1); const e = mkMob(f + (el ? rint(8, 11) : rint(0, 7)), L, x, z, { side: E ? 'P' : 'E', troop: 1, noRespawn: 1, mul: E ? 1 + S.squads * AID.up : 1 + S.wave * WAR.wave.up }); if (E) { e.title = f === G.s.cls ? '공성 용병' : FAC[f].n + ' 원군'; } label(e); } if (!E && S.wave === WAR.wave.last) { S.lord = mkMob(S.f + 14, L + 2, C, m.start.z - 1, { side: 'E', troop: 1, noRespawn: 1 }); label(S.lord); toast(`${josa(String(S.lord.name), '이/가')} 직접 나섰다!`, 'war'); } if (n > 0) log(E ? `원군 ${n}명이 도착했다!` : `적 ${S.wave}차 공세!`, 'war'); }
export function updSiege(dt) {
  const S = G.siege, m = G.map; if (!S || S.done || G.over) return; S.t -= dt; const E = S.mode === 'atk'; if ((S.next -= dt) <= 0) { S.next = E ? SIEGE.aid : SIEGE.wave; if (E || S.wave < WAR.wave.last) waveIn(S); }
  if (E && alive(S.lord) && (S.res = (S.res ?? SIEGE.more) - dt) <= 0) { S.res = SIEGE.more; let k = 0; const z0 = alive(S.gates[1]) ? m.g2 + 4 : m.throne.z + 5; for (; k < SGD.n && G.ents.filter(e => e.side === 'E' && alive(e)).length < 40; k++) { const [x, z] = m.near(m.cx + rnd(-7, 7), alive(S.gates[0]) ? m.g1 - 6 : z0, 2), e = mkMob(S.f + (k ? rint(2, 7) : rint(8, 11)), siegeLv(S.reg, S.mode), x, z, { side: 'E', noRespawn: 1, mul: sgMul(S.reg) }); if (!alive(S.gates[0])) e.tgt = G.p; label(e); } if (k) log(`성 안에서 수비군 ${k}명이 쏟아져 나온다!`, 'war'); }
  const gA = S.gates.find(alive); for (const e of G.ents) if (e.troop && !e.tgt) { const g = gA && gA.side !== e.side ? { x: m.cx, z: gA.z + 1.9, r: 1.6 } : { x: m.throne.x, z: m.throne.z + 1, r: 2.4 }; e.goal = g; if (gA && gA.side !== e.side && dist2(e.x, e.z, g.x, g.z) < 3.6) e.tgt = gA; }
  const T = m.throne, at = E ? !G.p.dead && dist2(G.p.x, G.p.z, T.x, T.z) < 3 && !gA && !alive(S.lord) : G.ents.some(e => e.side === 'E' && alive(e) && dist2(e.x, e.z, T.x, T.z) < 3.6); const o = S.cap; S.cap = at ? S.cap + dt / (E ? SIEGE.hold : SIEGE.lose) : Math.max(0, S.cap - dt * .1); if (S.cap || o) emit('cap', S.cap ? { t: Math.min(1, S.cap), n: E ? '옥새에 이름을 새기는 중…' : '옥좌를 빼앗기고 있다!' } : null); if (at && R() < dt * 22) part(T.x + rnd(-1.5, 1.5), .5, T.z + rnd(-1.5, 1.5), 0, 3.4, 0, .9, .5, '#ffd76a', 1);
  emit('siegeTick', S); if (S.cap >= 1) endSiege(E); else if (S.t <= 0) endSiege(!E); else if (!E && S.wave >= WAR.wave.last && !G.ents.some(e => e.side === 'E' && alive(e))) endSiege(true);
}
export function endSiege(win, quit) {
  const S = G.siege; if (!S || S.done) return; S.done = 1; G.s.sg = null; const s = G.s, c = s.castle[S.reg], R_ = REGIONS[S.reg]; emit('cap', null); let msg = [];
  if (win) { if (S.mode === 'atk') { c.o = 'player'; c.g = 0; c.tr = 0; s.cnt.siege++; } const { gold, gem, ...etc } = WAR.win; msg.push(give({ gold: square(gold, R_.lv[1]), gem: gem[S.mode], ...etc })); sfx('gong'); G.gfx.shake(.4); for (let i = 0; i < 9; i++) after(i * .3, () => { const x = G.p.x + rnd(-7, 7), z = G.p.z + rnd(-7, 7); burst(x, 5, z, 40, pick(['gold', 'fire', 'petal', 'holy']), { sp: 7, size: 1.6, life: 1.6 }); sfx('boom'); }); } else if (S.mode === 'def') { c.o = S.f; c.g = 0; c.tr = 0; } calc(); save(); emit('siegeEnd', win, S, msg, quit); emit('terr'); emit('quest');
}
// 공성전 도중에 닫힌 게임을 다시 열었을 때: 공격이면 군량을 돌려주고, 수비면 수비대가 결판낸다
export function settleSiege() {
  const s = G.s, q = s.sg; if (!q) return; s.sg = null; const n = REGIONS[q.r].castle; let t;
  if (q.m === 'atk') { s.gran += q.g; t = `공성전이 중단되어 군량 ${josa(fmt(q.g), '을/를')} 돌려받았습니다`; }
  else if (s.castle[q.r].o !== 'player') return; else if (autoDefend(q.r, q.f)) t = `자리를 비운 사이 수비대가 ${josa(n, '을/를')} 지켜냈습니다`; else return; // 빼앗긴 것은 autoDefend가 알린다
  toast(t, 'good'); log(t, 'good');
}
export function leaveSiege() { const S = G.siege; if (!S) return; G.siege = null; go(...S.back); G.p.dots = null; G.p.hp = G.p.maxhp; }
