function createWorld(canvas){
const {cos,sin,PI,floor,max,min,abs,pow,sqrt,hypot}=Math, tau=PI*2;
let gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true}),cache={},verts=[],ox=0,oy=0,oz=0,angle=0,seed=15,sc=1;

const pipeline=gl?setupTerrainGL(gl):setupTerrainCPU(canvas.getContext('2d'));
let regionCamera=null,fast=false,landscape=true,quality=-1,rich=false,shapes=[],shadowGrid=null;
const surfaceMap=new Map();
function coat(list,...material){for(let c of list)surfaceMap.set(c,material)}
// Horizontal and vertical mapping in world metres keeps texture phase across blocks.
coat([0x428e8a,0x378a88,0x4e969a,0x53989a],16,27,16,1.13);
coat([0x786d60,0x7d7468,0x70695a],4,4.3,4.3,.92);
coat([0x545558],11,6.2,7,1.04);
coat([0x9a9076,0x9c8d72,0x716953],2,31,27,1.13);
coat([0x607d65,0x477350,0x396149,0x567c42,0x527859,0x3b674a,0x628051,0x789452,0x537555,0x6b8145,0x527747,0x65794d,0x54744a],1,111,107,1.14);
coat([0x7c914f,0x879466,0x8a9b54,0x858b53,0x84904b,0x97906d,0x958668],3,13,13,1);
coat([0xbcab5e,0x8e9d4c,0xb39043,0x719553,0xc7ae68],3,44,52,1.12);
coat([0xa59986,0x867b69,0x92816c,0x65615a,0x363d40,0x4f5451,0x908072,0xc2b498,0x897761,0xada493,0xc6bdae,0xbfb69c,0xbcac90,0x938879,0x908376,0xb4a896,0x967954,0xc7b899,0xb39873,0x74624e,0xc4a985,0x93816c,0x493b30,0x4e4035,0xdeccad,0xd6a566,0xe1d4bb,0xa9a594,0xd4b793,0xceb187,0xebe0bd,0xe0c59d],12,7.5,5.8,1.55);
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),choose=a=>a[floor(rand()*a.length)],colors={};
function rgb(c){if(!colors[c])colors[c]=[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];return colors[c]}
function pos(x,y,z){return [ox+sc*(x*cos(angle)+z*sin(angle)),oy+sc*y,oz+sc*(z*cos(angle)-x*sin(angle))]}
function tri(a,b,c,col,v=1){
 let [r,g,h]=rgb(col),m=rich&&surfaceMap.get(col);
 if(!m){
   for(let p of [a,b,c])verts.push(p[0],p[1],p[2],r*v,g*v,h*v,0,0,0);
   return
 }
 const [id,d,e,k]=m;
 const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2];
 const nx=abs(aby*acz-abz*acy),ny=abs(abz*acx-abx*acz),nz=abs(abx*acy-aby*acx);
 let weight=id===12?1:id===3?.35:.08;
 let light=v*k;
 // Limestone strata run across rather than along a steep face.
 for(let p of [a,b,c]){
   let x=p[0],y=p[1],z=p[2],u=x/d,t=z/e;
   if(id===12){u=(nx>nz?z:x)/d;t=(ny>max(nx,nz)?z:-y)/e;if(ny>max(nx,nz))u=x/d}
   else if(id===2){u=(nx>nz?z:x)/d;t=(.17*(nx>nz?x:z)-y)/e}
   else if(id<=3&&max(nx,nz)>ny*1.41){u=(nx>nz?z:x)/d;t=-y/e}
   else if(id===1){u=(z+x*.22)/d;t=(x*.98-.26*z+(x<0?-1:1)*.55*y)/e}
   else if(id===3)t+=y/e;
   let l=light;
   if(id<=3)l*=.97+.085*sin(.045*z+x*.02)+.085*cos(y*.041+z*.062);
   verts.push(x,y,z,l*(1+(r-.6)*weight),l*(1+(g-.6)*weight),l*(1+(h-.6)*weight),u,t,id)
 }
}
function quad(a,b,c,d,col,v=1){tri(a,b,c,col,v);tri(a,c,d,col,v)}
function panel(a,b,c,d,id,l=1,u=1,top=0,bottom=1){
 const vertex=(p,x,y)=>verts.push(p[0],p[1],p[2],l,l,l,x,y,id);
 vertex(a,0,top);vertex(b,u,top);vertex(c,u,bottom);vertex(a,0,top);vertex(c,u,bottom);vertex(d,0,bottom)
}
function stationSign(no,x,y,z,width,height){
 if(!rich)return;
 const u=(4+((no-1)%3)*168+2)/512,v=(2+floor((no-1)/3)*18)/512;
 const put=(dx,dy)=>verts.push(...pos(x,y+height*(1-dy),z+width*(.5-dx)),1,1,1,u+dx*164/512,v+dy*16/512,17);
 put(0,0);put(1,0);put(1,1);put(0,0);put(1,1);put(0,1)
}
function foliage(x,y,z,h,id){
 const a=rand()*PI,half=h*(id===9?.77:id===10?.69:.51),tint=.82+rand()*.36;
 for(let i=0;i<2;i++){
   let angle=a+i*PI*.5,dx=half*cos(angle),dz=half*sin(angle);
   panel(pos(x-dx,y+h,z-dz),pos(x+dx,y+h,z+dz),pos(x+dx,y,z+dz),pos(x-dx,y,z-dz),id,tint*(1-.075*i))
 }
 if(id===6||id===7||id===8||id===5){
   shapes.push([...pos(x,y,z),h*sc,id])
 }
}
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
 if(rich){foliage(x,y-.18,z,h,pine?choose([5,6,6,7,7,7,7]):8);return}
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
 if(key==='start'||key==='dait'){heritageSite(api,key,'all')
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
 }else if(key==='tan'||key==='fan'){
 for(let i=0;i<(key==='tan'?3:1);i++)local(0,i*2,i*18-(key==='tan'?16:0),0,1,()=>{box(0,-i*2,0,29,1+i*2,16,stone);hall(1,20,12,5.7,key==='fan'?3:5);roof(6.7,24,16,5,key==='tan'?0xb78336:roofTile,key==='fan');for(let j=0;j<5;j++)box(0,j*.2,-9+j*.32,8,.25,.45,stone)})
 }else{
 gate(17,10,8);if(key==='yan'||key==='zi'){hall(8.6,13,7,4,3);roof(12.6,16,10,3)}
 for(let k of [-1,1])for(let i=0;i<19;i++){let x=k*(9+i*1.7),y=6+i*.48;box(x,0,i*.48,1.8,y,5,brick);for(let j of [-1,1])box(x,y,i*.48+j*2.2,1.12,1.3,.72,brick);if(i===13){box(x,0,i*.48,7,y+5,7,brick);for(let j=-2;j<=2;j+=2)box(x+j,y+1,i*.48-3.52,.8,1.8,.1,0x423c32)}}
 }
}
// Deck beams follow the curved axis. The river and piers sit below the moving camera.
function bridgePiece(z,car){
 const wide=car?5.07:2.7, spanY=7.9;
 const p=(u,x,h)=>along(u,x,car,h);
 const face=(x,y,dy,c)=>quad(p(z,x,y),p(z+5,x,y),p(z+5,x,y+dy),p(z,x,y+dy),c);
 const slab=(x,h,w,color)=>strip(z,5,x,w,h,color,car);
 slab(0,-.048,wide*2,0xb4a896);
 for(let k of [-1,1]){
   let x=wide*k;
   face(x,-1.31,1.25,0x908376);face(x,-.43,.2,0xc2b498);
   if(!car){
     for(let y of [.16,.57,1.01])face(x,y,.072,0x817b66);
     for(let j=0;j<5;j+=2.5)box(bend(z+j,car)+x,0,z+j,.09,1.08,.092,0x7f807a)
   }
 }
 if(z%20===0){
   local(bend(z,car),-spanY-1,z,slope(z,car),1,()=>{
     box(0,0,0,wide*1.17,spanY-.6,1.78,0xb4a896);box(0,spanY-.75,0,wide*1.91,.68,2.91,0x908376)
   })
 }
}
function bend(s,car){return travelAxis(s,car)}
function slope(s,car){return Math.atan((bend(s+1,car)-bend(s-1,car))*.5)}
function along(s,x,car,y=0){return [bend(s,car)+x,y,s]}
function strip(z,l,x,w,y,c,car){quad(along(z,x-w/2,car,y),along(z,x+w/2,car,y),along(z+l,x+w/2,car,y),along(z+l,x-w/2,car,y),c)}
function terrain(id,car,stops){
 seed=7013*id+867;
 let z0=id*120,wide=car?5:3;
 const bored=s=>(car?tunnelEpisodes.road:tunnelEpisodes.rail).some(([l,r])=>s>=l-8&&s<=r+8);
 for(let z=z0;z<z0+120;z+=5){
 const over=spanAt(car,z+2.5);
 if(over)bridgePiece(z,car);
 const plain=t=>district(car,t).fields>.56,cliff=(s,j,k)=>{
   const D=district(car,s),span=spanAt(car,s);
   const wet=easeRoute((D.river*k-.15)/.54);
   const rock=.46+.23*cos(.022*s+j*.61+k*2.3)+.17*sin(.0125*s+j*1.8+k)+.1*cos(.081*s+j*.31);
   let xx=[0,wide+.5,wide+3.7,14,29,50,78,124,201,315,480,750][j];
   if(j>=3)xx+=sin(.021*s+.55*j+.32*k)*xx*.092;
   const zscale=[0,0,0,2,13,29,45,67,88,99,136,162][j];
   let h=j<3?[-.085,-.09,-.34][j]:(rock+.12)*zscale*D.relief*(.99+.29*sin(s*.018+k*1.83))*(1-D.fields*.63);
   if(j>2&&j<7)h=(1-wet)*h-wet*2.6;
   if(j===2)h-=wet*.88;
   if(j>0&&j<=3&&bored(s))h=min(h,-.22);
   if(j>=3)h*=.76;
   if(span&&j<7)h=-7.9;
   if(j>=3&&!span)for(const [a,b] of spans[+car]){
      const dist=max(a-s,s-b);
      if(dist<20)h=mix(-7.9,h,easeRoute(dist/20))
   }
   if(j>=4&&j<7&&!span&&D.city>.35)h=min(h,.15);
   return [bend(s,car)*max(0,1-xx/580)+k*xx,h,s]
 };
 const D=district(car,z);
 const left=Array.from({length:12},(_,j)=>cliff(z,j,-1)),right=Array.from({length:12},(_,j)=>cliff(z,j,1));
 const left2=Array.from({length:12},(_,j)=>cliff(z+5,j,-1)),right2=Array.from({length:12},(_,j)=>cliff(z+5,j,1));
 for(let k of [-1,1])for(let j=0;j<11;j++){
 const p=k===1?right:left,q=k===1?right2:left2;
 let a=p[j],b=p[j+1],c=q[j+1],d=q[j],water=!!over&&j<=5||k*D.river>.53&&j>=3&&j<=5;
 if(water&&max(abs(a[1]-d[1]),abs(b[1]-c[1]),abs(a[1]-b[1]))>1.6)water=false;
 let col=water?0x428e8a:j===0?0x70695a:j===1?0x97906d:j>7?0x607d65:(b[1]-a[1])/(abs(b[0]-a[0]))>.82?0x9a9076:plain(z)&&j>=3?[0xbcab5e,0x8e9d4c,0xb39043,0x719553,0xc7ae68][((j+floor(z/55))%5+5)%5]:[0x7c914f,0x567c42,0x477350,0x396149][j%4];
 let shade=water?1.05:.9+.09*sin(z*.031+k+j*.29)+.045*cos(z*.064-j*.51);if(j>2&&abs(b[1]-a[1])>7&&k<0)shade*=.82;
 tri(a,b,c,col,shade);tri(c,d,a,col,shade+.024);
 if(rich&&!water&&j>=1&&j<=7&&!(j<=3&&bored(z))){
   const n=j===1?4:j===2?3:2;
   for(let u=0;u<n;u++){
     let f=.12+.86*rand(),v=rand(),p=a.map((el,i)=>(1-v)*(el+(b[i]-el)*f)+v*(d[i]+(c[i]-d[i])*f));
     if(!car&&abs(z-Math.round(z/125)*125)<19&&k>0&&j<=2)continue;
     if(j<3)foliage(p[0],p[1]-.24,p[2],.48+rand()*(j===2?1.45:.61),rand()<.53?9:10);
     else if(rand()<D.trees*(j<7?.76:.40))tree(p[0],p[1]-.5,p[2],2.8+rand()*(3.1+6.3*D.trees),rand()<.86-.45*D.fields);
     else if(D.fields>.6&&j<6&&rand()<.44)foliage(p[0],p[1]-.16,p[2],1.5+rand()*.65,10)
   }
 }
 if(water){if(!rich&&rand()>.29){let xx=a[0]-rand()*9;quad([xx,-4.9,z],[xx+3+rand()*8,-4.9,z],[xx+3,-4.9,z+.12],[xx,-4.9,z+.12],0x80b7ab)}continue}
 if(j>=2&&j<9&&!(j<=3&&bored(z))&&rand()<D.trees*.53){
 let t=rand();let x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]);
 if(abs(x-bend(z,car))>wide+3.2)tree(x,y-.6,z,4+rand()*9,rand()>.26)}
 }
 if(car){
 strip(z,5,0,9.3,.01,0x545558,car);const stop=along(z+5,0,car,.041),start=along(z,0,car,.041),mid=start[0]+.6*(stop[0]-start[0]);
 quad(along(z,-.079,car,.041),along(z,.079,car,.041),[mid+.079,.041,z+3],[mid-.079,.041,z+3],0xf1b841);
 for(let k of [-1,1]){strip(z,5,k*4.12,.14,.042,0xf5f0e4,car);let x=k*4.84;
 box(bend(z,car)+x,0,z,.16,.9,.16,0xdacfb2);
 quad(along(z,x,car,.59),along(z,x,car,.87),along(z+5,x,car,.87),along(z+5,x,car,.59),0x81837b);
 for(let y of [.6,.72,.84]){
    quad(along(z,x,car,y),along(z,x,car,y+.04),along(z+5,x,car,y+.04),along(z+5,x,car,y),0xb4b5aa);
    strip(z,5,x,.115,y+.04,0xb5b7af,car)
 }}
 }else{
 strip(z,5,0,4.55,.01,0x786d60,car);
 for(let j=0;j<6;j++)strip(z+j*5/6,.28,0,2.79,.036,0x493b30,car);
 for(let x of [-.75,.75]){
 strip(z,5,x,.135,.2,0xa39b87,car);
 strip(z,5,x-.024,.057,.208,0xf2e6d5,car);
 if(rich)for(let n=0;n<6;n++){
    let q=z+n*5/6;
    strip(q,.26,x,.397,.053,0x372f27,car);
    for(let j of [-1,1])strip(q+.04,.155,x+j*.139,.079,.082,0x776c58,car)
 }
 for(let k of [-.08,.08])quad(along(z,x+k,car,.02),along(z,x+k,car,.21),along(z+5,x+k,car,.21),along(z+5,x+k,car,.02),0x554835)}
 if(!over&&z%60===0&&!bored(z)&&z%125>16&&z%125<109){let x=bend(z,car)+2.94;box(x,0,z,.19,4.1,.19,stone);box(x,3.3,z,.62,1.36,.32,0x273534);box(x,4.03,z-.18,.32,.32,.12,0x55eb99)}
 }
 if(!over&&z%25===0&&!bored(z)&&rand()<max(D.city*.6,D.homes)&&D.river<.16&&D.relief<.53){let h=rand()<D.city?11+rand()*19:4+rand()*2;
 local(bend(z,car)+23+rand()*9,.25,z,slope(z,car),1,()=>{box(0,-6,0,12,h+6,10,choose([0xd4b793,0xceb187,0xebe0bd]));if(h<9)box(0,h,0,14,1.1,11,0x755543);
 for(let j=1;j<h-1;j+=3)for(let a=-3;a<=3;a+=3){
   box(-6.06,j,a,.14,1.45,1.55,0x44616b);box(a,j,-5.04,1.45,1.55,.14,0x44616b)
 }})}
 if(!over&&D.works>.42&&z%75===0) local(bend(z,car)-35,.05,z,0,1,()=>{
   box(0,-3,0,28,12,18,0x867b69);
   for(let k of [-1,1]){
     ring(k*6,7,2,2,1.3,21,16,0x967954);
     for(let v=0;v<3;v++)ring(k*6,19+v*3,2,1.82,1.74,1.1,16,0xe0c59d)
   }
 });
 if(!car&&z%50===0&&!bored(z)&&!over){
   let x=bend(z,car)-4.45;
   box(x,0,z,.15,7.32,.15,0x867b69);
   for(let d of [6.54,7.07])box(x,d,z,1.9,.11,.13,0x908072);
 }
 if(car&&D.city>.34&&z%40===0&&!bored(z)){
   let x=bend(z,car)+5.3;
   box(x,0,z,.14,7.6,.14,0xb4a896);box(x-.73,7.58,z,1.54,.14,.16,0xb4a896);box(x-1.69,7.47,z,.75,.17,.23,0xffefc2)
 }
 }
 for(let i=0;i<stops.length;i++){let key=stops[i][1],z=car?i*360+27:railBook.findIndex(s=>s.chapter===i)*125+27;
 if(z>=z0&&z<z0+120&&info[key][4]&&!bored(z)&&!spanAt(car,z)&&district(car,z).river<.48){let x=bend(z,car)+43;box(x,-4,z,34,4.35,29,0xb4a896);local(x,.35,z,.9,.59,()=>landmark(key))}}
}
function stationArea(id){
  for(let i=0;i<railBook.length;i++){
    let st=railBook[i],z=i*125;
    if(st.historic||tunnelEpisodes.rail.some(([a,b])=>z>=a-9&&z<=b+9)||z<id*120||z>=(id+1)*120)continue;
    let big=st.rank!=='四等站',h=big?6.8:4.1,col=[0xdeccad,0xd6a566,0xe1d4bb,0xa9a594][i%4];
    for(let d=-15;d<15;d+=2.5){
      let l=z+d,r=l+2.5;quad(along(l,2,false,.94),along(r,2,false,.94),along(r,10,false,.94),along(l,10,false,.94),0xc2b498);
      quad(along(l,2,false,0),along(r,2,false,0),along(r,2,false,.94),along(l,2,false,.94),0x897761)
    }
    local(bend(z,false)+9,.95,z,slope(z,false),1,()=>{
      box(0,0,0,5,h,big?18:12,col);box(-.4,h,0,6.4,.49,big?18.9:13,0x58574e);
      for(let j=-2;j<=2;j++)box(-2.54,j===0?0:1,j*2.27,.21,j===0?3.4:1.75,1.65,0x395257);
      for(let j of [-1,1])box(-4.8,0,4.7*j,.17,3.57,.17,0x837465);
      box(-3.7,3.48,0,4.1,.23,11,0x63757b);
      if(rich){
        const l=big?9.47:6.55;
        box(-2.62,.01,0,.19,.59,l*2,0x675e54);
        for(let k of [-1,1]){
          quad(pos(-3.75,h+.48,k*l),pos(-.37,h+1.68,k*l),pos(-.37,h+1.68,-k*l),pos(-3.75,h+.48,-k*l),0x4d514d);
          quad(pos(2.95,h+.48,k*l),pos(-.37,h+1.68,k*l),pos(-.37,h+1.68,-k*l),pos(2.95,h+.48,-k*l),0x3e4242);
          tri(pos(-3.75,h+.48,k*l),pos(-.37,h+1.68,k*l),pos(2.95,h+.48,k*l),col,.87);
          for(let j of [-1,1])box(j*1.18,1.12,k*(l-.43),1.44,1.64,.16,0x30404a);
          box(-2.64,.39,k*(l-.69),.11,h,.1,0x533b30)
        }
        for(let j=-l;j<l;j+=.67)quad(pos(-3.76,h+.51,j),pos(-.37,h+1.71,j),pos(-.37,h+1.71,j+.075),pos(-3.76,h+.51,j+.075),0x828373);
        if(big)for(let j=-3;j<=3;j++){
          box(-2.55,4.18,j*2.35,.24,1.86,1.82,0x273c48);
          box(-2.69,4.1,j*2.35,.12,1.94,.063,0xdccba9);
          box(-2.72,5.58,j*2.35,.11,.07,1.86,0xb29f89)
        }
        box(-5.74,3.06,0,.12,.96,7.61,0x34424a);
        stationSign(st.no,-5.812,3.13,0,7.44,.79);
        for(let k of [-1,1])box(-5.75,3.38,k*4.61,.086,.19,1.47,0xd5c9b3)
      }
    })
  }
}
function wheel(x,y,z,r,depth,steel){
 for(let j=0;j<12;j++){
   const p=(i,side,rad)=>pos(x+depth*side/2,y+rad*cos(i*PI/6),z+rad*sin(i*PI/6));
   quad(p(j,-1,r),p(j+1,-1,r),p(j+1,1,r),p(j,1,r),0x202121);
   let k=x<0?-1:1;
   quad(p(j,k,r),p(j+1,k,r),p(j+1,k,.64*r),p(j,k,.64*r),0x212323);
   tri(p(j,k,.64*r),p(j+1,k,.64*r),pos(x+depth*.6*k,y,z),steel,j%2?1:.64)
 }
}
function trainCar(l,head){
 shapes.push([...pos(0,1.04,0),l,-1,angle]);
 const end=l/2-.125,color=head?0x173451:0x102e24;
 box(0,.69,0,2.68,.52,l-.57,0x222322);
 box(0,1.1,0,3.13,2.87,l-.29,color);
 for(let k of [-1,1]){
   let z=end*k;
   box(0,.6,k*l*.34,2.54,.43,2.8,0x292b2b);
   for(let side of [-1,1])for(let j of [-1,1])wheel(side*.81,.635,k*l*.34+j*.92,.446,.22,0x494743);
   panel(pos(1.58*k,4,z),pos(1.58*k,4,-z),pos(1.58*k,1.11,-z),pos(1.58*k,1.11,z),head?14:13,k===-1?1.04:.82,head?1:2);
   box(k*1.51,1.07,0,.15,.13,l-.32,0x252d29);
   box(0,.76,z,1.2,.32,.35,0x1b1a18);
   if(head&&k>0){
     box(0,2.02,z,3.14,1.64,.07,0xd9cdb8);
     for(let side of [-1,1]){
       box(side*.74,2.45,z+.05,1.33,1.07,.12,0x1d303c);
       box(side*1.04,1.47,z+.025,.44,.28,.13,0xfff1c9)
     }
     box(0,3.68,z+.02,.67,.23,.12,0xffedc3)
   }else{
     box(0,1.1,z,1.47,2.73,.18,0x1c231f);
     box(0,1.28,z+k*.07,1.05,2.19,.1,color);
     box(0,2.16,z+k*.127,.7,1.06,.035,0x425354);
     for(let side of [-1,1])box(side*1.14,1.56,z,.23,.25,.075,0xf14634)
   }
 }
 // Six bands, one continuous roof UV. The curved shoulders catch the light.
 for(let j=0;j<6;j++){
   const roof=(a,z)=>pos(1.58*Math.sin((a/6-.5)*PI),3.94+.55*cos((a/6-.5)*PI),z);
   panel(roof(j,-end),roof(j,end),roof(j+1,end),roof(j+1,-end),15,.94+.27*cos((j-2)*PI/6),1,j/6,(j+1)/6);
   for(let k of [-1,1])tri(roof(j,end*k),roof(j+1,end*k),pos(0,3.88,end*k),0x656861)
 }
 if(head)for(let k of [-1,1]){box(0,4.38,k*l*.282,1.62,.26,2.23,0x575956);ring(0,4.64,k*l*.282,.75,.73,.04,16,0x313838)}
}
function autoBody(light=0xe4dfd0){
 shapes.push([...pos(0,.64,0),4.48,-2,angle]);
 const profile=[[-2.29,.89,.86],[-2.16,1.12,.963],[-1.54,1.72,.841],[-1.24,1.79,.827],[.59,1.75,.846],[1.42,1.08,.968],[2.13,1.01,.941],[2.27,.85,.862]];
 const glass=0x324753;
 for(let i=1;i<profile.length;i++){
   const [z,y,x]=profile[i-1],[Z,Y,X]=profile[i],win=i===2||i===5;
   quad(pos(-x,y,z),pos(x,y,z),pos(X,Y,Z),pos(-X,Y,Z),win?glass:light,win?1.22:1.12);
   for(let k of [-1,1]){
     quad(pos(k*x,y,z),pos(k*X,Y,Z),pos(k*.97,.96,Z),pos(k*.97,.96,z),i>1&&i<6?0x324855:light,k<0?1:.73);
     quad(pos(k*.97,.96,z),pos(k*.97,.96,Z),pos(k*.96,.37,Z),pos(k*.96,.37,z),light,k<0?.99:.72)
   }
 }
 box(0,.26,0,1.94,.16,4.52,0x191d1d);
 for(let k of [-1,1]){
   box(k*.84,1.75,-.33,.068,.061,2.05,0x525756);
   box(k*.927,.95,-.17,.061,.772,.11,0x141d22);
   box(k*1.044,1.07,.98,.23,.17,.23,light);
   for(let j of [-1,1])wheel(k*.933,.401,j*1.477,.386,.237,0xa4aaae);
   box(0,.39,k*2.266,1.79,.493,.064,light);
   for(let j of [-1,1])box(j*.681,.746,k*2.302,.481,.156,.078,k<0?0xd02020:0xf6eace);
   box(0,.538,k*2.307,.424,.164,.027,0x1d437d)
 }
}

