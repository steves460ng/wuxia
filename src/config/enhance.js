// 강화, 승급, 제작
export default {
  // 능력 배율 = 1 + 단계 × low (at까지) + 넘은 단계 × mid + top을 넘은 단계 × high
  mul: { low: .06, at: 6, mid: .13, top: 10, high: .1 },
  max: 15,
  safe: { weapon: 6, armor: 4, acc: 0 }, // 반드시 성공하는 단계의 끝
  // 안전 구간 너머 한 단계씩의 성공률과, 표가 끝난 뒤의 성공률
  chance: { gear: [.5, .4, .33, .27, .21, .16, .12, .09, .06], gearEnd: .035, acc: [.7, .55, .42, .32, .24, .18, .13, .09, .06, .04], accEnd: .025 },
  bless: [60, 30, 10], // 축복 주문서가 +1, +2, +3이 될 비율
  fuse: { n: 3, up: [.4, .25, .15, .06, .03] }, // 장비 승급: 드는 주문서, 일반부터 전설까지의 성공률
  // 제작에 드는 재료. shard 영석 조각, stone 영석, wen·aen 무기·갑옷 주문서
  make: { stone: { shard: 30 }, bwen: { stone: 1, wen: 1 }, baen: { stone: 1, aen: 1 }, prot: { stone: 3 } },
};
