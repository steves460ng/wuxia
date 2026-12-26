// 무공 전부: 한 번씩 써서 피해·강화·회복·소환이 나는지, 보호막과 소환을 겹쳐 써도 맞는지. 보호막을 두른 비무대 상대를 외면하지 않는지
import { prep, verdict } from './prep.mjs';
export default async (p, shot, [cls = 'paeng']) => { await prep(p, cls, 80); 
 const r = await p.evaluate(async cls => { const { SKILLS, SK } = await import('/src/data/skills.js'); const out = [], s = G.s, P = G.p;
  const own = SKILLS.filter(k => k.own === cls || (cls === 'paeng' && !['paeng','dang','jegal','namgung','moyong'].includes(k.own))); for (const k of own) s.sk[k.id] = { lv: 5, xp: 0 };
  s.set.autoStat = true; M.calc(); const step = (t, f) => { for (let i = 0; i < t / .05; i++) { M.update(.05); f?.(); } };
  // 마을 밖 빈터
  const ms = G.ents.filter(e => e.kind === 'mob' && !e.rank && !e.side && !e.war && e.post == null).slice(0, 5); const far = ms[0]; const [X, Z] = [far.x, far.z];
  const reset = () => { M.clearCombat(); G.auto = false; for (const e of G.ents) if (e.kind === 'ally') e.life = 0; P.buffs = {}; P.shield = 0; P.cc = {}; P.dots = {}; P.cmd = null; P.path = null; P.lock = 0; P.cds = {}; P.st = 'idle'; P.dead = false; M.place(P, X, Z); M.calc(); P.hp = P.maxhp; P.mp = P.maxmp; ms.forEach((e, i) => { const a = i * 1.2; M.place(e, ...G.map.near(X + Math.sin(a) * 1.6, Z + Math.cos(a) * 1.6, 1)); e.maxhp = e.hp = 1e9; e.dead = 0; e.st = 'idle'; e.cc = {}; e.dots = {}; e.back = 0; e.tgt = null; e.atk = 0; e.def = 0; e.lv = P.lv; e.base && (e.base.atk = 0); }); P.target = ms[0]; };
  for (const k of own) { if (k.t === 'passive') { const a = { ...G.d }, sv = s.sk[k.id]; delete s.sk[k.id]; M.calc(); const b = { ...G.d }; s.sk[k.id] = sv; M.calc(); out.push(['P', k.n, Object.keys(k.mods).filter(m => { const q = { ally: 'ally', heal: 'heal', mpreg: 'mpregp', def: 'def' }[m] || m; return !(a[q] > b[q]); }).join()]); continue; }
   reset(); const i = M.skillInfo(k.id), D0 = { ...G.d }, mp0 = P.mp, sk = P.skill; const al0 = G.ents.filter(e => e.kind === 'ally').length; if (k.t === 'heal' || k.selfheal) P.hp = P.maxhp * .4; const h0 = P.hp;
   const ok = M.cast(k.id); const mp1 = P.mp; const hp0 = ms.map(e => e.hp); let cc = {}, dt = {}, d1 = null, maxH = 0; const x0 = P.x, z0 = P.z;
   step(.9); d1 = { ...G.d }; const sh = P.shield, allies = G.ents.filter(e => e.kind === 'ally').length - al0; let hh = P.hp; step(4, () => { }); 
   for (const e of ms) { for (const c in e.cc) cc[c] = 1; }
   const dmg = ms.map(e => Math.round((1e9 - e.hp) / P.atk * 100) / 100);
   const bad = []; if (!ok) bad.push('안 써짐'); if (Math.abs(mp0 - mp1 - i.cost) > .1) bad.push('내력'); 
   if (k.m && !dmg.some(v => v > 0)) bad.push('피해 없음');
   if (k.mods) for (const m in k.mods) { const q = { mpreg: 'mpregp', shield: 0 }[m] ?? m; if (q === 0) { if (!(sh > 0)) bad.push('보호막 없음'); } else if (k.mods[m] > 0 ? !(d1[q] > D0[q]) : !(d1[q] < D0[q])) bad.push(m + ' 그대로 ' + D0[q] + '→' + d1[q]); }
   if (k.heal && !(hh > h0 * 1.1)) bad.push('회복 없음'); if (k.t === 'summon' && allies !== k.n_) bad.push('소환 ' + allies);
   out.push([k.t, k.n, bad.join('/') || 'ok', k.m ? dmg.join(' ') + ' 기대x' + (k.m * i.pow * (k.hits || k.ticks || k.n_ || 1)).toFixed(1) : '', Math.hypot(P.x - x0, P.z - z0).toFixed(1)]); }
  const bad = out.filter(l => l[0] === 'P' ? l[2] : l[2] !== 'ok');
  // 보호막 둘: 먼저 쓴 것이 끝나도 나중 것은 남고, 얇은 것으로 덮이지 않는다
  for (const id of ['namgung_3', 'sorim_1', 'gonryun_2']) s.sk[id] = { lv: 5, xp: 0 };
  const two = (A, B) => { reset(); M.cast(A); step(1); const a = P.shield; step(SK[A].dur - 6); P.lock = 0; P.mp = P.maxmp; M.cast(B); step(1); const b = P.shield; step(8); return [a, b, P.shield].map(Math.round); };
  const sh = { 이어짐: two('sorim_1', 'gonryun_2'), 얇은것: two('namgung_3', 'sorim_1') }; step(40); sh.끝 = P.shield;
  s.sk.moyong_1 = s.sk.gaebang_4 = { lv: 5, xp: 0 }; const su = ['moyong_1', 'gaebang_4'].map(id => { reset(); const n = []; for (let q = 0; q < 4; q++) { P.cds = {}; P.lock = 0; P.mp = P.maxmp; M.cast(id); step(1); n.push(G.ents.filter(e => e.tag === id && !e.dead).length); } return n.join(); });
  // 보호막에 막힌 공격만 해도 외면하지 않고, 상대는 회복하지 않는다
  const T = await import('/src/game/tower.js'); reset(); s.lv = 99; M.calc(); s.tw.f = 94; s.tw.go = false; M.setAuto(true); T.startTrial(); const e = G.trial.boss; let skip = 0, t = 0; while (!G.trial.done && t < 60) { P0(); M.update(.05); t += .05; e.shield = e.maxhp; if (e.skip > G.time) skip += .05; } function P0() { G.p.hp = G.p.maxhp; } const hp = e.hp / e.maxhp; T.leaveTrial();
  return { n: out.length, bad, sh, su, tr: { t: Math.round(t), skip: Math.round(skip), hp } }; }, cls);
 verdict('무공 ' + cls, r.n >= 10 && !r.bad.length, { 수: r.n, 이상: r.bad }); const [a, b] = [r.sh.이어짐, r.sh.얇은것]; verdict('보호막 겹침', a[1] > a[0] && a[2] > a[1] * .98 && b[1] > b[0] * .98 && b[2] > b[1] * .98 && !r.sh.끝, r.sh); verdict('소환 거듭', r.su.join('/') === '1,1,1,1/2,2,2,2', r.su); verdict('보호막 상대', r.tr.t >= 59 && !r.tr.skip, r.tr); };
