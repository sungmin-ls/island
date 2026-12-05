const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files","--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--disable-features=CalculateNativeWinOcclusion"]});
  const p=await b.newPage({viewport:{width:800,height:450}});
  const errs=[];p.on("pageerror",e=>errs.push(String(e).slice(0,150)));
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  for(let i=0;i<40;i++){const s=await p.evaluate(()=>({qa:!!window.__qa,fw:!!(window.FishWorld&&window.FishWorld.ready)}));if(s.qa&&s.fw)break;await sleep(1000);}
  for(const start of [{x:28,z:14},{x:20,z:6},{x:18,z:40}]){
    await p.evaluate(s=>window.__qa.set(s.x,s.z,undefined,"walk"),start);
    await p.evaluate(()=>window.__qa.autoWalkTo("水屋"));
    const st=await p.evaluate(()=>window.__qa.autoWalkState());
    let reached=false;
    for(let i=0;i<600;i++){await p.evaluate(()=>window.__qa.step(1/60,3));const s=await p.evaluate(()=>window.__qa.autoWalkState());if(!s){reached=true;break;}}
    const end=await p.evaluate(()=>window.__qa.get());
    console.log("FROM",JSON.stringify(start),"startPts",st?st.points.length:0,"reached",reached,"end",end.x.toFixed(1),end.z.toFixed(1),"mode",end.mode,"surf",end.surface);
  }
  console.log("ERRS",errs.length,JSON.stringify(errs.slice(0,3)));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
