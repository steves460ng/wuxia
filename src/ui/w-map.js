// 지도 창: 현재 지역, 천하
import { REGIONS, mapInfo, POSTN, DUNGEONS, DENS, DEEP, fitReg, setWorld } from '../data/world.js';
import { G, toast, emit } from '../core/g.js';
import { clamp, dist2, josa, fbm, fmt, esc } from '../core/util.js';
import { alive } from '../game/combat.js';
import { waypoints, fare } from '../game/track.js';
import { side, isFriendFac } from '../game/faction.js';
import { FAC } from '../data/factions.js';
import { goTo } from '../game/act.js';
import { prof } from '../game/prof.js';
import { setGoal, setAuto } from '../game/auto.js';
import { close, WIN, btn, ACT, push } from './windows.js';
import { sideTag, own, busy } from './w-common.js';
import { corpses } from '../game/save.js';
import { sfx } from '../core/audio.js';
import { go } from '../game/game.js';
import { DEEPLV } from '../data/rules.js';
const travel = r => Math.round((60 + (REGIONS[r] || DEEP).lv[0] ** 2 * 2.5) * G.d.price); // r이 8이면 천마 심마굴
const lk = (W, H, m) => {
  const D = (m.W + m.H) / Math.SQRT2,
    k = Math.min(W / D, H / (D * 0.7)) * 0.98;
  return {
    k,
    f: (x, z) => [W / 2 + ((x - m.W / 2 - (z - m.H / 2)) / Math.SQRT2) * k, H / 2 + ((x - m.W / 2 + (z - m.H / 2)) / Math.SQRT2) * k * 0.7],
    i: (X, Y) => {
      const a = ((X - W / 2) / k) * Math.SQRT2,
        b = ((Y - H / 2) / k / 0.7) * Math.SQRT2;
      return [(a + b) / 2 + m.W / 2, (b - a) / 2 + m.H / 2];
    },
  };
};
function drawLocal(c) {
  const m = G.map,
    r = c.getBoundingClientRect(),
    d = Math.min(2, devicePixelRatio || 1),
    W = r.width,
    H = r.height;
  c.width = W * d;
  c.height = H * d;
  const g = c.getContext('2d');
  g.fillStyle = '#12100c';
  g.fillRect(0, 0, c.width, c.height);
  const T = lk(W, H, m),
    k = T.k;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(k, k * 0.7);
  g.rotate(Math.PI / 4);
  g.translate(-m.W / 2, -m.H / 2);
  g.drawImage(m.canvas, 0, 0, m.W, m.H);
  g.restore();
  const dot = (x, z, rr, col) => {
      const [X, Y] = T.f(x, z);
      g.fillStyle = col;
      g.strokeStyle = '#000';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(X, Y, rr, 0, 7);
      g.fill();
      g.stroke();
    },
    LB = [],
    tx = (...a) => LB.push(a),
    put = (s, x, z, col, dy = -9, sz = 12.5) => {
      const [X, Y] = T.f(x, z);
      g.font = `700 ${sz}px 'Gowun Batang',serif`;
      g.textAlign = 'center';
      g.lineWidth = 3.5;
      g.strokeStyle = '#000d';
      g.lineJoin = 'round';
      const w = g.measureText(s).width / 2 + 3,
        XX = clamp(X, w, W - w);
      let yy = Y + dy,
        ok = 0;
      for (const o of [0, 26, -15, 41, -30, 56]) {
        const y = clamp(Y + dy + o, sz + 2, H - 4);
        if (!used.some(u => Math.abs(u[0] - XX) < u[2] + w - 4 && Math.abs(u[1] - y) < sz + 1)) {
          yy = y;
          ok = 1;
          break;
        }
      }
      if (!ok) return;
      used.push([XX, yy, w]);
      g.strokeText(s, XX, yy);
      g.fillStyle = col;
      g.fillText(s, XX, yy);
    },
    used = [];
  for (const e of G.ents)
    if (e.kind === 'mob' && alive(e) && (m.packs.length < 60 || e.rank === 2 || dist2(e.x, e.z, G.p.x, G.p.z) < 80))
      /* 넓은 맵에서 모두 찍으면 지도가 점으로 덮인다 */ dot(
        e.x,
        e.z,
        e.rank === 2 ? 5 : e.rank ? 3.4 : 2,
        e.friendly ? '#8f8' : e.rank === 2 ? '#f3f' : e.rank ? '#fa3' : '#f65',
      );
  for (const e of G.ents) if (e.kind === 'mob' && e.rank === 2 && alive(e)) tx(`${e.name} ${e.lv}`, e.x, e.z, '#ff9aff');
  const wp = waypoints();
  for (const w of wp) {
    const [X, Y] = T.f(w.x, w.z);
    g.strokeStyle = '#000';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(X, Y, 11, 0, 7);
    g.stroke();
    g.strokeStyle = '#7fe0ff';
    g.lineWidth = 2.5;
    g.stroke();
  }
  m.portals.forEach(q => {
    dot(q.x, q.z, 6, '#b080ff');
    tx(q.n || mapInfo(q.to).n, q.x, q.z, '#d8c0ff');
  });
  m.posts.forEach((P, i) => {
    const o = G.s.posts[m.reg][i].o;
    const [sn, sc] = side(o),
      [X, Y] = T.f(P.x, P.z);
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(X, Y + 3);
    g.lineTo(X, Y - 19);
    g.strokeStyle = '#000';
    g.lineWidth = 5;
    g.stroke();
    g.strokeStyle = '#e8d8b0';
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.moveTo(X + 1, Y - 19);
    g.lineTo(X + 17, Y - 13.5);
    g.lineTo(X + 1, Y - 8);
    g.closePath();
    g.fillStyle = sc;
    g.strokeStyle = '#000';
    g.lineWidth = 2;
    g.stroke();
    g.fill();
    used.push([X + 8, Y - 6, 10]);
    tx(`${POSTN[i]} · ${o === 'player' ? '' : FAC[o].n + ' '}${G.war?.i === i ? '쟁탈전' : sn}`, P.x, P.z, G.war?.i === i ? '#ff8a3a' : sc, 17, 13);
  });
  for (const e of G.ents)
    if (e.corpse) {
      dot(e.x, e.z, 6, '#ff9a88');
      tx(e.name, e.x, e.z, '#ffb8a8');
    }
  if (m.town) tx(REGIONS[m.reg].town, m.town.x, m.town.z, '#aaffb8', -4, 15);
  if (m.castle && m.type === 'field') tx(`${REGIONS[m.reg].castle} · ${FAC[G.s.castle[m.reg].o].n}`, m.castle.x, m.castle.z, '#ffd970', 0, 14);
  LB.sort((a, b) => (b[5] || 12.5) - (a[5] || 12.5)).forEach(a => put(...a));
  const [X, Y] = T.f(G.p.x, G.p.z);
  g.fillStyle = '#fff';
  g.strokeStyle = '#000';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(X, Y, 6, 0, 7);
  g.fill();
  g.stroke();
  g.strokeStyle = '#fff';
  g.beginPath();
  g.arc(X, Y, 11, 0, 7);
  g.stroke();
  c.onclick = e => {
    const b = c.getBoundingClientRect(),
      px = e.clientX - b.left,
      py = e.clientY - b.top,
      [x, z] = T.i(px, py),
      p = G.p;
    if (p.dead) return;
    const hit = (q, r) => {
        const [X, Y] = T.f(q.x, q.z);
        return Math.hypot(X - px, Y - py) < r;
      },
      w = wp
        .concat(wp.length ? [] : m.portals.map(q => ({ k: 'gate', x: q.x, z: q.z, n: q.n || mapInfo(q.to).n, q })))
        .filter(q => hit(q, 24))
        .sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z))[0];
    if (!w && (x < 0 || z < 0 || x >= m.W || z >= m.H)) return;
    const por = w?.q,
      pi = w?.k === 'post' ? w.i : -1,
      auto = G.auto,
      [X, Z] = por ? m.near(w.x, w.z + 2.4, 0.6) : w?.k === 'town' ? m.near(w.x, w.z + 5, 1) : w ? m.near(w.x, w.z, 1) : m.near(x, z, 1);
    const into = () => {
      goTo(por.x, por.z);
      if (p.cmd) p.cmd.portal = por;
    };
    const mv = fare(X, Z, por && into, { q: 'p', m: m.id, x: X, z: Z, n: w?.n || '지도에서 고른 곳' });
    if (pi >= 0) {
      const o = G.s.posts[m.reg][pi].o;
      if (o !== 'player' && isFriendFac(o)) toast(`${josa(FAC[o].n, '은/는')} 우호 세력이라 거점을 빼앗을 수 없습니다`, 'bad');
      else if (o === 'player') {
        if (prof().hold) {
          setGoal(pi);
          if (auto) toast('거점을 지킵니다', 'good');
        }
      } else {
        setGoal(pi);
        toast(auto ? '수비병을 쓰러뜨리고 깃발을 빼앗습니다' : '수비병을 모두 쓰러뜨린 뒤 깃발 옆에 서세요');
      }
    }
    const inT = m.town && dist2(X, Z, m.town.x, m.town.z) < m.town.r;
    if (mv && auto && (por || inT)) {
      setAuto(false);
    }
    if (mv && por) toast(`${josa(w.n, '으로/로')} 이동합니다`);
    close();
  };
}
let wmap;
function worldBg() {
  if (wmap) return wmap;
  const c = (wmap = document.createElement('canvas')),
    W = (c.width = 580),
    H = (c.height = 400),
    g = c.getContext('2d'),
    im = g.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const u = x / W,
        v = y / H,
        n = fbm(x / 60, y / 60, 5, 5),
        sea = u + v * 0.25 + (n - 0.5) * 0.35 > 1.02 || v + (n - 0.5) * 0.3 > 1.0,
        f = fbm(x / 14, y / 14, 9, 3),
        mt = n > 0.56 && f > 0.5,
        i = (y * W + x) * 4,
        k = 0.86 + f * 0.28;
      const q = sea ? [122, 146, 142] : mt ? [150, 126, 88] : [204, 180, 134];
      im.data[i] = q[0] * k;
      im.data[i + 1] = q[1] * k;
      im.data[i + 2] = q[2] * k;
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  g.strokeStyle = '#5a3a1c';
  g.setLineDash([6, 5]);
  g.lineWidth = 2;
  for (const [a, b] of [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [1, 2],
    [2, 5],
    [3, 5],
    [3, 7],
    [5, 6],
    [4, 3],
  ]) {
    const A = REGIONS[a].at,
      B = REGIONS[b].at;
    g.beginPath();
    g.moveTo(A[0] * W, A[1] * H);
    g.quadraticCurveTo(((A[0] + B[0]) / 2) * W + 14, ((A[1] + B[1]) / 2) * H - 14, B[0] * W, B[1] * H);
    g.stroke();
  }
  return c;
}
WIN.map = st => {
  const s = G.s,
    tab = st.tab || 'local',
    m = G.map;
  if (tab === 'local')
    return {
      h: '圖',
      t: m.n,
      tabs: [
        ['local', '현재 지역'],
        ['world', '천하'],
      ],
      tab,
      b: `<div class="wm lo"><canvas id="lmap"></canvas></div><p class="dim">${G.siege || G.trial ? '누른 곳으로 걸어갑니다.' : m.type === 'field' ? `<span style="color:#7fe0ff">◎</span> <b>이정표</b>로만 순간이동합니다. 부적을 한 장 씁니다(${s.bag.tele || 0}장 남음). 다른 곳을 누르면 화살표로 길을 알려 줍니다.` : '던전에서는 순간이동할 수 없습니다. 누른 곳까지 화살표로 길을 알려 줍니다.'} <span style="color:#f65">●</span> 가까운 적 <span style="color:#fa3">●</span> 가까운 정예 <span style="color:#f3f">●</span> 우두머리 <span style="color:#8f8">●</span> 우호 <span style="color:#b080ff">●</span> 출입구</p>${m.posts.length ? `<p class="dim">거점 ${sideTag('player')} ${sideTag('x')}(빼앗을 수 있음) <span style="color:#7dff8a">⚑ 우호</span>(빼앗을 수 없음)${s.posts[m.reg].every(p => isFriendFac(p.o)) ? '<br>이 지역에는 빼앗을 거점이 없습니다. 전송 술사에게 다른 지역으로 보내 달라고 하세요.' : ''}</p>` : ''}`,
      after: n => drawLocal(n.querySelector('#lmap')),
    };
  const sel = st.r ?? (m.D?.apart ? 8 : m.reg),
    R_ = REGIONS[sel],
    c = s.castle[sel],
    fit = fitReg(s.lv),
    shut = s.lv < DEEPLV,
    D = R_ ? [...DUNGEONS, ...DENS].filter(d => d.reg === sel && !d.apart) : [DEEP],
    cost = travel(sel);
  return {
    h: '圖',
    t: '천하 지도',
    cu: 1,
    tabs: st.npc
      ? null
      : [
          ['local', '현재 지역'],
          ['world', '천하'],
        ],
    tab,
    after: n => {
      const k = n.querySelector('#wmap'),
        b = worldBg();
      k.width = b.width;
      k.height = b.height;
      k.getContext('2d').drawImage(b, 0, 0);
    },
    b: `<div class="g2 wmg"><div class="wm"><canvas id="wmap"></canvas>${REGIONS.map((r, i) => `<button class="nd ${i === sel ? 'on' : ''} ${i === m.reg && !m.D?.apart ? 'cur' : ''} ${i === fit ? 'fit' : ''}" style="left:${r.at[0] * 100}%;top:${r.at[1] * 100}%;--fc:${FAC[s.castle[i].o].c[2]}" data-act="r" data-a="${i}">${r.town}<small>${r.lv[0]}~${r.lv[1]}</small></button>`).join('')}<button class="nd deep ${sel === 8 ? 'on' : ''} ${m.D?.apart ? 'cur' : ''}" data-act="r" data-a="8">심마굴<small>${shut ? `${DEEPLV}부터` : DEEP.lv.join('~')}</small></button></div><div>${R_ ? `<h3>${R_.n} <span class="dim">레벨 ${R_.lv[0]}~${R_.lv[1]}</span></h3>${sel === fit ? '<p class="good">지금 내 레벨에 맞는 지역입니다.</p>' : ''}<p>${R_.d}</p><div class="kv"><span>${R_.castle} 성주</span><b>${own(c.o)}</b>${POSTN.map((n, i) => `<span>${n} 거점</span><b>${own(s.posts[sel][i].o)} ${sideTag(s.posts[sel][i].o, sel)}</b>`).join('')}<span>토착 세력</span><b>${R_.loc.map(own).join(', ')}</b><span>침입 세력</span><b>${R_.dem.map(own).join(', ')}</b></div>${st.npc ? `<div class="row" style="margin-top:9px">${btn(`${R_.town} 이동 <span class="gd">${fmt(cost)}냥</span>`, 'tp', sel, 'pri', s.gold < cost)}</div>` : '<p class="dim">다른 지역으로는 마을의 <b>전송 술사</b>가 보내 줍니다.</p>'}` : `<h3>${DEEP.n} <span class="dim">레벨 ${DEEP.lv[0]}~${DEEP.lv[1]}</span></h3><p>어느 지역에도 없는 곳입니다. 지역의 레벨이 섞여도 이곳의 레벨은 늘 같습니다.</p>${shut ? `<p class="bad">레벨 ${DEEPLV}부터 들어갈 수 있습니다. 지금은 레벨 ${s.lv}입니다.</p>` : st.npc ? '<p class="dim">나오면 이 마을로 돌아옵니다.</p>' : '<p class="dim">마을의 <b>전송 술사</b>가 보내 줍니다.</p>'}`}${corpses
      .get()
      .filter(c => (mapInfo(c.map).apart ? 8 : mapInfo(c.map).reg) === sel)
      .map(c => `<p class="bad">${esc(c.name)}의 유해가 ${mapInfo(c.map).n}에 있습니다. <span class="dim">레벨 ${c.lv}</span></p>`)
      .join(
        '',
      )}<h3>던전</h3><div class="stack">${D.map(d => `<div class="li"><div class="m"><b style="color:${d.id[0] === 'm' ? '#ff8a78' : '#ffe2a0'}">${d.n}</b> ${s.clears[d.id] ? `<span class="good">정복 ${s.clears[d.id]}회</span>` : ''}<div>레벨 ${d.lv[0]}~${d.lv[1]} · ${d.id[0] === 'm' ? '마굴 2층' : '3층'} · ${d.d}</div></div>${st.npc ? btn(`입장<br><span class="gd">${fmt(cost)}냥</span>`, 'dg', d.id, 's', s.gold < cost || (d.apart && shut)) : ''}</div>`).join('')}</div></div></div>`,
  };
};
Object.assign(ACT, {
  'map.r': (r, st) => {
    st.r = +r;
  },
  'map.tp': r => {
    if (busy()) return;
    const c = travel(r);
    if (G.s.gold < c) return;
    G.s.gold -= c;
    close();
    sfx('port');
    emit('fade');
    go('r' + r, 'town');
    return false;
  },
  'map.dg': id => {
    if (busy()) return;
    const d = [...DUNGEONS, ...DENS].find(x => x.id === id),
      c = travel(d.apart ? 8 : d.reg);
    if (d.apart && G.s.lv < DEEPLV) return;
    const f = () => {
      if (G.s.gold < c) return;
      if (d.apart) setWorld(G.s.ord, (G.s.den = G.map.reg));
      G.s.gold -= c;
      close();
      sfx('port');
      emit('fade');
      go(id + '_0');
      return false;
    };
    if (d.lv[0] > G.s.lv + 6) {
      push('ask', { t: d.n, m: `권장 레벨 ${d.lv[0]}보다 많이 낮습니다. 그래도 들어갈까요?`, y: '들어간다', f });
      return false;
    }
    return f();
  },
});
