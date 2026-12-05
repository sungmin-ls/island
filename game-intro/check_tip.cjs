const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files"]});
  const p=await b.newPage({viewport:{width:1024,height:576}});
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  for(let i=0;i<40;i++){const s=await p.evaluate(()=>({qa:!!window.__qa,fw:!!(window.FishWorld&&window.FishWorld.ready)}));if(s.qa&&s.fw)break;await sleep(1000);}
  await p.evaluate(()=>{window.__qa.set(20,6,undefined,"walk");window.__qa.autoWalkTo("水屋");});
  await sleep(400);
  const r=await p.evaluate(()=>{
    const el=document.getElementById("autowalk"),cs=getComputedStyle(el),r=el.getBoundingClientRect();
    return {cls:el.className,inlineStyle:el.getAttribute('style'),text:el.textContent,opacity:cs.opacity,display:cs.display,visibility:cs.visibility,zIndex:cs.zIndex,rect:{x:r.x,y:r.y,w:r.width,h:r.height},bodyCls:document.body.className};
  });
  console.log(JSON.stringify(r,null,1));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
