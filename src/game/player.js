// 플레이어 조작 · 자동 사냥 · 성장 · 전리품
import { G, on, emit, log, toast } from '../core/g.js';
import { clamp, dist, dist2, rnd, rint, R, chance, TAU, pick, fmt, josa } from '../core/util.js';
import { CLASSES, SK, skillsOf, SECT_REQ } from '../data/skills.js';
import { FAC, SPECIES, isDemon } from '../data/factions.js';
import { ST, HEALS, RAR, makeItem, rollRarity, rollStack, itemName, itemPrice, itemScore, WT_CLASS } from '../data/items.js';
import { MAXLV, xpNeed, mobXp, mapInfo } from '../data/world.js';
import { calc } from './stats.js';
import { haven, alive, foe, damage, heal, setSt, stunned, shoot, updStatus, buff, cast, canCast, after, skillInfo } from './combat.js';
import { stepTo, glide, spdOf, removeEnt, mkAlly, playerLook } from './ents.js';
import { killRep, isFriend, isFriendFac, att, maxSects, liveSects } from './faction.js';
import { slash, decal, levelUpFx, pillar, burst, part, ring } from '../gfx/fx.js';
import { num, say } from '../gfx/overlay.js';
import { sfx } from '../core/audio.js';
import { save, mine } from './save.js'; import { sell } from './ops.js'; import { needMend, mendWorn } from './wear.js';
import { perish } from './corpse.js';
import { SLOW, POTCD, REWARD, HERB } from './tempo.js';
import { prof, pickProf, condOk, onMe } from './prof.js';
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
  else if (k === 'tele') { if (G.siege || G.trial) { toast('여기서는 사용할 수 없습니다', 'bad'); return false; } warp(...G.map.random(20, p.x, p.z)); }
  else if (k === 'manual') { s.sp++; toast('무공 점수 +1', 'good'); } else return false;
  s.bag[k]--; emit('bag'); emit('used', k); return true;
}
function autoPot(p) {
  const s = G.s, A = prof(), run = A.flee !== 'none';
  // 위급하면 귀환: 회복약으로도 버티지 못할 때 부적으로 빠져나온다
  const scary = run && G.ents.some(e => e.tgt === p && alive(e) && (e.rank === 2 ? !want(e, p) || e.lv > p.lv : e.rank === 1 && danger(e) > cap_(p))); if (G.auto && run && !p.warp && p.hp < p.maxhp * (scary ? Math.min(.8, A.fleeAt + .25) : A.fleeAt) && !G.siege && !G.trial && !inTown()) { const w = A.flee === 'tele' ? 'tele' : 'ret'; const k = !hunted(p) ? null : s.bag[w] ? w : s.bag.ret ? 'ret' : s.bag.tele ? 'tele' : null; if (k) { const at = spotAt(); toast(k === 'ret' ? '위급하여 마을로 귀환했습니다' : '위급하여 몸을 피했습니다', 'bad'); useItem(k); if (k === 'tele') p.rest = 1; else G.sup = 1; fled(at, k === 'tele'); return; } }
  if (A.pot && p.hp < p.maxhp * A.pot) { const fit = k => p.lv >= ST[k].lv * .7; for (const k of [...HEALS.filter(fit).reverse(), ...HEALS.filter(k => !fit(k))]) if (s.bag[k] > 0 && useItem(k)) break; } if (G.auto && s.set.autoRet && !G.siege && !G.trial && !p.warp && !inTown() && s.bag.ret > 0) { const why = errand(p); if (why) { const at = spotAt(); toast(`${why} 마을에 다녀옵니다`, 'bad'); useItem('ret'); G.back = at; G.sup = 1; return; } } if (A.mpot && p.mp < p.maxmp * A.mpot && s.bag.mp1) useItem('mp1'); if (G.auto && A.buffPot && G.time - p.inCombat < 5) for (const k of ['haste', 'brave']) if (s.bag[k] && !p.buffs[k]) { useItem(k); break; } }
