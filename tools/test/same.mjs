// 고치기 전과 똑같이 움직이는지 본다: node tools/test/same.mjs [비교할 커밋=HEAD] [장면 이름 일부…]
// 난수와 시계를 고정하고 두 판에서 같은 장면을 돌려 인물, 저장, 개체, HUD, 창이 1초마다 같은지 맞댄다
// 구조만 다듬을 때 쓴다. 일부러 동작을 바꿨거나 난수를 쓰는 차례가 달라지면 다른 것이 맞으므로 회귀 시험 묶음에는 넣지 않는다
import { execSync } from 'child_process'; import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = path.dirname(fileURLToPath(import.meta.url)), root = path.join(dir, '../..'), [ref = 'HEAD', ...pick] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wuxia-same-')); execSync(`git archive ${ref} | tar -x -C '${tmp}'`, { cwd: root });
// 장면: [이름, 문파, 레벨, 시작, 돌릴 초, 매초 하는 일]. 페이지 안에서 돌므로 바깥의 것을 쓰지 않는다
const go = (id, k = 'M.setAuto(true)') => `M.go('${id}'); const q = G.map.packs.find(q => !q.boss); if (q) M.place(G.p, ...G.map.near(q.x + 4, q.z, 3)); ${k}`;
const S = [
  ['들판 사냥', 'paeng', 12, go('r0'), 240], ['높은 들판', 'dang', 55, go('r4'), 240], ['추천 사냥터와 마을', 'jegal', 20, `G.s.bag.hp1 = 2; G.s.bag.hp2 = 0; ${go('r1')}`, 400],
  ['던전', 'namgung', 30, go('d1_0'), 240], ['마굴', 'moyong', 45, go('m1_0'), 200], ['거점', 'paeng', 40, `M.go('r2'); const o = G.map.posts[1]; M.place(G.p, ...G.map.near(o.x + 5, o.z, 3)); M.setAuto(true)`, 240],
  ['공성 공격', 'paeng', 60, `G.s.gran = 1e12; M.go('r0'); M.startSiege(0, 'atk', G.s.castle[0].o, 2); M.setAuto(true)`, 700], ['공성 패배', 'dang', 20, `G.s.gran = 1e12; M.go('r3'); M.startSiege(3, 'atk', G.s.castle[3].o, 1); M.setAuto(true)`, 200],
  ['수성', 'namgung', 60, `G.s.castle[2].o = 'player'; G.s.castle[2].g = 3; M.go('r2'); M.startSiege(2, 'def', M.REGIONS[2].dem[0]); M.setAuto(true)`, 700],
  ['비무대', 'jegal', 60, `G.s.tw.f = 6; G.s.tw.go = 1; M.go('r0'); T.startTrial()`, 400], ['비무대 높은 층', 'paeng', 99, `G.s.tw.f = 58; G.s.tw.go = 1; M.go('r0'); T.startTrial()`, 300],
  ['침공과 세월', 'moyong', 50, `for (const c of G.s.castle) c.o = 'player'; for (const l of G.s.posts) for (const o of l) o.o = 'player'; M.go('r1'); M.setAuto(false)`, 1500],
  ['환생', 'paeng', 99, `M.calc(); T.rebirth(); M.setAuto(true)`, 120], ['떠나기', 'paeng', 40, `G.s.gran = 1e12; M.go('r1'); M.startSiege(1, 'atk', G.s.castle[1].o, 0)`, 90, `if (i === 30) M.endSiege(false, 1); if (i === 34) M.leaveSiege(); if (i === 40) T.startTrial(); if (i === 60) T.leaveTrial(); if (i === 70) M.go('d0_0'); if (i === 80) M.go('r5')`],
  ['창', 'namgung', 42, `G.s.sects = ['mudang']; G.s.rep.mudang = 3200; G.s.rep.sorim = 700; G.s.rep.hwasan = -900; G.s.gran = 1e7; G.s.castle[1].o = 'player'; G.s.posts[2][0].o = 'player'; for (const k in M.CARD) if (M.CARD[k].r < 4) G.s.cards[k] = 3; for (const k in M.ST) G.s.bag[k] = 5; M.go('r1')`, 30, `const W = ['char', 'bag', 'skill', 'moves', 'card', 'sect', 'map', 'quest', 'tower', 'reborn', 'book', 'set', 'prof', 'realm', 'gear', 'store', 'camp', 'inn', 'forge', 'gacha', 'shop', 'merc', 'guild', 'make']; const L = [...W.map(w => [w, {}]), ['realm', { tab: 'post' }], ['realm', { tab: 'rep' }], ['card', { tab: 'syn' }], ['quest', { tab: 'b' }], ['quest', { tab: 'b', npc: 1 }], ['camp', { tab: 'g' }], ['siege', { r: 3, q: 2 }], ...M.FAC_.map(f => ['sect', { f }])]; if (i === 1) for (const [w, o] of L) { M.close(); let t; try { M.open(w, o); t = document.querySelector('#win').innerHTML; } catch (e) { t = '오류 ' + e.message; } out.push('창 ' + w + JSON.stringify(o) + ' ' + t.replace(/data-tip="[^"]*"/g, '')); } M.close()`],
].filter(s => !pick.length || pick.some(k => s[0].includes(k)));
const page = async ([, cls, lv, init, sec, each = ''], base, prep, b) => {
  const c = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push('ERR ' + e.message));
  await p.addInitScript(() => { // 난수, 시계, 타이머를 고정한다. 화면이 뜰 때까지의 타이머는 그대로 둔다
    let a = 1; window.__seed = n => { a = n; }; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let now = 17e11; Date.now = () => now; const st = setTimeout; let q = [], id = 1e6;
    window.__virtual = () => { window.setTimeout = (f, ms = 0) => { q.push([now + ms, ++id, f]); return id; }; const ct = clearTimeout; window.clearTimeout = i => { q = q.filter(x => x[1] !== i); ct(i); }; window.setInterval = () => 0; };
    window.__tick = ms => { now += ms; for (const x of q.filter(x => x[0] <= now)) { q = q.filter(y => y !== x); x[2](); } }; window.requestAnimationFrame = f => { if (!window.__ok) st(f, 16); return 0; };
  });
  await p.goto(base); await p.waitForFunction('window.__ok'); await p.evaluate(() => { __virtual(); __seed(7); }); await prep(p, cls, lv);
  const out = await p.evaluate(`(async () => { const { emit } = await import('/src/core/g.js'), T = await import('/src/game/tower.js'), { FACTIONS } = await import('/src/data/factions.js'); M.FAC_ = FACTIONS.map(f => f.id); const out = []; __seed(42); G.paused = false; { ${init} }
    const r = v => Math.round(v * 1e4) / 1e4;
    for (let i = 0; i < ${sec}; i++) { for (let k = 0; k < 10; k++) { if (!G.paused) M.update(.1); __tick(100); if (k % 5 === 0) emit('frame', .5); } { ${each} }
      if (G.p.dead && i % 7 === 0) { M.respawnHere(); M.close(); M.setAuto(true); } else if (i % 11 === 0) M.close();
      let n = 0, sx = 0, hp = 0, st = 0, fr = 0; for (const e of G.ents) { n++; sx += e.x * 3 + e.z; hp += e.hp || 0; st += e.st === 'atk'; fr += !!e.friendly; } const p = G.p, s = { ...G.s }; delete s.last;
      out.push([i, G.map.id, r(p.x), r(p.z), r(p.hp), r(p.mp), n, r(sx), r(hp), st, fr, G.auto, !!G.siege, !!G.trial, r(G.time)].join(' '), '저장 ' + JSON.stringify(s), 'HUD ' + document.querySelector('#hud').textContent.replace(/\\s+/g, ' '), '창 ' + document.querySelector('#win').textContent.replace(/\\s+/g, ' ')); }
    return out; })()`).catch(e => ['FAIL ' + e.message]);
  await c.close(); return [...out, ...err];
};
const load = async d => { const { serve } = await import(pathToFileURL(path.join(d, 'tools/test/serve.mjs'))), { prep } = await import(pathToFileURL(path.join(d, 'tools/test/prep.mjs'))), s = await serve(0); return { s, prep, url: `http://127.0.0.1:${s.address().port}/` }; };
const A = await load(tmp), B = await load(root), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0; const Q = [...S];
await Promise.all([0, 1].map(async () => { while (Q.length) { const s = Q.shift(), [x, y] = await Promise.all([page(s, A.url, A.prep, b), page(s, B.url, B.prep, b)]), i = x.findIndex((v, k) => v !== y[k]), f = [...x, ...y].find(v => /^(FAIL|ERR)/.test(v)), diff = i >= 0 || x.length !== y.length; bad += !!(diff || f);
  let t = ''; if (i >= 0) { const u = x[i], v = y[i] || ''; let k = 0; while (u[k] === v[k]) k++; t = `\n   전 …${u.slice(Math.max(0, k - 60), k + 100)}\n   후 …${v.slice(Math.max(0, k - 60), k + 100)}`; } console.log(`${diff || f ? '✗' : '✓'} ${s[0]} (${x.length}줄, 끝 ${x.filter(l => /^\d/.test(l)).at(-1)?.split(' ').slice(0, 6).join(' ')})${f ? ' ' + f.slice(0, 300) : ''}${t}`); } }));
await b.close(); A.s.close(); B.s.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`다른 장면 ${bad}개`); process.exit(bad ? 1 : 0);
