// 매 순간의 갱신과 그리기
import { mode } from './mode.js';
import { G, emit } from '../core/g.js';
import { put, place } from './grid.js';
import { updCombat } from './combat.js';
import { updPlayer, updLoot } from './player.js';
import { wearTick } from './wear.js';
import { trackTick } from './track.js';
import { R, rnd, dist2 } from '../core/util.js';
import { part } from '../gfx/fx.js';
import { removeEnt, updMob, label } from './ents.js';
import { respawn } from './spawn.js';
import { updPosts, updWar } from './post.js';
import { updSiege } from './siege.js';
import { world } from './realm.js';
import { attachNear, detachFar, go } from './travel.js';
import { updTrial } from './tower.js';
import { AUTOSAVE } from '../data/rules.js';
import { save } from './save.js';
import { setMood, sfx } from '../core/audio.js';
import { inTown } from './act.js';
import { drawOverlay } from '../gfx/overlay.js';
let labT = 0,
  saveT = 0,
  attT = 0,
  moodT = 0;
export function update(dt) {
  if (G.over && (G.overT = (G.overT || 0) + dt) > 2.4) {
    G.paused = true;
    return;
  }
  const p = G.p;
  G.time += dt;
  G.dt = dt;
  G.s.t += dt;
  put(p);
  updCombat(dt);
  updPlayer(dt);
  wearTick(dt);
  trackTick(dt);
  for (let i = G.ents.length - 1; i >= 0; i--) {
    const e = G.ents[i];
    if (!e || e.kind === 'player') continue;
    if (e.kind === 'mob' && !e.tgt && !e.dead && !e.war && !e.side && Math.abs(e.x - p.x) + Math.abs(e.z - p.z) > 40) continue;
    /* 적이 수천이라, 멀리서 쉬는 적을 가장 먼저 건너뛴다 */ if (e.kind === 'npc') {
      e.stT += dt;
      if (e.corpse && R() < dt * 7)
        part(e.x + rnd(-0.5, 0.5), G.map.h(e.x, e.z) + 0.1, e.z + rnd(-0.5, 0.5), 0, 1.6, 0, 1.3, 0.22, '#ffb090', 1, { g: 0 });
      continue;
    }
    if (e.dead) {
      if (e.kind === 'gate') continue;
      e.stT += dt;
      e.dieT += dt;
      if (e.immortal) {
        e.hidden = e.dieT > 1.5;
        if (e.hidden && e.m) G.gfx.detach(e);
        if ((e.revT -= dt) <= 0) {
          e.dead = false;
          e.hidden = false;
          e.hp = e.maxhp;
          e.st = 'idle';
          place(e, ...G.map.near(p.x, p.z, 2));
        }
        continue;
      }
      if (e.dieT > 1.7) e.fade = Math.max(0, 1 - (e.dieT - 1.7) * 2);
      if (e.dieT > 2.2) removeEnt(e);
      continue;
    }
    if (e.kind === 'gate') continue;
    put(e);
    updMob(e, dt);
  }
  updLoot(dt);
  for (let i = respawn.length - 1; i >= 0; i--) if ((respawn[i].t -= dt) <= 0) respawn.splice(i, 1)[0].f();
  if (G.map.type === 'field') {
    updPosts(dt);
    updWar(dt);
  }
  updSiege(dt);
  updTrial(dt);
  world(dt);
  if ((attT -= dt) <= 0) {
    attT = 0.1;
    attachNear(3);
  }
  if ((labT -= dt) <= 0) {
    labT = 1;
    detachFar();
    for (const e of G.ents) if (e.kind !== 'player') label(e);
  }
  if ((saveT += dt) > AUTOSAVE) {
    saveT = 0;
    save();
  }
  if ((moodT -= dt) <= 0) {
    moodT = 2;
    if (mode().roam)
      setMood(
        mode().mood ||
          (G.war && dist2(p.x, p.z, G.map.posts[G.war.i].x, G.map.posts[G.war.i].z) < 20 ? 'war' : inTown() ? 'town' : 'field'),
      );
  }
  if (!p.dead) {
    let hit = false;
    for (const q of G.map.portals)
      if (dist2(p.x, p.z, q.x, q.z) < 1.15) {
        hit = true;
        const c = p.cmd,
          want = c ? c.t === 'move' && (c.portal === q || (!G.auto && (!p.path?.length || dist2(...p.path.at(-1), q.x, q.z) < 1.8))) : !G.auto;
        if (!want) {
          if (c) p.portalLock = 1;
        } else if (!p.portalLock) {
          // 유해나 적에게 가다 스친 출입구로는 넘어가지 않는다
          sfx('port');
          emit('fade');
          go(q.to);
          return;
        }
      }
    if (!hit) p.portalLock = 0;
  }
}
let lastT = 0;
export function loop(t) {
  requestAnimationFrame(loop);
  const raw = (t - lastT) / 1000;
  lastT = t;
  if (!G.p || !G.map) return;
  let dt = Math.min(raw, 0.1) * G.speed;
  if (!G.paused) {
    while (dt > 0) {
      const d = Math.min(dt, 0.05);
      update(d);
      dt -= d;
    }
  }
  G.gfx.update(Math.min(raw, 0.05));
  drawOverlay(Math.min(raw, 0.05));
  emit('frame', raw);
}
