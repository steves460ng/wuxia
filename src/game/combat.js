import FIGHT from '../config/fight.js';
import FOE from '../config/foe.js';
import SKL from '../config/skill.js';
import { near, place, MAXRAD } from './grid.js';
import { G, emit, log, toast } from '../core/g.js';
import { clamp, dist, dist2, rnd, R, chance, TAU, angDiff, fmt, pick } from '../core/util.js';
import { SK, SKIND, onSelf, EL, skillPow, skillCap } from '../data/skills.js';
import { SPECIES } from '../data/factions.js';
import { calc } from './stats.js';
import { isFriend, isFriendFac } from './faction.js';
import { num } from '../gfx/overlay.js';
import * as FXm from '../gfx/fx.js';
import { sfx } from '../core/audio.js';
import { SLOW, HEALK, dmgK } from './tempo.js';
const { burst, slash, decal, ring, missile, areaFx, pillar, bolt, part } = FXm;
export const alive = e => e && !e.dead && e.hp > 0;
// a 가 b 를 공격할 수 있는가
export function foe(a, b) {
  if (a === b || !alive(b) || b.kind === 'npc' || b.kind === 'prop') return false; const P = a.side === 'P', Q = b.side === 'P';
  if (P && Q) return false; if ((P && b.side === 'E') || (Q && a.side === 'E')) return true; if (a.side === 'E' && b.side === 'E') return false; if (a.war && b.war) return a.war !== b.war;
  if (P) return !a.war && !isFriend(b); if (Q) return !b.war && !isFriend(a); // 쟁탈전 중인 내 수비병은 공격대하고만 싸운다. 들판의 적이 끼어들면 자리에 따라 승패가 갈린다
  const fa = isFriend(a), fb = isFriend(b); return fa !== fb && (a.tgt === b || b.tgt === a || b.tgt?.side === 'P' || a.tgt?.side === 'P');
}
export const targets = (a, x, z, r) => near(x, z, r + MAXRAD).filter(e => dist2(e.x, e.z, x, z) <= r + e.rad && !e.hidden && foe(a, e));
// 거점 i의 살아 있는 수비병
export const guards = i => G.ents.filter(e => e.post === i && alive(e));
const proj = []; const later = []; export const after = (t, f) => later.push({ t, f }); export const clearCombat = () => { for (const p of proj) p.m.end(); proj.length = later.length = 0; zones.length = 0; }; const zones = [];
// 마을은 안전지대: 몹은 들어오지 못하고, 안팎으로 서로 때리지 못한다
export const haven = e => { const t = G.map.town; return !!t && dist2(e.x, e.z, t.x, t.z) < t.r; }; let havT = -99;
// 보호막이 모두 막은 공격도 맞은 것으로 친다. 그러지 않으면 자동 사냥이 '때리지 못하는 적'으로 보고 외면하고, 적은 싸우는 중에 회복한다
function touched(a, b, o) { b.lastHit = G.time; if (a.kind === 'player') { a.inCombat = G.time; if (!o.dot && !o.refl) a.dealt = G.time; } if (b.kind === 'player') { b.inCombat = G.time; if (a !== b) a.hitP = b.hurtT = G.time; } }
export function damage(a, b, mult, o = {}) {
  if (!o.dot && a !== b && (a.kind === 'player' && b.kind === 'mob' && haven(a) || b.kind === 'player' && a.kind === 'mob' && haven(b))) { if (a.kind === 'player' && !(G.time >= havT && G.time - havT < 6)) { havT = G.time; toast('마을 안에서는 싸울 수 없습니다', 'bad'); } return 0; }
  if (!alive(b) || (a !== b && !o.force && !foe(a, b))) return 0; if (b.kind === 'player' && G.siege?.done) return 0; // 승패가 난 뒤 결과창을 보는 동안에는 다치지 않는다
  const pl = a.kind === 'player', d = G.d;
  if (b.kind === 'player' && !o.dot && chance(d.eva)) { num(b, '회피', 'miss'); return 0; }
  const K = FIGHT.armor.base + FIGHT.armor.lv * (a.lv || 1), Q = FIGHT.gap; let v = a.atk * mult * rnd(...FIGHT.roll) * K / (K + b.def * (o.pen ? .5 : 1)); let crit = false;
  if (!o.dot) { const c = pl ? d.crit + (o.crit || 0) : FOE.rank.crit[a.rank || 0]; if (chance(c)) { crit = true; v *= pl ? d.critd : FIGHT.critd; } } else if (pl) v *= d.poisond;
  if (pl && b.rank === 2) v *= 1 + d.bossd; if (b.kind === 'gate') v *= pl ? FIGHT.gate.hero : FIGHT.gate.other; const dl = (a.lv || 1) - (b.lv || 1); if (dl < -Q.from) v *= Math.max(Q.min, 1 + (dl + Q.from) * Q.step); v = Math.max(1, Math.round(v * dmgK(a, b)));
  if (o.flat) v = Math.max(1, Math.round(o.flat));
  if (b.guard) v = Math.round(v * b.guard);
  if (b.shield > 0) { const q = Math.min(b.shield, v); b.shield -= q; v -= q; if (b.kind === 'player') num(b, Math.round(q), 'shield'); if (b.shield <= 0) { delete b.buffs?.shield; } if (!v) { touched(a, b, o); return 0; } }
  b.hp -= v; b.flash = 1; b.lastHit = G.time; b.lastBy = a; if (b.st === 'idle' && b.kind !== 'gate') setSt(b, 'hit', .25);
  num(b, fmt(v), b.kind === 'player' ? 'player' : o.dot ? 'dot' : a.kind !== 'player' ? 'ally' : crit ? (v > a.atk * 4 ? 'big' : 'crit') : o.skill ? 'skill' : 'hit');
  if (b.onHurt && !o.dot && !o.refl) b.onHurt(a, v); if (a.onHit && !o.refl) a.onHit(b, v);
  if (pl) { a.inCombat = G.time; if (!o.dot && !o.refl) a.dealt = G.time; if (d.lifesteal && !o.dot) heal(a, v * d.lifesteal, true); if (d.onpoison && !o.dot) addDot(a, b, d.onpoison * FIGHT.onpoison.k, FIGHT.onpoison.t, 'poison'); if (crit) G.gfx.shake(.09); }
  if (b.kind === 'player') { b.inCombat = G.time; if (a !== b) { a.hitP = b.hurtT = G.time; } if (d.reflect && a !== b && !o.dot && !o.refl) damage(b, a, (v / dmgK(a, b) / Math.max(1, b.atk)) * d.reflect * FIGHT.reflect, { refl: 1, force: 1 }); if (v > b.maxhp * .06) { G.gfx.shake(.16); emit('hurt'); } }
  const h = G.map.h(b.x, b.z) + (b.m?.height || 1.6) * .55; if (!o.dot) burst(b.x, h, b.z, crit ? 11 : 5, o.el || 'phys', { sp: crit ? 4.5 : 3 });
  if (b.ai && !o.dot) emit('aggro', b, a); if (b.hp <= 0) emit('die', b, a); return v;
}
// 적의 독: 한 번 걸리면 얼마 동안 최대 생명력의 일부를 잃는다. 걸려 있는 동안에는 겹치거나 늘어나지 않는다
const VENOM = FIGHT.venom;
export function envenom(a, b) {
  if (b.kind !== 'player') { addDot(a, b, VENOM.ally.m, VENOM.ally.t, 'poison'); return; } if (!alive(b) || b.dots?.poison || !chance(VENOM.p)) return;
  (b.dots ||= {}).poison = { a, m: VENOM.ally.m, pc: VENOM.k * clamp(1 + (a.lv - b.lv) * VENOM.lv, ...VENOM.lim) * VENOM.rank[a.rank || 0], t: VENOM.t, n: FIGHT.dot, el: 'poison' }; num(b, '중독', 'dot');
}
export function heal(e, v, quiet) { if (!alive(e)) return; const q = Math.min(v, e.maxhp - e.hp); e.hp += q; if (!quiet && v >= 1) num(e, '+' + fmt(v), 'heal'); }
export function addDot(a, b, m, dur, el) { if (!alive(b) || b.kind === 'gate') return; (b.dots ||= {})[el] = { a, m, t: dur, n: .5, el }; }
export function cc(b, k, t) { if (!alive(b) || b.kind === 'gate') return; const q = FOE.rank.cc[b.rank || 0]; (b.cc ||= {})[k] = Math.max(b.cc[k] || 0, t * q); if (k === 'stun' || k === 'freeze') { if (b.st === 'atk' && b.rank < 2) setSt(b, 'idle'); } }
export const stunned = e => e.cc && (e.cc.stun > 0 || e.cc.freeze > 0);
export function setSt(e, s, d) { if (e.st === 'die') return; e.st = s; e.stT = 0; e.stD = d || .8; }
export function buff(e, id, mods, dur, info = {}) { (e.buffs ||= {})[id] = { mods, t: dur, dur, ...info }; if (mods.shield) { e.shield = Math.max(e.shield || 0, e.maxhp * mods.shield); /* 남은 보호막이 더 두꺼우면 그대로 둔다 */ } if (e.kind === 'player') { if (id !== 'x') { const m = { ...mods }; delete m.shield; e.buffs[id].mods = m; } calc(); } else if (e.base) applyMods(e); }
export function applyMods(e) { const m = {}; for (const k in e.buffs) for (const q in e.buffs[k].mods) m[q] = (m[q] || 0) + e.buffs[k].mods[q]; e.atk = e.base.atk * (1 + (m.atk || 0)); e.def = e.base.def * (1 + (m.def || 0)); e.asM = 1 + (m.aspd || 0); e.spd = e.base.spd * (1 + (m.spd || 0)); }
export function dropBuff(e, id) { if (!e.buffs?.[id]) return; delete e.buffs[id]; if (id === 'form') emit('look'); if (e.kind === 'player') calc(); else if (e.base) applyMods(e); }
// ── 투사체 ──
export function shoot(a, o) { // o: {x,z,dir,spd,range,shape,el,hit(e),pierce,homing,tgt,burst}
  const m = missile(o.shape || 'orb', o.el || 'phys'); proj.push({ a, m, x: o.x ?? a.x, z: o.z ?? a.z, dir: o.dir, spd: o.spd || 15, left: o.range || 10, y: o.y ?? 1.1, hit: new Set(), ...o });
}
function updProj(dt) {
  for (let i = proj.length - 1; i >= 0; i--) {
    const p = proj[i]; let end = false; if (p.homing && alive(p.tgt)) { const w = Math.atan2(p.tgt.x - p.x, p.tgt.z - p.z); p.dir += clamp(angDiff(p.dir, w), -dt * 14, dt * 14); p.left = Math.max(p.left, .5); }
    const s = p.spd * dt; p.x += Math.sin(p.dir) * s; p.z += Math.cos(p.dir) * s; p.left -= s; p.age = (p.age || 0) + dt; const y = G.map.h(p.x, p.z); p.m.set(p.x, y + p.y, p.z, p.dir);
    if (G.map.type === 'dungeon' && !G.map.floorAt(Math.floor(p.x), Math.floor(p.z))) end = true;
    if (!end) for (const e of near(p.x, p.z, (p.w || .45) + MAXRAD)) { if (p.only ? e !== p.tgt : !foe(p.a, e)) continue; if (p.hit.has(e) || !alive(e) || dist2(e.x, e.z, p.x, p.z) > e.rad + (p.w || .45)) continue; p.hit.add(e); p.onHit(e); if (p.hit.size > (p.pierce || 0)) { end = true; break; } }
    if (p.left <= 0 || p.age > 3) end = true; if (end) { p.onEnd?.(p.x, p.z); p.m.end(); proj.splice(i, 1); }
  }
}
// ── 장판/지연 ──
export function zone(o) { zones.push({ t: 0, n: 0, ...o }); }
export function updCombat(dt) {
  updProj(dt); for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; if ((l.t -= dt) <= 0) { later.splice(i, 1); l.f(); } }
  for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t += dt; if (z.follow) { z.x = z.follow.x; z.z = z.follow.z; } while (z.n < z.ticks && z.t >= (z.delay || 0) + z.n * z.gap) { z.tick(z.n++, z); } if (z.n >= z.ticks) zones.splice(i, 1); }
}
export function updStatus(e, dt) {
  if (e.cc) for (const k in e.cc) if ((e.cc[k] -= dt) <= 0) delete e.cc[k];
  e.fxTint = e.cc?.freeze > 0 ? [.55, .85, 1.5] : e.dots?.poison ? [.75, 1.25, .6] : e.cc?.slow > 0 ? [.8, .92, 1.2] : null;
  if (e.dots) for (const k in e.dots) { const d = e.dots[k]; d.t -= dt; if ((d.n -= dt) <= 0) { d.n += FIGHT.dot; damage(d.a, e, d.m, { dot: 1, el: d.el, flat: d.pc && e.maxhp * d.pc }); if (!e.dots) return; } if (d.t <= 0) delete e.dots[k]; }
  if (e.buffs) for (const k in e.buffs) { const b = e.buffs[k]; if ((b.t -= dt) <= 0) { dropBuff(e, k); if (b.sh && !Object.values(e.buffs).some(q => q.sh)) e.shield = 0; /* 다른 보호막 무공이 이어지고 있으면 남긴다 */ } }
}
// ── 무공 시전 ──
export function skillInfo(id) { const k = SK[id], s = G.s.sk[id], st = G.d.st[k.st], lv = s?.lv || 1; return { k, lv, st, cap: skillCap(k, st), pow: skillPow(k, lv, st), cost: Math.round(k.mp * (1 + SKL.cost * (lv - 1))), cd: (k.cd || 0) * SLOW * (1 - G.d.cdr) * (1 - Math.min(SKL.cd.max, lv * SKL.cd.lv)) }; }
// 강화 무공의 효과 배수와 치유 무공의 회복량(최대 생명력의 비율)
export const buffPow = i => (1 + SKL.buff.lv * (i.lv - 1)) * (1 + i.st * SKL.buff.stat);
export const healPow = (k, i) => k.heal * HEALK * (1 + SKL.heal.lv * (i.lv - 1)) * (1 + i.st * SKL.heal.stat) * G.d.heal;
export const skNeed = lv => Math.round(SKL.need[0] * Math.pow(lv, SKL.need[1]));
export function gainSkill(id, n = 1) { const s = G.s.sk[id], { cap, k } = skillInfo(id); if (!s || s.lv >= cap) return; s.xp += n; if (s.xp >= skNeed(s.lv)) { s.xp = 0; s.lv++; log(`『${k.n}』의 성취가 ${s.lv}성에 이르렀다!`, 'good'); emit('skillup', id); calc(); } }
const face = (p, t) => { if (t) p.dir = Math.atan2(t.x - p.x, t.z - p.z); };
export function canCast(id) { const p = G.p, i = skillInfo(id); return alive(p) && !stunned(p) && !(p.cds[id] > 0) && p.mp >= i.cost && !(p.lock > 0) && i.k.t !== 'passive'; }
export function cast(id, aim) {
  const p = G.p, i = skillInfo(id), k = i.k; if (!alive(p) || k.t === 'passive') return false; if (p.cds[id] > 0 || p.lock > 0 || stunned(p)) return false; if (p.mp < i.cost) { if (!aim?.auto) toast('내력이 부족합니다', 'bad'); return false; }
  let t = alive(p.target) && foe(p, p.target) ? p.target : null; const K = SKIND[k.t], self = onSelf(k), rng_ = self ? 0 : Math.max(k.r || 2, K.min || 0);
  if (!self && !t) { let b = null, bd = Math.max(rng_, 6) + 2; for (const e of near(p.x, p.z, bd)) if (e.kind !== 'gate') { const d = dist(p, e); if (d < bd && foe(p, e)) { bd = d; b = e; } } t = b; if (b) p.target = b; if (!t && !K.free) { if (!aim?.auto) toast('대상이 없습니다', 'bad'); return false; } }
  if (!self && t && !K.free) { const d = dist(p, t) - t.rad; if (d > rng_ + .35) { if (!aim?.auto) p.cmd = { t: 'skill', id, e: t }; return false; } }
  face(p, self && k.t !== 'nova' ? null : t); p.mp -= i.cost; p.cds[id] = i.cd; const melee = K.melee, D = melee ? .46 : .55; p.lock = D * .85; p.m.combo = (p.m.combo || 0) + 1; setSt(p, melee ? 'atk' : 'cast', D); p.atkCd = Math.max(p.atkCd, D); gainSkill(id, SLOW); emit('cast', id); num(p, k.n, 'name'); sfx(melee ? 'swing' : k.el === 'thunder' ? 'bolt' : K.snd || 'cast');
  const tx = t ? t.x : p.x + Math.sin(p.dir) * 5, tz = t ? t.z : p.z + Math.cos(p.dir) * 5; if (!melee && k.cd > 8) decal(k.el === 'nature' || k.el === 'poison' ? 'talisman' : 'bagua', p.x, p.z, 1.7, EL[k.el][1], .8, { spin: 2.5, follow: p });
  after(D * .42, () => { if (alive(p)) RUN[k.t](p, k, i, t, tx, tz); }); return true;
}
const apply = (p, k, e) => { if (k.stun) cc(e, 'stun', k.stun); if (k.freeze) cc(e, 'freeze', k.freeze); if (k.slow) cc(e, 'slow', SKL.time.slow); if (k.root) cc(e, 'root', k.root); if (k.poison) addDot(p, e, k.poison, SKL.time.poison, 'poison'); if (k.burn) addDot(p, e, k.burn, SKL.time.burn, 'fire'); if (k.bleed) addDot(p, e, k.bleed, SKL.time.bleed, 'blood'); };
const strike = (p, k, i, e, m = k.m) => { const v = damage(p, e, m * i.pow, { el: k.el, skill: 1, crit: k.crit }); if (v) apply(p, k, e); return v; };
export const RUN = {
  hit(p, k, i, t) { const n = k.hits || 1; for (let j = 0; j < n; j++) after(j * Math.min(.11, .7 / n), () => { if (!alive(t) || dist(p, t) > 5) return; const y = G.map.h(p.x, p.z) + 1; slash(p.x, y, p.z, p.dir, 2.1 + (n < 3 ? .5 : 0), 2.3, k.el, { flip: j % 2, roll: rnd(-.8, .8), dur: .26 }); strike(p, k, i, t); if (n < 3) ring(t.x, t.z, 1.6, EL[k.el][1], .3); if (k.el === 'petal') burst(t.x, y, t.z, 6, 'petal', { tex: 3, solid: 1, g: -1, life: 2, size: .8 }); sfx('hit'); }); if (k.selfdmg) { p.hp = Math.max(1, p.hp - p.maxhp * k.selfdmg); } },
  cone(p, k, i) { const n = k.hits || 1; for (let j = 0; j < n; j++) after(j * .13, () => { const y = G.map.h(p.x, p.z) + .9; slash(p.x, y, p.z, p.dir, k.r, k.a, k.el, { flip: j % 2, roll: rnd(-.25, .25), dur: .32 }); for (let q = 0; q < 14; q++) { const a = p.dir + rnd(-k.a / 2, k.a / 2); part(p.x, y, p.z, Math.sin(a) * k.r * 3, rnd(0, 1), Math.cos(a) * k.r * 3, .35, .3, pick(EL[k.el]), k.el === 'petal' ? 3 : 0); } for (const e of targets(p, p.x, p.z, k.r)) if (Math.abs(angDiff(p.dir, Math.atan2(e.x - p.x, e.z - p.z))) < k.a / 2 + .25) strike(p, k, i, e); sfx('hit'); }); },
  nova(p, k, i) { const n = k.hits || 1; for (let j = 0; j < n; j++) after(j * .16, () => { const y = G.map.h(p.x, p.z) + .9; for (let q = 0; q < 2; q++) slash(p.x, y + q * .25, p.z, R() * TAU, k.a * .92, 5.2, k.el, { roll: rnd(-.12, .12), dur: .38 }); ring(p.x, p.z, k.a, EL[k.el][1], .4); burst(p.x, y, p.z, 26, k.el, { sp: k.a * 2.2, size: 1.3 }); for (const e of targets(p, p.x, p.z, k.a)) strike(p, k, i, e); G.gfx.shake(.13); sfx('boom'); }); if (k.selfheal) heal(p, p.maxhp * k.selfheal * HEALK * G.d.heal); },
  proj(p, k, i, t, tx, tz) { const n = k.n_ || 1; for (let j = 0; j < n; j++) after(k.spread ? 0 : j * .12, () => { const off = k.spread ? (n > 1 ? (j / (n - 1) - .5) * k.spread : 0) : 0; const dir = Math.atan2((alive(t) ? t.x : tx) - p.x, (alive(t) ? t.z : tz) - p.z) + off; shoot(p, { dir, shape: k.shape, el: k.el, range: k.r + 3, spd: k.shape === 'wave' ? 13 : k.shape === 'orb' ? 14 : 20, pierce: k.pierce || 0, homing: k.homing, tgt: t, w: k.shape === 'wave' ? 1.15 : k.shape === 'dragon' || k.shape === 'fist' ? .9 : .45, onHit: e => { if (k.burst) return; strike(p, k, i, e); }, onEnd: (x, z) => { if (k.burst) { ring(x, z, k.burst, EL[k.el][1], .35); burst(x, G.map.h(x, z) + 1, z, 22, k.el, { sp: 5, size: 1.5 }); for (const e of targets(p, x, z, k.burst)) strike(p, k, i, e); sfx('boom'); } } }); }); },
  aoe(p, k, i, t, tx, tz) { const self = k.r === 0, r = k.a, n = k.ticks || 1, x = self ? p.x : tx, z = self ? p.z : tz, big = k.cd > 20; decal(k.el === 'holy' || k.el === 'thunder' || k.el === 'fire' ? 'bagua' : 'talisman', x, z, r * 1.1, EL[k.el][1], (k.delay || 0) + n * .33 + .5, { spin: .7, follow: self ? p : null }); if (big) { pillar(x, z, r, EL[k.el][1], 1.3, 7); G.gfx.shake(.2); } zone({ x, z, ticks: n, gap: .33, delay: k.delay || .05, follow: self ? p : null, tick: (q, Z) => { areaFx(k.fx, Z.x, Z.z, r, k.el, q); if (n === 1) { ring(Z.x, Z.z, r, EL[k.el][1], .5); decal('crack', Z.x, Z.z, r, EL[k.el][0], 1.1, { in: .02 }); G.gfx.shake(.22); } const l = targets(p, Z.x, Z.z, r); for (const e of l) strike(p, k, i, e); if (k.selfheal && l.length) heal(p, p.maxhp * k.selfheal * HEALK * G.d.heal); sfx(k.el === 'thunder' ? 'bolt' : 'boom'); } }); },
  chain(p, k, i, t) { let from = p, cur = t; const hit = new Set(); const go = n => { if (!alive(cur) || n <= 0) return; hit.add(cur); const A = [from.x, G.map.h(from.x, from.z) + 1.1, from.z], B = [cur.x, G.map.h(cur.x, cur.z) + 1, cur.z]; bolt(A, B, k.el, k.fx === 'bolt' ? .15 : .06, .25); burst(B[0], B[1], B[2], 10, k.el, { sp: 4, tex: k.el === 'nature' ? 7 : undefined }); strike(p, k, i, cur); sfx(k.fx === 'bolt' ? 'bolt' : 'hit'); from = cur; let b = null, bd = 6.5; for (const e of near(cur.x, cur.z, bd)) if (foe(p, e) && !hit.has(e)) { const d = dist(cur, e); if (d < bd) { bd = d; b = e; } } cur = b; after(.09, () => go(n - 1)); }; go(k.n_); },
  dash(p, k, i, t, tx, tz) { const d = Math.max(0, dist2(p.x, p.z, tx, tz) - 1.1), n = 10; let [x, z] = [p.x, p.z]; for (let q = 1; q <= n; q++) { const X = p.x + Math.sin(p.dir) * d * q / n, Z = p.z + Math.cos(p.dir) * d * q / n; if (!G.map.ok(X, Z)) break; for (let j = 0; j < 3; j++) part(X, G.map.h(X, Z) + rnd(.3, 1.5), Z, 0, .3, 0, .45, .5, pick(EL[k.el]), 0, { a: .7 }); x = X; z = Z; } place(p, x, z); const y = G.map.h(x, z) + .9; for (let q = 0; q < 3; q++) slash(x, y + q * .2, z, p.dir + q * 2, k.a * 1.05, 3.6, k.el, { roll: rnd(-.5, .5), dur: .34 }); ring(x, z, k.a, EL[k.el][1], .35); for (const e of targets(p, x, z, k.a)) strike(p, k, i, e); G.gfx.shake(.14); sfx('boom'); },
  blink(p, k, i, t, tx, tz) { const dir = t ? Math.atan2(p.x - t.x, p.z - t.z) : p.dir, x0 = p.x, z0 = p.z, G_ = (G.siege?.gates || []).filter(alive), shut_ = Z => G_.some(g => (z0 - g.z) * (Z - g.z) <= 0); /* 살아 있는 성문과 그 옆 성벽은 넘지 못한다 */ for (let d = k.r; d > 1; d--) { const X = p.x + Math.sin(dir) * d, Z = p.z + Math.cos(dir) * d; if (G.map.reachable(X, Z) && !shut_(Z)) { place(p, X, Z); break; } } pillar(p.x, p.z, .8, EL[k.el][1], .5, 4); ring(x0, z0, k.a, EL[k.el][1], .4); burst(x0, G.map.h(x0, z0) + 1, z0, 30, k.el, { sp: 6, size: 1.4 }); for (const e of targets(p, x0, z0, k.a)) strike(p, k, i, e); p.cmd = null; },
  buff(p, k, i) { const m = {}, q = buffPow(i); for (const a in k.mods) m[a] = k.mods[a] < 0 ? k.mods[a] : k.mods[a] * q; const info = { n: k.n, h: k.h, c: EL[k.el][0], sh: !!m.shield }; if (k.form) { info.form = k.form; buff(p, 'form', m, k.dur, info); emit('look'); } else buff(p, k.id, m, k.dur, info); pillar(p.x, p.z, 1, EL[k.el][1], .9, 5, p); ring(p.x, p.z, 2.2, EL[k.el][0]); burst(p.x, G.map.h(p.x, p.z) + 1, p.z, 22, k.el, { sp: 2.5, up: 2, g: 0 }); if (k.party) for (const e of near(p.x, p.z, 14)) if (e.side === 'P' && e !== p && dist(e, p) < 14) buff(e, k.id, m, k.dur, info); if (k.taunt) for (const e of targets(p, p.x, p.z, k.taunt)) { e.tgt = p; } },
  heal(p, k, i) { const v = healPow(k, i); const f = e => { heal(e, e.maxhp * v); pillar(e.x, e.z, .9, '#7dff8a', .8, 4, e); for (let q = 0; q < 12; q++) part(e.x + rnd(-.6, .6), G.map.h(e.x, e.z) + rnd(0, 1), e.z + rnd(-.6, .6), 0, 1.5, 0, .8, .25, '#b0ffb0', 1, { g: 0 }); }; f(p); if (k.party) for (const e of near(p.x, p.z, 12)) if (e.side === 'P' && e !== p && dist(e, p) < 12) f(e); },
  summon(p, k, i) { emit('summon', k, i); },
};
