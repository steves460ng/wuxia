// 설명서의 나머지 그림: 인물 만들기·죽음·유해(e), 우호(f), 표지(w), 마을·성·지역(v0~v2), 던전(x), 마굴(y), 세가의 무공(k0~k4). tools/manual-shots.py가 부른다
import { prep } from './prep.mjs';
export default async (p, shot, [set]) => {
  const ready = () => p.waitForFunction('window.__ok', null, { timeout: 60000 }), bare = () => p.addStyleTag({ content: '#hud,#ov,#win,#toasts,#fade,#warp,#vig{display:none!important}' }), clean = () => p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; });
  await ready();
  if (set === 'w') { await p.waitForTimeout(1500); await shot('cover'); return; }
  if (set === 'e') {
    await p.evaluate(() => document.querySelector('[data-new]').click()); await p.fill('#nm', '무진'); await p.fill('#gn', '청풍문'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(900); await shot('u_create');
    await p.reload(); await prep(p, 'paeng', 23, 1);
    await p.evaluate(async () => { const { die } = await import('/src/game/player.js'), s = G.s; s.name = G.p.name = '무진'; s.hard = true; s.t = 41000; s.cnt.kill = 3120; s.gold = 100000; Object.values(s.eq).forEach((e, i) => { if (e) Object.assign(e, M.makeItem(1 + i % 3, { kind: e.k, wt: e.wt }), { e: [9, 6, 4, 3][i % 4] }); }); Object.assign(s.bag, { manual: 6, prot: 2, wen: 5 }); M.calc(); const q = G.map.packs.find(q => !q.boss && Math.hypot(q.x - G.map.town.x, q.z - G.map.town.z) > 40); M.place(G.p, ...G.map.near(q.x, q.z, 1)); G.paused = false; const e = G.ents.find(e => e.kind === 'mob' && e.rank === 1) || G.ents.find(e => e.kind === 'mob'); die(e); });
    await p.waitForTimeout(2600); await clean(); await shot('u_perish');
    await p.reload(); await p.waitForFunction('window.__ok'); await p.evaluate(() => { globalThis.HARD = 1; }); await prep(p, 'paeng', 1, 1); await p.evaluate(() => { G.p.title = '<청하맹>'; const e = G.ents.find(e => e.corpse); M.place(G.p, ...G.map.near(e.x + 2, e.z - .4, .5)); for (const m of G.ents) if (m.kind === 'mob' && Math.hypot(m.x - e.x, m.z - e.z) < 25) M.place(m, m.x + 60, m.z + 60); G.p.dir = Math.PI * 1.25; G.p.hp = G.p.maxhp; G.paused = false; }); /* 멈춘 채로는 모델이 올라오지 않는다 */
    await p.waitForTimeout(1500); await clean(); await shot('u_corpse'); await p.evaluate(() => { G.paused = true; M.open('corpse', { id: G.ents.find(e => e.corpse).corpse }); }); await p.waitForTimeout(500); await clean(); await shot('u_relic');
    return;
  }
  if (set === 'f') {
    await prep(p, 'namgung', 42, 1);
    await p.evaluate(async () => { G.s.name = G.p.name = '무진'; G.s.guild = '청풍문'; (await import('/src/game/save.js')).nameGuild(); G.s.rep.hwasan = 3200; M.go('r3'); const e = G.ents.find(e => e.friendly && e.fac === 'hwasan' && e.m?.type === 'human') || G.ents.find(e => e.friendly); M.place(G.p, ...G.map.near(e.x + 1.6, e.z + 1.6, .5)); G.paused = false; window.fr = e; }); await p.waitForTimeout(900); await p.evaluate(() => { G.paused = true; M.open('friend', { e: window.fr }); }); await p.waitForTimeout(700); await clean(); await shot('u_friend'); return;
  }
  if (set[0] === 'k') {
    for (const [cls, id, sec] of [['paeng', 7, 1.15], ['dang', 7, 1.15], ['jegal', 7, 1.15], ['namgung', 6, 1.15], ['moyong', 6, 1.15]].slice(+set[1], +set[1] + 1)) {
      await bare(); await prep(p, cls, 60, 1);
      await p.evaluate(async ([id]) => { M.go('d2_2'); /* 주인의 넓은 방을 비우고 졸개 셋만 세운다 */ const m = G.map, q = G.ents.filter(e => e.kind === 'mob').sort((a, b) => b.rank - a.rank || b.maxhp - a.maxhp)[0]; M.place(q, ...m.near(q.x - 200, q.z - 200, 1)); M.place(G.p, ...m.near(q.home.x, q.home.z, 1)); G.gfx.setZoom(2.6); G.p.hp = G.p.maxhp = 1e7; const foes = G.ents.filter(e => e.kind === 'mob').sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z)); foes.slice(0, 3).forEach((e, i) => { M.place(e, ...m.near(G.p.x + [2.2, .6, 2.4][i], G.p.z + [.4, 2.3, 2][i], .3)); e.hp = e.maxhp = 1e7; }); G.s.sk[id] ||= { lv: 8, xp: 0 }; G.paused = false; G.p.target = foes[0]; }, [cls + '_' + id]);
      await p.waitForTimeout(700); await p.evaluate(id => { G.p.lock = 0; G.p.cds = {}; G.p.mp = G.p.maxmp = 1e5; M.cast(id); }, cls + '_' + id);
      await p.evaluate(sec => new Promise(ok => { const t = G.time, f = () => G.time - t > sec ? ok() : requestAnimationFrame(f); f(); }), sec); await p.evaluate(() => { G.paused = true; }); await shot('k_' + cls);
    } return;
  }
  await bare(); await prep(p, 'namgung', 95, 1); await p.evaluate(() => { G.p.hp = G.p.maxhp = 1e8; M.setAuto(false); });
  const at = async (n, f, wait = 1600) => { await p.evaluate(f); await p.waitForTimeout(wait); await p.evaluate(() => { G.paused = true; }); await p.waitForTimeout(150); await shot(n); };
  if (set[0] === 'v') {
    if (set === 'v0') {
    await at('town', () => { M.go('r0'); const t = G.map.town; M.place(G.p, ...G.map.near(t.x + 1, t.z + 5, 1)); G.gfx.setZoom(.95); G.paused = false; });
    await at('castle', () => { M.go('r3'); const c = G.map.castle; M.place(G.p, ...G.map.near(c.x - 1, c.z + 14, 1)); G.gfx.setZoom(.95); G.paused = false; });
    }
    for (const r of [[0, 1], [2, 3, 4], [5, 6, 7]][set[1]]) await at('r' + r, `(() => { M.go('r${r}'); const REG = M.REGIONS[${r}].loc, m = G.map, C = m.castle, T = m.town; let b = null, bs = -1e9; /* 앞을 가리는 것이 적고 둘레에 볼거리가 있는 무리를 고른다 */
      for (const q of m.packs) { if (q.boss || !(q.ms?.length > 2) || !REG.includes(q.ms[0].fac) || Math.hypot(q.x - T.x, q.z - T.z) < 30 || Math.hypot(q.x - C.x, q.z - C.z) < 30) continue; let s = 0; for (const o of m.props) { const x = o.x - q.x, z = o.z - q.z, f = (x + z) / 1.41, w = Math.abs(x - z) / 1.41; if (f > -1.5 && f < 7 && w < 4) s -= 6; else if (Math.hypot(x, z) < 13) s += .25; } if (s > bs) { bs = s; b = q; } }
      const e = b.ms[0]; M.place(G.p, ...m.near(e.x + 2.6, e.z + .8, .5)); G.p.dir = Math.atan2(e.x - G.p.x, e.z - G.p.z); G.gfx.setZoom(1.6); G.paused = false; })()`, 4000); return;
  }
  if (set === 'x' || set === 'y') for (const [k, n, f] of [set === 'x' ? ['d', 5, 2] : ['m', 4, 1]]) for (let i = 0; i < n; i++) await at(k + i, `(() => { M.go('${k}${i}_${f}'); const m = G.map, e = G.ents.filter(e => e.kind === 'mob').sort((a, b) => b.rank - a.rank || b.maxhp - a.maxhp)[0]; M.place(G.p, ...m.near(e.x + 1.8, e.z + 1.8, .5)); G.gfx.setZoom(2.1); e.tgt = G.p; e.hp = e.maxhp = 1e8; const o = G.ents.filter(x => x.kind === 'mob' && x !== e).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z)).slice(0, 3); o.forEach((x, j) => M.place(x, ...m.near(e.x + 3.4 + j * .8, e.z - 1 + j * 1.1, .3))); G.p.target = e; G.p.dir = Math.PI * 1.25; G.paused = false; })()`, 1500);
};