// 위급해서 귀환했으면 회복한 뒤 있던 자리로 돌아간다. 5분 안에 세 번 쫓겨 오면 버거운 곳으로 보고 그만둔다
// 사냥 자리: 자동을 켠 곳이다. 이 둘레만 걸어 다니며 보이는 적을 잡는다. 순간이동은 피신과 보급에서 돌아올 때만 한다
const ROAM = 16, LEASH = 26, SIGHT = 15;
const setSpot = (x, z) => { G.spot = { m: G.map.id, x, z }; G.p.quiet = G.time; }, spotHere = () => G.spot?.m === G.map.id ? G.spot : null;
const spotAt = () => { const s = spotHere() || G.p; return { m: G.map.id, x: s.x, z: s.z }; };
const strayed = e => { const s = G.auto && G.map.type !== 'x' && !G.siege && !G.trial && G.postGoal == null && spotHere(); return !!s && dist2(e.x, e.z, s.x, s.z) > LEASH; };
// 마을 심부름: 약이 떨어지거나, 가방이 차거나, 장비가 닳으면 귀환 부적으로 마을에 가서 한꺼번에 처리하고 돌아온다
export const junk = r => G.s.inv.filter(i => i.r < r && !i.lock && !i.e && !betterThan(i));
let supT = -1e4; const heals = () => HEALS.reduce((a, k) => a + (G.s.bag[k] || 0), 0);
function errand(p) { const s = G.s; if (prof().pot && !heals() && p.hp < p.maxhp * .4) return '회복약이 떨어져'; if (G.time >= supT && G.time - supT < 600) return null; if (s.set.sellR && s.inv.length >= INVMAX - 5 && junk(s.set.sellR).length >= 20) return '가방이 가득 차'; return s.set.autoMend && needMend() ? '장비가 닳아' : null; }
function supply() {
  const s = G.s, p = G.p, d = G.d.price, did = []; G.sup = 0; supT = G.time; const get = (k, n) => { const c = Math.round(ST[k].p * n * d); if (n < 1 || s.gold < c) return false; s.gold -= c; s.bag[k] = (s.bag[k] || 0) + n; did.push(`${ST[k].n} ${n}개 구입`); return true; };
  if (s.set.sellR) { const l = junk(s.set.sellR); if (l.length) did.push(`장비 ${l.length}개를 ${fmt(sell(l))}냥에 판매`); }
  get('ret', 3 - (s.bag.ret || 0)); if (heals() < 30) { const k = [...HEALS].reverse().find(k => p.lv >= ST[k].lv && s.gold >= Math.round(ST[k].p * 50 * d)); if (k) get(k, 50); else get('hp1', Math.min(50, Math.floor(s.gold / (ST.hp1.p * d + .1)))); }
  if (prof().flee === 'tele') get('tele', 5 - (s.bag.tele || 0)); if (s.set.autoMend) { const r = mendWorn(); if (r.n) did.push(`장비 ${r.n}개 수리`); }
  if (did.length) { log(`마을 볼일: ${did.join(', ')}`, 'item'); emit('bag'); } if (heals() >= 5) return true;
  G.back = null; G.auto = false; emit('auto'); toast('금화가 모자라 회복약을 사지 못했습니다', 'bad'); return false;
}
let flT = []; function fled(at, near) { flT = flT.filter(t => t <= G.time && G.time - t < 300); flT.push(G.time); if (flT.length < 3) { G.back = at; return; } flT = []; G.postGoal = G.spot = null; toast(near ? '너무 위험한 곳이라 돌아가지 않고 다른 자리에서 사냥합니다' : '너무 위험한 곳이라 돌아가지 않습니다. 더 쉬운 자리를 찾아보세요', 'bad'); }
function goBack() { const b = G.back; G.back = null; toast('사냥하던 자리로 돌아갑니다', 'good'); if (b.m === G.map.id) warp(b.x, b.z); else { sfx('port'); emit('fade'); emit('go', b.m, [b.x, b.z]); } setSpot(b.x, b.z); return true; }
on('auto', () => { G.back = G.spot = null; G.sup = 0; if (G.p) G.p.seek = 0; });
export const inTown = () => { const t = G.map.town; return t && dist2(G.p.x, G.p.z, t.x, t.z) < t.r; };
export function goTo(x, z, then) { const p = G.p; p.path = G.map.path(p.x, p.z, x, z, 9000); p.cmd = { t: 'move', then }; }
// ── 순간이동(축지) ── 기를 모은 뒤 떠난다. 떠난 자리와 도착한 자리에 빛기둥이 선다
export function warpFx(p, in_) { const y = G.map.h(p.x, p.z); pillar(p.x, p.z, in_ ? 1.5 : 1, '#8fd0ff', in_ ? 1.1 : .7, 9); ring(p.x, p.z, in_ ? 3.4 : 2, '#c8ecff', .7); burst(p.x, y + 1, p.z, in_ ? 34 : 20, ['#ffffff', '#8fd0ff', '#5a90ff'], { sp: in_ ? 5 : 3, up: 2, g: 0 }); if (in_) { sfx('port'); emit('warp'); } }
export function warp(x, z, then, wait = .35) { const p = G.p; if (p.dead) return; p.warp = { x, z, t: wait, then }; p.cmd = null; p.path = null; p.target = null; setSt(p, 'cast', wait); warpFx(p); if (wait > 1) decal('bagua', p.x, p.z, 1.9, '#8fd0ff', wait, { spin: 4, follow: p }); num(p, '순간이동', 'warp'); }
function arrive(p) { p.trek = 0; const w = p.warp; p.warp = null; p.x = w.x; p.z = w.z; p.autoT = .5; p.wd = null; for (const e of G.ents) if (e.kind === 'ally') { [e.x, e.z] = G.map.near(p.x, p.z, 2); e.path = null; e.tgt = null; } else if (e.tgt === p && dist(e, p) > 20) { e.tgt = null; if (!e.side && !e.war) e.back = 1; } warpFx(p, 1); w.then?.(); }
// 가고 싶은 곳으로: 들판과 던전은 순간이동, 공성전과 비무대는 걸어서
export function travelTo(x, z, then) { G.postGoal = G.back = G.spot = null; if (G.siege || G.trial) { goTo(x, z, then); return true; } const hot = G.time - (G.p.hurtT ?? -9) < 3; warp(x, z, then, hot ? 1.5 : .35); return true; }
function chase(p, e, r, dt) { const d = dist(p, e) - e.rad; if (d <= r && !(e.kind === 'mob' && haven(p) && !haven(e)) && (r < 3 || G.map.type !== 'dungeon' || G.map.los(p.x, p.z, e.x, e.z))) { p.path = null; return true; } if (!p.path || (p.rp -= dt) <= 0) { p.path = G.map.path(p.x, p.z, e.x, e.z, 5000); p.rp = .55; } walk(p, dt); return false; }
function walk(p, dt) { let left = dt; while (p.path?.length) { const n = p.path[0]; if (stepTo(p, n[0], n[1], left)) { p.path.shift(); if (!p.path.length) return true; } if (p.stuck > .5) { p.stuck = 0; p.path = null; return true; } return false; } return true; }
export function updPlayer(dt) {
  const p = G.p, s = G.s, d = G.d; p.stT += dt; if (p.dead) return; updStatus(p, dt); if (p.dead) return; for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] -= dt; if (p.lock > 0) p.lock -= dt; if (p.atkCd > 0) p.atkCd -= dt;
  const calm = G.time - p.inCombat > 4, town = inTown(); p.safe = town; const sick = p.dots && Object.keys(p.dots).length; /* 중독·화상·출혈이 풀릴 때까지는 마을에서도 쉬지 못한다 */ p.hp = Math.min(p.maxhp, p.hp + p.maxhp * (d.hpreg + (sick ? 0 : (calm ? .02 : 0) + (town ? .06 : 0))) * dt); p.mp = Math.min(p.maxmp, p.mp + (d.mpreg * (calm ? 2 : 1) + p.maxmp * (d.mpregp + (town ? .06 : 0))) * dt);
  if ((p.potT = (p.potT || 0) - dt) <= 0) { p.potT = .3; pickProf(p); autoPot(p); if (G.p !== p) return; } if (p.warp && (p.warp.t -= dt) <= 0) arrive(p); if (p.warp) return; if (stunned(p)) return; const busy = (p.st === 'atk' || p.st === 'cast') && p.stT < p.stD;
  const J = G.input; if (J && (J.x || J.y) && !(p.lock > 0)) { const l = Math.min(1, Math.hypot(J.x, J.y)), a = Math.atan2(J.x + J.y, J.y - J.x); if (l > .15) { leavePost(p); G.spot = null; p.trek = 0; p.cmd = null; p.path = null; p.manual = G.time; if (busy) p.st = 'idle'; const q = spdOf(p) * (.4 + .6 * l) * dt; p.dir = a; if (p.st !== 'run') setSt(p, 'run'); if (!(p.cc?.root > 0)) glide(p, a, q); return; } }
  if (G.auto && !inTown()) watchdog(p, dt); if (busy) return; if (p.st !== 'idle' && p.st !== 'run') setSt(p, 'idle'); const c = p.cmd;
  if (c) {
    if (c.t === 'move') { if (c.roam && G.auto && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .3; if (autoTarget(p, SIGHT)) { p.cmd = null; p.path = null; p.autoT = 0; return; } } if (G.auto && !G.siege && G.postGoal == null && G.ents.some(e => onMe(e, p))) { p.cmd = null; p.path = null; return; } if (walk(p, dt)) { p.cmd = null; setSt(p, 'idle'); c.then?.(); } return; }
    if (c.t === 'talk') { if (dist(p, c.e) < 2.6) { p.cmd = null; p.path = null; p.dir = Math.atan2(c.e.x - p.x, c.e.z - p.z); c.e.dir = p.dir + Math.PI; setSt(p, 'idle'); emit('talk', c.e); } else chase(p, c.e, 1.9, dt); return; }
    if (c.t === 'skill') { if (!alive(c.e)) { p.cmd = null; return; } const k = SK[c.id]; if (chase(p, c.e, Math.max(1.6, (k.r || 2)), dt)) { p.cmd = { t: 'atk', e: c.e }; p.target = c.e; cast(c.id, { auto: 1 }); } return; }
    if (c.t === 'atk') { const t = c.e; if (!alive(t) || !foe(p, t) || (G.auto && (t.back || (!c.man && postFar(t))))) { p.cmd = null; if (p.target === t) p.target = null; setSt(p, 'idle'); return; } p.target = t; if (G.auto && !c.man && (p.reT = (p.reT || 0) - dt) <= 0) { p.reT = .4; if (!onMe(t, p) || prof().pri === 'strong') { const n = autoTarget(p, 16); if (n && n !== t && (want(n, p) > want(t, p) || !onMe(t, p) && !want(t, p) && onMe(n, p))) { p.cmd = { t: 'atk', e: n }; p.path = null; return; } } } if ((G.auto || c.sk) && autoSkill(p, t)) return; if (chase(p, t, atkRange(), dt)) { if (p.atkCd <= 0) basic(p, t); else if (p.st === 'run') setSt(p, 'idle'); } return; }
  }
  if (G.auto && G.time - (p.manual || 0) > .6) autoHunt(p, dt); else if (p.st === 'run') setSt(p, 'idle');
}
// 자동 사냥 정지 감시: 제자리에서 피해도 못 주거나 한 적에게 너무 오래 매달리면 대상을 바꾼다
function watchdog(p, dt) {
  const t = p.cmd?.t === 'atk' ? p.cmd.e : null, w = p.wd ||= { x: p.x, z: p.z, idle: 0, on: 0, e: null }; if (dist2(p.x, p.z, w.x, w.z) > 1 || G.time - (p.dealt ?? -9) < 1) { w.x = p.x; w.z = p.z; w.idle = 0; } else if (!t && G.postGoal != null) w.idle = 0; else w.idle += dt;
  if (w.e !== t) { w.e = t; w.on = 0; } else if (t) w.on += dt; if (w.idle > 6 || (w.on > 90 && t.rank < 2 && t.kind !== 'gate')) { if (t) t.skip = G.time + 20; w.idle = w.on = 0; p.cmd = null; p.path = null; p.target = null; if (!G.siege) goTo(...G.map.near(p.x + rnd(-6, 6), p.z + rnd(-6, 6), 2)); }
}
function autoSkill(p, t) { const s = G.s, dd = dist(p, t) - t.rad; for (const id of s.bar) { if (!id || !s.sk[id]) continue; const k = SK[id]; if (!canCast(id) || !condOk(id, p, t)) continue; if (k.t === 'buff') { if (p.buffs[k.form ? 'form' : id] || dd > 9) continue; } else if (k.t === 'heal') { if (p.hp > p.maxhp * .6) continue; } else if (k.t === 'summon') { if (G.ents.some(e => e.tag === id)) continue; } else if (k.t === 'nova' || (k.t === 'aoe' && !k.r)) { if (dd > k.a * .75) continue; } else if (k.t === 'blink') { if (dd > 2.5 || t.rank === 2 || G.postGoal != null) continue; /* 우두머리를 제 구역 밖으로 끌어내면 되살아난다 */ } else if (dd > (k.r || 2)) continue; if (t.kind === 'gate' && k.t !== 'hit' && k.t !== 'cone') continue; if (cast(id, { auto: 1 })) return true; } return false; }
// 자동 사냥이 덤빌 만한 상한: 초반일수록 조심스럽게, 정예는 세 단계 높게 친다
// '정예·우두머리부터'일 때 먼저 칠 적: 2 우두머리, 1 정예, 0 해당 없음. 너무 높은 적은 고르지 않는다
const want = (e, p) => prof().pri === 'strong' && e.lv <= p.lv + 3 ? e.rank || 0 : 0;
const cap_ = p => p.lv + Math.min(9, 1 + (p.lv >> 2)), danger = e => e.lv + [0, 3, 5][e.rank || 0] * (prof().flee !== 'none' ? 2 : 1);
const lair = (e, p) => prof().flee !== 'none' && !want(e, p) && G.ents.some(b => b.rank === 2 && alive(b) && !isFriend(b) && !want(b, p) && danger(b) > cap_(p) && dist(b, e) < 11); // 조심하는 동안은 우두머리 곁의 적을 노리지 않는다
// 자동 사냥이 노려도 되는 적인가(이미 덤벼든 적은 언제나 된다)
function fair(e, p) { if (!foe(p, e) || e.hidden || e.back || e.skip > G.time || postFar(e)) return false; if (onMe(e, p)) return true; if (strayed(e)) return false; if (!G.siege && !G.trial && !want(e, p) && danger(e) > cap_(p)) return false; return G.map.reachable(e.x, e.z) || e.kind === 'gate'; }
export function autoTarget(p, r = 30, ok) {
  let b = null, bd = 1e9; const pri = prof().pri, free = G.siege || G.trial;
  for (const e of G.ents) {
    const d = dist(p, e); if (d > r || !fair(e, p) || (ok && !ok(e))) continue; const me = onMe(e, p), hurt = G.time - (e.hitP ?? -99) < 4;
    if (G.siege && e.kind !== 'gate' && G.siege.gates.some(g => alive(g) && (e.z - g.z) * (p.z - g.z) < 0) && (!ranged() || d > atkRange())) continue;
    // 덤벼든 적이 있으면 그 안에서 고른다. 기본은 실제로 때린 적이 먼저다
    let v = d + Math.max(0, danger(e) - p.lv) * 1.5 + (e.kind === 'gate' ? 4 : 0) - (me ? 100 : 0) - want(e, p) * 200;
    if (pri === 'aggro') v -= hurt ? 50 : 0; else if (pri === 'weak') v += e.hp / e.maxhp * 40;
    if (v < bd && (me || free || !lair(e, p))) { bd = v; b = e; }
  } return b;
}
// 지도에서 고른 거점: 수비병을 모두 쓰러뜨리고 깃발 옆을 지킨다. 손으로 멀리 떠나면 잊는다
export function leavePost(p) { const P = G.map.posts[G.postGoal]; if (P && dist2(p.x, p.z, P.x, P.z) > 16) G.postGoal = null; }
const holds = () => prof().hold || G.s.prof[G.s.ps].hold;
// 성주를 쓰러뜨린 뒤의 옥좌는 깃발과 같다. 떠나지 않고 닿는 적만 친다
const throne = () => { const g = G.auto && G.siege && G.siegeGoal?.(); return g?.hold ? g : null; };
const postFar = e => { const t = throne(); if (t) return dist2(e.x, e.z, t.x, t.z) > atkRange() + .8; const P = G.auto && G.map.posts[G.postGoal]; return !!P && dist2(e.x, e.z, P.x, P.z) > 13; }; // 거점을 맡은 동안은 이보다 멀리 쫓지 않는다
function takePost(p) {
  const T = G.s.posts[G.map.reg], near_ = (P, r) => dist2(p.x, p.z, P.x, P.z) < r; if (G.postGoal == null) { const k = holds() ? G.map.posts.findIndex((P, i) => T[i].o === 'player' && near_(P, 8)) : -1; if (k < 0) return false; G.postGoal = k; }
  const i = G.postGoal, P = G.map.posts[i], o = P && T[i].o, my = o === 'player'; if (!P || (my ? !holds() : isFriendFac(o))) { G.postGoal = null; return false; }
  const near = dist2(p.x, p.z, P.x, P.z), g = my ? [] : G.ents.filter(e => e.post === i && alive(e)); if (g.some(e => e.lv > cap_(p))) { G.postGoal = null; toast('수비병이 너무 강해 거점을 포기했습니다', 'bad'); return false; }
  if (near > 30) { roam(p, ...G.map.near(P.x, P.z, 2)); return true; } // 멀면 걸어간다
  const cap = !my && !g.length, go = e => { p.cmd = { t: 'atk', e }; p.target = e; return true; }; // 점령 중에는 깃발 곁에서 닿는 적만 상대한다
  if (!cap || near < 2.5) { const t = autoTarget(p, 24, e => cap ? dist(p, e) - e.rad <= atkRange() : dist2(e.x, e.z, P.x, P.z) < (onMe(e, p) ? 13 : 9)); if (t) return go(t); }
  const e = g.sort((a, b) => dist(a, p) - dist(b, p))[0]; if (e) return go(e); if (near > 2) goTo(...G.map.near(P.x, P.z, 1)); else if (p.st === 'run') setSt(p, 'idle'); return true;
}
const hunted = p => G.ents.some(e => e.tgt === p && alive(e) && dist(e, p) < 14);
// 마을 안에서는 자동 사냥을 하지 않는다. 심부름과 피신으로 온 때에만 켜 둔 채 자리로 돌아간다. 사냥터를 옮기며 마을을 지나는 중이면 그대로 둔다
const indoors = () => { const t = G.map.town; return !!t && dist2(G.p.x, G.p.z, t.x, t.z) < t.r - 5; };
export const huntable = () => { const p = G.p, ok = m => alive(m) && foe(p, m) && !m.hidden && m.post == null && !m.side && danger(m) <= cap_(p) && G.map.reachable(m.x, m.z) && !lair(m, p); let b = null, bd = 1e9; for (const q of G.map.packs) { const d = dist2(q.x, q.z, p.x, p.z), m = d < bd && q.ms?.find(ok); if (m) { bd = d; b = m; } } return b; };
function autoHunt(p, dt) {
  if (!G.back && !G.siege && !G.trial && !p.trek && indoors()) { G.auto = false; p.cmd = null; p.path = null; if (p.st === 'run') setSt(p, 'idle'); emit('auto'); G.postGoal = null; toast('마을에서는 자동 사냥을 멈춥니다'); return; }
  if (G.shop && inTown()) { if (p.st === 'run') setSt(p, 'idle'); return; } // 마을 사람의 창을 보는 동안에는 기다린다
  if (p.rest) { if (prof().flee === 'none' || p.hp >= p.maxhp * .9 || hunted(p)) p.rest = 0; else { if (p.st === 'run') setSt(p, 'idle'); return; } } // 순간이동으로 피한 뒤에는 숨을 고른다
  if ((prof().flee !== 'none' || G.back) && !G.siege && !G.trial && p.hp < p.maxhp * .9 && inTown()) { if (p.st === 'run') setSt(p, 'idle'); return; } // 귀환한 뒤에는 회복하고 나선다
  if (G.back && !G.siege && !G.trial) { if (p.hp < p.maxhp * .9) { if (!hunted(p)) { if (p.st === 'run') setSt(p, 'idle'); return; } } else if ((!G.sup || !inTown() || supply()) && goBack()) return; if (!G.auto) return; } if (G.sup && !G.siege && !G.trial && inTown() && !supply()) return;
  if ((p.autoT = (p.autoT || 0) - dt) > 0) { if (p.st === 'run') setSt(p, 'idle'); return; } p.autoT = .12; if (G.siege && G.siegeGoal) { const h = throne(); if (h && dist2(p.x, p.z, h.x, h.z) > 1.4) { goTo(h.x, h.z); return; } const t = autoTarget(p, 13); if (t) { p.cmd = { t: 'atk', e: t }; return; } const g = G.siegeGoal(); if (g && dist2(p.x, p.z, g.x, g.z) > 1.6) goTo(g.x, g.z); return; }
  if (G.map.type === 'field' && takePost(p)) return;
  const far = G.trial ? 32 : SIGHT, t = autoTarget(p, far); if (t) { p.quiet = G.time; if (!spotHere() && !inTown() && !G.trial) setSpot(...(p.seek ? [t.x, t.z] : [p.x, p.z])); p.seek = 0; p.cmd = { t: 'atk', e: t }; p.target = t; return; } if (G.trial) return;
  // 보이는 적이 없으면 자리 둘레를 거닌다. 둘레에 잡을 적이 아예 없거나 오래 나타나지 않으면 가까운 무리까지 걸어가 새로 자리를 잡는다
  const ok = m => alive(m) && foe(p, m) && !m.hidden && !(m.skip > G.time) && danger(m) <= cap_(p) && G.map.reachable(m.x, m.z) && !lair(m, p), s = spotHere();
  if (!s && !p.seek && !inTown() && G.map.packs.some(q => dist2(q.x, q.z, p.x, p.z) < LEASH && q.ms?.some(ok))) { setSpot(p.x, p.z); return; }
  if (s && G.time - p.quiet < 40) { let x = s.x, z = s.z; for (let i = 0; i < 12; i++) { const a = R() * TAU, r = rnd(5, ROAM), X = s.x + Math.sin(a) * r, Z = s.z + Math.cos(a) * r; if (G.map.reachable(X, Z) && dist2(X, Z, p.x, p.z) > 6 && (G.map.type !== 'dungeon' || G.map.los(s.x, s.z, X, Z))) { x = X; z = Z; break; } } roam(p, x, z); return; }
  G.spot = null; p.seek = 1; let b = null, bd = 1e9; for (const q of G.map.packs) { const d = dist2(q.x, q.z, p.x, p.z); if (d < bd && q.ms?.some(ok)) { bd = d; b = q; } }
  if (b) { const m = b.ms.find(ok); roam(p, m.x, m.z); return; }
  if (!(p.noFoe > G.time)) { p.noFoe = G.time + 45; if (G.map.type === 'field') toast('이 지역에는 벨 만한 적이 없습니다. 마을의 전송 술사에게 다른 지역으로 보내 달라고 하세요'); } roam(p, ...G.map.near(p.x + rnd(-12, 12), p.z + rnd(-12, 12), 3));
}
const roam = (p, x, z) => { p.trek = 1; goTo(x, z); p.cmd.roam = 1; };
// ── 성장 ──
export function gainXp(v) { const s = G.s; if (s.lv >= MAXLV) return; v *= G.d.xp; s.xp += v; let up = 0; while (s.lv < MAXLV && s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++; s.pts += 3; s.sp++; } if (up) { learnClass(); if (s.set.autoStat !== false) recommend(); calc(); G.p.hp = G.p.maxhp; G.p.mp = G.p.maxmp; levelUpFx(G.p); sfx('level'); log(`레벨이 ${josa(String(s.lv), '이/가')} 되었다!`, 'good'); emit('level', s.lv); save(); } emit('xp'); }
export function recommend() { const s = G.s, C = CLASSES[s.cls], sub = { paeng: 'con', dang: 'int', jegal: 'wis', namgung: 'wis', moyong: 'cha' }[s.cls]; let i = s.lv; while (s.pts > 0) { s.pts--; const o = i++ % 5; s.st[o < 3 ? C.main : o === 3 ? 'con' : sub]++; } }
export function learnClass() { const s = G.s; for (const k of skillsOf(s.cls)) if (s.lv >= k.req && !s.sk[k.id]) { s.sk[k.id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') { const i = s.bar.indexOf(null); if (i >= 0) s.bar[i] = k.id; } log(`새로운 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 깨우쳤다!`, 'good'); toast(`무공 습득 — ${k.n}`, 'good'); } }
export const sectCost = i => [800, 4000, 20000, 80000, 300000, 1200000][i];
export { maxSects };
export function learnSect(id) { const s = G.s, k = SK[id], f = k.own; if (s.sk[id]) return '이미 익힌 무공입니다'; if (!s.sects.includes(f) && liveSects() >= maxSects()) return `문파는 최대 ${maxSects()}개까지만 익힐 수 있습니다`; if (s.rep[f] < SECT_REQ[k.i]) return `평판 ${SECT_REQ[k.i]} 이상이 필요합니다`; if (s.gold < sectCost(k.i)) return '금화가 부족합니다'; if (k.i && !s.sk[`${f}_${k.i - 1}`]) return '앞 단계 무공을 먼저 익혀야 합니다'; s.gold -= sectCost(k.i); if (!s.sects.includes(f)) s.sects.push(f); s.sk[id] = { lv: 1, xp: 0 }; if (k.t !== 'passive') { const i = s.bar.indexOf(null); if (i >= 0) s.bar[i] = id; } calc(); sfx('rare'); log(`${FAC[f].n}의 무공 『${k.n}』${josa(String(k.n), '을/를').slice(-1)} 전수받았다!`, 'good'); emit('sect'); return null; }
export function quitSect(f) { const s = G.s; s.sects = s.sects.filter(x => x !== f); for (const id in s.sk) if (SK[id].own === f) { delete s.sk[id]; s.bar = s.bar.map(b => b === id ? null : b); } s.rep[f] = Math.min(s.rep[f], 0) - 600; calc(); emit('sect'); }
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
  const n = k === 2 ? rint(3, 4) : k === 1 ? cnt(.42 * Q) : cnt(.055 * Q); for (let i = 0; i < n; i++) { const it = makeItem(L, rollRarity(k), chance(.5) ? { wt: CLASSES[s.cls].wt } : {}); drop(e.x, e.z, { item: it, c: RAR[it.r].c, name: it.n, r: it.r }); }
  const m = k === 2 ? 6 : k === 1 ? 5 : cnt(.13 * Q); for (let i = 0; i < m; i++) { const [q, c] = rollStack(k); drop(e.x, e.z, { st: q, n: c, c: ST[q].c, name: ST[q].n }); }
  if (isDemon(e.fac) && chance(HERB[k])) drop(e.x, e.z, { st: 'herb', n: 1, c: ST.herb.c, name: ST.herb.n });
  const gm = k === 2 ? rint(28, 54) : k === 1 ? rint(4, 9) : 0; if (gm) drop(e.x, e.z, { gem: gm, c: '#7ff0ff', name: `원보 ${gm}` });
}
let accT = 0; export function updLoot(dt) { const p = G.p; if ((accT += dt) > .7) { accT = 0; if (G.xpA) num(p, `+${fmt(G.xpA)} 경험`, 'xp'); if (G.gdA) num(p, `+${fmt(G.gdA)}냥`, 'gold'); G.xpA = G.gdA = 0; } for (let i = G.loot.length - 1; i >= 0; i--) { const l = G.loot[i]; l.t += dt; const d = dist2(l.x, l.z, p.x, p.z); if (R() < dt * (l.item ? 5 + l.r * 3 : 2)) part(l.x + rnd(-.15, .15), G.map.h(l.x, l.z) + .15, l.z + rnd(-.15, .15), 0, l.item ? 1.6 + l.r * .4 : .8, 0, .8, l.item ? .2 + l.r * .05 : .14, l.c, 1, { g: 0, drag: .2 }); part(l.x, G.map.h(l.x, l.z) + .22 + Math.abs(Math.sin(l.t * 6)) * Math.max(0, .6 - l.t), l.z, 0, 0, 0, .06, l.item ? .8 : .5, l.c, 0, { drag: 0 }); if (l.t > .55 && d < (G.auto ? 11 : 6) && !p.dead) { l.x += (p.x - l.x) / d * Math.min(d, dt * (9 + l.t * 5)); l.z += (p.z - l.z) / d * Math.min(d, dt * (9 + l.t * 5)); } if (d < .7 && l.t > .4 && !p.dead) { take(l); G.loot.splice(i, 1); } else if (l.t > 60) G.loot.splice(i, 1); } if (G.loot.length > 70) G.loot.splice(0, G.loot.length - 70); }
function take(l) { const s = G.s, p = G.p; if (l.gold) { s.gold += l.gold; G.gdA = (G.gdA || 0) + l.gold; sfx('coin'); } else if (l.gem) { s.gem += l.gem; log(`원보 ${l.gem}개 획득`, 'rare'); sfx('rare'); } else if (l.st) { s.bag[l.st] = (s.bag[l.st] || 0) + l.n; log(`${ST[l.st].n} ×${l.n} 획득`, 'item'); emit('bag'); sfx('item'); } else if (l.item) { if (addItem(l.item)) { emit('loot', l.item); sfx(l.item.r >= 3 ? 'rare' : 'item'); } } }
on('summon', (k, i) => { for (let j = 0; j < k.n_; j++) { const e = mkAlly(k.pet, { life: k.dur, tag: k.id, big: k.big, pow: .3 * i.pow * .7, hpk: .6, title: '소환수' }); pillar(e.x, e.z, .9, '#9ae0ff', .8, 4); } });
on('look', () => playerLook());
export function onKill(e) { const s = G.s, p = G.p, dl = p.lv - e.lv; let x = mobXp(e.lv) * [1, 5.5, 45][e.rank] * REWARD[e.rank]; if (dl > 8) x *= Math.max(.08, 1 - (dl - 8) * .1); if (dl < -10) x *= .6; gainXp(x); G.xpA = (G.xpA || 0) + x; s.cnt.kill++; if (e.rank === 1) s.cnt.elite++; if (e.rank === 2) s.cnt.boss++; const c = s.kills[e.sp] = (s.kills[e.sp] || 0) + 1, T = [1, 10, 40].indexOf(c); if (T >= 0) { const g = [1, 3, 10][e.rank] * (T + 1); s.gem += g; log(`도감 갱신: ${e.name} ${c}회 처치 — 원보 ${g}`, 'rare'); } dropLoot(e); killRep(e); emit('kill', e); }
export function die(by) { const p = G.p, s = G.s; if (p.dead || !mine()) return; p.hp = 0; p.dead = true; p.cmd = null; setSt(p, 'die', 1); p.st = 'die'; p.stT = 0; s.cnt.die++; G.auto = false; emit('auto'); if (s.hard && !G.trial) perish(by); else if (!G.siege && !G.trial) { const l = Math.min(s.xp, Math.round(xpNeed(s.lv) * .04)); s.xp -= l; s.lost += l; log(`${by?.name ? josa(by.name, '에게/에게') + ' ' : ''}쓰러졌다… 경험치 ${fmt(l)} 손실`, 'bad'); } sfx('die'); emit('dead', by); }
export function revive(x, z) { const p = G.p; p.dead = false; p.st = 'idle'; p.stT = 0; p.dots = null; p.cc = null; p.hp = p.maxhp * .7; p.mp = p.maxmp * .7; p.x = x; p.z = z; p.path = null; p.target = null; for (const e of G.ents) if (e.tgt === p) e.tgt = null; pillar(x, z, 1, '#ffe08a', 1.2, 6); emit('revive'); }
