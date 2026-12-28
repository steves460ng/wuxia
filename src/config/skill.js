// 무공
export default {
  max: 20, capStat: 5, // 가장 높은 성취, 최대 성취 = 결정 능력치 ÷ capStat
  pow: { lv: .055, stat: .005 }, // 공격 무공의 위력: 성취 하나마다, 결정 능력치 1마다
  buff: { lv: .035, stat: .002 }, // 강화 무공의 효과
  heal: { lv: .03, stat: .003 }, // 치유 무공의 회복량
  cost: .035, // 성취 하나마다 느는 내력 소모
  cd: { lv: .008, max: .2 }, // 성취 하나마다 줄어드는 재사용 시간과 그 한도
  need: [10, 2.1], // 다음 성취까지 쓸 횟수 = 앞의 값 × 성취^뒤의 값
  time: { slow: 3, poison: 5, burn: 4, bleed: 5 }, // 둔화, 중독, 화상, 출혈이 가는 시간(초)
  // 다른 세가와 문파의 무공을 배우는 조건: 첫 단계부터 여섯째 단계까지
  sect: { rep: [100, 300, 700, 1200, 2200, 4000], gold: [800, 4000, 20000, 80000, 300000, 1200000], max: 3, maxReb: 4, quit: 600 }, // 평판, 금화, 입문할 수 있는 수(환생 전, 후), 스스로 파문할 때 떨어지는 평판
  // req 배우는 레벨(내 세가), m 공격력 배수, hits 때리는 횟수, ticks 장판이 때리는 횟수, n_ 던지는 수·옮겨 가는 수·소환 수, heal 치유(최대 생명력의 비율)
  // r 사거리(0은 내 둘레), a 범위, pierce 꿰뚫는 수, spread 퍼지는 각, burst 터지는 범위, dur 지속, cd 재사용(기본, fight.js의 slow가 곱해진다), mp 내력, delay 떨어지기까지
  // stun·freeze·root 기절·빙결·속박(초), slow 있으면 둔화를 건다(크기는 쓰지 않는다), poison·burn·bleed 지속 피해(공격력의 비율)
  // selfheal 맞히면 회복, selfdmg 쓰면 잃는 생명력, taunt 시선을 모으는 범위, crit 더하는 치명 확률
  // mods 강화와 상시 무공의 효과: atk 공격력, def 방어력, hp 생명력, mp 내력, crit 치명 확률, critd 치명 피해, eva 회피, aspd 공격속도, spd 이동속도, hpreg·mpreg 초당 회복
  //      lifesteal 흡혈, reflect 반사, shield 보호막, cdr 재사용 감소, range 사거리, poisond 지속 피해, onpoison 공격에 독, ally 동료의 힘. 상시 무공은 성취 하나마다의 값이다
  list: {
    // 하북팽가
    paeng_0: { req: 1, m: 2.4, hits: 1, r: 2.3, cd: 4, mp: 8 }, // 맹호하산
    paeng_1: { req: 5, m: 1.05, hits: 3, r: 3.8, a: 2.2, cd: 7, mp: 16 }, // 오호단문도
    paeng_2: { req: 10, mods: { def: .35, hpreg: .004 }, dur: 40, cd: 45, mp: 22 }, // 철포삼
    paeng_3: { req: 16, m: 2.1, r: 9, a: 2.4, cd: 10, mp: 18, stun: 1.2 }, // 돌진참
    paeng_4: { req: 24, m: 2.8, a: 4.6, cd: 12, mp: 30 }, // 혼원벽력도
    paeng_5: { req: 32, mods: { atk: .25, crit: .06 }, dur: 30, cd: 40, mp: 30, taunt: 9 }, // 사자후
    paeng_6: { req: 42, mods: { aspd: .4, spd: .15, def: -.1 }, dur: 25, cd: 50, mp: 36 }, // 광풍도무
    paeng_7: { req: 55, m: 7.5, r: 5, a: 4, cd: 24, mp: 70, delay: .55, stun: 1.5 }, // 천붕일도
    paeng_8: { req: 8, mods: { hp: .02, def: .015 } }, // 금강불괴체
    paeng_9: { req: 20, mods: { atk: .018, critd: .02 } }, // 패도
    // 사천당가
    dang_0: { req: 1, m: 1.15, n_: 2, r: 9, cd: 3, mp: 7 }, // 비도술
    dang_1: { req: 5, m: .55, ticks: 5, r: 8, a: 3.2, cd: 9, mp: 18, poison: .25 }, // 독질려
    dang_2: { req: 10, m: 1.9, r: 7, a: 1.3, cd: 7, mp: 18, poison: .3 }, // 산화침
    dang_3: { req: 16, mods: { spd: .3, eva: .15, aspd: .12 }, dur: 30, cd: 40, mp: 24 }, // 경공 답설무흔
    dang_4: { req: 24, m: 2, n_: 5, r: 8, cd: 9, mp: 28, poison: .3 }, // 추혼비접
    dang_5: { req: 32, mods: { atk: .22, onpoison: .35 }, dur: 40, cd: 50, mp: 32 }, // 만독불침
    dang_6: { req: 42, m: .85, n_: 11, r: 9, pierce: 3, spread: 1.2, cd: 13, mp: 44 }, // 폭우이화침
    dang_7: { req: 55, m: 1.35, ticks: 7, r: 9, a: 5.5, cd: 26, mp: 80, poison: .3 }, // 만천화우
    dang_8: { req: 8, mods: { atk: .016, range: .05 } }, // 암기정통
    dang_9: { req: 20, mods: { poisond: .05, crit: .004 } }, // 독왕지체
    // 제갈세가
    jegal_0: { req: 1, m: 2.1, n_: 1, r: 9, burst: 1.8, cd: 2.5, mp: 9 }, // 화염부
    jegal_1: { req: 5, m: 1.6, n_: 4, r: 9, cd: 6, mp: 18 }, // 천뢰인
    jegal_2: { req: 10, m: 1.7, r: 9, a: 3.6, cd: 10, mp: 24, freeze: 1.5, slow: .5 }, // 빙백진
    jegal_3: { req: 16, mods: { shield: .35, mpreg: .01 }, dur: 25, cd: 35, mp: 30 }, // 팔괘호신진
    jegal_4: { req: 24, m: 1, ticks: 5, r: 9, a: 4.2, cd: 13, mp: 40, burn: .25 }, // 화룡소환진
    jegal_5: { req: 32, m: 1.8, r: 8, a: 3, cd: 14, mp: 28, slow: .4 }, // 기문둔갑
    jegal_6: { req: 42, mods: { atk: .3, cdr: .2 }, dur: 30, cd: 55, mp: 50 }, // 칠성등
    jegal_7: { req: 55, m: 1.7, ticks: 7, r: 10, a: 6, cd: 28, mp: 110, stun: .4 }, // 천지멸절대진
    jegal_8: { req: 8, mods: { atk: .017, mp: .02 } }, // 기문둔갑술
    jegal_9: { req: 20, mods: { mpreg: .0012, cdr: .007 } }, // 천기누설
    // 남궁세가
    namgung_0: { req: 1, m: 2.2, r: 2.4, cd: 4, mp: 8 }, // 창궁일검
    namgung_1: { req: 5, m: 1.7, n_: 1, r: 8, pierce: 6, cd: 6, mp: 15 }, // 검기방출
    namgung_2: { req: 10, heal: .24, cd: 14, mp: 26 }, // 정심결
    namgung_3: { req: 16, mods: { shield: .3, def: .15 }, dur: 30, cd: 36, mp: 26 }, // 호신강기
    namgung_4: { req: 24, m: 1.5, hits: 2, r: 4.6, a: 2, cd: 9, mp: 28 }, // 제왕검형
    namgung_5: { req: 32, mods: { atk: .2, def: .15, aspd: .1 }, dur: 40, cd: 50, mp: 36 }, // 군웅집결
    namgung_6: { req: 42, m: 1.2, ticks: 4, r: 8, a: 4, cd: 14, mp: 46 }, // 천검낙하
    namgung_7: { req: 55, m: 1.7, hits: 4, a: 6, cd: 25, mp: 80 }, // 창궁무애검
    namgung_8: { req: 8, mods: { hp: .012, atk: .01, ally: .03 } }, // 제왕심법
    namgung_9: { req: 20, mods: { crit: .005, atk: .012, lifesteal: .001 } }, // 검심통명
    // 모용세가
    moyong_0: { req: 1, m: 1.9, n_: 1, r: 8, burst: 1.6, cd: 3, mp: 8 }, // 자연지기
    moyong_1: { req: 5, n_: 1, dur: 90, cd: 30, mp: 30 }, // 설랑소환
    moyong_2: { req: 10, m: 1.5, r: 8, a: 3.4, cd: 11, mp: 20, root: 2.5, poison: .15 }, // 덩굴속박
    moyong_3: { req: 16, mods: { hpreg: .025 }, dur: 12, cd: 18, mp: 26 }, // 회춘술
    moyong_4: { req: 24, mods: { hp: .3, def: .3, atk: .2 }, dur: 45, cd: 60, mp: 40 }, // 웅신화
    moyong_5: { req: 32, mods: { reflect: .5, def: .1 }, dur: 14, cd: 30, mp: 34 }, // 두전성이
    moyong_6: { req: 42, m: 1.4, ticks: 4, r: 9, a: 4, cd: 14, mp: 46, stun: .3 }, // 낙뢰의 부름
    moyong_7: { req: 55, n_: 3, dur: 40, cd: 60, mp: 90 }, // 만수지왕
    moyong_8: { req: 8, mods: { atk: .014, hp: .014 } }, // 야성
    moyong_9: { req: 20, mods: { ally: .05, hpreg: .0008 } }, // 수왕의 혼
    // 소림사
    sorim_0: { m: .95, hits: 3, r: 2.3, cd: 5, mp: 12 }, // 나한권
    sorim_1: { mods: { def: .3, shield: .15 }, dur: 35, cd: 45, mp: 26 }, // 금종조
    sorim_2: { m: 2.8, n_: 1, r: 10, pierce: 2, cd: 8, mp: 26 }, // 백보신권
    sorim_3: { mods: { hp: .022, hpreg: .0008 } }, // 역근경
    sorim_4: { m: 1.8, a: 6, cd: 18, mp: 46, stun: 1.8 }, // 사자후공
    sorim_5: { m: 7, r: 9, a: 4.6, cd: 30, mp: 95, delay: .7 }, // 여래신장
    // 무당파
    mudang_0: { m: 2, r: 2.4, cd: 5, mp: 12, slow: .4 }, // 태극권
    mudang_1: { mods: { spd: .25, eva: .1 }, dur: 40, cd: 45, mp: 20 }, // 제운종
    mudang_2: { m: 1.5, n_: 2, r: 9, pierce: 4, spread: .3, cd: 8, mp: 26 }, // 양의검
    mudang_3: { mods: { mp: .03, mpreg: .0015, def: .008 } }, // 순양무극공
    mudang_4: { m: .95, ticks: 6, r: 0, a: 4.5, cd: 18, mp: 48, slow: .4 }, // 태극검진
    mudang_5: { m: 1.05, hits: 7, a: 5, cd: 28, mp: 90 }, // 진무칠절
    // 화산파
    hwasan_0: { m: .8, hits: 3, r: 3.4, a: 1.8, cd: 5, mp: 14 }, // 매화검법
    hwasan_1: { m: 1.7, r: 9, a: 2, cd: 9, mp: 18 }, // 암향표
    hwasan_2: { mods: { atk: .25, crit: .08 }, dur: 35, cd: 48, mp: 32 }, // 자하신공
    hwasan_3: { mods: { crit: .006, aspd: .008 } }, // 매화심결
    hwasan_4: { m: .95, ticks: 6, r: 7, a: 4.2, cd: 16, mp: 46 }, // 낙매분분
    hwasan_5: { m: .75, hits: 12, r: 3, cd: 26, mp: 85 }, // 이십사수매화검
    // 아미파
    ami_0: { m: 1.1, n_: 3, r: 8, pierce: 1, spread: .35, cd: 5, mp: 14 }, // 아미자
    ami_1: { heal: .22, cd: 15, mp: 26 }, // 보현심법
    ami_2: { m: 2.2, r: 2.4, cd: 9, mp: 22, stun: 1.6 }, // 난화불혈수
    ami_3: { mods: { hpreg: .0012, mpreg: .0012, heal: .03 } }, // 구음진결
    ami_4: { m: 2.6, a: 5.5, cd: 16, mp: 48, selfheal: .15 }, // 금정불광
    ami_5: { m: 2.2, hits: 3, r: 4.2, a: 1.9, cd: 26, mp: 85 }, // 멸절검
    // 곤륜파
    gonryun_0: { m: 2, n_: 1, r: 9, burst: 1.6, cd: 5, mp: 14, slow: .5 }, // 한빙장
    gonryun_1: { m: 1.9, r: 11, a: 3, cd: 10, mp: 22 }, // 운룡대팔식
    gonryun_2: { mods: { shield: .28, reflect: .15 }, dur: 30, cd: 40, mp: 30 }, // 빙벽호체
    gonryun_3: { mods: { atk: .012, mp: .018 } }, // 태청강기
    gonryun_4: { m: 3, r: 9, a: 4.8, cd: 17, mp: 50, delay: .5, freeze: 1.6 }, // 설붕
    gonryun_5: { m: 1.2, ticks: 7, r: 0, a: 6, cd: 30, mp: 95, freeze: .5, slow: .6 }, // 빙천설지
    // 점창파
    jeomchang_0: { m: 1.2, hits: 2, crit: .2, r: 3.2, cd: 4, mp: 12 }, // 사일검법
    jeomchang_1: { m: 1.8, a: 3.8, cd: 8, mp: 20 }, // 회풍무류검
    jeomchang_2: { mods: { aspd: .3, spd: .12 }, dur: 30, cd: 45, mp: 28 }, // 창산질풍
    jeomchang_3: { mods: { aspd: .013, critd: .02 } }, // 쾌검심득
    jeomchang_4: { m: 3.6, n_: 1, r: 12, pierce: 9, cd: 13, mp: 42 }, // 관일궁
    jeomchang_5: { m: 1.15, ticks: 9, r: 9, a: 5, cd: 28, mp: 90, burn: .2 }, // 구일낙천
    // 공동파
    gongdong_0: { m: 3.4, r: 2.3, cd: 5, mp: 10, selfdmg: .03 }, // 칠상권
    gongdong_1: { m: 2, r: 4, a: 1.6, cd: 7, mp: 18, slow: .3 }, // 복마장
    gongdong_2: { mods: { atk: .3, lifesteal: .04, def: -.12 }, dur: 30, cd: 45, mp: 26 }, // 혈기방장
    gongdong_3: { mods: { atk: .013, lifesteal: .0015 } }, // 현공심법
    gongdong_4: { m: 2.7, r: 7, a: 4.4, cd: 16, mp: 44, delay: .4, stun: 1.4 }, // 지룡번신
    gongdong_5: { m: 1.3, ticks: 6, r: 0, a: 5.4, cd: 28, mp: 85, selfheal: .04 }, // 복마대진
    // 종남파
    jongnam_0: { m: 1.8, r: 3.6, a: 1.8, cd: 5, mp: 13 }, // 태을검
    jongnam_1: { m: .7, hits: 5, r: 2.8, cd: 7, mp: 20 }, // 유운검법
    jongnam_2: { mods: { hp: .2, hpreg: .006 }, dur: 60, cd: 70, mp: 30 }, // 선천기공
    jongnam_3: { mods: { atk: .009, def: .012, hp: .009 } }, // 종남정기
    jongnam_4: { m: 1.3, n_: 5, r: 9, pierce: 5, spread: 1, cd: 15, mp: 46 }, // 천하도도
    jongnam_5: { m: 1.25, hits: 6, a: 5, cd: 28, mp: 90 }, // 천하삼십육검
    // 청성파
    cheongseong_0: { m: 2.1, r: 2.8, cd: 4, mp: 12, bleed: .3 }, // 청풍검
    cheongseong_1: { m: 2.7, r: 2.4, cd: 8, mp: 22, slow: .4 }, // 최심장
    cheongseong_2: { mods: { eva: .3, crit: .15 }, dur: 14, cd: 40, mp: 28 }, // 은형술
    cheongseong_3: { mods: { eva: .005, critd: .03 } }, // 송풍심법
    cheongseong_4: { m: 1.9, n_: 6, r: 9, cd: 12, mp: 38, bleed: .3 }, // 죽엽비검
    cheongseong_5: { m: 5.5, r: 11, a: 3.4, cd: 24, mp: 80, bleed: .6 }, // 무영삼절
    // 개방
    gaebang_0: { m: .9, hits: 3, r: 2.8, cd: 5, mp: 13, stun: .5 }, // 타구봉법
    gaebang_1: { mods: { eva: .2, aspd: .15 }, dur: 30, cd: 42, mp: 22 }, // 취팔선보
    gaebang_2: { mods: { gold: .04, drop: .02 } }, // 구걸신공
    gaebang_3: { m: 3.1, n_: 1, r: 9, pierce: 5, cd: 9, mp: 30 }, // 항룡유회
    gaebang_4: { n_: 2, dur: 45, cd: 50, mp: 44 }, // 개방의 의리
    gaebang_5: { m: 1.5, ticks: 6, r: 8, a: 5, cd: 28, mp: 95 }, // 항룡십팔장
  },
};
