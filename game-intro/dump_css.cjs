const path=require("path");
const {chromium}=require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE="file:///"+path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g,"/");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--allow-file-access-from-files"]});
  const p=await b.newPage({viewport:{width:1024,height:576}});
  await p.goto(BASE,{waitUntil:"domcontentloaded",timeout:60000});
  await sleep(2000);
  const r=await p.evaluate(()=>{
    const out=[];
    document.styleSheets.forEach((sheet,si)=>{
      let rs;try{rs=sheet.cssRules}catch(e){out.push({sheet:si,err:String(e).slice(0,80)});return}
      for(const rule of rs){const t=rule.cssText||"";if(/opacity/.test(t)&&(/!important/.test(t)||/\.ui/.test(t)||/autowalk/.test(t)))out.push({sheet:si,text:t.slice(0,220)});}
    });
    return out;
  });
  console.log(JSON.stringify(r,null,1));
  await b.close();
})().catch(e=>console.error("FATAL",String(e).slice(0,400)));
