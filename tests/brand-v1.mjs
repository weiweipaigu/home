import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';

const root=resolve('.'),output=resolve('qa-output/brand-v1');
const fixture=await readFile(resolve(root,'tests/brand-v1-fixture.html'),'utf8');
await mkdir(output,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html; charset=utf-8','.webp':'image/webp','.png':'image/png','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  if(u.pathname==='/'){
   const variant=u.searchParams.get('page')||'explore';
   let body=fixture.replaceAll('data-ww-page="explore"','data-ww-page="'+variant+'"');
   if(variant==='home'){
    body=body.replace(' data-ww-theme-page','').replace('<body>','<body style="background:#14251f;color:#fffdf5">').replace('<label class="ww-theme-control">','<label hidden class="ww-theme-control">').replace(/<label hidden class="ww-theme-control">.*?<\/label>/s,'')
      .replace('data-ww-link="home" href="https://www.weiweipaigu.com/"><span>首頁','data-ww-link="home" data-site-link="nav_home_url" href="#top"><span data-site-text="nav_home_label">CMS 首頁')
      .replace(/<a data-ww-link="shopping"[^>]*>.*?<\/a>/s,'')
      .replace('data-ww-footer-links aria-label="頁尾連結">','data-ww-footer-links aria-label="頁尾連結"><a href="https://shopping.weiweipaigu.com/">合作商品</a>');
   }
   if(u.searchParams.has('nojs'))body=body.replace('<script src="/shared/brand-v1.js" defer></script>','');
   return res.writeHead(200,{'Content-Type':types['.html']}).end(body);
  }
  const path=resolve(root,'.'+decodeURIComponent(u.pathname));
  if(!path.startsWith(root+sep) || !types[extname(path)])return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':types[extname(path)]}).end(await readFile(path));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const profile=await mkdtemp(resolve(tmpdir(),'wei-brand-chrome-'));
const browser=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let browserLog='',ws;browser.stderr.on('data',b=>browserLog=(browserLog+b).slice(-2000));browser.on('error',e=>browserLog+=e.message);
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let port;for(let i=0;i<150&&browser.exitCode===null;i++){try{port=Number((await readFile(resolve(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(port)break;}catch{}await pause(100);}
 assert.ok(port,'Chrome did not start: '+browserLog);
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 let seq=0;const pending=new Map(),errors=[];
 const call=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,{res,rej});ws.send(JSON.stringify({id,method,params}));});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const q=pending.get(m.id);if(q){pending.delete(m.id);m.error?q.rej(Error(JSON.stringify(m.error))):q.res(m.result);}}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.text);}else if(m.method==='Fetch.requestPaused'){const p=m.params;if(p.request.url.startsWith(base)||p.request.url.startsWith('data:'))void call('Fetch.continueRequest',{requestId:p.requestId});else void call('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'});}});
 await call('Page.enable');await call('Runtime.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 async function waitFor(expression){for(let i=0;i<75;i++){try{if(await js(expression))return;}catch{}await pause(100);}throw Error('Timed out: '+expression);}
 async function navigate(params=''){await call('Page.navigate',{url:base+params});await waitFor('location.href==='+JSON.stringify(base+params)+'&&document.readyState==="complete"&&document.querySelector(".ww-brand img").naturalWidth>0');}
 async function mode(value){await js(`(()=>{const el=document.querySelector('[data-ww-theme-control]');el.value=${JSON.stringify(value)};el.dispatchEvent(new Event('change'));})()`);}
 async function capture(name){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(resolve(output,name+'.png'),Buffer.from(r.data,'base64'));}
 const links=['home','explore','calendar','shopping','about'];
 const urls=['https://www.weiweipaigu.com/','https://explore.weiweipaigu.com/','https://calendar.weiweipaigu.com/','https://shopping.weiweipaigu.com/','https://about.weiweipaigu.com/'];
 for(const [width,height,mobile] of [[1280,800,false],[390,844,true],[320,640,true]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await navigate('?page=explore');
  for(const theme of ['day','night']){
   await mode(theme);
   const state=await js(`(()=>{const bounds=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height,width:r.width}};return {theme:document.documentElement.dataset.wwTheme,scroll:document.documentElement.scrollWidth,viewport:innerWidth,nav:[...document.querySelectorAll(".ww-nav a")].map(a=>({key:a.dataset.wwLink,href:a.href,current:a.getAttribute("aria-current"),...bounds(a)})),brand:bounds(document.querySelector(".ww-brand")),control:bounds(document.querySelector("[data-ww-theme-control]")),footer:[...document.querySelectorAll(".ww-footer a")].map(a=>a.href),font:getComputedStyle(document.querySelector(".ww-header")).fontFamily,button:bounds(document.querySelector(".ww-button"))}})()`);
   assert.equal(state.theme,theme);assert.ok(state.scroll<=width,JSON.stringify(state));assert.deepEqual(state.nav.map(n=>n.key),links);assert.deepEqual(state.nav.map(n=>n.href),urls);assert.equal(state.nav.filter(n=>n.current==='page').length,1);assert.equal(state.nav.find(n=>n.current==='page').key,'explore');
   for(const el of [...state.nav,state.brand,state.control,state.button])assert.ok(el.left>=-1&&el.right<=width+1&&el.height>=44&&el.width>=44,JSON.stringify(el));
   assert.deepEqual(state.footer,['https://privacy.weiweipaigu.com/','https://terms.weiweipaigu.com/']);
   await capture('explore-'+width+'-'+theme);
  }
  await navigate('?page=explore&reload=1');assert.equal(await js("document.documentElement.dataset.wwTheme"),'night','theme retained during page navigation');
  await mode('auto');const expect=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',hourCycle:'h23'}).format(new Date()));assert.equal(await js('document.documentElement.dataset.wwTheme'),expect>=6&&expect<18?'day':'night');
  await call('Input.dispatchKeyEvent',{type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.ok(await js("document.activeElement.matches('.ww-brand,.ww-nav a,[data-ww-theme-control],.ww-button,.ww-footer a')"),'keyboard focus reaches an interactive element');
  await navigate('?page=home');
  assert.equal(await js('document.documentElement.hasAttribute("data-ww-theme")'),false,'Home remains independent');
  assert.deepEqual(await js('[...document.querySelectorAll(".ww-nav a")].map(a=>a.dataset.wwLink)'),['home','explore','calendar','about']);
  assert.equal(await js('document.querySelector("[data-ww-link=home]").getAttribute("href")'),'#top');
  assert.equal(await js('document.querySelector("[data-site-text=nav_home_label]").textContent'),'CMS 首頁');
  assert.equal(await js('document.querySelector(".ww-footer a").href'),'https://shopping.weiweipaigu.com/');
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));
  assert.ok(await js('[...document.querySelectorAll(".ww-nav a")].every(a=>{const r=a.getBoundingClientRect();return r.width>=44&&r.height>=44&&r.left>=0&&r.right<=innerWidth})'), 'all Home links visible');
  if(width===390)await capture('home-390');
  await navigate('?page=booking');assert.equal(await js('document.querySelectorAll(".ww-nav [aria-current=page]").length'),0);
  await navigate('?page=explore&nojs=1');assert.equal(await js('document.querySelectorAll(".ww-nav a").length'),5);assert.equal(await js('document.querySelector("[data-ww-theme-control]").disabled'),true);
  assert.ok(await js('document.documentElement.scrollWidth<=innerWidth'));assert.deepEqual(errors,[]);
  console.log(width+'px: day/night, 5 links, current page, Home 4 links & CMS, footer, no-JS and keyboard OK');
 }
}finally{ws?.close();browser.kill();server.close();await pause(200);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
function lum(hex){const a=hex.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
for(const [fg,bg] of [['18332d','f3f6f5'],['47625c','f3f6f5'],['17666b','f3f6f5'],['ffffff','126b70'],['e8f2ee','142832'],['b3cbc6','142832'],['9de2dc','142832'],['e2efeb','183d36'],['bed8d1','183d36'],['18332d','ffd478']]){
 const a=lum(fg),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert.ok(ratio>=4.5,`contrast #${fg} on #${bg} = ${ratio}`);
 console.log('#'+fg+' / #'+bg+': '+ratio.toFixed(2)+':1');
}
