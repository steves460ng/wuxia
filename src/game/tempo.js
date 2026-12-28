// 전투 템포: 여기 숫자만 바꾸면 사냥 속도 전체가 바뀐다
import { mode } from './mode.js';
import { G } from '../core/g.js';
export const SLOW = 1.6;                 // 공격 간격과 무공 재사용 시간의 배수
export const POTCD = 3;                  // 회복약 재사용(초)
export const HEALK = .6;                 // 치유 무공·초당 회복 보정(피해가 줄어든 만큼 낮춘다)
export const REWARD = [3, 3, 1.6];   // 처치당 보상 배수(졸개·정예·우두머리): 느려진 만큼 채워 성장 속도를 지킨다
export const GEAR = 1 / 8;                // 장비가 떨어지는 양의 배수(졸개·정예·우두머리 모두). 약과 주문서는 그대로다. 흔하면 강화의 가치가 없어진다
export const HERB = [.05, .3, 1];        // 사대마교 처치 시 문파 공헌패가 나올 확률(졸개·정예·우두머리)
export const HERBREP = 50;               // 공헌패 한 개의 평판
// 피해 배수. 사냥터는 간격까지 합쳐 예전보다 약 5배 느리다. 우리 편의 피해는 레벨이 오를수록 더 줄여 한 방에 쓸어버리지 않게 한다
export const dmgK = (a, b) => mode().dmg || (a?.side === 'P' && a.post == null && b ? (.22 / (1 + (b.lv || 1) * .03) + .035) * [1, 1.3, 2.4][b.rank || 0] : .31);
