// 창 두 개 시험: node tools/test/play.mjs 390 800 1 windows1 x
const src=p=>p.url().includes('github.io')?'/wuxia/src':'/src';
const nw=async(c,u)=>{const p=await c.newPage();p.on('pageerror',e=>console.log('ERR2',e.stack.slice(0,300)));await p.goto(u);await p.waitForFunction("window.__ok",null,{timeout:40000});await p.evaluate(()=>{G.gfx.update=()=>{}});return p};
const mk=(p,name,ev)=>p.evaluate(([name,ev])=>{document.querySelector('[data-new]').click();const n=document.querySelector('#nm');n.value=name;n.dispatchEvent(new Event('input',{bubbles:true}));const h=document.querySelector('[data-h]');if((h.getAttribute('aria-checked')==='true')!==ev)h.click();document.querySelector('[data-make]').click()},[name,ev]);
const S=(p,i=0)=>p.evaluate(i=>{const s=JSON.parse(localStorage.getItem('wuxia.v1.slot'+i));return s&&[s.name,s.gold,s.lv]},i);
const go=(p,i=0)=>p.evaluate(i=>document.querySelector(`[data-go="${i}"]`).click(),i);
const V=p=>p.evaluate(()=>[!!document.querySelector('#stale'),G.paused,!!G.noSave]);
const ok=(n,c,x)=>console.log(c?'통과':'!!실패',n,JSON.stringify(x));
export default async(a,shot)=>{const c=a.context(),u=a.url();let s;await a.waitForFunction("window.__ok",null,{timeout:40000});await a.evaluate(()=>{G.gfx.update=()=>{}});await mk(a,'가나',false);await a.waitForTimeout(300);
const d=await nw(c,u);await d.waitForTimeout(300);
const e=await nw(c,u);await d.evaluate(()=>{document.querySelector('[data-new]').click()});await mk(e,'다라',true);await e.waitForTimeout(500);ok('다른 인물은 함께 가능',!(await V(a))[0]&&!(await V(e))[0],[await V(a),await V(e)]);
await d.evaluate(()=>{const n=document.querySelector('#nm');n.value='마바';n.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-make]').click()});await d.waitForTimeout(300);s=await S(d,1);ok('같은 빈 자리에 만들어도 안 덮음',s[0]==='다라',s);
await d.evaluate(()=>{document.querySelector('[data-del="0"]').click();document.querySelector('[data-dely]').click()});await a.waitForTimeout(900);await a.waitForFunction("window.__ok",null,{timeout:40000});ok('지운 인물 되살아나지 않음',await S(d,0)===null,await S(d,0));
}
