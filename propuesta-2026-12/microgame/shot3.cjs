const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1240,height:1300},deviceScaleFactor:2});
await p.goto('file://'+__dirname+'/mock3.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.screenshot({path:'mockup3.png',fullPage:true});
// fotogramas sueltos a resolución nativa
const q=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await q.goto('file://'+__dirname+'/mock3.html');await q.evaluate(()=>{document.body.classList.add('solo');
 for(const id of ['A','B']){const f=document.getElementById(id);document.body.appendChild(f);}
 document.querySelector('h1').remove();document.querySelector('.sub').remove();document.querySelector('.row').remove();});
await q.evaluate(()=>document.fonts.ready);await q.waitForTimeout(300);
for(const id of ['A','B']){await q.evaluate(i=>{for(const f of document.querySelectorAll('.frame'))f.style.display=f.id===i?'block':'none'},id);
 await q.screenshot({path:`fotograma-${id}.png`,clip:{x:0,y:0,width:1080,height:1920}});}
await b.close();})();
