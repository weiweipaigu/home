import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';

const root=resolve('.'), out=resolve('qa-output'), destination='https://forest.weiweipaigu.com/';
await mkdir(out,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.css':'text/css','.mp4':'video/mp4'};
const server=createServer(async(req,res)=>{try{let p=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(p===root)p=resolve(root,'index.html');if(!p.startsWith(root+sep))return res.writeHead(403).end();const b=await readFile(p);res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream'}).end(b);}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const profile=await mkdtemp(resolve(tmpdir(),'home-chrome-'));
const browser=spawn(process.env.CHROME_BIN||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe']});
let browserLog='',ws;browser.stderr.on('data',b=>browserLog=(browserLog+b).slice(-2000));browser.on('error',e=>browserLog+=e.message);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let port;for(let i=0;i<150&&browser.exitCode===null;i++){try{port=Number((await readFile(resolve(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(port)break;}catch{}await sleep(100);}
 assert.ok(port,'Chrome did not start: '+browserLog);
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});
 let seq=0,links=0;const waiting=new Map(),errors=[];
 const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;waiting.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const q=waiting.get(m.id);if(q){waiting.delete(m.id);m.error?q.reject(Error(JSON.stringify(m.error))):q.resolve(m.result);}}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.text);}else if(m.method==='Fetch.requestPaused'){const p=m.params;if(p.request.url===destination&&p.resourceType==='Document'){links++;void call('Fetch.fulfillRequest',{requestId:p.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html'}],body:Buffer.from('<title>Destination verified</title>Verified target').toString('base64')});}else if(p.request.url.startsWith(base)||p.request.url.startsWith('data:'))void call('Fetch.continueRequest',{requestId:p.requestId});else void call('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'});}});
 await call('Runtime.enable');await call('Page.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 async function waitFor(expression){for(let i=0;i<75;i++){try{if(await js(expression))return;}catch{}await sleep(100);}throw Error('Timed out: '+expression);}
 async function navigate(){await call('Page.navigate',{url:base});await waitFor("document.readyState!=='loading'&&!!document.querySelector('.forest-launch-link')");}
 async function capture(name){const r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await writeFile(resolve(out,name+'.png'),Buffer.from(r.data,'base64'));}
 async function click(selector){const point=await js(`(()=>{const a=document.querySelector(${JSON.stringify(selector)});a.scrollIntoView({block:'center',behavior:'instant'});const r=a.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);await call('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
 for(const [width,height,mobile] of [[1280,800,false],[390,844,true],[320,640,true]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await navigate();
  const data=await js(`(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,right:r.right,y:r.y,bottom:r.bottom,height:r.height}};return{scroll:document.documentElement.scrollWidth,width:innerWidth,hero:rect('.forest-launch-link'),old:rect('.hero-actions .btn:first-child'),controls:rect('.hero-controls'),card:rect('.forest-game-entry'),hrefs:[...document.querySelectorAll('.forest-launch-link,.forest-game-entry')].map(a=>a.href),oldHref:document.querySelector('[data-site-link=forest_cta_url]').href}})()`);
  const nav=await js(`(()=>[...document.querySelectorAll('.nav .menu a small')].map(el=>{const css=getComputedStyle(el);return{text:el.textContent,transform:css.textTransform,spacing:parseFloat(css.letterSpacing)/parseFloat(css.fontSize)}}))()`);
  assert.deepEqual(nav.map(x=>x.text),['HOME','EXPLORE','CALENDAR','ABOUT']);
  const alignment=await js(`(()=>{const brand=getComputedStyle(document.querySelector('.nav .brand'));return{font:brand.fontFamily,weight:brand.fontWeight,transform:brand.transform,shadow:brand.textShadow,links:[...document.querySelectorAll('.nav .menu a')].map(el=>{const c=getComputedStyle(el);const a=el.querySelector('span').getBoundingClientRect(),b=el.querySelector('small').getBoundingClientRect();return{align:c.alignItems,text:c.textAlign,delta:Math.abs((a.left+a.right-b.left-b.right)/2)}})}})()`);
  assert.match(alignment.font,/Noto Sans TC/);assert.equal(alignment.weight,'700');assert.equal(alignment.transform,'none');assert.equal(alignment.shadow,'none');
  for(const link of alignment.links){assert.equal(link.align,'center');assert.equal(link.text,'center');assert.ok(link.delta<1,JSON.stringify(link));}

  for(const label of nav){assert.equal(label.transform,'uppercase');assert.ok(Math.abs(label.spacing-(width<=640?.045:.09))<.001,JSON.stringify(label));}
  assert.deepEqual(data.hrefs,[destination,destination]);assert.equal(data.oldHref,'https://explore.weiweipaigu.com/');
  assert.ok(data.scroll<=width,JSON.stringify(data));for(const k of ['hero','card'])assert.ok(data[k].x>=0&&data[k].right<=width&&data[k].height>=44,JSON.stringify(data));
  assert.ok(data.hero.bottom<=data.controls.y&&data.old.bottom<=data.controls.y,'hero buttons overlap slideshow controls: '+JSON.stringify(data));
  await capture('hero-'+width);
  const start=links;await js("document.querySelector('.forest-launch-link').focus()");await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});await waitFor("document.title==='Destination verified'");assert.equal(links,start+1);
  await navigate();await js("document.querySelector('#night').click()");assert.equal(await js("document.querySelector('#scene').dataset.mode"),'night');await js("document.querySelector('#day').click()");assert.equal(await js("document.querySelector('#scene').dataset.mode"),'day');await js("document.querySelector('[data-key=thrush]').click()");assert.equal(await js("document.querySelector('#factPopup').hidden"),false);await js("document.querySelector('#factClose').click()");
  await js("document.querySelector('.forest-game-entry').scrollIntoView({block:'center',behavior:'instant'})");
  await waitFor("document.querySelector('.forest-game-preview').complete&&document.querySelector('.forest-game-preview').naturalWidth>0");
  const image=await js(`(()=>{const im=document.querySelector('.forest-game-preview'),text=document.querySelector('.forest-game-copy'),a=im.getBoundingClientRect(),b=text.getBoundingClientRect();return{alt:im.alt,naturalWidth:im.naturalWidth,ratio:im.naturalWidth/im.naturalHeight,actualRatio:a.width/a.height,width:a.width,right:a.right,textX:b.x,textY:b.y,imageBottom:a.bottom,imageX:a.x}})()`);
  assert.ok(image.alt&&image.naturalWidth===1440&&image.width>100&&image.right<=width&&Math.abs(image.ratio-image.actualRatio)<.02,JSON.stringify(image));
  if(mobile)assert.ok(image.imageBottom<=image.textY,JSON.stringify(image));else assert.ok(image.imageX<image.textX&&image.right<=image.textX,JSON.stringify(image));
  await capture('forest-card-'+width);await click('.forest-game-entry');await waitFor("document.title==='Destination verified'");assert.equal(links,start+2);assert.deepEqual(errors,[]);
  console.log(width+'px: two links, keyboard navigation, no overflow, day/night and original discovery OK');
 }
}finally{ws?.close();browser.kill();server.close();await sleep(300);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
