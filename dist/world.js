function createWorld(canvas){
const {cos,sin,PI,floor,max,min,abs,pow,sqrt,hypot}=Math, tau=PI*2;
let gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true}),ctx,P,A,L,cache={},verts=[],ox=0,oy=0,oz=0,angle=0,seed=15,sc=1;
if(gl){
const shader=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
P=gl.createProgram();gl.attachShader(P,shader(gl.VERTEX_SHADER,`
attribute vec3 point,paint; uniform vec3 eye,right,up,front;uniform vec2 focus; uniform float mist;varying vec3 color;
void main(){vec3 p=point-eye;float z=dot(front,p);
gl_Position=vec4(dot(p,right)*focus.x,dot(p,up)*focus.y,1.00015*z-.36,z);
float a=1.-exp(-pow(max(z,0.)*mist,1.5));
color=mix(paint,vec3(.91,.855,.73),a);
}`));gl.attachShader(P,shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec3 color;
void main(){gl_FragColor=vec4(color,1.);}`));gl.linkProgram(P);gl.useProgram(P);A=gl.getAttribLocation(P,'point');L=gl.getAttribLocation(P,'paint');gl.enableVertexAttribArray(A);gl.enableVertexAttribArray(L);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)}
else ctx=canvas.getContext('2d');
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),choose=a=>a[floor(rand()*a.length)],colors={};
function rgb(c){if(!colors[c])colors[c]=[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];return colors[c]}
function pos(x,y,z){return [ox+sc*(x*cos(angle)+z*sin(angle)),oy+sc*y,oz+sc*(z*cos(angle)-x*sin(angle))]}
function tri(a,b,c,col,v=1){
 let [r,g,h]=rgb(col);for(let p of [a,b,c])verts.push(...p,r*v,g*v,h*v)
}
function quad(a,b,c,d,col,v=1){tri(a,b,c,col,v);tri(a,c,d,col,v)}
function box(x,y,z,w,h,d,c){
 let a=pos(x-w/2,y,z-d/2),b=pos(x+w/2,y,z-d/2),e=pos(x+w/2,y,z+d/2),f=pos(x-w/2,y,z+d/2);
 let [A,B,E,F]=[a,b,e,f].map(([x,y,z])=>[x,y+h*sc,z]);
 quad(a,b,B,A,c,.88);quad(b,e,E,B,c,.7);quad(e,f,F,E,c,.79);quad(f,a,A,F,c);quad(A,B,E,F,c,1.13)
}
function ring(x,y,z,r,t,h,n,c,rot=0){
 let step=tau/n,pt=(a,r,y)=>pos(x+r*cos(a),y,z+r*sin(a));
 for(let i=0;i<n;i++){let a=rot+i*step,b=a+step,u=pt(a,t,y+h),v=pt(b,t,y+h);
 quad(pt(a,r,y),pt(b,r,y),v,u,c,.79-.26*cos(a+.5*step)-.1*sin(a+.5*step));if(t>0)tri(u,v,pos(x,y+h,z),c,1.07)}
}
function local(x,y,z,a,s,draw){let old=[ox,oy,oz,angle,sc];[ox,oy,oz]=pos(x,y,z);angle+=a;sc*=s;draw();[ox,oy,oz,angle,sc]=old}
function tree(x,y,z,h,pine=true){
 let col=choose([0x295b4b,0x427255,0x657d44,0x335e48,0x537343,0x879044,0x596e38,0x677e47]);
 if(!pine)col=choose([0xca8532,0xb85f32,0x9d9d43,0xd4a146,0x7f943b]);
 ring(x,y-.5,z,h*.044,h*.027,h*.91,5,0x60402b);
 if(pine){ring(x,y+.22*h,z,.24*h,0,h*.62,6,col);ring(x,y+.45*h,z,.19*h,0,h*.6,6,col,.35)}
 else{ring(x,y+.32*h,z,.14*h,h*.34,h*.3,7,col);ring(x,y+.62*h,z,h*.34,h*.21,h*.28,7,col);ring(x,y+.9*h,z,h*.21,0,h*.1,7,col)}
}
const brick=0x908072,red=0xa23d25,roofTile=0x475456,stone=0xb4a896;
function roof(y,w,d,h,color=roofTile,gable=false){
 const pt=(i,j,k)=>{let u=i/8,v=j/4,l=gable?1:1-.39*v;return pos(u*w*l/2,y+h*pow(v,1.56)+.12*h*pow(abs(u),5)*(1-v),k*d*(1-v)/2)};
 for(let k of [-1,1])for(let i=-8;i<8;i++)for(let j=0;j<4;j++)quad(pt(i,j,k),pt(i+1,j,k),pt(i+1,j+1,k),pt(i,j+1,k),color,(k<0?1.04:.84)+(i%2)*.035+j*.05);
 for(let k of [-1,1])for(let j=0;j<4;j++)quad(pt(8*k,j,-1),pt(8*k,j,1),pt(8*k,j+1,1),pt(8*k,j+1,-1),gable?red:color,k===1?.73:1);
 box(0,y+h,0,w*(gable?1:.64),.34,.43,0x79755e);
 for(let k of [-1,1])box(k*w*(gable?.49:.303),y+h,0,.44,.76,.5,0x847854);
}
function hall(y,w,d,h,n=5){
 box(0,y,0,w*.88,h,d*.84,0x703622);box(0,y+h-.9,0,w+.15,.82,d+.15,0x246361);
 for(let k of [-1,1])for(let j=0;j<=n;j++){
 let x=w*(j/n-.5);box(x,y,k*d/2,.42,h,.42,red);box(x,y+h-.7,k*d/2,.98,.5,.94,0xb78a4d);
 if(j<n){box(x+w/(2*n),y+.4,k*d*.427,w/n*.77,h*.62,.15,0x402d24);for(let a=1;a<=5;a++)box(x+w/n*a/6,y+.4,k*d*.44,.07,h*.62,.09,0xb58750)}
 }
 for(let k of [-1,1])box(0,y+h-.21,k*d*.54,w+.8,.23,.33,0xd19c49)
}
function arch(x,y,w,h,top,d,col){
 for(let i=0;i<24;i++){
 let a=PI*i/24,b=PI*(i+1)/24,p=x+cos(a)*w/2,q=x+cos(b)*w/2,m=y+sin(a)*h,n=y+sin(b)*h;
 for(let s of [-1,1]){let z=s*d/2;quad(pos(p,m,z),pos(q,n,z),pos(q,top,z),pos(p,top,z),col,.86);quad(pos(p,m,z*1.006),pos(q,n,z*1.006),pos(q,n+.38,z*1.006),pos(p,m+.38,z*1.006),stone,1+i%2*.13)}
 quad(pos(p,m,-d/2),pos(q,n,-d/2),pos(q,n,d/2),pos(p,m,d/2),col,.54);
 quad(pos(p,top,-d/2),pos(q,top,-d/2),pos(q,top,d/2),pos(p,top,d/2),col,1.04)
 }}
function gate(w,d,h){
 for(let i of [-1,1]){box(i*(w+5)/4,0,0,(w-5)/2,h,d,brick);box(i*2.6,0,0,.24,4,d+.05,stone)}
 arch(0,4,5,2.6,h,d,brick);box(0,h,0,w+.5,.5,d+.5,stone);
 for(let j=-w/2+.5;j<w/2;j+=1.6)for(let k of [-1,1])box(j,h+.5,k*(d/2-.2),1.04,1,.59,brick)
}
function landmark(key){
 if(key==='start'){
 for(let i=-1;i<2;i++)local(i*17,0,12,0,1,()=>{for(let j=0;j<9;j++){let radius=t=>5.15+3.4*pow((t-6.1)/6,2);ring(0,j*3,0,radius(j),radius(j+1),3,24,0xb7b2a2)}ring(0,27,0,6.1,6.1,.51,24,0x716d63);ring(0,27.52,0,5.76,5.76,.02,24,0x393633)});
 for(let i=0;i<46;i++){let f=i/45,y=20*pow(1-f,3)+2+2*sin(f*4*PI),x=i-22;box(x,0,-6,.24,y,3,0x9da6a5);box(x,y,-6,1.1,.55,5,0xdfedea);for(let k of [-1,1])box(x,y-.95,-6+k*2.5,1.15,1.56,.24,choose([0x1995c0,0x36749e,0x55b9c2]))}
 }else if(['ling','lai','yun'].includes(key)){
 let n=key==='ling'?13:key==='lai'?5:2,c=key==='yun'?0xc88761:0xb39873;
 ring(0,0,0,6.9,6.8,1.6,8,stone);ring(0,1.6,0,6,5.4,1.8,8,c);
 let y=3.4;
 for(let i=0;i<n;i++){let r=(key==='ling'?4.68:key==='yun'?5.5:4.3)*(1-.44*pow(i/n,1.55)),h=key==='ling'?i===0?8:1.12:key==='yun'?5.3:3.4-i*.27;
 ring(0,y,0,r,r,h,8,c,PI/8);
 for(let j=0;j<8;j++)local(0,0,0,j*PI/4,1,()=>{box(0,y+h*.11,-.928*r,r*.32,h*.68,.1,0x44332c);box(r*.363,y,-.927*r,.22,h,.22,0xc3aa85)});
 y+=h;ring(0,y,0,r,r*1.21,.42,8,0x967954,PI/8);ring(0,y+.42,0,r*1.21,r*1.32,.32,8,0xc4a985,PI/8);ring(0,y+.74,0,r*1.35,r*.92,.57,8,0x746654,PI/8);y+=1.31}
 if(key==='yun'){ring(0,y,0,4.2,4.5,3,24,0xd0b398);ring(0,y+3,0,4.5,3,1.7,24,0xc6a58b);y+=4.7;for(let j=0;j<13;j++)ring(0,y+j*.4,0,3-.14*j,2.6-.14*j,.4,24,0x927157);y+=5.2;for(let i of [-1,1])for(let k of [-1,1]){ring(10*i,0,10*k,1.1,.9,4,8,stone);ring(10*i,4,10*k,1.4,0,2,8,brick)}}
 ring(0,y,0,2,1.1,1,12,brick);ring(0,y+1,0,1,0,3.4,12,0x9c8155)
 }else if(key==='guo'){
 box(0,-1,0,36,.85,52,0x53989a);arch(0,0,19,6.5,7.56,6,brick);
 for(let k of [-1,1]){box(k*10,0,0,1,7.56,6,brick);for(let i=0;i<2;i++){let x=k*(12+4*i);box(x,0,0,3,3.6,6,brick);arch(x,3.6,3,2,7.56,6,brick);box(x+k*2,0,0,1,7.56,6,brick)}
 box(21*k,0,0,6,7.55,6,brick);box(0,7.56,k*2.9,46,.7,.3,stone);
 for(let i=-22;i<=22;i+=2){box(i,7.56,k*2.88,.4,1.15,.4,stone);ring(i,8.71,k*2.88,.3,0,.52,7,stone)}}
 }else if(key==='dait'){
 gate(31,19,10);
 for(let i=0;i<3;i++){let w=25-i*2,d=15-i*1.6,y=10.6+i*6;box(0,y,0,w+2,.53,d+2,0x704327);hall(y+.53,w,d,4,7);roof(y+4.48,w+4,d+4,i===2?5.5:2.65,0x75634c);
 for(let k of [-1,1]){box(0,y+2,k*(d/2+.4),w+1,.17,.18,0xcb9256);for(let j=-w/2;j<=w/2;j++)box(j,y+.5,k*(d/2+.4),.14,1.52,.14,0x9b492b);box(0,y+1.8,k*(d/2+.48),8.5,2.26,.21,0x283635);for(let j=0;j<4;j++)box(j*1.85-2.8,y+2.35,k*(d/2+.61),.72,1.06,.1,0xe6b35d)}
 }roof(26.2,24,14.5,3.3,0x806a4c)
 }else if(key==='tan'||key==='fan'){
 for(let i=0;i<(key==='tan'?3:1);i++)local(0,i*2,i*18-(key==='tan'?16:0),0,1,()=>{box(0,-i*2,0,29,1+i*2,16,stone);hall(1,20,12,5.7,key==='fan'?3:5);roof(6.7,24,16,5,key==='tan'?0xb78336:roofTile,key==='fan');for(let j=0;j<5;j++)box(0,j*.2,-9+j*.32,8,.25,.45,stone)})
 }else{
 gate(17,10,8);if(key==='yan'||key==='zi'){hall(8.6,13,7,4,3);roof(12.6,16,10,3)}
 for(let k of [-1,1])for(let i=0;i<19;i++){let x=k*(9+i*1.7),y=6+i*.48;box(x,0,i*.48,1.8,y,5,brick);for(let j of [-1,1])box(x,y,i*.48+j*2.2,1.12,1.3,.72,brick);if(i===13){box(x,0,i*.48,7,y+5,7,brick);for(let j=-2;j<=2;j+=2)box(x+j,y+1,i*.48-3.52,.8,1.8,.1,0x423c32)}}
 }
}
function bend(s,car){return 28*sin(s/91)+19*sin(s/54)+(car?9*sin(s/29):0)}
function slope(s,car){return Math.atan((bend(s+1,car)-bend(s-1,car))*.5)}
function along(s,x,car,y=0){return [bend(s,car)+x,y,s]}
function strip(z,l,x,w,y,c,car){quad(along(z,x-w/2,car,y),along(z,x+w/2,car,y),along(z+l,x+w/2,car,y),along(z+l,x-w/2,car,y),c)}
function terrain(id,car,stops){
 seed=7013*id+867;
 let z0=id*120,wide=car?5:3;
 for(let z=z0;z<z0+120;z+=5){
 let hill=t=>.55+.45*cos(t/120),plain=t=>min(1,max(0,(t-2950)/300)),level=t=>min(1,max(.12,t/310)),cliff=(s,j,k)=>{
 let f=plain(s),r=.54+.2*cos(s*.028+j*.84)+.18*cos(s*.011+j*1.7)+.08*sin(s*.084+j*.73),b=hill(s),a=k>0?1:0;
 let xx=[0,wide+.5,wide+4,15,35,60,90,134,206,310,500,780][j],h=[-.09,-.09,-.5,1,13,29,54,82,125,150,197,265][j];
 if(!a){xx=[0,wide+.5,wide+4,16,38,64,93,143,222,312,506,780][j];h=[-.1,-.1,-2.5,-5,-5,-5,-3,24,71,141,182,255][j]}
 if(j>=3)xx+=sin(s*.023+j*.6)*xx*.09;
 if(h>0)h*=r*(.56+1.86*b)*level(s)*(1-.86*f);
 return [bend(s,car)*max(0,1-xx/240)+k*xx,h,s]};
 for(let k of [-1,1])for(let j=0;j<11;j++){
 let a=cliff(z,j,k),b=cliff(z,j+1,k),c=cliff(z+5,j+1,k),d=cliff(z+5,j,k),water=k===-1&&j>=3&&j<=5;
 let col=water?0x428e8a:j===0?0x70695a:j===1?0x97906d:j>7?0x607d65:(b[1]-a[1])/(abs(b[0]-a[0]))>.82?0x9a9076:plain(z)&&j>=3?[0xbcab5e,0x8e9d4c,0xb39043,0x719553,0xc7ae68][(j+floor(z/55))%5]:[0x7c914f,0x567c42,0x477350,0x396149][j%4];
 let shade=water?.91+.08*rand():.83+.12*rand()+.14*sin(z*.057+k+j);
 tri(a,b,c,col,shade);tri(c,d,a,col,shade+.024);
 if(water){if(rand()>.29){let xx=a[0]-rand()*9;quad([xx,-4.9,z],[xx+3+rand()*8,-4.9,z],[xx+3,-4.9,z+.12],[xx,-4.9,z+.12],0x80b7ab)}continue}
 if(j>=2&&j<9&&rand()<(plain(z)?.15:.69)){
 let t=rand();let x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
 if(abs(x-bend(z,car))>wide+3)tree(x,y-.5,z,4+rand()*9,rand()>.26)}
 }
 if(car){
 strip(z,5,0,9.3,.01,0x545558,car);strip(z,3,0,.17,.041,0xfad474,car);
 for(let k of [-1,1]){strip(z,5,k*4.12,.14,.042,0xf5f0e4,car);let x=k*4.84;
 box(bend(z,car)+x,0,z,.16,.9,.16,0xdacfb2);
 quad(along(z,x,car,.59),along(z,x,car,.87),along(z+5,x,car,.87),along(z+5,x,car,.59),0xd0d1c5)}
 }else{
 strip(z,5,0,4.55,.01,0x786d60,car);
 for(let j=0;j<6;j++)strip(z+j*5/6,.28,0,2.79,.036,0x493b30,car);
 for(let x of [-.75,.75]){
 strip(z,5,x,.16,.2,0xc2b9a7,car);
 for(let k of [-.08,.08])quad(along(z,x+k,car,.02),along(z,x+k,car,.21),along(z+5,x+k,car,.21),along(z+5,x+k,car,.02),0x554835)}
 if(z%60===0){let x=bend(z,car)+2.94;box(x,0,z,.19,4.1,.19,stone);box(x,3.3,z,.62,1.36,.32,0x273534);box(x,4.03,z-.18,.32,.32,.12,0x55eb99)}
 }
 if((z<270||z>3050)&&z%25===0){let h=z<270?10+rand()*28:4+rand()*2;
 local(bend(z,car)+22,1,z,0,1,()=>{box(0,-3,0,12,h+3,10,choose([0xd4b793,0xceb187,0xebe0bd]));if(h<9)box(0,h,0,14,1.1,11,0x755543);
 for(let j=1;j<h-1;j+=3)for(let a=-3;a<=3;a+=3)box(-6.06,j,a,.14,1.45,1.55,0x44616b)})}
 }
 for(let i=0;i<stops.length;i++){let key=stops[i][1],z=i*360+27;
 if(z>=z0&&z<z0+120&&info[key][4]){let x=bend(z,car)+31;box(x,-3,z,36,10,30,0x958668);local(x,7,z,.9,.67,()=>landmark(key))}}
}
function vehicle(s,car){
 let count=car?1:6,len=car?4.1:14.8;
 for(let i=0;i<count;i++){
 let z=s-i*len,f=bend(z+len/2,car),b=bend(z-len/2,car);
 local((f+b)/2+(car?2:0),0,z,Math.atan2(f-b,len),1,()=>{
 if(car){
 box(0,.42,0,1.97,1.01,4.3,0xf4d9a0);box(0,1.44,-.4,1.84,.8,3.23,0x36464a);box(0,2.24,-.4,1.98,.16,3.4,0xffe7b7);box(0,2.45,-.4,1.5,.3,2,0x604128);
 for(let j of [-1,1]){box(j*.7,.67,-2.18,.4,.32,.09,0xe55535);for(let k of [-1,1])box(j*.91,.08,k*1.35,.4,.83,.85,0x24282b)}
 }else{
 box(0,.3,0,2.43,.82,len-.75,0x262928);box(0,1,0,3.28,3.06,len-.19,0x174e3c);box(0,4.06,0,3.18,.31,len-.15,0x92988c);box(0,4.36,0,2.53,.17,len-.24,0xbdbeb3);
 for(let y of [1.72,3.66])box(0,y,0,3.32,.16,len-.17,0xffc143);
 for(let k=-5;k<=5;k+=1.72)box(0,2.31,k,3.34,1.04,1.24,0x90babb);
 box(0,2,-len/2,.95,1.7,.14,0x2d3831);
 for(let k of [-1,1])box(k*1.17,1.43,-len/2,.31,.31,.16,0xf84429);
 for(let k of [-4,1,5])box(0,4.52,k,1.4,.16,.83,0x707c75)
 }})
 }}
function diorama(key){
 seed=173;let y=key==='guo'?-1:0;ring(0,y-3,0,47,47,2.76,72,0x74624e);ring(0,y-.24,0,47,46,.24,72,0x8a9b54);if(key!=='guo'){ring(0,-.08,0,28,28,.118,48,0xc3b18c);box(0,-.12,-31,7,.19,29,stone)}
 for(let i=0;i<65;i++){let a=tau*rand(),r=30+rand()*13,x=r*sin(a),z=r*cos(a);if(abs(x)>6&&abs(z)>6&&(key!=='guo'||abs(x)>18))tree(x,y,z,4+rand()*8,rand()>.38)}
 landmark(key)
}
let list=[],cpu=[],screen;
function mesh(key,gen,live=false){
 let o=cache[key];if(!o||live){verts=[];gen();let arr=new Float32Array(verts);o=o||{};if(gl){o.buf=o.buf||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);gl.bufferData(gl.ARRAY_BUFFER,arr,live?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);o.n=arr.length/6}else o.arr=arr;cache[key]=o}
 list.push(o)
}
function project(eye,target,fov,mist){
 let dpi=gl?min(1.65,devicePixelRatio):min(devicePixelRatio,1080/canvas.clientWidth),w=Math.round(canvas.clientWidth*dpi),h=Math.round(canvas.clientHeight*dpi);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const norm=a=>a.map(v=>v/hypot(...a)),front=norm(target.map((v,i)=>v-eye[i])),[x,y,z]=front,right=norm([z,0,-x]),up=[right[2]*y,hypot(x,z),-right[0]*y],fy=1/Math.tan(fov/2),fx=fy*h/w;
 if(gl){
 gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(let [k,v] of Object.entries({eye,front,right,up}))gl.uniform3fv(gl.getUniformLocation(P,k),v);
 gl.uniform2f(gl.getUniformLocation(P,'focus'),fx,fy);gl.uniform1f(gl.getUniformLocation(P,'mist'),mist);
 for(let o of list){gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);gl.vertexAttribPointer(A,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(L,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,o.n)}
 }else{
 // Z-buffer fallback for browsers with GPU acceleration disabled.
 if(!screen||screen.width!==w||screen.height!==h){screen=ctx.createImageData(w,h);cpu=new Float32Array(w*h)}
 const rgba=new Uint32Array(screen.data.buffer);rgba.fill(0);cpu.fill(0);
 const f=fy*h*.5,px=new Float64Array(4),py=new Float64Array(4),pz=new Float64Array(4);
 function raster(i,j,k,color){
 let ax=px[i],ay=py[i],bx=px[j],by=py[j],cx=px[k],cy=py[k];
 let left=max(0,Math.ceil(min(ax,bx,cx))),rightEdge=min(w-1,floor(max(ax,bx,cx))),top=max(0,Math.ceil(min(ay,by,cy))),bottom=min(h-1,floor(max(ay,by,cy)));
 if(left>rightEdge||top>bottom)return;
 let det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(det)<.00001)return;
 let ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det;
 let di=pz[i]-pz[k],dj=pz[j]-pz[k];
 for(let row=top;row<=bottom;row++){
 let u=ux*(left-cx)+uy*(row-cy),v=vx*(left-cx)+vy*(row-cy),at=row*w+left;
 for(let x=left;x<=rightEdge;x++,u+=ux,v+=vx,at++){
 if(u<-.0000001||v<-.0000001||u+v>1.0000001)continue;
 let d=pz[k]+di*u+dj*v;if(d<=cpu[at])continue;cpu[at]=d;rgba[at]=color
 }
 }
 }
 let xx=[0,0,0],yy=[0,0,0],zz=[0,0,0];
 for(let o of list){let a=o.arr;
 for(let j=0;j<a.length;j+=18){
 for(let k=0;k<3;k++){let i=j+k*6,dx=a[i]-eye[0],dy=a[i+1]-eye[1],dz=a[i+2]-eye[2];zz[k]=dx*x+dy*y+dz*z;
 xx[k]=(dx*right[0]+dz*right[2])*f;yy[k]=-(dx*up[0]+dy*up[1]+dz*up[2])*f}
 if(max(zz[0],zz[1],zz[2])<.18)continue;
 let n=0;
 for(let k=0;k<3;k++){
 let prev=(k+2)%3,vis=zz[k]>=.18;
 if(vis!==(zz[prev]>=.18)){
 let t=(.18-zz[prev])/(zz[k]-zz[prev]);px[n]=w*.5+(xx[prev]+(xx[k]-xx[prev])*t)/.18;py[n]=h*.5+(yy[prev]+(yy[k]-yy[prev])*t)/.18;pz[n++]=1/.18
 }
 if(vis){px[n]=w*.5+xx[k]/zz[k];py[n]=h*.5+yy[k]/zz[k];pz[n++]=1/zz[k]}
 }
 if(n<3)continue;
 let m=Math.exp(-pow(max(0,(zz[0]+zz[1]+zz[2])/3*mist),1.5)),r=min(255,230+(a[j+3]*255-230)*m),g=min(255,218+(a[j+4]*255-218)*m),b=min(255,185+(a[j+5]*255-185)*m),col=0xff000000|(b<<16)|(g<<8)|r;
 raster(0,1,2,col);if(n===4)raster(0,2,3,col)
 }}
 ctx.putImageData(screen,0,0)

 }
}
return function(scene,s,car,stops,spin=0,tilt=.28,zoom=1){
 list=[];let narrow=canvas.clientWidth<canvas.clientHeight;
 if(scene==='fly'||scene==='ride'){
 let start=floor(s/120)-2;
 for(let i=start;i<=start+(gl?8:5);i++)mesh(car+'-'+i,()=>terrain(i,car,stops));
 if(scene==='fly'){
 mesh('v',()=>vehicle(s,car),true);
 let u=s-(car?0:32),a=.82+.39*sin(s*.004)+spin;
 let d=(car?42:92)*zoom,pt=[bend(u,car),1,u];project([pt[0]-d*sin(a),d*tilt*1.99+5,pt[2]-d*cos(a)],pt,narrow?1.39:1.03,.0024)
 }else{let e=car?2:0,h=car?1.87:3.6;project([bend(s,car)+e,h,s],[bend(s+25,car)+e+spin*12,h-2+(tilt-.28)*19,s+25],(narrow?1.32:1.06)*zoom,.0041)}
 }else{
 mesh('m'+scene,()=>diorama(scene));
 let y=({ling:18,dait:15,lai:13,yun:14,start:12,guo:4})[scene]||8,d=(narrow?94:68)*zoom;
 project([d*sin(spin)*cos(tilt),y+d*sin(tilt),-d*cos(spin)*cos(tilt)],[0,y,0],.91,.001)
 }
 if(Object.keys(cache).length>26)for(let [k,o] of Object.entries(cache))if(!list.includes(o)){if(gl)gl.deleteBuffer(o.buf);delete cache[k]}
}
}
