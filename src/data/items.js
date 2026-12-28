import HERO from '../config/hero.js';
import GEAR from '../config/gear.js';
import ENH from '../config/enhance.js';
import LOOT from '../config/reward.js';
import CARDS from '../config/card.js';
import GOODS from '../config/item.js';
import { SHARD, pc } from './rules.js';
import { CLASSES } from './skills.js';
import { rint, rnd, pick, weighted, R, curve } from '../core/util.js';
const RARITY = [
  { n: '일반', c: '#cfc8b8' }, { n: '고급', c: '#6fd36f' }, { n: '희귀', c: '#5aa8ff' },
  { n: '영웅', c: '#ff5f52' }, { n: '전설', c: '#c77dff' }, { n: '신화', c: '#ffc83d' }];
export const RAR = RARITY.map((x, r) => ({ ...x, m: GEAR.grade.mul[r], op: GEAR.grade.opt[r] })); // m 능력 배수, op 추가 능력의 수
export const SLOTS = { weapon: '무기', helm: '투구', armor: '갑옷', glove: '장갑', boots: '신발', cape: '망토', neck: '목걸이', ring: '반지', ring2: '반지', belt: '허리띠' };
export const slotKind = s => s === 'ring2' ? 'ring' : s;
export const isAcc = k => k === 'neck' || k === 'ring' || k === 'belt';
export const WT = { dao: '도', dagger: '비수', fan: '부채', sword: '검', staff: '지팡이' };
export const WT_CLASS = Object.fromEntries(Object.entries(CLASSES).map(([k, c]) => [c.wt, k]));
const TIER = ['낡은', '강철', '만년한철', '명장의']; // 이름 앞말은 등급을 나타낸다. 전설과 신화는 고유한 이름을 쓴다
const ANAME = { helm: ['두건', '투구'], armor: ['경갑', '전포'], glove: ['수갑', '장갑'], boots: ['가죽신', '전투화'], cape: ['망토', '피풍'], neck: ['목걸이', '염주'], ring: ['반지', '옥환'], belt: ['허리띠', '요대'] };
const WNAME = { dao: ['유엽도', '대감도', '귀두도'], dagger: ['비수', '유엽비도', '자오침'], fan: ['철선', '학우선', '판관선'], sword: ['장검', '청강검', '연검'], staff: ['법장', '골장', '선장'] };
const LEG = { dao: ['도룡도', '용아도', '참마도'], dagger: ['폭우이화침', '공작령', '혈접비'], fan: ['와룡우선', '건곤선', '파초선'], sword: ['창궁신검', '의천검', '집행검'], staff: ['수왕의 뼈지팡이', '천랑장', '세계수 가지'],
  helm: ['용왕투구', '천마의 관'], armor: ['금사연갑', '천잠보의'], glove: ['패왕의 수갑', '묵룡수'], boots: ['답설화', '비룡화'], cape: ['피의 망토', '운룡피풍'], neck: ['봉황의 눈물', '혼원주'], ring: ['장문영부', '만년옥환'], belt: ['거인의 요대', '구룡요대'] };
