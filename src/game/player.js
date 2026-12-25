// 플레이어 조작 · 성장 · 전리품. 자동 사냥은 hunt.js와 auto.js에 있다
import { place } from './grid.js'; import { setAuto, dropSpot, forget } from './auto.js'; import { autoPot, watchdog, autoSkill, autoHunt, autoTarget, turnTo, leavePost, postFar, SIGHT } from './hunt.js';
import { G, on, emit, log, toast } from '../core/g.js';
import { dist, dist2, rnd, rint, R, chance, TAU, fmt, josa } from '../core/util.js';
import { CLASSES, SK, skillsOf, SECT_REQ } from '../data/skills.js';
import { FAC, isDemon } from '../data/factions.js';
import { ST, HEALS, RAR, makeItem, rollRarity, rollStack, itemPrice, itemScore } from '../data/items.js';
import { MAXLV, xpNeed, mobXp } from '../data/world.js';
import { calc } from './stats.js';
import { haven, alive, foe, damage, heal, setSt, stunned, shoot, updStatus, buff, cast, after } from './combat.js';
import { stepTo, glide, spdOf, mkAlly, playerLook } from './ents.js';
import { killRep, maxSects, leave } from './faction.js';
import { slash, decal, levelUpFx, pillar, burst, part, ring } from '../gfx/fx.js';
import { num } from '../gfx/overlay.js';
import { sfx } from '../core/audio.js';
import { save, mine } from './save.js'; 
import { perish } from './corpse.js';
import { SLOW, POTCD, REWARD, HERB, GEAR } from './tempo.js';
import { pickProf, attackers } from './prof.js';
import { DEATHXP } from '../data/rules.js';
const CEL = { paeng: 'gold', dang: 'poison', jegal: 'fire', namgung: 'sword', moyong: 'nature' }, CSH = { dang: 'dagger', jegal: 'orb', moyong: 'orb' };
export const ranged = () => ['dang', 'jegal', 'moyong'].includes(G.s.cls) && !G.p.buffs.form;
export const atkRange = () => ranged() ? G.d.range : 2;
function basic(p, t) {
  const cls = G.s.cls, el = CEL[cls], iv = CLASSES[cls].as * SLOW / G.d.aspd, D = Math.min(.55, iv * .8); p.dir = Math.atan2(t.x - p.x, t.z - p.z); p.atkCd = iv; p.m.combo = (p.m.combo || 0) + 1; const cb = p.m.combo; setSt(p, 'atk', D); p.inCombat = G.time; sfx('swing');
  after(D * .42, () => { if (!alive(p) || !alive(t)) return; if (ranged()) shoot(p, { dir: Math.atan2(t.x - p.x, t.z - p.z), shape: CSH[cls], el, spd: 18, range: G.d.range + 4, homing: 1, tgt: t, only: 1, onHit: e => { damage(p, e, 1, { el }); sfx('hit'); if (cls === 'dang' && R() < .2) burst(e.x, G.map.h(e.x, e.z) + 1, e.z, 5, 'poison'); } }); else if (dist(p, t) < 3.4 + t.rad) { slash(p.x, G.map.h(p.x, p.z) + .95, p.z, p.dir, 2.1, 2.1, el, { flip: cb % 3 === 1, roll: cb % 3 === 2 ? 1.2 : rnd(-.5, .5), dur: Math.min(.28, D) }); damage(p, t, 1, { el }); sfx('hit'); } });
}
export function useItem(k, quiet) {
  const s = G.s, p = G.p, it = ST[k]; if (!s.bag[k] || !alive(p)) return false; if (p.cds['i' + k] > 0) return false;
  if (it.heal) { if (p.hp >= p.maxhp) return false; heal(p, p.maxhp * it.heal[0] + it.heal[1]); HEALS.forEach(h => p.cds['i' + h] = POTCD); part(p.x, G.map.h(p.x, p.z) + 1, p.z, 0, 1, 0, .5, .8, '#ff8a70', 1); }
  else if (it.mana) { p.mp = Math.min(p.maxmp, p.mp + p.maxmp * it.mana); num(p, '+' + fmt(p.maxmp * it.mana), 'mana'); p.cds['i' + k] = POTCD; }
  else if (it.buff) { buff(p, k, it.buff, it.dur, { n: it.n, h: it.h, c: it.c }); ring(p.x, p.z, 1.6, it.c); num(p, it.n, 'name'); sfx('buff'); }
  else if (k === 'ret') { if (G.siege || G.trial) { toast('여기서는 사용할 수 없습니다', 'bad'); return false; } s.bag[k]--; emit('used', k); emit('go', 'r' + G.map.reg, 'town'); return true; }
  else if (k === 'tele') { if (G.siege || G.trial) { toast('여기서는 사용할 수 없습니다', 'bad'); return false; } warp(...G.map.random(20, p.x, p.z, 60)); }
  else if (k === 'manual') { s.sp++; toast('무공 점수 +1', 'good'); } else return false;
  s.bag[k]--; emit('bag'); emit('used', k); return true;
}
export const inTown = () => { const t = G.map.town; return !!t && dist2(G.p.x, G.p.z, t.x, t.z) < t.r; };
export function goTo(x, z, then) { const p = G.p; p.path = G.map.path(p.x, p.z, x, z, 9000); p.cmd = { t: 'move', then }; }
// ── 순간이동(축지) ── 기를 모은 뒤 떠난다. 떠난 자리와 도착한 자리에 빛기둥이 선다
export function warpFx(p, in_) { const y = G.map.h(p.x, p.z); pillar(p.x, p.z, in_ ? 1.5 : 1, '#8fd0ff', in_ ? 1.1 : .7, 9); ring(p.x, p.z, in_ ? 3.4 : 2, '#c8ecff', .7); burst(p.x, y + 1, p.z, in_ ? 34 : 20, ['#ffffff', '#8fd0ff', '#5a90ff'], { sp: in_ ? 5 : 3, up: 2, g: 0 }); if (in_) { sfx('port'); emit('warp'); } }
export function warp(x, z, then, wait = .35) { const p = G.p; if (p.dead) return; p.warp = { x, z, t: wait, then }; p.cmd = null; p.path = null; p.target = null; setSt(p, 'cast', wait); warpFx(p); if (wait > 1) decal('bagua', p.x, p.z, 1.9, '#8fd0ff', wait, { spin: 4, follow: p }); num(p, '순간이동', 'warp'); }
function arrive(p) { p.trek = 0; const w = p.warp; p.warp = null; place(p, w.x, w.z); p.autoT = .5; p.wd = null; for (const e of G.ents) if (e.kind === 'ally') { place(e, ...G.map.near(p.x, p.z, 2)); e.path = null; e.tgt = null; } else if (e.tgt === p && dist(e, p) > 20) { e.tgt = null; if (!e.side && !e.war) e.back = 1; } warpFx(p, 1); w.then?.(); }
// 가고 싶은 곳으로: 들판과 던전은 순간이동, 공성전과 비무대는 걸어서
export function travelTo(x, z, then) { forget(); if (G.siege || G.trial) { goTo(x, z, then); return true; } const hot = G.time - (G.p.hurtT ?? -9) < 3; warp(x, z, then, hot ? 1.5 : .35); return true; }
function chase(p, e, r, dt) { const d = dist(p, e) - e.rad; if (d <= r && !(e.kind === 'mob' && haven(p) && !haven(e)) && (r < 3 || G.map.type !== 'dungeon' || G.map.los(p.x, p.z, e.x, e.z))) { p.path = null; return true; } if (!p.path || (p.rp -= dt) <= 0) { p.path = G.map.path(p.x, p.z, e.x, e.z, 5000); p.rp = .55; } walk(p, dt); return false; }
function walk(p, dt) { let left = dt; while (p.path?.length) { const n = p.path[0]; if (stepTo(p, n[0], n[1], left)) { p.path.shift(); if (!p.path.length) return true; } if (p.stuck > .5) { p.stuck = 0; p.path = null; return true; } return false; } return true; }
export function updPlayer(dt) {
  const p = G.p, s = G.s, d = G.d; p.stT += dt; if (p.dead) return; updStatus(p, dt); if (p.dead) return; for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] -= dt; if (p.lock > 0) p.lock -= dt; if (p.atkCd > 0) p.atkCd -= dt;
  const calm = G.time - p.inCombat > 4, town = inTown(); p.safe = town; const sick = p.dots && Object.keys(p.dots).length; /* 중독·화상·출혈이 풀릴 때까지는 마을에서도 쉬지 못한다 */ p.hp = Math.min(p.maxhp, p.hp + p.maxhp * (d.hpreg + (sick ? 0 : (calm ? .02 : 0) + (town ? .06 : 0))) * dt); p.mp = Math.min(p.maxmp, p.mp + (d.mpreg * (calm ? 2 : 1) + p.maxmp * (d.mpregp + (town ? .06 : 0))) * dt);
  if ((p.potT = (p.potT || 0) - dt) <= 0) { p.potT = .3; pickProf(p); autoPot(p); if (G.p !== p) return; } if (p.warp && (p.warp.t -= dt) <= 0) arrive(p); if (p.warp) return; if (stunned(p)) return; const busy = (p.st === 'atk' || p.st === 'cast') && p.stT < p.stD;
  const J = G.input; if (J && (J.x || J.y) && !(p.lock > 0)) { const l = Math.min(1, Math.hypot(J.x, J.y)), a = Math.atan2(J.x + J.y, J.y - J.x); if (l > .15) { leavePost(p); dropSpot(); p.trek = 0; p.cmd = null; p.path = null; p.manual = G.time; if (busy) p.st = 'idle'; const q = spdOf(p) * (.4 + .6 * l) * dt; p.dir = a; if (p.st !== 'run') setSt(p, 'run'); if (!(p.cc?.root > 0)) glide(p, a, q); return; } }
  if (G.auto && !inTown()) watchdog(p, dt); if (busy) return; if (p.st !== 'idle' && p.st !== 'run') setSt(p, 'idle'); const c = p.cmd;
  if (c) {
    if (c.t === 'move') { if (c.roam && G.auto && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .3; if (autoTarget(p, SIGHT)) { p.cmd = null; p.path = null; p.autoT = 0; return; } } if (G.auto && !G.siege && G.postGoal == null && attackers(p).length) { p.cmd = null; p.path = null; return; } if (walk(p, dt)) { p.cmd = null; setSt(p, 'idle'); c.then?.(); } return; }
    if (c.t === 'talk') { if (dist(p, c.e) < 2.6) { p.cmd = null; p.path = null; p.dir = Math.atan2(c.e.x - p.x, c.e.z - p.z); c.e.dir = p.dir + Math.PI; setSt(p, 'idle'); emit('talk', c.e); } else chase(p, c.e, 1.9, dt); return; }
    if (c.t === 'skill') { if (!alive(c.e)) { p.cmd = null; return; } const k = SK[c.id]; if (chase(p, c.e, Math.max(1.6, (k.r || 2)), dt)) { p.cmd = { t: 'atk', e: c.e }; p.target = c.e; cast(c.id, { auto: 1 }); } return; }
    if (c.t === 'atk') { const t = c.e; if (!alive(t) || !foe(p, t) || (G.auto && (t.back || (!c.man && postFar(t))))) { p.cmd = null; if (p.target === t) p.target = null; setSt(p, 'idle'); return; } p.target = t; if (G.auto && !c.man && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .4; const n = turnTo(p, t); if (n) { p.cmd = { t: 'atk', e: n }; p.path = null; return; } } if ((G.auto || c.sk) && autoSkill(p, t)) return; if (chase(p, t, atkRange(), dt)) { if (p.atkCd <= 0) basic(p, t); else if (p.st === 'run') setSt(p, 'idle'); } return; }
  }
  if (G.auto && G.time - (p.manual || 0) > .6) autoHunt(p, dt); else if (p.st === 'run') setSt(p, 'idle');
}
// ── 성장 ──
export function gainXp(v) { const s = G.s; if (s.lv >= MAXLV) return; v *= G.d.xp; s.xp += v; let up = 0; while (s.lv < MAXLV && s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++; s.pts += 3; s.sp++; } if (up) { learnClass(); if (s.set.autoStat !== false) recommend(); calc(); G.p.hp = G.p.maxhp; G.p.mp = G.p.maxmp; levelUpFx(G.p); sfx('level'); log(`레벨이 ${josa(String(s.lv), '이/가')} 되었다!`, 'good'); emit('level', s.lv); save(); } emit('xp'); }
export function recommend() { const s = G.s, C = CLASSES[s.cls], sub = { paeng: 'con', dang: 'int', jegal: 'wis', namgung: 'wis', moyong: 'cha' }[s.cls]; let i = s.lv; while (s.pts > 0) { s.pts--; const o = i++ % 5; s.st[o < 3 ? C.main : o === 3 ? 'con' : sub]++; } }
export function learnClass() { const s = G.s; for (const k of skillsOf(s.cls)) if (s.lv >= k.req && !s.sk[k.id]) { s.sk[k.id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') { const i = s.bar.indexOf(null); if (i >= 0) s.bar[i] = k.id; } log(`새로운 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 깨우쳤다!`, 'good'); toast(`무공 습득 — ${k.n}`, 'good'); } }
export const sectCost = i => [800, 4000, 20000, 80000, 300000, 1200000][i];
export { maxSects };
export function learnSect(id) { const s = G.s, k = SK[id], f = k.own; if (s.sk[id]) return '이미 익힌 무공입니다'; if (!s.sects.includes(f) && s.sects.length >= maxSects()) return `문파는 최대 ${maxSects()}개까지만 익힐 수 있습니다`; if (s.rep[f] < SECT_REQ[k.i]) return `평판 ${SECT_REQ[k.i]} 이상이 필요합니다`; if (s.gold < sectCost(k.i)) return '금화가 부족합니다'; if (k.i && !s.sk[`${f}_${k.i - 1}`]) return '앞 단계 무공을 먼저 익혀야 합니다'; s.gold -= sectCost(k.i); if (!s.sects.includes(f)) s.sects.push(f); s.sk[id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') { const i = s.bar.indexOf(null); if (i >= 0) s.bar[i] = id; } calc(); sfx('rare'); log(`${FAC[f].n}의 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 전수받았다!`, 'good'); emit('sect'); return null; }
export function quitSect(f) { const s = G.s; leave(f); s.rep[f] = Math.min(s.rep[f], 0) - 600; }
// ── 전리품 ──
export const INVMAX = 150;
// 가방이 가득 차면 가장 쓸모없는 것을 팔아 자리를 만든다(잠금·강화·영웅 이상·더 좋은 장비는 제외)
let fullT = -99; function overflow(it) {
  const s = G.s, junk = s.inv.filter(i => i.r < 3 && !i.lock && !i.e && !betterThan(i)).sort((a, b) => a.r - b.r || itemPrice(a) - itemPrice(b))[0], better = it.r >= 3 || betterThan(it) || junk && (it.r > junk.r || it.r === junk.r && itemPrice(it) > itemPrice(junk));
  const out = better && junk ? junk : it; if (G.time - fullT > 60) { fullT = G.time; toast('가방이 가득 차 낮은 장비부터 버립니다. 마을에서 정리하세요', 'bad'); }
  if (out !== it) { s.inv = s.inv.filter(i => i !== out); s.inv.push(it); it.nw = 1; if (it.r >= 3) emit('rareitem', it); } else if (it.r >= 3) log(`가방에 자리가 없어 ${josa(String(it.n), '을/를')} 버렸습니다`, 'bad'); emit('bag'); return true;
}
export function addItem(it, quiet) { const s = G.s; if (s.inv.length >= INVMAX && !quiet) return overflow(it); if (s.inv.length >= INVMAX) { toast('가방이 가득 찼습니다', 'bad'); return false; } s.inv.push(it); it.nw = 1; if (it.r >= 3) { emit('rareitem', it); } emit('bag'); return true; }
export const canEquip = it => it.k !== 'weapon' || it.wt === CLASSES[G.s.cls].wt;
export function betterThan(it) { if (!canEquip(it)) return false; const s = G.s, sl = it.k === 'ring' ? ['ring', 'ring2'] : [it.k]; return sl.some(k => !s.eq[k] || itemScore(it) > itemScore(s.eq[k])); }
export function equip(it) { const s = G.s; if (!canEquip(it)) { toast('다른 세가의 무기입니다', 'bad'); return; } let k = it.k; if (k === 'ring') k = !s.eq.ring ? 'ring' : !s.eq.ring2 ? 'ring2' : itemScore(s.eq.ring) <= itemScore(s.eq.ring2) ? 'ring' : 'ring2'; const o = s.eq[k]; s.inv = s.inv.filter(x => x !== it); if (o) s.inv.push(o); s.eq[k] = it; it.nw = 0; calc(); playerLook(); emit('bag'); emit('quest'); sfx('ui'); }
export function unequip(k) { const s = G.s; if (!s.eq[k]) return; if (s.inv.length >= INVMAX) { toast('가방이 가득 차 벗을 수 없습니다', 'bad'); return; } s.inv.push(s.eq[k]); s.eq[k] = null; calc(); playerLook(); emit('bag'); }
export function equipBest() { let n = 0; for (const it of [...G.s.inv].sort((a, b) => itemScore(b) - itemScore(a))) if (betterThan(it)) { equip(it); n++; } toast(n ? `더 좋은 장비 ${n}개를 착용했습니다` : '이미 최선의 장비입니다', n ? 'good' : ''); }
function drop(x, z, o) { const a = R() * TAU, r = rnd(.4, 1.3); const [X, Z] = G.map.ok(x + Math.cos(a) * r, z + Math.sin(a) * r) ? [x + Math.cos(a) * r, z + Math.sin(a) * r] : [x, z]; G.loot.push({ x: X, z: Z, t: 0, ...o }); }
export function dropLoot(e) {
  const s = G.s, L = e.lv, d = G.d, k = e.rank; const Q = d.drop * REWARD[k], cnt = v => Math.floor(v) + (chance(v % 1) ? 1 : 0), g = Math.round((4 + L * 2.2 + L * L * .09) * [1, 6, 40][k] * REWARD[k] * rnd(.7, 1.3) * d.gold); drop(e.x, e.z, { gold: g, c: '#ffd860', name: '' });
  const n = cnt((k === 2 ? rint(3, 4) : [.055, .42][k] * Q) * GEAR); for (let i = 0; i < n; i++) { const it = makeItem(L, rollRarity(k), chance(.5) ? { wt: CLASSES[s.cls].wt } : {}); drop(e.x, e.z, { item: it, c: RAR[it.r].c, name: it.n, r: it.r }); }
  const m = k === 2 ? 6 : k === 1 ? 5 : cnt(.13 * Q); for (let i = 0; i < m; i++) { const [q, c] = rollStack(k); drop(e.x, e.z, { st: q, n: c, c: ST[q].c, name: ST[q].n }); }
  if (isDemon(e.fac) && chance(HERB[k])) drop(e.x, e.z, { st: 'herb', n: 1, c: ST.herb.c, name: ST.herb.n });
  const gm = k === 2 ? rint(28, 54) : k === 1 ? rint(4, 9) : 0; if (gm) drop(e.x, e.z, { gem: gm, c: '#7ff0ff', name: `원보 ${gm}` });
}
let accT = 0; export function updLoot(dt) { const p = G.p; if ((accT += dt) > .7) { accT = 0; if (G.xpA) num(p, `+${fmt(G.xpA)} 경험`, 'xp'); if (G.gdA) num(p, `+${fmt(G.gdA)}냥`, 'gold'); G.xpA = G.gdA = 0; } for (let i = G.loot.length - 1; i >= 0; i--) { const l = G.loot[i]; l.t += dt; const d = dist2(l.x, l.z, p.x, p.z); if (R() < dt * (l.item ? 5 + l.r * 3 : 2)) part(l.x + rnd(-.15, .15), G.map.h(l.x, l.z) + .15, l.z + rnd(-.15, .15), 0, l.item ? 1.6 + l.r * .4 : .8, 0, .8, l.item ? .2 + l.r * .05 : .14, l.c, 1, { g: 0, drag: .2 }); part(l.x, G.map.h(l.x, l.z) + .22 + Math.abs(Math.sin(l.t * 6)) * Math.max(0, .6 - l.t), l.z, 0, 0, 0, .06, l.item ? .8 : .5, l.c, 0, { drag: 0 }); if (l.t > .55 && d < (G.auto ? 11 : 6) && !p.dead) { l.x += (p.x - l.x) / d * Math.min(d, dt * (9 + l.t * 5)); l.z += (p.z - l.z) / d * Math.min(d, dt * (9 + l.t * 5)); } if (d < .7 && l.t > .4 && !p.dead) { take(l); G.loot.splice(i, 1); } else if (l.t > 60) G.loot.splice(i, 1); } if (G.loot.length > 70) G.loot.splice(0, G.loot.length - 70); }
function take(l) { const s = G.s, p = G.p; if (l.gold) { s.gold += l.gold; G.gdA = (G.gdA || 0) + l.gold; sfx('coin'); } else if (l.gem) { s.gem += l.gem; log(`원보 ${l.gem}개 획득`, 'rare'); sfx('rare'); } else if (l.st) { s.bag[l.st] = (s.bag[l.st] || 0) + l.n; log(`${ST[l.st].n} ×${l.n} 획득`, 'item'); emit('bag'); sfx('item'); } else if (l.item) { if (addItem(l.item)) { emit('loot', l.item); sfx(l.item.r >= 3 ? 'rare' : 'item'); } } }
on('summon', (k, i) => { for (let j = 0; j < k.n_; j++) { const e = mkAlly(k.pet, { life: k.dur, tag: k.id, big: k.big, pow: .3 * i.pow * .7, hpk: .6, title: '소환수' }); pillar(e.x, e.z, .9, '#9ae0ff', .8, 4); } });
on('look', () => playerLook());
export function onKill(e) { const s = G.s, p = G.p, dl = p.lv - e.lv; let x = mobXp(e.lv) * [1, 5.5, 45][e.rank] * REWARD[e.rank]; if (dl > 8) x *= Math.max(.08, 1 - (dl - 8) * .1); if (dl < -10) x *= .6; gainXp(x); G.xpA = (G.xpA || 0) + x; s.cnt.kill++; if (e.rank === 1) s.cnt.elite++; if (e.rank === 2) s.cnt.boss++; const c = s.kills[e.sp] = (s.kills[e.sp] || 0) + 1, T = [1, 10, 40].indexOf(c); if (T >= 0) { const g = [1, 3, 10][e.rank] * (T + 1); s.gem += g; log(`도감 갱신: ${e.name} ${c}회 처치 — 원보 ${g}`, 'rare'); } dropLoot(e); killRep(e); emit('kill', e); }
export function die(by) { const p = G.p, s = G.s; if (p.dead || !mine()) return; p.hp = 0; p.dead = true; p.cmd = null; setSt(p, 'die', 1); p.st = 'die'; p.stT = 0; s.cnt.die++; setAuto(false); if (s.hard && !G.trial) perish(by); else if (!G.siege && !G.trial) { const l = Math.min(s.xp, Math.round(xpNeed(s.lv) * DEATHXP)); s.xp -= l; s.lost += l; log(`${by?.name ? josa(by.name, '에게/에게') + ' ' : ''}쓰러졌다… 경험치 ${fmt(l)} 손실`, 'bad'); } sfx('die'); emit('dead', by); }
export function revive(x, z) { const p = G.p; p.dead = false; p.st = 'idle'; p.stT = 0; p.dots = null; p.cc = null; p.hp = p.maxhp * .7; p.mp = p.maxmp * .7; place(p, x, z); p.path = null; p.target = null; for (const e of G.ents) if (e.tgt === p) e.tgt = null; pillar(x, z, 1, '#ffe08a', 1.2, 6); emit('revive'); }
