// Private renderer benchmark. No geographic coordinates or tour overlays.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict');
const work=process.argv[2],spec=JSON.parse(fs.readFileSync(work+'/technical.camera.json','utf8'));
const bytes=fs.readFileSync(work+'/technical.splat');
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({viewport:{width:1920,height:1080}});
   await page.setContent('<style>body{margin:0}canvas{width:100vw;height:100vh}</style><canvas></canvas>');
   await page.addScriptTag({path:'dist/segments.js'});
   const result=await page.evaluate(({spec,data})=>{
     const canvas=document.querySelector('canvas');
     const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,preserveDrawingBuffer:true});
     const t0=performance.now(),buffer=Uint8Array.from(atob(data),v=>v.charCodeAt(0)).buffer;
     const engine=gaussianRenderer(canvas,buffer);
     engine.draw(splatMath.pose(spec,0),1);gl.finish();
     const loadMs=performance.now()-t0;
     const pixels=new Uint8Array(128*128*4);
     function sample(){
       gl.readPixels(896,476,128,128,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
       return pixels.slice()
     }
     const first=sample(),start=performance.now(),frames=30;
     for(let i=1;i<=frames;i++)engine.draw(splatMath.pose(spec,i/frames),1);
     gl.finish();
     const ms=performance.now()-start,last=sample();
     engine.dispose();
     return {width:canvas.width,height:canvas.height,loadMs,frames,ms,
       throughput:Math.round(10000*frames/ms)/10,changed:first.filter((b,i)=>Math.abs(b-last[i])>8).length}
   },{spec,data:bytes.toString('base64')});
   console.log('OUTDOOR_METRICS',JSON.stringify(result));
   assert(result.width===1920&&result.height===1080&&result.changed>500);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
