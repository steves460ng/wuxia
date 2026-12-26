// 탭이 있는 창: 탭을 바꿔도 창의 높이와 탭의 자리가 그대로인지
import { prep, verdict } from './prep.mjs';
const L = [['skill'], ['bag'], ['gacha'], ['gear'], ['card'], ['set'], ['prof'], ['realm'], ['quest'], ['book'], ['map']];
export default async (p, shot) => {
  await prep(p, 'namgung', 14, 1); await p.evaluate(() => { Object.assign(G.s, { sects: ['sorim', 'gaebang'], gold: 7e4, gem: 45 }); G.s.sk.sorim_0 = { lv: 5, xp: 0 }; G.s.sk.gaebang_0 = { lv: 4, xp: 0 }; G.s.inv = Array.from({ length: 5 }, () => M.makeItem(1)); });
  for (const [id, st] of L) {
    const r = await p.evaluate(async ([id, st]) => { M.close(); M.open(id, st || {}); const o = [], Q = q => document.querySelector('#win ' + q); const n = document.querySelectorAll('#win .tab').length; for (let i = 0; i < n; i++) { document.querySelectorAll('#win .tab')[i]?.click(); await new Promise(f => requestAnimationFrame(f)); const a = Q('.w')?.getBoundingClientRect(), t = Q('.tabs')?.getBoundingClientRect(), b = Q('.wb'); if (!t) continue; o.push([Math.round(a.top), Math.round(a.height), Math.round(t.top), b.clientHeight > 60]); } return { n, o }; }, [id, st]);
    verdict(`탭 ${id}${st ? ' ' + Object.keys(st) : ''}`, r.o.length > 1 && new Set(r.o.map(x => x.slice(0, 3).join())).size === 1 && r.o.every(x => x[3]), { 탭: r.n, 높이: r.o[0], 다른것: r.o.filter(x => x.join() !== r.o[0].join()).slice(0, 3) }); await p.waitForTimeout(150); await shot('tb_' + id + (st ? '2' : ''));
    if (id === 'skill') for (const i of [0, 1, 3]) { await p.evaluate(i => document.querySelectorAll('#win .tab')[i].click(), i); await p.waitForTimeout(150); await shot('tb_skill' + i); }
  }
  await p.evaluate(() => M.close());
};
