// 가방의 착용 장비가 가로 화면에서 한 줄에 들어와 가방 제목까지 보이는지, 빈 창고의 글이 한 줄인지 본다
import { prep, verdict } from './prep.mjs';
export default async (p, shot) => {
  await prep(p, 'dang', 20); await p.waitForTimeout(200);
  const r = await p.evaluate(async () => {
    const { storage } = await import('/src/game/save.js'), q = s => document.querySelector('#win ' + s).getBoundingClientRect(), o = {};
    for (let i = 0; i < 12; i++) G.s.inv.push(M.makeItem(1, {})); storage.set([]);
    M.open('store'); o.글높이 = Math.round(q('.inv>.dim').height); M.close(); M.open('bag');
    const c = [...document.querySelectorAll('#win .eqg>div')].map(e => e.getBoundingClientRect());
    o.줄 = new Set(c.map(e => Math.round(e.top))).size; o.칸 = Math.round(c[0].width); o.가방제목 = Math.round(q('.eqg+h3').bottom); o.보이는끝 = Math.round(q('.wb').bottom); return o;
  }), wide = await p.evaluate(() => innerWidth > innerHeight);
  verdict('가방과 빈 창고', r.글높이 < 30 && r.칸 >= 44 && r.줄 === (wide ? 1 : 2) && r.가방제목 <= r.보이는끝, r);
  await p.evaluate(() => document.querySelector('#toasts').innerHTML = ''); await shot('fit_bag' + p.viewportSize().width);
  await p.evaluate(() => { M.close(); M.open('store'); }); await shot('fit_store' + p.viewportSize().width);
};
