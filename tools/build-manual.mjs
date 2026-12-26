// 플레이 설명서(manual/index.html)를 게임 데이터에서 만든다. 사용: node tools/build-manual.mjs [--check]
import { writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { DEEPLV, AWAY, DEATHXP, STOREMAX, FUSE, SYNTH, pc } from '../src/data/rules.js';
import { REGIONS, DUNGEONS, DENS, NPCS, QUESTS, BASE, nth, hold } from '../src/data/world.js';
import { FACTIONS, FAC, SPECIES, ATT, isDemon, RIVAL } from '../src/data/factions.js';
import { CLASSES, STATS, SK, SECT_REQ, SECTS, HOUSE, taught, tierOf, EL, modText, MAX_SK } from '../src/data/skills.js';
import { skGlyph, stGlyph } from '../src/ui/glyph.js';
import { ACTS, keyName } from '../src/core/keys.js';
import { ST, RAR, GACHA, FORMS, PETS, PITY, enhChance, MAX_ENH } from '../src/data/items.js';
const root = new URL('../', import.meta.url);
const traits = [...readFileSync(new URL('src/game/tower.js', root), 'utf8').matchAll(/h: '(.)', n: '([^']+)', d: '([^']+)', c: '([^']+)'/g)].map(m => m.slice(1).map((x, i) => i === 2 ? x.replace(/\d+% /, '크게 ') : x));
const F = n => n.toLocaleString('ko-KR'), have = new Set(readdirSync(new URL('manual/img', root))), size = f => { const b = readFileSync(new URL('manual/img/' + f, root)); return b.toString('latin1', 12, 16) === 'VP8 ' ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : (() => { throw Error('크기를 읽을 수 없는 그림: ' + f); })(); };
const img = (n, alt, c = '') => { const f = n + '.webp'; if (!have.has(f)) throw Error('그림 없음: ' + f); const [w, h] = size(f); return `<img src="img/${f}" width="${w}" height="${h}" alt="${alt}" loading="lazy"${c ? ` class="${c}"` : ''}>`; };
const wide = (n, cap) => `<figure class="wide">${img(n, cap)}<figcaption>${cap}</figcaption></figure>`;
const shots = (...a) => `<div class="shots">${a.map(([n, cap]) => `<figure>${img(n, cap)}<figcaption>${cap}</figcaption></figure>`).join('')}</div>`;
const tbl = (h, r) => `<div class="tb"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x => `<tr>${x.map((y, i) => `<td data-h="${h[i]}">${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const kv = a => `<dl>${a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const ul = (...a) => `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>`, ol = (...a) => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`, tip = x => `<p class="tip">${x}</p>`;
const fac = f => `<span class="fc${isDemon(f) ? ' dm' : ''}">${FAC[f].n}</span>`, facs = a => a.map(fac).join(' ');
const T = { hit: '단일 근접', cone: '전방 부채꼴', buff: '강화', dash: '돌진', nova: '주위 광역', aoe: '지정 광역', passive: '상시', proj: '투사체', chain: '연쇄', blink: '이동', heal: '치유', summon: '소환' };
// 밸런스를 맞추느라 자주 바뀌는 수치는 설명서에 적지 않는다. 이름만 남긴다
const names = m => modText(m).split(', ').filter(x => !/ -[\d.]/.test(x)).map(x => x.replace(/ \+[\d.]+%?/g, '')).join(', ');
function skill(k, out) {
  const a = [T[k.t], STATS[k.st][0], out ? `평판 ${F(SECT_REQ[tierOf(k)])}` : `레벨 ${k.req}`], up = k.mods ? names(k.mods) : '';
  const c = (EL[k.el] || ['#e8dcb8', '#8a7a5a']); return `<li><span class="hj" style="--e1:${c[0]};--a:${c[0]};--b:${c[1]}">${skGlyph(k.id)}</span><div><b>${k.n}</b><small>${a.join(' · ')}</small><p>${k.d}</p>${up ? `<em>오르는 능력: ${up}</em>` : ''}</div></li>`;
}
const skills = (f, out) => `<ul class="sk">${(out ? taught(f) : Object.values(SK).filter(k => k.own === f)).map(k => skill(k, out)).join('')}</ul>`;
const boss = f => Object.values(SPECIES).filter(s => s.fac === f && s.rank === 2).map(s => s.n), fold = (t, b, o) => `<details${o ? ' open' : ''}><summary>${t}</summary>${b}</details>`;
const where = f => REGIONS.filter(r => r.loc.includes(f) || r.dem.includes(f)).map(r => r.n), rate = (g, i) => g.w[i] ? (g.w[i] / g.w.reduce((a, b) => a + b, 0) * 100).toFixed(2).replace(/\.?0+$/, '') + '%' : '-';
const lv = d => `${d.lv[0]}~${d.lv[1]}`;
const NPCD = { potion: '회복약, 강화 단약, 이동 부적', gear: '무기, 방어구, 장신구. 시간이 지나면 새 물건이 들어옵니다', smith: '강화 주문서, 장비 강화와 승급, 제작, 수리와 벼림', store: `물건 보관 ${STOREMAX}칸. 마을에서만 쓸 수 있습니다. 인물마다 따로 쓰고, 영생모드 인물끼리는 함께 씁니다`, tele: '다른 지역이나 던전으로 이동. 천마 심마굴은 이 사람만 보내 줍니다', envoy: '문파와 세가의 평판 올리기, 무공 전수', gacha: '장비·화신·영물 뽑기', merc: '한동안 함께 싸우는 용병. 최대 두 명. 같은 지역의 던전에는 따라오고, 공성전과 비무대에는 함께 가지 않습니다', siege: '군량창고, 공성전 신청', bounty: '반복 의뢰', inn: '휴식, 잃은 경험치 되찾기, 능력치 초기화' };
const HUD = [[27, 5, '인물 정보', '레벨, 생명력(빨강), 내력(파랑), 전투력. 아래 칸은 금화와 원보입니다.'], [83, 7, '작은 지도', '누르면 전체 지도가 열립니다. 빨강은 적, 초록은 우호, 분홍은 우두머리입니다.'], [91, 19, '메뉴', '가방, 무공, 지도처럼 들고 다니는 창이 여기에 있습니다. 상점, 강화, 뽑기는 마을 사람을 찾아가세요. 빨간 점은 할 일이 있다는 뜻입니다.'], [50, 22, '대상 정보', '지금 노리는 적의 이름, 레벨, 남은 생명력입니다.'], [14, 31, '임무 서랍', '손잡이를 누르거나 오른쪽으로 밀면 나옵니다. 임무를 누르면 할 일이 있는 곳을 화살표로 안내합니다. 보상을 받을 수 있으면 손잡이가 금빛으로, 쟁탈전이나 장비 알림이 있으면 빨간 점으로 알려 줍니다.'], [14, 40, '소식 서랍', '전리품, 도감, 강호 소식이 여기에 쌓입니다.'], [86, 72, '무공 서랍', '무공 칸과 회복약, 내력약이 들어 있습니다. 누르면 사용, 길게 누르면 설명이 뜨고 자동 사용을 켜고 끌 수 있습니다. 테두리가 밝으면 자동 사용 중입니다. 서랍을 닫아 두어도 자동 사냥은 무공과 약을 씁니다.'], [15, 75, '부적', '왼쪽은 순간이동, 오른쪽은 마을 귀환입니다.'], [19, 88, '조이스틱', '밀면 그쪽으로 걷습니다.'], [77, 81, '자동 사냥 설정', '번호를 누르면 그 설정으로 바뀝니다. 켜진 번호를 다시 누르면 내용을 고칩니다.'], [86, 91, '전투', '켜면 알아서 사냥하고 줍습니다. 직접 싸우고 싶을 때는 적을 누르세요.']];
// 물건 설명에서도 회복량과 시간은 뺀다. 게임에서 물건을 누르면 나온다
const USE = { hp1: '생명력을 조금 회복한다', hp2: '생명력을 회복한다', hp3: '생명력을 많이 회복한다', mp1: '내력을 회복한다', haste: '한동안 이동·공격속도 증가', brave: '한동안 공격력·공격속도 증가', shard: '모으면 대장장이가 영석으로 만들어 준다. 높은 지역의 적일수록 많이 떨군다', herb: '문파 연락관에게 바쳐 평판을 얻는다. 적대 문파의 평판은 그만큼 떨어진다' }, use = (k, s) => USE[k] || s.d;
const S = [];
const sec = (id, t, b) => S.push({ id, t, b });
sec('start', '시작하기', `${wide('cover', '처음 화면. 인물은 셋까지 만들 수 있습니다')}
${ol('빈 자리를 눌러 <b>세가</b>를 고릅니다. 세가가 곧 직업입니다. 처음이라면 튼튼한 하북팽가나 만능인 남궁세가가 편합니다.', '이름과 성별, <b>방파 이름</b>을 정합니다. 방파 이름을 비워 두면 인물 이름이 그대로 방파 이름이 됩니다. 죽어도 다시 살아나고 싶다면 <b>영생모드</b>를 켭니다.', '[강호 출도]를 누르면 시작합니다. 시작하는 마을은 <b>새 게임마다 다릅니다.</b> 마을 밖으로 나가 <b>[전투]</b>를 켜면 알아서 사냥합니다.', '[임무]를 따라가면 강화, 뽑기, 문파, 거점, 공성전을 차례로 배웁니다.')}
${tip('저장은 자동이지만 <b>이 브라우저에만</b> 남습니다. 기기를 바꾸거나 방문 기록을 지우기 전에 <a href="#save">저장 코드</a>를 복사해 두세요.')}`);
sec('hard', '죽음과 영생모드', `<p>천하쟁패에서는 <b>죽으면 끝입니다.</b> 인물이 사라지고 그 자리에 유해가 남습니다. 다른 게임에서 하드모드라고 부르는 방식이 여기서는 기본입니다. 공성전에서 죽어도 마찬가지이며, 비무대에서는 져도 죽지 않습니다.</p>
<h3>영생모드</h3>
<p>죽음이 부담스럽다면 인물을 만들 때 <b>영생모드</b>를 켜세요. 나중에 바꿀 수는 없습니다. 영생모드 인물은 이름 앞에 <b>영생</b>이라고 표시됩니다.</p>
${ul('죽으면 마을에서, 또는 원보 20으로 제자리에서 <b>부활합니다.</b>', `현재 레벨 경험치의 ${pc(DEATHXP)}를 잃습니다. 객잔에서 금화로 되찾을 수 있습니다.`, '공성전에서 죽으면 잃는 것 없이 전장으로 돌아갑니다.', '창고를 다른 영생모드 인물과 함께 씁니다.', '영생모드가 아닌 인물이 남긴 유해는 보이지 않고 유품도 거둘 수 없습니다.')}
${shots(['u_create', '영생모드는 이름 아래에서 켭니다'], ['u_perish', '쓰러지면 나오는 화면'], ['u_corpse', '죽은 자리에 남은 유해'], ['u_relic', '유해를 눌러 유품을 거둡니다'])}
<h3>유해에 남는 것</h3>
${ul('<b>무기</b>는 반드시 남습니다.', '입고 있던 나머지 장비는 하나마다 절반의 확률로 남습니다.', '가방과 창고의 영웅 등급 이상, 또는 +7 이상 장비는 하나마다 34% 확률로 남습니다. 장비는 모두 합쳐 8개까지입니다.', '장비의 <b>강화 수치와 옵션은 그대로</b>입니다.', '무공 비급, 강화 주문서, 파멸 방지 부적, 영석과 영석 조각, 문파 공헌패는 절반이 남습니다. 살아서 올린 레벨 10마다 비급이 한 권씩 더해집니다.', '금화는 30%가 남습니다.')}
<h3>유품 거두기</h3>
${ol('메뉴의 천하 지도에서 유해가 있는 곳을 확인합니다.', '그곳에 찾아갑니다. 영생모드 인물에게는 유해가 보이지 않으니, 영생모드가 아닌 인물로 가야 합니다.', '붉은 이름의 유해를 누르고 [유품 거두기]를 누릅니다. 가방이 가득 차면 못 담은 장비는 유해에 남습니다.')}
<p>유해는 최근 10구까지 남고, 시간이 지나도 사라지지 않습니다. 다른 세가의 무기는 착용할 수 없으니, 무기까지 물려받으려면 같은 세가로 시작하세요.</p>
<h3>오래 살아남기</h3>
${ul('자동 사냥 설정의 <b>위급하면</b>이 처음부터 [마을에서 회복하고 돌아온다]로 되어 있습니다. 위험해지면 귀환 부적으로 빠져나왔다가, 회복하면 있던 자리로 돌아갑니다. 5분 안에 세 번 쫓겨 오면 돌아가지 않고 자동 사냥을 멈춥니다. [전투]를 껐을 때는 작동하지 않습니다.', '귀환 부적과 순간이동 부적을 늘 넉넉히 들고 다니세요. 귀환 부적이 없으면 위급할 때 빠져나오지 못합니다. 자동 사냥 중 마을에 들를 때는 귀환 부적을 3장까지 채웁니다.', '자동 사냥은 레벨이 비슷한 우두머리 곁을 피합니다. 우두머리는 준비를 마치고 직접 도전하세요.', '새 지역에는 그 지역의 시작 레벨보다 두세 단계 높을 때 들어가면 안전합니다.', '공성전은 죽으면 끝이니 용병 부대를 넉넉히 데려가고, 위험하면 전황판의 <b>[퇴각]</b>을 누르세요. 자동 귀환은 공성전에서 작동하지 않습니다.')}`);
sec('screen', '화면 보는 법', `<div class="hud"><div class="hp">${img('u_hud', '사냥 중인 게임 화면')}${HUD.map(([x, y], i) => `<i style="left:${x}%;top:${y}%">${i + 1}</i>`).join('')}</div><ol class="hl">${HUD.map(h => `<li><b>${h[2]}</b> ${h[3]}</li>`).join('')}</ol></div>
${shots(['u_dock', '임무 서랍과 무공 서랍을 연 모습'])}${ul('서랍은 휴대폰과 태블릿에만 있습니다. 손잡이를 누르거나 밀어서 여닫고, 연 상태는 다음에도 그대로입니다.', '작은 화면에서는 한쪽을 열면 다른 쪽이 닫힙니다.', '휴대폰에서는 게임을 시작할 때 전체 화면이 되어 주소창이 사라집니다. 메뉴의 <b>[전체화면]</b>이나 설정의 화면·소리에서 바꿀 수 있습니다. 전체 화면을 지원하지 않는 브라우저(아이폰 사파리 등)에서는 홈 화면에 추가해서 실행하면 됩니다.')}
<h3>순간이동 부적과 길 안내</h3>${shots(['u_track', '임무를 누르면 뜨는 화살표와 추적 중지'])}${ul('순간이동은 지도에 하늘색 고리로 표시된 <b>이정표</b>로만 됩니다. 마을, 거점 셋, 성, 던전 입구가 이정표입니다. 한 번에 <b>순간이동 부적 한 장</b>이 듭니다.', '임무나 현상금을 누르거나, 지도에서 이정표가 아닌 곳을 누르거나, 부적이 없으면 캐릭터 둘레에 <b>노란 화살표</b>가 뜹니다. 화살표는 길을 따라 방향을 알려 주고, 아래 숫자는 남은 거리입니다.', '던전 안에서는 순간이동할 이정표가 없습니다. 계단까지 화살표를 따라 걸어갑니다.', '지역이 넓어 마을에서 거점까지 걸으면 시간이 꽤 걸립니다. 지도에는 <b>우두머리</b>와 <b>가까운 적</b>만 점으로 나오고, 마을에서 멀수록 적의 레벨이 높아집니다.', '왼쪽 위의 <b>[추적 중지]</b>를 누르면 화살표가 사라집니다. 고른 곳에 닿아도 사라집니다.', '다른 지역으로는 마을의 <b>전송 술사</b>가 금화를 받고 보내 줍니다.')}
<h3>마을에서 하는 일</h3>${ul('사고팔기, 강화, 수리와 벼림, 뽑기, 문파 무공, 현상금, 공성전, 창고는 모두 <b>마을 사람을 찾아가야</b> 합니다. 메뉴에는 없습니다.', '창을 연 채 마을을 벗어나면 창이 닫힙니다.', '마을은 <b>안전지대</b>입니다. 적은 마을에 들어오지 못하고, 쫓아오다가도 돌아갑니다. 마을 안에서는 밖에 있는 적을 때릴 수도 없습니다. 다만 밖에서 걸린 <b>독, 화상, 출혈은 풀릴 때까지 이어지고</b>, 그동안은 마을에서도 빨리 회복되지 않습니다.', '<b>사천당가와 배교의 궁수·암기꾼, 뱀과 독충</b>에게 맞으면 중독될 수 있습니다. 생명력이 조금씩 줄어들고, 나보다 레벨이 높은 적이나 정예의 독은 더 아픕니다. 걸리면 생명력 막대 아래에 독 그림과 남은 시간이 뜹니다.', '강화나 뽑기 임무를 누르면 마을까지 안내하고, 마을 안에서 다시 누르면 그 사람에게 걸어가 말을 겁니다.')}
<h3>절전 화면</h3><p>메뉴의 <b>[절전]</b>을 누르면 화면이 까맣게 바뀌고 시각, 레벨, 경험치, 생명력, 자동 사냥이 켜져 있는지만 나옵니다. 사냥과 소리는 그대로 이어집니다. 화면을 두 번 잇달아 누르거나 아무 키나 누르면 돌아오고, 쓰러지거나 답해야 할 창이 뜨면 저절로 풀립니다.</p>
<p>절전 화면이 떠 있는 동안은 휴대폰 화면이 저절로 꺼지지 않게 합니다. 휴대폰의 절전 기능이 켜져 있거나 오래된 브라우저에서는 되지 않을 수 있습니다. 그때는 안내 글이 나오니 휴대폰 설정에서 화면 자동 꺼짐 시간을 늘리세요.</p>
<p>검은 점이 빛을 내지 않는 올레드(OLED) 화면에서 배터리를 아낍니다. 엘시디(LCD) 화면에서는 아끼는 양이 적으니 밝기도 함께 낮추세요.</p>
${shots(['u_menu', '메뉴를 펼친 모습'], ['u_lmap', '지도. 하늘색 고리가 이정표입니다'])}
<h3>이름 색</h3>${ul('<b>흰색</b> 보통 적. 공격할 수 있습니다.', '<b>◆</b>가 붙으면 정예, <b>❖</b>가 붙으면 우두머리입니다.', '<b class="g">초록색</b>은 우호적인 강호인입니다. 공격할 수 없고 싸울 때 거듭니다.', '<b class="s">하늘색</b>은 우리 편입니다.')}`);
sec('control', '조작과 단축키', `${tbl(['', '휴대폰', 'PC'], [['이동', '왼쪽 조이스틱', 'WASD, 방향키'], ['땅을 눌러 이동', '설정에서 켜면', '설정에서 켜면'], ['공격·대화', '대상 누르기', '대상 클릭, 스페이스'], ['자동 사냥', '[전투]', `${keyName('auto')} (숫자 1 왼쪽)`], ['자동 사냥 설정', '1·2·3 누르기', '숫자 1·2·3'], ['무공', '칸 누르기', '숫자 4~9, 0, -'], ['설명 보기', '무공·약·장비 길게 누르기', '마우스 올리기'], ['무공 자동 사용', '길게 눌러 나온 설명의 버튼', '칸 오른쪽 클릭'], ['먼 곳으로 이동', '지도에서 누르기', '지도에서 클릭'], ['확대·축소', '두 손가락', '마우스 휠']])}
${tip('버튼이 <b>번쩍이면</b> 쓴 것이고, <b>붉게 흔들리면</b> 아직 쓸 수 없는 것입니다. 무공과 약의 이름은 머리 위에도 뜹니다. 지도로 순간이동할 때 맞고 있으면 기를 모으느라 잠시 뒤에 떠납니다.')}
<h3>PC 단축키</h3><p class="keys">${[...ACTS.filter(a => !/^s\d/.test(a[0])).map(a => [keyName(a[0]), a[1]]), ['4~9, 0, -', '무공 1~8번 칸'], ['Esc', '창 닫기']].map(([k, v]) => `<span><kbd>${k}</kbd>${v}</span>`).join('')}</p><p>설정의 <b>[단축키]</b>에서 원하는 키로 바꿀 수 있습니다.</p>
<h3>소모품</h3><ul class="sk">${Object.entries(ST).map(([k, t]) => `<li><span class="hj" style="--e1:${t.c};--a:${t.c};--b:${t.c}">${stGlyph(k)}</span><div><b>${t.n}</b><p>${use(k, t)}</p></div></li>`).join('')}</ul>`);
sec('auto', '자동 사냥과 자리 비움', `<p>[전투]를 켜면 적을 찾아 싸우고, 무공과 회복약을 쓰고, 전리품을 줍습니다. <b>[전투]를 켠 곳이 사냥 자리</b>가 되어, 그 둘레를 걸어 다니며 보이는 적만 잡습니다. 여럿이 덤비면 <b>나를 때린 적</b>부터 상대합니다.</p>
<h3>좋은 자리 찾기</h3>${ul(`같은 지역이라도 자리마다 적의 수와 레벨, 세력이 다릅니다. 적은 쓰러지고 얼마쯤 지나면 그 자리에 다시 나타납니다. 무리가 하나뿐인 곳에서는 기다리는 때가 생기니, 두셋 모인 곳을 고르세요.`, '자리를 옮기려면 직접 걷거나 지도로 이동한 뒤 [전투]를 켜세요. 자동 중에 조이스틱으로 움직여도 멈춘 곳이 새 자리가 됩니다.', '순간이동은 <b>위급해서 피했거나 마을에 다녀온 뒤 자리로 돌아올 때</b>만 합니다.', '<b>마을에서는 자동 사냥을 쓸 수 없습니다.</b> 누르면 가까운 사냥터를 화살표로 알려 줍니다. 켠 채 마을에 돌아오면 저절로 꺼지고, 위급하거나 회복약을 사러 다녀올 때만 켜진 채로 자리에 돌아갑니다.', `한참 동안 잡을 적이 없으면, 가까운 무리까지 걸어가 새로 자리를 잡습니다.`)}
${shots(['u_prof', '자동 사냥 설정'], ['u_set', '설정 → 사냥·이동'])}
<h3>설정 칸 셋</h3><p>[전투] 옆의 <b>1·2·3</b>(PC는 숫자 1·2·3)에 사냥 방식을 저마다 꾸며 두고 눌러서 바꿉니다. 용도는 마음대로 정하면 됩니다. 켜진 번호를 다시 누르면 내용을 고칩니다. 처음에는 세 칸이 모두 같습니다.</p>
${kv([['먼저 칠 적', '나를 때린 적, 가까운 적, 생명력이 적은 적, 정예·우두머리 가운데 고릅니다. 덤벼든 적이 있으면 그 안에서 고릅니다. <b>정예·우두머리부터</b>를 고르면 때리는 적이 있어도 눈에 보이는 그 적부터 칩니다. 다만 나보다 레벨이 꽤 높으면 먼저 덤비지 않습니다.'], ['위급하면', '계속 싸우거나, 순간이동으로 피하거나, 마을로 귀환합니다. 위급으로 볼 생명력도 정합니다.'], ['무공의 순서와 조건', '[초식 정하기]를 누르면 [초식] 창이 열립니다. 무공마다 언제나, 적 둘 이상, 적 셋 이상, 정예·우두머리에게, 내 생명력 50% 아래, 쓰지 않음 가운데 고릅니다. 광역 무공을 적 셋 이상으로 두면 내력을 아낍니다.'], ['저절로 바꾸기', '원하면 상황을 골라 그때만 이 번호를 쓰게 합니다. 적 셋 이상이 덤빌 때, 정예·우두머리와 싸울 때, 생명력이 50% 아래일 때, 던전, 공성전과 비무대가 있습니다. 처음에는 꺼져 있습니다.']])}
<h3>회복과 판매</h3>
${kv([['회복약을 쓰는 생명력', '이 비율 아래로 내려가면 회복약을 씁니다. 어려운 곳에서는 높이세요.'], ['거점 지키기', '내 거점 곁에 머물며 다가오는 적만 싸웁니다. 거점을 빼앗기면 되찾습니다(강화는 처음부터 다시 해야 합니다). 깃발 곁에서 전투를 켜거나, 지도에서 거점을 고르거나, 거점을 빼앗았을 때 지키기 시작합니다. 끄면 평소에는 사냥만 하고, 지도에서 고른 거점을 빼앗았을 때도 곧 사냥하러 떠납니다.'], ['자동 사냥 중 마을에 다녀오기', '회복약이 떨어지면 귀환 부적으로 마을에 가서 사고, 사냥하던 자리로 돌아옵니다. 귀환 부적이 있어야 합니다. 설정의 [사냥·이동]에서 끌 수 있습니다.'], ['마을에서 자동 수리', '장비가 많이 닳아도 마을에 다녀옵니다.'], ['마을에서 자동 판매', '고른 등급 이하의 장비를 마을에 들를 때 한꺼번에 팝니다. 가방이 가득 차도 다녀옵니다. 끄면 가득 찬 뒤로는 낮은 장비부터 버립니다.']])}
<h3>자리 비움</h3><p>게임을 닫거나 다른 앱에 다녀와도 ${AWAY.min}분 넘게 비웠다면 보상을 받습니다. 최대 ${AWAY.max / 60}시간까지 쌓입니다. 비운 사이에는 죽지 않습니다.</p>`);
sec('grow', '성장', `${shots(['u_char', '인물 창. 능력치와 전투 능력'], ['u_skill', '무공 창. 배우고 수련합니다'], ['u_moves', '초식 창. 싸울 때 쓸 순서와 조건'], ['u_skv', '무공을 눌러 자세히 보기'])}
<h3>능력치</h3><p>레벨이 오를 때마다 점수를 받습니다. [추천대로 분배]를 쓰면 세가에 맞게 나눠 줍니다.</p>
${tbl(['능력치', '하는 일'], Object.values(STATS).map(s => [`<b>${s[0]}</b>`, s[1]]))}
<h3>초식</h3>${ul('메뉴의 <b>[초식]</b>에서 싸울 때 쓸 무공을 단축 칸 여덟 개에 넣고 순서와 조건을 한꺼번에 정합니다.', '자동 사냥은 이 칸의 무공만, <b>위에서부터</b> 씁니다. ▲▼로 순서를 바꾸세요.', '[빼기]로 빼고, 빈 칸의 [＋ 무공 넣기]로 채웁니다. 여덟 칸이 차면 새로 배운 무공은 들어가지 않으니 바꿀 칸을 골라 주세요.', '조건은 자동 사냥 설정 1·2·3마다 따로 정합니다. 칸과 순서는 셋이 함께 씁니다. 노릴 적과 회복은 [자동 사냥 설정]에서 정합니다.')}
<h3>무공 성취</h3>
${ul('무공은 쓸수록 숙련되고, 무공 점수로도 올립니다. 점수는 레벨업과 <b>무공 비급</b>으로 얻습니다.', `무공마다 <b>결정 능력치</b>가 하나 있습니다. 최대 성취는 그 능력치를 5로 나눈 값이고, ${MAX_SK}성이 끝입니다.`, '결정 능력치가 높으면 위력도 함께 오릅니다.')}
${tip('다른 문파나 세가의 무공을 고를 때는 내가 많이 올린 능력치를 쓰는 곳을 고르세요. 그래야 성취를 끝까지 올릴 수 있습니다.')}`);
sec('class', '다섯 세가', `<p>무공의 위력은 성취와 결정 능력치가 높을수록 오릅니다. 지금의 위력, 내력, 재사용 시간은 게임에서 무공을 누르면 나옵니다.</p>
${Object.entries(CLASSES).map(([id, c]) => `<article id="c-${id}"><h3>${c.n} <small>${c.job}</small></h3>${img('k_' + id, c.n + '의 무공')}<p>${c.d}</p><p class="st">${Object.entries(c.base).map(([k, v]) => `<span${k === c.main ? ' class="on"' : ''}>${STATS[k][0]} ${v}</span>`).join('')}</p>${fold(`${c.n} 무공 ${Object.values(SK).filter(k => k.own === id).length}종`, skills(id))}</article>`).join('')}`);
sec('sect', '문파와 다른 세가의 무공', `<p>내 세가의 무공 말고도 구파일방과 다른 세가를 합쳐 <b>세 곳</b>까지 무공을 더 배울 수 있습니다. 환골탈태하면 네 곳으로 늘어납니다. 세가마다 여섯 가지를 가르치고, 나머지는 그 세가의 인물만 씁니다.</p>
${shots(['u_sect', '문파 창. 평판을 한눈에 봅니다'], ['u_sect1', '문파를 누르면 전수 무공이 나옵니다'])}
${ol('<b>문파 공헌패</b>를 모읍니다. 사대마교 적이 떨어뜨리고, 현상금·거점·공성전 보상으로도 받습니다.', '마을의 문파 연락관에게 공헌패를 바치면 평판이 오릅니다. 위엄이 높으면 더 오릅니다. <b>적대 문파의 평판은 오른 만큼 떨어집니다.</b>', `평판 ${SECT_REQ[0]}부터 첫 무공을 배웁니다. 앞 단계를 익혀야 다음 단계를 배우고, 금화도 듭니다.`, '배운 무공은 자동으로 빈 단축 칸에 들어갑니다. 칸이 차 있으면 메뉴의 [초식]에서 바꿉니다.')}
${tbl(['단계', '필요 평판'], SECT_REQ.map((r, i) => [`${i + 1}단계`, F(r)]))}
${tbl(['적대하는 둘', ''], [...new Set([...SECTS, ...Object.keys(HOUSE)].map(f => [f, RIVAL[f]].sort().join()))].map(x => x.split(',').map(f => FAC[f].n)))}
<p>입문한 문파의 평판이 <b>0보다 낮아지면 파문</b>당합니다. 배운 무공과 성취를 모두 잃고 자리가 빕니다. 내가 하는 일로 파문당하게 될 때는 잃을 무공을 보여 주고 먼저 묻습니다. 평판을 다시 올리면 새로 입문할 수 있지만 무공은 1성부터 시작합니다. 내 세가의 무공은 잃지 않습니다.</p>
<p>내 세가와 적대하는 문파나 세가의 무공도 배울 수 있습니다. 그 대신 <b>내 세가와 멀어집니다.</b> 우호가 깨지게 될 때는 먼저 묻습니다. 남궁세가만 예외입니다. 남궁세가의 평판을 올리면 종남파가 떨어지지만, 종남파를 올려도 남궁세가는 그대로입니다.</p>
${tip('스스로 파문할 수도 있습니다. 자리가 비지만 평판이 크게 더 떨어집니다.')}
${[...SECTS, ...Object.keys(HOUSE)].map(f => fold(`<span class="fh">${FAC[f].h}</span>${FAC[f].n}<small>${where(f).join(', ')}</small>`, `<p>${FACTIONS.find(x => x.id === f).desc}</p>${skills(f, 1)}`)).join('')}`);
sec('rep', '평판과 우호', `<p>열아홉 세력마다 평판이 따로 있습니다. 평판은 <b>문파 공헌패</b>로만 오릅니다. 누군가를 치거나 적대 문파에 공헌패를 바치면 내려갑니다. 입문한 문파는 평판이 낮아도 우호 세력처럼 대해 줍니다.</p>
${tbl(['관계', '평판', '뜻'], [[`<b style="color:${ATT[0].c}">${ATT[0].n}</b>`, `${F(ATT[0].min)} 이상`, '공격하지 않습니다. 싸울 때 거들고, 동행이 무료입니다'], [`<b style="color:${ATT[1].c}">${ATT[1].n}</b>`, `${F(ATT[1].min)} 이상`, '공격하지 않습니다. 싸울 때 거들고, 거래와 동행을 청할 수 있습니다'], [`<b style="color:${ATT[2].c}">${ATT[2].n}</b>`, `-500 ~ ${F(ATT[1].min - 1)}`, '사냥할 수 있습니다. 일부는 먼저 덤빕니다'], [`<b style="color:${ATT[3].c}">${ATT[3].n}</b>`, '-500 미만', '보이면 덤벼듭니다']])}
${shots(['u_friend', '우호적인 강호인에게 말을 건 모습'])}
${ul('<b>거래</b> 그 세력의 물자를 싸게 삽니다.', `<b>동행 부탁</b> 한동안 함께 싸웁니다. 같은 지역의 마을과 던전에는 따라오고, 다른 지역으로 가면 헤어집니다.`, '<b>공헌패 바치기</b> 그 자리에서 평판을 올립니다.', '거점이나 성을 차지한 세력에 따라서도 그 땅에 사는 이들의 태도가 달라집니다. 서로 적대하는 문파가 함께 살면 <b>한쪽만</b> 좋아집니다. 입문한 문파가 먼저이고, 그다음은 내 평판이 높은 쪽입니다.')}
<h3>한 지역의 라이벌</h3><p>아래 지역에서는 대대로 살아온 둘이 적대합니다. 한쪽에 공헌패를 바치면 다른 쪽과 멀어지니, 누구 편에 설지 골라야 합니다. 문파든 세가든 똑같이 여섯 가지 무공을 가르칩니다.</p>${tbl(['지역', '대립하는 둘'], REGIONS.flatMap(r => r.loc.filter((f, i) => r.loc.indexOf(RIVAL[f]) > i).map(f => [r.n, `${fac(f)} ↔ ${fac(RIVAL[f])}`])))}`);
sec('region', '여덟 지역', `<p>지역마다 마을 하나, 성 하나, 거점 셋이 있습니다. 다른 지역으로는 마을의 전송 술사가 보내 줍니다. 메뉴의 천하 지도에서는 정보만 봅니다.</p>${shots(['u_world', '천하 지도'])}<h3>지역의 레벨은 섞입니다</h3><p>새 게임을 시작할 때와 환골탈태할 때마다 <b>어느 지역이 몇 레벨인지 새로 정해집니다.</b> 가장 낮은 지역의 마을에서 시작합니다. 지난 생에 시작한 지역은 바로 이어서 다시 뽑히지 않습니다. 천하 지도에 지역마다 레벨이 적혀 있고, 내 레벨에 맞는 곳에는 <b>'적정'</b>이라고 나옵니다. 레벨이 올라 다음 지역에 갈 만해지면 화면에도 알려 줍니다.</p>${tbl(['차례', '지역 레벨', '그 지역의 던전이나 마굴'], BASE.map(k => [`${k + 1}번째`, lv(nth(k)), lv(hold(k))]))}<p>던전과 마굴은 자리를 지키고 레벨만 그 지역을 따라갑니다. 천마 심마굴만 어느 지역에도 없고 레벨이 늘 같습니다.</p>
${REGIONS.map((r, i) => `<article id="r${i}"><h3>${r.n}</h3>${img('r' + i, r.n)}<p>${r.d}</p>${kv([['마을', r.town], ['성', `${r.castle} (처음 주인: ${FAC[r.own].n})`], ['토착 세력', facs(r.loc)], ['침입 세력', facs(r.dem)], ['던전·마굴', [...DUNGEONS, ...DENS].filter(d => d.reg === i && !d.apart).map(d => `<a href="#${d.id}">${d.n}</a>`).join(', ') || '없음']])}</article>`).join('')}`);
sec('dungeon', '던전과 마굴', `<p>던전은 3층, 마굴은 2층입니다. 지도에서 보라색 출입구를 찾아 들어가거나, 마을의 전송 술사에게 금화를 내고 바로 들어갑니다. <b>맨 아래층에 주인</b>이 있고, 쓰러뜨려도 한참 뒤에 다시 나타납니다. 지역의 우두머리도 그렇습니다.</p>
<p>던전 임무에는 <b>권장 레벨</b>이 적혀 있습니다. 주인을 혼자 상대해 이길 만한 레벨입니다. 모자라면 위층에서 사냥하며 레벨을 올린 뒤에 내려가세요.</p><p>던전에서는 우호 문파의 <b>이탈자</b>도 덤빕니다. 쓰러뜨려도 그 문파의 평판은 떨어지지 않습니다. 이름 위에 '이탈자'라고 적혀 있습니다.</p>
<p>레벨은 그 지역을 따라 달라집니다. <a href="#region">여덟 지역</a>의 표를 보세요.</p>
<h3>다섯 던전</h3>${DUNGEONS.map(d => `<article id="${d.id}"><h4>${d.n}</h4>${img(d.id, d.n + ' 최하층')}<p>${d.d}</p>${kv([['위치', REGIONS[d.reg].n], ['주인', `<b>${SPECIES[d.lord].n}</b>`], ['나오는 세력', facs(d.fac)]])}</article>`).join('')}
<h3>네 마굴</h3><p>사대마교의 본거지입니다. 적이 모두 마교라 문파 공헌패를 모으기에 가장 좋습니다. <b>천마 심마굴</b>은 천하 지도에 따로 있습니다. 레벨 ${DEEPLV}부터 마을의 전송 술사가 보내 주고, 나오면 들어가기 전의 마을로 돌아옵니다.</p>${DENS.map(d => `<article id="${d.id}"><h4>${d.n}${d.apart ? ` <small>레벨 ${lv(d)}</small>` : ''}</h4>${img(d.id, d.n + ' 최하층')}<p>${d.d}</p>${kv([['위치', d.apart ? '천하 지도에 따로 있음' : REGIONS[d.reg].n], ['주인', '<b>' + (d.lord ? SPECIES[d.lord].n : boss(d.fac[0]).at(-1)) + '</b>'], ['나오는 세력', facs(d.fac)]])}</article>`).join('')}`);
sec('foe', '세력과 우두머리', `<p>세력마다 잡졸 8종, 정예 4종, 우두머리 3종이 있어 모두 ${Object.keys(SPECIES).length}종입니다. 처치한 적은 도감에 오르고, 같은 적을 1·10·40회 처치할 때마다 원보를 받습니다.</p>${shots(['u_book', '도감'])}
${['세가', ...new Set(FACTIONS.map(f => f.grp).filter(g => g !== '세가'))].map(g => `<h3>${g}</h3>${tbl(['세력', '우두머리', '나오는 지역'], FACTIONS.filter(f => f.grp === g).map(f => [`<b>${f.n}</b>`, boss(f.id).join('<br>'), where(f.id).join('<br>') || '던전']))}`).join('')}`);
sec('town', '마을 사람들', `${wide('town', '낙양성. 마을 안에서는 적이 덤비지 않습니다')}${tbl(['이름', '하는 일'], NPCS.filter(n => NPCD[n.k]).map(n => [`<b class="nm">${n.n}</b><span class="d">${n.t}</span>`, NPCD[n.k]]))}
${shots(['u_shop', '잡화상'], ['u_merc', '용병 고용'], ['u_inn', '객잔'])}
<p class="d">파는 물건의 쓰임새는 [조작과 단축키]의 소모품에 있습니다. 값은 상점에서 확인하세요. 위엄과 지역에 따라 달라집니다.</p>`);
sec('gear', '장비와 강화', `${shots(['u_bag', '가방. 150칸까지 담습니다'], ['u_item', '장비를 누르면 자세히 봅니다'], ['u_forge', '강화 창'])}
<h3>등급</h3><p>${RAR.map(r => `<b style="color:${r.c}">${r.n}</b>`).join(' → ')} 순서로 좋습니다. 등급이 높을수록 기본 능력이 크고 옵션이 많이 붙습니다. 이름 앞말도 등급을 나타냅니다.</p><p>장비에는 레벨이 없습니다. 능력치가 <b>내 레벨을 따라 함께 자라므로</b> 좋은 등급과 높은 강화는 끝까지 쓸 수 있습니다. 환골탈태하면 장비도 레벨 1부터 다시 자랍니다.</p>
<p>사냥에서 떨어지는 장비는 드뭅니다. 우두머리도 빈손일 때가 있습니다. 높은 지역일수록 희귀 이상이 잘 나옵니다.</p><h3>강화</h3><p>+${MAX_ENH}까지 올릴 수 있습니다. 안전 구간을 넘어 실패하면 장비가 <b>증발</b>합니다. 파멸 방지 부적을 쓰면 실패해도 장비가 남습니다.</p>
${tbl(['단계', '무기', '방어구', '장신구'], Array.from({ length: MAX_ENH }, (_, e) => [`+${e} → +${e + 1}`, ...['weapon', 'armor', 'ring'].map(k => { const c = enhChance({ k, e }); return c === 1 ? '<b class="g">안전</b>' : Math.round(c * 1000) / 10 + '%'; })]))}
${tip('축복받은 주문서는 무기 +5, 방어구 +3에서 쓰세요. 실패 없이 오르고, +2나 +3이 나오면 안전 구간을 건너뜁니다. 안전 구간을 넘은 뒤에는 일반 주문서처럼 한 단계만 오릅니다.')}
<p>강화와 승급은 연출이 나오는 동안 화면을 누르면 바로 결과가 나옵니다. 결과를 보고 [확인]을 누르면 끝납니다.</p>
<h3>승급</h3><p>대장장이의 <b>[장비 승급]</b>은 <b>+0 장비 둘</b>을 합쳐 한 등급 위를 노립니다. <b>실패해도 올리던 장비는 그대로</b>이고 재료와 주문서만 사라집니다.</p>${shots(['u_fuse', '올릴 장비를 고른 뒤, 녹일 재료를 고르고 [승급]을 누릅니다'])}
${tbl(['승급', '성공 확률'], FUSE.up.map((c, i) => [`<b style="color:${RAR[i].c}">${RAR[i].n}</b> → <b style="color:${RAR[i + 1].c}">${RAR[i + 1].n}</b>`, pc(c)]))}
${ul(`재료는 올릴 장비와 <b>분류</b>(무기, 방어구, 장신구)와 <b>등급</b>이 같아야 합니다. 부위는 달라도 되고, 무기는 다른 세가의 것도 됩니다.`, `한 번에 강화 주문서 ${FUSE.n}장이 듭니다. 축복받은 주문서는 쓸 수 없습니다.`, '강화한 장비는 승급할 수 없고 재료로도 쓸 수 없습니다. <b>먼저 승급하고 나중에 강화하세요.</b>', '잠근 장비와 착용 중인 장비는 재료가 되지 않습니다. 착용 중인 장비의 등급을 올리는 것은 됩니다.', '재료가 가방에 있는 장비만 목록에 나옵니다.')}
<h3>영석과 제작</h3><p>적이 <b>영석 조각</b>을 떨굽니다. 정예와 우두머리가 많이 주고, <b>높은 지역의 적일수록</b> 훨씬 많이 줍니다. 대장장이의 <b>[제작]</b>에서 조각으로 영석을, 영석으로 귀한 물건을 만듭니다.</p>
${ul('축복받은 주문서는 <b>영석</b>과 같은 종류의 일반 주문서로 만듭니다.', '파멸 방지 부적은 <b>영석</b>만으로 만들고, 더 많이 듭니다.', '드는 수와 만들 수 있는 수는 제작 창에 나옵니다.')}
<h3>강화하는 순서</h3>${ol('무기·방어구점과 사냥에서 장비를 모읍니다. 상점 물건은 시간이 지나면 새로 들어옵니다.', '+0일 때 승급해 등급을 올립니다.', '여러 개를 안전 구간까지 올린 뒤 한 단계씩 더 강화합니다. 살아남은 것을 씁니다.', '더 올리기 아까워지면 <b>파멸 방지 부적</b>을 씁니다. 강화할 때마다 실패하면 한 장이 사라집니다.')}
<h3>내구도</h3><p>착용한 장비는 싸우는 동안 닳습니다. 0이 되어도 사라지지는 않지만 <b>능력이 절반</b>이 됩니다.</p>
${shots(['u_mend', '수리 창. 마을 대장장이가 엽니다'], ['u_temper', '벼림에 쓸 장비 고르기'])}
${ul(`<b>수리</b>는 금화로 합니다. 마을 대장장이에게 맡기며, 등급과 강화가 높을수록 비쌉니다.`, `수리할 때마다 <b>최대 내구도</b>가 조금씩 줄어듭니다. 너무 줄면 더는 수리되지 않습니다.`, '<b>벼림</b>은 같은 부위 장비를 녹여 최대 내구도를 되살립니다. 녹이는 장비의 등급이 높을수록 많이 되살아나고, 두 등급 넘게 낮은 장비는 쓸 수 없습니다.', '처음에는 <b>자동 수리</b>가 켜져 있어, 자동 사냥 중 많이 닳으면 마을에 가서 고치고 돌아옵니다. 금화가 모자라면 수리하지 못합니다.', '닳은 장비는 파는 값과 군량 가치가 떨어집니다. 비무대에서는 닳지 않습니다.')}
`);
sec('gacha', '뽑기, 화신과 영물', `<p>원보로 뽑습니다. 원보는 임무, 정예와 우두머리, 도감, 비무대에서 얻으며 <b>실제 결제는 없습니다.</b> 11회를 한꺼번에 뽑으면 10회 값이고, 마지막 하나는 희귀 이상입니다. ${PITY}회 안에 영웅 이상이 반드시 나옵니다.</p>
${tbl(['등급', '장비', '화신', '영물'], RAR.map((r, i) => [`<b style="color:${r.c}">${r.n}</b>`, rate(GACHA.gear, i), rate(GACHA.form, i), rate(GACHA.pet, i)]))}
${shots(['u_gacha', '뽑기 창'], ['u_pull', '11회 뽑기 결과'], ['u_card', '화신 목록'], ['u_syn', '합성'])}
${ul(`<b>화신</b> ${FORMS.length}종. 고수의 모습으로 변신해 공격속도와 능력치가 오릅니다.`, `<b>영물</b> ${PETS.length}종. 함께 다니며 싸우고 능력치를 올려 줍니다.`, `<b>합성</b> 같은 등급의 여분 카드 ${SYNTH.n}장으로 한 장을 만듭니다. 한 등급 위가 나올 확률은 일반부터 ${SYNTH.up.map(v => +(v * 100).toFixed(1)).join('·')}%입니다.`, '카드는 가지고만 있어도 공격력과 생명력이 조금씩 오릅니다.')}
${fold('화신 목록', tbl(['등급', '이름', '오르는 능력'], FORMS.map(f => [`<b style="color:${RAR[f.r].c}">${RAR[f.r].n}</b>`, f.n, names(f.mods)])))}${fold('영물 목록', tbl(['등급', '이름', '오르는 능력'], PETS.map(f => [`<b style="color:${RAR[f.r].c}">${RAR[f.r].n}</b>`, f.n, names(f.mods)])))}`);
sec('post', '거점과 쟁탈전', `<p>지역마다 서로군, 동로군, 중로군 거점이 있습니다. 세력끼리도 실시간으로 뺏고 빼앗깁니다.</p>${shots(['u_lmap', '지도에서 깃발 색으로 구분합니다'], ['u_post', '공성 모집관의 거점 관리'], ['u_war', '쟁탈전이 벌어진 거점'])}
<h3>깃발 색</h3><p>지도와 거점 창의 깃발은 <b>나와의 관계</b>를 나타냅니다. 들판에 꽂힌 깃발에는 그곳을 차지한 세력의 한자가 적혀 있습니다.</p>
${tbl(['깃발', '차지한 쪽', '빼앗기', '강화'], [['<b style="color:#ffd24a">⚑ 금색</b>', '내 방파', '이미 내 거점', '할 수 있음'], ['<b style="color:#7dff8a">⚑ 초록</b>', '우호·동맹 세력, 입문한 문파와 세가', '할 수 없음', '할 수 없음'], ['<b style="color:#ff6a5a">⚑ 붉은색</b>', '적대 세력, 중립 세력', '할 수 있음', '빼앗은 뒤에 할 수 있음']])}
<p>평판이 바뀌면 깃발 색도 바뀝니다.</p>
<h3>내 방파</h3><p><b>내 방파</b>는 내 인물이 세운 방파이고, <b>세가</b>는 무공을 배운 집안입니다. 제갈세가 인물이라도 제갈세가가 차지한 거점은 내 거점이 아니라 우호 거점입니다.</p>
${ul('방파 이름은 인물을 만들 때 정합니다. 비워 두면 인물 이름을 그대로 씁니다.', '메뉴의 [인물] → <b>[이름 바꾸기]</b>에서 언제든 무료로 바꿀 수 있습니다.', '이름은 머리 위와 거점, 성, 강호 소식에 나옵니다.')}
<h3>거점 빼앗기</h3>
${ol('지도에서 붉은 깃발 거점을 누릅니다.', '거점의 수비병을 모두 쓰러뜨립니다.', '깃발 옆에 잠시 서 있으면 내 방파의 거점이 됩니다. 자동 사냥 중에 지도로 거점을 골랐다면 여기까지 알아서 합니다.', '마을의 공성 모집관에게 [내 성과 거점 관리]를 열어 수비를 강화하면 덜 빼앗깁니다. 수비병이 강해지고 수도 늘어납니다.')}
<p>거점이 많을수록 경험치와 금화를 더 얻고, 매분 금화가 들어옵니다.</p>
<h3>거점을 지키려면</h3>${ul('<b>빼앗기면 강화 단계가 모두 사라지고</b> 쓴 금화도 돌아오지 않습니다. 되찾아도 처음부터 강화해야 합니다.', '끝까지 강화해도 돕지 않으면 빼앗길 때가 있습니다. 공격받는다는 알림이 뜨면 가서 거드세요.', '강화 비용은 단계와 지역 레벨이 높을수록 크게 오릅니다. 오래 지킬 거점부터 올리세요.', '다른 지역에 있을 때 공격받아도 빼앗길 수 있습니다. 수비를 강화할수록 덜합니다.', '쓰러진 수비병은 잠시 뒤 다시 채워집니다. 쟁탈전 중이면 끝난 뒤입니다.', '우호 세력, 입문한 문파와 세가는 내 거점을 빼앗으러 오지 않습니다.')}`);
sec('siege', '공성전', `${wide('castle', '화산의 동관. 성은 지역마다 하나씩 있습니다')}
<p>공성전에는 <b>군량</b>이 듭니다. 마을의 <b>공성 모집관</b>에게 금화, 원보, 장비를 맡겨 군량창고를 채우고, 성마다 정해진 군량이 모이면 신청할 수 있습니다.</p>
${shots(['u_camp', '공성 모집관. 성마다 필요한 군량이 다릅니다'], ['u_gran', '군량창고에 맡기기'])}
<h3>군량 모으기</h3>
${ul(`<b>금화</b>와 <b>원보</b>를 맡깁니다. 원보 하나가 금화보다 훨씬 많은 군량이 됩니다.`, '<b>장비</b>는 고급(초록) 등급부터 받습니다. 등급이 높을수록 가치가 크고, 낮은 레벨에서는 덜 쳐 주고, 상점에 파는 것보다 훨씬 후하게 쳐 줍니다.', '<b>강화한 장비</b>는 더 비싸게 칩니다. 안전 구간을 넘긴 단계부터 값이 크게 뜁니다.', '맡긴 것은 돌려받지 못하고, 공성전을 신청하면 이기든 지든 군량이 줄어듭니다.')}
<p>필요한 군량은 지역 레벨이 높을수록, 용병 부대를 많이 부를수록 늘어납니다. 성마다의 군량은 공성 모집관의 창에 나옵니다.</p>
<h3>성 빼앗기</h3>
${ol('마을의 공성 모집관에게 <b>선전포고</b>합니다. 용병 부대를 0~3부대 고를 수 있고, 많이 부를수록 군량이 더 듭니다.', '<b>외성문</b>과 <b>내성문</b>을 차례로 부숩니다.', '<b>성주</b>를 쓰러뜨립니다.', `<b>옥좌</b> 위에서 잠시 버티면 성을 차지합니다. 자동 사냥 중이면 옥좌로 가서 떠나지 않고 지킵니다.`)}
${shots(['u_siege', '선전포고 창'], ['u_siegeb', '성문을 두드리는 모습'], ['u_realm', '공성 모집관의 성 관리'])}
<h3>이기려면</h3>
${ul('수비군은 <b>그 지역에서 가장 높은 레벨</b>이고, 사냥터의 같은 적보다 훨씬 강합니다. 자동 사냥으로 잘 버티던 곳이라도 공성전은 다릅니다.', `성주가 살아 있는 동안 <b>증원</b>이 계속 나옵니다. 성문 앞에서 시간을 끌수록 불리합니다.`, '그 지역의 가장 높은 레벨을 넘기고, 그곳의 정예를 어렵지 않게 잡을 만큼 장비를 갖춘 뒤에 도전하세요. 시간이 모자라면 용병 부대를 늘립니다.', '밀리면 위쪽 전황판을 눌러 <b>퇴각</b>할 수 있습니다. 쓴 군량은 돌아오지 않습니다.')}
<h3>알아 둘 것</h3>
${ul(`제한 시간이 있으며 남은 시간은 전황판에 나옵니다. 싸우는 동안 원군이 도착하고, 평판이 우호 이상인 토착 세력도 거듭니다.`, `성이 많을수록 경험치, 금화, 공격력이 오르고 세금이 쌓입니다. 금고가 차면 더 쌓이지 않으니 공성 모집관이나 성문 문관을 찾아가 가끔 걷으세요.`, `빼앗은 성은 <b>침공</b>을 받습니다. 알림이 오면 직접 막을지 바로 정합니다. 맡겨 두면 수비 단계가 높을수록 이길 가능성이 큽니다.`, '성을 빼앗기면 수비 강화가 모두 사라집니다.', '직접 막을 때는 다섯 차례의 공세를 버티면 이깁니다.', '질 것 같으면 전황판의 <b>[퇴각]</b>이나 귀환 부적을 누릅니다. 공성은 쓴 군량만 잃지만, 수성에서 퇴각하면 성을 빼앗깁니다.', '싸우는 도중에 게임이 닫히면, 공성은 쓴 군량을 돌려받고 수성은 수비대가 대신 결판냅니다.')}
${tip('공성전에서 죽어도 끝입니다. 영생모드에서는 잃는 것 없이 전장으로 돌아갑니다.')}`);
sec('tower', '천하비무대', `<p>메뉴의 [비무]에서 우두머리와 1대1로 겨룹니다. 층은 끝없이 이어지고 10층마다 두목이 나옵니다. 제한 시간이 있습니다.</p>${shots(['u_tower', '상대와 특성을 미리 봅니다'], ['u_trialb', '비무 중'])}
<p>한 층을 이길 때마다 공격력과 생명력이 <b>영구히</b> 조금씩 오릅니다. 져도 죽지 않고 잃는 것도 없으니 마음껏 도전하세요.</p>
<h3>상대의 특성</h3>${tbl(['특성', '효과'], traits.map(t => [`<span class="nm"><b class="fh" style="color:${t[3]}">${t[0]}</b><b>${t[1]}</b></span>`, t[2]]))}`);
sec('reborn', '환골탈태', `<p>레벨 99가 되면 메뉴의 [환생]에서 레벨 1로 다시 태어납니다. 장비, 무공, 성, 거점, 평판, 비무대 기록은 그대로입니다. 장비의 등급과 강화도 남지만, 능력치는 레벨을 따라 다시 자랍니다.</p>${shots(['u_reborn', '환생 창'])}
<p>환생할 때마다 공격력, 생명력, 방어력, 모든 능력치, 경험치, 아이템 획득이 <b>영구히</b> 오르고 원보와 파멸 방지 부적, 무공 비급을 받습니다. 첫 환생을 하면 입문할 수 있는 문파와 세가가 세 곳에서 네 곳으로 늘어납니다.</p><h3>새 삶에서 달라지는 것</h3>${ul('지역의 레벨과 시작하는 마을이 <b>새로 섞입니다.</b> 지난 생의 끝이던 땅이 첫 사냥터가 되기도 합니다.', '임무에 나오는 지역과 던전의 순서도 새 배치를 따릅니다.', '하던 현상금 의뢰는 사라집니다.', `천마 심마굴은 레벨 ${DEEPLV}이 될 때까지 다시 닫힙니다.`, '환생할수록 강호의 적도 함께 강해집니다.')}`);
sec('quest', '임무와 현상금', `${shots(['u_quest', '주 임무'], ['u_bounty', '현상금'])}<p>주 임무는 ${QUESTS.length}개이고 차례로 이어집니다. 현상금은 그 지역의 적을 잡는 반복 의뢰이고, 마을의 포두에게 받고 보고합니다.</p>${fold('주 임무 전체 보기', '<p>지역과 던전의 이름은 지역 레벨이 섞인 순서에 따라 달라집니다. 아래는 한 가지 예입니다.</p>' + tbl(['임무', '할 일'], QUESTS.map((q, i) => [`${i + 1}. <b>${q.n}</b>`, q.d])))}`);
sec('save', '저장과 옮기기', `${shots(['u_save', '설정 → 저장'])}${ul(`하는 동안 틈틈이, 그리고 창을 닫을 때 자동으로 저장합니다.`, '같은 인물을 창 두 개에서 열면 <b>나중에 시작한 창만</b> 저장되고, 먼저 연 창은 멈춥니다.', '<b>저장 코드 복사</b>를 눌러 나온 글을 메모장 같은 곳에 보관하세요.', '다른 기기에서는 처음 화면의 [저장 코드 불러오기]에 붙여 넣으면 이어집니다.', '저장 코드에는 인물 한 명이 담깁니다. 유해와 영생모드 공용 창고는 옮겨지지 않습니다.', '게임을 하는 중에 새 판이 나오면 <b>새 버전이 있습니다</b>라고 뜹니다. 누르면 저장한 뒤 새 판으로 다시 엽니다.')}`);
sec('guide', '추천 순서', ol('<b>레벨 1~12</b> 시작한 지역에서 자동 사냥. 주운 장비는 +0일 때 먼저 승급해 보고, 무기를 +6, 방어구를 +4까지 안전하게 강화합니다.', '<b>원보가 모이면</b> 장비 11회 뽑기를 먼저 합니다. 화신과 영물은 그다음입니다.', '<b>평판 100</b>이 되면 결정 능력치가 맞는 문파나 세가의 첫 무공을 배웁니다.', '<b>레벨 10대</b> 첫 거점을 차지합니다. 임무에 적힌 <b>권장 레벨</b>이 되면 첫 던전의 주인에게 도전합니다.', '<b>레벨 20대부터</b> 군량을 모아 공성전으로 성을 늘리고 세금을 걷습니다. 남는 장비는 승급 재료로 쓰거나 군량창고에 맡기세요. 영석 조각이 모이면 파멸 방지 부적을 만들어 +7부터 씁니다.', '<b>막힐 때마다</b> 비무대에 오릅니다. 영구 강화라 헛수고가 없습니다.', '<b>레벨 99</b>에 환골탈태하고 천하 통일과 비무대 100층을 노립니다.'));
sec('faq', '자주 묻는 것', [['땅을 눌러도 걷지 않아요.', '처음에는 꺼져 있습니다. 설정 → 사냥·이동에서 [땅을 눌러 이동](PC는 [땅을 클릭해 이동])을 켜세요. 적을 눌러 공격하고 사람을 눌러 대화하는 것은 늘 됩니다.'], ['전에 쉬웠던 지역인데 적이 너무 강해요.', '지역의 레벨은 새 게임과 환골탈태 때마다 섞입니다. 천하 지도에서 <b>적정</b>이라고 적힌 곳으로 가세요.'], ['업데이트 전부터 하던 인물인데 지역이 안 섞여요.', '하던 배치 그대로 이어집니다. 다음에 환골탈태할 때부터 섞입니다.'], ['친하던 문파나 내 세가가 갑자기 적이 됐어요.', '적대 문파에 공헌패를 바치면 그만큼 평판이 떨어집니다. 성과 거점의 주인이 바뀌어도 달라집니다. <a href="#rep">한 지역의 라이벌</a> 표를 보세요.'], ['이미 만든 인물을 영생모드로 바꿀 수 있나요?', '없습니다. 영생모드를 끌 수도 없습니다. 영생모드가 따로 없던 때에 만든 인물은 모두 영생모드로 이어집니다.'], ['유해가 지도에 안 보여요.', '유해가 있는 지역이나 던전 층에 들어가야 보입니다. 천하 지도에 어느 곳인지 나옵니다. 11번째 유해가 생기면 가장 오래된 것부터 사라집니다.'], ['적이 갑자기 공격이 안 돼요.', '이름이 초록색이면 우호 세력입니다. 평판이나 땅 주인이 바뀌어 태도가 달라진 것입니다.'], ['자동 사냥이 자꾸 마을로 돌아와요.', '위급하면 귀환해 회복하고 돌아가도록 정해져 있기 때문입니다. 자주 돌아온다면 사냥터가 버거운 것이니 한 단계 낮은 지역으로 옮기거나 장비를 강화하세요. 자동 사냥 설정에서 끌 수도 있습니다.'], ['장비가 사라졌어요.', '강화 실패로 증발했거나, 자동 판매로 팔렸거나, 가방이 가득 차 버려진 것입니다. 아끼는 장비는 [잠금]을 걸어 두세요.'], ['승급 목록에 내 장비가 없어요.', '강화한 장비는 승급할 수 없습니다. +0이라면 분류와 등급이 같은 +0 장비가 가방에 하나 더 있어야 합니다. 재료를 잠갔다면 푸세요.'], ['화면이 버벅거려요.', '설정 → 화면·소리에서 화질을 낮추세요.']].map(([q, a]) => fold(q, `<p>${a}</p>`)).join(''));
const css = `@font-face{font-family:GB;src:url(../fonts/gowun-400.woff2);font-weight:400;font-display:swap}@font-face{font-family:GB;src:url(../fonts/gowun-700.woff2);font-weight:700;font-display:swap}@font-face{font-family:HS;src:url(../fonts/hanja-900.woff2);font-display:swap}
*{box-sizing:border-box}html{scroll-padding-top:66px;background:#14100b;color:#efe4cc;-webkit-text-size-adjust:100%}@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}body{margin:0;font:400 17px/1.75 GB,serif;word-break:keep-all;overflow-wrap:anywhere}a{color:#ffd98a;text-underline-offset:3px}b,h1,h2,h3,h4{font-weight:700}
header{position:relative;height:min(62vh,460px);display:grid;place-content:center;text-align:center;overflow:hidden}header img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55}header:after{content:"";position:absolute;inset:0;background:linear-gradient(#14100b30,#14100b)}header>div{position:relative;z-index:1;padding:0 20px}h1{margin:0;font:900 clamp(52px,13vw,108px)/1.1 HS,serif;color:#ffe6a8;text-shadow:0 3px 18px #000}h1 span{display:block;font:700 clamp(20px,4.6vw,28px)/1.6 GB,serif;color:#efe4cc}header a{display:inline-block;margin-top:16px;padding:11px 26px;border-radius:8px;background:#a8701c;color:#fff;text-decoration:none;font-weight:700}
nav{position:sticky;top:0;z-index:9;background:#1c150df5;border-bottom:1px solid #5a4425}nav summary{display:none}nav ol{display:flex;flex-wrap:wrap;gap:2px 4px;margin:0 auto;padding:8px 16px;max-width:1120px;list-style:none}nav a{display:block;padding:4px 9px;border-radius:6px;color:#d9ccb0;text-decoration:none;font-size:15px}nav a:hover{background:#3a2a16;color:#fff}
main{max-width:920px;margin:0 auto;padding:0 18px 80px}section{padding-top:52px}h2{margin:0 0 14px;font-size:30px;line-height:1.35;color:#ffe0a0;border-bottom:1px solid #5a4425;padding-bottom:8px}h3{margin:34px 0 8px;font-size:21px;color:#ffd98a;line-height:1.4}h4{margin:26px 0 8px;font-size:19px}h3 small,h4 small{font-size:15px;font-weight:400;color:#c4b492;margin-left:4px}p{margin:10px 0}ul,ol{padding-left:24px;margin:10px 0}li{margin:5px 0}
img{display:block;max-width:100%;height:auto;border-radius:8px;background:#241b10}figure{margin:0}figcaption{font-size:15px;color:#c4b492;line-height:1.5;padding-top:6px}.wide{margin:16px 0}.shots{display:flex;flex-wrap:wrap;gap:18px;margin:18px 0}.shots figure{flex:0 1 200px;min-width:0}article>img{width:100%;margin:8px 0 12px}
.tb{margin:12px 0}table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.55}th{text-align:left;color:#ffd98a;font-weight:700;border-bottom:2px solid #5a4425;padding:6px 10px 6px 0}td{border-bottom:1px solid #3a2d1a;padding:7px 10px 7px 0;vertical-align:top}th:first-child,td:first-child{min-width:4.4em}td .nm{white-space:nowrap}td .nm+.d{display:block}dl{margin:10px 0}dl div{display:grid;grid-template-columns:150px 1fr;gap:12px;padding:6px 0;border-bottom:1px solid #3a2d1a}dt{color:#c4b492}dd{margin:0}
.tip{background:#2a2012;border-radius:8px;padding:12px 16px}.d{color:#c4b492;font-weight:400}.g{color:#7be07b}.s{color:#7fd4ff}.fc{display:inline-block;margin-right:8px;color:#a8e0a0}.fc.dm{color:#ff9a88}
details{border:1px solid #4a381f;border-radius:8px;margin:10px 0;background:#1b140c}summary{cursor:pointer;padding:12px 16px;font-weight:700;min-height:48px}summary small{font-weight:400;color:#c4b492;margin-left:10px;font-size:14.5px}details>:not(summary){margin-left:16px;margin-right:16px}.fh{font-family:HS,serif;font-size:21px;color:#ffd98a;margin-right:9px;font-weight:400}
.sk{list-style:none;padding:0 0 8px}.sk li{display:grid;grid-template-columns:46px 1fr;gap:13px;padding:11px 0;margin:0;border-top:1px solid #3a2d1a}.hj{width:46px;height:46px;border-radius:7px;display:grid;place-items:center;font:900 25px/1 HS,serif;color:#fff;background:linear-gradient(var(--b),#140e08);border:2px solid var(--a);text-shadow:0 1px 3px #000}.hj svg{width:38px;height:38px}.sk small{display:block;font-size:15px;color:#c4b492;line-height:1.5}.sk p{margin:2px 0;line-height:1.55}.sk em{font-style:normal;font-size:15px;color:#ffd98a;line-height:1.5;display:block}
.st span{display:inline-block;margin:0 14px 4px 0}.st .on{color:#ffd98a;font-weight:700}.keys span{display:inline-block;margin:0 18px 9px 0}kbd{display:inline-block;min-width:32px;text-align:center;padding:1px 8px;margin-right:7px;border:1px solid #7a5c30;border-bottom-width:3px;border-radius:6px;background:#2a2012;font:700 15px GB,serif}
.hud{display:grid;grid-template-columns:minmax(0,340px) 1fr;gap:28px;align-items:start;margin:16px 0}.hp{position:relative}.hp i{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;background:#ffe08a;color:#1a1208;font:700 15px/26px GB,serif;text-align:center;box-shadow:0 0 0 2px #1a1208}.hl{padding-left:0;list-style:none;counter-reset:n;margin:0}.hl li{counter-increment:n;position:relative;padding-left:36px;margin:0 0 9px;line-height:1.6}.hl li:before{content:counter(n);position:absolute;left:0;top:2px;width:25px;height:25px;border-radius:50%;background:#ffe08a;color:#1a1208;font:700 14px/25px GB,serif;text-align:center}
footer{border-top:1px solid #5a4425;margin-top:60px;padding-top:18px;font-size:15px;color:#c4b492}a:focus-visible,summary:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
@media (min-width:761px){html{scroll-padding-top:150px}section{padding-top:36px}}
@media (max-width:760px){nav summary{display:block;padding:11px 18px}nav details{border:0;border-radius:0;margin:0;background:none}nav ol{display:grid;grid-template-columns:1fr 1fr;max-height:68vh;overflow:auto;padding:0 12px 12px;margin:0!important}nav a{padding:10px 8px;font-size:16px}.shots{gap:16px 12px}.shots figure{flex:0 1 calc(50% - 6px)}.hud{grid-template-columns:1fr}.hp{max-width:340px;margin:0 auto}dl div{grid-template-columns:104px 1fr}h2{font-size:26px}th,td{padding-right:8px}table{font-size:15.5px}}`;
const html = `<!DOCTYPE html>
<!-- tools/build-manual.mjs가 만든 파일입니다. 고치려면 그 스크립트를 고치세요. -->
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>천하쟁패 플레이 설명서</title><meta name="description" content="싱글플레이 무협 RPG 천하쟁패의 지역, 던전, 무공, 문파, 시스템 설명서"><meta name="theme-color" content="#14100b"><link rel="icon" href="../icon.svg"><style>${css}</style></head><body>
<header id="top">${img('r3', '')
  .replace(' loading="lazy"', '')}<div><h1>天下爭覇<span>천하쟁패 플레이 설명서</span></h1><a href="../">게임 하러 가기</a></div></header>
<nav aria-label="목차"><details open id="toc"><summary>목차</summary><ol>${S.map(s => `<li><a href="#${s.id}">${s.t}</a></li>`).join('')}</ol></details></nav>
<main>${S.map(s => `<section id="${s.id}"><h2>${s.t}</h2>${s.b}</section>`).join('\n')}
<footer><p>확률과 필요 평판은 게임 데이터에서 그대로 가져왔습니다. 위력이나 시간처럼 자주 조정하는 수치는 적지 않았으니 게임에서 확인하세요. 화면은 개발용으로 꾸민 인물로 찍어, 처음 시작할 때와 다를 수 있습니다.</p></footer></main>
<script>const t=document.getElementById('toc'),m=matchMedia('(max-width:760px)'),f=()=>{t.open=!m.matches};f();m.onchange=f;t.addEventListener('click',e=>{if(e.target.closest('a')&&m.matches)t.open=false});addEventListener('hashchange',()=>{const e=document.getElementById(location.hash.slice(1)),d=e&&e.closest('details');if(d)d.open=true})</script></body></html>
`;
// --check: 쓰지 않고, 올라가 있는 설명서가 지금 게임 데이터와 같은지만 본다
if (process.argv.includes('--check')) { const same = readFileSync(new URL('manual/index.html', root), 'utf8') === html; console.log(same ? '설명서가 게임 데이터와 같습니다' : '!! 설명서가 낡았습니다. node tools/build-manual.mjs로 다시 만드세요'); process.exit(same ? 0 : 1); }
writeFileSync(new URL('manual/index.html', root), html); const used = new Set([...html.matchAll(/img\/([\w]+\.webp)/g)].map(m => m[1])); console.log(`manual/index.html ${html.length >> 10}KB, 장 ${S.length}, 그림 ${used.size}`, '안 쓰는 그림:', [...have].filter(f => !used.has(f)).join(' ') || '없음');
