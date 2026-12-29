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
const createWorld=Function(fs.readFileSync('dist/world.js','utf8')+';return createWorld')();
global.info=info;global.devicePixelRatio=1;
let v=0;const gl=new Proxy({getShaderParameter:()=>true,drawArrays:(a,b,c)=>{v+=c},bufferData:(target,arr)=>assert(arr.every(Number.isFinite))},{get:(t,k)=>t[k]||(()=>({}))});
const world=createWorld({clientWidth:1024,clientHeight:640,getContext:()=>gl});
for(let i of [0,1])for(let t=0;t<=3960;t+=60)for(let view of ['ride','fly'])world(view,t,i,tracks[i]);
for(let k in info)if(info[k][4])world(k,0,0,[]);
assert(v>0);console.log('通过两条线路的投影、行进网格、模型、图片和链接检查。照片来源数量',Object.values(pics).flat().length)
