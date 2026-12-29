const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.argv[2],spec=JSON.parse(fs.readFileSync(base+'.json','utf-8'));
const file=fs.readFileSync(base+'.splat');
const src=['data','scenery','stations','segments'].map(k=>fs.readFileSync('dist/'+k+'.js','utf8')).join('\n');
const {splatMath,gaussianRenderer,localSectionPlayer}=Function(src+';return {splatMath,gaussianRenderer,localSectionPlayer}')();
assert.equal(splatMath.validate(spec,file.length).count,6);
assert.throws(()=>splatMath.validate({...spec,route:'other'},file.length));
assert.throws(()=>splatMath.validate({...spec,file:'../a.splat'},file.length));
assert.throws(()=>splatMath.validate({...spec,frames:[[],[]]},file.length));
assert.throws(()=>splatMath.validate(spec,file.length-1));
assert.deepEqual(splatMath.pose(spec,.5).eye,[.25,0,0]);
for(let i=0;i<200;i++){
 const t=i*.1;
 const elapsed=splatMath.clock(t,5,6.5,8,true);
 assert(Math.abs(splatMath.clock(elapsed,5,6.5,8)-t)<1e-9)
}
let rgb;
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>rgb=im.data};
const canvas={getContext:type=>type==='2d'?ctx:null,clientWidth:256,clientHeight:144,addEventListener(){}};
const engine=gaussianRenderer(canvas,file.buffer.slice(file.byteOffset,file.byteOffset+file.length));
engine.draw(splatMath.pose(spec,0),1);
const center=(128+72*256)*4;
assert(rgb[center]>230&&rgb[center+2]<20,'the nearer red Gaussian must occlude the blue one');
assert(rgb[center+9*256*4]>rgb[center+9*4]+32,'the ellipse should be taller than wide');
engine.draw(splatMath.pose(spec,1),1);
assert(rgb[center]<70,'moving the camera must shift the central Gaussian');
engine.dispose();
global.document={getElementById:()=>canvas};
global.leg=16;
const player=localSectionPlayer();
for(let k=spec.startKm;k<spec.endKm;k+=.01){
 const clock=player.toClock(spec,k),t=player.toChapter(spec,clock);
 const expected=Function(src+';return stationToChapter('+k+',tracks['+(spec.route==='road'?1:0)+'])*16')();
 assert(Math.abs(expected-t)<.00001)
}
console.log(spec.route,'模型格式、遮挡次序、椭圆方向、相机运动、里程与时间换算通过');
