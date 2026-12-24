// 자동 사냥 설정 3칸. 1번은 언제나 쓰는 기본, 2·3번은 상황이 맞을 때 저절로 바뀐다
import { G, emit } from '../core/g.js';
import { SK } from '../data/skills.js';
import { dist } from '../core/util.js';
import { alive, foe } from './combat.js';
export const WHEN = { hand: ['직접', '직접 고를 때만'], many: ['몰림', '적 셋 이상이 덤빌 때'], boss: ['강적', '정예·우두머리와 싸울 때'], low: ['위급', '생명력이 50% 아래일 때'], dungeon: ['던전', '던전과 마굴에서'], war: ['전장', '공성전과 비무대에서'] };
export const PRI = { aggro: '나를 때린 적부터', near: '가까운 적부터', weak: '생명력이 적은 적부터', strong: '정예·우두머리부터' };
export const FLEE = { none: '계속 싸운다', tele: '순간이동으로 피한다', ret: '마을로 귀환한다' };
export const COND = { on: '언제나', 2: '적 둘 이상', 3: '적 셋 이상', elite: '정예·우두머리에게', low: '내 생명력 50% 아래', off: '쓰지 않음' };
const DEF = { when: 'hand', pri: 'aggro', elite: true, boss: false, pot: .5, mpot: .25, buffPot: true, flee: 'none', fleeAt: .3 };
export function initProf(s) { // 옛 저장은 예전 사냥 설정을 옮겨 온다
  if (!Array.isArray(s.prof) || s.prof.length !== 3) { const o = s.set || {}, sk = {}; for (const id in s.auto || {}) if (s.auto[id] === false) sk[id] = 'off'; const b = {}; for (const k of ['pot', 'mpot', 'elite', 'boss', 'buffPot']) if (o[k] != null) b[k] = o[k]; const f = o.flee ? 'ret' : 'none', hi = Math.max(.65, b.pot || 0); s.prof = [{ ...b, flee: f }, { ...b, pot: hi, when: 'boss', flee: f }, { ...b, pot: hi, when: 'many', flee: f }].map(x => ({ ...x, sk: { ...sk } })); s.ps = 0; }
  s.prof = s.prof.map(x => ({ ...DEF, ...x, sk: { ...x.sk } })); s.ps = s.prof[s.ps] ? s.ps : 0; return s;
}
// 나를 노리거나 방금 때린 적
export const onMe = (e, p = G.p) => alive(e) && !e.hidden && !e.back && foe(p, e) && (e.tgt === p || G.time - (e.hitP ?? -99) < 4) && dist(e, p) < 18;
const hit = { many: p => G.ents.filter(e => onMe(e, p)).length >= 3, boss: p => alive(p.target) && p.target.rank > 0 && foe(p, p.target) || G.ents.some(e => e.rank && onMe(e, p)), low: p => p.hp < p.maxhp * .5, dungeon: () => G.map.type === 'dungeon', war: () => !!(G.siege || G.trial) };
let cur = 0, keep = 0, own = null;
export const profI = () => own === G.s ? cur : G.s.ps;
export const prof = () => G.s.prof[profI()];
export function pickProf(p, force) { const s = G.s; let n = s.ps; for (const i of [2, 1]) if (hit[s.prof[i].when]?.(p)) { n = i; break; } if (own !== s) { own = s; cur = s.ps; force = 1; } if (n === cur) { keep = 0; if (force) emit('prof'); return; } if (!force && n === s.ps && (keep += .3) < 2) return; cur = n; keep = 0; emit('prof'); } // 돌아올 때는 2초를 두어 깜빡이지 않게
export const skCond = (id, f = prof()) => f.sk[id] || 'on';
export function condOk(id, p, t) { const c = skCond(id), k = SK[id]; if (c === 'on') return true; if (c === 'off') return false; if (c === 'elite') return t.rank > 0; if (c === 'low') return p.hp < p.maxhp * .5; const self = !k.r || k.t === 'buff', o = self ? p : t, r = Math.max(k.a || 0, 4) + .5; let n = 0; for (const e of G.ents) if (alive(e) && !e.hidden && foe(p, e) && dist(e, o) < r && ++n >= +c) return true; return false; }
