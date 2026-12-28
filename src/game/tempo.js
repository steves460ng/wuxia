// 전투 템포와 보상 배수. 숫자는 src/config/fight.js와 reward.js에 있다
import FIGHT from '../config/fight.js';
import LOOT from '../config/reward.js';
import { mode } from './mode.js';
export const SLOW = FIGHT.slow, POTCD = FIGHT.potcd, HEALK = FIGHT.healk;
export const REWARD = LOOT.boost, GEAR = LOOT.gear, HERB = LOOT.herb, HERBREP = LOOT.herbRep;
// 피해 배수. 사냥터는 간격까지 합쳐 예전보다 약 5배 느리다. 우리 편의 피해는 레벨이 오를수록 더 줄여 한 방에 쓸어버리지 않게 한다
const D = FIGHT.dmg;
export const dmgK = (a, b) => mode().dmg || (a?.side === 'P' && a.post == null && b ? (D.base / (1 + (b.lv || 1) * D.lv) + D.min) * D.rank[b.rank || 0] : D.foe);
