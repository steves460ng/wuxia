// 평판: 공헌패로만 오르고, 적대 문파는 그만큼 떨어지며, 음수면 그 문파 무공이 꺼진다
import { prep } from './prep.mjs';
export default async (p, shot) => { await prep(p, 'namgung', 60, 1);
  const out = await p.evaluate(async () => { const o = [], ok = (n, c, x) => o.push(`${c ? 'ok' : '!!'} ${n} ${x ?? ''}`), F = await import('/src/game/faction.js'), { SK, SECTS } = await import('/src/data/skills.js'), { RIVAL, FAC } = await import('/src/data/factions.js'), s = G.s, P = G.p; G.auto = false; M.go('r0'); s.gold = 1e8;
    ok('짝', SECTS.every(f => RIVAL[RIVAL[f]] === f) && Object.keys(FAC).every(f => f === 'player' || RIVAL[f]));
    const up = () => Object.fromEntries(Object.entries(s.rep)), rise = b => Object.keys(b).filter(f => s.rep[f] > b[f]);
    let b = up(); for (const e of G.ents.filter(e => e.kind === 'mob').slice(0, 60)) F.killRep(e); ok('처치로 오르지 않음', !rise(b).length); b = up(); M.setPost(1, 'player'); ok('거점으로 오르지 않음', !rise(b).length);
    for (const f in s.rep) s.rep[f] = 0; s.bag.herb = 3; F.tribute('sorim', 2); ok('바치기', s.rep.sorim >= 100 && s.rep.gongdong === -s.rep.sorim && s.bag.herb === 1, [s.rep.sorim, s.rep.gongdong]);
    const e1 = M.learnSect('sorim_0'); ok('배우기', !e1 && s.sects.includes('sorim'), e1); for (let i = 1; i < 6; i++) { s.rep.sorim = 5000; M.learnSect('sorim_' + i); } s.rep.sorim = 100; M.calc(); s.bar[0] = Object.keys(s.sk).find(k => SK[k].own === 'sorim' && SK[k].t !== 'passive');
    const act = Object.keys(s.sk).find(k => SK[k].own === 'sorim' && SK[k].t !== 'passive'); ok('입문한 문파는 우호', F.isFriendFac('sorim')); const pw = G.d.power;
    P.mp = P.maxmp; P.cds = {}; P.lock = 0; ok('쓸 수 있음', M.canCast(act)); s.bag.herb = 9; F.tribute('gongdong', 9); ok('음수로 하락', s.rep.sorim < 0, s.rep.sorim); ok('꺼짐', F.skOff(act) && !M.canCast(act) && !M.cast(act) && G.d.power < pw, [pw, G.d.power]); ok('적대로 바뀜', !F.isFriendFac('sorim')); ok('단축 칸 표시', !!document.querySelector('#sks .sk.off'));
    s.rep.namgung = -100; M.calc(); ok('제 세가 무공은 유지', !F.skOff('namgung_0')); s.bag.herb = 20; F.tribute('sorim', 20); P.mp = P.maxmp; P.cds = {}; ok('되살아남', M.canCast(act) && !document.querySelector('#sks .sk.off'), [G.d.power]);
    s.rep.mudang = 9990; s.bag.herb = 9; F.tribute('mudang', 9); ok('상한에서 낭비 없음', s.bag.herb === 8 && s.rep.mudang === 9999 && s.rep.gonryun > -10, [s.bag.herb, s.rep.gonryun]);
    // 비활성 문파는 제한 수에서 빠지고, 자리가 없으면 되살릴 수 없다
    s.rep.sorim = -10; for (const f of ['hwasan', 'ami', 'mudang']) { s.rep[f] = 200; const e = M.learnSect(f + '_0'); ok('비활성 자리에 새 문파 ' + f, !e, e); } s.rep.gaebang = 200; ok('넷째는 거절', !!M.learnSect('gaebang_0')); s.bag.herb = 3; ok('자리가 없으면 되살리지 못함', F.tribute('sorim', 1) === 0 && s.rep.sorim === -10 && s.bag.herb === 3); M.quitSect('ami'); ok('파문하면 되살아남', F.tribute('sorim', 1) === 1 && s.rep.sorim > 0 && F.liveSects() === 3);
    // 창에서 경고
    s.rep.sorim = 30; s.bag.herb = 5; M.open('sect', { f: 'gongdong' }); return o; });
  console.log(out.join('\n')); const W = '.win'; const click = t => p.evaluate(t => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.textContent.includes(t)).at(-1); b?.click(); return !!b; }, t);
  await click('1개 바치기'); const a = await p.evaluate(() => [G.s.rep.sorim, G.s.bag.herb]); await shot('repAsk'); await click('바친다'); const c = await p.evaluate(() => [G.s.rep.sorim, G.s.bag.herb]); console.log(a[0] === 30 && a[1] === 5 && c[0] < 0 && c[1] === 4 ? 'ok 경고 뒤 바치기' : '!! 경고', a, c); await p.waitForTimeout(400); await shot('repOne');
  await p.evaluate(() => { M.close(); M.open('sect'); }); await p.waitForTimeout(400); await shot('repList'); await p.evaluate(() => { M.close(); M.open('skill', { tab: 'sorim' }); }); await p.waitForTimeout(400); await shot('repSkill'); await p.evaluate(() => { M.close(); document.querySelector('[data-dw=k]')?.click(); }); await p.waitForTimeout(600); await shot('repBar'); };
