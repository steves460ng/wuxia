// 개체 생성과 AI
import FOE from '../config/foe.js';
import FIGHT from '../config/fight.js';
import MATE from '../config/ally.js';
import { near, place, put, add, drop, MAXRAD } from './grid.js';
import { G, emit, log, toast } from '../core/g.js';
import { clamp, dist, dist2, rnd, rint, R, chance, TAU, angDiff, pick, curve, span, along } from '../core/util.js';
import { SPECIES, FAC, isDemon } from '../data/factions.js'; import { REP, POST } from '../data/rules.js';
import { creatureSpec, npcSpec, playerSpec } from '../gfx/models.js';
import { haven, alive, foe, damage, heal, setSt, stunned, shoot, updStatus, envenom, cc, after, zone, targets, buff } from './combat.js';
import { isFriend, isFriendFac, att } from './faction.js';
import { slash, decal, ring, areaFx, burst, pillar } from '../gfx/fx.js';
import { say } from '../gfx/overlay.js';
import { sfx } from '../core/audio.js';
import { SLOW } from './tempo.js';
let nid = 1;
export const elOf = f => FAC[f]?.el || 'phys';
export const mobStat = (sp, lv, rank = sp.rank) => ({ hp: curve(FOE.hp, lv) * sp.hp * FOE.rank.hp[rank], atk: curve(FOE.atk, lv) * Math.min(1, FOE.early[0] + lv * FOE.early[1]) * sp.atk * FOE.rank.atk[rank], def: FOE.def * lv * sp.def });
export function mkMob(id, lv, x, z, o = {}) {
  const sp = SPECIES[id], b = mobStat(sp, lv), spec = creatureSpec(sp), sc = spec.scale || 1; if (o.scale) spec.scale = sc * o.scale;
  const e = { id: nid++, kind: 'mob', sp: id, a: sp.a, name: sp.n, fac: sp.fac, rank: sp.rank, lv, x, z, dir: rnd(0, TAU), hp: b.hp, maxhp: b.hp, atk: b.atk, def: b.def, base: { atk: b.atk, def: b.def, spd: sp.spd }, spd: sp.spd, as: sp.as * SLOW, range: sp.range, asM: 1, rad: .38 * sc * ('gbo'.includes(sp.a) ? 1.5 : 1), st: 'idle', stT: 0, stD: 1, ai: 1, home: { x, z }, cd: rnd(0, 1), think: rnd(0, .4), skT: rnd(...FOE.skill.first), spec, lift: 0, ...o };
  if (o.wild) { const W = FOE.wild; e.hp = e.maxhp *= along(W.lv, W.hp[e.rank], lv); e.base.atk = e.atk *= along(W.lv, W.atk[e.rank], lv); } // 들판과 던전의 난이도 곡선
  if (o.mul) { e.hp = e.maxhp *= o.mul; e.base.atk = e.atk *= Math.sqrt(o.mul); } const rb = G.s.reb, my = e.side === 'P'; if (rb && (!my || e.post != null) && !e.trial) { e.hp = e.maxhp *= 1 + rb * (my ? POST.reb : FOE.reb.hp); e.base.atk = e.atk *= 1 + rb * FOE.reb.atk; } if (sp.rank === 2) e.glowC = FAC[sp.fac].c[2]; label(e); add(e); return e;
}
export function label(e) {
  if (e.kind === 'npc') { e.nameC = '#a8ffb8'; return; } if (e.side === 'P') { e.friendly = 1; e.nameC = '#8fd8ff'; e.title = e.title || FAC[e.fac]?.n; return; }
  const v = att(e.fac), f = isFriend(e); if (e.friendly && !f && e.tgt == null) e.friendly = 0; e.friendly = f; e.nameC = e.war ? (f ? '#8dffa0' : '#ffb060') : f ? (v >= REP.ally ? '#7fe0ff' : '#8dffa0') : v <= REP.foe || e.side === 'E' ? '#ff9080' : '#f2e6c8';
  e.title = f ? `${FAC[e.fac].n} · ${v >= REP.ally ? '동맹' : '우호'}`  : `Lv.${e.lv} ${FAC[e.fac].n}${isFriendFac(e.fac) && e.side !== 'E' && !e.war ? ' 이탈자' : ''}`; e.titleC = f ? '#9ae8a8' : '#c8b890';
}
export function mkNpc(n) { const e = { id: nid++, kind: 'npc', npc: n, name: n.n, title: n.t, titleC: '#ffd880', fac: 'player', x: n.x, z: n.z, dir: n.dir || 0, hp: 1, maxhp: 1, rad: .5, st: 'idle', stT: 0, stD: 1, spec: npcSpec(n.look), atk: 0, def: 0, lv: 1, rank: 0 }; label(e); add(e); return e; }
export function mkPlayer(x, z) { const s = G.s, p = G.p = { id: nid++, kind: 'player', side: 'P', name: s.name, title: `<${s.guild}>`, titleC: '#d8b8ff', nameC: '#ffffff', fac: 'player', x, z, dir: .7, hp: 0, mp: 0, rad: .42, st: 'idle', stT: 0, stD: 1, buffs: {}, cds: {}, lock: 0, atkCd: 0, cmd: null, target: null, rank: 0, lv: s.lv, inCombat: -99, shield: 0 }; add(p); return p; }
export function playerLook() { const s = G.s, p = G.p; const w = s.eq.weapon, a = s.eq.armor; let sp; const f = p.buffs.form; if (f) sp = creatureSpec(SPECIES[f.form]); else if (s.form && G.cardOf) sp = { ...creatureSpec(SPECIES[G.cardOf(s.form).sp]), glow: w && w.e >= 7 ? playerSpec(s.cls, 0, { enh: w.e }).glow : undefined }; else sp = playerSpec(s.cls, s.gender, { tier: a ? (a.r >= 3 ? 2 : 1) : 0, enh: w?.e || 0, rar: w?.r || 0 }); if (sp.scale > 1.25) sp.scale = 1.25; p.spec = sp; G.gfx.attach(p, sp); }
export function mkAlly(id, o = {}) { // 동료/소환수/영물
  const p = G.p, sp = SPECIES[id], d = G.d, k = (o.pow || MATE.base.pow) * (o.draw ? 1 + Math.max(0, p.lv - MATE.grow.from) * MATE.grow.k : 1), [x, z] = G.map.near(p.x, p.z, 2.5), e = mkMob(id, p.lv, x, z, { side: 'P', kind: 'ally', scale: (sp.rank === 2 ? .55 : sp.rank === 1 ? .78 : .9) * (o.big || 1), rank: 0 }); const q = d.ally;
  e.maxhp = e.hp = d.hp * (o.hpk || MATE.base.hp) * q; e.base = { atk: d.atk * k * q, def: d.def * MATE.base.def, spd: Math.max(MATE.base.spd, sp.spd) }; e.atk = e.base.atk; e.def = e.base.def; e.spd = e.base.spd; e.as = Math.min(MATE.base.as, sp.as) * SLOW; e.life = o.life || 1e9; if (o.draw) { e.draw = o.draw; e.guard = MATE.guard; } e.from = [id, o]; e.tag = o.tag; e.pet = o.pet; e.name = o.name || sp.n; e.title = o.title || '동료'; e.immortal = o.pet; e.glowC = null; label(e); return e;
}
export function removeEnt(e) { G.gfx.detach(e); drop(e); e.gone = 1; e.dead = 1; if (G.p?.target === e) G.p.target = null; }
export function moveBy(e, dx, dz) { const ok = shift(e, dx, dz); put(e); return ok; }
function shift(e, dx, dz) {
  const m = G.map, T = e.kind === 'mob' && m.town; let x = e.x + dx, z = e.z + dz;
  if (T) { const d = dist2(x, z, T.x, T.z), r = Math.min(T.r + .4, dist2(e.x, e.z, T.x, T.z)); if (d < r && d > .01) { x = T.x + (x - T.x) / d * r; z = T.z + (z - T.z) / d * r; dx = x - e.x; dz = z - e.z; } } // 몹은 마을 둘레를 따라 비켜 간다
  if (m.pass(e.x, e.z, x, z)) { e.x = x; e.z = z; return true; } if (Math.abs(dx) > .001 && m.ok(x, e.z)) { e.x = x; return true; } if (Math.abs(dz) > .001 && m.ok(e.x, z)) { e.z = z; return true; } if (!m.ok(e.x, e.z)) { const n = m.near(e.x, e.z, 1); e.x = n[0]; e.z = n[1]; } return false; }
