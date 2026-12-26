// 무공 데이터. t: 유형 / st: 위력과 최대 성취를 결정하는 스탯 / m: 공격력 배수 / r: 사거리 / a: 반경 / req: 필요 레벨(내 세가). 다른 세가와 문파의 무공은 단계(tierOf)마다 평판이 필요하다
export const STATS = { str: ['근력', '근접 공격력'], dex: ['신법', '암기 공격력 · 치명 · 회피 · 공격속도'], con: ['체질', '생명력 · 방어력'], int: ['오성', '술법 공격력 · 최대 내력'], wis: ['심성', '내력 회복 · 치유량 · 자연지기'], cha: ['위엄', '평판 획득 · 거래가 · 동료의 힘'] };
// el 기본 공격의 속성, shot 원거리로 던지는 것(없으면 근접), spark 맞을 때 튀는 빛, sub 자동 분배에서 다섯에 하나를 받는 능력치, body·hat·hairC 겉모습(hat은 남자)
export const CLASSES = {
  paeng: { n: '하북팽가', job: '도객', like: '기사', main: 'str', wt: 'dao', range: 1.9, as: 1.15, base: { str: 18, dex: 12, con: 18, int: 8, wis: 9, cha: 10 }, hp: 1.3, mp: .7, def: 1.2, el: 'gold', sub: 'con', body: 'armor', hat: 'helm', d: '두꺼운 갑주와 거대한 도(刀)로 전열을 부수는 근접 전사. 가장 튼튼하고 다루기 쉽다.' },
  dang: { n: '사천당가', job: '암기술사', like: '요정', main: 'dex', wt: 'dagger', range: 7.5, as: .95, base: { str: 9, dex: 19, con: 12, int: 11, wis: 12, cha: 12 }, hp: .95, mp: 1, def: .9, el: 'poison', shot: 'dagger', spark: 'poison', sub: 'int', body: 'light', hat: 'band', d: '비도와 독으로 다가오기 전에 끝내는 원거리 딜러. 중독과 다중 투척이 특기.' },
  jegal: { n: '제갈세가', job: '술사', like: '마법사', main: 'int', wt: 'fan', range: 7, as: 1.35, base: { str: 7, dex: 11, con: 11, int: 20, wis: 16, cha: 10 }, hp: .85, mp: 1.5, def: .8, el: 'fire', shot: 'orb', sub: 'wis', body: 'robe', hat: 'crown', hairC: '#2a2430', d: '부채 하나로 천뢰와 화염을 부리는 광역 술사. 몸은 약하지만 화력은 최강.' },
  namgung: { n: '남궁세가', job: '검협', like: '성기사', main: 'str', wt: 'sword', range: 1.9, as: 1.1, base: { str: 16, dex: 12, con: 15, int: 10, wis: 14, cha: 14 }, hp: 1.15, mp: 1, def: 1.15, el: 'sword', sub: 'wis', body: 'armor', hat: 'topknot', d: '창궁의 검기와 호신강기, 회복을 겸비한 만능 검사. 동료와 함께할 때 더 강하다.' },
  moyong: { n: '모용세가', job: '수신술사', like: '드루이드', main: 'wis', wt: 'staff', range: 5.5, as: 1.2, base: { str: 12, dex: 12, con: 14, int: 13, wis: 18, cha: 14 }, hp: 1.05, mp: 1.2, def: 1, el: 'nature', shot: 'orb', sub: 'cha', body: 'fur', hat: 'wild', d: '늑대를 부리고 곰으로 화신하며 자연의 기로 치유하는 변신술사. 소환과 지속전의 달인.' },
};
// 무공의 종류. n 이름, self 상대 없이 쓴다, melee 몸으로 친다(동작과 소리), gate 자동 사냥이 성문에도 쓴다, min 가장 짧은 사거리, free 상대가 없어도 쓴다, snd 소리. 하는 일은 combat.js의 RUN, 자동 사냥이 아끼는 때는 hunt.js의 HOLD에 같은 이름으로 적는다
export const SKIND = {
  hit: { n: '단일 근접', melee: 1, gate: 1, min: 2.2 }, cone: { n: '전방 부채꼴', melee: 1, gate: 1 }, nova: { n: '주위 광역', melee: 1, self: 1 }, proj: { n: '투사체' }, aoe: { n: '지정 광역' }, chain: { n: '연쇄' },
  dash: { n: '돌진', melee: 1 }, blink: { n: '회피 이동', free: 1 }, buff: { n: '강화', self: 1, snd: 'buff' }, heal: { n: '치유', self: 1, snd: 'buff' }, summon: { n: '소환', self: 1 }, passive: { n: '상시' },
};
export const onSelf = k => !!SKIND[k.t].self || k.t === 'aoe' && k.r === 0; // 내 둘레에 쓰는가
// i는 무공의 번호다. id(세력_번호)가 저장에 남고 그림(glyph.js)도 번호로 찾으므로, 순서를 바꾸거나 사이에 끼워도 있던 번호는 고치지 않는다. 새 무공은 안 쓴 번호를 받는다
const S = (own, rows) => rows.map(r => ({ id: own + '_' + r.i, own, ...r }));
const P = (i, n, h, st, req, mods, d) => ({ i, n, h, t: 'passive', st, req, mods, d });
export const SKILLS = [
// ───── 오대세가 ─────
...S('paeng', [
 { i:0, n:'맹호하산', h:'虎', t:'hit', st:'str', el:'gold', m:2.4, hits:1, r:2.3, cd:4, mp:8, req:1, d:'범이 산을 내려오듯 내려찍는다.' },
 { i:1, n:'오호단문도', h:'斷', t:'cone', st:'str', el:'gold', m:1.05, hits:3, r:3.8, a:2.2, cd:7, mp:16, req:5, d:'다섯 범의 기세로 전방을 세 번 벤다.' },
 { i:2, n:'철포삼', h:'鐵', t:'buff', st:'con', el:'earth', mods:{def:.35, hpreg:.004}, dur:40, cd:45, mp:22, req:10, d:'온몸을 강철처럼 단련해 방어력을 높인다.' },
 { i:3, n:'돌진참', h:'突', t:'dash', st:'str', el:'gold', m:2.1, r:9, a:2.4, stun:1.2, cd:10, mp:18, req:16, d:'적에게 돌진해 주변을 기절시킨다.' },
 { i:4, n:'혼원벽력도', h:'霹', t:'nova', st:'str', el:'thunder', m:2.8, a:4.6, cd:12, mp:30, req:24, d:'벽력을 두른 회전참으로 주위를 쓸어버린다.' },
 { i:5, n:'사자후', h:'吼', t:'buff', st:'cha', el:'fire', mods:{atk:.25, crit:.06}, party:1, taunt:9, dur:30, cd:40, mp:30, req:32, d:'포효로 공격력을 끌어올리고 적의 시선을 모은다.' },
 { i:6, n:'광풍도무', h:'狂', t:'buff', st:'dex', el:'wind', mods:{aspd:.4, spd:.15, def:-.1}, dur:25, cd:50, mp:36, req:42, d:'방어를 버리고 폭풍 같은 연격에 몸을 맡긴다.' },
 { i:7, n:'천붕일도', h:'崩', t:'aoe', st:'str', el:'gold', m:7.5, r:5, a:4, delay:.55, stun:1.5, cd:24, mp:70, req:55, d:'하늘이 무너지는 일격. 팽가 도법의 끝.' },
 P(8, '금강불괴체','剛','con',8,{hp:.02, def:.015},'생명력과 방어력이 영구히 증가한다.'),
 P(9, '패도','覇','str',20,{atk:.018, critd:.02},'공격력과 치명 피해가 영구히 증가한다.')]),
...S('dang', [
 { i:0, n:'비도술', h:'飛', t:'proj', st:'dex', el:'poison', m:1.15, n_:2, r:9, cd:3, mp:7, shape:'dagger', homing:1, req:1, d:'비도 두 자루를 연달아 던진다.' },
 { i:1, n:'독질려', h:'藜', t:'aoe', st:'int', el:'poison', m:.55, ticks:5, r:8, a:3.2, poison:.25, cd:9, mp:18, req:5, d:'독 묻은 질려를 깔아 지속 피해를 준다.' },
 { i:2, n:'산화침', h:'針', t:'cone', st:'dex', el:'poison', m:1.9, r:7, a:1.3, poison:.3, cd:7, mp:18, req:10, d:'부채꼴로 독침을 흩뿌린다.' },
 { i:3, n:'경공 답설무흔', h:'雪', t:'buff', st:'dex', el:'wind', mods:{spd:.3, eva:.15, aspd:.12}, dur:30, cd:40, mp:24, req:16, d:'눈 위를 걸어도 흔적이 없다. 이동·회피 증가.' },
 { i:4, n:'추혼비접', h:'蝶', t:'chain', st:'dex', el:'poison', m:2, n_:5, r:8, poison:.3, cd:9, mp:28, req:24, d:'나비 모양 암기가 적 사이를 옮겨 다닌다.' },
 { i:5, n:'만독불침', h:'毒', t:'buff', st:'int', el:'poison', mods:{atk:.22, onpoison:.35}, dur:40, cd:50, mp:32, req:32, d:'모든 공격에 맹독을 싣는다.' },
 { i:6, n:'폭우이화침', h:'雨', t:'proj', st:'dex', el:'gold', m:.85, n_:11, spread:1.2, pierce:3, r:9, shape:'needle', cd:13, mp:44, req:42, d:'이화침통의 침이 폭우처럼 쏟아진다.' },
 { i:7, n:'만천화우', h:'天', t:'aoe', st:'dex', el:'petal', m:1.35, ticks:7, r:9, a:5.5, poison:.3, fx:'rain', cd:26, mp:80, req:55, d:'온 하늘에 꽃비가 내리면 산 자가 없다.' },
 P(8, '암기정통','暗','dex',8,{atk:.016, range:.05},'공격력과 사거리가 영구히 증가한다.'),
 P(9, '독왕지체','蠱','int',20,{poisond:.05, crit:.004},'중독 피해와 치명 확률이 증가한다.')]),
...S('jegal', [
 { i:0, n:'화염부', h:'炎', t:'proj', st:'int', el:'fire', m:2.1, n_:1, r:9, burst:1.8, shape:'orb', homing:1, cd:2.5, mp:9, req:1, d:'불꽃 부적을 날려 터뜨린다.' },
 { i:1, n:'천뢰인', h:'雷', t:'chain', st:'int', el:'thunder', m:1.6, n_:4, r:9, cd:6, mp:18, fx:'bolt', req:5, d:'번개가 적들 사이를 튄다.' },
 { i:2, n:'빙백진', h:'氷', t:'aoe', st:'int', el:'ice', m:1.7, r:9, a:3.6, slow:.5, freeze:1.5, cd:10, mp:24, req:10, d:'얼음 진법으로 적을 얼린다.' },
 { i:3, n:'팔괘호신진', h:'卦', t:'buff', st:'wis', el:'holy', mods:{shield:.35, mpreg:.01}, dur:25, cd:35, mp:30, req:16, d:'팔괘가 피해를 흡수하는 보호막을 만든다.' },
 { i:4, n:'화룡소환진', h:'龍', t:'aoe', st:'int', el:'fire', m:1, ticks:5, r:9, a:4.2, burn:.25, cd:13, mp:40, req:24, d:'지면에서 화룡이 치솟아 불태운다.' },
 { i:5, n:'기문둔갑', h:'遁', t:'blink', st:'wis', el:'wind', m:1.8, r:8, a:3, slow:.4, cd:14, mp:28, req:32, d:'순간이동하며 떠난 자리에 폭발을 남긴다.' },
 { i:6, n:'칠성등', h:'星', t:'buff', st:'int', el:'thunder', mods:{atk:.3, cdr:.2}, dur:30, cd:55, mp:50, req:42, d:'일곱 별의 등불로 술법 위력과 회전을 높인다.' },
 { i:7, n:'천지멸절대진', h:'滅', t:'aoe', st:'int', el:'thunder', m:1.7, ticks:7, r:10, a:6, stun:.4, fx:'storm', cd:28, mp:110, req:55, d:'하늘의 벼락을 연달아 내리꽂는 최종 진법.' },
 P(8, '기문둔갑술','奇','int',8,{atk:.017, mp:.02},'공격력과 최대 내력이 영구히 증가한다.'),
 P(9, '천기누설','機','wis',20,{mpreg:.0012, cdr:.007},'내력 회복과 재사용 대기시간이 개선된다.')]),
...S('namgung', [
 { i:0, n:'창궁일검', h:'蒼', t:'hit', st:'str', el:'sword', m:2.2, r:2.4, cd:4, mp:8, req:1, d:'푸른 하늘을 가르는 정직한 일검.' },
 { i:1, n:'검기방출', h:'氣', t:'proj', st:'str', el:'sword', m:1.7, n_:1, pierce:6, r:8, shape:'wave', cd:6, mp:15, req:5, d:'초승달 검기가 적을 꿰뚫고 날아간다.' },
 { i:2, n:'정심결', h:'心', t:'heal', st:'wis', el:'holy', heal:.24, party:1, cd:14, mp:26, req:10, d:'자신과 주변 동료의 생명력을 회복한다.' },
 { i:3, n:'호신강기', h:'罡', t:'buff', st:'con', el:'sword', mods:{shield:.3, def:.15}, dur:30, cd:36, mp:26, req:16, d:'검기로 몸을 감싸 피해를 흡수한다.' },
 { i:4, n:'제왕검형', h:'帝', t:'cone', st:'str', el:'gold', m:1.5, hits:2, r:4.6, a:2, cd:9, mp:28, req:24, d:'제왕의 기세로 전방을 짓누른다.' },
 { i:5, n:'군웅집결', h:'軍', t:'buff', st:'cha', el:'holy', mods:{atk:.2, def:.15, aspd:.1}, party:1, dur:40, cd:50, mp:36, req:32, d:'동료 모두의 공격력·방어력을 끌어올린다.' },
 { i:6, n:'천검낙하', h:'落', t:'aoe', st:'wis', el:'sword', m:1.2, ticks:4, r:8, a:4, fx:'swords', cd:14, mp:46, req:42, d:'하늘에서 검의 비가 내린다.' },
 { i:7, n:'창궁무애검', h:'涯', t:'nova', st:'str', el:'sword', m:1.7, hits:4, a:6, cd:25, mp:80, req:55, d:'끝없는 하늘의 검. 사방이 검기로 가득 찬다.' },
 P(8, '제왕심법','王','cha',8,{hp:.012, atk:.01, ally:.03},'생명력·공격력과 동료의 힘이 증가한다.'),
 P(9, '검심통명','明','str',20,{crit:.005, atk:.012, lifesteal:.001},'치명 확률·공격력·흡혈이 증가한다.')]),
...S('moyong', [
 { i:0, n:'자연지기', h:'自', t:'proj', st:'wis', el:'nature', m:1.9, n_:1, r:8, burst:1.6, shape:'orb', homing:1, cd:3, mp:8, req:1, d:'응축한 자연의 기운을 쏘아낸다.' },
 { i:1, n:'설랑소환', h:'狼', t:'summon', st:'cha', el:'ice', pet:'moyong9', n_:1, dur:90, cd:30, mp:30, req:5, d:'설원의 늑대를 불러 함께 싸운다.' },
 { i:2, n:'덩굴속박', h:'縛', t:'aoe', st:'wis', el:'nature', m:1.5, r:8, a:3.4, root:2.5, poison:.15, cd:11, mp:20, req:10, d:'덩굴이 솟아 적들을 묶는다.' },
 { i:3, n:'회춘술', h:'春', t:'buff', st:'wis', el:'nature', mods:{hpreg:.025}, party:1, dur:12, cd:18, mp:26, req:16, d:'일정 시간 생명력을 빠르게 회복한다.' },
 { i:4, n:'웅신화', h:'熊', t:'buff', st:'con', el:'earth', mods:{hp:.3, def:.3, atk:.2}, form:'moyong10', dur:45, cd:60, mp:40, req:24, d:'거대한 곰으로 화신하여 근접 전투에 나선다.' },
 { i:5, n:'두전성이', h:'轉', t:'buff', st:'int', el:'dark', mods:{reflect:.5, def:.1}, dur:14, cd:30, mp:34, req:32, d:'받은 피해의 일부를 상대에게 되돌린다.' },
 { i:6, n:'낙뢰의 부름', h:'霆', t:'aoe', st:'wis', el:'thunder', m:1.4, ticks:4, r:9, a:4, fx:'storm', stun:.3, cd:14, mp:46, req:42, d:'북방의 천둥을 불러 내린다.' },
 { i:7, n:'만수지왕', h:'獸', t:'summon', st:'cha', el:'nature', pet:'moyong8', n_:3, dur:40, big:1.3, cd:60, mp:90, req:55, d:'짐승의 왕이 되어 거대한 백랑 셋을 부린다.' },
 P(8, '야성','野','wis',8,{atk:.014, hp:.014},'공격력과 생명력이 영구히 증가한다.'),
 P(9, '수왕의 혼','魂','cha',20,{ally:.05, hpreg:.0008},'동료의 힘과 생명력 회복이 증가한다.')]),
// ───── 구파일방 (평판을 쌓아 문파 사절에게 배운다) ─────
...S('sorim', [
 { i:0, n:'나한권', h:'羅', t:'hit', st:'str', el:'gold', m:.95, hits:3, r:2.3, cd:5, mp:12, d:'빠르고 무거운 세 번의 권격.' },
 { i:1, n:'금종조', h:'鐘', t:'buff', st:'con', el:'gold', mods:{def:.3, shield:.15}, dur:35, cd:45, mp:26, d:'황금 종이 몸을 감싼다.' },
 { i:2, n:'백보신권', h:'拳', t:'proj', st:'str', el:'gold', m:2.8, n_:1, pierce:2, r:10, shape:'fist', cd:8, mp:26, d:'백 보 밖의 적을 때리는 권풍.' },
 { i:3, n:'역근경', h:'易', t:'passive', st:'con', mods:{hp:.022, hpreg:.0008}, d:'근골을 바꾸는 소림의 비전 심법.' },
 { i:4, n:'사자후공', h:'獅', t:'nova', st:'cha', el:'gold', m:1.8, a:6, stun:1.8, cd:18, mp:46, d:'음파로 주위를 마비시킨다.' },
 { i:5, n:'여래신장', h:'如', t:'aoe', st:'wis', el:'gold', m:7, r:9, a:4.6, delay:.7, fx:'palm', cd:30, mp:95, d:'부처의 손바닥이 하늘에서 내려온다.' }]),
...S('mudang', [
 { i:0, n:'태극권', h:'太', t:'hit', st:'wis', el:'holy', m:2, r:2.4, slow:.4, cd:5, mp:12, d:'부드럽게 밀어내어 적을 둔화시킨다.' },
 { i:1, n:'제운종', h:'雲', t:'buff', st:'dex', el:'wind', mods:{spd:.25, eva:.1}, dur:40, cd:45, mp:20, d:'구름 사다리를 밟듯 가볍게 난다.' },
 { i:2, n:'양의검', h:'兩', t:'proj', st:'wis', el:'sword', m:1.5, n_:2, spread:.3, pierce:4, r:9, shape:'wave', cd:8, mp:26, d:'음양 두 줄기 검기를 날린다.' },
 { i:3, n:'순양무극공', h:'陽', t:'passive', st:'wis', mods:{mp:.03, mpreg:.0015, def:.008}, d:'마르지 않는 내력의 샘.' },
 { i:4, n:'태극검진', h:'陣', t:'aoe', st:'wis', el:'holy', m:.95, ticks:6, r:0, a:4.5, slow:.4, cd:18, mp:48, d:'발밑에 태극을 펼쳐 지속적으로 벤다.' },
 { i:5, n:'진무칠절', h:'眞', t:'nova', st:'wis', el:'sword', m:1.05, hits:7, a:5, cd:28, mp:90, d:'일곱 번 끊어지지 않는 검의 파도.' }]),
...S('hwasan', [
 { i:0, n:'매화검법', h:'梅', t:'cone', st:'dex', el:'petal', m:.8, hits:3, r:3.4, a:1.8, cd:5, mp:14, d:'매화 꽃잎처럼 흩날리는 검.' },
 { i:1, n:'암향표', h:'香', t:'dash', st:'dex', el:'petal', m:1.7, r:9, a:2, cd:9, mp:18, d:'향기만 남기고 적 앞에 나타난다.' },
 { i:2, n:'자하신공', h:'紫', t:'buff', st:'int', el:'dark', mods:{atk:.25, crit:.08}, dur:35, cd:48, mp:32, d:'자줏빛 노을의 내공을 두른다.' },
 { i:3, n:'매화심결', h:'花', t:'passive', st:'dex', mods:{crit:.006, aspd:.008}, d:'치명과 공격속도가 늘어난다.' },
 { i:4, n:'낙매분분', h:'紛', t:'aoe', st:'dex', el:'petal', m:.95, ticks:6, r:7, a:4.2, fx:'rain', cd:16, mp:46, d:'매화가 분분히 흩날리는 곳마다 상처가 핀다.' },
 { i:5, n:'이십사수매화검', h:'劍', t:'hit', st:'dex', el:'petal', m:.75, hits:12, r:3, cd:26, mp:85, d:'스물네 송이 매화가 한 사람에게 핀다.' }]),
...S('ami', [
 { i:0, n:'아미자', h:'刺', t:'proj', st:'dex', el:'holy', m:1.1, n_:3, spread:.35, pierce:1, r:8, shape:'needle', cd:5, mp:14, d:'아미파 고유의 암기를 던진다.' },
 { i:1, n:'보현심법', h:'賢', t:'heal', st:'wis', el:'holy', heal:.22, party:1, cd:15, mp:26, d:'자비의 기운으로 상처를 치유한다.' },
 { i:2, n:'난화불혈수', h:'蘭', t:'hit', st:'dex', el:'holy', m:2.2, r:2.4, stun:1.6, cd:9, mp:22, d:'혈도를 짚어 적을 멈춰 세운다.' },
 { i:3, n:'구음진결', h:'陰', t:'passive', st:'wis', mods:{hpreg:.0012, mpreg:.0012, heal:.03}, d:'회복력과 치유량이 늘어난다.' },
 { i:4, n:'금정불광', h:'佛', t:'nova', st:'wis', el:'holy', m:2.6, a:5.5, selfheal:.15, cd:16, mp:48, d:'불광으로 적을 태우고 자신을 치유한다.' },
 { i:5, n:'멸절검', h:'絶', t:'cone', st:'str', el:'blood', m:2.2, hits:3, r:4.2, a:1.9, cd:26, mp:85, d:'자비를 버린 검. 되돌릴 수 없다.' }]),
...S('gonryun', [
 { i:0, n:'한빙장', h:'寒', t:'proj', st:'int', el:'ice', m:2, n_:1, r:9, burst:1.6, slow:.5, shape:'orb', homing:1, cd:5, mp:14, d:'얼음 장력으로 적을 둔화시킨다.' },
 { i:1, n:'운룡대팔식', h:'躍', t:'dash', st:'dex', el:'wind', m:1.9, r:11, a:3, cd:10, mp:22, d:'용처럼 솟구쳐 적진에 내리꽂힌다.' },
 { i:2, n:'빙벽호체', h:'壁', t:'buff', st:'int', el:'ice', mods:{shield:.28, reflect:.15}, dur:30, cd:40, mp:30, d:'얼음 갑옷이 피해를 흡수하고 되돌린다.' },
 { i:3, n:'태청강기', h:'淸', t:'passive', st:'int', mods:{atk:.012, mp:.018}, d:'공격력과 최대 내력이 늘어난다.' },
 { i:4, n:'설붕', h:'雪', t:'aoe', st:'int', el:'ice', m:3, r:9, a:4.8, delay:.5, freeze:1.6, cd:17, mp:50, d:'눈사태를 불러 적을 얼린다.' },
 { i:5, n:'빙천설지', h:'凍', t:'aoe', st:'int', el:'ice', m:1.2, ticks:7, r:0, a:6, slow:.6, freeze:.5, cd:30, mp:95, d:'천지를 얼음으로 뒤덮는다.' }]),
...S('jeomchang', [
 { i:0, n:'사일검법', h:'射', t:'hit', st:'dex', el:'fire', m:1.2, hits:2, r:3.2, crit:.2, cd:4, mp:12, d:'해를 쏘는 쾌검. 치명 확률이 높다.' },
 { i:1, n:'회풍무류검', h:'廻', t:'nova', st:'dex', el:'wind', m:1.8, a:3.8, cd:8, mp:20, d:'바람처럼 돌며 주위를 벤다.' },
 { i:2, n:'창산질풍', h:'疾', t:'buff', st:'dex', el:'wind', mods:{aspd:.3, spd:.12}, dur:30, cd:45, mp:28, d:'공격속도와 이동속도가 오른다.' },
 { i:3, n:'쾌검심득', h:'快', t:'passive', st:'dex', mods:{aspd:.013, critd:.02}, d:'공격속도와 치명 피해가 늘어난다.' },
 { i:4, n:'관일궁', h:'貫', t:'proj', st:'dex', el:'fire', m:3.6, n_:1, pierce:9, r:12, shape:'arrow', cd:13, mp:42, d:'해를 꿰뚫는 화살. 모든 적을 관통한다.' },
 { i:5, n:'구일낙천', h:'日', t:'aoe', st:'dex', el:'fire', m:1.15, ticks:9, r:9, a:5, burn:.2, fx:'meteor', cd:28, mp:90, d:'아홉 개의 해가 떨어진다.' }]),
...S('gongdong', [
 { i:0, n:'칠상권', h:'傷', t:'hit', st:'str', el:'blood', m:3.4, r:2.3, selfdmg:.03, cd:5, mp:10, d:'강력하지만 자신도 상한다.' },
 { i:1, n:'복마장', h:'伏', t:'cone', st:'str', el:'earth', m:2, r:4, a:1.6, slow:.3, cd:7, mp:18, d:'마를 굴복시키는 장법.' },
 { i:2, n:'혈기방장', h:'血', t:'buff', st:'con', el:'blood', mods:{atk:.3, lifesteal:.04, def:-.12}, dur:30, cd:45, mp:26, d:'방어를 버리고 공격과 흡혈을 얻는다.' },
 { i:3, n:'현공심법', h:'玄', t:'passive', st:'str', mods:{atk:.013, lifesteal:.0015}, d:'공격력과 흡혈이 늘어난다.' },
 { i:4, n:'지룡번신', h:'地', t:'aoe', st:'con', el:'earth', m:2.7, r:7, a:4.4, stun:1.4, delay:.4, cd:16, mp:44, d:'땅을 뒤집어 적을 기절시킨다.' },
 { i:5, n:'복마대진', h:'魔', t:'aoe', st:'str', el:'blood', m:1.3, ticks:6, r:0, a:5.4, selfheal:.04, cd:28, mp:85, d:'주위 모두의 기혈을 빨아들인다.' }]),
...S('jongnam', [
 { i:0, n:'태을검', h:'乙', t:'cone', st:'str', el:'sword', m:1.8, r:3.6, a:1.8, cd:5, mp:13, d:'단정하고 빈틈없는 검초.' },
 { i:1, n:'유운검법', h:'流', t:'hit', st:'dex', el:'wind', m:.7, hits:5, r:2.8, cd:7, mp:20, d:'흐르는 구름처럼 이어지는 다섯 검.' },
 { i:2, n:'선천기공', h:'先', t:'buff', st:'con', el:'holy', mods:{hp:.2, hpreg:.006}, dur:60, cd:70, mp:30, d:'타고난 기를 깨워 생명력을 늘린다.' },
 { i:3, n:'종남정기', h:'正', t:'passive', st:'str', mods:{atk:.009, def:.012, hp:.009}, d:'치우침 없는 정종의 내공.' },
 { i:4, n:'천하도도', h:'滔', t:'proj', st:'str', el:'sword', m:1.3, n_:5, spread:1, pierce:5, r:9, shape:'wave', cd:15, mp:46, d:'다섯 줄기 검기가 물결친다.' },
 { i:5, n:'천하삼십육검', h:'終', t:'nova', st:'str', el:'gold', m:1.25, hits:6, a:5, cd:28, mp:90, d:'천하의 모든 방위를 벤다.' }]),
...S('cheongseong', [
 { i:0, n:'청풍검', h:'風', t:'hit', st:'dex', el:'wind', m:2.1, r:2.8, bleed:.3, cd:4, mp:12, d:'소리 없이 베어 출혈을 일으킨다.' },
 { i:1, n:'최심장', h:'摧', t:'hit', st:'int', el:'dark', m:2.7, r:2.4, slow:.4, cd:8, mp:22, d:'겉은 멀쩡하나 심장이 부서진다.' },
 { i:2, n:'은형술', h:'隱', t:'buff', st:'dex', el:'dark', mods:{eva:.3, crit:.15}, dur:14, cd:40, mp:28, d:'모습을 흐려 회피와 치명을 높인다.' },
 { i:3, n:'송풍심법', h:'松', t:'passive', st:'dex', mods:{eva:.005, critd:.03}, d:'회피와 치명 피해가 늘어난다.' },
 { i:4, n:'죽엽비검', h:'竹', t:'chain', st:'dex', el:'nature', m:1.9, n_:6, r:9, bleed:.3, cd:12, mp:38, d:'댓잎이 적 사이를 넘나들며 벤다.' },
 { i:5, n:'무영삼절', h:'影', t:'dash', st:'dex', el:'dark', m:5.5, r:11, a:3.4, bleed:.6, cd:24, mp:80, d:'그림자 셋이 동시에 벤다.' }]),
...S('gaebang', [
 { i:0, n:'타구봉법', h:'狗', t:'hit', st:'str', el:'nature', m:.9, hits:3, r:2.8, stun:.5, cd:5, mp:13, d:'개 패듯 두들긴다.' },
 { i:1, n:'취팔선보', h:'醉', t:'buff', st:'dex', el:'gold', mods:{eva:.2, aspd:.15}, dur:30, cd:42, mp:22, d:'취한 걸음으로 공격을 흘린다.' },
 { i:2, n:'구걸신공', h:'乞', t:'passive', st:'cha', mods:{gold:.04, drop:.02}, d:'금화와 아이템 획득이 늘어난다.' },
 { i:3, n:'항룡유회', h:'亢', t:'proj', st:'str', el:'gold', m:3.1, n_:1, pierce:5, r:9, shape:'dragon', cd:9, mp:30, d:'용의 형상을 한 장력을 뿜는다.' },
 { i:4, n:'개방의 의리', h:'義', t:'summon', st:'cha', el:'gold', pet:'gaebang8', n_:2, dur:45, cd:50, mp:44, d:'거지 형제 둘이 달려와 돕는다.' },
 { i:5, n:'항룡십팔장', h:'降', t:'aoe', st:'str', el:'gold', m:1.5, ticks:6, r:8, a:5, fx:'dragons', cd:28, mp:95, d:'열여덟 마리 용이 휘몰아친다.' }]),
];
export const SK = Object.fromEntries(SKILLS.map(s => [s.id, s]));
export const SECTS = ['sorim','mudang','hwasan','ami','gonryun','jeomchang','gongdong','jongnam','cheongseong','gaebang'];
export const SECT_REQ = [100, 300, 700, 1200, 2200, 4000]; // 무공별 필요 평판
export const skillsOf = own => SKILLS.filter(s => s.own === own);
// 다른 세가에 입문하면 배우는 여섯 무공(단계 순서). 필요 평판과 수업료는 구파일방과 같다. 나머지 넷은 그 세가의 인물만 쓴다
export const HOUSE = { paeng: [0, 3, 1, 8, 4, 7], dang: [0, 3, 1, 8, 4, 7], jegal: [0, 3, 1, 8, 4, 7], namgung: [0, 3, 1, 8, 4, 7], moyong: [0, 3, 1, 8, 6, 7] };
// 입문한 사람에게 가르치는 무공. 마교는 비어 있다
export const taught = f => HOUSE[f] ? HOUSE[f].map(i => SK[`${f}_${i}`]) : SECTS.includes(f) ? skillsOf(f) : [];
export const tierOf = k => taught(k.own).indexOf(k); // 몇째 단계인지. 가르치지 않으면 -1
export const teachers = cls => [...SECTS, ...Object.keys(HOUSE)].filter(f => f !== cls); // 내 세가 말고 무공을 배울 수 있는 곳
export const MAX_SK = 20;
// 최대 성취 = 결정 스탯 / 5
export const skillCap = (s, stat) => Math.max(1, Math.min(MAX_SK, Math.floor(stat / 5)));
export const skillPow = (s, lv, stat) => (1 + .055 * (lv - 1)) * (1 + stat * .005);
export const EL = { gold:['#ffd166','#ff8c1a'], sword:['#bfe3ff','#4a90ff'], fire:['#ffcf5a','#ff4a14'], ice:['#e2fbff','#58c4ff'], poison:['#c9ff5a','#3fae2a'], thunder:['#efe6ff','#8a6bff'], holy:['#fff6cf','#ffd76a'], dark:['#d7a6ff','#6a2bd0'], blood:['#ff8a7a','#c4101f'], wind:['#e6fff4','#6fe0b8'], earth:['#f0cf96','#a5713a'], petal:['#ffe0ea','#ff6f9f'], nature:['#dcff9a','#4fc24a'], phys:['#ffffff','#d8d0c0'] };
const MODN = { atk:'공격력', def:'방어력', hp:'최대 생명력', mp:'최대 내력', crit:'치명 확률', critd:'치명 피해', eva:'회피', aspd:'공격속도', spd:'이동속도', hpreg:'초당 생명 회복', mpreg:'초당 내력 회복', lifesteal:'흡혈', reflect:'피해 반사', shield:'보호막(생명력 비례)', cdr:'재사용 감소', range:'사거리', poisond:'지속 피해', onpoison:'공격 시 중독', ally:'동료의 힘', heal:'치유량', gold:'금화 획득', drop:'아이템 획득', xp:'경험치 획득', bossd:'우두머리 피해' };
export const modText = (mods, k = 1) => Object.entries(mods).map(([m, v]) => `${MODN[m] || m} ${v * k > 0 ? '+' : ''}${(v * k * 100).toFixed(Math.abs(v * k) < .1 ? 1 : 0).replace(/\.0$/, '')}%`).join(', ');
