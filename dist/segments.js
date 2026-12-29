// Optional local 3DGS intervals. Positions are in the training scene's coordinate system.
// Files are read from an explicit local selection, never from paths supplied in JSON.
const splatMath=(()=>{
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=v=>{const n=Math.hypot(...v);if(n<.00001)throw Error('相机方向无效');return v.map(x=>x/n)};
 const interp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 function pose(section,u,spin=0,tilt=.28){
   const keys=section.frames,f=Math.min(keys.length-1,Math.max(0,u*(keys.length-1))),i=Math.min(keys.length-2,Math.floor(f));
   const a=keys[i],b=keys[i+1],p=interp(a,b,f-i);
   const z=unit([-p[2],-p[6],-p[10]]),x=unit(cross(z,[p[1],p[5],p[9]])),y=unit(cross(x,z));
   const turn=spin*.42,pitch=(tilt-.28)*.68;
   const horizontal=z.map((t,i)=>t*Math.cos(turn)+x[i]*Math.sin(turn));
   const front=horizontal.map((t,i)=>t*Math.cos(pitch)+y[i]*Math.sin(pitch));
   const right=unit(cross(front,y)),up=unit(cross(right,front));
   return {eye:[p[3],p[7],p[11]],front,right,up,fov:p[12]*Math.PI/180}
 }
 function validate(section,bytes){
   const {route,view,startKm,endKm,seconds,frames,file}=section;
   const end=route==='rail'?418.578:511;
   if(!['road','rail'].includes(route)||!['ride','fly'].includes(view)||
     ![startKm,endKm,seconds].every(Number.isFinite)||startKm<0||endKm<=startKm||endKm>end||seconds<1||seconds>3600)
     throw Error('线路、视角、里程或时长无效');
   if(!Array.isArray(frames)||frames.length<2||frames.length>36000||
      !frames.every(p=>Array.isArray(p)&&p.length===13&&p.every(Number.isFinite)&&p[12]>8&&p[12]<155))
     throw Error('请导入配套的透视相机路径');
   if(!Number.isSafeInteger(section.count)||typeof file!=='string'||!/^[-_a-zA-Z0-9]+\.splat$/.test(file)||bytes<32||bytes%32||bytes>32*1500000||bytes!==section.count*32)
     throw Error('模型文件名、点数或大小不匹配');
   for(let i=0;i<frames.length;i++){
     const p=frames[i],x=[p[0],p[4],p[8]],y=[p[1],p[5],p[9]],z=[p[2],p[6],p[10]];
     if([x,y,z].some(v=>Math.abs(dot(v,v)-1)>.02)||Math.abs(dot(cross(x,y),z)-1)>.025)throw Error('相机旋转矩阵无效');
     if(i>0){
       const q=frames[i-1];
       if(dot(z,[q[2],q[6],q[10]])<0||dot(y,[q[1],q[5],q[9]])<0)throw Error('相邻相机的旋转过大')
     }
   }
   return section
 }
 // Keep the existing timetable outside the calibrated interval, and spend the camera
 // path's actual duration inside. The mapping and its inverse are both continuous.
 function clock(value,start,stop,duration,inverse=false){
   if(!inverse){const width=stop-start;stop=start+duration;duration=width}
   return value<=start?value:value>=stop?value-stop+start+duration:start+(value-start)/(stop-start)*duration
 }
 return {dot,pose,validate,clock}
})();