// 조이스틱 걷기: 바위나 벽 모퉁이에 살짝 걸리면 트인 쪽으로 비켜 간다. 막힌 벽에서는 그대로 멈춘다
export function glide(e, a, q) {
  const X = e.x, Z = e.z, m = G.map, s = Math.sin(a), c = Math.cos(a); moveBy(e, s * q, c * q); if ((e.x - X) * s + (e.z - Z) * c > q * .3) return;
  for (let w = .3; w <= 1.8; w += .3) for (const k of [1, -1]) { const lx = X + c * w * k, lz = Z - s * w * k; if (m.los(X, Z, lx, lz) && m.los(lx, lz, lx + s * .9, lz + c * .9)) { e.x = X; e.z = Z; moveBy(e, c * k * q, -s * k * q); return; } }
}
export const spdOf = e => (e.kind === 'player' ? G.d.spd : e.spd) * (e.cc?.slow > 0 ? FIGHT.chill : 1);
export function stepTo(e, x, z, dt, slow = 1) {
  const d = dist2(e.x, e.z, x, z); if (d < .05) return true; if (e.cc?.root > 0) { if (e.st === 'run') setSt(e, 'idle'); return false; }
  const a = Math.atan2(x - e.x, z - e.z), s = Math.min(d, spdOf(e) * slow * dt); e.dir += clamp(angDiff(e.dir, a), -dt * 13, dt * 13); if (e.st !== 'run') setSt(e, 'run'); const X = e.x, Z = e.z, ok = moveBy(e, Math.sin(a) * s, Math.cos(a) * s) && (e.x - X) * Math.sin(a) + (e.z - Z) * Math.cos(a) > s * .1; /* 장애물에 걸려 옆으로만 미끄러지면 막힌 것으로 친다 */ if (!ok) e.stuck = (e.stuck || 0) + dt; else e.stuck = Math.max(0, (e.stuck || 0) - dt * .5); return d - s < .06;
}
export function follow(e, x, z, dt, slow) { // 직선 이동, 막히면 A*
  if (e.path) { const n = e.path[0]; if (!n || (e.pathT -= dt) < 0) { e.path = null; return; } if (stepTo(e, n[0], n[1], dt, slow)) e.path.shift(); return; }
  stepTo(e, x, z, dt, slow); if (e.stuck > .3) { e.stuck = 0; e.path = G.map.path(e.x, e.z, x, z, 1400); e.pathT = 2.5; }
}
const atkDelay = .42;
export function mobAttack(e, t) {
  e.dir = Math.atan2(t.x - e.x, t.z - e.z); const D = Math.min(.8, e.as * .5) / e.asM; e.cd = e.as / e.asM * rnd(.95, 1.15); if (e.m) e.m.combo = (e.m.combo || 0) + 1; const el = elOf(e.fac), rg = e.range > 3; setSt(e, rg && 'cx'.includes(e.a) ? 'cast' : 'atk', D);
  after(D * atkDelay, () => { if (!alive(e) || !alive(t) || stunned(e)) return; if (rg) { const c = 'cxd'.includes(e.a); shoot(e, { dir: Math.atan2(t.x - e.x, t.z - e.z), shape: SPECIES[e.sp].shot, el: c ? el : 'phys', range: e.range + 4, spd: c ? 10 : 16, homing: 1, tgt: t, only: 1, onHit: q => { if (damage(e, q, 1, { el }) && FAC[e.fac].venom) envenom(e, q); } }); } else if (dist(e, t) < e.range + t.rad + e.rad + 1.1) { if (e.m?.type === 'human' || e.rank) slash(e.x, G.map.h(e.x, e.z) + .9 * (e.spec.scale || 1), e.z, e.dir, e.range * .85 + e.rad, 1.9, e.rank ? el : 'phys', { flip: e.m?.combo % 2, dur: .22 }); if (damage(e, t, 1, { el: e.rank ? el : 'phys' }) && (e.a === 's' || e.a === 'p')) envenom(e, t); if (t.kind === 'player' || e.kind === 'ally') sfx('hit'); } });
}
function special(e, t) { // 정예/우두머리 예고 범위기
  const boss = e.rank === 2, el = elOf(e.fac), K = FOE.skill, r = span(K.r[e.rank]), self = R() < .4, n = boss && e.hp < e.maxhp * K.rage ? K.n : 1; setSt(e, 'cast', 1.1); e.cd = 1.4; e.skT = rnd(...K.cd[e.rank]) * SLOW; if (boss && R() < .4) say(e, pick(['죽음을 두려워하지 마라!', '감히 내 앞에 서다니!', '천하무공의 정수를 보여주마.', '하룻강아지로군.', '이 초식을 받아보아라!']), 2.5);
  for (let k = 0; k < n; k++) { const x = self && !k ? e.x : t.x + (k ? rnd(-4, 4) : 0), z = self && !k ? e.z : t.z + (k ? rnd(-4, 4) : 0), q = self && !k ? r * 1.25 : r; decal('target', x, z, q, '#ff3a20', K.warn + k * K.gap, { a: .75, out: .05 }); decal('soft', x, z, q, '#c01808', K.warn + k * K.gap, { a: .4, grow: .2, out: .05 }); after(K.warn + k * K.gap, () => { if (!alive(e)) return; areaFx(el === 'thunder' ? 'storm' : null, x, z, q, el); ring(x, z, q, '#ffb070', .4); for (const v of near(x, z, q + MAXRAD)) if (alive(v) && foe(e, v) && dist2(v.x, v.z, x, z) < q + v.rad * .5) { damage(e, v, K.dmg[e.rank], { el }); if (R() < .3 && v.kind !== 'player') cc(v, 'stun', 1); } sfx('boom'); if (dist2(x, z, G.p.x, G.p.z) < 12) G.gfx.shake(.18); }); }
  if (boss && !e.add && e.hp < e.maxhp * FOE.call.at) { e.add = 1; say(e, '여봐라! 저 놈을 끌어내라!'); for (let i = 0; i < FOE.call.n; i++) { const [x, z] = G.map.near(e.x, e.z, 3), m = mkMob(e.fac + rint(0, 7), Math.max(1, e.lv + FOE.call.lv), x, z, { side: e.side, war: e.war, wild: e.wild, noRespawn: 1 }); m.tgt = t; } }
}
const nearest = (e, r, f) => { let b = null, bd = r; for (const t of near(e.x, e.z, r + 2)) /* 성문은 2, 플레이어는 0.5 가깝게 친다 */ { if (!alive(t) || t.hidden || !foe(e, t) || (f && !f(t))) continue; const d = dist(e, t) - (t.kind === 'gate' ? 2 : 0) + (t.kind === 'player' ? -.5 : 0); if (d < bd) { bd = d; b = t; } } return b; };
export function updMob(e, dt) {
  e.stT += dt; updStatus(e, dt); if (e.dead) return; const p = G.p, dp = dist(e, p);
  if (e.life != null && (e.life -= dt) <= 0) { if (e.life > -1) { pillar(e.x, e.z, .7, '#a0c8ff', .5, 3); removeEnt(e); } return; }
  if (stunned(e)) { if (e.st === 'run') setSt(e, 'idle'); return; } if (e.cd > 0) e.cd -= dt; if (e.skT > 0) e.skT -= dt;
  if ((e.st === 'atk' || e.st === 'cast' || e.st === 'hit') && e.stT < e.stD) return; if (e.st !== 'idle' && e.st !== 'run') setSt(e, 'idle');
  const mine = e.kind === 'ally';
  if ((e.think -= dt) <= 0) { e.think = rnd(.25, .45); if (e.tgt && (!alive(e.tgt) || !foe(e, e.tgt) || e.tgt.gone)) e.tgt = null; if (e.kind === 'mob' && e.tgt && haven(e.tgt)) { e.tgt = null; if (!e.side && !e.war) e.back = 1; }
    if (mine) { const t = p.target; if (alive(t) && foe(p, t) && (G.time - p.inCombat < 4 || p.cmd?.t === 'atk')) e.tgt = t; else if (!e.tgt) e.tgt = nearest(e, 9, t => t.tgt?.side === 'P'); if (dp > 13) e.tgt = null; }
    else if (e.troop) { const t = nearest(e, e.tgt ? 5 : 10); if (t) e.tgt = t; }
    else if (e.side === 'P') { if (!e.tgt) e.tgt = nearest(e, 11, e.post == null ? null : t => t.tgt === e || dist2(t.x, t.z, e.home.x, e.home.z) < 8); /* 거점 수비병은 제자리 둘레만 지킨다. 옆 사냥터의 적에게 끌려가 눌러앉지 않는다 */ const hd = dist2(e.x, e.z, e.home.x, e.home.z); if (hd > 14) e.tgt = null; if (e.post != null && !e.war && hd > 7) { e.tgt = null; e.back = 1; } /* 쟁탈전이 아니면 멀리 나가 싸우지 않고 돌아온다 */ }
    else if (e.war || e.side === 'E') { const t = nearest(e, 11); if (t && (!e.tgt || dist(e, t) < dist(e, e.tgt) - 2)) e.tgt = t; }
    else if (e.friendly) { if (!e.tgt && dp < (att(e.fac) >= REP.ally ? 17 : 11) && G.time - p.inCombat < 3) { const t = alive(p.target) && foe(p, p.target) ? p.target : nearest(e, 10, t => t.tgt?.side === 'P'); if (t) { e.tgt = t; if (R() < .25) say(e, pick([`${G.s.name} 대협, 돕겠소!`, '우리 벗을 건드리다니!', '협공합시다!', '물러서지 마시오!'])); } } }
    else if (!e.tgt) { const v = att(e.fac), ag = e.rank || v <= REP.foe && e.lv > FOE.bold.lv || e.i % FOE.bold.every === 0; if (ag && dp < FOE.sight[e.rank] && alive(p) && p.lv < e.lv + FOE.scared && !(p.safe)) e.tgt = p; else if (ag) { const t = nearest(e, 6, t => t.kind === 'ally' || t.side === 'P'); if (t) e.tgt = t; } if (e.tgt) aggroPack(e, e.tgt); }
    if (!mine && !e.troop && !e.war && e.side !== 'E' && dist2(e.x, e.z, e.home.x, e.home.z) > FOE.leash[e.rank]) { e.tgt = null; e.back = 1; }
    const f = isFriend(e); if (f !== !!e.friendly) { label(e); e.tgt = null; }
  }
  const t = e.tgt;
  if (t && !e.back) {
    const d = dist(e, t) - t.rad - e.rad * .5; if (e.rank && e.skT <= 0 && d < 8 && t.kind !== 'gate' && e.kind !== 'ally') { special(e, t); return; }
    if (d <= e.range && (e.range < 3 || d < 2 || G.map.type !== 'dungeon' || G.map.los(e.x, e.z, t.x, t.z))) { e.path = null; if (e.cd <= 0) { if (e.a === 'x' && R() < FOE.healer.p) { const w = near(e.x, e.z, 9).find(q => dist(e, q) < 9 && alive(q) && !foe(e, q) && q.kind !== 'npc' && q.kind !== 'gate' && q.hp < q.maxhp * FOE.healer.at && (q.side === 'P') === (e.side === 'P') && (q.fac === e.fac || q.side === 'P')); if (w) { setSt(e, 'cast', .7); e.cd = 2.4; heal(w, Math.min(w.maxhp * FOE.healer.hp[w.rank || 0], e.maxhp * (e.side === 'P' ? FOE.healer.post : FOE.healer.self))); pillar(w.x, w.z, .6, '#7dff8a', .6, 3); return; } } mobAttack(e, t); } else if (e.st === 'run') setSt(e, 'idle'); sep(e, dt); return; }
    follow(e, t.x, t.z, dt); sep(e, dt); return;
  }
  if (mine) { const a = (e.id % 5) * 1.25 + 2, x = p.x + Math.sin(p.dir + a) * 1.9, z = p.z + Math.cos(p.dir + a) * 1.9; if (dp > 18) { place(e, ...G.map.near(p.x, p.z, 2)); e.path = null; } else if (dp > 3.1 || (e.st === 'run' && dp > 2.1)) follow(e, x, z, dt, dp > 6 ? 1.5 : 1.05); else if (e.st === 'run') setSt(e, 'idle'); if (e.hp < e.maxhp) e.hp = Math.min(e.maxhp, e.hp + e.maxhp * MATE.base.regen * dt); return; }
  if (e.goal) { if (dist2(e.x, e.z, e.goal.x, e.goal.z) > (e.goal.r || 1.5)) follow(e, e.goal.x + (e.id % 5 - 2) * .9, e.goal.z + (e.id % 3 - 1) * .8, dt); else if (e.st === 'run') setSt(e, 'idle'); sep(e, dt); return; }
  if (e.back) { e.bkT = (e.bkT || 0) + dt; if (e.bkT > 12) place(e, e.home.x, e.home.z); if (dist2(e.x, e.z, e.home.x, e.home.z) < .6) { e.back = e.bkT = e.stuck = 0; e.path = null; setSt(e, 'idle'); } else follow(e, e.home.x, e.home.z, dt, 1.6); e.hp = Math.min(e.maxhp, e.hp + e.maxhp * FOE.regen.back * dt); return; }
  if (e.hp < e.maxhp && G.time - (e.lastHit || 0) > FOE.regen.t) e.hp = Math.min(e.maxhp, e.hp + e.maxhp * FOE.regen.hp * dt);
  if (e.post != null && dist2(e.x, e.z, e.home.x, e.home.z) > 1) { follow(e, e.home.x, e.home.z, dt); return; } // 거점 수비병은 싸움이 끝나면 깃발 곁으로 돌아온다
  if (e.wander) { if (stepTo(e, e.wander[0], e.wander[1], dt, .45) || e.stuck > .4) { e.wander = null; e.stuck = 0; setSt(e, 'idle'); } } else if (R() < dt * .14 && !e.still) { const a = R() * TAU, r = rnd(1, 3.5); e.wander = [e.home.x + Math.cos(a) * r, e.home.z + Math.sin(a) * r]; }
}
function sep(e, dt) { for (const o of near(e.x, e.z, 2.2)) { const dx = e.x - o.x; if (dx > 1.5 || dx < -1.5) continue; const dz = e.z - o.z; if (dz > 1.5 || dz < -1.5 || o === e || o.dead || o.kind === 'npc' || o.kind === 'gate') continue; const d = Math.hypot(dx, dz) || .01, m = (e.rad + o.rad) * .95; if (d < m) moveBy(e, dx / d * (m - d) * dt * 5, dz / d * (m - d) * dt * 5); } }
// 한 명을 건드리면 거드는 수: 초반에는 한둘만 따라붙는다
export function aggroPack(e, by) { const H = FOE.help; let n = e.rank || e.side ? H.lead : H.n.find(x => e.lv < x[0])[1]; for (const o of near(e.x, e.z, H.r)) if (n > 0 && o !== e && o.kind === 'mob' && o.fac === e.fac && !o.tgt && !o.side && !isFriend(o) && dist(o, e) < H.r) { o.tgt = by; n--; } }
