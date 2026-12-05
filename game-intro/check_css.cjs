const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files"]});
  const p=await b.newPage({viewport:{width:1024,height:576}});
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  for(let i=0;i<40;i++){const s=await p.evaluate(()=>({qa:!!window.__qa,fw:!!(window.FishWorld&&window.FishWorld.ready)}));if(s.qa&&s.fw)break;await sleep(1000);}
  const r=await p.evaluate(()=>{
    const el=document.getElementById("autowalk");
    const rules=[];
    for(const sheet of document.styleSheets){
      let rs;try{rs=sheet.cssRules}catch(e){continue}
      for(const rule of rs){if(rule.selectorText&&/autowalk|\.ui/.test(rule.selectorText))rules.push(rule.cssText.slice(0,200));}
    }
    el.classList.add("on");
    return {rules, matches:el.matches("#autowalk.on"), opacityNow:getComputedStyle(el).opacity, styleCount:document.styleSheets.length};
  });
  console.log(JSON.stringify(r,null,1));
  await sleep(1000);
  console.log("after1s:",await p.evaluate(()=>getComputedStyle(document.getElementById("autowalk")).opacity));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
