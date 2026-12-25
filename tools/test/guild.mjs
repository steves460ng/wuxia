// 방파 이름: 인물을 만들 때와 인물 창에서 정하고, 비우면 인물 이름이 된다. 거점 창의 안내도 함께 본다
import { prep, verdict } from './prep.mjs';
export default async (p, shot) => {
  await p.waitForFunction('window.__ok', null, { timeout: 60000 });
  const make = async (nm, gn) => { await p.evaluate(() => (document.querySelector('[data-new]') || document.querySelector('[data-back]')).click()); await p.fill('#nm', nm); await p.fill('#gn', gn); };
  await make('무진', ''); verdict('비우면 인물 이름이라고 알린다', await p.getAttribute('#gn', 'placeholder') === "비우면 '무진'"); await p.waitForTimeout(400); await shot('create');
  const box = await p.evaluate(() => { const c = document.querySelector('.cc'), b = c.querySelector('[data-make]'); c.scrollTop = 0; return [c.scrollHeight - c.clientHeight, c.scrollWidth - c.clientWidth, b.offsetHeight]; }); verdict('가로로 넘치지 않는다', box[1] <= 0, box);
  await p.fill('#gn', '<'); await p.evaluate(() => document.querySelector('[data-make]').click()); verdict('한 글자나 기호는 막는다', !!await p.$('#gn'));
  await p.fill('#gn', '청풍문'); await p.evaluate(() => document.querySelector('[data-c=dang]').click()); verdict('세가를 바꿔도 적은 이름이 남는다', await p.inputValue('#gn') === '청풍문'); await p.reload(); 
  await prep(p, 'namgung', 30, 1);
  const L = await p.evaluate(async () => {
    const V = await import('/src/game/save.js'), F = await import('/src/game/faction.js'), { FAC } = await import('/src/data/factions.js'), out = [], ok = (n, c, x) => out.push([n, !!c, x ?? '']), s = G.s, W = () => document.querySelector('#win'), clk = q => W().querySelector(q).click(), type = v => { const e = W().querySelector('#gname'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
    ok('비우면 인물 이름', V.newSave('무진', 'dang', 0).guild === '무진'); ok('적으면 그 이름', V.newSave('무진', 'dang', 0, false, '청풍문').guild === '청풍문'); ok('기호는 걸러진다', V.guildOk(' <b>흑"룡&회 ') === 'b흑룡회', V.guildOk(' <b>흑"룡&회 '));
    const old = V.newSave('옛인물', 'dang', 0); old.guild = '옛인물방'; delete old.gn; localStorage.setItem('wuxia.v1.slot2', JSON.stringify(old)); const l = V.load(2); ok('옛 저장의 방파 이름은 그대로', l.guild === '옛인물방' && l.gn === 0, l.guild); localStorage.removeItem('wuxia.v1.slot2');
    s.guild = '<img src=x>'; V.nameGuild(); ok('저장에 든 태그도 걸러진다', !/[<>]/.test(FAC.player.n + s.guild), s.guild);
    s.gn = 0; document.querySelector('#toasts').innerHTML = ''; M.go('r0'); M.setPost(0, 'player'); const t1 = document.querySelector('#toasts').textContent; document.querySelector('#toasts').innerHTML = ''; M.setPost(1, 'player'); ok('첫 점령 때만 이름을 알린다', /방파 이름/.test(t1) && !/방파 이름/.test(document.querySelector('#toasts').textContent) && s.gn === 1, t1);
    M.open('char'); clk('[data-act=guild]'); ok('이름 창이 열린다', M.top().id === 'guild'); type('회'); clk('[data-act=ok]'); ok('한 글자는 막는다', M.top().id === 'guild' && /두 글자/.test(W().textContent)); type('천하맹'); clk('[data-act=ok]');
    ok('바꾼 이름이 인물 창에', M.top().id === 'char' && W().textContent.includes('천하맹')); ok('머리 위 이름', G.p.title === '<천하맹>', G.p.title); ok('바로 저장된다', Object.values(localStorage).some(v => v.includes('"guild":"천하맹"')));
    M.close(); s.posts[0][0].g = 3; M.open('realm', { tab: 'post', npc: 1 }); const x = W().textContent; ok('거점 창의 이름과 안내', x.includes('천하맹') && /빼앗기면 강화 단계가 사라집니다/.test(x) && /금색/.test(x) && /초록/.test(x) && /붉은색/.test(x)); const rv = Object.keys(FAC).find(f => f !== 'player' && !F.isFriendFac?.(f)); M.setPost(0, rv); ok('빼앗기면 강화가 사라진다', s.posts[0][0].g === 0 && s.posts[0][0].o === rv); M.setPost(0, 'player'); return out;
  });
  for (const [n, k, x] of L) verdict(n, k, x);
  const V = async (n, id, st) => { await p.evaluate(([id, st]) => { M.close(); document.querySelector('#toasts').innerHTML = ''; M.open(id, st); }, [id, st]); await p.waitForTimeout(400); const o = await p.evaluate(() => { const w = document.querySelector('#win .wb'); return w.scrollWidth - w.clientWidth; }); verdict('넘치지 않는다: ' + n, o <= 0, o); await shot(n); };
  await V('gChar', 'char', {}); await V('gName', 'guild', {}); await V('gPost', 'realm', { tab: 'post', npc: 1 }); await V('gCastle', 'realm', { npc: 1 }); await V('gMap', 'map', {});
};
