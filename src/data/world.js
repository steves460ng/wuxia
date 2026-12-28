// 8개 지역 · 5대 던전(각 3층) · 4대 마굴(각 2층) · 공성 맵
// 여기 적힌 레벨은 기본 배치다. 새 게임과 환생 때 setWorld가 지역끼리 바꿔 끼운다. 레벨은 늘 REGIONS에서 읽고 따로 적어 두지 않는다
import WORLD from '../config/world.js';
import LOOT from '../config/reward.js';
import HERO from '../config/hero.js';
import { curve } from '../core/util.js';
export const REGIONS = [
 { id:'r0', n:'하남 낙양평야', town:'낙양성', castle:'숭산관', lv:WORLD.region[0], loc:['gaebang','sorim'], dem:['bae','cheonma'], own:'cheonma', biome:'plain', at:[.57,.45], d:'중원의 한복판. 온 강호의 소문이 모여드는 곳.' },
 { id:'r1', n:'안휘 황산', town:'합비', castle:'창궁성', lv:WORLD.region[1], loc:['namgung'], dem:['hyeol','bae'], own:'namgung', biome:'pine', at:[.74,.56], d:'기암괴석과 소나무, 운해가 어우러진 검의 고장.' },
 { id:'r2', n:'호북 동정호', town:'양양', castle:'형주성', lv:WORLD.region[2], loc:['mudang','jegal'], dem:['myeong','hyeol'], own:'jegal', biome:'lake', at:[.53,.66], d:'호수와 강줄기가 얽힌 책사와 도사의 땅.' },
 { id:'r3', n:'섬서 화산', town:'서안', castle:'동관', lv:WORLD.region[3], loc:['hwasan','jongnam'], dem:['cheonma','myeong'], own:'cheonma', biome:'plum', at:[.39,.36], d:'절벽마다 매화가 피는 검문의 요람.' },
 { id:'r4', n:'하북 요동벌', town:'북평', castle:'산해관', lv:WORLD.region[4], loc:['paeng','moyong'], dem:['hyeol','cheonma'], own:'hyeol', biome:'steppe', at:[.7,.2], d:'눈발 날리는 초원. 도객과 짐승의 땅.' },
 { id:'r5', n:'사천 촉도', town:'성도', castle:'검각', lv:WORLD.region[5], loc:['dang','ami','cheongseong'], dem:['bae','hyeol'], own:'dang', biome:'bamboo', at:[.31,.62], d:'대숲이 하늘을 가린 독과 암기의 분지.' },
 { id:'r6', n:'운남 대리', town:'대리성', castle:'창산채', lv:WORLD.region[6], loc:['jeomchang'], dem:['bae','myeong'], own:'bae', biome:'jungle', at:[.27,.84], d:'독기 어린 밀림과 이방의 신을 모신 땅.' },
 { id:'r7', n:'청해 곤륜설산', town:'서녕', castle:'옥허궁', lv:WORLD.region[7], loc:['gonryun','gongdong'], dem:['cheonma','myeong'], own:'myeong', biome:'snow', at:[.14,.36], d:'만년설 너머 십만대산이 보이는 세상의 끝.' },
];
export const DUNGEONS = [
 { id:'d0', n:'낙양 지하묘역', reg:0, lv:WORLD.den.d0, fac:['gaebang','sorim','bae'], lord:'bae12', q:'낙양 지하묘역', theme:'tomb', d:'파헤쳐진 옛 왕후들의 무덤.' },
 { id:'d1', n:'검총', reg:2, lv:WORLD.den.d1, fac:['mudang','namgung','hyeol'], lord:'hyeol12', q:'검총의 주인', theme:'sword', d:'주인 잃은 검 만 자루가 꽂힌 검의 무덤.' },
 { id:'d2', n:'진시황릉', reg:3, lv:WORLD.den.d2, fac:['jongnam','jegal','cheonma'], lord:'cheonma13', q:'황제의 무덤', theme:'imperial', d:'수은의 강이 흐르는 황제의 지하궁전.' },
 { id:'d3', n:'만독굴', reg:5, lv:WORLD.den.d3, fac:['dang','cheongseong','bae'], lord:'bae13', q:'만독굴', theme:'poison', d:'당가조차 봉인한 천 가지 독의 둥지.' },
 { id:'d4', n:'북해빙궁', reg:7, lv:WORLD.den.d4, fac:['gonryun','moyong','myeong'], lord:'myeong12', q:'얼어붙은 궁전', theme:'ice', d:'얼음 속에 잠든 고대 무림의 궁전.' },
];
export const DENS = [
 { id:'m0', n:'배교 고독마굴', reg:1, lv:WORLD.den.m0, fac:['bae'], q:'고독마굴 토벌', theme:'poison', d:'살아있는 자를 제물로 고독을 키우는 굴.' },
 { id:'m1', n:'혈교 혈마굴', reg:4, lv:WORLD.den.m1, fac:['hyeol'], q:'혈마굴의 피', theme:'blood', d:'피가 강을 이룬 강시의 산실.' },
 { id:'m2', n:'명교 성화마굴', reg:6, lv:WORLD.den.m2, fac:['myeong'], q:'꺼지지 않는 성화', theme:'fire', d:'꺼지지 않는 성화가 용암으로 흐른다.' },
 { id:'m3', n:'천마 심마굴', reg:7, lv:WORLD.den.m3, fac:['cheonma'], apart:1, q:'천마를 베다', theme:'demon', d:'천마가 태어난 곳. 이곳을 살아 나온 자는 없다.' },
];
// ── 지역 레벨 섞기 ──
// 배치(ord)는 레벨이 낮은 자리부터 적은 지역 번호다. 던전과 마굴은 제자리에서 그 지역의 레벨을 따라간다
// 천마 심마굴(apart)은 어느 지역에도 없고 레벨이 늘 같다. reg는 들어온 지역이라 나갈 때 그 마을로 돌아간다
export const BASE = REGIONS.map((_, i) => i), DEEP = DENS.find(d => d.apart);
const HOLD = REGIONS.map((_, i) => [...DUNGEONS, ...DENS].find(d => d.reg === i && !d.apart)), RLV = REGIONS.map(r => r.lv), HLV = HOLD.map(d => d.lv);
let cur = BASE; const okOrd = o => Array.isArray(o) && o.length === 8 && BASE.every(i => o.includes(i));
export function setWorld(ord, gate = 7) { cur = okOrd(ord) ? ord : BASE; cur.forEach((r, k) => { REGIONS[r].lv = RLV[k]; REGIONS[r].tier = k; HOLD[r].lv = HLV[k]; }); DEEP.reg = REGIONS[gate] ? gate : 7; }
// 주인을 혼자 상대해 이길 만한 레벨(직접 싸워 보고 정했다). tough는 그 레벨로도 모자라는 던전에 더한다
export const wantLv = d => Math.min(HERO.maxLv, d.lv[1] - WORLD.want + (WORLD.tough[d.id] || 0));
export const nth = k => REGIONS[cur[k]], hold = k => HOLD[cur[k]], byLv = f => cur.map(i => f(REGIONS[i], i));
export const fitReg = lv => cur[Math.max(0, RLV.filter(l => l[0] <= lv).length - 1)]; // 이 레벨에 맞는 지역의 번호
export const newWorld = not => { let o; do { o = [...BASE]; for (let i = 7; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } } while (o[0] === not); return o; };
setWorld();
export const BIOME = {
 plain:  { g:['#5d7038','#7a8a45'], d:'#8a7048', k:'#77736a', trees:['broad','willow'], tree:.9, grass:1, water:.30, sky:'#b9c4b0', sun:'#fff0d0', amb:'#8fa0b8', wx:'leaf', leaf:['#5f8a35','#7fa040'] },
 pine:   { g:['#4c6238','#64794a'], d:'#7a6a50', k:'#6c7078', trees:['pine','pine','broad'], tree:1.2, grass:.9, water:.22, sky:'#c3d0dc', sun:'#fff4e2', amb:'#96a8c8', wx:'mist', leaf:['#35603a','#4a7a48'] },
 lake:   { g:['#54733f','#6f9050'], d:'#83714f', k:'#6b7470', trees:['willow','broad'], tree:.8, grass:1, water:.42, sky:'#b8d0d8', sun:'#fff2da', amb:'#8fb0c4', wx:'firefly', leaf:['#6d9a45','#8bb454'] },
 plum:   { g:['#6b6a44','#857c54'], d:'#8f7550', k:'#7d7468', trees:['plum','plum','pine'], tree:1, grass:.7, water:.2, sky:'#dcc4c4', sun:'#ffe6d2', amb:'#a898b4', wx:'petal', leaf:['#e58aa8','#f5b7c8'] },
 steppe: { g:['#7d7a52','#94906a'], d:'#86765a', k:'#777a80', trees:['bare','pine'], tree:.5, grass:.9, water:.24, sky:'#c4ccd6', sun:'#f4eee6', amb:'#94a4c0', wx:'snow', leaf:['#6a7a4a','#8a8a58'] },
 bamboo: { g:['#435f33','#587544'], d:'#6d6044', k:'#5f665e', trees:['bamboo','bamboo','bamboo','broad'], tree:1.6, grass:1, water:.26, sky:'#a8bfa0', sun:'#f6f4d0', amb:'#88a48c', wx:'leaf', leaf:['#5a8f3a','#7ab04c'] },
 jungle: { g:['#3e5a30','#55702f'], d:'#6a5438', k:'#5c6150', trees:['palm','broad','broad'], tree:1.4, grass:1, water:.33, sky:'#a4b490', sun:'#fff0c0', amb:'#7f9c80', wx:'firefly', leaf:['#3f7f35','#5f9a3a'] },
 snow:   { g:['#c9d4de','#e4ebf0'], d:'#9a9a98', k:'#8794a4', trees:['snowpine','snowpine','bare'], tree:.8, grass:.1, water:.2, sky:'#cfdbe8', sun:'#fdf6f0', amb:'#a8bcdc', wx:'snow', leaf:['#4a6a5a','#dfe9ee'] },
};
export const THEME = {
 tomb:    { f:'#6a6256', w:'#5a5348', acc:'#ffa040', amb:'#6a6880', props:['coffin','jar','bones','pillar'], wx:'dust', liquid:null },
 sword:   { f:'#5c6470', w:'#4a525e', acc:'#7ab8ff', amb:'#6478a0', props:['deadsword','deadsword','pillar','rock'], wx:'dust', liquid:null },
 imperial:{ f:'#7a6a4c', w:'#6a4a34', acc:'#ffc860', amb:'#8a7868', props:['terracotta','terracotta','pillar','brazier'], wx:'dust', liquid:'#9ab0b8' },
 poison:  { f:'#4c5a40', w:'#3a4632', acc:'#a0ff50', amb:'#5c7a58', props:['mushroom','mushroom','bones','jar'], wx:'spore', liquid:'#7ac42a' },
 ice:     { f:'#9ab4c8', w:'#7a9ab8', acc:'#a0e4ff', amb:'#88a8d0', props:['crystal','crystal','pillar','rock'], wx:'snow', liquid:'#8fdcff' },
 blood:   { f:'#5a3c3a', w:'#48282a', acc:'#ff4a3a', amb:'#8a5058', props:['coffin','bones','brazier','spike'], wx:'ember', liquid:'#a01018' },
 fire:    { f:'#6a4a38', w:'#4a3028', acc:'#ff8a30', amb:'#906050', props:['brazier','pillar','spike','rock'], wx:'ember', liquid:'#ff5a10' },
 demon:   { f:'#403a4c', w:'#2c2636', acc:'#c04aff', amb:'#6a5888', props:['spike','crystal','bones','brazier'], wx:'ember', liquid:'#6a1ac0' },
};
export const mapInfo = id => {
  if (id[0] === 'r') { const r = REGIONS[+id[1]]; return { id, type: 'field', reg: +id[1], n: r.n, lv: r.lv, r }; }
  if (id[0] === 's') { const r = REGIONS[+id[1]]; return { id, type: 'siege', reg: +id[1], n: r.castle + ' 공성전', lv: r.lv, r }; }
  if (id[0] === 'a') { const f = +id.slice(1), r = REGIONS[Math.floor((f - 1) / 10) % 8]; return { id, type: 'arena', reg: 0, n: `천하비무대 ${f}층`, lv: [f, f], r }; }
  const den = id[0] === 'm', D = (den ? DENS : DUNGEONS)[+id[1]], fl = +id[3], nf = den ? 2 : 3;
  const span = (D.lv[1] - D.lv[0]) / nf;
  return { id, type: 'dungeon', den, apart: D.apart, reg: D.reg, n: `${D.n} ${fl + 1}층`, lv: [Math.round(D.lv[0] + span * fl), Math.round(D.lv[0] + span * (fl + 1))], D, floor: fl, last: fl === nf - 1, nf };
};
// 마을 사람. at은 마을 한가운데에서 떨어진 자리, dir은 보는 방향. 말을 걸면 여는 창은 w-town.js의 TALK에 같은 이름(k)으로 적는다
export const NPCS = [
 { k:'potion', n:'만복', t:'잡화상', at:[-5.6,-3], look:{ body:'light', c:['#6a8a4a','#3a3020','#e0c070'], hat:'cap' }, say:'금창약 떨어지면 저승길이라네. 넉넉히 사 가게.' },
 { k:'gear', n:'장팔', t:'무기·방어구 상인', at:[5.6,-3.3], look:{ body:'light', c:['#8a5a3a','#302018','#d0a060'], hat:'band', beard:1 }, say:'싸구려도 목숨값은 하지. 뭘 찾나?' },
 { k:'smith', n:'구야자의 후손', t:'대장장이', at:[9.5,6.4], look:{ body:'rag', c:['#4a3a34','#2a2020','#ff9040'], hat:'bald', beard:1, weapon:'hammer' }, say:'깡! …터져도 내 탓은 하지 말게. 다 하늘의 뜻이야.' },
 { k:'store', n:'도평', t:'창고지기', at:[-9.5,-5.6], look:{ body:'robe', c:['#4a5a7a','#28303c','#c0c8d8'], hat:'gat' }, say:'귀한 물건은 맡겨 두시오. 내 눈이 닿는 한 잃어버릴 일은 없소.' },
 { k:'tele', n:'운중자', t:'전송 술사', at:[0,-1.6], look:{ body:'robe', c:['#6a4a9a','#2a2040','#d0a0ff'], hat:'gat', beard:2, weapon:'staff' }, say:'천 리 길도 한 걸음이지. 어디로 보내줄까?' },
 { k:'envoy', n:'백리현', t:'문파 연락관', at:[-3.6,-6.4], look:{ body:'robe', c:['#e8e4d8','#6a2a2a','#ffd060'], hat:'topknot', weapon:'sword' }, say:'문파와 세가의 문은 덕을 쌓은 자에게 열립니다.' },
 { k:'gacha', n:'금선랑', t:'천기 뽑기상', at:[3.6,-6.2], look:{ body:'robe', c:['#c04060','#401828','#ffd880'], hat:'hair', female:1, weapon:'fan' }, say:'오늘은 왠지… 신화가 나올 상이신데요?' },
 { k:'merc', n:'철무령', t:'용병대장', at:[-9.6,7.6], dir:1.2, look:{ body:'armor', c:['#5a5a64','#2a2a30','#c04030'], hat:'helm', weapon:'spear' }, say:'돈만 내면 천마 목에도 창을 꽂아 드리지.' },
 { k:'siege', n:'교위 한충', t:'공성 모집관', at:[-4.5,9.2], look:{ body:'armor', c:['#7a2a24','#2a1814','#e0b050'], hat:'helm', beard:1, weapon:'spear' }, say:'군량이 있어야 군사가 모이고, 군사가 있어야 성문이 열리오.' },
 { k:'bounty', n:'포두 엄정', t:'현상금 관리', at:[9.8,0.6], look:{ body:'light', c:['#2a3a5a','#181c28','#e0b040'], hat:'gat', weapon:'dao' }, say:'의뢰는 산더미, 사람은 모자라지.' },
 { k:'inn', n:'월향', t:'객잔 주인', at:[-9.8,0.2], dir:1.2, look:{ body:'robe', c:['#a05a6a','#4a2830','#ffe0b0'], hat:'hair', female:1 }, say:'한숨 자고 가세요. 잃은 기억도 돌아온답니다.' },
];
// 주 임무. 지역과 던전이 나오는 임무는 지금 배치에서 그 차례인 곳을 가리킨다
const land = k => nth(k).n.split(' ').at(-1), dun = (id, k, rw, D = () => hold(k)) => ({ id, get n() { return D().q; }, get d() { const d = D(); return `${d.n} 최하층의 ${d.id[0] === 'm' ? '주인을' : '우두머리를'} 처치하자. 권장 레벨은 ${wantLv(d)} 이상이다.`; }, t: 'dungeon', get k() { return D().id; }, c: 1, rw });
// id는 저장에 남으므로 바꾸지 않는다. 순서를 바꾸거나 사이에 끼우는 것은 괜찮다: 마치지 않은 것 가운데 맨 앞을 다음 임무로 준다
export const QUESTS = [
 { id:'kill', n:'강호의 첫걸음', get d() { return `${nth(0).town} 밖으로 나가 적을 쓰러뜨리자. 밖에서 [전투]를 켜면 알아서 싸운다.`; }, t:'kill', c:4, rw:LOOT.quest.kill },
 { id:'equip', n:'쓸 만한 무기', d:'객점 앞 상인이나 전리품으로 장비를 3개 이상 착용하자.', t:'equip', c:3, rw:LOOT.quest.equip },
 { id:'enh', n:'대장장이의 망치', d:'마을 대장장이를 찾아가 강화를 3회 시도하자.', t:'enh', c:3, rw:LOOT.quest.enh },
 { id:'gacha', n:'하늘이 점지한 물건', d:'마을의 천기 뽑기상에게 뽑기를 1회 해 보자. 원보는 임무와 정예·우두머리에게서 얻는다.', t:'gacha', c:1, rw:LOOT.quest.gacha },
 { id:'demon', n:'마교의 그림자', d:'사대마교 소속 적을 12명 처치하자. 마교를 치면 문파 공헌패가 나온다.', t:'demon', c:12, rw:LOOT.quest.demon },
 { id:'sect', n:'천하무공을 찾아서', d:'마을의 문파 연락관에게 공헌패를 바쳐 한 문파나 세가의 평판 100을 쌓고, 그곳의 무공을 하나 배우자.', t:'sect', c:1, rw:LOOT.quest.sect },
 { id:'elite', n:'정예 사냥', d:'이름 앞에 ◆가 붙은 정예 적을 3명 처치하자.', t:'elite', c:3, rw:LOOT.quest.elite },
 { id:'post', n:'깃발을 꽂아라', d:'지도에서 붉은 깃발의 거점을 골라 수비병을 모두 쓰러뜨리고 점령하자.', t:'post', c:1, rw:LOOT.quest.post },
 { id:'boss', n:'우두머리의 목', d:'지역 우두머리를 1명 처치하자.', t:'boss', c:1, rw:LOOT.quest.boss },
 { id:'lv14', get n() { return `${land(1)} 가는 길`; }, get d() { return `레벨 14를 달성하자. 이쯤이면 ${nth(1).n}에서도 싸울 만하다.`; }, t:'level', c:14, rw:LOOT.quest.lv14 },
 dun('dun0', 0, LOOT.quest.dun0),
 dun('dun1', 1, LOOT.quest.dun1),
 { id:'castle1', n:'성주의 꿈', d:'마을의 공성 모집관에게 군량을 모아 주고, 공성전에서 이겨 성을 하나 차지하자.', t:'castle', c:1, rw:LOOT.quest.castle1 },
 { id:'lv25', get n() { return `${land(2)} 가는 길`; }, get d() { return `레벨 25를 달성하자. 다음에 갈 곳은 ${nth(2).n}이다.`; }, t:'level', c:25, rw:LOOT.quest.lv25 },
 dun('dun2', 2, LOOT.quest.dun2),
 { id:'friend', n:'강호의 벗', d:'세 개 세력과 [우호] 이상이 되자.', t:'friend', c:3, rw:LOOT.quest.friend },
 dun('dun3', 3, LOOT.quest.dun3),
 dun('dun4', 4, LOOT.quest.dun4),
 { id:'castle3', n:'세 개의 성', d:'성을 3개 보유하자.', t:'castles', c:3, rw:LOOT.quest.castle3 },
 dun('dun5', 5, LOOT.quest.dun5),
 dun('dun6', 6, LOOT.quest.dun6),
 dun('dun7', 7, LOOT.quest.dun7),
 dun('deep', 8, LOOT.quest.deep, () => DEEP),
 { id:'castle8', n:'천하제일', d:'여덟 성을 모두 차지해 천하를 통일하자.', t:'castles', c:8, rw:LOOT.quest.castle8 },
 { id:'tower30', n:'비무대의 이름', d:'천하비무대 30층을 돌파하자. 메뉴의 [비무]에서 도전한다.', t:'tower', c:30, rw:LOOT.quest.tower30 },
 { id:'reborn', n:'낡은 껍질을 벗다', d:'레벨 99에 이르러 환골탈태하자.', t:'reb', c:1, rw:LOOT.quest.reborn },
 { id:'tower100', n:'고금제일인', d:'천하비무대 100층을 돌파하자.', t:'tower', c:100, rw:LOOT.quest.tower100 },
];
export const QNAME = { gold:'금화', gem:'원보' };
export const MAXLV = HERO.maxLv;
// 다음 레벨까지 잡아야 할 같은 레벨 적의 수 × 그 경험치
const X = HERO.xp; export const xpNeed = L => Math.round((L <= X.at ? X.base + X.n * Math.pow(L / X.at, X.pow) : X.after * Math.pow(L / X.at, X.afterPow)) * mobXp(L));
export const mobXp = m => curve(LOOT.xp, m);
export const POSTN = ['서로군', '동로군', '중로군']; // 거점 이름
