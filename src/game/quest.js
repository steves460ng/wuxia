import { G, on, emit, log, toast } from '../core/g.js';
import { QUESTS, REGIONS, mapInfo } from '../data/world.js';
import { FAC, SPECIES, isDemon } from '../data/factions.js'; import { REP } from '../data/rules.js';
import { ST } from '../data/items.js';
import { pick, rint } from '../core/util.js';
import { att, addRep, isFriendFac } from './faction.js';
// 저장에는 지금 임무(s.q.id)와 마친 임무(s.qd)를 이름으로 남긴다
export const curQ = () => QUESTS.find(q => q.id === G.s.q.id);
export const todo = () => QUESTS.filter(q => q.id !== G.s.q.id && !G.s.qd.includes(q.id)); // 지금 임무 다음에 할 것들
export function qProg() { const q = curQ(), s = G.s; if (!q) return [0, 1]; const v = { level: () => s.lv, tower: () => s.tw.f, reb: () => s.reb, equip: () => Object.values(s.eq).filter(Boolean).length, castle: () => s.castle.filter(c => c.o === 'player').length, castles: () => s.castle.filter(c => c.o === 'player').length, friend: () => Object.keys(s.rep).filter(f => s.rep[f] >= REP.friend).length, sect: () => Math.max(s.q.c, s.sects.length), dungeon: () => s.clears[q.k] ? 1 : 0, post: () => Math.max(s.q.c, s.posts.flat().some(p => p.o === 'player') ? 1 : 0) }[q.t]; return [Math.min(q.c, v ? v() : s.q.c), q.c]; }
export const qDone = () => { const [a, b] = qProg(); return curQ() && a >= b; };
export function give(rw) { const s = G.s, t = []; for (const k in rw) { if (k === 'gold') { s.gold += rw[k]; t.push(`금화 ${rw[k].toLocaleString()}`); } else if (k === 'gem') { s.gem += rw[k]; t.push(`원보 ${rw[k]}`); } else { s.bag[k] = (s.bag[k] || 0) + rw[k]; t.push(`${ST[k].n} ${rw[k]}개`); } } emit('bag'); return t.join(', '); }
export function claimQ() { if (!qDone()) return false; const q = curQ(), t = give(q.rw); log(`임무 완료 [${q.n}] — ${t}`, 'good'); toast(`임무 완료! ${t}`, 'good'); G.s.qd.push(q.id); G.s.q = { id: todo()[0]?.id ?? null, c: 0 }; emit('quest'); emit('sfx', 'level'); return true; }
export function step(t, n = 1) { const q = curQ(); if (q && q.t === t && G.s.q.c < q.c) { G.s.q.c += n; emit('quest'); } }
export const rwText = rw => Object.entries(rw).map(([k, v]) => k === 'gold' ? `금화 ${v.toLocaleString()}` : k === 'gem' ? `원보 ${v}` : `${ST[k].n} ×${v}`).join(' · ');
// 현상금(반복)
export function newBounty() { const s = G.s, reg = mapInfo(s.map[0] === 's' ? 'r0' : s.map).reg, R_ = REGIONS[reg], fs = [...R_.loc, ...R_.dem].filter(f => !isFriendFac(f)); const f = pick(fs.length ? fs : R_.dem), elite = Math.random() < .3, c = elite ? 2 : rint(8, 14), L = Math.max(s.lv, 3); s.bounty = { f, elite, c, n: 0, reg, rw: { gold: Math.round(L * L * 6 + L * 120), gem: elite ? 45 : 30, herb: 1 } }; emit('quest'); }
export function claimBounty() { const b = G.s.bounty; if (!b || b.n < b.c) return; const t = give(b.rw); toast(`현상금 수령: ${t}`, 'good'); G.s.bounty = null; emit('quest'); }
on('kill', e => { const s = G.s; step('kill'); if (isDemon(e.fac)) step('demon'); if (e.rank === 1) step('elite'); if (e.rank === 2) step('boss'); const b = s.bounty; if (b && b.f === e.fac && (!b.elite || e.rank === 1) && b.n < b.c) { b.n++; if (b.n === b.c) toast('현상금 의뢰 완료! 마을의 포두에게 보고하세요', 'good'); emit('quest'); } });
