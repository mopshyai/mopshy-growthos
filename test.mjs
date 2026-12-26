import {spawn} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('./revshare-simulator/index.html',import.meta.url),'utf8');
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name)}
const sandbox={};vm.createContext(sandbox);vm.runInContext(html.match(/function calculate\([\s\S]*?\n}/)[0],sandbox);
const base={mode:'hotel',bookings:10,bookingValue:500,leads:100,rate:5,jobValue:350,commission:20,setup:0};
check('hotel defaults and separate comparison',()=>{const r=sandbox.calculate(base);assert.equal(r.gross,5000);assert.equal(r.fee,500);assert.equal(r.remaining,4500);assert.equal(r.ota,1000);assert.equal(r.after,4500)});
check('local defaults',()=>{const r=sandbox.calculate({...base,mode:'local'});assert.equal(r.gross,1750);assert.equal(r.fee,175);assert.equal(r.remaining,1575);assert.equal(r.ota,0)});
for(const change of [{bookings:0},{bookingValue:0},{mode:'local',leads:0},{mode:'local',rate:0},{mode:'local',jobValue:0}])check('zero recovery '+JSON.stringify(change),()=>{const r=sandbox.calculate({...base,...change,setup:250});assert.equal(r.gross,0);assert.equal(r.fee,0);assert.equal(r.total,250);assert.equal(r.after,-250)});
for(const mode of ['hotel','local'])check(mode+' maximum and 10/90 split',()=>{const r=sandbox.calculate({...base,mode,bookings:200,bookingValue:5000,leads:2000,rate:100,jobValue:5000,setup:5000});assert.equal(r.gross,mode==='hotel'?1000000:10000000);assert.equal(r.fee,r.gross/10);assert.equal(r.remaining,r.gross*9/10);assert.equal(r.total,r.fee+5000);assert.equal(r.after,r.remaining-5000)});
check('commission endpoints never increase revenue',()=>{for(const commission of [15,25]){const r=sandbox.calculate({...base,commission});assert.equal(r.gross,5000);assert.equal(r.ota,5000*commission/100)}});
check('quarter-dollar fee rounded once and reconciled',()=>{const r=sandbox.calculate({...base,mode:'local',leads:1,rate:1,jobValue:25});assert.equal(r.gross,.25);assert.equal(r.fee,.03);assert.equal(r.remaining,.22);assert.equal(r.total,.03);assert.equal(r.after,.22)});
for(const mode of ['hotel','local'])check(mode+' explicit $500 setup',()=>{const r=sandbox.calculate({...base,mode,setup:500});assert.equal(r.total,mode==='hotel'?1000:675);assert.equal(r.after,mode==='hotel'?4000:1075)});
check('cent reconciliation over fractional cases',()=>{for(let leads=0;leads<=100;leads++)for(let rate=0;rate<=100;rate++){const r=sandbox.calculate({...base,mode:'local',leads,rate,jobValue:25,setup:500});const cents=k=>Math.round(r[k]*100);assert.equal(cents('gross'),cents('fee')+cents('remaining'));assert.equal(cents('total'),cents('fee')+50000);assert.equal(cents('after'),cents('remaining')-50000)}});
check('no external assets forms audio',()=>assert.ok(!/<(?:audio|form|iframe)\b|(?:src|href)=["']https?:/i.test(html)));
const server=createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)}else{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const response=await fetch(url);check('loopback HTTP 200 / HTML exact match',()=>assert.equal(response.status,200));const body=await response.text();check('HTTP served requested artifact',()=>assert.equal(body,html));
const profile=mkdtempSync(tmpdir()+'/hvac-qa-');
const chrome=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--no-first-run','--disable-background-networking','--disable-sync','--no-default-browser-check','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let seq=0,session,buf='';const pending=new Map();const failures=[],requests=[];
chrome.stdio[4].setEncoding('utf8').on('data',d=>{const lines=(buf+d).split('\0');buf=lines.pop();for(const line of lines){const msg=JSON.parse(line);if(msg.id){const p=pending.get(msg.id);if(p){clearTimeout(p.timer);pending.delete(msg.id);msg.error?p.reject(Error(JSON.stringify(msg.error))):p.resolve(msg.result)}}if(msg.method==='Runtime.exceptionThrown')failures.push(msg.params);if(msg.method==='Network.requestWillBeSent')requests.push(msg.params.request.url)}});
function c(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('Timeout '+method))},10000);pending.set(id,{resolve,reject,timer});chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId:session})+'\0')})}
async function ev(expression){const r=await c('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value}
async function key(key,code){for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key,windowsVirtualKeyCode:code,text:type==='keyDown'&&code===13?'\r':''})}
async function navigateReady(url){
 await c('Page.navigate',{url:'about:blank'});
 await c('Page.navigate',{url});
 const deadline=Date.now()+10000;
 while(Date.now()<deadline){
  if(await ev(`location.href===${JSON.stringify(url)} && document.readyState==='complete' && document.getElementById('gross')?.textContent==='$5,000.00' && typeof update==='function'`))return;
  await new Promise(r=>setTimeout(r,25));
 }
 throw Error('Page readiness timeout: '+url);
}
try{
console.log('Browser: '+(await c('Browser.getVersion')).product);
session=(await c('Target.attachToTarget',{targetId:(await c('Target.createTarget',{url:'about:blank'})).targetId,flatten:true})).sessionId;
await c('Runtime.enable');await c('Network.enable');await c('Accessibility.enable');
for(const width of [360,740,1440]){
await c('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:false});await navigateReady(url);
assert.equal(await ev("document.getElementById('gross').textContent"),'$5,000.00');assert.equal(await ev("document.getElementById('setup').value"),'0');check(width+' hotel default and setup zero',()=>{});
await ev("document.getElementById('hotelTab').focus()");await key('ArrowRight',39);assert.equal(await ev("document.getElementById('gross').textContent"),'$1,750.00');assert.equal(await ev("document.activeElement.id==='localTab' && document.getElementById('comparison').hidden && document.getElementById('hotelPanel').hidden"),true);check(width+' keyboard tab selection and isolated comparison',()=>{});
await key('Tab',9);assert.equal(await ev('document.activeElement.id'),'leads');await key('ArrowRight',39);assert.equal(await ev("document.getElementById('gross').textContent"),'$1,767.50');check(width+' keyboard slider update',()=>{});
assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true);check(width+' local no overflow',()=>{});
await ev("document.getElementById('setup').value=250;update();document.getElementById('hotelTab').click()");assert.equal(await ev("document.getElementById('total').textContent"),'$750.00');assert.equal(await ev("document.getElementById('after').textContent"),'$4,250.00');assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true);check(width+' click switching, retained setup, hotel no overflow',()=>{});
}
for(const [id,max,min] of [['bookings',200,0],['bookingValue',5000,0],['commission',25,15],['leads',2000,0],['rate',100,0],['jobValue',5000,0],['setup',5000,0]]){for(const [value,expected] of [[-1,min],[99999,max]])assert.equal(await ev(`(()=>{const e=document.getElementById('${id}');e.value=${value};e.dispatchEvent(new Event('input'));return +e.value})()`),expected);check('native bounds '+id,()=>{})}
await ev("document.getElementById('hotelTab').focus()");await key('End',35);assert.equal(await ev('document.activeElement.id'),'localTab');await key('Home',36);assert.equal(await ev('document.activeElement.id'),'hotelTab');check('Home End tab keyboard',()=>{});
const ax=(await c('Accessibility.getFullAXTree')).nodes;check('active panel sliders have accessible names',()=>{const sliders=ax.filter(n=>n.role?.value==='slider');assert.equal(sliders.length,4);sliders.forEach(n=>assert.ok(n.name.value))});
await c('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await navigateReady(new URL('./revshare-simulator/index.html',import.meta.url).href);assert.equal(await ev("document.getElementById('gross').textContent"),'$5,000.00');check('offline file URL default',()=>{});
await ev("document.getElementById('localTab').click();for(const [id,v] of Object.entries({leads:1,rate:1,jobValue:25,setup:500})){const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input'))}");
const displayed=await ev("Object.fromEntries(['gross','fee','remaining','setupResult','total','after'].map(id=>[id,document.getElementById(id).textContent]))");
check('offline interactive quarter-dollar + $500 setup display reconciliation',()=>assert.deepEqual(displayed,{gross:'$0.25',fee:'$0.03',remaining:'$0.22',setupResult:'$500.00',total:'$500.03',after:'-$499.78'}));
await ev("document.getElementById('rate').focus()");await key('ArrowRight',39);assert.equal(await ev("document.getElementById('gross').textContent"),'$0.50');check('offline keyboard update after file load',()=>{});
check('no page exceptions',()=>assert.equal(failures.length,0));check('no external page requests',()=>assert.deepEqual(requests.filter(u=>!u.startsWith(url)&&!u.startsWith('file:')),[]));console.log('TOTAL '+count+' checks passed');
}finally{chrome.kill();await new Promise(r=>chrome.once('exit',r));server.close();rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