// Project a 3D covariance through the perspective Jacobian. Alpha compositing is
// back-to-front; order depends on the viewing direction, not camera translation.
function gaussianRenderer(canvas,data){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,preserveDrawingBuffer:true});
 if(!gl&&data.byteLength>60000*32)throw Error('未启用 WebGL 2。可启用硬件加速，或用 --limit 60000 生成小模型');
 const n=data.byteLength/32,raw=new DataView(data);
 const source=new Float32Array(n*12);
 const order=new Uint32Array(n),counts=new Uint32Array(65536),bins=new Uint16Array(n),depths=new Float32Array(n);
 for(let i=0;i<n;i++){
   const at=i*32,a=i*12;
   for(let j=0;j<6;j++){
     const v=raw.getFloat32(at+j*4,true);
     if(!Number.isFinite(v)||Math.abs(v)>1e6||j>=3&&v<=0)throw Error('高斯参数无效');
     source[a+(j<3?j:j+1)]=v
   }
   source[a+3]=raw.getUint8(at+27)/255;
   source[a+7]=raw.getUint8(at+24)+256*raw.getUint8(at+25)+65536*raw.getUint8(at+26);
   for(let j=0;j<4;j++)source[a+8+j]=(raw.getUint8(at+28+j)-128)/128;
   if(Math.hypot(source[a+8],source[a+9],source[a+10],source[a+11])<.5)throw Error('高斯旋转无效')
 }
 if(!gl)return softwareGaussians(canvas,source);
 const vert=`#version 300 es
 precision highp float;
 precision highp int;
 uniform highp sampler2D points;
 uniform vec3 eye,rt,up,forward;
 uniform vec2 viewport;
 uniform float f;
 layout(location=0) in uint index;
 layout(location=1) in vec2 corner;
 out vec2 delta;
 out vec4 rgba;
 void main(){
   int j=3*int(index),width=textureSize(points,0).x;
   vec4 p=texelFetch(points,ivec2(j%width,j/width),0);
   vec4 s=texelFetch(points,ivec2((j+1)%width,(j+1)/width),0);
   vec4 q=normalize(texelFetch(points,ivec2((j+2)%width,(j+2)/width),0));
   vec3 d=p.xyz-eye;
   vec3 v=vec3(dot(rt,d),dot(up,d),dot(forward,d));
   if(v.z<0.001||p.a<0.003){gl_Position=vec4(2.,2.,2.,1.);return;}
   float w=q.x,x=q.y,y=q.z,z=q.w;
   mat3 basis=mat3(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y),
                   2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x),
                   2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
   vec2 uv=v.xy/v.z;
   vec3 dx=((rt-forward*uv.x)*basis)*s.xyz*(f/v.z);
   vec3 dy=((up-forward*uv.y)*basis)*s.xyz*(f/v.z);
   float A=dot(dx,dx)+.30,B=dot(dx,dy),C=dot(dy,dy)+.30;
   float mid=.5*(A+C),rad=length(vec2(.5*(A-C),B));
   vec2 axis=abs(B)<.00001?(A>=C?vec2(1.,0.):vec2(0.,1.)):normalize(vec2(B,mid+rad-A));
   vec2 r=min(vec2(2048.),sqrt(max(vec2(.16),vec2(mid+rad,mid-rad))));
   delta=corner*3.;
   vec2 offset=axis*r.x*delta.x+vec2(-axis.y,axis.x)*r.y*delta.y;
   gl_Position=vec4((f*uv+offset)*2./viewport,0.,1.);
   uint c=uint(s.w);
   rgba=vec4(vec3(float(c&255u),float((c>>8)&255u),float((c>>16)&255u))/255.,p.w);
 }`;
 const frag=`#version 300 es
 precision highp float;
 in vec2 delta;
 in vec4 rgba;
 out vec4 color;
 void main(){
   float r=dot(delta,delta);
   if(r>9.)discard;
   float a=rgba.a*exp(-.5*r);
   color=vec4(a*rgba.rgb,a);
 }`;
 const program=gl.createProgram();
 for(const [kind,code] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('WebGL 着色器初始化失败 '+gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const uniforms={};for(const k of ['eye','rt','up','forward','f','viewport'])uniforms[k]=gl.getUniformLocation(program,k);
 const width=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),2048),height=Math.ceil(n*3/width);
 if(height>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('模型过大，请减小训练区间');
 const texture=gl.createTexture();
 gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 const padded=new Float32Array(width*height*4);padded.set(source);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,height,0,gl.RGBA,gl.FLOAT,padded);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,0,0);
 const ids=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ids);
 gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(0,1);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 let prev=null;
 function sort(direction){
   if(prev&&splatMath.dot(direction,prev)>.99997)return;
   let lo=Infinity,hi=-Infinity;
   for(let i=0;i<n;i++){
     const j=12*i,d=source[j]*direction[0]+source[j+1]*direction[1]+source[j+2]*direction[2];
     depths[i]=d;lo=Math.min(lo,depths[i]);hi=Math.max(hi,depths[i])
   }
   const k=65535/Math.max(hi-lo,.000001);
   counts.fill(0);
   for(let i=0;i<n;i++)counts[bins[i]=Math.min(65535,Math.floor((hi-depths[i])*k))]++;
   let offset=0;
   for(let j=0;j<counts.length;j++){const size=counts[j];counts[j]=offset;offset+=size}
   for(let i=0;i<n;i++)order[counts[bins[i]]++]=i;
   gl.bufferData(gl.ARRAY_BUFFER,order,gl.DYNAMIC_DRAW);prev=direction
 }
 return {
   draw(pose,zoom){
     const {eye,right,up,front,fov}=pose;
     const d=Math.min(devicePixelRatio,1920/canvas.clientWidth,1080/canvas.clientHeight);
     const w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));
     if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
     gl.viewport(0,0,w,h);gl.clearColor(.125,.16,.19,1);gl.clear(gl.COLOR_BUFFER_BIT);
     sort(front);
     for(const [u,v] of [['eye',eye],['rt',right],['up',up],['forward',front]])gl.uniform3fv(uniforms[u],v);
     gl.uniform1f(uniforms.f,h*.5/Math.tan(fov*.5)/zoom);gl.uniform2f(uniforms.viewport,w,h);
     gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);
     if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('模型未能绘制，已恢复沿途风景')
   },
   dispose(){gl.deleteTexture(texture);gl.deleteBuffer(ids);gl.deleteBuffer(quad);gl.deleteProgram(program)}
 }
}

