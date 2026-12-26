// 임무의 종류. 새 종류를 더할 때는 여기에 한 줄을 더한다. 임무 자체는 data/world.js의 QUESTS에 있다
//   now(s, q)  지금까지 한 만큼. 없으면 step으로 센 수(s.q.c)를 쓴다
//   to(T, q)   눌렀을 때 갈 곳. T는 track.js가 주는 길 찾기 도구다. 갈 곳이 없으면 null이나 undefined
//   hunt       갈 곳이 없거나 찾던 적이 곁에 있으면 자동 사냥을 켠다
//   open       갈 곳이 없을 때 열 창(없으면 임무 창)
import { G } from '../core/g.js';
import { isDemon } from '../data/factions.js';
import { SECT_REQ, teachers } from '../data/skills.js';
import { REP } from '../data/rules.js';
import { DUNGEONS, DENS } from '../data/world.js';
import { herbRep } from './faction.js';
import { betterThan } from './bag.js';
const mine = l => l.filter(x => x.o === 'player').length, demon = e => isDemon(e.fac) && e.rank < 2;
const castles = { now: s => mine(s.castle), to: T => T.npc('siege') };
export const QKIND = {
  kill: { hunt: 1 },
  demon: { hunt: 1, to: T => T.find(demon) },
  elite: { hunt: 1, to: T => T.find(e => e.rank === 1) },
  boss: { to: T => T.find(e => e.rank === 2) },
  level: { now: s => s.lv, hunt: 1 },
  equip: { now: s => Object.values(s.eq).filter(Boolean).length, to: T => G.s.inv.some(betterThan) ? null : T.npc('gear'), open: 'bag' },
  enh: { to: T => T.npc('smith') },
  gacha: { to: T => T.npc('gacha') },
  sect: { now: s => Math.max(s.q.c, s.sects.length), to: T => teachers(G.s.cls).some(f => G.s.rep[f] + (G.s.bag.herb || 0) * herbRep() >= SECT_REQ[0]) ? T.npc('envoy') : T.find(demon) },
  friend: { now: s => Object.keys(s.rep).filter(f => s.rep[f] >= REP.friend).length },
  post: { now: s => Math.max(s.q.c, mine(s.posts.flat()) ? 1 : 0), to: T => T.field ? T.post() || { none: 1 } : T.npc('tele') && { ...T.npc('tele'), n: '바깥으로' } },
  castle: castles,
  castles,
  dungeon: { now: (s, q) => s.clears[q.k] ? 1 : 0, to: (T, q) => T.dungeon([...DUNGEONS, ...DENS].find(d => d.id === q.k)) },
  tower: { now: s => s.tw.f, open: 'tower' },
  reb: { now: s => s.reb, open: 'reborn' },
};