function traffic(s){
 const colors=[0x30576f,0xeee8da,0xb94134,0x434a51,0xb6a68f];
 for(let [z,i] of trafficAt(s)){
   local(bend(z,1)-2.04,0,z,slope(z,1)+PI,1,()=>{
      if(i%5!==2)autoBody(colors[i%colors.length]);
      else{
        shapes.push([...pos(0,1.1,0),8.8,-1,angle]);
        box(0,.64,0,2.31,.5,8.37,0x303234);
        box(0,1.1,-1.1,2.53,2.74,6.2,0xa5adad);
        box(0,1.04,3.16,2.46,2.28,2.09,0xb83f36);
        box(0,2.26,3.29,2.5,.82,1.92,0x304652);
        box(0,1.25,4.24,1.48,.75,.11,0x2d3234);
        for(const k of [-1,1]){
          for(const x of [3.12,-1.87,-3.24])wheel(k*1.1,.54,x,.528,.3,0x879192);
          box(k*.96,1.27,4.24,.36,.22,.11,0xffecd2)
        }
      }
   })
 }
}
function vehicle(s,car){
 let count=car?1:6,len=car?4.1:14.8,nose=s+len*.5;
 for(let i=0;i<count;i++){
 let z=s-i*len,f=bend(z+len/2,car),b=bend(z-len/2,car);
 if(!car&&rich){
   // Use chord endpoints at adjoining couplers. Bogies stay aligned through curves.
   let tail=nose-len;
   for(let j=0;j<5;j++)tail=nose-sqrt(max(1,len*len-(bend(nose,car)-bend(tail,car))**2));
   z=(tail+nose)*.5;f=bend(nose,car);b=bend(tail,car);nose=tail
 }
 local((f+b)/2+(car?2:0),0,z,Math.asin(max(-.99,min(.99,(f-b)/len))),1,()=>{
 if(rich){if(car)autoBody();else trainCar(len,i===0);return}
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
let list=[],edge=Infinity,split=0;
const api={mesh,project,box,local,ring,arch,quad,tri,pos,tree,rand,gl,foliage,panel,trainCar,stationSign,shadow:(...s)=>shapes.push(s),seed:n=>seed=n,
  epoch:percent=>{edge=list.length;split=percent/100},
  get rich(){return rich},
  get aspect(){return canvas.clientWidth/canvas.clientHeight}
};
function mesh(key,gen,live=false){
 let o=cache[key];if(!o||live){verts=[];shapes=[];gen();let arr=new Float32Array(verts);if(regionCamera){
   let prev,dy;
   for(let i=0;i<arr.length;i+=9){
     if(prev!==arr[i+2]){prev=arr[i+2];dy=gradeAt(regionCamera.car,prev)}
     arr[i+1]+=dy
   }
   for(const shape of shapes)shape[1]+=gradeAt(regionCamera.car,shape[2])
 }
 o=o||{};o.shapes=shapes;if(gl){o.buf=o.buf||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o.buf);gl.bufferData(gl.ARRAY_BUFFER,arr,live?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);o.n=arr.length/9}else o.arr=arr;cache[key]=o}
 list.push(o)
}
function project(eye,target,fov,mist){
 let dpi=gl?min(1.65,devicePixelRatio):min(devicePixelRatio,Math.sqrt((fast?350000:1350000)/(canvas.clientWidth*canvas.clientHeight))),w=Math.round(canvas.clientWidth*dpi),h=Math.round(canvas.clientHeight*dpi);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 let sceneLight,sceneryFade;
 if(regionCamera){
   eye[1]+=gradeAt(regionCamera.car,eye[2]);
   target[1]+=gradeAt(regionCamera.car,target[2])
 }
 const norm=a=>a.map(v=>v/hypot(...a)),front=norm(target.map((v,i)=>v-eye[i])),[x,y,z]=front,right=norm([z,0,-x]),up=[right[2]*y,hypot(x,z),-right[0]*y],fy=1/Math.tan(fov/2),fx=fy*h/w;
 if(regionCamera&&canvas.id==='world'){
   canvas.style.background='';
   const d=skyBackdrop(canvas,regionCamera.car,regionCamera.s,Math.atan2(x,z),Math.asin(y),fy*canvas.clientHeight*.5,
     [eye[0],eye[1]-gradeAt(regionCamera.car,eye[2]),eye[2]]);
   sceneLight=d?.light;
   if(d?.visible){
     const air=regionCamera.fly;
     const bore=tunnelState(regionCamera.car,false,0,regionCamera.s);
     const cover=bore?easeRoute((53-bore.from)/31)*easeRoute(bore.to/26):0;
     sceneryFade=air?[111,288]:[48+112*cover,158+125*cover]
   }
 }else skyWindow(canvas,Math.atan2(x,z),Math.asin(y),fy*canvas.clientHeight*.5,landscape);
 const shadows=rich&&landscape?(shadowGrid??=createSunGrid(gl))(list,eye,target,edge,split):null;
 pipeline({eye,front,right,up,fx,fy,mist,w,h,list,edge,split,shadows,sceneLight,sceneryFade})
}
return function(scene,s,car,stops,spin=0,tilt=.28,zoom=1,moving=false,cinematic=false){
 fast=moving;
 regionCamera=(scene==='ride'||scene==='fly')?{s,car,fly:scene==='fly'}:null;
 if(!landscapes.low&&!landscapes.version&&typeof document!=='undefined'){
   canvas.classList.add('warming');return
 }
 if(canvas.classList?.contains('warming')){
   canvas.classList.remove('warming');
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)canvas.animate([{opacity:0},{opacity:1}],{duration:450})
 }
 landscape=scene==='fly'||scene==='ride'||(scene==='epoch'&&s.site==='shidu');
 if(quality!==landscapes.version){
   if(gl)for(let o of Object.values(cache))gl.deleteBuffer(o.buf);
   cache={};quality=landscapes.version;rich=!!quality;
   if(canvas.dataset)canvas.dataset.render=(gl?'webgl':'cpu')+(rich?'-texture':'-basic')
 }
 list=[];edge=Infinity;split=0;let narrow=canvas.clientWidth<canvas.clientHeight;
 if(scene==='epoch'){pilotWorld(api,s)}else if(scene==='fly'||scene==='ride'){
 const forward=scene==='ride',start=floor((s-(forward?28:251))/120);
 const end=floor((s+(forward?270:408))/120);
 for(let i=start;i<=end;i++)mesh(car+'-'+i,()=>{terrain(i,car,stops);if(!car)stationArea(i)});
 for(let [a,b] of (car?tunnelEpisodes.road:tunnelEpisodes.rail)){
   if(a>s+(forward?208:345)||b<s-(forward?20:245))continue;
   mesh('tunnel'+car+a,()=>tunnelMesh(api,a,b,car,u=>({x:bend(u,car),z:u,heading:0})))
 }
 if(car)mesh('traffic',()=>traffic(s),true);
 if(scene==='fly'){
 mesh('v',()=>vehicle(s,car),true);
 let u=s-(car?0:24),a=(cinematic?.31+.49*sin(s*.0029+.7):.54+.42*sin(s*.004))+spin+slope(s,car);
 const flying=max(...(car?tunnelEpisodes.road:tunnelEpisodes.rail).map(([l,r])=>{
 let f=max(0,min(1,(s-l+119)/80,(r+155-s)/91));return f*f*(3-2*f)
 }));
 // Between successive portals an axial chase camera would sit inside the hill.
 // Swing out to the side and track the moving consist across the face of the rock.
 a=mix(a,1.35+spin+.12*sin(.015*s),flying);
 let d=((car?(cinematic?51:36):(cinematic?92:71))+flying*(car?43:22))*zoom,pt=[bend(u,car),1,u];
 let y=d*tilt*(cinematic?.77:.91)+5+flying*23;
 let eye=[pt[0]-d*sin(a),y,pt[2]-d*cos(a)];
 project(eye,[pt[0],1+(cinematic?.38:.32)*y,pt[2]],narrow?1.26:.99,.0027)
 }else{let e=car?1.94:0,h=(car?1.84:3.35)+.008*sin(s*.38);project([bend(s,car)+e,h,s],[bend(s+(car?13:19),car)*(car?25/13:25/19)+bend(s,car)*(1-(car?25/13:25/19))+e+spin*12,h-.48+(tilt-.28)*19,s+25],(narrow?1.26:.93)*zoom,.00325)}
 }else{
 mesh('m'+scene,()=>diorama(scene));
 let y=({ling:18,dait:18,lai:13,yun:14,start:12,guo:4})[scene]||8,d=(narrow?94:68)*zoom*(scene==='dait'?1.14:1);
 project([d*sin(spin)*cos(tilt),y+d*sin(tilt),-d*cos(spin)*cos(tilt)],[0,y,0],.91,.001)
 }
 if(Object.keys(cache).length>35)for(let [k,o] of Object.entries(cache))if(!list.includes(o)){if(gl)gl.deleteBuffer(o.buf);delete cache[k]}
}
}
