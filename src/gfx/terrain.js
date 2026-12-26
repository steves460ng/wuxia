import * as THREE from 'three';
import { grassTex, dirtTex, rockTex, paveTex, snowTex } from './textures.js';
import { wind } from './props.js';
import { BIOME, THEME } from '../data/world.js';
import { shade } from './textures.js';
import { clamp } from '../core/util.js';
// 네 가지 바닥을 가중치로 섞는 지형 재질. 땅과 물의 재질은 하나씩 만들어 끝까지 쓴다. 맵마다 버리면 똑같은 셰이더를 다시 컴파일하느라 멈춘다
const TX = { tA: { value: null }, tB: { value: null }, tC: { value: null }, tD: { value: null } };
let ground, water;
function groundMat(t) {
  Object.values(TX).forEach((u, i) => (u.value = t[i]));
  return (ground ||= mkGround());
}
function mkGround() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, TX);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vW; varying vec3 vP; uniform sampler2D tA,tB,tC,tD;').replace('#include <map_fragment>', `
vec2 U=vP.xz/7.; vec3 a=mix(texture2D(tA,U).rgb,texture2D(tA,U*.31+.37).rgb,.35), b=texture2D(tB,U).rgb, c=texture2D(tC,U*.9).rgb, d=texture2D(tD,U*1.1).rgb;
float big=texture2D(tA,U*.07).g; a*=.75+.9*big;
vec4 w=vW; float la=dot(a,vec3(.33)); w.y=smoothstep(.32,.62,w.y+(la-.12)*-.8+(dot(b,vec3(.33))-.2)*.4); w.z=smoothstep(.3,.6,w.z+(dot(c,vec3(.33))-.2)*.7); w.w=smoothstep(.4,.6,w.w+(dot(d,vec3(.33))-.2)*.35);
vec3 col=mix(a,b,w.y); col=mix(col,c,w.z); col=mix(col,d,w.w); diffuseColor.rgb*=col*vW.x;`);
  };
  return m;
}
// 지형은 조각(CH×CH칸)으로 나눠 화면 둘레만 만든다. 법선은 높이 차로 구해 조각 사이에 이음매가 없다
export const CH = 36;
export function terrain(map) {
  const { W, H } = map, dg = map.type === 'dungeon', pad = dg ? 0 : 14;
  let t; if (dg) { const T = THEME[map.theme]; t = [paveTex(T.f, 1), dirtTex(shade(T.f, .8)), rockTex(T.w), paveTex(shade(T.f, 1.25))]; } else { const B = BIOME[map.biome]; t = [map.biome === 'snow' ? snowTex(...B.g) : grassTex(...B.g), dirtTex(B.d), rockTex(B.k), paveTex(map.biome === 'snow' ? '#8f979e' : '#978d7a')]; }
  const mat = groundMat(t);
  return { mat, tile(cx, cz) {
    const x0 = Math.max(cx * CH, -pad), z0 = Math.max(cz * CH, -pad), nx = Math.min((cx + 1) * CH, W + pad) - x0, nz = Math.min((cz + 1) * CH, H + pad) - z0; if (nx <= 0 || nz <= 0) return null;
    const idx = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (dg && !map.floorNear(x0 + i, z0 + j)) continue; const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } if (!idx.length) return null;
    const s = nx + 3, q = new Float32Array(s * (nz + 3)), n = (nx + 1) * (nz + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), w = new Float32Array(n * 4); let k = 0;
    for (let j = 0; j <= nz + 2; j++) for (let i = 0; i <= nx + 2; i++) { const x = x0 + i - 1, z = z0 + j - 1, g = map.ground(x, z); q[j * s + i] = g.h; if (!i || !j || i > nx + 1 || j > nz + 1) continue; pos[k * 3] = x; pos[k * 3 + 1] = g.h; pos[k * 3 + 2] = z; w.set([g.ao ?? 1, g.dirt || 0, g.rock || 0, g.pave || 0], k * 4); k++; }
    k = 0; for (let j = 1; j <= nz + 1; j++) for (let i = 1; i <= nx + 1; i++, k += 3) { const c = j * s + i, a = (q[c - 1] - q[c + 1]) / 2, b = (q[c - s] - q[c + s]) / 2, l = Math.hypot(a, 1, b); nor[k] = a / l; nor[k + 1] = 1 / l; nor[k + 2] = b / l; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setIndex(idx); const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.userData.og = 1; return mesh;
  } };
}
export function buildWater(map, y, color, lava) {
  let g; if (map.type === 'dungeon') { const v = [], ix = []; for (let z = 0; z < map.H; z++) for (let x = 0; x < map.W; x++) if (map.floorAt(x, z) && Math.min(map.h(x, z), map.h(x + .99, z), map.h(x, z + .99), map.h(x + .99, z + .99)) < y + .02) { const k = v.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v.push(x + a - map.W / 2, 0, z + b - map.H / 2); ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); } else { g = new THREE.PlaneGeometry(map.W + 28, map.H + 28); g.rotateX(-Math.PI / 2); }
  const m = water ||= new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uC: { value: new THREE.Color() }, uL: { value: 0 } }]), vertexShader: `varying vec3 vP;
#include <fog_pars_vertex>
void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vec4 mvPosition=viewMatrix*vec4(vP,1.); gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec3 vP; uniform vec3 uC; uniform float uL,uT;
#include <fog_pars_fragment>
float h2(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP.xz; float t=uT; float a=n2(p*1.1+vec2(t*.35,t*.2)),b=n2(p*2.3-vec2(t*.3,-t*.25)),c=abs(a+b-1.); float ca=pow(1.-c,9.); float gl=pow(n2(p*5.+t*.7)*n2(p*4.3-t*.6),3.5)*5.;
vec3 col=uL>.5?mix(uC*.25,uC*2.6+vec3(.5,.25,0.),ca*.9+.12):uC*(.55+.35*a)+vec3(.55,.7,.75)*ca*.12+gl*.3; gl_FragColor=vec4(col,uL>.5?1.:.8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  m.uniforms.uT = wind; m.uniforms.uC.value.set(color); m.uniforms.uL.value = lava ? 1 : 0; const w = new THREE.Mesh(g, m); w.position.set(map.W / 2, y, map.H / 2); return w;
}