// A route can contain disjoint intervals or overlapping captures. Split the
// overlap at its midpoint; keep the original camera parameterization on each side.
function sectionTimeline(specs){
 const rows=specs.slice().sort((a,b)=>a.startKm-b.startKm);
 let offset=0;
 function base(k){
   return rows[0].route==='road'?stationToChapter(k,tracks[1])*leg:stationProgress(railBook,k)*7
 }
 const items=rows.map((s,i)=>{
   const prev=rows[i-1],next=rows[i+1];
   if(prev&&(s.startKm===prev.startKm||s.endKm<=prev.endKm||
       i>=2&&rows[i-2].endKm>s.startKm))throw Error('同一视角不能嵌套或三段重叠，请调整区段范围');
   const a=prev&&prev.endKm>s.startKm?(s.startKm+prev.endKm)/2:s.startKm;
   const b=next&&next.startKm<s.endKm?(s.endKm+next.startKm)/2:s.endKm;
   const begin=base(a)+offset,end=begin+s.seconds*(b-a)/(s.endKm-s.startKm);
   offset=end-base(b);
   return {s,a,b,begin,end,offset}
 });
 function locate(value,field){
   let low=0,high=items.length;
   while(low<high){
     const mid=(low+high)>>1;
     if(items[mid][field]<=value)low=mid+1;else high=mid
   }
   return low-1
 }
 function toClock(k){
   const r=items[locate(k,'a')];
   if(r&&k<=r.b)return r.begin+(r.end-r.begin)*(k-r.a)/(r.b-r.a);
   return base(k)+(r?r.offset:0)
 }
 function toChapter(t){
   const r=items[locate(t,'begin')],road=rows[0].route==='road';
   if(r&&t<=r.end)return leg*stationToChapter(mix(r.a,r.b,(t-r.begin)/(r.end-r.begin)),tracks[+road]);
   const elapsed=t-(r?r.offset:0);
   return road?elapsed:railTime(elapsed/7)
 }
 return {items,locate,toClock,toChapter}
}

