const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--disable-features=CalculateNativeWinOcclusion"]});
  const p=await b.newPage({viewport:{width:800,height:450}});
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  for(let i=0;i<40;i++){const s=await p.evaluate(()=>({qa:!!window.__qa,fw:!!(window.FishWorld&&window.FishWorld.ready)}));if(s.qa&&s.fw)break;await sleep(1000);}
  await p.evaluate(()=>window.__qa.set(20,6,undefined,"walk"));
  await p.evaluate(()=>window.__qa.autoWalkTo("水屋"));
  console.log("ST0",JSON.stringify(await p.evaluate(()=>window.__qa.autoWalkState())));
  const trace=[];
  for(let i=0;i<600;i++){
    await p.evaluate(()=>window.__qa.step(1/60,3));
    const s=await p.evaluate(()=>({p:window.__qa.get(),a:window.__qa.autoWalkState()}));
    if(i%20===0)trace.push({i,x:+s.p.x.toFixed(1),z:+s.p.z.toFixed(1),idx:s.a?s.a.idx:"DONE",stuck:s.a?+s.a.stuck.toFixed(2):"-"});
    if(!s.a){console.log("ENDED at",i);break;}
  }
  console.log("TRACE",JSON.stringify(trace));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
