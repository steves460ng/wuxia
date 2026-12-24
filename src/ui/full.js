// 전체 화면: 휴대폰에서 주소창을 숨겨 게임이 화면을 다 쓰게 한다. 아이폰 사파리처럼 지원하지 않으면 단추도 보이지 않는다
const R = document.documentElement, ask = R.requestFullscreen || R.webkitRequestFullscreen, leave = document.exitFullscreen || document.webkitExitFullscreen;
const app = () => matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches;
export const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
export const canFull = () => !!ask && (isFull() || !app());
export const setFull = on => { if (!ask || on === isFull() || on && app()) return; try { (on ? ask.call(R, { navigationUI: 'hide' }) : leave.call(document))?.catch?.(() => { }); } catch { } };