function localSectionPlayer(){
 const canvas=document.getElementById('splats');
 let groups=new Map(),entries=[],rendered=null,renderer=null,generation=0,selected=0;
 const cache=new Map(),failed=new Set();
 const key=s=>s.route+'/'+s.view;
 const section=(car,view)=>groups.get((car?'road':'rail')+'/'+view);
 function release(){
   if(renderer)renderer.dispose();
   renderer=rendered=null
 }
 function discard(s){
   cache.get(s)?.abort?.abort();cache.delete(s)
 }
 function flush(){for(const s of cache.keys())discard(s)}
 function clear(){
   ++generation;flush();failed.clear();release();
   groups.clear();entries=[];selected=0;canvas.hidden=true;sceneId='';dirty=true
 }
 // Cache at most two binary models. The canvas owns only one WebGL program.
 // A late read after a seek, removal or replacement cannot change the scene.
 function prepare(s){
   if(!s||failed.has(s)||cache.has(s))return;
   const record={bytes:null,abort:s.blob.cancelable?new AbortController():null};
   cache.set(s,record);
   Promise.resolve().then(()=>s.blob.arrayBuffer(record.abort?.signal)).then(bytes=>{
     if(cache.get(s)!==record)return;
     if(bytes.byteLength!==s.count*32)throw Error('模型大小与清单不符');
     record.bytes=bytes;dirty=true
   }).catch(err=>{
     if(cache.get(s)!==record)return;
     cache.delete(s);failed.add(s);dirty=true;toast('区段读取失败，沿用模拟场景。'+err.message)
   })
 }
 function active(car,view,km){
   const group=section(car,view);
   const i=group?group.locate(km+1e-8,'a'):-1;
   const row=group?.items[i],next=group?.items[i+1];
   const current=row&&km<=row.b+1e-8?row.s:null;
   const ahead=next&&group.toClock(next.a)-group.toClock(km)<4?next.s:null;
   for(const s of cache.keys())if(s!==current&&s!==ahead)discard(s);
   prepare(current);prepare(ahead);
   if(rendered&&rendered!==current){
     if(current&&cache.get(current)?.bytes&&!canvas.hidden)bridge();
     release()
   }
   if(!current||failed.has(current))return false;
   if(current===rendered)return true;
   const data=cache.get(current)?.bytes;
   if(!data)return false;
   try{
     renderer=gaussianRenderer(canvas,data);rendered=current;
     cache.get(current).bytes=null;selected=current.index;
     return true
   }catch(err){failed.add(current);cache.delete(current);toast(err.message);return false}
 }
 function idle(){release();flush()}
 async function load(list){
   const id=++generation,files=Array.from(list),names=new Map(files.map(f=>[f.name,f]));
   const metas=files.filter(f=>f.name.endsWith('.json')&&!f.name.endsWith('.camera.json'));
   if(!metas.length||metas.length>512||names.size!==files.length||
      metas.reduce((n,f)=>n+f.size,0)>32000000)throw Error('请选择名称唯一的配套文件，区段说明总大小不超过 32 MB');
   const byGroup=new Map(),used=new Set();
   for(const meta of metas){
     if(meta.size>12000000)throw Error('单个区段说明不能超过 12 MB');
     const spec=JSON.parse(await meta.text());
     if(id!==generation)return;
     const blob=names.get(spec.file);
     if(spec.version!==1||!blob||used.has(blob))throw Error('请检查区段版本及配套的 .splat 文件');
     splatMath.validate(spec,blob.size);used.add(blob);
     const k=key(spec);
     if(!byGroup.has(k))byGroup.set(k,[]);
     byGroup.get(k).push({...spec,blob})
   }
   const timelines=new Map([...byGroup].map(([k,rows])=>[k,sectionTimeline(rows)]));
   const all=[...timelines.values()].flatMap(g=>g.items);
   all.forEach((r,i)=>{r.s.index=i});
   clear();groups=timelines;entries=all;
   start(0)
 }
 function start(index=0){
   const r=entries[index];
   if(!r)return;
   const current=r.s;selected=index;failed.delete(current);prepare(current);
   closeModal(false);setCar(current.route==='road'?1:0);three=true;
   enter(current.view);t=leg*stationToChapter(r.a,stops);
   calc();readIndex();play(true);syncSound()
 }
 function draw(k,spin,tilt,zoom){
   const u=clamp((k-rendered.startKm)/(rendered.endKm-rendered.startKm),0,1);
   try{renderer.draw(splatMath.pose(rendered,u,spin,tilt),zoom)}
   catch(err){failed.add(rendered);cache.delete(rendered);release();dirty=true;toast(err.message)}
 }
 function one(s){return s.toClock?s:sectionTimeline([s])}
 canvas.addEventListener('webglcontextlost',()=>{clear();toast('图形资源不足，已恢复沿途风景')});
 return {active,section,load,start,draw,clear,idle,
   toClock:(s,k)=>one(s).toClock(k),toChapter:(s,t)=>one(s).toChapter(t),
   get entries(){return entries},get selected(){return selected},
   get info(){return entries[selected]?.s},get cached(){return cache.size}}
}

