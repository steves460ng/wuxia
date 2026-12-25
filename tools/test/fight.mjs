import {prep} from './prep.mjs';
export default async(p,shot,[tag])=>{await prep(p,'paeng',20,1);await p.evaluate(()=>{M.go('r0');M.close();G.paused=false;G.auto=false;const e=G.ents.filter(e=>e.kind==='mob'&&e.hp>0&&!e.friendly).sort((a,b)=>b.lv-a.lv)[0];M.place(G.p,...G.map.near(e.x+3,e.z,1))});await p.waitForTimeout(600);
const touch=await p.evaluate(()=>document.body.classList.contains('touch'));console.log(tag,'버튼',await p.evaluate(()=>[document.querySelector('#auto').innerText,!!document.querySelector('#atk')]));
if(!touch){await p.keyboard.press('Space');await p.waitForTimeout(200);console.log(tag,'스페이스',await p.evaluate(()=>[G.p.cmd?.t,G.auto]))}
await p.locator('#auto').click();await p.waitForTimeout(2500);console.log(tag,'켬',await p.evaluate(()=>[G.auto,document.querySelector('#auto').className,G.p.cmd?.t]));await shot(tag+'.png');await p.locator('#auto').click();console.log(tag,'끔',await p.evaluate(()=>G.auto))}
