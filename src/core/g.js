// 전역 상태: s=세이브 데이터, p=플레이어 엔티티, map=현재 맵
export const G = {
  s: null, p: null, map: null, ents: [], loot: [], time: 0, dt: 0, paused: true, auto: false,
  gfx: null, ui: null, siege: null, war: null, d: null, speed: 1,
};
const H = {};
export const on = (k, f) => { (H[k] ||= []).push(f); };
export const emit = (k, ...a) => { const l = H[k]; if (l) for (const f of l) f(...a); };
export const log = (msg, c = 'sys') => emit('log', msg, c);
export const toast = (msg, c = '') => emit('toast', msg, c);
if (typeof window !== 'undefined') window.G = G;