// Small previews on devices without WebGL2. Same oriented ellipses and camera
// convention as the GPU path, with a lower resolution and a 60k point cap.
function softwareGaussians(canvas,source){
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('无法建立绘图上下文');
 const n=source.length/12;
 const indices=Uint32Array.from({length:n},(_,i)=>i),depth=new Float32Array(n);
 const axes=new Float32Array(n*9);
 for(let i=0;i<n;i++){
   const base=i*12,rot=source.slice(base+8,base+12),norm=Math.hypot(...rot);
   const [w,x,y,z]=rot.map(v=>v/norm);
   const columns=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),
                  2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),
                  2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)];
   for(let j=0;j<9;j++)axes[9*i+j]=columns[j]*source[base+4+Math.floor(j/3)]
 }
 const opacity=Float32Array.from({length:1153},(_,i)=>Math.exp(-i/256));
 let image;
 return {dispose(){},draw({eye,front,right,up,fov},zoom){
   const ratio=Math.min(1,720/canvas.clientWidth,500/canvas.clientHeight);
   const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
   if(!image||w!==canvas.width||h!==canvas.height){
     canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h)
   }
   const pixels=image.data;
   new Uint32Array(pixels.buffer).fill(0xff302920);
   const f=.5*h/Math.tan(.5*fov)/zoom;
   for(let i=0;i<n;i++){
     const j=i*12;depth[i]=front[0]*(source[j]-eye[0])+front[1]*(source[j+1]-eye[1])+front[2]*(source[j+2]-eye[2])
   }
   indices.sort((i,j)=>depth[j]-depth[i]);
   for(const id of indices){
     const z=depth[id];if(z<.001)break;
     const j=id*12,dx=source[j]-eye[0],dy=source[j+1]-eye[1],dz=source[j+2]-eye[2];
     const u=(right[0]*dx+right[1]*dy+right[2]*dz)/z,v=(up[0]*dx+up[1]*dy+up[2]*dz)/z;
     const cx=w*.5+f*u,cy=h*.5-f*v;
     let a=.3,b=0,c=.3;
     for(let k=id*9;k<id*9+9;k+=3){
       const x=axes[k],y=axes[k+1],q=axes[k+2],dt=x*front[0]+y*front[1]+q*front[2];
       const du=(x*right[0]+y*right[1]+q*right[2]-u*dt)*f/z;
       const dv=-(x*up[0]+y*up[1]+q*up[2]-v*dt)*f/z;
       a+=du*du;b+=du*dv;c+=dv*dv
     }
     const rx=Math.min(160,Math.sqrt(a)*3),ry=Math.min(160,Math.sqrt(c)*3);
     if(cx+rx<0||cx-rx>=w||cy+ry<0||cy-ry>=h)continue;
     const x0=Math.max(0,Math.floor(cx-rx)),x1=Math.min(w,Math.ceil(cx+rx));
     const y0=Math.max(0,Math.floor(cy-ry)),y1=Math.min(h,Math.ceil(cy+ry));
     const scale=128/(a*c-b*b),rgb=source[j+7],r=rgb&255,g=(rgb>>8)&255,blue=rgb>>16;
     for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
       const dx=x+.5-cx,dy=y+.5-cy,d=(c*dx*dx-2*b*dx*dy+a*dy*dy)*scale;
       if(!(d>=0&&d<=1152))continue;
       const alpha=opacity[d|0]*source[j+3],k=4*(y*w+x);
       pixels[k]+=alpha*(r-pixels[k]);pixels[k+1]+=alpha*(g-pixels[k+1]);pixels[k+2]+=alpha*(blue-pixels[k+2])
     }
   }
   ctx.putImageData(image,0,0)
 }}
}

// Optional loopback server. Paths come only from validated, opaque numeric IDs.
async function serverSections(){
 const request=async(path,signal)=>{
   const r=await fetch('/_sections/'+path,{redirect:'error',mode:'same-origin',cache:'no-store',signal});
   if(!r.ok)throw Error('本地模型库不可用');
   return r
 };
 const manifest=await (await request('manifest')).json();
 if(manifest.version!==1||!Array.isArray(manifest.sections)||!manifest.sections.length)throw Error('模型库为空');
 const files=[];
 const low=new URLSearchParams(location.search).get('quality')==='low'||!document.createElement('canvas').getContext('webgl2');
 for(const item of manifest.sections){
   const s=item.camera;
   if(!/^m[0-9]+$/.test(item.id)||s.file!==item.id+'.splat')throw Error('本地清单格式错误');
   const lods=item.levels;
   const level=low?lods[0]:lods[lods.length-1];
   if(!/^m[0-9]+$/.test(level.id))throw Error('模型编号无效');
   const metadata=JSON.stringify({...s,count:level.count});
   files.push({name:item.id+'.json',size:metadata.length,text:async()=>metadata},
     {name:s.file,size:level.count*32,cancelable:true,arrayBuffer:async signal=>{
       const r=await request(level.id,signal);
       if(Number(r.headers.get('Content-Length'))!==level.count*32)throw Error('模型大小已改变');
       return r.arrayBuffer()
     }})
 }
 return files
}
