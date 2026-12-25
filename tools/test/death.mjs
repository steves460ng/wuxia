// 죽은 인물이 처음 화면에 남지 않는지, 유해는 지도와 죽은 자리에 그대로 있는지
import { prep, verdict } from './prep.mjs';
export default async (p, shot, [tag]) => {
  await p.evaluate(() => { globalThis.HARD = 1; }); await prep(p, 'paeng', 20); const nm = await p.evaluate(() => { M.close(); M.go('r0'); M.save?.(); G.auto = true; const n = G.s.name; M.die(G.ents.find(e => e.kind === 'mob')); return { n, auto: G.auto, slot: localStorage.getItem('wuxia.v1.slot0') }; });
  verdict('죽으면 저장과 자동 사냥이 끝남', !nm.slot && !nm.auto, nm); await p.reload(); await p.waitForFunction('window.__ok'); await p.waitForTimeout(700); await shot(tag + 'title.png');
  const t = await p.evaluate(() => document.querySelector('#title').textContent); verdict('처음 화면에 죽은 인물이 없음', !t.includes(nm.n) && !t.includes('유해') && (t.match(/새 인물/g) || []).length === 3, t.slice(0, 90));
  await prep(p, 'dang', 1); const r = await p.evaluate(() => { M.close(); M.go('r0'); const e = G.ents.some(e => e.corpse); M.open('map', { tab: 'world' }); return { 자리: e, 지도: document.querySelector('#win').textContent }; }); verdict('유해는 죽은 자리와 천하 지도에 있음', r.자리 && r.지도.includes(nm.n), { 자리: r.자리, 지도: r.지도.includes(nm.n) });
};
