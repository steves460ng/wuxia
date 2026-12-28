// 싸움 시뮬레이션: 밸런스 설정(src/config)을 고치지 않고 바꿔 보며 승률과 시간을 잰다. 저장소의 파일은 건드리지 않는다
// node tools/sim.mjs [레벨=10,25] [세가=namgung] [장비=일반,희귀안전+2] [상대=정예,우두머리고용] [횟수=4] [약=0] [설정.이름.이름=값 …]
//   장비  등급(일반 고급 희귀 영웅 전설 신화) + '안전'(안전 구간 끝까지 강화) + '+N'(거기서 N단계 더). 추가 능력은 무작위로 붙는다
//   상대  졸개 정예 우두머리. 뒤에 '고용'을 붙이면 용병을 한도까지, 문파의 정예 동행 하나를 데려간다
//   설정  foe.rank.hp.2=40 처럼 적으면 지금 값과 바꾼 값을 나란히 보인다. 값은 숫자나 [1,2,3]. 배열은 0부터 센다
import { createRequire } from 'module'; import { serve } from './test/serve.mjs'; import { prep } from './test/prep.mjs';
const NAME = ['일반', '고급', '희귀', '영웅', '전설', '신화'], RANK = ['졸개', '정예', '우두머리'], HOUSE = ['paeng', 'dang', 'jegal', 'namgung', 'moyong'];
const die = t => { console.error(t); process.exit(1); };
const o = { 레벨: '10,25,45,65,90', 세가: 'namgung', 장비: '고급안전,희귀안전', 상대: '정예,우두머리고용', 횟수: '4', 약: '1' }, over = [];
for (const a of process.argv.slice(2)) {
  const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (i < 0) die(`'이름=값'으로 적으세요: ${a}`);
  if (k in o) { o[k] = v; continue; } if (!k.includes('.')) die(`모르는 이름: ${k}\n쓸 수 있는 것: ${Object.keys(o).join(' ')}, 또는 설정(foe.rank.hp.2=40)`);
  const [file, ...path] = k.split('.'), mod = await import(`../src/config/${file}.js`).catch(() => die(`설정 파일이 없습니다: src/config/${file}.js`)); let at = mod.default, x; try { x = JSON.parse(v.replace(/(^|[^\d.])\./g, '$10.')); } catch { die(`값을 읽을 수 없습니다: ${a}`); }
  for (const q of path) { if (at === null || typeof at !== 'object' || !(q in at)) die(`설정에 없는 이름입니다: ${k}`); at = at[q]; }
  if (typeof at !== typeof x || Array.isArray(at) !== Array.isArray(x)) die(`지금 값(${JSON.stringify(at)})과 종류가 다릅니다: ${a}`); over.push({ file, path, x, was: at });
}
const list = k => o[k].split(','), LV = list('레벨').map(Number), CLS = list('세가').flatMap(c => c === '모두' ? HOUSE : [c]), N = +o.횟수;
if (LV.some(l => !(l >= 1 && l <= 99)) || !(N >= 1) || CLS.some(c => !HOUSE.includes(c))) die(`레벨은 1~99, 횟수는 1 이상, 세가는 ${HOUSE.join(' ')} 또는 모두`);
const GEAR = list('장비').map(n => { const m = /^(일반|고급|희귀|영웅|전설|신화)(안전)?(?:\+(\d+))?$/.exec(n) || die(`장비를 읽을 수 없습니다: ${n}`); return { n, r: NAME.indexOf(m[1]), safe: !!m[2], up: +(m[3] || 0) }; });
const FOE = list('상대').map(n => { const m = /^(졸개|정예|우두머리)(고용)?$/.exec(n) || die(`상대를 읽을 수 없습니다: ${n}`); return { n, rank: RANK.indexOf(m[1]), hire: !!m[2] }; });
const { chromium } = createRequire(import.meta.url)('playwright'), srv = await serve(0), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const fight = async ([cls, L, GEAR, FOE, N, pot]) => { // 페이지 안에서 돈다
  const s = G.s, keep = JSON.stringify([s.st, s.sk, s.bar]), { skillCap, SK, CLASSES } = await import('/src/data/skills.js'), I = await import('/src/data/items.js'), MATE = (await import('/src/config/ally.js')).default, C = (await import('/src/config/foe.js')).default;
  const F = (await import('/src/data/factions.js')).FACTIONS.map(f => f.id).filter(f => f !== cls), out = [], alive = e => !e.dead && e.hp > 0;
  for (const g of GEAR) for (const f of FOE) { const R = []; for (let n = 0; n < N; n++) {
    [s.st, s.sk, s.bar] = JSON.parse(keep); Object.assign(s, { lv: L, xp: 0, pts: 0, pet: null, form: null, sects: [] }); for (const k in s.rep) s.rep[k] = -600;
    for (const k in M.SLOTS) { const it = M.makeItem(g.r, { kind: M.slotKind(k), wt: CLASSES[cls].wt }); it.e = Math.min(I.MAX_ENH, (g.safe ? I.safeEnh(it) : 0) + g.up); s.eq[k] = it; }
    s.set.autoRet = false; for (const q of s.prof) { q.flee = 'none'; q.sk = {}; } s.bag = { mp1: 400 }; if (pot) for (const k of I.HEALS) if (L >= I.ST[k].lv) s.bag[k] = 400;
    M.go('r2'); M.close(); G.over = null; G.paused = true; const P = G.p; Object.assign(P, { dead: false, st: 'idle', buffs: {}, cds: {}, dots: {}, cmd: null }); for (const e of [...G.ents]) if (e.kind === 'mob' || e.kind === 'ally') M.removeEnt(e);
    M.calc(); for (const id in s.sk) s.sk[id].lv = Math.min(skillCap(SK[id], G.d.st[SK[id].st]), Math.max(1, Math.round(L / 5))); M.calc();
    // 들판에서 만나는 것처럼 아무 세력의 무리 하나를 낸다. 맨 앞이 상대이고 그 레벨을 내 레벨에 맞춘다
    const q = { ...G.map.packs.find(q => q.boss), ms: [], fac: F[Math.floor(Math.random() * F.length)], n: f.rank === 2 ? C.pack.bossN : 4, boss: f.rank === 2 ? 1 : 0, elite: f.rank === 1, t: .5 }, lv = G.map.lv; G.map.lv = [0, 0].fill(L - C.rank.lv[f.rank]);
    for (let i = 0; i < q.n; i++) M.spawnPack(q, i, { noRespawn: 1 }); G.map.lv = lv; const e = q.ms[0]; M.place(P, ...G.map.near(q.x + 6, q.z, 2));
    if (f.hire) { const l = Object.values(MATE.merc.list), sp = ['paeng5', 'mudang8', 'jegal8'], b = MATE.friend; for (let i = 0; i < MATE.merc.max; i++) M.mkAlly(sp[i % 3], { life: 3600, tag: 'merc', pow: l[i % 3].pow, hpk: l[i % 3].hp, draw: l[i % 3].draw }); M.mkAlly('gaebang8', { life: 3600, tag: 'friend', pow: b.pow[1], hpk: b.hp[1], draw: b.draw }); }
    P.hp = P.maxhp; P.mp = P.maxmp; const cnt = () => I.HEALS.reduce((a, k) => a + (s.bag[k] || 0), 0), c0 = cnt(); e.tgt = P; M.setAuto(true); let T = 0, min = 1;
    while (T < 600 && alive(e) && alive(P)) { M.update(.1); T += .1; min = Math.min(min, P.hp / P.maxhp); } R.push([!alive(e) && alive(P), T, Math.max(0, min) * 100, Math.max(0, c0 - cnt()), !alive(P)]);
  } const av = i => Math.round(R.reduce((a, r) => a + r[i], 0) / R.length); out.push({ g: g.n, f: f.n, win: R.filter(r => r[0]).length, die: R.filter(r => r[4]).length, t: av(1), min: av(2), pot: av(3) }); }
  return out;
};
const run = async (cls, lv, ov) => {
  const c = await b.newContext({ viewport: { width: 390, height: 800 } }), p = await c.newPage(); p.on('pageerror', e => console.error('오류', e.message));
  if (ov) for (const f of new Set(over.map(v => v.file))) await p.route(`**/src/config/${f}.js`, async r => { const q = await r.fetch(), t = (await q.text()).replace('export default {', 'const C = {') + over.filter(v => v.file === f).map(v => `\nC${v.path.map(k => `[${JSON.stringify(k)}]`).join('')} = ${JSON.stringify(v.x)};`).join('') + '\nexport default C;\n'; await r.fulfill({ response: q, body: t }); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await prep(p, cls, lv); const r = await p.evaluate(fight, [cls, lv, GEAR, FOE, N, o.약 !== '0']); await c.close(); return r;
};
const jobs = CLS.flatMap(c => LV.flatMap(l => (over.length ? [0, 1] : [0]).map(v => ({ c, l, v })))), Q = [...jobs], t0 = Date.now();
await Promise.all([0, 1, 2, 3].map(async () => { let j; while ((j = Q.shift())) j.r = await run(j.c, j.l, j.v); })); await b.close(); srv.close();
const row = r => `승 ${r.win}/${N} 죽음 ${r.die} · ${r.t}초 · 최저 생명력 ${r.min}% · 약 ${r.pot}`;
for (const v of over) console.log(`바꾼 값 ${v.file}.${v.path.join('.')}: ${JSON.stringify(v.was)} → ${JSON.stringify(v.x)}`);
for (const j of jobs.filter(j => !j.v)) { const B = jobs.find(k => k.v && k.c === j.c && k.l === j.l); console.log(`\n■ ${j.c} 레벨 ${j.l} (같은 레벨의 적)`); j.r.forEach((r, i) => console.log(`  ${r.g} · ${r.f}\n    ${B ? '지금   ' : ''}${row(r)}${B ? `\n    바꾸면 ${row(B.r[i])}` : ''}`)); }
console.log(`\n${((Date.now() - t0) / 1000).toFixed()}초 걸림. 자동 사냥으로 싸우고, 무공 성취는 레벨÷5, 600초가 넘으면 이기지 못한 것으로 친다. 적은 무리째 나오고, 큰 기술은 피하지 않는다. 화신·영물·입문 무공은 없다. 승률은 우연이 크니 고칠 때는 횟수를 10 이상으로 하고 세가=모두로 본다.`);
