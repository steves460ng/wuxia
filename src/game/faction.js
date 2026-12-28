// 평판과 우호 판정
import LOOT from '../config/reward.js';
import SKL from '../config/skill.js';
import { G, emit, log, toast } from '../core/g.js';
import { FAC, FACTIONS, isDemon, RIVAL, attOf } from '../data/factions.js';
import { REGIONS } from '../data/world.js';
import { REP } from '../data/rules.js';
import { josa } from '../core/util.js';
import { REWARD, HERBREP } from './tempo.js'; import { SK } from '../data/skills.js';
// 실효 평판 = 개인 평판 + 해당 지역 점령 보정(rules.js의 REP). 서로 적대하는 둘이 함께 사는 지역에서는 나와 더 가까운 쪽만 받는다
const lean = f => (G.s.rep[f] || 0) + (kin(f) ? 1e5 : 0);
export function occBonus(f, reg) { if (reg == null || f === 'player') return 0; const R_ = REGIONS[reg]; if (!R_.loc.includes(f) && !R_.dem.includes(f)) return 0; const s = G.s; if (s.castle[reg].o !== 'player' && !s.posts[reg].some(p => p.o === 'player')) return 0; const v = RIVAL[f], l = [...R_.loc, ...R_.dem]; if (l.includes(v)) { const a = lean(f), b = lean(v); if (a < b || (a === b && l.indexOf(v) < l.indexOf(f))) return 0; } const w = R_.loc.includes(f) ? 1 : REP.demon; return Math.round(((s.castle[reg].o === 'player' ? REP.castle : 0) + s.posts[reg].filter(p => p.o === 'player').length * REP.post) * w); }
export const att = (f, reg = G.map?.reg) => f === 'player' ? REP.max : (G.s.rep[f] || 0) + occBonus(f, reg);
// 입문한 문파는 식구로 대한다. 자동 사냥이 제 문파 사람을 베어 무공을 잃는 일을 막는다
export const kin = f => G.s.sects.includes(f);
export const isFriendFac = (f, reg) => f === 'player' || att(f, reg) >= REP.friend || kin(f);
// 창에 보여 줄 실제 관계. 들판에서 대하는 것과 같게, 입문과 이 지역의 거점·성까지 친다. 무공을 배울 때는 개인 평판만 본다
export function relOf(f, reg = G.map?.reg) { const v = Math.round(G.s.rep[f] || 0), b = occBonus(f, reg), k = kin(f); return { ...attOf(k ? Math.max(REP.friend, v + b) : v + b), v, b, why: [k && '입문', b && `${G.s.castle[reg].o === 'player' ? '성·거점' : '거점'} +${b}`].filter(Boolean).join(' · ') }; }
export const maxSects = () => G.s.reb ? SKL.sect.maxReb : SKL.sect.max;
export const side = (o, reg) => o === 'player' ? ['내 거점', '#ffd24a'] : isFriendFac(o, reg) ? ['우호', '#7dff8a'] : ['적대', '#ff6a5a'];
// 던전·마굴의 무리는 광기에 물들어 평판과 무관하게 적대한다(주요 임무가 막히지 않도록)
// 지역의 모든 세력이 우호가 되면 무리의 절반은 이탈자로 남아 계속 적대한다(사냥감이 사라지지 않도록)
export const calmIn = reg => [...REGIONS[reg].loc, ...REGIONS[reg].dem].every(f => isFriendFac(f, reg));
let calmT = -9, calm = false; const allCalm = () => { if (Math.abs(G.time - calmT) > 1) { calmT = G.time; calm = calmIn(G.map.reg); } return calm; };
export const isRogue = e => e.kind === 'mob' && (G.map?.type === 'dungeon' || (e.pack && (e.pack.no ??= G.map.packs.indexOf(e.pack)) % 2 === 1 && allCalm()));
export const isFriend = e => e.side === 'P' || (e.side !== 'E' && (e.kind === 'npc' || (isFriendFac(e.fac) && !isRogue(e))));
export function addRep(f, v, quiet) {
  if (f === 'player' || !FAC[f]) return; const s = G.s, o = s.rep[f], a = attOf(o).n; s.rep[f] = Math.round(Math.max(REP.min, Math.min(REP.max, o + v))); const b = attOf(s.rep[f]).n;
  if (a !== b) { const up = v > 0; toast(`${FAC[f].n} — ${b}`, up ? 'good' : 'bad'); log(`${josa(FAC[f].n, '과/와')}의 관계가 [${b}]${up ? '로 깊어졌다' : '로 악화되었다'}.`, up ? 'good' : 'bad'); emit('rep', f, b); } else if (!quiet) log(`${FAC[f].n} 평판 ${v > 0 ? '+' : ''}${Math.round(v)}`, v > 0 ? 'good' : 'bad');
  if (s.rep[f] < 0 && s.sects.includes(f)) expel();
}
// 공헌패 바치기: 평판이 오르는 유일한 길. 적대 문파는 오른 만큼 떨어진다
export const herbRep = () => Math.round(HERBREP * Math.max(1, G.d?.rep || 1));
export const herbMax = f => Math.min(G.s.bag.herb || 0, Math.ceil((REP.max - G.s.rep[f]) / herbRep()));
export function tribute(f, n) {
  const s = G.s; n = Math.min(n, herbMax(f)); if (!(n > 0)) { toast(s.bag.herb ? '평판이 더 오를 수 없습니다' : '문파 공헌패가 없습니다', 'bad'); return 0; }
  s.bag.herb -= n; const o = s.rep[f]; addRep(f, herbRep() * n); if (RIVAL[f]) addRep(RIVAL[f], o - s.rep[f]); emit('bag'); return n;
}
// 문파를 떠난다: 배운 무공과 단축 칸이 함께 사라진다
export function leave(f) { const s = G.s; s.sects = s.sects.filter(x => x !== f); for (const id in s.sk) if (SK[id].own === f) { delete s.sk[id]; s.bar = s.bar.map(b => b === id ? null : b); if (G.p?.cmd?.id === id) G.p.cmd = null; } emit('sect'); }
// 강제 파문: 입문한 문파의 평판이 음수가 되면 쫓겨난다. 직접 파문할 때와 달리 평판을 더 깎지 않는다
export function expel() { for (const f of G.s.sects.filter(f => G.s.rep[f] < 0)) { leave(f); toast(`${FAC[f].n}에서 파문당했습니다`, 'bad'); log(`평판이 0보다 낮아져 ${FAC[f].n}에서 파문당했다. 그 문파의 무공을 모두 잃었다.`, 'bad'); } }
// 평판이 v만큼 떨어지면 파문당하는지 미리 알린다. 괜찮으면 null
export function expelMsg(f, v) { const s = G.s; if (!s.sects.includes(f) || s.rep[f] - v >= 0) return null; return `${FAC[f].n} 평판이 0보다 낮아져 <b class="bad">파문당합니다.</b> 배운 무공을 모두 잃고, 쓴 금화와 무공 점수는 돌려받지 못합니다.</p><p>잃는 무공: ${Object.keys(s.sk).filter(id => SK[id].own === f).map(id => `<b>${SK[id].n}</b> ${s.sk[id].lv}성`).join(', ')}`; }
// 평판이 v만큼 떨어지면 내 세가와의 우호가 깨지는지 미리 알린다. 이미 깨졌으면 다시 묻지 않는다
export function homeMsg(f, v) {
  const s = G.s, a = s.rep[f], b = Math.max(REP.min, a - v), n = FAC[f].n, foe = attOf(b).n === '적대'; if (f !== s.cls || a < REP.friend || b >= REP.friend) return null;
  return `내 세가인 <b>${n}</b>${josa(n, '과/와').slice(n.length)}의 <b class="bad">우호가 깨집니다.</b> 평판 ${a} → <b class="bad">${b} (${attOf(b).n})</b></p><p>${foe ? `${n} 사람들이 나를 보면 덤벼듭니다.` : `자동 사냥이 ${n} 사람도 사냥합니다.`} 거래와 동행도 할 수 없습니다. 내 세가의 무공은 잃지 않습니다.`;
}
export const tributeMsg = (f, n) => { const r = RIVAL[f], v = Math.min(Math.min(n, herbMax(f)) * herbRep(), REP.max - G.s.rep[f]); return r ? expelMsg(r, v) || homeMsg(r, v) : null; };
export function killRep(e) { // 처치하면 그 세력의 평판이 떨어진다. 오르는 쪽은 없다
  const f = e.fac, w = LOOT.rep[e.rank] * REWARD[e.rank]; if (f === 'player') return; if (!isFriendFac(f)) addRep(f, -w * (isDemon(f) ? 1 : LOOT.repSect), true);
}
