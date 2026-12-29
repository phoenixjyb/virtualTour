// A relief illustration in geographic coordinates. Hill shading is decorative, not a DEM.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(x,y,t)=>x+(y-x)*t;
function pointAt(path,k){
 let i=1;while(i<path.length-1&&path[i][0]<k)i++;
 let a=path[i-1],b=path[i],p=clamp((k-a[0])/(b[0]-a[0]),0,1);
 return [mix(a[2],b[2],p),mix(a[3],b[3],p)]
}
function relief(){
 let c=document.createElement('canvas'),w=c.width=1240,h=c.height=780,g=c.getContext('2d'),d=g.createImageData(w,h),z=new Float32Array(w*h),table=new Float32Array(65536),n=1965;
 for(let i=0;i<table.length;i++){n=(n*16807)%2147483647;table[i]=n/2147483647}
 let f=t=>t*t*(3-2*t);
 function noise(x,y){let a=Math.floor(x),b=Math.floor(y),i=(a+b*131)&65535,u=f(x-a),v=f(y-b);return mix(mix(table[i],table[(i+1)&65535],u),mix(table[(i+131)&65535],table[(i+132)&65535],u),v)}
 for(let i=0;i<w*h;i++){
 let x=i%w,y=Math.floor(i/w),t=x+y*.62,u=y-x*.34,v=0;
 for(let j=0;j<7;j++){let q=(1<<j)/112;v+=Math.abs(noise(t*q,u*q*.72)-.49)/(1<<j)**.81}
 let smooth=clamp((1010-x+.39*(y-333))/115,.14,1)*clamp((Math.abs(y-575+.6*(x-240))+.33*(x-460))/68,.19,1);
 z[i]=v*(mix(smooth,.91,clamp((x-410)/180,0,1)))
 }
 for(let i=0;i<w*h;i++){let l=(z[i+1]-z[i-1]+z[i+w]-z[i-w])*263,v=clamp(l||0,-22,38),j=i*4;d.data[j]=24+v+z[i]*22;d.data[j+1]=45+v+z[i]*28;d.data[j+2]=41+.84*v+z[i]*18;d.data[j+3]=255}
 g.putImageData(d,0,0);return c
}
let baseMap,mapScale=1,moveX=0,moveY=0,other=false,lastMap='';
function mapPaint(c,big,k,car,stations,active){
 const g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 let dp=Math.min(devicePixelRatio*1.3,2),small=w<700,scale=big?Math.min((w-(small?80:205))/3.55,(h-(small?415:310))/1.55)*mapScale:(w-70)/3.55;
 if(big)scale=Math.max(scale,43*mapScale);
 if(c.width!==Math.round(dp*w)||c.height!==Math.round(dp*h)){c.width=Math.round(dp*w);c.height=Math.round(dp*h)}
 g.setTransform(dp,0,0,dp,0,0);
 let cx=w*.5+(big?moveX:0),cy=big?h*.5+(small?20:-18)+moveY:h*.5+3;
 const xy=(lon,lat)=>[cx+(lon-114.46)*scale,cy+(39.32-lat)*scale*1.285];
 if(!baseMap)baseMap=relief();let ww=scale*5.55,hh=ww*780/1240;
 g.fillStyle='#1a312d';g.fillRect(0,0,w,h);let bw=Math.max(ww,w+2*Math.abs(cx-w*.5)),bh=Math.max(hh,h+2*Math.abs(cy-h*.5));g.drawImage(baseMap,cx-bw/2,cy-bh/2,bw,bh);
 const path=car?roadPath:railPath;
 function label(t,x,y,size,color){g.fillStyle=color;g.font='500 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor='#001511';g.shadowBlur=4;g.fillText(t,x,y);g.shadowBlur=0}
 let line=(p,col,width,dash=[])=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=width;g.strokeStyle=col;g.lineJoin='round';g.lineCap='round';g.setLineDash(dash);g.stroke();g.setLineDash([])};
 let project=p=>p.map(q=>xy(q[2],q[3])),dot=(x,y,r,col)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=col;g.fill()};
 if(big){
 let font=small?16:21;
 for(let [t,x,y] of [['山  西',113.17,39.62],['河  北',115.34,39.06],['北 京',116,40.095]])label(t,...xy(x,y),font,'#d4e7dc7a');
 if(other)line(project(car?railPath:roadPath),'#94dbed',3,[6,6])
 }
 let track=project(path);
 line(track,'#142420',big?7:4);line(track,big?'#dcc591':'#f1cb81',big?3:1.9);
 let here=xy(...pointAt(path,k)),trail=project(path.filter(q=>q[0]<k));trail.push(here);line(trail,'#ffb542',big?4:2.6);
 let lid=[car,scale,moveX,moveY,w,h,active].join('/');
 let add=big&&lastMap!==lid,labels=document.getElementById('mapLabels');if(add){labels.innerHTML='';lastMap=lid}
 let names=car?['北京','潭柘寺','霞云岭','涞水','乌龙沟','涞源','灵丘','平型关','繁峙','代县','崞阳','原平']:['北京','云居寺','十渡','百里峡','紫荆关','涞源','灵丘','平型关','繁峙','代县','崞阳','原平'];
 stations.forEach(([km],i)=>{
 let [x,y]=xy(...pointAt(path,km));
 let end=i===0||i===11;
 if(!big){
 if([0,2,5,6,8,9,11].includes(i)){dot(x,y,end?4:2.8,'#fae3b7');dot(x,y,end?2.5:1.5,'#885327')}
 if([0,5,11].includes(i))label(names[i],x+(i===0?-7:i===11?17:0),y+(i===11?9:-16),end?14:12,'#fff');
 }else{
 dot(x,y,end?7:5,'#ffe6b5');dot(x,y,end?4:3,'#4c391c');
 if(add&&(!small||mapScale>1.65||[0,2,5,6,9,11].includes(i))){
 let dx=[10,3,0,-14,9,0,0,0,1,0,-30,22][i],dy=[-27,29,-26,27,-29,32,-28,29,-28,34,-20,21][i];
 if(small&&i===0)dx=-7;if(small&&i===9){dx=6;dy=16}if(small&&i===11){dx=19;dy=28}if(x<-15||x>w+15||y<50||y>h-110)return;
 let b=document.createElement('button');b.textContent=names[i];b.style.left=clamp(x+dx,24,w-24)+'px';b.style.top=y+dy+'px';b.className=active===i?'active':'';b.onclick=()=>go(i);labels.append(b)}
 }
 });
 dot(...here,big?18:11,'#ffbd445a');dot(...here,big?10:6,'#fffbde');dot(...here,big?6.5:4,'#faaf36');
 if(!big){let x=22,y=24;g.fillStyle='#fff';g.beginPath();g.moveTo(x,y-9);g.lineTo(x-5,y+6);g.lineTo(x,y+3);g.lineTo(x+5,y+6);g.fill();label('北',x,y+18,11,'#ddd')}
}
// Selected photographs are textured onto a shallow, hand-profiled perspective mesh.
// The camera baseline is intentionally small: a single photo contains no hidden surfaces.
function makeCinema(canvas){
 let gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:true}),ctx;
 let imgs=new Map(),current,prev,key='',tex,old,mat,program,count,sliding=0,first=true,order=0;
 const depth={
 yun:[.608,.46,.11,.48],ling:[.276,.58,.1,.42],lai:[.38,.51,.13,.55],dait:[.53,.55,.26,.39],guo:[.5,.48,.61,.28],start:[.45,.62,.37,.24],tan:[.57,.56,.27,.27],fan:[.5,.5,.45,.38],zi:[.53,.58,.25,.2],end:[.5,.6,.21,.35],shidu:[.8,.53,.24,.26],wu:[.6,.5,.2,.23],bai:[.05,.54,.28,.61],ping:[.32,.6,.13,.19]};
 function load(src){
 if(!imgs.has(src)){let img=new Image();img.src=src;imgs.set(src,img)}
 return imgs.get(src)
 }
 if(gl){
 program=gl.createProgram();
 function add(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 add(gl.VERTEX_SHADER,`attribute vec2 grid;uniform vec4 portrait;uniform vec4 shot;uniform vec3 shift;uniform vec2 fit;varying vec2 uv;
 void main(){
 vec2 q=(grid-portrait.xy)/portrait.zw;
 float nearField=.5*pow(grid.y,3.)+.38*exp(-dot(q*q,q*q))+.08*abs(grid.x-.5);
 float Z=1./(.21+nearField);vec2 n=vec2(grid.x*2.-1.,1.-grid.y*2.);
 float z=Z-shift.z;
 gl_Position=vec4(((n*Z-shift.xy)/z)*fit,0.,1.);
 uv=grid*shot.zw+shot.xy;
 }`);
 add(gl.FRAGMENT_SHADER,`precision mediump float; uniform sampler2D source;uniform float alpha;varying vec2 uv;
 void main(){gl_FragColor=vec4(texture2D(source,uv).rgb,alpha);}`);
 gl.linkProgram(program);gl.useProgram(program);let ar=[];
 for(let i=0;i<96;i++)for(let j=0;j<64;j++){let x=i/96,y=j/64,X=(i+1)/96,Y=(j+1)/64;ar.push(x,y,X,y,X,Y,x,y,X,Y,x,Y)}
 count=ar.length/2;let id=gl.getAttribLocation(program,'grid');gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(ar),gl.STATIC_DRAW);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,2,gl.FLOAT,false,8,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
 }else ctx=canvas.getContext('2d');
 function pass(item,w,h,alpha){
 let {img,cell,p,x,y,model,zoom}=item;if(!img?.naturalWidth)return;
 let aspect=img.width/img.height,wide=w/h,ax=Math.max(1,aspect/wide),ay=Math.max(1,wide/aspect),isPhoto=cell<0;
 let sx=isPhoto?0:(cell%2)*.5+.003,sy=isPhoto?0:(cell>>1)*.5+.004,size=isPhoto?1:.492;
 let tx=Math.sin(p*3.1-1.3),base=(isPhoto?1.045:1.065)*zoom;
 if(gl){
 if(!item.tex){item.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,item.tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img)}
 gl.bindTexture(gl.TEXTURE_2D,item.tex);let uni=n=>gl.getUniformLocation(program,n);
 gl.uniform4fv(uni('portrait'),depth[model]||[.52,.65,.35,.32]);gl.uniform4f(uni('shot'),sx,sy,size,size);
 gl.uniform3f(uni('shift'),x+(isPhoto?.044*tx:.011*tx),y,isPhoto?.065*p:item.img.src.includes('air.webp')?.15*p:0);
 gl.uniform2f(uni('fit'),ax*base,ay*base);gl.uniform1f(uni('alpha'),alpha);gl.drawArrays(gl.TRIANGLES,0,count)
 }else{ctx.globalAlpha=alpha;let fw=w*ax*base*(1+(isPhoto||item.img.src.includes('air.webp')?.06*p:0)),fh=h*ay*base*(1+(isPhoto||item.img.src.includes('air.webp')?.06*p:0));ctx.drawImage(img,img.width*sx,img.height*sy,img.width*size,img.height*size,(w-fw)/2-(x+tx*.024)*w/2,(h-fh)/2+y*h/2,fw,fh)}
 }
 return function(src,cell,p,model,x,y,zoom,stamp){
 let img=load(src),id=src+'-'+cell;
 if(!img.complete||!img.naturalWidth)return false;
 if(id!==key){if(prev?.tex&&gl)gl.deleteTexture(prev.tex);prev=current;current={img,cell,model};sliding=stamp;key=id}
 Object.assign(current,{p,x,y,zoom});
 let dp=Math.min(1.55,devicePixelRatio),w=Math.round(canvas.clientWidth*dp),h=Math.round(canvas.clientHeight*dp);
 if(!w||!h)return false;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 if(gl)gl.viewport(0,0,w,h);let t=prev?clamp((stamp-sliding)/1050,0,1):1;
 if(t<1)pass(prev,w,h,1);pass(current,w,h,t*t*(3-2*t));return true
 }
}
// Perspective foreground for the cab shots. Distances advance in metres with time.
// The steel and timber are meshes projected separately over a fixed landscape plate.
function motionLayer(canvas,scene,air,car,cell,time,progress,fade,zoom,pan,tilt){
 if(scene!=='clip'){canvas.hidden=true;return}canvas.hidden=false;
 let dpi=Math.min(devicePixelRatio,1.5),w=canvas.clientWidth,h=canvas.clientHeight,g=canvas.getContext('2d');
 if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi)}
 g.setTransform(dpi,0,0,dpi,0,0);g.clearRect(0,0,w,h);g.globalAlpha=fade;
 if(air){
 for(let j=0;j<6;j++){let t=time*.069+j*.024,px=((t%1.33)-.14)*w,py=(.25+.05*Math.sin(t*4)+.03*Math.sin(j*5))*h,sz=(.006+.003*Math.sin(j*2.23))*w,flap=Math.sin(time*5.5+3*j)*sz*.41;
 g.fillStyle='rgba(30,36,28,.66)';g.beginPath();g.moveTo(px-sz,py+flap);g.quadraticCurveTo(px-sz*.45,py-sz*.24,px,py);g.quadraticCurveTo(px+.46*sz,py-sz*.24,px+sz,py+flap);g.quadraticCurveTo(px+sz*.35,py-.1*sz,px,py+.21*sz);g.quadraticCurveTo(px-sz*.3,py-.1*sz,px-sz,py+flap);g.fill()}
 return
 }
 let scale=Math.max(w/418,h/235.25)*1.065*zoom;
 g.translate(w/2-pan*.025*w,h/2+(tilt-.28)*.085*h);g.scale(scale,scale);g.translate(-209,-117.625);
 const rows=car?[[170,200,200,200],[172,278,295,270],[173,256,231,230],[146,198,199,201]]:[[122,209,210,211],[129,270,283,281],[132,256,237,239],[111,212,213,215]];
 let [horizon,far,mid,near]=rows[cell],range=235-horizon;
 const center=f=>far*(1-f)*(1-f)+(4*mid-far-near)*f*(1-f)+near*f*f;
 const pt=(z,x,y)=>{let f=5.2/z;return [center(f)+x*f,horizon+range*f-y*f]};
 function band(z,l,w,x,y,c){
 let a=pt(z,x-w,y),b=pt(z,x+w,y),d=pt(z+l,x+w,y),e=pt(z+l,x-w,y);
 g.fillStyle=c;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...d);g.lineTo(...e);g.closePath();g.fill()
 }
 if(!car){
 let width=[40,38,37,43][cell];
 for(let j=86;j>3;j--){
 let z=j*.59-(time*9.7)%.59,f=5.2/z;if(f>1.15)continue;
 g.globalAlpha=fade*clamp((f-.27)*2,0,.93);
 band(z,.65,width*1.29,0,0,'#4c453f');
 band(z,.27,width*1.26,0,.1,cell===3?'#b7987f':'#9b9083');
 band(z,.042,width*1.26,0,.1,'#c8baa3');
 for(let k of [-1,1]){
 band(z,.65,2.87,width*k,.22,'#433128');
 band(z,.65,1.48,width*k,.4,k>0?'#edceb0':'#e6d9c7');
 band(z,.65,.51,width*k+.9,.47,'#fff5dc');
 band(z,.24,2,width*k*.87,.41,'#352e29')
 }}
 }else{
 for(let j=30;j>=1;j--){let z=j*4.9-time*10.2%4.9,f=5.2/z;if(f>1.45)continue;g.globalAlpha=fade*.84*clamp((f-.15)*3,0,1);band(z,5,8,0,0,cell===3?'#696064':'#626369');band(z,2.1,2.07,0,0,'#ffca62')}
 }
 for(let n=18;n>=0;n--){
 let z=n*10+5.3-(time*14)%10;if(z<=0)continue;let f=5.2/z;if(f>1.6||f<.1)continue;
 let k=(n+Math.floor(time*14/10))%2?-1:1;let [x,y]=pt(z,(car?195:119)*k,0);
 g.globalAlpha=fade*clamp((f-.1)*2.2,0,.84);
 let hh=f*(car?37:32),ww=f*(car?3:3.4);
 g.fillStyle='#d6ceb7';g.fillRect(x-ww/2,y-hh,ww,hh);
 g.fillStyle='#384547';g.fillRect(x-ww/2,y-hh*.87,ww,hh*.23);g.fillStyle=k<0?'#e99844':'#fff5be';g.fillRect(x-ww*.3,y-hh*.84,ww*.6,hh*.09)
 }
}