const OPT = GEAR.opt;
export const isStat = k => k in { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 };
let uid = Date.now() % 1e9;
// 장비에는 레벨이 없다. 능력치는 입은 인물의 레벨을 따라 함께 자란다(#147). calc가 레벨을 알려 준다
let LV = 1; export const setGearLv = v => { LV = Math.max(1, Math.min(GEAR.maxLv, v)); };
// 높은 지역일수록 희귀 이상이 잘 나온다
export const rarityUp = lv => LOOT.gradeLv[0] + lv * LOOT.gradeLv[1];
export function rollRarity(luck = 0, lv = 50) { // luck: 0 일반 몹, 1 정예, 2 우두머리
  const w = LOOT.grade[luck].map((v, i) => i > 1 ? v * rarityUp(lv) : v);
  let r = R() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < 6; i++) { r -= w[i]; if (r <= 0) return i; } return 0;
}
const nameOf = (r, base, k) => r >= 4 ? pick(LEG[k]) : TIER[r] + ' ' + base;
function addAx(it) { // 아직 없는 추가 능력을 하나 붙인다. 근력 같은 능력치는 인물 레벨에 따라 자라므로 바탕값을 적는다
  const k = pick(Object.keys(OPT).filter(k => !it.ax.some(a => a.k === k))), [a, b] = OPT[k], v = a + (b - a) * rnd(.2, 1);
  it.ax.push({ k, v: +(v * (1 + it.r * (isStat(k) ? GEAR.optUpStat : GEAR.optUp))).toFixed(4) });
}
export const axVal = a => isStat(a.k) ? Math.round(a.v * (1 + LV / GEAR.optLv)) : a.v;
export function makeItem(r, o = {}) {
  const kind = o.kind || pick(['weapon', 'weapon', 'helm', 'armor', 'glove', 'boots', 'cape', 'neck', 'ring', 'belt']);
  const wt = kind === 'weapon' ? (o.wt || pick(Object.keys(WT))) : null;
  const it = { u: ++uid, k: kind, wt, r, e: 0, n: nameOf(r, pick(wt ? WNAME[wt] : ANAME[kind]), wt || kind), ax: [], lock: r >= 4 ? 1 : 0 };
  while (it.ax.length < RAR[r].op) addAx(it);
  return it;
}
// 승급: 등급이 하나 오르고 추가 능력이 하나 는다. 강화는 그대로다
export function raise(it) { it.r++; it.n = it.r === 5 ? it.n : nameOf(it.r, it.n.split(' ').pop(), it.wt || it.k); if (it.r >= 4) it.lock = 1; addAx(it); }
// 아이템 레벨이 있던 때의 장비를 지금 꼴로 바꾼다. 이미 바꾼 장비는 그대로 둔다
export function fixItem(it) {
  if (it?.il == null) return it; for (const a of it.ax) if (isStat(a.k)) a.v = +(a.v / (1 + it.il / 30)).toFixed(4);
  if (it.r < 4) it.n = nameOf(it.r, it.n.split(' ').pop()); delete it.il; return it;
}
// 강화 배율: 안전 구간은 완만, 이후 급격히 상승
const UP = ENH.mul; export const enhMul = e => 1 + Math.min(e, UP.at) * UP.low + Math.max(0, e - UP.at) * UP.mid + Math.max(0, e - UP.top) * UP.high;
export const wAtk = il => curve(GEAR.atk, il);
export function itemStats(it) {
  const il = LV, m = RAR[it.r].m * enhMul(it.e), o = {};
  if (it.k === 'weapon') o.atk = Math.round(wAtk(il) * m);
  else if (it.k === 'neck' || it.k === 'ring') { o.atk = Math.round(wAtk(il) * GEAR.accAtk * m); o.hp = Math.round(curve(GEAR.hp, il) * m); }
  else o.def = Math.round(curve(GEAR.def, il) * GEAR.part[it.k] * m);
  if (it.k === 'belt' || it.k === 'armor') o.hp = Math.round(curve(GEAR.hp, il) * m);
  return o;
}
export const itemScore = it => { const s = itemStats(it); return Math.round(((s.atk || 0) * 3 + (s.def || 0) * 2.5 + (s.hp || 0) * .5) * (1 + it.ax.length * .06) + it.ax.reduce((a, x) => a + (isStat(x.k) ? axVal(x) * 2 : x.v * LV * 8), 0)); };
// 내구도. 적혀 있지 않은 장비는 새것이다
export const dura = it => it.du ?? 100, duraMax = it => it.mx ?? 100;
// 값은 등급으로만 정한다. 레벨을 따르면 낮은 레벨에 싸게 사서 쟁이게 된다(환생하면 다시 레벨 1이다)
export const lvCost = () => curve(GEAR.cost, LV); // 수리비와 군량처럼 레벨을 따르는 값의 기준
export const itemPrice = it => Math.round((GEAR.priceWorn + (1 - GEAR.priceWorn) * duraMax(it) / 100) * GEAR.price[it.r] * (1 + it.e * GEAR.priceUp));
// 군량창고에 맡길 때의 가치. 안전 강화까지는 조금씩, 그 뒤로는 한 단계마다 크게 는다
export const itemGrain = it => { const s = Math.min(it.e, safeEnh(it)); return Math.round(itemPrice({ ...it, e: 0 }) * Math.min(1, lvCost() / GEAR.grain.lv) * (1 + s * GEAR.grain.up) * GEAR.grain.risk ** (it.e - s)); };
export const GEM_GRAIN = 100;
export const itemName = it => (it.e ? `+${it.e} ` : '') + it.n;
export const safeEnh = it => ENH.safe[catOf(it)];
export function enhChance(it) { // 다음 단계 성공률
  const s = safeEnh(it), e = it.e;
  if (e < s) return 1;
  const o = e - s; return isAcc(it.k) ? ENH.chance.acc[o] ?? ENH.chance.accEnd : ENH.chance.gear[o] ?? ENH.chance.gearEnd;
}
export const MAX_ENH = ENH.max;
// 승급의 재료가 되는 분류. 주문서의 종류와 같다
export const catOf = it => it.k === 'weapon' ? 'weapon' : isAcc(it.k) ? 'acc' : 'armor';
export const CATS = { weapon: '무기', armor: '방어구', acc: '장신구' };
// 소모품. heal·mana·buff는 마시는 것, at은 직접 쓰지 않고 찾아갈 사람(NPCS의 k), all은 한꺼번에 쓰기, u는 세는 말(없으면 장). 그 밖에 쓰면 하는 일은 act.js의 USE에 적는다. 값과 효과(p, lv, heal, mana, buff, dur)는 src/config/item.js에 있다
const I = GOODS.list, healTxt = k => `생명력을 최대치의 ${pc(I[k].heal[0])} + ${I[k].heal[1]} 회복`, min = k => `${I[k].dur / 60}분간`, SW = ENH.safe.weapon, SA = ENH.safe.armor;
export const ST = {
  hp1: { n: '금창약', h: '創', c: '#e0503c', d: healTxt('hp1') },
  hp2: { n: '대환단 조각', h: '還', c: '#ff7a3c', d: healTxt('hp2') },
  hp3: { n: '소환단', h: '丹', c: '#ffb03c', d: healTxt('hp3') },
  mp1: { n: '운기단', h: '氣', c: '#3c8ce0', d: `내력을 최대치의 ${pc(I.mp1.mana)} 회복` },
  haste: { n: '녹색 경신단', h: '速', c: '#3fc25a', d: `${min('haste')} 이동·공격속도 증가` },
  brave: { n: '용맹단', h: '勇', c: '#d8a020', d: `${min('brave')} 공격력·공격속도 증가` },
  ret: { n: '귀환 부적', h: '歸', c: '#c9a0ff', d: '현재 지역의 마을로 돌아간다' },
  tele: { n: '순간이동 부적', h: '移', c: '#8fd0ff', d: '둘레의 무작위 위치로 피한다. 지도에서 이정표로 갈 때도 한 장씩 쓴다' },
  wen: { n: '무기 강화 주문서', h: '武', c: '#ffd166', at: 'smith', d: `무기를 +1 강화한다. +${SW} 이후 실패 시 증발` },
  aen: { n: '갑옷 강화 주문서', h: '甲', c: '#bfe3ff', at: 'smith', d: `방어구를 +1 강화한다. +${SA} 이후 실패 시 증발` },
  cen: { n: '장신구 강화 주문서', h: '珠', c: '#ffb0e0', at: 'smith', d: '장신구를 +1 강화한다. 처음부터 실패 시 증발' },
  bwen: { n: '축복받은 무기 주문서', h: '祝', c: '#fff2a8', at: 'smith', d: `무기를 +1~+${ENH.bless.length} 강화한다. +${SW - 1}에서 쓰면 안전 구간을 건너뛸 수 있다. +${SW}부터는 +1` },
  baen: { n: '축복받은 갑옷 주문서', h: '福', c: '#e8ffff', at: 'smith', d: `방어구를 +1~+${ENH.bless.length} 강화한다. +${SA - 1}에서 쓰면 안전 구간을 건너뛸 수 있다. +${SA}부터는 +1` },
  prot: { n: '파멸 방지 부적', h: '護', c: '#ff8ad0', at: 'smith', d: '강화 실패 시 장비가 증발하지 않는다 (소모)' },
  manual: { n: '무공 비급', h: '秘', c: '#ffc83d', all: 1, d: `무공 점수 ${HERO.manual}을 얻는다` },
  shard: { n: '영석 조각', h: '片', c: '#7fd8ff', at: 'smith', u: '개', d: `${SHARD.per}개를 모으면 대장장이가 영석으로 만들어 준다. 높은 지역의 적일수록 많이 떨군다` },
  stone: { n: '영석', h: '靈', c: '#66b8ff', at: 'smith', u: '개', d: '대장장이의 [제작]에서 축복 주문서와 파멸 방지 부적을 만든다' },
  herb: { n: '문파 공헌패', h: '功', c: '#a8ffb0', at: 'envoy', d: `문파 연락관에게 바쳐 평판 ${LOOT.herbRep}을 얻는다. 적대 문파의 평판은 그만큼 떨어진다` },
};
for (const k in ST) Object.assign(ST[k], I[k]);
export const HEALS = Object.keys(ST).filter(k => ST[k].heal), BUFFS = Object.keys(ST).filter(k => ST[k].buff); // 약한 것부터
export const KEEP = ['manual', 'prot', 'bwen', 'baen', 'wen', 'aen', 'cen', 'herb', 'stone', 'shard']; // 죽으면 절반을 유해에 남기는 것
export function rollStack(rank) {
  const of = (o, m = 1) => Object.entries(o).map(([k, w]) => ({ k, w: w * m, q: LOOT.stackQ[k] })), t = of(LOOT.stack);
  if (rank) t.push(...of(LOOT.stackRank, rank), { k: 'hp3', w: LOOT.stackHp3 });
  const x = weighted(t); return [x.k, x.q ? rint(...x.q) : 1];
}
// 변신(화신) 카드 — sp 는 외형으로 쓰는 크리쳐. 능력(mods)은 src/config/card.js에 있다
const f = (id, n, r, sp) => ({ id, n, r, sp, mods: CARDS.mods[id] });
export const FORMS = [
  f('f1', '산적 졸개', 0, 'gaebang0'), f('f2', '초원 늑대', 0, 'moyong1'), f('f3', '소림 행자', 0, 'sorim0'), f('f4', '당가 문지기', 0, 'dang2'), f('f5', '무당 도동', 0, 'mudang0'), f('f6', '혈교 신도', 0, 'hyeol0'),
  f('f7', '백련검수', 1, 'jongnam6'), f('f8', '설표', 1, 'gonryun4'), f('f9', '철갑 장정', 1, 'paeng5'), f('f10', '흑풍대 척후', 1, 'cheonma1'), f('f11', '성화 술사', 1, 'myeong2'), f('f12', '단문도객', 1, 'paeng7'),
  f('f13', '십팔나한', 2, 'sorim8'), f('f14', '매화검수', 2, 'hwasan8'), f('f15', '운룡 고수', 2, 'gonryun8'), f('f16', '백액대호', 2, 'paeng11'), f('f17', '사대금강', 2, 'sorim9'), f('f18', '태극도인', 2, 'mudang9'),
  f('f19', '암기각주 당소소', 3, 'dang12'), f('f20', '창궁검대주 남궁혁', 3, 'namgung12'), f('f21', '낭왕 모용걸', 3, 'moyong12'), f('f22', '빙백신녀', 3, 'gonryun13'), f('f23', '강시왕', 3, 'hyeol13'),
  f('f24', '도왕 팽진천', 4, 'paeng14'), f('f25', '검왕 남궁천', 4, 'namgung14'), f('f26', '매화검선 악불해', 4, 'hwasan14'), f('f27', '신산 제갈명', 4, 'jegal14'),
  f('f28', '천마 독고무적', 5, 'cheonma14'), f('f29', '만고신 아수라', 5, 'bae14'), f('f30', '광명왕 장무영', 5, 'myeong14'),
];
export const PETS = [
  f('p1', '들개', 0, 'gaebang2'), f('p2', '아기 멧돼지', 0, 'moyong5'), f('p3', '독거미', 0, 'jeomchang5'), f('p4', '박쥐', 0, 'hyeol1'), f('p5', '산양', 0, 'hwasan4'),
  f('p6', '사냥개', 1, 'paeng4'), f('p7', '흰 매', 1, 'namgung4'), f('p8', '녹혈독사', 1, 'dang3'), f('p9', '화염여우', 1, 'myeong3'), f('p10', '선학', 1, 'mudang4'),
  f('p11', '설원 백랑', 2, 'moyong9'), f('p12', '은사자', 2, 'namgung10'), f('p13', '사막 전갈왕', 2, 'gongdong11'), f('p14', '현무 석상', 2, 'mudang3'),
  f('p15', '흑염마수', 3, 'cheonma11'), f('p16', '화염사자', 3, 'myeong11'), f('p17', '백련 영사', 3, 'ami11'),
  f('p18', '청익복왕', 4, 'myeong12'), f('p19', '초원의 왕', 4, 'moyong14'), f('p20', '아수라의 분신', 5, 'bae14'),
];
export const CARD = Object.fromEntries([...FORMS, ...PETS].map(c => [c.id, c]));
export const GACHA = {
  gear: { n: '천하명장 장비 뽑기', h: '器', ...CARDS.gacha.gear, d: '장비를 획득합니다. 높은 등급은 끝까지 쓸 수 있습니다. 무기는 자기 세가 무기가 나올 확률이 높습니다.' },
  form: { n: '강호영웅 화신 뽑기', h: '化', ...CARDS.gacha.form, d: '강호 고수의 모습으로 변신합니다. 등급이 높을수록 공격속도와 능력치가 크게 오릅니다.' },
  pet: { n: '신수영물 뽑기', h: '獸', ...CARDS.gacha.pet, d: '함께 다니며 싸우는 영물을 얻습니다. 능력치를 상시 올려줍니다.' },
};
export const PITY = CARDS.pity.n; // 이 횟수 안에 영웅 이상 확정
