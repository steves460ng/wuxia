// 저장을 지금 게임에 맞춘다. 저장을 열 때마다 save.js의 load가 upgrade → 기본값 채우기 → tidy 순서로 부른다
// 이미 바뀐 저장에 다시 불러도 같은 결과여야 한다. 옛 저장의 표본은 tools/test/fixed에 있고 saves 시험이 연다
import { SK, taught } from '../data/skills.js';
import { FAC, SPECIES } from '../data/factions.js';
import { BASE, mapInfo, QUESTS } from '../data/world.js';
import { ST, CARD, fixItem } from '../data/items.js';
import { MAPV } from '../data/rules.js';
// 임무를 번호로 적던 마지막 판의 순서. 임무를 더하거나 옮겨도 이 줄은 고치지 않는다
const OLDQ = 'kill equip enh gacha demon sect elite post boss lv14 dun0 dun1 castle1 lv25 dun2 friend dun3 dun4 castle3 dun5 dun6 dun7 deep castle8 tower30 reborn tower100'.split(' ');
// 저장의 모양이나 뜻이 바뀐 것을 옮긴다. 새로 바꿀 때는 여기에 하나를 더한다
const STEPS = [
  // 맵이 넓어지기 전: 자리가 어긋나므로 마을이나 던전 입구에서 시작한다
  s => { if (s.mapv !== MAPV) { s.mapv = MAPV; s.pos = null; s.bt = {}; } },
  // 지역 레벨을 섞기 전: 하던 배치 그대로 잇고, 환생할 때부터 섞는다
  s => { s.ord ||= [...BASE]; s.den ??= 7; },
  // 장비에 레벨이 있던 때
  s => { for (const it of [...s.inv || [], ...Object.values(s.eq || {}), ...s.store || []]) fixItem(it); },
  // 임무를 순서 번호(q.i)로 적던 때. 첫 던전과 레벨 14는 순서가 바뀌었다(#166). 바뀌기 전의 저장(qold가 없음)과 그때 그 둘을 하던 저장(qold가 1)은 옛 순서로 읽는다
  s => {
    const i = s.q?.i; if (i == null) return;
    const l = [...OLDQ]; if (s.qold ?? [9, 10].includes(i)) [l[9], l[10]] = [l[10], l[9]];
    s.qd = l.slice(0, i); s.q = { id: l[i] ?? null, c: s.q.c || 0 }; delete s.qold;
  },
];
export function upgrade(s) { for (const f of STEPS) f(s); return s; }
// 지금 게임에 없는 것을 빼고, 늘어난 지역의 자리를 채운다. d는 새 인물의 기본값이다
const drop = (o, ok) => { for (const k in o) if (!ok(k)) delete o[k]; };
export function tidy(s, d) {
  drop(s.sk, id => SK[id]); drop(s.cards, id => CARD[id]); drop(s.bag, k => ST[k]); drop(s.rep, f => FAC[f]); drop(s.kills, k => SPECIES[k]);
  s.bar = s.bar.map(id => s.sk[id] ? id : null);
  s.sects = s.sects.filter(f => taught(f).length);
  if (!CARD[s.form]) s.form = null;
  if (!CARD[s.pet]) s.pet = null;
  // 하던 임무가 없어졌거나, 모두 마친 뒤에 새 임무가 생겼으면 남은 것부터 준다
  if (!QUESTS.some(q => q.id === s.q.id)) s.q = { id: QUESTS.find(q => !s.qd.includes(q.id))?.id ?? null, c: 0 };
  if (s.bounty && !(FAC[s.bounty.f] && BASE.includes(s.bounty.reg))) s.bounty = null;
  const own = (x, y) => x && FAC[x.o] ? x : y;
  s.castle = d.castle.map((c, i) => own(s.castle[i], c));
  s.posts = d.posts.map((l, i) => l.map((p, k) => own(s.posts[i]?.[k], p)));
  s.ord = [...new Set([...s.ord.filter(i => BASE.includes(i)), ...BASE])];
  if (!BASE.includes(s.den)) s.den = s.ord[0];
  try { mapInfo(s.map); } catch { s.map = 'r' + s.ord[0]; s.pos = null; }
  return s;
}
