// 맵 전환 · 거점 쟁탈 · 공성전 · 메인 루프
import { add, clear, near, place, put } from './grid.js';
import { G, on, emit, log, toast } from '../core/g.js';
import { clamp, dist2, rnd, rint, R, chance, pick, weighted, fmt, josa } from '../core/util.js';
import { genMap } from './map.js';
import { mapInfo, REGIONS, DUNGEONS, DENS, BIOME } from '../data/world.js';
import { FAC, SPECIES, isDemon } from '../data/factions.js';
import { CARD, makeItem } from '../data/items.js';
import { calc } from './stats.js';
import { mkMob, mkNpc, mkPlayer, mkAlly, updMob, removeEnt, playerLook, label, aggroPack } from './ents.js';
import { alive, guards, foe, updCombat, clearCombat, setSt, damage, heal, after } from './combat.js';
import { updPlayer, warpFx, updLoot, onKill, die, revive, inTown, goTo } from './player.js';
import { isFriend, isFriendFac, att, addRep } from './faction.js';
import { save } from './save.js';
import { trackTick } from './track.js'; import { wearTick } from './wear.js';
import { updTrial } from './tower.js';
import { step, give } from './quest.js';
import { sfx, setMood } from '../core/audio.js';
import { pillar, decal, burst, part, ring } from '../gfx/fx.js';
import { drawOverlay, say } from '../gfx/overlay.js';
import { SIEGE, POST, RESPAWN, VAULT, AUTOSAVE } from '../data/rules.js';
G.cardOf = id => CARD[id];
const respawn = []; let flags = [], postCap = 0;
export const elites = [8, 9, 10, 11];
function pickSp(fac, t, kind) { const i = kind === 2 ? 12 + rint(0, 2) : kind === 1 ? 8 + clamp(Math.floor(t * 3 + rnd(0, 1.6)), 0, 3) : clamp(Math.round(t * 6.5 + rnd(-1.6, 1.6)), 0, 7); return fac + i; }
function spawnPack(q, i, o = {}) {
  const m = G.map, lv0 = m.lv[0] + (m.lv[1] - m.lv[0]) * q.t, k = q.boss && i === 0 ? 2 : q.elite && i === 0 ? 1 : 0, [x, z] = m.near(q.x, q.z, k ? 1 : 3.4), lv = Math.max(1, Math.round(lv0 + rnd(-.8, .8) + k)); const sp = k === 2 && q.boss === 3 && m.D?.lord ? m.D.lord : k === 2 ? q.fac + (q.boss === 3 ? 14 : 12 + rint(0, q.boss === 2 ? 1 : 2)) : pickSp(q.fac, q.t, k); const e = mkMob(sp, lv, x, z, { pack: q, pi: i, ...o }); if (k === 2 && q.boss === 3) { e.lord = 1; e.hp = e.maxhp *= 1.6; e.mark = null; } (q.ms ||= [])[i] = e; return e;
}
// 우두머리 재등장 시각은 저장해 둔다: 맵을 나갔다 와도 바로 되살아나지 않는다
const bossKey = q => G.map.id + ':' + G.map.packs.indexOf(q), bossLater = (q, t) => respawn.push({ t, f: () => { const e = spawnPack(q, 0); log(`우두머리 ${josa(String(e.name), '이/가')} 나타났다!`, 'war'); } });
export function go(id, pos) {
  const s = G.s, old = G.map, hp0 = G.p && !G.p.dead ? G.p.hp : s.hp, dots = G.p && !G.p.dead ? G.p.dots : null; clearCombat(); /* removeEnt가 dead를 세우기 전에 생명력을 적어 둔다 */ for (const e of [...G.ents]) removeEnt(e); clear(); G.loot.length = 0; respawn.length = 0; G.war = null; G.back = null; if (!G.auto || old?.id !== id) G.postGoal = null; /* 귀환 부적으로 마을에 다녀와도 맡은 거점은 기억한다 */ postCap = 0; emit('cap', null); flags = []; G.siegeGoal = null; const buffs = G.p?.buffs, pp = G.p;
  const m = G.map = genMap(id); G.gfx.loadMap(m); let x, z; if (Array.isArray(pos)) [x, z] = m.near(pos[0], pos[1], .5); else { let st = m.start; if (old && pos !== 'town' && m.type === 'field' && old.type === 'dungeon') { const q = m.portals.find(q => q.to.split('_')[0] === old.D.id); if (q) st = { x: q.x, z: q.z + 3 }; } else if (old && old.type === 'dungeon' && m.type === 'dungeon' && old.floor > m.floor) { const q = m.portals.find(q => !q.up); if (q) st = { x: q.x, z: q.z + 2.5 }; } [x, z] = m.near(st.x, st.z, 1); }
  const p = mkPlayer(x, z); if (buffs) p.buffs = buffs; if (pp) p.cds = pp.cds; if (dots && m.type !== 'arena') p.dots = dots; /* 귀환해도 독은 풀릴 때까지 남는다 */ p.shield = pp?.shield || 0; calc(); p.hp = clamp(hp0, 1, p.maxhp); p.mp = clamp(pp ? pp.mp : s.mp, 0, p.maxmp); p.portalLock = 1; playerLook();
  if (s.pet) petIn(); for (const n of m.npcs) mkNpc(n); for (const q of m.packs) { q.ms = []; const w = q.boss ? (s.bt[bossKey(q)] || 0) - s.t : 0; if (w > 0) bossLater(q, w); for (let i = w > 0 ? 1 : 0; i < q.n; i++) spawnPack(q, i); } if (m.type === 'field') { m.posts.forEach((_, i) => setupPost(i)); castleFlag(); }
  attachNear(99); setMood(m.type === 'dungeon' ? 'dungeon' : m.type === 'siege' || m.type === 'arena' ? 'war' : inTown() ? 'town' : 'field'); emit('map', m); if (old) warpFx(p, 1); if (m.type !== 'siege' && m.type !== 'arena') { s.map = id; save(); }
}
export function petIn() { for (const e of G.ents.filter(e => e.pet)) removeEnt(e); const c = CARD[G.s.pet]; if (c) mkAlly(c.sp, { pet: 1, tag: 'pet', name: c.n, title: '영물', pow: .16 + c.r * .05, hpk: 1 }); }
function attachNear(lim) { let n = 0; const p = G.p; for (const e of near(p.x, p.z, 46)) if (!e.m && !e.hidden && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) < 46 && n < lim) { G.gfx.attach(e, e.spec); n++; } }
const detachFar = () => { const p = G.p; for (const e of G.ents) if (e.m && e.kind !== 'player' && e.kind !== 'gate' && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) > 70) G.gfx.detach(e); };
// ── 거점 ──
export const POSTN = ['서로군', '동로군', '중로군'];
const postLv = () => { const l = G.map.lv; return Math.round(l[0] + (l[1] - l[0]) * .55); };
const troopFac = o => o === 'player' ? G.s.cls : o;
export function setupPost(i) {
  const m = G.map, P = m.posts[i], d = G.s.posts[m.reg][i]; flags[i]?.remove(); flags[i] = G.gfx.flag(P.x, P.z, d.o); for (const e of G.ents.filter(e => e.post === i)) removeEnt(e); const f = troopFac(d.o), L = postLv(), my = d.o === 'player';
  for (let k = 0; k < 4 + (my ? Math.min(4, d.g) : 0); k++) { const a = k / 4 * 6.28 + .8, [x, z] = m.near(P.x + Math.sin(a) * 3.2, P.z + Math.cos(a) * 3.2, .5), cap = k === 0; const e = mkMob(f + (cap ? 8 + (i % 3) : [0, 3, 5, 6][k % 4]), L + (cap ? 1 : 0), x, z, { post: i, still: 1, side: my ? 'P' : undefined, ...(my ? { fac: 'player', title: '방파 수비병', mul: 1.5 } : {}) }); e.dir = a; if (cap) e.cap = 1; }
}
export function setPost(i, o, reg = G.map.reg) { const d = G.s.posts[reg][i], old = d.o; d.o = o; d.g = 0; if (o === 'player') { step('post'); if (!isDemon(old)) addRep(old, -60); else log(`마교의 거점을 되찾아 ${give({ herb: 1 })}를 받았다.`, 'good'); toast(`${REGIONS[reg].n} ${POSTN[i]} 거점 점령!`, 'good'); sfx('gong'); } if (G.map.reg === reg && G.map.type === 'field') { setupPost(i); G.ents.forEach(label); } calc(); emit('terr'); }
function updPosts(dt) {
  const m = G.map, p = G.p; let near = -1; m.posts.forEach((P, i) => { if (dist2(p.x, p.z, P.x, P.z) < 3.4) near = i; }); if (near < 0 || p.dead || G.war?.i === near) { if (postCap) { postCap = 0; emit('cap', null); } return; } const d = G.s.posts[m.reg][near]; if (d.o === 'player' || isFriendFac(d.o)) { if (postCap) { postCap = 0; emit('cap', null); } return; } const df = guards(near).length > 0; if (df) { if (postCap) { postCap = 0; emit('cap', null); } return; } postCap += dt / POST.hold; emit('cap', { t: Math.min(1, postCap), n: `${POSTN[near]} 거점 점령 중` }); if (R() < dt * 20) part(m.posts[near].x + rnd(-1, 1), .3, m.posts[near].z + rnd(-1, 1), 0, 3, 0, .8, .4, '#ffd76a', 1); if (postCap >= 1) { postCap = 0; emit('cap', null); setPost(near, 'player'); }
}
export function startWar(i, f) { // 현재 맵에서 실시간 쟁탈전
  const m = G.map, d = G.s.posts[m.reg][i], P = m.posts[i], my = d.o === 'player'; if (G.war || d.o === f) return; const a = rnd(0, 6.28), [x, z] = m.near(P.x + Math.sin(a) * 17, P.z + Math.cos(a) * 17, 3), us = [], n = 7; for (let k = 0; k < n; k++) { const [X, Z] = m.near(x, z, 2.5); us.push(mkMob(f + (k === 0 ? rint(8, 11) : rint(0, 7)), postLv(), X, Z, { side: my ? 'E' : undefined, war: 'A', goal: { x: P.x, z: P.z, r: 2.4 }, noRespawn: 1 })); }
  for (const e of G.ents) if (e.post === i) e.war = 'D'; G.war = { i, f, us, o: d.o, t: 0, hold: 0, joined: 0 }; const t = `[쟁탈전] ${josa(FAC[f].n, '이/가')} ${josa(FAC[d.o].n, '이/가')} 지키는 ${POSTN[i]} 거점을 공격한다!`; log(t, 'war'); toast(t, 'war'); sfx('horn'); emit('war', G.war); say(us[0], '깃발을 빼앗아라!');
}
function updWar(dt) {
  const w = G.war; if (!w) return; w.t += dt; const P = G.map.posts[w.i], at = w.us.filter(alive).length, df = guards(w.i).length; if (dist2(G.p.x, G.p.z, P.x, P.z) < 14) w.joined += dt; const end = (win, msg) => { G.war = null; for (const e of w.us) if (alive(e)) { e.goal = null; e.war = undefined; e.home = { x: P.x, z: P.z }; if (e.side === 'E') e.side = undefined; e.life = 40; } for (const e of G.ents) if (e.post === w.i) e.war = undefined; log(msg, 'war'); emit('war', null); if (w.joined > 5 && win) { const L = G.p.lv; const t = give({ gold: Math.round(L * L * 4 + 200), gem: 25, ...(win !== 'player' && { herb: 2 }) }); toast(`쟁탈전 공로 보상: ${t}`, 'good'); } };
  if (!at) return end(w.o, `[쟁탈전] ${josa(FAC[w.o].n, '이/가')} ${POSTN[w.i]} 거점을 지켜냈다.`); if (!df) { w.hold += dt; if (w.hold > 7) { end(isFriendFac(w.f) ? w.f : null, `[쟁탈전] ${josa(FAC[w.f].n, '이/가')} ${POSTN[w.i]} 거점을 점령했다!`); setPost(w.i, w.f); } } if (w.t > 360) end(w.o, '[쟁탈전] 공격 측이 물러갔다.');
}
// ── 천하 정세 시뮬레이션 ──
let tick = 0, evT = 70, cstT = 420;
function world(dt) {
  if ((tick += dt) >= 60) { tick -= 60; const s = G.s; s.posts.forEach((r, k) => r.forEach(p => { if (p.o === 'player') s.gold += Math.round(20 + REGIONS[k].lv[1] ** 2 * .5); })); s.castle.forEach((c, k) => { if (c.o === 'player') c.tr = Math.min(c.tr + Math.round(120 + REGIONS[k].lv[1] ** 2 * 3), (120 + REGIONS[k].lv[1] ** 2 * 3) * VAULT); }); emit('terr'); }
  if (G.over) return; if ((evT -= dt) <= 0) { evT = rnd(110, 190); const reg = G.map.type === 'field' && chance(.6) ? G.map.reg : rint(0, 7), i = rint(0, 2), R_ = REGIONS[reg], d = G.s.posts[reg][i], f = pick([...R_.loc, ...R_.dem, ...R_.dem].filter(f => f !== d.o && !(d.o === 'player' && isFriendFac(f, reg)))); /* 우호 세력은 내 거점을 노리지 않는다(되찾을 수 없으므로) */ if (!f) return; if (reg === G.map.reg && G.map.type === 'field') { if (!(d.o !== 'player' && R() < .2) && G.s.lv > 3) startWar(i, f); } else { const w = chance(d.o === 'player' ? clamp(.4 - d.g * .07, .04, .5) : .45), n = `${R_.n} ${POSTN[i]} 거점`; if (w) { if (d.o === 'player') toast(`${josa(FAC[f].n, '이/가')} ${josa(n, '을/를')} 빼앗았습니다!`, 'bad'); d.o = f; d.g = 0; calc(); emit('terr'); log(`[정세] ${josa(FAC[f].n, '이/가')} ${josa(n, '을/를')} 점령했다.`, 'war'); } else log(`[정세] ${josa(FAC[d.o].n, '이/가')} ${n}에서 ${josa(FAC[f].n, '을/를')} 물리쳤다.`, 'war'); } }
  if ((cstT -= dt) <= 0 && !G.siege && !G.trial) { cstT = rnd(600, 900); const reg = rint(0, 7), c = G.s.castle[reg], R_ = REGIONS[reg], f = pick([...R_.loc, ...R_.dem].filter(f => f !== c.o && !isFriendFac(f))); if (!f) return; if (c.o === 'player') { if (chance(.4)) emit('castleAtk', reg, f); } else if (chance(.4)) { c.o = f; log(`[공성] ${josa(FAC[f].n, '이/가')} ${josa(R_.castle, '을/를')} 함락시켰다!`, 'war'); emit('terr'); castleFlag(); } }
}
export function autoDefend(reg, f) { const c = G.s.castle[reg], pw = clamp(.35 + c.g * .06 + (G.s.lv - REGIONS[reg].lv[0]) * .02, .1, .95), w = chance(pw); if (w) log(`[공성] 수비대가 ${josa(FAC[f].n, '으로/로')}부터 ${josa(REGIONS[reg].castle, '을/를')} 지켜냈다!`, 'war'); else { c.o = f; c.g = 0; c.tr = 0; toast(`${josa(REGIONS[reg].castle, '이/가')} 함락되었습니다`, 'bad'); log(`[공성] ${josa(FAC[f].n, '이/가')} ${josa(REGIONS[reg].castle, '을/를')} 빼앗았다!`, 'war'); } calc(); emit('terr'); return w; }
let cFlag; function castleFlag() { if (G.map.type !== 'field') return; const c = G.map.castleFlag; cFlag?.remove?.(); cFlag = null; try { cFlag = G.gfx.flag(c.x, c.z, G.s.castle[G.map.reg].o, 1.25); } catch { } }
// ── 공성전 ──
export const garCost = reg => 300 + REGIONS[reg].lv[0] ** 2 * 6; // 수비 강화의 밑값(금화)
// 공성전에 드는 군량. 그 지역에 맞는 레벨에서 몇 시간 사냥해 모을 만큼이다
export const siegeNeed = (reg, sq = 0) => { const v = 3500 * REGIONS[reg].lv[1] ** 2 * (1 + sq * .35), k = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / k) * k; };
// 공성전 난이도: 수비군 능력(뒤 지역일수록 세다), 성주 생명력·공격, 증원 간격(초)과 인원
export const SGD = { mul: 2.2, hp: 3.5, atk: 1.3, n: 7 };
const sgMul = reg => SGD.mul * (1 + reg * .04 + (reg / 7) ** 2 * .9);
export const siegeLv = (reg, mode) => { const l = REGIONS[reg].lv; return mode === 'atk' ? l[1] : Math.round((l[0] + l[1]) / 2); };
export function startSiege(reg, mode, foeFac, squads = 0) {
  const s = G.s, R_ = REGIONS[reg], own = mode === 'atk' ? s.castle[reg].o : foeFac; if (mode === 'atk') { const c = siegeNeed(reg, squads); if (s.gran < c) { toast('군량이 부족합니다', 'bad'); return; } s.gran -= c; if (!isDemon(own)) addRep(own, -400); }
  save(); const back = [G.map.id[0] === 's' ? 'r' + reg : G.map.id, [G.p.x, G.p.z]]; const friends = Object.keys(FAC).filter(f => f !== 'player' && f !== own && s.rep[f] >= 500); G.siege = { reg, mode, f: own, t: SIEGE[mode], wave: 0, next: 3, squads, friends, back, cap: 0, phase: 0, kills: 0 }; go('s' + reg);
  const m = G.map, S = G.siege, C = m.cx, L = siegeLv(reg, mode), E = mode === 'atk'; const gate = (z, i) => { const o = G.gfx.mesh('gatedoor', C, z), e = { id: 9e5 + i, kind: 'gate', name: i ? '내성문' : '외성문', fac: E ? own : 'player', side: E ? 'E' : 'P', x: C, z, dir: 0, lv: L, hp: 1, rad: 1.5, atk: 0, def: 8 * L, st: 'idle', stT: 0, stD: 1, rank: 0, nameC: '#ffd0a0', obj: o }; e.maxhp = e.hp = (30 + 14 * L + 1.3 * L * L) * (E ? 44 : 34); e.m = { root: { visible: true }, height: 3.4, mesh: {}, type: 'gate', dispose() { o.removeFromParent(); }, bones: [] }; e.noAnim = 1; m.rect(C - 2, z - 1, C + 2, z + 1, 0); add(e); return e; }; S.gates = [gate(m.g1, 0), gate(m.g2, 1)];
  const D = (sp, x, z, o = {}) => { const [X, Z] = m.near(x, z, 1.2), e = mkMob(sp, L + (o.dl || 0), X, Z, { side: E ? 'E' : 'P', noRespawn: 1, still: 1, mul: E ? sgMul(reg) : 1, ...o }); if (!E) { e.fac = 'player'; e.title = '수성군'; } label(e); return e; }; const df = E ? own : s.cls, nG = E ? 0 : s.castle[reg].g;
  for (let i = 0; i < 8; i++) D(df + rint(0, 7), C + (i % 2 ? 1 : -1) * rnd(3, 13), m.g1 + (E ? -rnd(5, 13) : rnd(4, 9))); for (let i = 0; i < 4; i++) D(df + rint(1, 7), C + (i - 1.5) * 5, m.g1 + 5); D(df + 8, C, m.g1 - 8); D(df + 9, C - 6, m.g2 + 6); for (let i = 0; i < 9; i++) D(df + rint(0, 7), C + rnd(-13, 13), m.g2 + rnd(5, 18)); for (let i = 0; i < 6; i++) D(df + rint(3, 7), C + rnd(-8, 8), m.throne.z + rnd(6, 14)); D(df + 10, C - 4, m.throne.z + 6); D(df + 11, C + 4, m.throne.z + 6); if (!E) for (let i = 0; i < nG * 2; i++) D(df + rint(4, 9), C + rnd(-8, 8), m.g1 - rnd(5, 9));
  if (E) { S.lord = D(own + 14, C, m.throne.z + 1, { dl: 3 }); S.lord.hp = S.lord.maxhp *= SGD.hp; S.lord.base.atk = S.lord.atk *= SGD.atk; } else { [G.p.x, G.p.z] = m.near(C, m.g1 - 6, 2); }
  G.siegeGoal = () => { if (!E) return { x: C, z: alive(S.gates[0]) ? m.g1 - 4 : alive(S.gates[1]) ? m.g2 - 4 : m.throne.z + 5 }; const g = S.gates.find(alive); if (g) return { x: C, z: g.z + 2.6 }; return alive(S.lord) ? { x: C, z: m.throne.z + 4 } : { x: m.throne.x, z: m.throne.z, hold: 1 }; }; sfx('horn'); setMood('war'); emit('siege', S); toast(E ? `${R_.castle} 공성전 개시! 성문을 부수고 옥좌를 차지하라` : `${R_.castle} 수성전! 옥좌를 끝까지 지켜라`, 'war'); attachNear(99);
}
function waveIn(S) { const m = G.map, C = m.cx, E = S.mode === 'atk', L = siegeLv(S.reg, S.mode); S.wave++; let n, src; if (E) { n = 4 + S.squads * 2 + Math.min(4, S.friends.length); src = () => pick([G.s.cls, ...S.friends]); } else { n = 7 + S.wave * 2; src = () => S.f; } n = Math.min(n, 34 - G.ents.filter(e => e.troop && alive(e)).length); for (let i = 0; i < n; i++) { const [x, z] = m.near(C + rnd(-6, 6), m.start.z + 1, 3), f = src(), el = i === 0 && (E ? S.squads > 1 : S.wave > 1); const e = mkMob(f + (el ? rint(8, 11) : rint(0, 7)), L, x, z, { side: E ? 'P' : 'E', troop: 1, noRespawn: 1, mul: E ? 1 + S.squads * .15 : 1 + S.wave * .16 }); if (E) { e.title = f === G.s.cls ? '공성 용병' : FAC[f].n + ' 원군'; } label(e); } if (!E && S.wave === 5) { S.lord = mkMob(S.f + 14, L + 2, C, m.start.z - 1, { side: 'E', troop: 1, noRespawn: 1 }); label(S.lord); toast(`${josa(String(S.lord.name), '이/가')} 직접 나섰다!`, 'war'); } if (n > 0) log(E ? `원군 ${n}명이 도착했다!` : `적 ${S.wave}차 공세!`, 'war'); }
function updSiege(dt) {
  const S = G.siege, m = G.map; if (!S || S.done || G.over) return; S.t -= dt; const E = S.mode === 'atk'; if ((S.next -= dt) <= 0) { S.next = E ? SIEGE.aid : SIEGE.wave; if (E || S.wave < 5) waveIn(S); }
  if (E && alive(S.lord) && (S.res = (S.res ?? SIEGE.more) - dt) <= 0) { S.res = SIEGE.more; let k = 0; const z0 = alive(S.gates[1]) ? m.g2 + 4 : m.throne.z + 5; for (; k < SGD.n && G.ents.filter(e => e.side === 'E' && alive(e)).length < 40; k++) { const [x, z] = m.near(m.cx + rnd(-7, 7), alive(S.gates[0]) ? m.g1 - 6 : z0, 2), e = mkMob(S.f + (k ? rint(2, 7) : rint(8, 11)), siegeLv(S.reg, S.mode), x, z, { side: 'E', noRespawn: 1, mul: sgMul(S.reg) }); if (!alive(S.gates[0])) e.tgt = G.p; label(e); } if (k) log(`성 안에서 수비군 ${k}명이 쏟아져 나온다!`, 'war'); }
  const gA = S.gates.find(alive); for (const e of G.ents) if (e.troop && !e.tgt) { const g = gA && gA.side !== e.side ? { x: m.cx, z: gA.z + 1.9, r: 1.6 } : { x: m.throne.x, z: m.throne.z + 1, r: 2.4 }; e.goal = g; if (gA && gA.side !== e.side && dist2(e.x, e.z, g.x, g.z) < 3.6) e.tgt = gA; }
  const T = m.throne, at = E ? !G.p.dead && dist2(G.p.x, G.p.z, T.x, T.z) < 3 && !gA && !alive(S.lord) : G.ents.some(e => e.side === 'E' && alive(e) && dist2(e.x, e.z, T.x, T.z) < 3.6); const o = S.cap; S.cap = at ? S.cap + dt / (E ? SIEGE.hold : SIEGE.lose) : Math.max(0, S.cap - dt * .1); if (S.cap || o) emit('cap', S.cap ? { t: Math.min(1, S.cap), n: E ? '옥새에 이름을 새기는 중…' : '옥좌를 빼앗기고 있다!' } : null); if (at && R() < dt * 22) part(T.x + rnd(-1.5, 1.5), .5, T.z + rnd(-1.5, 1.5), 0, 3.4, 0, .9, .5, '#ffd76a', 1);
  emit('siegeTick', S); if (S.cap >= 1) endSiege(E); else if (S.t <= 0) endSiege(!E); else if (!E && S.wave >= 5 && !G.ents.some(e => e.side === 'E' && alive(e))) endSiege(true);
}
export function endSiege(win, quit) {
  const S = G.siege; if (!S || S.done) return; S.done = 1; const s = G.s, c = s.castle[S.reg], R_ = REGIONS[S.reg]; emit('cap', null); let msg = [];
  if (win) { if (S.mode === 'atk') { c.o = 'player'; c.g = 0; c.tr = 0; s.cnt.siege++; } const L = R_.lv[1]; msg.push(give({ gold: L * L * 30 + 5000, gem: S.mode === 'atk' ? 300 : 200, bwen: 1, prot: 1, herb: 5 })); sfx('gong'); G.gfx.shake(.4); for (let i = 0; i < 9; i++) after(i * .3, () => { const x = G.p.x + rnd(-7, 7), z = G.p.z + rnd(-7, 7); burst(x, 5, z, 40, pick(['gold', 'fire', 'petal', 'holy']), { sp: 7, size: 1.6, life: 1.6 }); sfx('boom'); }); } else if (S.mode === 'def') { c.o = S.f; c.g = 0; c.tr = 0; } calc(); save(); emit('siegeEnd', win, S, msg, quit); emit('terr'); emit('quest');
}
export function leaveSiege() { const S = G.siege; if (!S) return; G.siege = null; go(...S.back); G.p.dots = null; G.p.hp = G.p.maxhp; }
// ── 사건 ──
on('go', (id, pos) => go(id, pos)); on('aggro', (b, a) => { if (b.kind === 'player' || b.back || !foe(b, a) && b.side) return; if (!b.tgt || (a.kind === 'player' && R() < .3)) b.tgt = a; b.back = 0; if (!b.side) aggroPack(b, a); });
on('die', (b, a) => {
  if (b.dead) return; if (b.kind === 'player') return die(a); b.dead = true; b.hp = 0; b.tgt = null;
  if (b.kind === 'gate') { G.map.rect(b.x - 2, b.z - 2, b.x + 2, b.z + 2, 1); burst(b.x, 1.8, b.z, 90, 'earth', { sp: 9, size: 2.2, tex: 2, solid: 1, life: 1.8 }); burst(b.x, 1.8, b.z, 50, 'fire', { sp: 8, size: 1.6 }); G.gfx.shake(.45); sfx('boom'); sfx('gong'); toast(`${b.name}이 무너졌다!`, 'war'); for (const e of G.ents) if (e.tgt === b) e.tgt = null; setTimeout(() => removeEnt(b), 0); emit('siege', G.siege); return; }
  setSt(b, 'die', 1); b.st = 'die'; b.stT = 0; b.dieT = 0; if (b.immortal) { b.revT = 12; }
  const q = b.pack; if (b.kind === 'mob' && !b.noRespawn && b.side !== 'P') { if (q && b.rank === 2) { const t = b.lord ? RESPAWN.lord : RESPAWN.boss; G.s.bt[bossKey(q)] = Math.round(G.s.t + t); bossLater(q, t); } else if (q) respawn.push({ t: rnd(20, 34), f: () => spawnPack(q, b.pi) }); } if (b.post != null && b.kind === 'mob') { const i = b.post, o = G.s.posts[G.map.reg][i].o; respawn.push({ t: POST.back, f: () => { if (G.s.posts[G.map.reg][i].o === o && !guards(i).length) setupPost(i); } }); }
  if (b.kind === 'mob' && b.side !== 'P' && (a.side === 'P' || b.tgtP || dist2(b.x, b.z, G.p.x, G.p.z) < 9 && G.time - G.p.inCombat < 3)) { if (G.siege) G.siege.kills++; if (b.trial) { emit('trialDown', b); } else onKill(b); if (b.lord && G.map.type === 'dungeon' && G.map.last) { const id = G.map.D.id, first = !G.s.clears[id]; G.s.clears[id] = (G.s.clears[id] || 0) + 1; toast(`${G.map.D.n} 정복!`, 'good'); if (first) { const t = give({ gem: 200, prot: 1 }); log(`최초 정복 보상: ${t}`, 'rare'); } emit('quest'); } } if (b.rank === 2) { sfx('gong'); G.gfx.shake(.3); pillar(b.x, b.z, 1.6, '#ffb050', 1.4, 8); }
});
export function respawnHere(paid) { if (G.siege) { const m = G.map; revive(...m.near(m.cx, G.siege.mode === 'atk' ? m.start.z - 1 : m.throne.z + 8, 2)); return; } if (paid) { revive(G.p.x, G.p.z); return; } G.p.dead = false; G.p.hp = 1; go('r' + G.map.reg); revive(G.p.x, G.p.z); }
export function interact(e) { G.p.cmd = { t: 'talk', e }; G.p.path = null; }
// ── 루프 ──
let labT = 0, saveT = 0, attT = 0, moodT = 0;
export function update(dt) {
  if (G.over && (G.overT = (G.overT || 0) + dt) > 2.4) { G.paused = true; return; }
  const p = G.p; G.time += dt; G.dt = dt; G.s.t += dt; put(p); updCombat(dt); updPlayer(dt); wearTick(dt); trackTick(dt);
  for (let i = G.ents.length - 1; i >= 0; i--) { const e = G.ents[i]; if (!e || e.kind === 'player') continue; if (e.kind === 'mob' && !e.tgt && !e.dead && !e.war && !e.side && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) > 40) continue; /* 적이 수천이라, 멀리서 쉬는 적을 가장 먼저 건너뛴다 */ if (e.kind === 'npc') { e.stT += dt; if (e.corpse && R() < dt * 7) part(e.x + rnd(-.5, .5), G.map.h(e.x, e.z) + .1, e.z + rnd(-.5, .5), 0, 1.6, 0, 1.3, .22, '#ffb090', 1, { g: 0 }); continue; } if (e.dead) { if (e.kind === 'gate') continue; e.stT += dt; e.dieT += dt; if (e.immortal) { e.hidden = e.dieT > 1.5; if (e.hidden && e.m) G.gfx.detach(e); if ((e.revT -= dt) <= 0) { e.dead = false; e.hidden = false; e.hp = e.maxhp; e.st = 'idle'; place(e, ...G.map.near(p.x, p.z, 2)); } continue; } if (e.dieT > 1.7) e.fade = Math.max(0, 1 - (e.dieT - 1.7) * 2); if (e.dieT > 2.2) removeEnt(e); continue; } if (e.kind === 'gate') continue; put(e); updMob(e, dt); }
  updLoot(dt); for (let i = respawn.length - 1; i >= 0; i--) if ((respawn[i].t -= dt) <= 0) respawn.splice(i, 1)[0].f(); if (G.map.type === 'field') { updPosts(dt); updWar(dt); } updSiege(dt); updTrial(dt); world(dt);
  if ((attT -= dt) <= 0) { attT = .1; attachNear(3); } if ((labT -= dt) <= 0) { labT = 1; detachFar(); for (const e of G.ents) if (e.kind !== 'player') label(e); } if ((saveT += dt) > AUTOSAVE) { saveT = 0; save(); } if ((moodT -= dt) <= 0) { moodT = 2; if (!G.siege && !G.trial) setMood(G.map.type === 'dungeon' ? 'dungeon' : G.war && dist2(p.x, p.z, G.map.posts[G.war.i].x, G.map.posts[G.war.i].z) < 20 ? 'war' : inTown() ? 'town' : 'field'); }
  if (!p.dead) { let hit = false; for (const q of G.map.portals) if (dist2(p.x, p.z, q.x, q.z) < 1.15) { hit = true; const c = p.cmd, want = c ? c.t === 'move' && (c.portal === q || !G.auto && (!p.path?.length || dist2(...p.path.at(-1), q.x, q.z) < 1.8)) : !G.auto; if (!want) { if (c) p.portalLock = 1; } else if (!p.portalLock) { // 유해나 적에게 가다 스친 출입구로는 넘어가지 않는다
      sfx('port'); emit('fade'); go(q.to); return; } } if (!hit) p.portalLock = 0; }
}
let lastT = 0; export function loop(t) { requestAnimationFrame(loop); const raw = (t - lastT) / 1000; lastT = t; if (!G.p || !G.map) return; let dt = Math.min(raw, .1) * G.speed; if (!G.paused) { while (dt > 0) { const d = Math.min(dt, .05); update(d); dt -= d; } } G.gfx.update(Math.min(raw, .05)); drawOverlay(Math.min(raw, .05)); emit('frame', raw); }
