// 플레이어 조작 · 성장 · 전리품. 자동 사냥은 hunt.js와 auto.js에 있다
import HERO from '../config/hero.js';
import LOOT from '../config/reward.js';
import MATE from '../config/ally.js';
import SKL from '../config/skill.js';
import { mode } from './mode.js';
import { G, emit, log, toast, on } from '../core/g.js';
import { CLASSES, SK, skillsOf, taught, tierOf, SECT_REQ } from '../data/skills.js';
import { SLOW, REWARD, GEAR, HERB } from './tempo.js';
import { setSt, after, alive, shoot, damage, haven, updStatus, stunned, cast, foe } from './combat.js';
import { sfx } from '../core/audio.js';
import { ranged, warpFx, inTown, atkRange } from './act.js';
import { R, dist, rnd, josa, TAU, chance, rint, fmt, dist2, curve } from '../core/util.js';
import { burst, slash, levelUpFx, part, pillar } from '../gfx/fx.js';
import { place } from './grid.js';
import { stepTo, spdOf, glide, mkAlly, playerLook, removeEnt } from './ents.js';
import { pickProf, attackers } from './prof.js';
import { autoPot, leavePost, watchdog, autoTarget, sight, postFar, turnTo, autoSkill, autoHunt } from './hunt.js';
import { dropSpot, setAuto } from './auto.js';
import { MAXLV, xpNeed, mobXp, byLv, DEEP } from '../data/world.js';
import { calc } from './stats.js';
import { save, mine } from './save.js';
import { maxSects, leave, killRep } from './faction.js';
import { FAC, isDemon } from '../data/factions.js';
import { makeItem, rollRarity, RAR, rollStack, ST } from '../data/items.js';
import { num } from '../gfx/overlay.js';
import { addItem } from './bag.js';
import { perish } from './corpse.js';
import { DEATHXP, DEEPLV, SHARD } from '../data/rules.js';
function basic(p, t) {
  const cls = G.s.cls, C = CLASSES[cls], el = C.el, iv = C.as * SLOW / G.d.aspd, D = Math.min(.55, iv * .8); p.dir = Math.atan2(t.x - p.x, t.z - p.z); p.atkCd = iv; p.m.combo = (p.m.combo || 0) + 1; const cb = p.m.combo; setSt(p, 'atk', D); p.inCombat = G.time; sfx('swing');
  after(D * .42, () => { if (!alive(p) || !alive(t)) return; if (ranged()) shoot(p, { dir: Math.atan2(t.x - p.x, t.z - p.z), shape: C.shot, el, spd: 18, range: G.d.range + 4, homing: 1, tgt: t, only: 1, onHit: e => { damage(p, e, 1, { el }); sfx('hit'); if (C.spark && R() < .2) burst(e.x, G.map.h(e.x, e.z) + 1, e.z, 5, C.spark); } }); else if (dist(p, t) < 3.4 + t.rad) { slash(p.x, G.map.h(p.x, p.z) + .95, p.z, p.dir, 2.1, 2.1, el, { flip: cb % 3 === 1, roll: cb % 3 === 2 ? 1.2 : rnd(-.5, .5), dur: Math.min(.28, D) }); damage(p, t, 1, { el }); sfx('hit'); } });
}
function arrive(p) { p.trek = 0; const w = p.warp; p.warp = null; place(p, w.x, w.z); p.autoT = .5; p.wd = null; for (const e of G.ents) if (e.kind === 'ally') { place(e, ...G.map.near(p.x, p.z, 2)); e.path = null; e.tgt = null; } else if (e.tgt === p && dist(e, p) > 20) { e.tgt = null; if (!e.side && !e.war) e.back = 1; } warpFx(p, 1); w.then?.(); }
function chase(p, e, r, dt) { const d = dist(p, e) - e.rad; if (d <= r && !(e.kind === 'mob' && haven(p) && !haven(e)) && (r < 3 || G.map.type !== 'dungeon' || G.map.los(p.x, p.z, e.x, e.z))) { p.path = null; return true; } if (!p.path || p.pe !== e || (p.rp -= dt) <= 0) { p.pe = e; /* 다른 데로 걷던 길을 따라가지 않게, 상대가 바뀌면 바로 새로 찾는다 */ p.path = G.map.path(p.x, p.z, e.x, e.z, 5000); p.rp = .55; } walk(p, dt); return false; }
function walk(p, dt) { let left = dt; while (p.path?.length) { const n = p.path[0]; if (stepTo(p, n[0], n[1], left)) { p.path.shift(); if (!p.path.length) return true; } if (p.stuck > .5) { p.stuck = 0; p.path = null; return true; } return false; } return true; }
export function updPlayer(dt) {
  const p = G.p, s = G.s, d = G.d; p.stT += dt; if (p.dead) return; updStatus(p, dt); if (p.dead) return; for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] -= dt; if (p.lock > 0) p.lock -= dt; if (p.atkCd > 0) p.atkCd -= dt;
  const RS = HERO.rest, calm = G.time - p.inCombat > RS.t, town = inTown(); p.safe = town; const sick = p.dots && Object.keys(p.dots).length; /* 중독·화상·출혈이 풀릴 때까지는 마을에서도 쉬지 못한다 */ p.hp = Math.min(p.maxhp, p.hp + p.maxhp * (d.hpreg + (sick ? 0 : (calm ? RS.hp : 0) + (town ? RS.town : 0))) * dt); p.mp = Math.min(p.maxmp, p.mp + (d.mpreg * (calm ? RS.mp : 1) + p.maxmp * (d.mpregp + (town ? RS.town : 0))) * dt);
  if ((p.potT = (p.potT || 0) - dt) <= 0) { p.potT = .3; pickProf(p); autoPot(p); if (G.p !== p) return; } if (p.warp && (p.warp.t -= dt) <= 0) arrive(p); if (p.warp) return; if (stunned(p)) return; const busy = (p.st === 'atk' || p.st === 'cast') && p.stT < p.stD;
  const J = G.input; if (J && (J.x || J.y) && !(p.lock > 0)) { const l = Math.min(1, Math.hypot(J.x, J.y)), a = Math.atan2(J.x + J.y, J.y - J.x); if (l > .15) { leavePost(p); dropSpot(); p.trek = 0; p.cmd = null; p.path = null; p.manual = G.time; if (busy) p.st = 'idle'; const q = spdOf(p) * (.4 + .6 * l) * dt; p.dir = a; if (p.st !== 'run') setSt(p, 'run'); if (!(p.cc?.root > 0)) glide(p, a, q); return; } }
  if (G.auto && !inTown()) watchdog(p, dt); if (busy) return; if (p.st !== 'idle' && p.st !== 'run') setSt(p, 'idle'); const c = p.cmd;
  if (c) {
    if (c.t === 'move') { if (c.roam && G.auto && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .3; if (autoTarget(p, sight())) { p.cmd = null; p.path = null; p.autoT = 0; return; } } if (G.auto && !G.siege && G.postGoal == null && attackers(p).length) { p.cmd = null; p.path = null; return; } if (walk(p, dt)) { p.cmd = null; setSt(p, 'idle'); c.then?.(); } return; }
    if (c.t === 'talk') { if (dist(p, c.e) < 2.6) { p.cmd = null; p.path = null; p.dir = Math.atan2(c.e.x - p.x, c.e.z - p.z); c.e.dir = p.dir + Math.PI; setSt(p, 'idle'); emit('talk', c.e); } else chase(p, c.e, 1.9, dt); return; }
    if (c.t === 'skill') { if (!alive(c.e)) { p.cmd = null; return; } const k = SK[c.id]; if (chase(p, c.e, Math.max(1.6, (k.r || 2)), dt)) { p.cmd = { t: 'atk', e: c.e }; p.target = c.e; cast(c.id, { auto: 1 }); } return; }
    if (c.t === 'atk') { const t = c.e; if (!alive(t) || !foe(p, t) || (G.auto && (t.back || (!c.man && postFar(t))))) { p.cmd = null; if (p.target === t) p.target = null; setSt(p, 'idle'); return; } p.target = t; if (G.auto && !c.man && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .4; const n = turnTo(p, t); if (n) { p.cmd = { t: 'atk', e: n }; p.path = null; return; } } if ((G.auto || c.sk) && !(haven(p) && !haven(t)) /* 마을 경계 안이면 먼저 걸어 나간다 */ && autoSkill(p, t)) return; if (chase(p, t, atkRange(), dt)) { if (p.atkCd <= 0) basic(p, t); else if (p.st === 'run') setSt(p, 'idle'); } return; }
  }
  if (G.auto && G.time - (p.manual || 0) > .6) autoHunt(p, dt); else if (p.st === 'run') setSt(p, 'idle');
}
// ── 성장 ──
export function gainXp(v) { const s = G.s; if (s.lv >= MAXLV) return; v *= G.d.xp; s.xp += v; let up = 0; const was = s.lv; while (s.lv < MAXLV && s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++; s.pts += HERO.up.pts; s.sp += HERO.up.sp; } if (up) { learnClass(); if (s.set.autoStat !== false) recommend(); calc(); G.p.hp = G.p.maxhp; G.p.mp = G.p.maxmp; levelUpFx(G.p); sfx('level'); log(`레벨이 ${josa(String(s.lv), '이/가')} 되었다!`, 'good'); emit('level', s.lv); byLv(r => { if (r.lv[0] > was && r.lv[0] <= s.lv) toast(`이제 ${r.n}(레벨 ${r.lv[0]}~${r.lv[1]})에 갈 만합니다`, 'good'); }); if (was < DEEPLV && s.lv >= DEEPLV) toast(`${josa(DEEP.n, '이/가')} 열렸습니다. 전송 술사가 보내 줍니다`, 'rare'); save(); } emit('xp'); }
export function recommend() { const s = G.s, C = CLASSES[s.cls]; let i = s.lv; while (s.pts > 0) { s.pts--; const k = HERO.auto[i++ % HERO.auto.length]; s.st[C[k] || k]++; } }
// 새 무공을 빈 단축 칸에 넣는다. 자리가 없으면 알린다
function toBar(id) { const b = G.s.bar, i = b.indexOf(null); if (i >= 0) b[i] = id; else log(`단축 칸이 차서 『${SK[id].n}』${josa(SK[id].n, '을/를').slice(-1)} 넣지 못했다. [초식] 창에서 바꿀 수 있다.`); }
export function learnClass() { const s = G.s; for (const k of skillsOf(s.cls)) if (s.lv >= k.req && !s.sk[k.id]) { s.sk[k.id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') toBar(k.id); log(`새로운 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 깨우쳤다!`, 'good'); toast(`무공 습득 — ${k.n}`, 'good'); } }
export const sectCost = i => SKL.sect.gold[i];

export function learnSect(id) { const s = G.s, k = SK[id], f = k.own, n = tierOf(k); if (s.sk[id]) return '이미 익힌 무공입니다'; if (f === s.cls) return '내 세가의 무공은 레벨이 오르면 깨우칩니다'; if (n < 0) return '그 세가의 사람에게만 전하는 무공입니다'; if (!s.sects.includes(f) && s.sects.length >= maxSects()) return `문파는 최대 ${maxSects()}개까지만 익힐 수 있습니다`; if (s.rep[f] < SECT_REQ[n]) return `평판 ${SECT_REQ[n]} 이상이 필요합니다`; if (s.gold < sectCost(n)) return '금화가 부족합니다'; if (n && !s.sk[taught(f)[n - 1].id]) return '앞 단계 무공을 먼저 익혀야 합니다'; s.gold -= sectCost(n); if (!s.sects.includes(f)) s.sects.push(f); s.sk[id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') toBar(id); calc(); sfx('rare'); log(`${FAC[f].n}의 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 전수받았다!`, 'good'); emit('sect'); return null; }
export function quitSect(f) { const s = G.s; leave(f); s.rep[f] = Math.min(s.rep[f], 0) - SKL.sect.quit; }
// ── 전리품 ──
function drop(x, z, o) { const a = R() * TAU, r = rnd(.4, 1.3); const [X, Z] = G.map.ok(x + Math.cos(a) * r, z + Math.sin(a) * r) ? [x + Math.cos(a) * r, z + Math.sin(a) * r] : [x, z]; G.loot.push({ x: X, z: Z, t: 0, ...o }); }
export function dropLoot(e) {
  const s = G.s, L = e.lv, d = G.d, k = e.rank; const Q = d.drop * REWARD[k], cnt = v => Math.floor(v) + (chance(v % 1) ? 1 : 0), g = Math.round(curve(LOOT.gold, L) * LOOT.goldRank[k] * REWARD[k] * rnd(...LOOT.goldRoll) * d.gold); drop(e.x, e.z, { gold: g, c: '#ffd860', name: '' });
  const n = cnt((k === 2 ? rint(...LOOT.gearBoss) : LOOT.gearN[k] * Q) * GEAR); for (let i = 0; i < n; i++) { const it = makeItem(rollRarity(k, L), chance(LOOT.ownWeapon) ? { wt: CLASSES[s.cls].wt } : {}); drop(e.x, e.z, { item: it, c: RAR[it.r].c, name: it.n, r: it.r }); }
  const m = k ? LOOT.stackN[k] : cnt(LOOT.stackN[0] * Q); for (let i = 0; i < m; i++) { const [q, c] = rollStack(k); drop(e.x, e.z, { st: q, n: c, c: ST[q].c, name: ST[q].n }); }
  const sh = cnt(SHARD.n[k] * (e.lord ? SHARD.lord : 1) * (L / SHARD.lv) ** SHARD.pow * d.drop); if (sh) drop(e.x, e.z, { st: 'shard', n: sh, c: ST.shard.c, name: ST.shard.n });
  if (isDemon(e.fac) && chance(HERB[k])) drop(e.x, e.z, { st: 'herb', n: 1, c: ST.herb.c, name: ST.herb.n });
  const gm = LOOT.gem[k][1] ? rint(...LOOT.gem[k]) : 0; if (gm) drop(e.x, e.z, { gem: gm, c: '#7ff0ff', name: `원보 ${gm}` });
}
let accT = 0; export function updLoot(dt) { const p = G.p; if ((accT += dt) > .7) { accT = 0; if (G.xpA) num(p, `+${fmt(G.xpA)} 경험`, 'xp'); if (G.gdA) num(p, `+${fmt(G.gdA)}냥`, 'gold'); G.xpA = G.gdA = 0; } for (let i = G.loot.length - 1; i >= 0; i--) { const l = G.loot[i]; l.t += dt; const d = dist2(l.x, l.z, p.x, p.z); if (R() < dt * (l.item ? 5 + l.r * 3 : 2)) part(l.x + rnd(-.15, .15), G.map.h(l.x, l.z) + .15, l.z + rnd(-.15, .15), 0, l.item ? 1.6 + l.r * .4 : .8, 0, .8, l.item ? .2 + l.r * .05 : .14, l.c, 1, { g: 0, drag: .2 }); part(l.x, G.map.h(l.x, l.z) + .22 + Math.abs(Math.sin(l.t * 6)) * Math.max(0, .6 - l.t), l.z, 0, 0, 0, .06, l.item ? .8 : .5, l.c, 0, { drag: 0 }); if (l.t > .55 && d < (G.auto ? 11 : 6) && !p.dead) { l.x += (p.x - l.x) / d * Math.min(d, dt * (9 + l.t * 5)); l.z += (p.z - l.z) / d * Math.min(d, dt * (9 + l.t * 5)); } if (d < .7 && l.t > .4 && !p.dead) { take(l); G.loot.splice(i, 1); } else if (l.t > 60) G.loot.splice(i, 1); } if (G.loot.length > 70) G.loot.splice(0, G.loot.length - 70); }
function take(l) { const s = G.s, p = G.p; if (l.gold) { s.gold += l.gold; G.gdA = (G.gdA || 0) + l.gold; sfx('coin'); } else if (l.gem) { s.gem += l.gem; log(`원보 ${l.gem}개 획득`, 'rare'); sfx('rare'); } else if (l.st) { s.bag[l.st] = (s.bag[l.st] || 0) + l.n; log(`${ST[l.st].n} ×${l.n} 획득`, 'item'); emit('bag'); sfx('item'); } else if (l.item) { if (addItem(l.item)) { emit('loot', l.item); sfx(l.item.r >= 3 ? 'rare' : 'item'); } } }
on('summon', (k, i) => { for (const e of G.ents.filter(e => e.tag === k.id)) removeEnt(e); /* 다시 부르면 새로 바뀐다. 겹쳐 쌓이지 않는다 */ for (let j = 0; j < k.n_; j++) { const e = mkAlly(k.pet, { life: k.dur, tag: k.id, big: k.big, pow: MATE.summon.pow * i.pow * MATE.summon.cut, hpk: MATE.summon.hp, title: '소환수' }); pillar(e.x, e.z, .9, '#9ae0ff', .8, 4); } });
on('look', () => playerLook());
export function onKill(e) { const s = G.s, p = G.p, dl = p.lv - e.lv; let x = mobXp(e.lv) * LOOT.xpRank[e.rank] * REWARD[e.rank]; const A = LOOT.xpLow, B = LOOT.xpHigh; if (dl > A.from) x *= Math.max(A.min, 1 - (dl - A.from) * A.step); if (dl < -B.from) x *= B.k; if (s.lv < MAXLV) G.xpA = (G.xpA || 0) + x * G.d.xp; /* 화면에는 실제로 얻는 양을 띄운다 */ gainXp(x); s.cnt.kill++; if (e.rank === 1) s.cnt.elite++; if (e.rank === 2) s.cnt.boss++; const c = s.kills[e.sp] = (s.kills[e.sp] || 0) + 1, T = LOOT.codex.at.indexOf(c); if (T >= 0) { const g = LOOT.codex.gem[e.rank] * (T + 1); s.gem += g; log(`도감 갱신: ${e.name} ${c}회 처치 — 원보 ${g}`, 'rare'); } dropLoot(e); killRep(e); emit('kill', e); }
export function die(by) { const p = G.p, s = G.s; if (p.dead || !mine()) return; p.hp = 0; p.dead = true; p.cmd = p.warp = null; /* 떠나던 순간이동이 되살아난 뒤에 이어지지 않게 */ setSt(p, 'die', 1); p.st = 'die'; p.stT = 0; s.cnt.die++; setAuto(false); if (s.hard && mode().mortal) perish(by); else if (mode().lose) { const l = s.lv >= MAXLV ? 0 : Math.min(s.xp, Math.round(xpNeed(s.lv) * DEATHXP)); /* 더 오를 레벨이 없으면 잃지도 않는다 */ s.xp -= l; s.lost += l; log(`${by?.name ? josa(by.name, '에게/에게') + ' ' : ''}쓰러졌다…${l ? ` 경험치 ${fmt(l)} 손실` : ''}`, 'bad'); } sfx('die'); emit('dead', by); }
export function revive(x, z) { const p = G.p; p.dead = false; p.st = 'idle'; p.stT = 0; p.dots = null; p.cc = null; p.hp = p.maxhp * HERO.revive; p.mp = p.maxmp * HERO.revive; place(p, x, z); p.path = null; p.target = null; for (const e of G.ents) if (e.tgt === p) e.tgt = null; pillar(x, z, 1, '#ffe08a', 1.2, 6); emit('revive'); }
