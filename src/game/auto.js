// 자동 사냥의 상태. 아래 값은 어디서나 읽어도 되지만, 바꾸는 것은 이 파일의 함수로만 한다(시험 rules가 확인한다)
//   G.auto      켜져 있는가
//   G.spot      사냥 자리 { m 맵, x, z }. 이 둘레만 걸어 다닌다
//   G.back      마을에 다녀온 뒤 돌아갈 자리. 없으면 다녀오는 중이 아니다
//   G.sup       마을에 닿으면 볼일(판매, 구입, 수리)을 볼 차례인가
//   G.postGoal  맡은 거점의 번호
// 판단과 움직임은 hunt.js에 있다
import { G, emit } from '../core/g.js';
// 켜고 끈다. 자리와 심부름은 잊고, 맡은 거점은 그대로 둔다
export function setAuto(v) { G.auto = !!v; G.back = G.spot = null; G.sup = 0; if (G.p) G.p.seek = 0; emit('auto'); }
export function setSpot(x, z) { G.spot = { m: G.map.id, x, z }; G.p.quiet = G.time; }
export const dropSpot = () => { G.spot = null; };
export const setGoal = i => { G.postGoal = i; }; // null이면 거점을 잊는다
// 마을로 떠난다: at으로 돌아올 것이고, 닿으면 볼일을 본다
export const setBack = at => { G.back = at; };
export const setErrand = v => { G.sup = v ? 1 : 0; };
// 사람이 다른 곳으로 보냈다: 자리, 돌아갈 곳, 맡은 거점을 모두 잊는다
export const forget = () => { G.postGoal = G.back = G.spot = null; };
// 맵을 옮겼다. 귀환 부적으로 같은 지역의 마을에 다녀올 때는 맡은 거점을 기억한다
export const onGo = same => { G.back = null; if (!G.auto || !same) G.postGoal = null; };
