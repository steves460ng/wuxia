import * as THREE from 'three';
import { grassTex, dirtTex, rockTex, paveTex, snowTex } from './textures.js';
import { wind } from './props.js';
import { BIOME, THEME } from '../data/world.js';
import { shade } from './textures.js';
import { clamp } from '../core/util.js';
// 네 가지 바닥을 가중치로 섞는 지형 재질
function groundMat(t) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tA: { value: t[0] }, tB: { value: t[1] }, tC: { value: t[2] }, tD: { value: t[3] } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aW; varying vec4 vW; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vW; varying vec3 vP; uniform sampler2D tA,tB,tC,tD;').replace('#include <map_fragment>', `
vec2 U=vP.xz/7.; vec3 a=mix(texture2D(tA,U).rgb,texture2D(tA,U*.31+.37).rgb,.35), b=texture2D(tB,U).rgb, c=texture2D(tC,U*.9).rgb, d=texture2D(tD,U*1.1).rgb;
float big=texture2D(tA,U*.07).g; a*=.75+.9*big;
vec4 w=vW; float la=dot(a,vec3(.33)); w.y=smoothstep(.32,.62,w.y+(la-.12)*-.8+(dot(b,vec3(.33))-.2)*.4); w.z=smoothstep(.3,.6,w.z+(dot(c,vec3(.33))-.2)*.7); w.w=smoothstep(.4,.6,w.w+(dot(d,vec3(.33))-.2)*.35);
vec3 col=mix(a,b,w.y); col=mix(col,c,w.z); col=mix(col,d,w.w); diffuseColor.rgb*=col*vW.x;`);
  };
  return m;
}
export function buildTerrain(map) {
  const { W, H } = map, dg = map.type === 'dungeon', pad = dg ? 0 : 14, nx = W + pad * 2, nz = H + pad * 2, n = (nx + 1) * (nz + 1);
  const pos = new Float32Array(n * 3), w = new Float32Array(n * 4), idx = []; let k = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) { const x = i - pad, z = j - pad, q = map.ground(x, z); pos.set([x, q.h, z], k * 3); w.set([q.ao ?? 1, q.dirt || 0, q.rock || 0, q.pave || 0], k * 4); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (dg && !map.floorNear(i, j)) continue; const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setIndex(idx); g.computeVertexNormals();
  let t; if (dg) { const T = THEME[map.theme]; t = [paveTex(T.f, 1), dirtTex(shade(T.f, .8)), rockTex(T.w), paveTex(shade(T.f, 1.25))]; } else { const B = BIOME[map.biome]; t = [map.biome === 'snow' ? snowTex(...B.g) : grassTex(...B.g), dirtTex(B.d), rockTex(B.k), paveTex(map.biome === 'snow' ? '#8f979e' : '#978d7a')]; }
  const mesh = new THREE.Mesh(g, groundMat(t)); mesh.receiveShadow = true; return mesh;
}
export function buildWater(map, y, color, lava) {
  let g; if (map.type === 'dungeon') { const v = [], ix = []; for (let z = 0; z < map.H; z++) for (let x = 0; x < map.W; x++) if (map.floorAt(x, z) && Math.min(map.h(x, z), map.h(x + .99, z), map.h(x, z + .99), map.h(x + .99, z + .99)) < y + .02) { const k = v.length / 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v.push(x + a - map.W / 2, 0, z + b - map.H / 2); ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); } else { g = new THREE.PlaneGeometry(map.W + 28, map.H + 28); g.rotateX(-Math.PI / 2); }
  const m = new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uC: { value: new THREE.Color(color) }, uL: { value: lava ? 1 : 0 } }]), vertexShader: `varying vec3 vP;
#include <fog_pars_vertex>
void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vec4 mvPosition=viewMatrix*vec4(vP,1.); gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, fragmentShader: `varying vec3 vP; uniform vec3 uC; uniform float uL,uT;
#include <fog_pars_fragment>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ vec2 p=vP.xz; float t=uT; float a=n2(p*1.1+vec2(t*.35,t*.2)),b=n2(p*2.3-vec2(t*.3,-t*.25)),c=abs(a+b-1.); float ca=pow(1.-c,9.); float gl=pow(n2(p*5.+t*.7)*n2(p*4.3-t*.6),3.5)*5.;
vec3 col=uL>.5?mix(uC*.25,uC*2.6+vec3(.5,.25,0.),ca*.9+.12):uC*(.55+.35*a)+vec3(.55,.7,.75)*ca*.12+gl*.3; gl_FragColor=vec4(col,uL>.5?1.:.8);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  m.uniforms.uT = wind; const w = new THREE.Mesh(g, m); w.position.set(map.W / 2, y, map.H / 2); return w;
}
