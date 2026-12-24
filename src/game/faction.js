// 평판과 우호 판정
import { G, emit, log, toast } from '../core/g.js';
import { FAC, FACTIONS, isDemon, RIVAL, attOf } from '../data/factions.js';
import { REGIONS } from '../data/world.js';
import { josa } from '../core/util.js';
import { REWARD } from './tempo.js';
// 실효 평판 = 개인 평판 + 해당 지역 점령 보정(성 +600, 거점 +150)
export function occBonus(f, reg) { if (reg == null || f === 'player') return 0; const R_ = REGIONS[reg]; if (!R_.loc.includes(f) && !R_.dem.includes(f)) return 0; const s = G.s, w = R_.loc.includes(f) ? 1 : .5; return Math.round(((s.castle[reg].o === 'player' ? 600 : 0) + s.posts[reg].filter(p => p.o === 'player').length * 150) * w); }
export const att = (f, reg = G.map?.reg) => f === 'player' ? 9999 : (G.s.rep[f] || 0) + occBonus(f, reg);
export const isFriendFac = f => f === 'player' || att(f) >= 500;
export const side = o => o === 'player' ? ['내 거점', '#ffd24a'] : isFriendFac(o) ? ['우호', '#7dff8a'] : ['적대', '#ff6a5a'];
// 던전·마굴의 무리는 광기에 물들어 평판과 무관하게 적대한다(주요 임무가 막히지 않도록)
// 지역의 모든 세력이 우호가 되면 무리의 절반은 이탈자로 남아 계속 적대한다(사냥감이 사라지지 않도록)
let calmT = -9, calm = false; const allCalm = () => { if (Math.abs(G.time - calmT) > 1) { calmT = G.time; const R_ = REGIONS[G.map.reg]; calm = [...R_.loc, ...R_.dem].every(f => isFriendFac(f)); } return calm; };
export const isRogue = e => e.kind === 'mob' && (G.map?.type === 'dungeon' || (e.pack && G.map.packs.indexOf(e.pack) % 2 === 1 && allCalm()));
export const isFriend = e => e.side === 'P' || (e.side !== 'E' && (e.kind === 'npc' || (isFriendFac(e.fac) && !isRogue(e))));
export function addRep(f, v, quiet) {
  if (f === 'player' || !FAC[f]) return; if (v > 0) v *= G.d?.rep || 1; const s = G.s, a = attOf(s.rep[f]).n; s.rep[f] = Math.max(-5000, Math.min(9999, s.rep[f] + v)); const b = attOf(s.rep[f]).n;
  if (a !== b) { const up = v > 0; toast(`${FAC[f].n} — ${b}`, up ? 'good' : 'bad'); log(`${josa(FAC[f].n, '과/와')}의 관계가 [${b}]${up ? '로 깊어졌다' : '로 악화되었다'}.`, up ? 'good' : 'bad'); emit('rep', f, b); } else if (!quiet) log(`${FAC[f].n} 평판 ${v > 0 ? '+' : ''}${Math.round(v)}`, v > 0 ? 'good' : 'bad');
}
export function killRep(e) { // 처치에 따른 평판 변화
  const f = e.fac, w = [1, 5, 25][e.rank] * REWARD[e.rank]; if (f === 'player') return; if (!isFriendFac(f)) addRep(f, -w * (isDemon(f) ? 1 : 2), true);
  if (isDemon(f)) for (const l of REGIONS[G.map.reg].loc) addRep(l, w * 1.6, true); else for (const l of REGIONS[G.map.reg].dem) addRep(l, w * .9, true); if (RIVAL[f]) addRep(RIVAL[f], w * .8, true);
}
