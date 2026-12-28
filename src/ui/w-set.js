// 설정 창, 단축키, 자동 사냥 설정 3칸
import { DEEPLV, pc, DEATHXP, POST, AUTOSAVE } from '../data/rules.js';
import { G, toast } from '../core/g.js';
import { touch } from './hud.js';
import { ACTS, keyName, changed, RESERVED, bind, resetKeys } from '../core/keys.js';
import { esc } from '../core/util.js';
import { btn, top, render, ACT, WIN, push, back } from './windows.js';
import { canFull, setFull } from './full.js';
import { save, exportCode } from '../game/save.js';
import { setVol } from '../core/audio.js';
import { busy, flagKey } from './w-common.js';
import { profI, PRI, RANGE, FLEE, WHEN, pickProf } from '../game/prof.js';
const HELP = `<p><a class="btn pri" href="manual/" target="_blank" rel="noopener">그림 설명서 열기</a></p><h3>기본</h3><p><b>전투</b>를 켜면 알아서 사냥하고 줍습니다. 나를 때린 적부터 상대하고, 켠 곳을 자리로 삼아 그 둘레를 걸어 다니며 보이는 적만 잡습니다. 버거운 정예와 우두머리의 무리는 건드리지 않습니다. 적이 많고 잡기 쉬운 자리를 직접 찾아보세요. 마을에서는 쓸 수 없고, 켠 채 돌아오면 꺼집니다. [전투] 옆의 <b>1·2·3</b>으로 사냥 설정을 바꾸고, 켜진 번호를 다시 누르면 내용을 고칩니다. 휴대폰은 왼쪽 조이스틱, PC는 방향키나 WASD로 움직입니다. 적을 누르면 공격, 사람을 누르면 대화합니다. 땅을 눌러 걷고 싶으면 설정의 [사냥·이동]에서 켜세요. 두 손가락이나 휠로 확대합니다.</p><h3>마을과 이동</h3><p>거래, 강화, 수리, 뽑기, 문파, 현상금, 공성전, 지역 이동은 모두 <b>마을 사람을 찾아가야</b> 합니다. 적은 마을에 들어오지 못합니다. 순간이동은 지도의 <span style="color:#7fe0ff">◎</span> 이정표(마을, 거점, 성, 던전 입구)로만 됩니다. 다른 지역과 던전, 레벨 ${DEEPLV}부터 열리는 천마 심마굴에는 마을의 전송 술사가 보내 줍니다.</p><h3>장비 승급과 강화</h3><p>장비에는 레벨이 없고, 능력치가 <b>내 레벨을 따라 함께 자랍니다.</b> 좋은 등급과 높은 강화는 끝까지 씁니다. 대장장이의 <b>승급</b>은 분류와 등급이 같은 +0 장비 둘을 합쳐 한 등급 위를 노리고, 실패해도 올리던 장비는 그대로입니다. <b>강화</b>는 안전 구간을 넘기면 실패할 때 장비가 사라집니다. 아까운 장비에는 <b>파멸 방지 부적</b>을 쓰세요. 적이 떨군 영석 조각을 모으면 <b>제작</b>에서 부적과 축복 주문서를 만듭니다. 높은 지역일수록 좋은 등급과 조각이 잘 나옵니다.</p><h3>무공</h3><p>[무공]에서 배우고 수련하고, <b>[초식]</b>에서 싸울 때 쓸 순서와 조건을 정하고 넣거나 뺍니다. 자동 사냥은 위에서부터 씁니다. 칸을 누르면 사용, 길게 누르면(PC는 마우스를 올리면) 설명이 뜹니다. 자동 사용은 그 설명의 버튼으로, PC는 오른쪽 클릭으로 켜고 끕니다. 약과 장비도 같은 방법으로 설명을 봅니다. PC 단축키는 설정의 [단축키]에서 보고 바꿉니다. 버튼이 번쩍이면 쓴 것이고, 붉게 흔들리면 아직 못 쓰는 것입니다. 내 세가의 무공은 레벨에 따라 익히고, 구파일방과 다른 세가의 무공은 공헌패로 평판을 쌓아 최대 세 곳까지 배웁니다. 적대 문파의 평판은 그만큼 떨어지고, 입문한 문파의 평판이 0보다 낮아지면 파문당해 무공을 잃습니다.</p><h3>천하비무대</h3><p>메뉴의 [비무]에서 우두머리와 1대1로 겨룹니다. 층이 끝없이 이어지고, 한 층을 이길 때마다 영구히 강해집니다. 져도 경험치를 잃지 않습니다.</p><h3>환골탈태</h3><p>레벨 99가 되면 메뉴의 [환생]에서 레벨 1로 다시 태어납니다. 지역의 레벨은 새 게임과 환생 때마다 섞이니, 지도의 [천하]에서 '적정'이라고 적힌 곳으로 가세요. 장비와 무공은 그대로 가지고 가고(장비 능력치는 레벨을 따라 다시 자랍니다) 몸은 영구히 강해지며, 문파나 세가 한 곳에 더 입문할 수 있습니다.</p><h3>죽음과 유해</h3><p>죽으면 그 인물이 사라지고, 죽은 자리에 유해가 남습니다. 다른 인물로 찾아가 누르면 장비(강화 유지)·비급·주문서·금화 일부를 거둡니다. 유해 위치는 천하 지도에 나옵니다. 영생모드 인물에게는 유해가 보이지 않습니다. 비무대에서는 져도 죽지 않습니다. </p><h3>영생모드</h3><p>인물을 만들 때 영생모드를 켜면 죽어도 마을이나 제자리에서 부활하고, 현재 레벨 경험치의 ${pc(DEATHXP)}만 잃습니다.</p><h3>평판과 우호</h3><p>평판은 문파 공헌패를 바쳐야만 오르고, 적을 쓰러뜨리면 그 세력의 평판이 떨어집니다. 이름이 <span class="good">초록색</span>인 이는 우호적이라 공격할 수 없고, 싸울 때 거들며 말을 걸면 거래하거나 동행을 부탁하고 공헌패를 바칠 수 있습니다. 하늘색은 우리 편입니다.</p><p>던전에서는 우호 문파의 <b>이탈자</b>도 덤빕니다. 쓰러뜨려도 그 문파의 평판은 떨어지지 않습니다.</p><h3>거점과 성</h3><p>지역마다 거점 셋과 성 하나가 있습니다. 거점은 수비병을 쓰러뜨리고 깃발 옆에 ${POST.hold}초 서 있으면 차지합니다. 수비를 끝까지 강화해도 돕지 않으면 빼앗길 때가 있고, <b>빼앗기면 강화 단계가 사라집니다.</b> 성은 마을의 공성 모집관에게 군량을 모아 주고 칩니다.</p>${flagKey()}<p>내 방파는 내 인물이 세운 방파이며, 이름은 [인물] 창에서 바꿉니다. 세가는 무공을 배운 집안이고, 세가가 차지한 거점은 우호 거점입니다.</p><h3>알림</h3><p class="dim">대화창의 강호인과 [강호 소식] 일부는 분위기를 위한 가상 인물입니다. 진행 상황은 이 브라우저에만 저장되니, 기기를 바꾸거나 방문 기록을 지우기 전에 저장 코드를 복사해 두세요.</p>`;
const tg = (k, n, d) =>
    `<label class="toggle"><span>${n}${d ? `<br><small class="dim">${d}</small>` : ''}</span><input type="checkbox" data-ch="t_" data-k="${k}" ${G.s.set[k] !== false && G.s.set[k] ? 'checked' : ''}></label>`,
  rg = (k, n, a, b, s) =>
    `<label class="toggle"><span>${n} <b id="v_${k}">${Math.round(G.s.set[k] * 100)}%</b></span><input type="range" min="${a}" max="${b}" step="${s}" value="${G.s.set[k]}" data-in="r_" data-k="${k}"></label>`;
