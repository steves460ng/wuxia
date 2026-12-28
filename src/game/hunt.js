// 자동 사냥의 판단: 대상 고르기, 사냥 자리, 위급 귀환과 마을 심부름, 거점 맡기. 켜짐·자리 같은 상태는 auto.js에 있다
import AUTO from '../config/auto.js';
import { mode } from './mode.js';
import { near } from './grid.js';
import { setAuto, setSpot, dropSpot, setGoal, setBack, setErrand } from './auto.js';
import { G, emit, log, toast } from '../core/g.js';
import { dist, dist2, rnd, R, TAU, fmt } from '../core/util.js';
import { SK, SKIND, onSelf } from '../data/skills.js';
import { ST, HEALS, BUFFS } from '../data/items.js'; import { RESPAWN } from '../data/rules.js';
import { guards, alive, foe, setSt, cast, canCast } from './combat.js';
import { isFriend, isFriendFac } from './faction.js';
import { sfx } from '../core/audio.js';
import { sell } from './ops.js'; import { needMend, mendWorn } from './wear.js';
import { prof, condOk, onMe } from './prof.js';
import { goTo, warp, useItem, inTown, atkRange, ranged } from './act.js'; import { betterThan, INVMAX } from './bag.js';
export function autoPot(p) {
  const s = G.s, A = prof(), run = A.flee !== 'none';
  // 위급하면 귀환: 회복약으로도 버티지 못할 때 부적으로 빠져나온다
  const scary = run && G.ents.some(e => e.tgt === p && alive(e) && (e.rank === 2 ? !want(e, p) || e.lv > p.lv : e.rank === 1 && danger(e) > cap_(p))); if (G.auto && run && !p.warp && p.hp < p.maxhp * (scary ? Math.max(AUTO.scary, A.fleeAt) : A.fleeAt) && mode().roam && !inTown()) { const w = A.flee === 'tele' ? 'tele' : 'ret'; const k = !hunted(p) ? null : s.bag[w] ? w : s.bag.ret ? 'ret' : s.bag.tele ? 'tele' : null; if (k) { const at = spotAt(); toast(k === 'ret' ? '위급하여 마을로 귀환했습니다' : '위급하여 몸을 피했습니다', 'bad'); useItem(k); if (k === 'tele') p.rest = 1; else setErrand(1); fled(at, k === 'tele'); return; } }
  if (A.pot && p.hp < p.maxhp * A.pot) { const fit = k => p.lv >= ST[k].lv * .7; for (const k of [...HEALS.filter(fit).reverse(), ...HEALS.filter(k => !fit(k))]) if (s.bag[k] > 0 && useItem(k)) break; } if (G.auto && s.set.autoRet && mode().roam && !p.warp && !inTown() && s.bag.ret > 0) { const why = errand(p); if (why) { const at = spotAt(); toast(`${why} 마을에 다녀옵니다`, 'bad'); useItem('ret'); setBack(at); setErrand(1); return; } } if (A.mpot && p.mp < p.maxmp * A.mpot && s.bag.mp1) useItem('mp1'); if (G.auto && A.buffPot && G.time - p.inCombat < 5) for (const k of BUFFS) if (s.bag[k] && !p.buffs[k]) { useItem(k); break; } }
