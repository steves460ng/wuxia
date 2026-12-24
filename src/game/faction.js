// 평판과 우호 판정
import { G, emit, log, toast } from '../core/g.js';
import { FAC, FACTIONS, isDemon, RIVAL, attOf } from '../data/factions.js';
import { REGIONS } from '../data/world.js';
import { josa } from '../core/util.js';
import { REWARD, HERBREP } from './tempo.js'; import { SK } from '../data/skills.js';
// 실효 평판 = 개인 평판 + 해당 지역 점령 보정(성 +600, 거점 +150)
export function occBonus(f, reg) { if (reg == null || f === 'player') return 0; const R_ = REGIONS[reg]; if (!R_.loc.includes(f) && !R_.dem.includes(f)) return 0; const s = G.s, w = R_.loc.includes(f) ? 1 : .5; return Math.round(((s.castle[reg].o === 'player' ? 600 : 0) + s.posts[reg].filter(p => p.o === 'player').length * 150) * w); }
export const att = (f, reg = G.map?.reg) => f === 'player' ? 9999 : (G.s.rep[f] || 0) + occBonus(f, reg);
// 입문한 문파는 평판이 음수가 아니면 식구로 대한다. 자동 사냥이 제 문파 사람을 베어 무공을 잃는 일을 막는다
export const kin = f => G.s.sects.includes(f) && G.s.rep[f] >= 0;
export const isFriendFac = f => f === 'player' || att(f) >= 500 || kin(f);
// 쓸 수 있는 문파만 제한 수에 든다. 평판이 음수인 문파는 세지 않는다
export const maxSects = () => G.s.reb ? 4 : 3;
export const liveSects = () => G.s.sects.filter(kin).length;
// 평판이 음수인 문파의 무공은 쓸 수 없다. 제 세가의 무공은 예외
export const skOff = id => { const f = SK[id]?.own; return f !== G.s.cls && G.s.sects.includes(f) && G.s.rep[f] < 0; };
export const side = o => o === 'player' ? ['내 거점', '#ffd24a'] : isFriendFac(o) ? ['우호', '#7dff8a'] : ['적대', '#ff6a5a'];
// 던전·마굴의 무리는 광기에 물들어 평판과 무관하게 적대한다(주요 임무가 막히지 않도록)
// 지역의 모든 세력이 우호가 되면 무리의 절반은 이탈자로 남아 계속 적대한다(사냥감이 사라지지 않도록)
let calmT = -9, calm = false; const allCalm = () => { if (Math.abs(G.time - calmT) > 1) { calmT = G.time; const R_ = REGIONS[G.map.reg]; calm = [...R_.loc, ...R_.dem].every(f => isFriendFac(f)); } return calm; };
export const isRogue = e => e.kind === 'mob' && (G.map?.type === 'dungeon' || (e.pack && G.map.packs.indexOf(e.pack) % 2 === 1 && allCalm()));
export const isFriend = e => e.side === 'P' || (e.side !== 'E' && (e.kind === 'npc' || (isFriendFac(e.fac) && !isRogue(e))));
export function addRep(f, v, quiet) {
  if (f === 'player' || !FAC[f]) return; const s = G.s, o = s.rep[f], a = attOf(o).n; s.rep[f] = Math.round(Math.max(-5000, Math.min(9999, o + v))); const b = attOf(s.rep[f]).n;
  if (s.sects.includes(f) && o < 0 !== s.rep[f] < 0) { const x = s.rep[f] < 0; toast(`${FAC[f].n} 무공 ${x ? '사용 불가 — 평판이 0보다 낮습니다' : '다시 사용 가능'}`, x ? 'bad' : 'good'); log(`${FAC[f].n}의 무공을 ${x ? '쓸 수 없게 되었다' : '다시 쓸 수 있다'}.`, x ? 'bad' : 'good'); emit('skoff'); }
  if (a !== b) { const up = v > 0; toast(`${FAC[f].n} — ${b}`, up ? 'good' : 'bad'); log(`${josa(FAC[f].n, '과/와')}의 관계가 [${b}]${up ? '로 깊어졌다' : '로 악화되었다'}.`, up ? 'good' : 'bad'); emit('rep', f, b); } else if (!quiet) log(`${FAC[f].n} 평판 ${v > 0 ? '+' : ''}${Math.round(v)}`, v > 0 ? 'good' : 'bad');
}
// 공헌패 바치기: 평판이 오르는 유일한 길. 적대 문파는 오른 만큼 떨어진다
export const herbRep = () => Math.round(HERBREP * Math.max(1, G.d?.rep || 1));
export const herbMax = f => Math.min(G.s.bag.herb || 0, Math.ceil((9999 - G.s.rep[f]) / herbRep()));
export function tribute(f, n) {
  const s = G.s; n = Math.min(n, herbMax(f)); if (!(n > 0)) { toast(s.bag.herb ? '평판이 더 오를 수 없습니다' : '문파 공헌패가 없습니다', 'bad'); return 0; }
  if (s.sects.includes(f) && s.rep[f] < 0 && s.rep[f] + herbRep() * n >= 0 && liveSects() >= maxSects()) { toast(`이미 ${maxSects()}개 문파의 무공을 쓰고 있습니다. 한 곳을 파문해야 되살릴 수 있습니다`, 'bad'); return 0; }
  s.bag.herb -= n; const o = s.rep[f]; addRep(f, herbRep() * n); if (RIVAL[f]) addRep(RIVAL[f], o - s.rep[f]); emit('bag'); return n;
}
export function killRep(e) { // 처치하면 그 세력의 평판이 떨어진다. 오르는 쪽은 없다
  const f = e.fac, w = [1, 5, 25][e.rank] * REWARD[e.rank]; if (f === 'player') return; if (!isFriendFac(f)) addRep(f, -w * (isDemon(f) ? 1 : 2), true);
}
