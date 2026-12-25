// 새 버전 알림: 같은 판이면 조용하고, 새 판이면 알리고, 닫으면 다시 묻지 않고, 누르면 저장하고 새 파일로 다시 연다
import { prep, verdict } from './prep.mjs';
export default async (p, shot) => { let v = 'old1'; const hit = {};
  await p.context().route(/\/src\/version\.js/, r => r.fulfill({ contentType: 'text/javascript', headers: { 'cache-control': 'max-age=600' }, body: `export const VER = '${v}';` }));
  await p.reload(); await p.waitForFunction('window.__ok', null, { timeout: 60000 }); await p.waitForTimeout(2500); const has = () => p.evaluate(() => { const e = document.querySelector('#upd'); return !!e && !e.hidden; });
  // 다른 앱에 다녀온 것처럼 해서 바로 다시 살피게 한다
  const back = () => p.evaluate(async () => { const n = Date.now, d = window.SH = (window.SH || 0) + 6e4; Date.now = () => n() + d; document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 700)); Date.now = n; });
  verdict('같은 판이면 조용하다', !(await has())); await prep(p, 'dang', 20, 1); await p.evaluate(() => { M.go('r0'); M.close(); document.querySelector('#toasts').innerHTML = ''; });
  v = 'new2'; await p.evaluate(() => { window.F0 = window.fetch; window.fetch = () => Promise.reject(new TypeError('끊김')); }); await back(); verdict('인터넷이 끊겨도 조용하다', !(await has())); await p.evaluate(() => { window.fetch = window.F0; }); await back(); verdict('새 판이면 알린다', await has()); await p.waitForTimeout(3500); await shot('upd');
  const r = await p.evaluate(async () => { const e = document.querySelector('#upd'); G.siege = {}; await new Promise(r => setTimeout(r, 0)); G.paused = true; await new Promise(r => setTimeout(r, 1200)); const a = e.hidden; G.siege = null; await new Promise(r => setTimeout(r, 1200)); G.paused = false; return [a, e.hidden]; }); verdict('공성전 동안에는 감춘다', r[0] && !r[1], r);
  await p.evaluate(() => document.querySelector('#upd .x').click()); await back(); verdict('닫으면 그 판은 다시 알리지 않는다', !(await has())); v = 'new3'; await back(); verdict('더 새 판은 다시 알린다', await has());
  p.context().on('request', q => { const u = q.url(); if (/\.(js|css)$/.test(u)) hit[u] = (hit[u] || 0) + 1; }); await p.evaluate(() => { G.s.gold = 77123; });
  await Promise.all([p.waitForNavigation({ timeout: 40000 }), p.evaluate(() => { document.querySelector('#upd .go').click(); })]); await p.waitForFunction('window.__ok', null, { timeout: 60000 }); await p.waitForTimeout(2500);
  const s = await p.evaluate(async () => { const { VER } = await import('/src/version.js'); return [VER, Object.keys(localStorage).some(k => /slot/.test(k) && localStorage[k].includes('"gold":77'))]; }); verdict('누르면 저장하고 새 판으로 다시 연다', s[0] === 'new3' && s[1] && !(await has()), s); verdict('바뀐 파일을 새로 받는다', Object.keys(hit).length > 40, Object.keys(hit).length); await p.evaluate(() => document.querySelector('#title') && 1); };
