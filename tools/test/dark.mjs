// 절전 화면: 까맣게 덮여도 사냥이 이어지고, 눌러서 풀리며, 봐야 할 창이 뜨면 저절로 풀린다
import { prep, verdict } from './prep.mjs';
export default async (p, shot) => {
  await prep(p, 'jegal', 20, 1); const on = () => p.evaluate(() => !!document.querySelector('#dark')), sm = await p.evaluate(() => innerWidth < 900), txt = () => p.evaluate(() => document.querySelector('#dark')?.innerText.replace(/\n+/g, ' / '));
  // 1초마다 하는 갱신은 느린 컴퓨터에서 늦어지므로, 정해진 시간이 아니라 바뀔 때까지 기다린다. 끝내 안 바뀌면 아래에서 걸린다
  const until = f => p.waitForFunction(f, null, { timeout: 15000 }).catch(() => { }), off = () => until(() => !document.querySelector('#dark'));
  const menu = async () => { if (sm) { await p.locator('#mtog').click(); await shot('dark_menu'); } await p.locator('#dkb').click(); await p.waitForTimeout(200); };
  await p.evaluate(() => { const o = window.setInterval; window.setInterval = (f, ...a) => { if (f.name === 'draw') window.__dk = f; return o(f, ...a); }; });
  await p.evaluate(() => { G.paused = false; const e = G.ents.find(e => e.kind === 'mob' && !e.rank && !e.friendly); M.place(G.p, ...G.map.near(e.x + 4, e.z + 4, 2)); M.setAuto(true); });
  await menu(); const a = await p.evaluate(() => [G.time, G.auto, ...['dark', 'hud'].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.width >= innerWidth && r.height >= innerHeight; }), getComputedStyle(document.querySelector('#dark')).backgroundColor, document.elementFromPoint(20, 20).closest('#dark') != null]);
  await shot('dark_on'); await p.waitForFunction(t => G.time > t, a[0], { timeout: 15000 }).catch(() => { }); const t = await p.evaluate(() => [G.time, G.auto]);
  verdict('화면 전체를 까맣게 덮는다', a[2] && a[4] === 'rgb(0, 0, 0)' && a[5], a); verdict('사냥이 이어진다', t[0] > a[0] && t[1] === a[1] && a[1], [a[0], t]); verdict('정보가 나온다', /레벨 20 .*경험치.*생명력 \d+%.*자동 사냥 중/.test(await txt() || ''), await txt());
  const cmd = await p.evaluate(() => G.auto); const mid = await p.evaluate(() => { const b = document.querySelector('#dark div'), out = [], D = Date.prototype.getMinutes; for (let m = 0; m < 60; m++) { Date.prototype.getMinutes = () => m; window.__dk(); const r = b.getBoundingClientRect(); out.push(Math.abs((r.left + r.right) / 2 - innerWidth / 2)); } Date.prototype.getMinutes = D; return Math.max(...out); });
  verdict('글자가 어느 분에나 가로 가운데에 있다', mid < 1, mid);
  await p.mouse.click(200, 300); await p.waitForTimeout(900); const one = await on(); await p.mouse.click(200, 300); await p.waitForTimeout(100); const two = await on(); verdict('한 번이나 띄엄띄엄 누르면 풀리지 않는다', one && two, [one, two]); await p.waitForTimeout(900);
  await p.mouse.dblclick(200, 300); await p.waitForTimeout(100); verdict('두 번 누르면 풀리고 사냥은 그대로다', !await on() && await p.evaluate(() => G.auto) === cmd && !await p.evaluate(() => document.querySelector('#win').className), await on());
  await menu(); await p.keyboard.press('Backquote'); verdict('키로 풀려도 그 키가 게임에 닿지 않는다', !await on() && await p.evaluate(() => G.auto) === true, await p.evaluate(() => G.auto));
  await menu(); await p.evaluate(() => M.setAuto(false)); await until(() => /사냥 꺼짐/.test(document.querySelector('#dark')?.innerText)); verdict('사냥이 멈추면 알려 준다', /자동 사냥 꺼짐/.test(await txt() || ''), await txt());
  await p.evaluate(() => M.open('off', { m: 10, xp: 1, gold: 1 })); await off(); verdict('창이 뜨면 저절로 풀린다', !await on() && await p.evaluate(() => document.querySelector('#win').className !== ''), await on());
  await p.evaluate(() => M.close()); await menu(); await p.evaluate(() => { G.p.dead = true; }); await off(); verdict('쓰러지면 저절로 풀린다', !await on(), await on());
};
