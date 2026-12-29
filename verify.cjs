const fs=require('node:fs'),assert=require('node:assert/strict');
const data=fs.readFileSync('dist/data.js','utf8');
const {pics,tracks,info,railPath,roadPath,hasPhotos}=Function(data+';return {pics,tracks,info,railPath,roadPath,hasPhotos}')();
const scene=fs.readFileSync('dist/scenery.js','utf8');
const {pointAt}=Function(scene+';return {pointAt}')();
for (const [i,path] of [railPath,roadPath].entries()) {
 assert.ok(path.every(([k,n,x,y],j)=>!j||k>path[j-1][0]&&x>112&&x<117&&y>38&&y<41));
 assert.equal(path.at(-1)[0],tracks[i].at(-1)[0]);
 for(const [d,k,name,side] of tracks[i]){let pt=pointAt(path,d);assert(pt.every(Number.isFinite));assert(info[k]&&pics[k]);if(side)assert(info[side]&&pics[side])}
}
for(const [file,caption,url] of Object.values(pics).flat()){if(hasPhotos)assert(fs.statSync('dist/'+file).size>3500);assert.equal(new URL(url).protocol,'https:')}
const modules=['stations','corridor','tunnels','roadbed'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n');
const {railBook,railMap,stationMedia,railCorridor,stationProgress,positionAtStation,stationToChapter,osmTrack,localTrack,terrainField,tunnelState,tunnelEpisodes,boreView,laneProfile,railProfile,axisAt}=Function(data+scene+modules+';return {railBook,railMap,stationMedia,railCorridor,stationProgress,positionAtStation,stationToChapter,osmTrack,localTrack,terrainField,tunnelState,tunnelEpisodes,boreView,laneProfile,railProfile,axisAt}')();
global.railBook=railBook;global.tunnelEpisodes=tunnelEpisodes;
const regionalSource=['regions','passage','landscape'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n');
const geo=Function(data+scene+modules+regionalSource+';return {mix,clamp,easeRoute,settings,waypoints,district,travelAxis,gradeAt,spanAt,trafficAt,spans,routeObjects,approachName,makePassage}')();
Object.assign(global,geo);
const {district,waypoints,travelAxis,gradeAt,settings}=geo;
for (const [car,rows] of waypoints.entries()){
  const last=car?3960:6500;
  assert.equal(rows[0].s,0);assert.equal(rows.at(-1).s,last);
  assert.equal(new Set(rows.map(p=>p.photo)).size,rows.length);
  for (const [i,p] of rows.entries()){
    assert.equal(district(car,p.s).near.key,p.key);
    assert.equal(i,district(car,p.s).index);
    assert.ok(p.km>=0&&p.horizon>0&&p.horizon<1&&new URL(p.url).protocol==='https:',p.key);
    if(i){
      const hidden=(car?tunnelEpisodes.road:tunnelEpisodes.rail).reduce((n,[a,b])=>n+Math.max(0,Math.min(p.s,b)-Math.max(a,rows[i-1].s)),0);
      assert.ok(p.s>rows[i-1].s&&p.s-rows[i-1].s-hidden<210,p.key)
    }
    if(hasPhotos)assert.ok(fs.statSync('dist/'+p.photo).size>4096,p.photo);
    const inside=(car?tunnelEpisodes.road:tunnelEpisodes.rail).some(([a,b])=>p.s>=a&&p.s<=b);
    assert(!inside,'锚点在隧道内 '+p.name+' '+p.s)
  }
  for (let s=0;s<=last;s++){
    const d=district(car,s);
    assert.ok(d.blend>=0&&d.blend<=1&&Number.isFinite(d.trees)&&d.index>=0&&d.index<rows.length);
    assert.ok(Math.abs(travelAxis(s+1,car)-travelAxis(s,car))<.7);
    assert.ok(Math.abs(gradeAt(car,s+1)-gradeAt(car,s))<.16)
  }
  for(const [a,b] of geo.spans[car]){
    assert(a%5===0&&b%5===0&&a<b);
    for(const [x,y] of car?tunnelEpisodes.road:tunnelEpisodes.rail)assert(b<x||a>y);
    if(!car)railBook.forEach((st,i)=>assert(st.historic||i*125<a-15||i*125>b+15,st.name))
  }
  const objects=geo.routeObjects(car);
  assert.ok(objects.length>2500&&objects.every(p=>[p.x,p.y,p.z,p.w,p.h].every(Number.isFinite)));
  assert.deepEqual(objects,geo.routeObjects(car))
}
console.log('沿线取材',waypoints.map(r=>r.length),'不同照片',new Set(settings.map(p=>p.photo)).size);

const createWorld=Function(fs.readFileSync('dist/surface.js','utf8')+fs.readFileSync('dist/tunnels.js','utf8')+fs.readFileSync('dist/architecture.js','utf8')+fs.readFileSync('dist/pilot.js','utf8')+fs.readFileSync('dist/world.js','utf8')+';return createWorld')();
global.info=info;global.devicePixelRatio=1;
let v=0;const gl=new Proxy({getShaderParameter:()=>true,drawArrays:(a,b,c)=>{v+=c},bufferData:(target,arr)=>assert(arr.every(Number.isFinite))},{get:(t,k)=>t[k]||(()=>({}))});
const world=createWorld({clientWidth:1024,clientHeight:640,getContext:()=>gl});
for(let i of [0,1])for(let t=0;t<=(i?3960:6520);t+=60)for(let view of ['ride','fly'])world(view,t,i,tracks[i]);
for(let k in info)if(info[k][4])world(k,0,0,[]);
assert(v>0);console.log('通过两条线路的投影、行进网格、模型、图片和链接检查。景点照片来源数量',Object.values(pics).flat().length)
const privateEdition=Function(data+';return hasPhotos')();
const localMedia=['p/dait-epoch.webp','p/start-epoch.webp','p/shidu-epoch.webp','p/shidu-rail.jpg',...Object.values(stationMedia).map(a=>a[0])];
if(privateEdition)for(let f of localMedia)assert(fs.statSync('dist/'+f).size>4500);
else assert(!fs.existsSync('dist/p'));
assert.equal(railBook.length,53);assert.equal(railMap.length,50);assert.equal(new Set(railBook.map(s=>s.name)).size,53);
for(let i=0;i<railBook.length;i++){
 const s=railBook[i];assert(s.note&&s.lon&&s.lat&&Number.isFinite(s.km));assert(!i||s.km>railBook[i-1].km);
 assert(Math.abs(stationProgress(railBook,s.km)-i)<1e-6);
 assert(Math.abs(positionAtStation(railBook,i)-s.km)<1e-6);
 let c=stationToChapter(s.km,tracks[0]);assert(c>=0&&c<=11);
 if(i<52){
   let d=positionAtStation(railBook,i+.5);
   assert(Math.abs(stationProgress(railBook,d)-i-.5)<1e-6)
 }
}
assert.equal(railBook.filter(s=>s.historic).length,3);
assert(railBook.find(s=>s.former.includes('苟各庄站')).name==='百里峡站');
const route=railCorridor(railPath);
assert.equal(route.length,5064);assert.equal(route.m0,73307);assert.equal(route.m1,78371);
assert(Math.abs(route.length-route.meters)<.001);
for(let i=0;i<2;i++)assert(Math.hypot(...route.llAt(route.length*i).map((x,j)=>x-route.anchors[i][j]))<1e-8);
for(let s=0;s<route.length;s++){
 let a=route.pose(s),b=route.pose(s+1);
 assert(Math.abs(a.heading-b.heading)<.013);assert(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-1)<.002);
}
const sample=Array.from({length:61},(_,i)=>route.llAt(route.length*i/60));
const asTrack=localTrack(JSON.stringify({type:'LineString',coordinates:[...sample].reverse()}));
assert.equal(railCorridor(railPath,asTrack).source,'本地轨迹');
assert.throws(()=>railCorridor(railPath,{points:[[0,0],[2,3],[1,3]]}));
let mock=[{type:'way',tags:{railway:'rail',tunnel:'yes'},nodes:sample.map((_,i)=>i+1),geometry:sample.map(([lon,lat])=>({lon,lat}))}];
const matched=railCorridor(railPath,osmTrack(mock,route));
assert.equal(matched.marks[0][2],'隧道');
assert.throws(()=>osmTrack([],route));
const rgba=new Uint8ClampedArray(512*512*4);
for(let i=0;i<rgba.length;i+=4)rgba.set([129,101,128,255],i);
let dem=terrainField(rgba);assert(Math.abs(dem(...route.anchors[0])-357.5)<.001);
for(let site of ['start','dait','shidu'])for(let view of site==='shidu'?['cab','air','follow']:['orbit']){
 for(let metres of site==='shidu'?[0,1400,1690,1980,2800,3450,5000,5064]:[0]){
   world('epoch',{site,view,metres,spin:.42,tilt:.3,zoom:1,split:50,route,dem:metres===2800?dem:null})
 }
}
global.axisAt=axisAt;global.clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
let actions=0;
const shade={addColorStop(){}},g=new Proxy({createLinearGradient:()=>shade,createRadialGradient:()=>shade},{get:(obj,k)=>obj[k]||((...args)=>{assert(args.every(Number.isFinite));actions++})});
for(let road of [true,false]){
 const episodes=road?tunnelEpisodes.road:tunnelEpisodes.rail;
 for(let [a,b] of episodes){
   for(let z of [a-30,a-.2,a,(a+b)/2,b-1,b+.05]){
     let state=tunnelState(road,false,0,z);
     assert(state&&Number.isFinite(state.level));
     for(let line of road?laneProfile:railProfile)boreView(g,road,line,state,z)
   }
 }
}
assert(actions>1000);
console.log('通过 50 个站点、3 个历史区间、5,064 米轨迹、三维时光机、隧道投影和私有素材边界检查。');
// Exercise the same textured geometry as a loaded browser, using a stand-in for the shadow framebuffer.
const deep=['tunnels','architecture','pilot','surface','world'].map(f=>fs.readFileSync('dist/'+f+'.js','utf8')).join('\n');
const createTextured=Function(deep+';landscapes.version=1;createSunGrid=()=>()=>null;return createWorld')();
let materials=new Set();
gl.getExtension=()=>null;
gl.bufferData=(_,arr)=>{
 assert.equal(arr.length%27,0);
 assert(arr.every(Number.isFinite));
 for(let j=8;j<arr.length;j+=9)materials.add(arr[j])
};
const textured=createTextured({clientWidth:1280,clientHeight:720,getContext:()=>gl});
for(const car of [0,1])for(let s of [0,125,850,980,1265,2080,3670,car?3960:6500]){
 for(let v of ['ride','fly'])textured(v,s,car,tracks[car])
}
for(let view of ['cab','follow','air'])for(let metres of [0,1415,1660,4900]){
 textured('epoch',{site:'shidu',view,metres,spin:.64,tilt:.33,zoom:1,split:32,route,dem:null})
}
for(let i=0;i<=17;i++)assert(materials.has(i),'缺少材质 '+i);
for(let k of ['horizon','stock','valley','flora','materials','road','rail','air','car','train','hamlet','urban','outcrop','skies'])assert(fs.statSync('dist/'+k+'.webp').size>10000);
for(let f of ['dist/index.html','dist/time.html']){
 for(let [,src] of fs.readFileSync(f,'utf8').matchAll(/(?:src|href)="([a-z0-9.-]+)"/g))assert(fs.existsSync('dist/'+src))
}
console.log('通过三维材质、站名牌、车体、地形、隧道和入口资源检查。');
// Pass through the forward-projection path, including the edition without photos.
const textures=new Set();
let calls=0;
global.Image=class {
 constructor(){this.width=this.naturalWidth=1536;this.height=this.naturalHeight=1024;this.complete=true}
 set src(url){textures.add(url);if(!hasPhotos)assert(!url.startsWith('p/'))}
};
const plane=new Proxy({
  createLinearGradient:()=>shade,createRadialGradient:()=>shade,
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  measureText:text=>({width:text.length*12}),
  drawImage:(image,...args)=>{assert(image&&args.every(Number.isFinite));calls++}
},{get:(obj,k)=>obj[k]??((...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),String(k))})});
global.document={createElement:()=>({getContext:()=>plane})};
const travel=geo.makePassage({clientWidth:600,clientHeight:380,getContext:()=>plane});
for(const car of [0,1]){
 const episodes=car?tunnelEpisodes.road:tunnelEpisodes.rail;
 for(const s of [0,...waypoints[car].map(p=>p.s),...episodes.flatMap(([l,r])=>[l-40,l+.8,r-.9,r+1])]){
   travel(car,s,tunnelState(car,false,0,s),.04,.28,1);
 }
}
assert(calls>1000);
if(hasPhotos)for(let a of settings)assert(textures.has(a.photo),a.photo);
console.log('前视镜头取材、出入洞口和轨迹投影通过。',hasPhotos?'本地照片版':'公开版');
