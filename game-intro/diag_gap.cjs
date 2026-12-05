const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files"]});
  const p=await b.newPage({viewport:{width:800,height:450}});
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  for(let i=0;i<40;i++){const s=await p.evaluate(()=>({qa:!!window.__qa,fw:!!(window.FishWorld&&window.FishWorld.ready)}));if(s.qa&&s.fw)break;await sleep(1000);}
  const r=await p.evaluate(()=>{
    const q=window.__qa;
    const pts=[];
    for(let z=16.5;z<=20.2;z+=0.3){
      q.set(34.5,z,undefined,"walk");
      q.key("w",true);q.cam(0); // 朝 -Z? 改朝 +Z
      q.cam(Math.PI);
      q.step(1/60,6);
      const g=q.get();
      pts.push({z:+z.toFixed(1),mx:+g.x.toFixed(2),mz:+g.z.toFixed(2),surf:g.surface,mode:g.mode});
    }
    return pts;
  });
  console.log(JSON.stringify(r));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
