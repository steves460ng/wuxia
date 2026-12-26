// 절전 화면: 화면을 까맣게 덮고 최소한의 정보만 보인다. 게임 처리와 그리기는 그대로 둔다
import { mode } from '../game/mode.js';
import { G } from '../core/g.js';
import { clamp } from '../core/util.js';
import { xpNeed, MAXLV } from '../data/world.js';
import { isOpen, close } from './windows.js';
const TICK = 1, TWICE = 600; // 숫자를 고치는 간격(초), 두 번 누른 것으로 치는 사이(밀리초)
let el = null, tm = 0, last = 0, lock = null, no = false;
// 휴대폰은 한동안 손이 닿지 않으면 화면을 끄고, 그러면 게임도 멈춘다. 절전 화면이 떠 있는 동안은 켜 두라고 요청한다.
// 다른 앱에 다녀오면 요청이 풀리므로 돌아올 때 다시 한다. 지원하지 않거나 휴대폰이 거절하면 안내 글을 보인다
async function hold() {
  if (!el || document.hidden || lock && !lock.released) return;
  try { const l = await navigator.wakeLock.request('screen'); if (!el || lock && !lock.released) { l.release(); return; } lock = l; no = false; } catch { no = true; }
  if (el) draw();
}
export function darkOff() { if (!el) return; clearInterval(tm); removeEventListener('keydown', key, true); document.removeEventListener('visibilitychange', hold); lock?.release().catch(() => { }); lock = null; el.remove(); el = null; }
// 스치기만 해도 풀리지 않게 두 번 잇달아 눌러야 푼다. 화면이 느려도 맞게 세도록 실제로 누른 때로 잰다
function tap(e) { const t = e.timeStamp; if (t - last < TWICE) darkOff(); else last = t; }
// 풀려고 누른 키가 약이나 무공까지 쓰지 않게 한다
function key(e) { e.preventDefault(); e.stopImmediatePropagation(); darkOff(); }
function draw() {
  const s = G.s, p = G.p;
  if (isOpen() || p.dead || G.over) return darkOff(); // 쓰러짐, 공성 결과, 자리 비움 보상처럼 봐야 할 창이 뜨면 화면을 돌려준다
  const d = new Date(), hp = Math.ceil(clamp(p.hp / p.maxhp, 0, 1) * 100), xp = s.lv >= MAXLV ? '최고 경지' : `경험치 ${(s.xp / xpNeed(s.lv) * 100).toFixed(2)}%`;
  const st = !mode().roam ? mode().n + ' 중' : G.auto ? '자동 사냥 중' : '자동 사냥 꺼짐';
  el.firstChild.innerHTML = `<b>${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}</b><span>레벨 ${s.lv} · ${xp}</span><span${hp < 30 ? ' class="low"' : ''}>생명력 ${hp}%</span><span${G.auto || !mode().roam ? '' : ' class="low"'}>${st}</span><small>화면을 두 번 누르면 돌아갑니다</small>${no ? '<small>화면이 저절로 꺼지면 사냥도 멈춥니다.<br>기기 설정에서 화면 자동 꺼짐 시간을 늘려 주세요</small>' : ''}`;
  const m = d.getMinutes(); el.firstChild.style.transform = `translateY(${m % 7 * 14 - 42}px)`; // 같은 자리에 글자가 오래 남지 않게 1분마다 위아래로 옮긴다. 좌우로 옮기면 쏠려 보인다
}
export function darkOn() {
  if (el || !G.p || G.p.dead || G.over) return;
  close(); el = document.createElement('div'); el.id = 'dark'; el.setAttribute('role', 'button'); el.setAttribute('aria-label', '절전 화면 끄기'); el.innerHTML = '<div></div>';
  last = -TWICE; el.onclick = tap; document.body.append(el); addEventListener('keydown', key, true); tm = setInterval(draw, TICK * 1000); no = false; draw(); document.addEventListener('visibilitychange', hold); hold();
}