// 단축키: 누르고 새 키를 누르면 바뀐다. 이미 쓰는 키면 서로 바꾼다
const PCKEY = !touch || matchMedia('(any-pointer:fine)').matches;
let wait = null;
const keyTab = () =>
  `<p class="dim">바꿀 칸을 누른 다음 새 키를 누르세요. 이미 쓰는 키를 고르면 두 기능의 키가 서로 바뀝니다. 이동은 WASD와 방향키로 정해져 있습니다.</p><div class="keyg">${ACTS.map(([a, n]) => `<div class="toggle"><span>${n}</span><button class="btn s ${wait === a ? 'pri' : ''}" data-act="kb" data-a="${a}" aria-label="${n} 단축키 ${esc(keyName(a))}">${wait === a ? '키 입력…' : esc(keyName(a))}</button></div>`).join('')}</div>${btn('기본 배치로 되돌리기', 'kr', '', '', !changed())}`;
export function keyWait(e) {
  if (!wait) return false;
  if (top()?.id !== 'set' || top().st.tab !== 'k') {
    wait = null;
    return false;
  }
  if (/^(Shift|Control|Alt|Meta)/.test(e.code)) return true;
  e.preventDefault();
  e.stopPropagation();
  const a = wait;
  if (e.code === 'Escape') {
    wait = null;
    render();
    return true;
  }
  if (!e.code || RESERVED.test(e.code)) {
    toast('이 키는 쓸 수 없습니다. 다른 키를 누르세요', 'bad');
    return true;
  }
  wait = null;
  const o = bind(a, e.code),
    nm = x => ACTS.find(q => q[0] === x)[1];
  toast(`${nm(a)}: ${keyName(a)}${o ? ` · ${nm(o)}: ${keyName(o)}` : ''}`, 'good');
  render();
  return true;
}
Object.assign(ACT, {
  'set.kb': a => {
    wait = wait === a ? null : a;
  },
  'set.kr': () => {
    wait = null;
    resetKeys();
    toast('기본 배치로 되돌렸습니다', 'good');
  },
});
WIN.set = st => {
  const tab = st.tab || 'g',
    S = G.s.set;
  return {
    h: '設',
    t: '설정',
    tabs: [['g', '사냥·이동'], ['v', '화면·소리'], ...(PCKEY ? [['k', '단축키']] : []), ['d', '저장'], ['h', '도움말']],
    tab,
    b:
      tab === 'k'
        ? keyTab(st)
        : tab === 'g'
          ? `<div class="toggle"><span>자동 사냥 설정<br><small class="dim">노릴 적, 회복, 위급할 때, 무공 조건</small></span>${btn('정하기', 'pf', '', 's pri')}</div>` +
            tg('autoRet', '자동 사냥 중 마을에 다녀오기', '회복약이 떨어지면 귀환 부적으로 가서 사고, 자리로 돌아옵니다') +
            tg('tapMove', touch ? '땅을 눌러 이동' : '땅을 클릭해 이동', touch ? '끄면 조이스틱으로만 걷습니다' : '끄면 WASD와 방향키로만 걷습니다') +
            tg('autoMend', '마을에서 자동 수리', '10 아래로 닳아도 다녀옵니다') +
            `<label class="toggle"><span>마을에서 자동 판매<br><small class="dim">가방이 가득 차도 다녀옵니다</small></span><select data-ch="sr">${[
              ['0', '사용 안 함'],
              ['1', '일반만'],
              ['2', '고급 이하'],
              ['3', '희귀 이하'],
            ]
              .map(o => `<option value="${o[0]}" ${S.sellR == o[0] ? 'selected' : ''}>${o[1]}</option>`)
              .join('')}</select></label>`
          : tab === 'v'
            ? `<div class="toggle"><span>그래픽 품질<br><small class="dim">느리면 낮추세요</small></span><div class="row">${['낮음', '중간', '높음'].map((n, i) => btn(n, 'q', i, 's' + (S.q === i ? ' pri' : ''))).join('')}</div></div>` +
              rg('vol', '효과음', 0, 1, 0.05) +
              rg('bgm', '배경음', 0, 1, 0.05) +
              tg('chat', '강호인 대화 표시') +
              (touch && canFull() ? tg('full', '시작할 때 전체 화면', '주소창을 숨깁니다. 메뉴의 [전체화면]으로도 바꿉니다') : '')
            : tab === 'd'
              ? `<p>${esc(G.s.name)} · ${Math.floor(G.s.t / 3600)}시간 ${Math.floor(G.s.t / 60) % 60}분 플레이. ${AUTOSAVE}초마다 자동 저장합니다.</p><div class="row">${btn('지금 저장', 'sv', '', 'pri')}${btn('저장 코드 복사', 'ex')}${btn('처음 화면으로', 'ti')}</div><p class="dim">저장 코드는 처음 화면의 [불러오기]에 붙여 넣으면 됩니다.</p>${st.code ? `<textarea rows="5" style="width:100%" readonly>${st.code}</textarea>` : ''}`
              : HELP,
  };
};
Object.assign(ACT, {
  'set.sr': v => {
    G.s.set.sellR = +v;
    save();
    return false;
  },
  'set.pf': () => {
    push('prof');
    return false;
  },
  'set.t_': (v, _, e) => {
    G.s.set[e.dataset.k] = v;
    if (e.dataset.k === 'full') setFull(v);
    return false;
  },
  'set.r_': (v, _, e) => {
    const k = e.dataset.k;
    G.s.set[k] = +v;
    document.querySelector('#v_' + k).textContent = Math.round(v * 100) + '%';
    setVol();
  },
  'set.q': n => {
    G.s.set.q = +n;
    G.gfx.quality(+n);
  },
  'set.sv': () => {
    save();
    toast('저장했습니다', 'good');
  },
  'set.ex': (_, st) => {
    st.code = exportCode();
    navigator.clipboard?.writeText(st.code).then(
      () => toast('저장 코드를 복사했습니다', 'good'),
      () => toast('아래 코드를 직접 복사하세요'),
    );
  },
  'set.ti': () => {
    if (busy()) return;
    save();
    location.reload();
    return false;
  },
});
// ── 자동 사냥 설정 ──
const sel = (k, v, o) =>
    `<select data-ch="s_" data-k="${k}">${Object.entries(o)
      .map(([a, n]) => `<option value="${a}" ${String(v) === a ? 'selected' : ''}>${n}</option>`)
      .join('')}</select>`,
  rowS = (n, k, v, o) => `<label class="toggle"><span>${n}</span>${sel(k, v, o)}</label>`;
