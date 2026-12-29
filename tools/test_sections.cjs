const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['data','scenery','stations','segments'].map(x=>fs.readFileSync('dist/'+x+'.js','utf8')).join('\n');
const api=Function(source+`
const leg=16;
const railTime=p=>leg*stationToChapter(positionAtStation(railBook,p),tracks[0]);
let sceneId='',dirty=false,stops=tracks[0],three=false,t=0;
const closeModal=()=>{},setCar=c=>stops=tracks[c],enter=()=>{},calc=()=>{},readIndex=()=>{},
 play=()=>{},syncSound=()=>{},bridge=()=>{},toast=()=>{};
return {localSectionPlayer,sectionTimeline,chapter:(road,k)=>leg*stationToChapter(k,tracks[+road])}`)();
const base=[1,0,0,0,0,1,0,0,0,0,1,0,60];
function spec(route,startKm,endKm,seconds=10,view='ride'){
 return {version:1,route,startKm,endKm,seconds,view,count:1,
   file:route+'_'+Math.round(startKm*1000)+'.splat',frames:[base,base]}
}
const a=spec('rail',73.4,73.6),b=spec('rail',73.55,73.75),c=spec('rail',78.1,78.6);
const d=spec('road',79.8,80.2,20),e=spec('road',80.2,80.5,15);
for(const rows of [[a,b,c],[d,e]]){
 const group=api.sectionTimeline(rows.slice().reverse());
 const road=rows[0].route==='road';
 let previous=-1;
 for(let k=0;k<=(road?511:418.578);k+=.015){
   const elapsed=group.toClock(k);
   assert(elapsed>previous);previous=elapsed;
   assert(Math.abs(group.toChapter(elapsed)-api.chapter(road,k))<1e-5,'round trip at '+k)
 }
 for(const {a,b,begin,end} of group.items){
   assert(Math.abs(group.toClock(a)-begin)<1e-6);
   assert(Math.abs(group.toClock(b)-end)<1e-6)
 }
 const duration=road?35:17.5;
 assert(Math.abs(group.toClock(rows[1].endKm)-group.toClock(rows[0].startKm)-duration)<1e-6)
}
assert.throws(()=>api.sectionTimeline([a,spec('rail',73.45,73.5)]));
assert.throws(()=>api.sectionTimeline([a,b,spec('rail',73.56,73.99)]));
let reads=0;
function pair(s){
 const buf=new ArrayBuffer(32);
 new Float32Array(buf).set([0,0,-2,.1,.1,.1]);
 new Uint8Array(buf).set([255,0,0,255,255,128,128,128],24);
 return [{name:s.file+'.json',size:200,text:async()=>JSON.stringify(s)},
   {name:s.file,size:32,arrayBuffer:async()=>{reads++;return buf}}]
}
global.document={getElementById:()=>({hidden:true,getContext:t=>t==='2d'?{}:null,addEventListener(){}})};
async function test(){
 const p=api.localSectionPlayer();
 const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 await p.load([a,b,c,d,e].flatMap(pair));await settle();
 assert.equal(p.entries.length,5);
 assert.equal(reads,1);
 assert(p.active(0,'ride',73.4));
 assert(!p.active(0,'fly',73.5));
 p.active(0,'ride',73.56);await settle();
 assert(p.active(0,'ride',73.575));
 assert.equal(p.selected,1);
 assert(!p.active(0,'ride',74));
 assert(!p.active(1,'ride',73.6));
 p.active(1,'ride',80.19);await settle();
 assert.equal(p.cached,2);
 assert(p.active(1,'ride',80.2));assert.equal(p.selected,4);
 await assert.rejects(p.load(pair(a).slice(0,1)));
 assert.equal(p.entries.length,5);
 assert(p.active(1,'ride',80.3));
 p.idle();assert.equal(p.cached,0);
 const late=pair(a);
 let finish;
 late[1].arrayBuffer=()=>new Promise(resolve=>finish=resolve);
 await p.load(late);await settle();p.clear();finish(new ArrayBuffer(32));await settle();
 assert.equal(p.cached,0);assert.equal(p.entries.length,0);
 console.log('Multi-segment clocks, handoffs, gaps, preloading, cancellation and route isolation passed')
}
test().catch(err=>{console.error(err);process.exitCode=1});