// 위급해서 귀환했으면 회복한 뒤 있던 자리로 돌아간다. 5분 안에 세 번 쫓겨 오면 버거운 곳으로 보고 그만둔다
// 사냥 자리: 자동을 켠 곳이다. 이 둘레만 걸어 다니며 보이는 적을 잡는다. 순간이동은 피신과 보급에서 돌아올 때만 한다
const range = i => (AUTO.range[prof().range] || AUTO.range.mid)[i]; export const sight = () => range(0); const leash = () => range(2);
const spotHere = () => G.spot?.m === G.map.id ? G.spot : null;
const spotAt = () => { const s = spotHere() || G.p; return { m: G.map.id, x: s.x, z: s.z }; };
const strayed = e => { const s = G.auto && G.map.type !== 'x' && mode().roam && G.postGoal == null && spotHere(); return !!s && dist2(e.x, e.z, s.x, s.z) > leash(); };
// 마을 심부름: 약이 떨어지거나, 가방이 차거나, 장비가 닳으면 귀환 부적으로 마을에 가서 한꺼번에 처리하고 돌아온다
export const junk = r => G.s.inv.filter(i => i.r < r && !i.lock && !i.e && !betterThan(i));
let supT = -1e4; const heals = () => HEALS.reduce((a, k) => a + (G.s.bag[k] || 0), 0);
function errand(p) { const s = G.s; if (prof().pot && !heals() && p.hp < p.maxhp * .4) return '회복약이 떨어져'; if (G.time >= supT && G.time - supT < 600) return null; if (s.set.sellR && s.inv.length >= INVMAX - 5 && junk(s.set.sellR).length >= 20) return '가방이 가득 차'; return s.set.autoMend && needMend() ? '장비가 닳아' : null; }
function supply() {
  const s = G.s, p = G.p, d = G.d.price, did = []; setErrand(0); supT = G.time; const get = (k, n) => { const c = Math.round(ST[k].p * n * d); if (n < 1 || s.gold < c) return false; s.gold -= c; s.bag[k] = (s.bag[k] || 0) + n; did.push(`${ST[k].n} ${n}개 구입`); return true; };
  if (s.set.sellR) { const l = junk(s.set.sellR); if (l.length) did.push(`장비 ${l.length}개를 ${fmt(sell(l))}냥에 판매`); }
  get('ret', 3 - (s.bag.ret || 0)); if (heals() < 30) { const k = [...HEALS].reverse().find(k => p.lv >= ST[k].lv && s.gold >= Math.round(ST[k].p * 50 * d)); if (k) get(k, 50); else get('hp1', Math.min(50, Math.floor(s.gold / (ST.hp1.p * d + .1)))); }
  if (prof().flee === 'tele') get('tele', 5 - (s.bag.tele || 0)); if (s.set.autoMend) { const r = mendWorn(); if (r.n) did.push(`장비 ${r.n}개 수리`); }
  if (did.length) { log(`마을 볼일: ${did.join(', ')}`, 'item'); emit('bag'); } if (heals() >= 5) return true;
  setAuto(false); toast('금화가 모자라 회복약을 사지 못했습니다', 'bad'); return false;
}
let flT = []; function fled(at, near) { flT = flT.filter(t => t <= G.time && G.time - t < 300); flT.push(G.time); if (flT.length < 3) { setBack(at); return; } flT = []; setGoal(null); dropSpot(); toast(near ? '너무 위험한 곳이라 돌아가지 않고 다른 자리에서 사냥합니다' : '너무 위험한 곳이라 돌아가지 않습니다. 더 쉬운 자리를 찾아보세요', 'bad'); }
function goBack() { const b = G.back; setBack(null); toast('사냥하던 자리로 돌아갑니다', 'good'); if (b.m === G.map.id) warp(b.x, b.z); else { sfx('port'); emit('fade'); emit('go', b.m, [b.x, b.z]); } setSpot(b.x, b.z); return true; }
// 자동 사냥 정지 감시: 제자리에서 피해도 못 주거나 한 적에게 너무 오래 매달리면 대상을 바꾼다
export function watchdog(p, dt) {
  const t = p.cmd?.t === 'atk' ? p.cmd.e : null, w = p.wd ||= { x: p.x, z: p.z, idle: 0, on: 0, e: null }; if (dist2(p.x, p.z, w.x, w.z) > 1 || G.time - (p.dealt ?? -9) < 1) { w.x = p.x; w.z = p.z; w.idle = 0; } else if (!t && G.postGoal != null) w.idle = 0; else w.idle += dt;
  if (w.e !== t) { w.e = t; w.on = 0; } else if (t) w.on += dt; if (w.idle > 6 || (w.on > 90 && t.rank < 2 && t.kind !== 'gate')) { if (t) t.skip = G.time + 20; w.idle = w.on = 0; p.cmd = null; p.path = null; p.target = null; if (!G.siege) goTo(...G.map.near(p.x + rnd(-6, 6), p.z + rnd(-6, 6), 2)); }
}
// 자동 사냥이 무공을 아끼는 때. 적지 않은 종류는 사거리만 본다(제 둘레에 쓰는 무공은 그 범위)
const far = (p, t, k, dd) => dd > (k.r || 2), wide = (p, t, k, dd) => dd > k.a * .75;
const HOLD = {
  buff: (p, t, k, dd, id) => p.buffs[k.form ? 'form' : id] || dd > 9,
  heal: p => p.hp > p.maxhp * .6,
  summon: (p, t, k, dd, id) => G.ents.some(e => e.tag === id),
  blink: (p, t, k, dd) => dd > 2.5 || t.rank === 2 || G.postGoal != null, // 우두머리를 제 구역 밖으로 끌어내면 되살아난다
};
export function autoSkill(p, t) { const s = G.s, dd = dist(p, t) - t.rad; for (const id of s.bar) { if (!id || !s.sk[id]) continue; const k = SK[id]; if (!canCast(id) || !condOk(id, p, t)) continue; if ((HOLD[k.t] || (onSelf(k) ? wide : far))(p, t, k, dd, id)) continue; if (t.kind === 'gate' && !SKIND[k.t].gate) continue; if (cast(id, { auto: 1 })) return true; } return false; }
// 자동 사냥이 덤빌 만한 상한: 초반일수록 조심스럽게, 정예와 우두머리는 몇 단계 높게 친다
// '정예·우두머리부터'일 때 먼저 칠 적: 2 우두머리, 1 정예, 0 해당 없음. 너무 높은 적은 고르지 않는다
const want = (e, p) => prof().pri === 'strong' && e.lv <= p.lv + AUTO.strong ? e.rank || 0 : 0;
const cap_ = p => p.lv + Math.min(AUTO.cap.max, AUTO.cap.base + Math.floor(p.lv / AUTO.cap.per)), danger = e => e.lv + AUTO.danger[e.rank || 0] * (prof().flee !== 'none' ? AUTO.careful : 1);
const bad = (b, p) => !!b?.rank && alive(b) && !isFriend(b) && !want(b, p) && danger(b) > cap_(p); // 버거운 정예와 우두머리
const lair = (e, p) => !want(e, p) && near(e.x, e.z, 11).some(b => bad(b, p) && dist(b, e) < 11); // 버거운 정예와 우두머리 곁의 적은 노리지 않는다
// 자동 사냥이 노려도 되는 적인가(이미 덤벼든 적은 언제나 된다)
function fair(e, p) { if (!foe(p, e) || e.hidden || e.back || e.skip > G.time || postFar(e)) return false; if (onMe(e, p)) return true; if (strayed(e)) return false; if (mode().roam && !want(e, p) && danger(e) > cap_(p)) return false; return G.map.reachable(e.x, e.z) || e.kind === 'gate'; }
export function autoTarget(p, r = 30, ok) {
  let b = null, bd = 1e9; const pri = prof().pri, free = !mode().roam;
  for (const e of near(p.x, p.z, r)) {
    const d = dist(p, e); if (d > r || !fair(e, p) || (ok && !ok(e))) continue; const me = onMe(e, p), hurt = G.time - (e.hitP ?? -99) < 4;
    if (G.siege && e.kind !== 'gate' && G.siege.gates.some(g => alive(g) && (e.z - g.z) * (p.z - g.z) < 0) && (!ranged() || d > atkRange())) continue;
    // 덤벼든 적이 있으면 그 안에서 고른다. 기본은 실제로 때린 적이 먼저다
    let v = d + Math.max(0, danger(e) - p.lv) * 1.5 + (e.kind === 'gate' ? 4 : 0) - (me ? 100 : 0) - want(e, p) * 200;
    if (pri === 'aggro') v -= hurt ? 50 : 0; else if (pri === 'weak') v += e.hp / e.maxhp * 40;
    if (v < bd && (me || free || !lair(e, p))) { bd = v; b = e; }
  } return b;
}
// 지도에서 고른 거점: 수비병을 모두 쓰러뜨리고 깃발 옆을 지킨다. 손으로 멀리 떠나면 잊는다
export function leavePost(p) { const P = G.map.posts[G.postGoal]; if (P && dist2(p.x, p.z, P.x, P.z) > 16) setGoal(null); }
const holds = () => prof().hold || G.s.prof[G.s.ps].hold;
// 성주를 쓰러뜨린 뒤의 옥좌는 깃발과 같다. 떠나지 않고 닿는 적만 친다
const throne = () => { const g = G.auto && G.siege && G.siegeGoal?.(); return g?.hold ? g : null; };
export const postFar = e => { const t = throne(); if (t) return dist2(e.x, e.z, t.x, t.z) > atkRange() + .8; const P = G.auto && G.map.posts[G.postGoal]; return !!P && dist2(e.x, e.z, P.x, P.z) > 13; }; // 거점을 맡은 동안은 이보다 멀리 쫓지 않는다
function takePost(p) {
  const T = G.s.posts[G.map.reg], at = spotHere() || p; if (G.postGoal == null) { const k = holds() && !p.seek ? G.map.posts.findIndex((P, i) => T[i].o === 'player' && dist2(at.x, at.z, P.x, P.z) < 8) : -1; /* 사냥 자리가 깃발 곁일 때만 맡는다. 사냥하다 지나가는 거점에는 붙잡히지 않는다 */ if (k < 0) return false; setGoal(k); }
  const i = G.postGoal, P = G.map.posts[i], o = P && T[i].o, my = o === 'player'; if (!P || (my ? !holds() : isFriendFac(o))) { setGoal(null); return false; }
  const near = dist2(p.x, p.z, P.x, P.z), g = my ? [] : guards(i); if (g.some(e => e.lv > cap_(p))) { setGoal(null); toast('수비병이 너무 강해 거점을 포기했습니다', 'bad'); return false; }
  if (near > 30) { roam(p, ...G.map.near(P.x, P.z, 2)); return true; } // 멀면 걸어간다
  const cap = !my && !g.length, go = e => { p.cmd = { t: 'atk', e }; p.target = e; return true; }; // 점령 중에는 깃발 곁에서 닿는 적만 상대한다
  if (!cap || near < 2.5) { const t = autoTarget(p, 24, e => cap ? dist(p, e) - e.rad <= atkRange() : dist2(e.x, e.z, P.x, P.z) < (onMe(e, p) ? 13 : 9)); if (t) return go(t); }
  const e = g.sort((a, b) => dist(a, p) - dist(b, p))[0]; if (e) return go(e); if (near > 2) goTo(...G.map.near(P.x, P.z, 1)); else if (p.st === 'run') setSt(p, 'idle'); return true;
}
const hunted = p => near(p.x, p.z, 14).some(e => e.tgt === p && alive(e) && dist(e, p) < 14);
// 마을 안에서는 자동 사냥을 하지 않는다. 심부름과 피신으로 온 때에만 켜 둔 채 자리로 돌아간다. 사냥터를 옮기며 마을을 지나는 중이면 그대로 둔다
const indoors = () => { const t = G.map.town; return !!t && dist2(G.p.x, G.p.z, t.x, t.z) < t.r - 5; };
export const huntable = () => { const p = G.p, ok = m => alive(m) && foe(p, m) && !m.hidden && m.post == null && !m.side && danger(m) <= cap_(p) && G.map.reachable(m.x, m.z) && !lair(m, p); let b = null, bd = 1e9; for (const q of G.map.packs) { const d = dist2(q.x, q.z, p.x, p.z), m = d < bd && q.ms?.find(ok); if (m) { bd = d; b = m; } } return b; };
export function autoHunt(p, dt) {
  if (!G.back && mode().roam && !p.trek && indoors()) { p.cmd = null; p.path = null; if (p.st === 'run') setSt(p, 'idle'); setGoal(null); setAuto(false); toast('마을에서는 자동 사냥을 멈춥니다'); return; }
  if (G.shop && inTown()) { if (p.st === 'run') setSt(p, 'idle'); return; } // 마을 사람의 창을 보는 동안에는 기다린다
  if (p.rest) { if (prof().flee === 'none' || p.hp >= p.maxhp * .9 || hunted(p)) p.rest = 0; else { if (p.st === 'run') setSt(p, 'idle'); return; } } // 순간이동으로 피한 뒤에는 숨을 고른다
  if ((prof().flee !== 'none' || G.back) && mode().roam && p.hp < p.maxhp * .9 && inTown()) { if (p.st === 'run') setSt(p, 'idle'); return; } // 귀환한 뒤에는 회복하고 나선다
  if (G.back && mode().roam) { if (p.hp < p.maxhp * .9) { if (!hunted(p)) { if (p.st === 'run') setSt(p, 'idle'); return; } } else if ((!G.sup || !inTown() || supply()) && goBack()) return; if (!G.auto) return; } if (G.sup && mode().roam && inTown() && !supply()) return;
  if ((p.autoT = (p.autoT || 0) - dt) > 0) { if (p.st === 'run') setSt(p, 'idle'); return; } p.autoT = .12; if (G.siege && G.siegeGoal) { const h = throne(); if (h && dist2(p.x, p.z, h.x, h.z) > 1.4) { goTo(h.x, h.z); return; } const t = autoTarget(p, 13); if (t) { p.cmd = { t: 'atk', e: t }; return; } const g = G.siegeGoal(); if (g && dist2(p.x, p.z, g.x, g.z) > 1.6) goTo(g.x, g.z); return; }
  if (G.map.type === 'field' && takePost(p)) return;
  const far = mode().sight || sight(), t = autoTarget(p, far); if (t) { p.quiet = G.time; if (!spotHere() && !inTown() && mode().seek) setSpot(...(p.seek ? [t.x, t.z] : [p.x, p.z])); p.seek = 0; p.cmd = { t: 'atk', e: t }; p.target = t; return; } if (!mode().seek) return;
  // 보이는 적이 없으면 자리 둘레를 거닌다. 둘레에 잡을 적이 아예 없거나 오래 나타나지 않으면 가까운 무리까지 걸어가 새로 자리를 잡는다
  const ok = m => alive(m) && foe(p, m) && !m.hidden && !(m.skip > G.time) && danger(m) <= cap_(p) && G.map.reachable(m.x, m.z) && !lair(m, p), s = spotHere();
  if (!s && !p.seek && !inTown() && G.map.packs.some(q => dist2(q.x, q.z, p.x, p.z) < leash() && q.ms?.some(ok))) { setSpot(p.x, p.z); return; }
  if (s && G.time - p.quiet < RESPAWN.wait) { let x = s.x, z = s.z; for (let i = 0; i < 12; i++) { const a = R() * TAU, r = rnd(5, range(1)), X = s.x + Math.sin(a) * r, Z = s.z + Math.cos(a) * r; if (G.map.reachable(X, Z) && dist2(X, Z, p.x, p.z) > 6 && (G.map.type !== 'dungeon' || G.map.los(s.x, s.z, X, Z))) { x = X; z = Z; break; } } roam(p, x, z); return; }
  dropSpot(); p.seek = 1; let b = null, bd = 1e9; for (const q of G.map.packs) { const d = dist2(q.x, q.z, p.x, p.z); if (d < bd && q.ms?.some(ok)) { bd = d; b = q; } }
  if (b) { const m = b.ms.find(ok); roam(p, m.x, m.z); return; }
  if (!(p.noFoe > G.time)) { p.noFoe = G.time + 45; if (G.map.type === 'field') toast('이 지역에는 벨 만한 적이 없습니다. 마을의 전송 술사에게 다른 지역으로 보내 달라고 하세요'); } roam(p, ...G.map.near(p.x + rnd(-12, 12), p.z + rnd(-12, 12), 3));
}
const roam = (p, x, z) => { p.trek = 1; goTo(x, z); p.cmd.roam = 1; };
// 싸우던 적 t보다 먼저 칠 적: 덤벼든 적, 또는 '정예·우두머리부터'의 더 센 적
export function turnTo(p, t) { if (onMe(t, p) && prof().pri !== 'strong') return null; const n = autoTarget(p, 16); return n && n !== t && (want(n, p) > want(t, p) || !onMe(t, p) && !want(t, p) && onMe(n, p)) ? n : null; }