WIN.prof = st => {
  const s = G.s,
    i = +(st.tab ?? profI()),
    f = s.prof[i];
  const ck = (k, n) => `<label class="toggle"><span>${n}</span><input type="checkbox" data-ch="c_" data-k="${k}" ${f[k] ? 'checked' : ''}></label>`,
    rn = (k, n, a) =>
      `<label class="toggle"><span>${n} <b id="p_${k}">${Math.round(f[k] * 100)}%</b></span><input type="range" min="${a}" max=".9" step=".05" value="${f[k]}" data-in="n_" data-k="${k}"></label>`;
  return {
    h: '自',
    t: '자동 사냥 설정',
    tabs: s.prof.map((x, k) => [String(k), String(k + 1)]),
    tab: String(i),
    b: `<p class="dim">세 칸을 마음대로 꾸며 두고, 사냥 화면의 1·2·3을 눌러 바꿉니다.</p>
<h3>노릴 적</h3>${rowS('먼저 칠 적', 'pri', f.pri, PRI)}${f.pri === 'strong' ? '<p class="dim">때리는 적이 있어도 우두머리, 정예 순으로 먼저 칩니다. 나보다 레벨이 높으면 먼저 덤비지 않습니다. <b>장비를 갖추고 동료를 구한 뒤</b>에 고르세요.</p>' : ''}
${rowS('탐색 거리', 'range', f.range, RANGE)}<p class="dim">전투를 켠 자리에서 얼마나 멀리까지 적을 찾을지 정합니다. 넓을수록 적을 많이 만나지만, 정예의 무리와 엮이기 쉽습니다.</p>
<h3>거점</h3>${ck('hold', '거점 지키기<br><small class="dim">켜면 내 거점 깃발 곁에서 다가오는 적만 싸웁니다. 끄면 거점은 신경 쓰지 않고 사냥만 합니다. 거점을 빼앗으려면 지도에서 거점을 고르세요</small>')}
<h3>회복</h3>${rn('pot', '회복약을 쓰는 생명력', 0)}${rn('mpot', '운기단을 쓰는 내력', 0)}${ck('buffPot', '경신단·용맹단 쓰기')}
<h3>위급할 때</h3>${rowS('위급하면', 'flee', f.flee, FLEE)}${f.flee === 'none' ? '' : rn('fleeAt', '위급으로 보는 생명력', 0.1)}
<h3>무공</h3><div class="toggle"><span>어떤 무공을 먼저, 언제 쓸지<br><small class="dim">조건은 ${i + 1}번 설정에만 적용됩니다</small></span>${btn('초식 정하기', 'sk_', i, 's')}</div>
<h3>저절로 바꾸기</h3>${rowS(`${i + 1}번으로 바꿀 때`, 'when', f.when, WHEN)}<p class="dim">상황을 고르면 그때만 이 설정을 쓰고, 끝나면 원래 번호로 돌아갑니다.</p>`,
    f:
      (i === s.ps ? '<span class="pity">지금 쓰는 설정입니다</span>' : btn(`${i + 1}번 쓰기`, 'use', i, 'pri')) +
      [0, 1, 2]
        .filter(k => k !== i)
        .map(k => btn(`${k + 1}번에서 복사`, 'copy', `${k}_${i}`))
        .join(''),
  };
};
const pcur = st => G.s.prof[+(st.tab ?? profI())],
  redo = () => {
    pickProf(G.p, 1);
    save();
  };
Object.assign(ACT, {
  'prof.s_': (v, st, e) => {
    pcur(st)[e.dataset.k] = v;
    redo();
  },
  'prof.c_': (v, st, e) => {
    pcur(st)[e.dataset.k] = v;
    redo();
    return false;
  },
  'prof.n_': (v, st, e) => {
    const k = e.dataset.k;
    pcur(st)[k] = +v;
    document.querySelector('#p_' + k).textContent = Math.round(v * 100) + '%';
  },
  'prof.sk_': (i, st) => {
    if (st.from) {
      back();
      top().st.p = +i;
      render(true);
    } else push('moves', { p: +i, from: 1 });
    return false;
  },
  'prof.use': i => {
    G.s.ps = +i;
    redo();
    toast(`${+i + 1}번 설정으로 사냥합니다`, 'good');
  },
  'prof.copy': x => {
    const [k, i] = x.split('_').map(Number),
      a = G.s.prof[k],
      b = G.s.prof[i];
    G.s.prof[i] = { ...a, when: b.when, sk: { ...a.sk } };
    redo();
    toast(`${k + 1}번 설정을 복사했습니다`, 'good');
  },
});
