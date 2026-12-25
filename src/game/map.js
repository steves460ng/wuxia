// 맵 만들기의 입구. 공통 틀은 map-core.js, 길 찾기는 map-path.js, 종류별 모양은 map-field·dungeon·arena.js
import { mapInfo } from '../data/world.js';
import { field } from './map-field.js';
import { siege, arena } from './map-arena.js';
import { dungeon } from './map-dungeon.js';
export function genMap(id) {
  const t = mapInfo(id).type;
  return t === 'field' ? field(id) : t === 'siege' ? siege(id) : t === 'arena' ? arena(id) : dungeon(id);
}
