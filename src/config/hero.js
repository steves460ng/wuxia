// 인물: 세가, 성장, 회복, 환생, 필요 경험치
export default {
  // hp·mp·def 배수, as 기본 공격 간격(초, 작을수록 빠르다), range 사거리, base 처음 능력치(근력 신법 체질 오성 심성 위엄)
  cls: {
    paeng: { hp: 1.2, mp: .7, def: 1.1, as: 1.15, range: 1.9, base: { str: 18, dex: 12, con: 18, int: 8, wis: 9, cha: 10 } }, // 하북팽가
    dang: { hp: 1.15, mp: 1, def: 1.1, as: .95, range: 7.5, base: { str: 9, dex: 19, con: 12, int: 11, wis: 12, cha: 12 } }, // 사천당가
    jegal: { hp: 1.15, mp: 1.5, def: 1.05, as: 1.35, range: 7, base: { str: 7, dex: 11, con: 11, int: 20, wis: 16, cha: 10 } }, // 제갈세가
    namgung: { hp: 1.15, mp: 1, def: 1.15, as: 1.1, range: 1.9, base: { str: 16, dex: 12, con: 15, int: 10, wis: 14, cha: 14 } }, // 남궁세가
    moyong: { hp: 1.05, mp: 1.2, def: 1, as: 1.2, range: 5.5, base: { str: 12, dex: 12, con: 14, int: 13, wis: 18, cha: 14 } }, // 모용세가
  },
  // 레벨에 따른 바탕값 [밑값, 레벨마다, 레벨의 제곱마다]. 장비의 값이 여기에 더해진 뒤 배수들이 곱해진다
  atk: [4, 1.5, .05],
  hp: [80, 18, .9],
  mp: [45, 4],
  def: 3, // 레벨마다
  // 능력치 1마다
  stat: {
    atk: .006, // 주 능력치 → 공격력 배수
    def: .004, hp: .006, // 체질 → 방어력, 생명력 배수
    mp: 1.6, // 오성 → 내력
    crit: .0008, eva: .0006, aspd: .001, // 신법 → 치명, 회피, 공격속도
    mpreg: .06, // 심성 → 초당 내력
    ally: .006, rep: .01, price: .003, // 위엄 → 동료의 힘, 평판, 싸게 사기(평판과 값은 10을 넘는 만큼)
    passive: .002, // 상시 무공의 효과
  },
  crit: .05, critd: 1.6, eva: .03, spd: 4.7, // 바탕 치명 확률, 치명 피해 배수, 회피, 이동속도
  hpreg: .002, mpreg: [1.5, .08], // 초당 생명력(최대치의 비율), 초당 내력 [밑값, 레벨마다]
  max: { crit: .8, eva: .6, spd: .8, cdr: .5 }, minPrice: .7, // 넘지 못하는 한도, 물건값의 가장 낮은 배수
  rest: { t: 4, hp: .02, mp: 2, town: .06 }, // 싸움이 끝난 뒤 몇 초부터 쉬는지, 쉴 때 초당 생명력, 내력 회복 배수, 마을에서 초당 회복
  revive: .7, // 되살아날 때의 생명력과 내력
  auto: ['main', 'main', 'main', 'con', 'sub'], // 능력치를 저절로 나눌 때의 차례: main 주 능력치, sub 세가의 버금 능력치(src/data/skills.js), con 체질
  up: { pts: 3, sp: 1 }, // 레벨이 오를 때 받는 능력치 점수와 무공 점수
  manual: 1, // 무공 비급 하나의 무공 점수
  reb: { stat: 5, up: .2, def: .1, xp: .5, drop: .1 }, // 환생마다: 모든 능력치, 공격력·생명력, 방어력, 경험치, 아이템
  maxLv: 99,
  start: { gold: 500, gem: 300, bag: { hp1: 30, mp1: 10, ret: 3, tele: 5, haste: 2 }, rep: { home: 700, rival: -150, demon: -900, other: 0 } }, // 새 인물: 금화, 원보, 물건, 평판(내 세가, 적대 문파, 마교, 나머지)
  // 다음 레벨까지 잡아야 할 같은 레벨 졸개의 수. 레벨 at까지는 base + n × (레벨/at)^pow, 그 뒤로는 after × (레벨/at)^afterPow
  xp: { at: 20, base: 8, n: 900, pow: 1.6, after: 908, afterPow: 2.5 },
  deathXp: .04, // 영생모드에서 죽을 때 잃는 현재 레벨 경험치
  inn: { xp: .3, reset: [500, 20] }, // 객잔: 잃은 경험치 1을 되찾는 금화, 능력치 초기화 값 [밑값, 레벨의 제곱마다]
};
