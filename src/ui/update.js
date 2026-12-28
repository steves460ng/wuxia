// 새 버전 알림: 열어 둔 게임보다 새 판이 게시되면 알리고, 누르면 새 파일을 받아 다시 연다
import { mode } from '../game/mode.js';
import { VER } from '../version.js';
import { G } from '../core/g.js';
import { save } from '../game/save.js';
const EVERY = 300, SOON = 20; // 살피는 간격(초), 다른 앱에서 돌아왔을 때 다시 살피는 가장 짧은 간격
const FILE = new URL('../version.js', import.meta.url).href; let last = 0, no = '', el = null, busy = 0;
async function check() {
  if (busy || document.hidden) return; last = Date.now(); let v;
  try { const r = await fetch(`${FILE}?t=${last}`, { cache: 'no-store' }); v = r.ok && (await r.text()).match(/VER = '([^']+)'/)?.[1]; } catch { } // 인터넷이 끊겼으면 다음에 본다
  if (!v || v === 'dev') return; if (v === VER) { el?.remove(); el = null; } else if (v !== no && !el) show(v);
}
// 공성전, 비무, 내 거점의 쟁탈전, 쓰러진 화면에서는 끝날 때까지 감춘다. 쟁탈전은 새로고침하면 그 자리에서 결판난다
const hush = () => { if (!el) return; el.hidden = !!(!mode().roam || G.war?.o === 'player' || G.over || G.p?.dead); el.classList.toggle('ti', !G.p); /* 처음 화면에서는 제목을 가리지 않게 맨 위로 */ };
function show(v) {
  el = document.createElement('div'); el.id = 'upd'; el.setAttribute('role', 'status');
  el.innerHTML = '<button class="go"><b>새 버전이 있습니다</b><small>눌러서 새로고침 · 진행은 저장됩니다</small></button><button class="x" aria-label="나중에">✕</button>';
  el.querySelector('.go').onclick = go; el.querySelector('.x').onclick = () => { no = v; el.remove(); el = null; }; document.body.append(el); hush();
}
// 브라우저는 받은 파일을 10분까지 그대로 쓴다. 바뀐 파일을 먼저 새로 받아 두어야 새로고침한 뒤에 새 판이 열린다
async function go() {
  if (busy) return; busy = 1; el.querySelector('b').textContent = '새 버전을 받는 중…'; el.querySelector('.x').remove(); if (G.s && G.p) save();
  const root = new URL('../../', import.meta.url).href, l = new Set([location.href.split(/[?#]/)[0], FILE, ...performance.getEntriesByType('resource').map(e => e.name.split('?')[0]).filter(u => u.startsWith(root))]);
  await Promise.race([Promise.allSettled([...l].map(u => fetch(u, { cache: 'no-cache' }).then(r => r.blob()))), new Promise(r => setTimeout(r, 12000))]); location.reload();
}
export function watchUpdate() {
  if (VER === 'dev') return; setTimeout(check, 1500); setInterval(check, EVERY * 1000); setInterval(hush, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > SOON * 1000) check(); });
}
