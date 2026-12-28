// 규칙 숫자: 게임 코드, 화면 문구, 플레이 설명서(tools/build-manual.mjs)가 함께 읽는다.
// 여기를 고치면 게임과 게임 속 문구는 저절로 맞는다. 설명서는 다시 만든다. 다른 파일을 불러오지 않는다
// ── 맵 ──
// 맵 판과 그 판의 가로·세로 배수. 맵의 크기나 배치를 바꾸면 새 판을 더하고 MAPV를 올린다. 예전 판의 저장된 자리와 유해는 배수를 보고 옮긴다
export const WIDTHS = { 1: 1, 5: 5 }, MAPV = 5, WIDE = WIDTHS[MAPV];
export const SEA = -.38;   // 들판의 수면. 그림, 지도, 길 막힘이 함께 쓴다
export const WADE = SEA;   // 걸을 수 있는 가장 낮은 바닥. 수면과 같아 물속은 막히고 물가의 마른 땅은 걷는다
export const SHORE = -.3;  // 이보다 낮으면 물가로 보고 물건을 놓지 않는다. 바꾸면 맵 배치가 달라진다
export const POOL = -.32;  // 던전 웅덩이의 수면
// ── 시간(초) ──
export const SIEGE = { atk: 1500, def: 1200, aid: 75, wave: 90, more: 60, hold: 6, lose: 14, ask: 40 }; // 성을 칠 때·지킬 때 제한, 원군, 적의 공세, 성안 증원, 옥좌를 차지할 때·빼앗길 때, 침공에 답할 시간
export const POST = { hold: 4, back: 75, up: .06, more: 4, lose: .7, keep: .08, cost: 10, // 거점 점령, 수비병이 다시 나오기까지, 수비 한 단계마다 세지는 만큼, 늘어나는 수비병의 한도, 돕지 않을 때 빼앗길 확률과 한 단계마다 줄어드는 만큼, 강화 비용의 배수
  // 같은 지역에서 돕지 않고 두어도 위의 확률이 되도록 재서 맞춘 값(#189): 세가마다 무기 구성이 달라 고르게 하는 수비병의 능력, 수비 단계마다 공격대의 능력(수는 한 단계마다 한 명씩 는다), 환생마다 느는 수비병의 생명력, 도중에 떠날 때 양쪽 전력의 비, 줄어든 수비병, 줄어든 공격대를 치는 정도
  base: { paeng: 1.25, dang: 1.32, jegal: 1.11, namgung: 1.3, moyong: 1.69 }, foe: [.98, 1.07, 1.07, 1.1, 1.115, 1.055], reb: .24, sway: [.9, 6, 8],
  walk: 30, tries: 24 }; // 공격대가 나타날 자리에서 거점까지 걷는 거리의 한도와 다시 뽑는 횟수(#198)
export const RESPAWN = { mob: [40, 68], wait: 75, lord: 1200, boss: 480 }; // 쓰러진 적이 다시 나타나기까지(초): 일반·정예(이 사이에서 무작위), 자동 사냥이 빈 자리에서 기다리는 시간(mob보다 길어야 자리를 지킨다), 던전 주인, 지역 우두머리
export const DEEPLV = 88;  // 천마 심마굴에 들어갈 수 있는 레벨
export const TRIAL = { t: 420, up: .005 };        // 비무대 제한 시간, 한 층마다 오르는 공격력·생명력
export const ALLY = { merc: 600, friend: 300 };   // 용병, 동행
export const AWAY = { min: 5, max: 480 };         // 자리 비움 보상(분)
export const AUTOSAVE = 20;
// ── 평판 ──
export const REP = { ally: 3000, friend: 500, foe: -500, min: -5000, max: 9999, castle: 600, post: 150, siege: 400, give: 800 }; // 동맹·우호의 시작과 적대의 끝, 가장 낮고 높은 값, 내 성과 거점 하나가 그 지역에서 더해 주는 값, 공성전을 걸 때 떨어지는 값, 거점을 넘겨받을 때 쓰는 값
export const AID = { n: 4, squad: 2, up: .15, friends: 4 }; // 공성전 원군: 한 번에 오는 수, 용병 한 부대마다 느는 수와 능력, 우호 문파가 보태는 수의 한도
// ── 그 밖 ──
export const VAULT = 600;       // 성 금고에 쌓이는 최대 세금(분치)
export const DEATHXP = .04;     // 영생모드에서 죽을 때 잃는 현재 레벨 경험치
export const STOREMAX = 100;    // 창고 칸
export const LAND = { post: { xp: .01, gold: .02 }, castle: { xp: .03, gold: .05, atk: .01 } }; // 거점과 성 하나마다
export const FUSE = { n: 3, up: [.4, .25, .15, .06, .03] }; // 장비 승급: 드는 주문서, 등급마다의 승급 확률(일반부터 전설까지)
// ── 영석 밸런스: 여기 숫자만 고치면 화면, 물건 설명, 시험이 모두 따라온다 ──
export const SHARD = {
  per: 30, // 영석 하나에 드는 조각
  n: [.1, .8, 4], // 레벨 50의 졸개, 정예, 우두머리가 떨구는 평균 조각 수
  lord: 2, // 던전 주인은 우두머리의 몇 배
  lv: 50, // 위 평균의 기준이 되는 적의 레벨
  pow: 1.5, // 적의 레벨에 따라 느는 정도. 1보다 커야 낮은 지역만 도는 것이 이득이 되지 않는다
};
export const SYNTH = { n: 4, up: [.35, .3, .25, .18, .1] }; // 카드 합성: 드는 여분 카드, 등급마다의 승급 확률(일반부터 전설까지)
export const MAKE = { // 대장장이의 제작과 드는 재료
  stone: { shard: SHARD.per },
  bwen: { stone: 1, wen: 1 },
  baen: { stone: 1, aen: 1 },
  prot: { stone: 3 },
};
export const SHOP = { t: 600, n: { weapon: 5, armor: 8, acc: 5 }, w: [45, 42, 12, 1] }; // 무기·방어구점: 새 물건이 들어오는 간격(초), 분류마다의 수, 일반~영웅이 나올 비율
// ── 문구 ──
export const pc = v => +(v * 100).toFixed(2) + '%', mins = s => s / 60 + '분';
