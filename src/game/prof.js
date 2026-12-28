// 자동 사냥 설정 3칸. 용도는 정해 두지 않는다. 번호를 눌러 바꾸고, 원하면 상황에 따라 저절로 바뀌게 할 수 있다
import { mode } from './mode.js';
import { near } from './grid.js';
import { G, emit } from '../core/g.js';
import { SK } from '../data/skills.js';
import { dist } from '../core/util.js';
import { alive, foe } from './combat.js';
export const WHEN = { hand: '하지 않음', many: '적 셋 이상이 덤빌 때', boss: '정예·우두머리와 싸울 때', low: '생명력이 50% 아래일 때', dungeon: '던전과 마굴에서', war: '공성전과 비무대에서' };
export const PRI = { aggro: '나를 때린 적부터', near: '가까운 적부터', weak: '생명력이 적은 적부터', strong: '정예·우두머리부터' };
export const FLEE = { none: '계속 싸운다', tele: '순간이동으로 피한다', ret: '마을에서 회복하고 돌아온다' };
export const RANGE = { near: '좁게', mid: '보통', far: '넓게' }; // 탐색 거리. 값은 config/auto.js의 range
export const COND = { on: '언제나', 2: '적 둘 이상', 3: '적 셋 이상', elite: '정예·우두머리에게', low: '내 생명력 50% 아래', off: '쓰지 않음' };
const DEF = { when: 'hand', pri: 'aggro', range: 'mid', hold: false, pot: .5, mpot: .25, buffPot: true, flee: 'none', fleeAt: .3 };
export function initProf(s) { // 옛 저장은 예전 사냥 설정을 옮겨 온다
  if (!Array.isArray(s.prof) || s.prof.length !== 3) { const o = s.set || {}, sk = {}; for (const id in s.auto || {}) if (s.auto[id] === false) sk[id] = 'off'; const b = {}; for (const k of ['pot', 'mpot', 'buffPot']) if (o[k] != null) b[k] = o[k]; b.flee = o.flee ? 'ret' : 'none'; s.prof = [0, 1, 2].map(() => ({ ...b, sk: { ...sk } })); s.ps = 0; }
  if (!s.pv) { s.pv = 1; for (const x of s.prof) x.when = 'hand'; } // 처음에는 저절로 바뀌지 않는다
  s.prof = s.prof.map(x => ({ ...DEF, ...x, sk: { ...x.sk } })); s.ps = s.prof[s.ps] ? s.ps : 0; return s;
}
// 나를 노리거나 방금 때린 적
export const onMe = (e, p = G.p) => (e.tgt === p || G.time - (e.hitP ?? -99) < 4) && alive(e) && !e.hidden && !e.back && dist(e, p) < 18 && foe(p, e);
export const attackers = p => near(p.x, p.z, 18).filter(e => onMe(e, p));
const hit = { many: p => attackers(p).length >= 3, boss: p => alive(p.target) && p.target.rank > 0 && foe(p, p.target) || attackers(p).some(e => e.rank), low: p => p.hp < p.maxhp * .5, dungeon: () => G.map.type === 'dungeon', war: () => !mode().roam };
let cur = 0, keep = 0, own = null;
export const profI = () => own === G.s ? cur : G.s.ps;
export const prof = () => G.s.prof[profI()];
export function pickProf(p, force) { const s = G.s; let n = s.ps; for (const i of [2, 1, 0]) if (i !== s.ps && hit[s.prof[i].when]?.(p)) { n = i; break; } if (own !== s) { own = s; cur = s.ps; force = 1; } if (n === cur) { keep = 0; if (force) emit('prof'); return; } if (!force && n === s.ps && (keep += .3) < 2) return; cur = n; keep = 0; emit('prof'); } // 돌아올 때는 2초를 두어 깜빡이지 않게
export const skCond = (id, f = prof()) => f.sk[id] || 'on';
export function condOk(id, p, t) { const c = skCond(id), k = SK[id]; if (c === 'on') return true; if (c === 'off') return false; if (c === 'elite') return t.rank > 0; if (c === 'low') return p.hp < p.maxhp * .5; const self = !k.r || k.t === 'buff', o = self ? p : t, r = Math.max(k.a || 0, 4) + .5; let n = 0; for (const e of near(o.x, o.z, r)) if (alive(e) && !e.hidden && dist(e, o) < r && foe(p, e) && ++n >= +c) return true; return false; }
