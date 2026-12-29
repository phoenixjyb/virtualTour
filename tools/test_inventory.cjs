const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const {sources}=read('docs/imagery.json'),{routes,sections}=read('configs/routes.json');
const src=['data','scenery','stations','tunnels','regions'].map(path=>fs.readFileSync('dist/'+path+'.js','utf8')).join('\n');
const rows=Function(src+';return waypoints')();
const index=new Map(sources.map(s=>[s.id,s]));
assert.equal(sources.length,index.size);
for(const [i,route] of routes.entries()){
 const photos=sources.filter(s=>s.route===route.route&&s.type==='still');
 assert.equal(photos.length,rows[i].length);
 for(const {km,key,url} of rows[i]){
   const item=index.get(route.route+'-'+key);
   assert(item&&item.displayKm===km&&item.url===url&&item.suitability==='reference_only')
 }
 for(const id of route.pilot.sourceCandidates)assert.equal(index.get(id).route,route.route);
 const used=sections.filter(s=>s.route===route.route&&s.status==='ready').sort((a,b)=>a.startKm-b.startKm);
 const missing=[];let stop=0;
 for(const s of used){
   assert(s.sourceIds.length&&s.sourceIds.every(id=>index.get(id)?.permittedUse==='reconstruction'));
   assert(s.startKm>=0&&s.endKm<=route.endKm&&s.endKm>s.startKm);
   if(s.startKm>stop)missing.push([stop,s.startKm]);
   stop=Math.max(stop,s.endKm)
 }
 if(stop<route.endKm)missing.push([stop,route.endKm]);
 assert.deepEqual(missing,route.missingKm)
}
console.log('Source index and route gaps verified',sources.length);
