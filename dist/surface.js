// One shared material set for WebGL and software. Indices are one-based, 0 is untextured.
const landscapes=(()=>{
 const set={atlas:null,mips:null,version:0,low:false};
 if(typeof document==='undefined')return set;
 set.low=new URLSearchParams(location.search).get('quality')==='low';
 if(set.low)return set;
 const files=['valley','flora','materials','stock'];
 Promise.all(files.map(f=>{const i=new Image();i.src=f+'.webp';return i.decode().then(()=>i)})).then(([valley,flora,stone,stock])=>{
   let sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
   const g=sheet.getContext('2d');g.imageSmoothingQuality='high';
   function tile(i,img,x,y,n=2,m=2,pad=5){
     let w=img.width/n,h=img.height/m;
     g.drawImage(img,x*w+pad,y*h+pad,w-pad*2,h-pad*2,i%4*512,Math.floor(i/4)*512,512,512)
   }
   for(let i=0;i<4;i++){tile(i,valley,i%2,i>>1);tile(12+i,stock,0,i,1,4,4)}
   for(let i=0;i<6;i++)tile(i+4,flora,i%3,Math.floor(i/3),3,2,3);
   tile(10,stone,1,1);tile(11,stone,1,0);
   // The top of the concrete tile holds 50 correctly typeset platform signs.
   g.fillStyle='#164469';g.fillRect(1536,1024,512,306);
   const stationNames=typeof stationRows==='undefined'?{10:'十渡站',11:'平峪站'}:Object.fromEntries(stationRows.map((s,i)=>[i+1,s[1]]));
   for(const [no,name] of Object.entries(stationNames)){
     let x=1536+4+((no-1)%3)*168,y=1024+2+Math.floor((no-1)/3)*18;
     g.fillStyle='#f4f1df';g.font='bold 14px sans-serif';g.textAlign='center';g.textBaseline='middle';
     let str=name.replace(/站$/,'').split('').join('  ');
     g.fillText(str,x+84,y+8,135);
     g.fillRect(x+7,y+7,17,1);g.fillRect(x+145,y+7,17,1);
   }
   set.atlas=sheet;set.version++;window.dispatchEvent(new Event('sceneReady'))
 }).catch(()=>{set.low=true;window.dispatchEvent(new Event('sceneReady'))});
 return set
})();
function materialMips(){
 if(!landscapes.atlas||landscapes.mips)return landscapes.mips;
 const a=landscapes.mips=[];
 for(let d=2048;d>=64;d>>=1){
   const s=document.createElement('canvas');s.width=s.height=d;
   const g=s.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(landscapes.atlas,0,0,d,d);
   a.push(g.getImageData(0,0,d,d).data)
 }
 return a
}
function skyWindow(canvas,heading,elevation,focus,landscape){
 if(!canvas.style)return;
 if(!landscape||landscapes.low){canvas.style.background='';return}
 const x=canvas.clientWidth*.5,y=canvas.clientHeight*.5;
 const v=Math.max(focus*1.44,canvas.clientHeight*1.19,canvas.clientWidth*.45);
 const cx=x-1.37*v-Math.atan2(Math.sin(heading),Math.cos(heading))*focus*.77;
 const cy=y+Math.tan(elevation)*focus-.72*v;
 canvas.style.background='url(horizon.webp) '+Math.round(cx)+'px '+Math.min(0,Math.round(cy))+'px / '+Math.round(3*v)+'px '+Math.round(v)+'px repeat-x,linear-gradient(#96bed7,#ffe6c5 55%,#435935 72%)'
}
function setupTerrainGL(gl){
 const shader=(type,src)=>{
   let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
 };
 const P=gl.createProgram();
 gl.attachShader(P,shader(gl.VERTEX_SHADER,`
 attribute vec3 point,paint,uv;
 varying vec2 lightPlane;
 uniform vec3 eye,right,up,front;
 uniform vec2 focus;
 varying vec3 color,st;
 void main(){
   vec3 p=point-eye;float z=dot(front,p);
   gl_Position=vec4(dot(p,right)*focus.x,dot(p,up)*focus.y,1.00015*z-.36,z);
   st=uv;color=paint;
   lightPlane=point.xz-vec2(.89,-.38)*point.y;
 }`));
 gl.attachShader(P,shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 varying vec3 color,st;
 uniform float mist,loaded;
   uniform vec3 sceneLight;
   uniform vec2 sceneryFade;
 uniform sampler2D atlas,shadows;
 uniform vec3 sunGrid;
 varying vec2 lightPlane;
 void main(){
   vec3 c=color;
   float m=floor(st.z+.5)-1.;
   if(m>=0.&&loaded>.5){
     vec2 t=1.-abs(1.-mod(st.xy,2.));
     vec2 o=vec2(mod(m,4.),floor(m/4.));
     t=.008+.984*t;
     if(m==11.)t.y=.63+.364*t.y;
     if(m==16.){o=vec2(3.,2.);t=st.xy;}
     vec4 tex=texture2D(atlas,(o+t)*.25);
     if(tex.a<.355)discard;
     c=tex.rgb*color;
     vec2 shadow=(lightPlane-sunGrid.xy)*sunGrid.z;
     if(sunGrid.z>0.&&(m<4.||m==10.||m==15.)&&min(shadow.x,shadow.y)>0.&&max(shadow.x,shadow.y)<1.){
       float d=texture2D(shadows,shadow).a;
       c*=1.-d*vec3(.49,.44,.315);
     }
     if(m==15.)c=mix(c,vec3(.64,.78,.82),.13);
   }
   float d=mist/gl_FragCoord.w;
   float haze=1.-exp(-pow(d,1.47));
   c=mix(c,vec3(.812,.83,.79),haze);
   // Premultiplied coverage keeps depth testing intact while distant terrain
   // dissolves into the photographed slopes. Portals remain opaque nearby.
   float cover=1.-smoothstep(sceneryFade.x,sceneryFade.y,1./gl_FragCoord.w);
   gl_FragColor=vec4(min(vec3(1.),c*sceneLight)*cover,cover);
 }`));
 gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P));
 gl.useProgram(P);
 const attributes=['point','paint','uv'].map(s=>gl.getAttribLocation(P,s));
 for(let a of attributes)gl.enableVertexAttribArray(a);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 let version=0;
 const sun=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sun);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(P,'shadows'),1);gl.activeTexture(gl.TEXTURE0);
 const loc={};for(let k of ['eye','front','right','up','focus','mist','loaded','sunGrid','sceneLight','sceneryFade'])loc[k]=gl.getUniformLocation(P,k);
 return ({eye,front,right,up,fx,fy,mist,w,h,list,edge,split,shadows,sceneLight=[1,1,1],sceneryFade=[2600,3000]})=>{
   if(shadows){
     gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sun);
     if(shadows.dirty)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,shadows.canvas);
     gl.uniform3f(loc.sunGrid,shadows.x,shadows.z,1/256);gl.activeTexture(gl.TEXTURE0)
   }else gl.uniform3f(loc.sunGrid,0,0,0);
   if(landscapes.version!==version){
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,landscapes.atlas);
     gl.generateMipmap(gl.TEXTURE_2D);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
     const ext=gl.getExtension('EXT_texture_filter_anisotropic');
     if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
     version=landscapes.version
   }
   gl.disable(gl.SCISSOR_TEST);gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   for(let [k,v] of Object.entries({eye,front,right,up}))gl.uniform3fv(loc[k],v);
   gl.uniform3fv(loc.sceneLight,sceneLight);gl.uniform2f(loc.sceneryFade,sceneryFade[0],sceneryFade[1]);
   gl.uniform2f(loc.focus,fx,fy);gl.uniform1f(loc.mist,mist);gl.uniform1f(loc.loaded,version);
   for(let [n,o] of list.entries()){
     if(n===edge){gl.enable(gl.SCISSOR_TEST);let cut=Math.round(w*split);gl.scissor(cut,0,w-cut,h)}
     gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);
     for(let i=0;i<3;i++)gl.vertexAttribPointer(attributes[i],3,gl.FLOAT,false,36,i*12);
     gl.drawArrays(gl.TRIANGLES,0,o.n)
   }
 }
}
// A clipped perspective-correct Z buffer also keeps cutout leaves, stone and rails
// when GPU acceleration is unavailable. The mip level uses screen area per triangle.
function setupTerrainCPU(ctx){
 let screen,depth;
 const coords=()=>new Float64Array(4);
 const px=coords(),py=coords(),pz=coords(),U=coords(),V=coords(),X=coords(),Y=coords(),Z=coords();
 return function draw({eye,front,right,up,fy,mist,w,h,list,edge,split,shadows,sceneLight=[1,1,1],sceneryFade=[2600,3000]}){
   const mips=materialMips();
   if(!screen||screen.width!==w||screen.height!==h){screen=ctx.createImageData(w,h);depth=new Float32Array(w*h)}
   const out=new Uint32Array(screen.data.buffer);out.fill(0);depth.fill(0);
   const f=fy*h*.5;
   const lx=(eye[0]-.89*eye[1]-(shadows?.x||0))*2,lz=(eye[2]+.38*eye[1]-(shadows?.z||0))*2;
   const axx=right[0]*2/f,axz=right[2]*2/f,ayx=-(up[0]-.89*up[1])*2/f,ayz=-(up[2]+.38*up[1])*2/f;
   const cx0=2*(front[0]-.89*front[1])-axx*w*.5-ayx*h*.5,cz0=2*(front[2]+.38*front[1])-axz*w*.5-ayz*h*.5;
   let clip=0;
   function raster(i,j,k,r,g,b,m,air){
     let ax=px[i],ay=py[i],bx=px[j],by=py[j],cx=px[k],cy=py[k];
     let left=Math.max(clip,Math.ceil(Math.min(ax,bx,cx))),last=Math.min(w-1,Math.floor(Math.max(ax,bx,cx))),top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
     if(left>last||top>bottom)return;
     let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<.000001)return;
     let ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det;
     let di=pz[i]-pz[k],dj=pz[j]-pz[k];
     const bg=1-air,R=207*bg,G=211*bg,B=201*bg;
     const flat=0xff000000|(Math.min(255,B+255*b*air)<<16)|(Math.min(255,G+255*g*air)<<8)|Math.min(255,R+255*r*air);
     let step=0,size=0,start=0,img;
     const ui=U[i]*pz[i],uj=U[j]*pz[j],uk=U[k]*pz[k],vi=V[i]*pz[i],vj=V[j]*pz[j],vk=V[k]*pz[k];
     if(m){
       const texels=Math.abs(((U[i]-U[k])*(V[j]-V[k])-(U[j]-U[k])*(V[i]-V[k]))/det)*262144;
       const level=texels<3?0:texels<14?1:texels<64?2:texels<265?3:texels<1100?4:5;
       const index=m===17?11:m-1;
       img=mips[level];step=2048>>level;size=step>>2;start=((index&3)+(index>>2)*step)*size;
     }
     const cast=shadows&&(m<=4||m===11||m===16);
     for(let row=top;row<=bottom;row++){
       const mx=cx0+ayx*row,mz=cz0+ayz*row;
       let u=ux*(left-cx)+uy*(row-cy),v=vx*(left-cx)+vy*(row-cy),at=row*w+left;
       for(let ix=left;ix<=last;ix++,u+=ux,v+=vx,at++){
         if(u<-.0000001||v<-.0000001||u+v>1.0000001)continue;
         const d=pz[k]+di*u+dj*v;if(d<=depth[at])continue;
         if(!m){depth[at]=d;out[at]=flat;continue}
         const tu=(uk+(ui-uk)*u+(uj-uk)*v)/d,tv=(vk+(vi-vk)*u+(vj-vk)*v)/d;
         const x=1-Math.abs(1-(tu-2*Math.floor(tu*.5))),y=1-Math.abs(1-(tv-2*Math.floor(tv*.5)));
         const s=(start+((size-2)*x+1|0)+((size-2)*(m===12?.63+.364*y:y)+1|0)*step)*4;
         if(img[s+3]<84)continue;
         depth[at]=d;
         let sh=0;
         if(cast){
           const xs=lx+(mx+ix*axx)/d|0,zs=lz+(mz+ix*axz)/d|0;
           if((xs|zs)>>>9===0)sh=shadows.data[4*(zs*512+xs)+3]/255
         }
         out[at]=0xff000000|(Math.min(255,B+img[s+2]*b*air*(1-.315*sh))<<16)|(Math.min(255,G+img[s+1]*g*air*(1-.44*sh))<<8)|Math.min(255,R+img[s]*r*air*(1-.49*sh))
       }
     }
   }
   for(let n=0;n<list.length;n++){
     if(n===edge)clip=Math.round(w*split);
     const a=list[n].arr;
     for(let l=0;l<a.length;l+=27){
       for(let k=0;k<3;k++){
         const i=l+k*9,dx=a[i]-eye[0],dy=a[i+1]-eye[1],dz=a[i+2]-eye[2];
         Z[k]=dx*front[0]+dy*front[1]+dz*front[2];
         X[k]=(dx*right[0]+dz*right[2])*f;Y[k]=-(dx*up[0]+dy*up[1]+dz*up[2])*f
       }
       const farthest=Math.max(Z[0],Z[1],Z[2]);
       if(farthest<.18||Math.min(Z[0],Z[1],Z[2])>sceneryFade[1])continue;
       // Reject whole triangles outside any one frustum plane before clipping.
       const fw=w*.5*farthest,fh=h*.5*farthest;
       if(Math.max(X[0],X[1],X[2])< -fw||Math.min(X[0],X[1],X[2])>fw||
          Math.max(Y[0],Y[1],Y[2])< -fh||Math.min(Y[0],Y[1],Y[2])>fh)continue;
       let len=0;
       for(let k=0;k<3;k++){
         let prev=(k+2)%3,vis=Z[k]>=.18,u=l+k*9+6,p=l+prev*9+6;
         if(vis!==(Z[prev]>=.18)){
           let t=(.18-Z[prev])/(Z[k]-Z[prev]);px[len]=w*.5+(X[prev]+(X[k]-X[prev])*t)/.18;py[len]=h*.5+(Y[prev]+(Y[k]-Y[prev])*t)/.18;
           U[len]=a[p]+(a[u]-a[p])*t;V[len]=a[p+1]+(a[u+1]-a[p+1])*t;pz[len++]=1/.18
         }
         if(vis){px[len]=w*.5+X[k]/Z[k];py[len]=h*.5+Y[k]/Z[k];pz[len]=1/Z[k];U[len]=a[u];V[len++]=a[u+1]}
       }
       if(len<3)continue;
       const d=(Z[0]+Z[1]+Z[2])*.333333*mist;
       const air=1/(1+Math.max(0,d)*Math.sqrt(Math.max(0,d))*(1+d*d));
       const r=a[l+3],g=a[l+4],b=a[l+5],m=mips?a[l+8]:0;
       raster(0,1,2,r,g,b,m,air);if(len===4)raster(0,2,3,r,g,b,m,air)
     }
   }
   if(sceneryFade[0]<2600){
     const [start,stop]=sceneryFade,bytes=screen.data,limit=1/start;
     for(let i=0;i<depth.length;i++){
       if(depth[i]<=0)continue;
       const j=i*4;
       if(depth[i]<limit){
         const k=Math.min(1,(1/depth[i]-start)/(stop-start));
         bytes[j+3]=255*(1-k*k*(3-2*k))
       }
       bytes[j]*=sceneLight[0];bytes[j+1]*=sceneLight[1];bytes[j+2]*=sceneLight[2]
     }
   }
   ctx.putImageData(screen,0,0)
 }
}

// Orthographic light-space projection of foliage, vehicles and piers.
// The static layer snaps to a 16 m grid. Only the moving consist needs a redraw.
function createSunGrid(gl){
 const d=gl?1024:512,res=d/256;
 const sheet=()=>{const c=document.createElement('canvas');c.width=c.height=d;return c};
 const base=sheet(),canvas=sheet(),g=base.getContext('2d'),m=canvas.getContext('2d',{willReadFrequently:!gl});
 let last=null,lastX,lastZ,prev=null;
 function paint(ctx,[px,py,pz,h,kind,angle],x,z){
   const u=px-.89*py-x,v=pz+.38*py-z;
   if(u<-35||u>280||v<-35||v>280)return;
   ctx.save();
   if(kind>0){
     const id=kind-1;
     ctx.setTransform(.38*res,.89*res,.89*res,-.38*res,u*res,v*res);
     ctx.globalAlpha=.78;
     ctx.drawImage(landscapes.atlas,id%4*512,Math.floor(id/4)*512,512,512,-h*.5,-h,h,h);
   }else{
     ctx.setTransform(res,0,0,res,u*res,v*res);
     ctx.rotate(-angle);
     const w=kind===-1?3.06:kind===-2?1.42:4.51;
     ctx.globalAlpha=.87;
     ctx.fillRect(-w*.71,-h*.5,w*1.39,h)
   }
   ctx.restore()
 }
 return (list,eye,target,edge,split)=>{
   const x=16*Math.round((target[0]-.89*target[1])/16)-128;
   const z=16*Math.round((target[2]+.38*target[1])/16)-128;
   const refresh=x!==lastX||z!==lastZ||list[0]!==last;
   if(refresh){
     g.clearRect(0,0,d,d);
     for(let o of list)for(let s of o.shapes)if(s[4]>0)paint(g,s,x,z);
     lastX=x;lastZ=z;last=list[0];
   }
   const dynamic=list.some(o=>o.shapes.some(s=>s[4]<0))&&(!isFinite(edge)||split===0);
   if(!dynamic&&!refresh&&prev&&!prev.dynamic){prev.dirty=false;return prev}
   m.clearRect(0,0,d,d);m.drawImage(base,0,0);
   if(dynamic)for(let o of list)for(let s of o.shapes)if(s[4]<0)paint(m,s,x,z);
   return prev={canvas,data:gl?null:m.getImageData(0,0,d,d).data,x,z,dirty:true,dynamic}
 }
}
