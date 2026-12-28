// 규칙 숫자: 게임 코드, 화면 문구, 플레이 설명서(tools/build-manual.mjs)가 함께 읽는다. 밸런스 숫자는 src/config에 있고 여기서는 이름만 붙인다
// 고치면 게임과 게임 속 문구는 저절로 맞는다. 설명서는 다시 만든다. src/config 말고는 불러오지 않는다
import WAR from '../config/war.js';
import ENH from '../config/enhance.js';
import LOOT from '../config/reward.js';
import HERO from '../config/hero.js';
import MATE from '../config/ally.js';
import WORLD from '../config/world.js';
import TOWER from '../config/tower.js';
import FOE from '../config/foe.js';
import GEAR from '../config/gear.js';
import CARDS from '../config/card.js';
// ── 맵 ──
// 맵 판과 그 판의 가로·세로 배수. 맵의 크기나 배치를 바꾸면 새 판을 더하고 MAPV를 올린다. 예전 판의 저장된 자리와 유해는 배수를 보고 옮긴다
export const WIDTHS = { 1: 1, 5: 5 }, MAPV = 5, WIDE = WIDTHS[MAPV];
export const SEA = -.38;   // 들판의 수면. 그림, 지도, 길 막힘이 함께 쓴다
export const WADE = SEA;   // 걸을 수 있는 가장 낮은 바닥. 수면과 같아 물속은 막히고 물가의 마른 땅은 걷는다
export const SHORE = -.3;  // 이보다 낮으면 물가로 보고 물건을 놓지 않는다. 바꾸면 맵 배치가 달라진다
export const POOL = -.32;  // 던전 웅덩이의 수면
// ── 공성전과 거점 ──
export const SIEGE = WAR.siege, AID = WAR.aid, LAND = WAR.land, VAULT = WAR.income.vault;
export const POST = { ...WAR.post, walk: 30, tries: 24 }; // 공격대가 나타날 자리에서 거점까지 걷는 거리의 한도와 다시 뽑는 횟수(#198)
// ── 그 밖 ──
export const RESPAWN = FOE.respawn, DEEPLV = WORLD.deepLv, TRIAL = { t: TOWER.t, up: TOWER.up }, ALLY = { merc: MATE.merc.t, friend: MATE.friend.t };
export const AWAY = LOOT.away, REP = LOOT.fame, DEATHXP = HERO.deathXp, SHOP = GEAR.shop;
export const FUSE = ENH.fuse, MAKE = ENH.make, SYNTH = CARDS.synth, SHARD = { per: ENH.make.stone.shard, ...LOOT.shard };
export const AUTOSAVE = 20;     // 저장하는 간격(초)
export const STOREMAX = 100;    // 창고 칸
// ── 문구 ──
export const pc = v => +(v * 100).toFixed(2) + '%', mins = s => s / 60 + '분';
