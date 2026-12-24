// 시험 하나 실행: node tools/test/play.mjs <폭> <높이> <터치 0|1> <시험 이름> [인자…]
// 환경 변수: URL(기본 http://localhost:8123/, 게시본은 https://steves460ng.github.io/wuxia/), OUT(화면 사진 폴더), DSF(사진 배율)
// 시험 파일은 export default async (page, shot, args) 모양이다
import { createRequire } from 'module'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , w, h, touch, name, ...rest] = process.argv, dir = path.dirname(fileURLToPath(import.meta.url)), url = process.env.URL || 'http://localhost:8123/', base = new URL(url).pathname.replace(/\/$/, ''), t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wuxia-')), out = process.env.OUT || path.join(os.tmpdir(), 'wuxia-shots'); fs.mkdirSync(out, { recursive: true });
for (const f of ['prep', name]) fs.writeFileSync(path.join(tmp, f + '.mjs'), fs.readFileSync(path.join(dir, f + '.mjs'), 'utf8').replaceAll("import('/src", `import('${base}/src`)); // 게시본은 주소 앞부분이 달라 모듈 경로를 맞춘다
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: touch === '1', isMobile: touch === '1', deviceScaleFactor: +process.env.DSF || 1 }), p = await c.newPage(), seen = {};
const say = (k, t) => { if (/GPU stall|GL Driver/.test(t) || seen[t]) return; seen[t] = 1; console.log(k, t.slice(0, 600)); };
p.on('console', m => { if (m.type() !== 'log') say(m.type(), m.text()); }); p.on('pageerror', e => say('ERR', e.stack));
try { await p.goto(url); await (await import(pathToFileURL(path.join(tmp, name + '.mjs')))).default(p, async (n, o = {}) => { n = path.basename(n, '.png') + '.png'; await p.screenshot({ path: path.join(out, n), ...o }); console.log('shot', path.join(out, n), sec()); }, rest); }
catch (e) { console.log('FAIL', e.message.slice(0, 500)); process.exitCode = 1; }
await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); console.log('done', sec());
