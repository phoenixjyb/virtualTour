// Forward projection, in the same compressed metre space used by the mesh renderer.
// Only material textures wrap. Track, portals, plants, landmarks and camera never reset.
const drivePhotos={
  flora:[[8,0,465,511],[516,0,507,505],[1028,0,504,507],[4,513,503,509],[517,514,501,508],[1027,551,506,470]],
  hamlet:[[6,78,506,380],[517,127,536,326],[1062,36,473,419],[3,514,507,491],[517,524,535,485],[1068,465,463,550]],
  outcrop:[[6,1,505,508],[517,17,518,496],[1049,0,483,511],[3,522,514,500],[527,536,503,486],[1033,531,499,486]],
  urban:[[12,24,495,470],[519,26,499,465],[1027,174,507,298],[17,564,490,443],[532,511,472,502],[1041,574,482,439]]
};
function roadRandom(j,k=0){
 let v=Math.imul((j+4838)^Math.imul(k+76,19723),0x85ebca6b);
 v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
 return ((v^(v>>>16))>>>0)/4294967296
}
function surfaceTile(car,src){
 const c=document.createElement('canvas'),W=c.width=1792,H=c.height=1600,h=W*.5,unit=72;
 const g=c.getContext('2d',{alpha:false}),grass=src.valley;
 for(let x=0;x<W;x+=448)for(let y=0;y<H;y+=400)
   g.drawImage(grass,6,641,611,600,x,y,448,400);
 function rect(x,w,c,y=0,height=H){g.fillStyle=c;g.fillRect(h+x*unit,y,w*unit,height)}
 rect(-12.5,25,'#74743538');
 const wide=car?4.62:2.65;
 rect(-wide-.36,wide*2+.72,'#59483280');
 for(let i=-1;i<=0;i++)for(let j=0;j<4;j++)g.drawImage(grass,635,637,604,607,h+i*wide*unit,j*400,wide*unit,400);
 if(car){
   for(let j=0;j<3;j++)g.drawImage(src.materials,775,518,752,499,h-4.43*unit,H*j/3,8.86*unit,H/3+1);
   rect(-4.43,8.86,'#1a202681');
   for(let sign of [-1,1]){
     rect(4.09*sign-.066,.132,'#f6f3e6e3');
     for(let off of [1.23,2.87]){
       let x=h+sign*off*unit,streak=g.createLinearGradient(x-28,0,x+28,0);
       streak.addColorStop(0,'#0b112000');streak.addColorStop(.5,'#090e181f');streak.addColorStop(1,'#0b112000');
       g.fillStyle=streak;g.fillRect(x-28,0,56,H)
     }
   }
   for(let j=0;j<4;j++)rect(-.077,.154,'#f2b238',j*400+10,189);
   for(let j=0;j<390;j++)rect((roadRandom(j)-.5)*8.7,.011+roadRandom(j,1)*.035,'#483b2d5f',roadRandom(j,2)*H,2.1)
 }else{
   rect(-wide,wide*2,'#46372c3a');
   for(let j=0;j<40;j++){
     const y=j*40+3,t=roadRandom(j,6);
     rect(-1.375,2.75,'#27211ebd',y-2,24);
     const grey=Math.round(137+t*36);rect(-1.29,2.58,'rgb('+grey+','+(grey-9)+','+(grey-25)+')',y,16);
     rect(-1.29,2.58,'#e1d7bc71',y,2);rect(-1.29,2.58,'#4439339f',y+14,3);
     for(let k of [-.75,.75]){
       rect(k-.186,.372,'#43382e',y,18);
       for(let q of [-.134,.134]){rect(k+q-.042,.086,'#2a231f',y+1,13);rect(k+q-.038,.065,'#99806b',y+2,6)}
     }
   }
   for(let x of [-.75,.75]){
     rect(x-.096,.211,'#140d0991');rect(x-.075,.148,'#6c402a');rect(x-.045,.094,'#403129');
     rect(x-.037,.074,'#ae9e83');rect(x+.011,.027,'#f2e2c4')
   }
 }
 return c
}
// Each object has one position in the journey, including on backward seeks.
function routeObjects(car){
 const end=car?3960:6500,objects=[],gaps=car?tunnelEpisodes.road:tunnelEpisodes.rail;
 const add=(kind,z,x,w,h,atlas,n,y=0)=>objects.push({kind,z,x,w,h,atlas,n,y});
 const nearStation=z=>!car&&Math.abs(z-Math.round(z/125)*125)<19;
 const clear=z=>gaps.every(([a,b])=>z<a-4||z>b+5);
 for(let i=0;i<=(end+550)/4;i++){
   const z=i*4,D=district(car,z),R=k=>roadRandom(i+4000*car,k);
   for(let side of [-1,1]){
     const r=k=>R(k+side*984),edge=car?5.14:3.15,bank=D.river*side>.48,place=(atlas,n,x,w,h,off=0,y=0)=>add('plant',z+off,x*side,w,h,atlas,n,y);
     if(nearStation(z)&&side>0||!clear(z))continue;
     if(!bank&&i%3===0){
       if(r(0)<D.works*.32)place('urban',1,47+43*r(3),31,27+r(6)*9);
       else if(r(4)<D.city*.42)place('urban',0,44+90*r(2),22+r(1)*12,22+r(5)*24);
       if(r(1)<D.homes*.72&&D.relief<.65){
         let n=z<(car?1690:2800)?2:r(8)<.5?1:0;
         place('hamlet',n,15+r(7)*17,n===1?13:9,n===2?8:n===1?5.1:5.92,r(11)*6)
       }
       if(r(11)<1.4*Math.max(0,D.relief-.42)){
         let size=(8+r(7)*25)*D.relief;
         place('outcrop',Math.floor(r(12)*3),edge+size*.71+5+r(5)*15,size*1.18,size*1.06,4*r(8),-1)
       }
     }
     if(!bank&&i%2===0&&r(17)<.16+D.trees*.8){
       let size=3+r(23)*6,clump=r(19)<.32;
       place(clump?'hamlet':'flora',clump?5:Math.floor(r(20)*4),25+r(18)*50,size*(clump?.96:.83),size*1.21,r(15)*4)
     }
     if(!bank&&r(55)<.7){
       let size=1.9+r(56)*4.9;
       place('outcrop',r(54)>.59?3:4,39+r(57)*55,size*2.68,size,1.8*r(59),-.3)
     }
     if(!bank&&r(21)<D.trees*.52+.046){
       let size=3.7+r(22)*7.1,n=r(23)>.53?Math.floor(r(24)*4):D.fields>.55?0:D.relief>.59?1:2;
       let width=size*[.49,1,1.03,.92][n];
       place('flora',n,edge+2+width*.54+r(25)*11,width,size,r(26)*3.9);
     }
     if(!bank&&r(28)<D.fields*.8){
       place('hamlet',3,edge+4.1+r(29)*6,4.8+r(27)*3.1,1.6+r(30)*1.1,r(32)*3);
       if(r(64)>.25)place('hamlet',3,edge+10+r(61)*9,8+r(62)*6,2+r(63)*.75,r(65)*3)
     }
     if(r(50)<.77){
       const k=r(34),n=k<.3?5:k<.58?4:k<.8?3:4,atlas=k<.58?'flora':'outcrop';
       let size=(.4+1.7*r(35))*(bank?.56:1);
       place(atlas,n,edge+1.8+r(36)*3.8,size*1.74,size,r(37)*4)
     }
     place('flora',5,edge+.15+r(39)*1.11,1.25+r(38)*1.5,.38+r(40)*.59,r(41)*3.5);
     if(i%2===0&&r(42)<.7)place('hamlet',4,edge+.42+r(43),1.07,.55,r(44)*3);
   }
 }
 if(!car){
   railBook.forEach((st,i)=>{
     const z=i*125;
     if(!clear(z))return;
     if(!st.historic){
       if(i===railBook.length-1||i===0||st.rank!=='四等站'||roadRandom(i,81)>.66)add('plant',z+10,12.3,14.1,7.1,'urban',2,.8);
       else add('plant',z+10,11.3,10.8,5.8,'hamlet',i%3,.61);
       for(let a=0;a<3;a++)add('lamp',z-12+a*12,4.06,1,4.3);
     }
     add('board',z+13,st.historic?-3.05:3.96,st.historic?1.8:2.6,.86,null,st.name,st.historic?1:1.81);
     if(i>0&&clear(z-36)&&!st.historic)add('signal',z-36,i%3?2.87:-2.87,1,4.31)
   });
   for(let z=15;z<end+300;z+=52)if(clear(z))add('pole',z,-4.45,1.9,7.2)
 }else{
   roadPath.forEach(([k,name])=>{
     const z=stationToChapter(k,tracks[1])*360+19;
     if(clear(z))add('board',z,6.82,3.72,1.4,null,name,2.1)
   });
   for(let j=0;j<=end+340;j+=43)if(clear(j)&&district(1,j).city>.24)add('lamp',j,5.35,1.4,7.6)
 }
 return objects.sort((a,b)=>b.z-a.z)
}

function makePassage(canvas){
 const g=canvas.getContext('2d',{alpha:false}),src={},pages={},beds={},routes={},boards=new Map();
 const {max,min,floor,abs,sin,cos,PI}=Math;
 for(const key of [...Object.keys(drivePhotos),'valley','materials','stock']){
   const im=src[key]=new Image();im.src=key+'.webp';
   im.onload=im.onerror=()=>window.dispatchEvent(new Event('sceneReady'))
 }
 function sprite(atlas,n){
   const key=atlas+n;if(pages[key])return pages[key];
   const [x,y,w,h]=drivePhotos[atlas][n],c=document.createElement('canvas');c.width=w;c.height=h;
   const ctx=c.getContext('2d');ctx.drawImage(src[atlas],x,y,w,h,0,0,w,h);
   const pixels=ctx.getImageData(0,0,w,h),data=pixels.data;
   const isBrush=atlas!=='urban'&&(atlas!=='hamlet'||n>=3);
   // Alpha to coverage keeps translucent fringes from drawing a square at grazing angles.
   for(let i=3;i<data.length;i+=4){
     let sx=(i>>2)%w,sy=floor((i>>2)/w),v=data[i]/255;
     if(isBrush){
       let mask=min(1,sx/(.072*w),(w-1-sx)/(.072*w),(h-1-sy)/(.054*h));
       v=easeRoute((v-.23)/.695)*easeRoute(mask);
     }
     data[i]=v*255
   }
   ctx.putImageData(pixels,0,0);return pages[key]=c
 }
 function sign(name,car){
   const key=car+name;if(boards.has(key))return boards.get(key);
   const c=document.createElement('canvas'),w=c.width=450,h=c.height=155,a=c.getContext('2d');
   a.fillStyle='#d8dace';a.fillRect(0,0,w,h);
   a.fillStyle=car?'#12627e':'#103f64';a.fillRect(4,4,w-8,h-8);
   a.lineWidth=3;a.strokeStyle='#eee9d9';a.strokeRect(10,10,w-20,h-20);
   a.textAlign='center';a.textBaseline='middle';a.font='600 66px sans-serif';a.fillStyle='#ffffed';
   a.fillText(name.replace(/站$/,'').split('').join(' '),w/2,69,391);
   a.lineWidth=5;a.beginPath();a.moveTo(63,120);a.lineTo(w-60,120);a.lineTo(w-80,107);a.stroke();
   boards.set(key,c);return c
 }
 function path(pts,fill,stroke,width){
   g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
   if(fill){g.fillStyle=fill;g.fill()}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function paintSky(x,y,x2,y2,colors){
   const grad=g.createLinearGradient(x,y,x2,y2);
   for(let [v,col] of colors)grad.addColorStop(v,col);return grad
 }
 function vignette(w,h,D,s,car){
   const phase=s/(car?3960:6500),sunset=easeRoute((phase-.68)*3.1),sunrise=easeRoute(1-phase*8);
   if(sunset||sunrise){
     let x=w*(.84-.23*sunrise),y=.27*h,d=g.createRadialGradient(x,y,0,x,y,w*.81);
     d.addColorStop(0,'rgba(255,202,114,.39)');d.addColorStop(.45,'rgba(255,171,73,.13)');d.addColorStop(1,'rgba(237,127,65,.02)');
     g.globalAlpha=max(sunset,sunrise*.73);g.fillStyle=d;g.fillRect(0,0,w,h);g.globalAlpha=1
   }
   const lens=g.createRadialGradient(.5*w,.47*h,.1*w,.5*w,.5*h,.67*max(w,h));
   lens.addColorStop(0,'#21191700');lens.addColorStop(.64,'#0f191909');lens.addColorStop(1,'#00121476');
   g.fillStyle=lens;g.fillRect(0,0,w,h)
 }
 return function draw(car,s,bore,spin,tilt,zoom,regionS=s){
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return;
   const ratio=min(devicePixelRatio,1880/width,1340/height);
   const w=Math.round(width*ratio),h=Math.round(height*ratio);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   const eye=(car?1.72:3.03)+.008*sin(s*.372)+.005*sin(s*.912);
   const focal=max(w*.743,h*.935)*zoom,cx=w*.5-spin*w*.4,cy=h*(.495+(.28-tilt)*.65)+sin(s*.018)*h*.0033;
   const axis=z=>travelAxis(s+z,car),look=car?12:22,heading=(axis(look)-axis(0))/look,origin=axis(0)+(car?1.92:0)+.011*sin(s*.16);
   const X=(z,x=0)=>cx+focal*((axis(z)+x-origin)/z-heading);
   const Y=(z,y=0)=>cy+focal*(eye-y)/z;
   const D=regionArt.backdrop(g,w,h,car,regionS,cy+2,heading+spin*.58,zoom);
   const floorY=Math.max(0,Math.floor(cy)+1),near=max(.72,focal*eye/(h-cy+1));
   const bed=src.valley.naturalWidth&&src.materials.naturalWidth?(beds[car]??=surfaceTile(car,src)):null;
   g.fillStyle=D.fields>.41?'#9d8b51':'#586645';g.fillRect(0,floorY,w,h-floorY);
   if(!bed)return;
   const painted=routes[car]??=routeObjects(car),tw=bed.width/72;
   const drawField=(side,z,extent,lift,color)=>{
     let a=max(near,z-s),b=z+extent-s;if(b<=a)return;
     let p=side*(car?4.78:2.8),o=side*130;
     path([X(a,p),Y(a,lift),X(a,o),Y(a,lift),X(b,o),Y(b,lift),X(b,p),Y(b,lift)],color)
   };
   for(let j=Math.floor((s+410)/16);j>=Math.floor(s/16);j--){
     const r=district(car,j*16);
     for(let side of [-1,1]){
       const palette=r.fields>.4?['#bb974e','#b3a06a','#998040','#736f32','#bca757','#82773d']:['#515a35','#60713e','#747840','#6d7339'];
       drawField(side,j*16,16.03,0,palette[Math.floor(roadRandom(j,side+304)*palette.length)])
     }
   }
   // Inverse-project every screen row onto the common bed. Longitudinal filtering suppresses moiré.
   const tex=bed.height/25;
   for(let y=floorY;y<h;y++){
     const dy=y+.5-cy,z=eye*focal/dy,p=dy/eye;
     if(z>560)continue;
     const x=X(z)-tw*p/2,ww=tw*p;
     let row=(25-((s+z)%25+25)%25)*tex,dz=min(180,max(1,z/dy*tex)),v=row-dz*.5;
     g.drawImage(bed,0,max(0,min(bed.height-dz,v)),bed.width,dz,x,y,ww,1);
   }
   function ribbon(a,b,left,right,heights,color){
     const start=max(.43,a),end=b;if(start>=end)return;
     const pts=[],other=[],l=heights[0],r=heights[1];
     for(let z=start;;z=min(end,z+max(.55,min(z*.12,3)))){
       pts.push(X(z,left),Y(z,l));other.push(Y(z,r),X(z,right));if(z===end)break
     }
     path(pts.concat(other.reverse()),color)
   }
   for(let side of [-1,1]){
     if(D.river*side>.19){
       const fade=easeRoute((D.river*side-.19)/.46);
       g.globalAlpha=fade;const q=side*(car?6.75:5.1);
       ribbon(near,400,q,q+side*75,[0,0],'#477878');
       if(src.stock.naturalWidth){
         const a=near,b=425;
         g.save();g.beginPath();
         g.moveTo(X(a,q),Y(a));for(let z=a;z<b;z*=1.1)g.lineTo(X(z,q),Y(z));
         g.lineTo(X(b,q+side*120),Y(b));g.lineTo(X(a,q+side*120),Y(a));g.clip();
         g.globalAlpha=.65*fade;
         const t=(s/62)%1;
         for(let i=-1;i<=0;i++)g.drawImage(src.stock,4,src.stock.height*.753,src.stock.width-8,src.stock.height*.241,0,cy+h*(i+t),w,h+1);
         g.restore()
       }
       g.globalAlpha=1
     }
     if(!car){
       const x=side*.75;
       ribbon(near-.65,320,x-.056,x+.056,[.125,.125],'#b8af98');
       ribbon(near-.65,320,x-.048,x-.022,[.115,.115],'#fff0cb');
       ribbon(near-.5,320,x-side*.056,x-side*.056,[0,.12],'#503321')
     }
   }
   const haze=paintSky(0,cy,0,cy+.146*h,[[0,'#e3d3bbaa'],[.16,'#dad2bb5a'],[.5,'#cfb99b14'],[1,'#8c917100']]);
   g.fillStyle=haze;g.fillRect(0,cy,w,h*.16);
   const inRange=[],gaps=car?tunnelEpisodes.road:tunnelEpisodes.rail;
   for(const item of painted){
     let z=item.z-s;
     if(z>402)continue;if(z<.8)break;
     let scale=focal/z,x=X(z,item.x),y=Y(z,item.y),ww=scale*item.w,hh=scale*item.h;
     if(x+ww*.53<0||x-ww*.53>w||y-hh>h||y<0)continue;
     if(item.kind==='plant'&&item.h>1.4&&z>near*.8){
       const x0=item.x+item.w*.25,x1=item.x-item.h*(.79+D.fields*.44),dh=item.w*.188;
       let a=max(near,z-dh),b=z+dh;
       if(b>a)path([X(a,x0),Y(a),X(b,x0),Y(b),X(b+item.h*.43,x1),Y(b+item.h*.43),X(a+item.h*.43,x1),Y(a+item.h*.43)],'#15190fc2'.slice(0,7)+(item.h>11?'36':'41'))
     }
     inRange.push({item,z,x,y,ww,hh,scale})
   }
   if(!car)for(let j=max(0,Math.floor(s/125));j<=min(railBook.length-1,Math.floor(s/125)+3);j++){
     const z=125*j-s;if(z< -17||railBook[j].historic||gaps.some(([a,b])=>125*j>=a-5&&125*j<=b+6))continue;
     ribbon(z-16,z+17,2,2,[0,.83],'#8b7d6a');ribbon(z-16,z+17,2,10.4,[.83,.83],'#b7ac96');
     ribbon(z-16,z+17,2,2.12,[.84,.84],'#fff0c7');ribbon(z-16,z+17,2.49,2.63,[.84,.84],'#d9ae43');
     if(z>16.7)path([X(z-16,2),Y(z-16),X(z-16,2),Y(z-16,.83),X(z-16,10.4),Y(z-16,.83),X(z-16,10.4),Y(z-16)],'#91826b')
   }
   // Oncoming vehicles keep their own speed and stay on the opposite lane.
   if(car)for(let j=0;j<27;j++){
     let z=112+j*319+roadRandom(j,572)*183-s*1.8;
     if(z<1||z>280)continue;
     const truck=roadRandom(j,138)>.71,sc=focal/z,x=X(z,-2),ww=sc*(truck?2.59:1.968),y=Y(z);
     inRange.push({z,x,y,ww,hh:sc*(truck?3.25:1.73),scale:sc,item:{kind:'vehicle',atlas:'urban',n:truck?4:3}})
   }
   inRange.sort((a,b)=>b.z-a.z);
   for(const {item,z,x,y,ww,hh,scale} of inRange){
     const {kind,n,atlas}=item;
     g.globalAlpha=easeRoute((402-z)/156)*(1-min(.49,z*.00172));
     if(atlas){
       const im=src[atlas];if(!im.naturalWidth)continue;
       if(kind==='vehicle'){
         g.fillStyle='#16161890';g.beginPath();g.ellipse(x,y-.02*hh,ww*.6,hh*.081,0,0,PI*2);g.fill()
       }
       g.drawImage(sprite(atlas,n),x-ww*.5,y-hh,ww,hh);
     }else if(kind==='board'){
       g.fillStyle='#626461';for(let k of [-1,1])g.fillRect(x+ww*k*.34,y-1,max(.7,scale*.079),scale*item.y+2);
       g.drawImage(sign(n,car),x-ww/2,y-hh,ww,hh)
     }else{
       const top=y-hh;
       g.fillStyle='#55534c';g.fillRect(x-scale*.069,top,max(.81,scale*.137),hh);
       g.fillStyle='#d2c6ae';g.fillRect(x+.016*scale,top,max(.38,scale*.048),hh);
       if(kind==='signal'){
          g.fillStyle='#212926';g.fillRect(x-ww*.29,top,ww*.58,ww*1.5);
          for(let j=0;j<3;j++){
            g.fillStyle=j===0?'#52ffaf':'#090e10';g.beginPath();g.arc(x,top+(.26+j*.47)*ww,.15*ww,0,PI*2);g.fill()
          }
       }else if(kind==='lamp'){
          path([x,top+hh*.21,x-ww*.1,top,x-ww,top-ww*.25],null,'#676a69',max(.9,.063*scale));
          g.fillStyle='#d4c7ae';g.fillRect(x-ww,top-ww*.25,ww*.63,scale*.14)
       }else{
         for(let v of [.15,.79])g.fillRect(x-ww/2,top+v*scale,ww,max(.8,.1*scale));
         if(!gaps.some(([l,r])=>l<item.z+52&&r>item.z)){
           for(let off of [-.71,.71]){
             let pts=[];for(let n=0;n<=10;n++){
               let a=n/10;pts.push(X(z+52*a,-4.45+off),Y(z+52*a,7.24-3.2*a*(1-a)))
             }path(pts,null,'#28251ed4',max(.59,.01*scale))
           }
         }
       }
     }
   }
   g.globalAlpha=1;
   if(car)for(let k of [-1,1]){
     const x=k*4.78;
     for(let j=4*Math.ceil(s/4);j<s+196;j+=4){
       const z=j-s;if(z<.95)continue;
       const dx=X(z,x),a=focal/z;
       g.fillStyle='#67685f';g.fillRect(dx-.067*a,Y(z,.76),.14*a,a*.79);
       g.fillStyle='#cdcdba';g.fillRect(dx-.049*a,Y(z,.76),.064*a,a*.79);
       if(j%12===0){g.fillStyle='#e4ad3d';g.fillRect(dx-.08*a,Y(z,.93),.11*a,.18*a)}
     }
     for(const [v,u,c] of [[.5,.81,'#757a76'],[.51,.58,'#c3bfb0'],[.59,.644,'#4b504f'],[.76,.81,'#e2ddcb']])ribbon(1.05,210,x,x,[v,u],c)
   }
   if(bore&&bore.to>.08)forwardBore(g,bore,car,w,h,focal,X,Y,src.materials,src.outcrop.naturalWidth&&sprite);
   if(!bore||bore.level<.65)vignette(w,h,D,s,car)
 }
}

// A hollow tube. The untouched exit aperture shows the actual next section of the moving scene.
function forwardBore(g,bore,car,w,h,f,X,Y,texture,sprite){
 const {min,max,cos,sin,PI}=Math;
 let a=max(.45,bore.from),b=max(.48,bore.to),r=car?5.06:3.32,u=car?2.03:3.66;
 const arch=(z,d=0)=>{
   const pts=[[X(z,-r-d),Y(z)]];
   for(let j=0;j<=26;j++){
     let t=j*PI/26;
     pts.push([X(z,(-r-d)*cos(t)),Y(z,u+(r+d)*sin(t))])
   }
   pts.push([X(z,r+d),Y(z)]);return pts
 };
 function trace(p){g.moveTo(...p[0]);for(let j=1;j<p.length;j++)g.lineTo(...p[j])}
 function fill(p,color){
   g.beginPath();trace(p);g.closePath();g.fillStyle=color;g.fill()
 }
 function line(p,color,size){
   g.beginPath();trace(p);g.lineWidth=size;g.strokeStyle=color;g.stroke()
 }
 g.save();
 const inlet=arch(a),exit=arch(b);
 if(bore.from>0){
   const k=f/a,x=X(a),y=Y(a),hh=(u+r+2.1)*k;
   const cliff=[[x-k*(r+24),y],[x-k*(r+18),y-hh*1.27],[x-k*(r+6),y-hh*1.77],[x+k*4,y-hh*1.94],[x+k*(r+19),y-1.43*hh],[x+k*(r+26),y]];
   g.globalAlpha=easeRoute((bore.visibleSeconds-bore.enter)/.62);
   if(!bore.enter||bore.from<50)g.globalAlpha=1;
   function wall(outline,row){
     g.save();g.beginPath();trace(outline);g.closePath();trace(inlet);g.closePath();g.clip('evenodd');
     g.fillStyle='#69665a';g.fillRect(0,0,w,h);
     if(texture.naturalWidth)g.drawImage(texture,row*768+4,5,759,502,x-(row?r+3:r+26)*k,y-hh*(row?1:2),k*(r+(row?3:26))*2,hh*(row?1.01:2.02));
     g.restore()
   }
   wall(cliff,0);
   if(sprite){
     g.save();g.beginPath();g.rect(0,0,w,h);trace(inlet);g.closePath();g.clip('evenodd');
     for(let [n,dx,wide,high] of [[2,-17,21,23],[0,19,25,22],[1,3,23,15],[1,-9,19,14],[3,-23,19,10],[4,22,22,6]]){
       if(k<780)g.drawImage(sprite('outcrop',n),x+(dx-wide/2)*k,y-high*k,wide*k,high*k)
     }
     g.restore()
   }
   wall([[x-k*(r+3),y],[x-k*(r+1.86),y-hh],[x+k*(r+1.86),y-hh],[x+k*(r+3),y]],1);
   line(arch(a,.56),'#59584e',.19*k);line(arch(a,.285),'#d7c6a5',.42*k);line(inlet,'#38362d',.11*k);
   const ty=y-k*(u+r+1.3);
   g.fillStyle='#524f46';g.fillRect(x-2.68*k,ty-.34*k,5.36*k,.73*k);
   g.fillStyle='#ffefcd';g.font='bold '+max(1,k*.5)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
   g.fillText(bore.title,x,ty,4.97*k)
 }
 // Attenuation is in the tube only. Rail and road geometry continue through the portal.
 const shade=[[X(a,-r),Y(a)],[X(a,r),Y(a)]];
 for(let z=a;z<b;z+=2)shade.push([X(z,r),Y(z)]);
 shade.push([X(b,r),Y(b)],[X(b,-r),Y(b)]);
 for(let z=b;z>a;z-=2)shade.push([X(z,-r),Y(z)]);
 fill(shade,car?'rgba(17,16,12,.46)':'rgba(12,15,15,.69)');
 // Fill a continuous shell before the joint lines to avoid subpixel cracks.
 g.beginPath();trace(inlet);g.closePath();trace(exit);g.closePath();
 g.save();g.clip('evenodd');
 const floorMask=()=>{g.beginPath();g.rect(0,0,w,h);trace(shade);g.closePath();g.clip('evenodd')};
 floorMask();g.fillStyle=car?'#252421':'#151617';g.fillRect(0,0,w,h);
 const inside=easeRoute(-bore.from/13),shine=easeRoute(1-b/42);
 const wash=g.createRadialGradient(X(b),Y(b,u),1,X(b),Y(b,u),max(1.3,w*.95));
 wash.addColorStop(0,'rgba(249,216,155,'+(.05+.16*inside+.39*shine)+')');wash.addColorStop(.45,'#c9974f12');wash.addColorStop(1,'#0e0c0c41');
 g.fillStyle=wash;g.fillRect(0,0,w,h);
 if(texture.naturalWidth){g.globalAlpha*=.17;g.drawImage(texture,3,519,758,497,0,0,w,h);g.globalAlpha/=.17}
 g.restore();
 for(let j=0;j<28;j++){
   let hue=j===0||j===27?'#857c67':j<4||j>=24?'#444038':'#302f2c';
   const pts=[];
   for(let z=a;z<b;z+=3)pts.push(arch(z)[j]);pts.push(exit[j]);line(pts,hue,1.15)
 }
 for(let m=0;m<=b-a;m+=3.6){
   let z=b-m;
   line(arch(z),'#0b0e10a3',max(.62,.031*f/z));line(arch(z+.049),'#ccae7730',max(.5,.017*f/z));
   for(let side of [-1,1]){
     let x=side*r,j=max(a,z-3.65),q=side*(r-.04);
     const rect=(top,bot,to,col)=>fill([[X(z,q),Y(z,top)],[X(z,q),Y(z,bot)],[X(to,q),Y(to,bot)],[X(to,q),Y(to,top)]],col);
     rect(.72,.06,j,car?'#77756a':'#383735');rect(.62,.5,j,'#c4ad74');
     if(car||Math.round(m/3.6)%3===1){
       let end=max(a,z-(car?1.68:.94)),level=u+(car?.72:.2);
       g.shadowColor='#ffd494';g.shadowBlur=min(22,.26*f/z);
       rect(level+.08,level-.04,end,'#fff7d6');g.shadowBlur=0;
       const k=f/z;
       if(k<1200){
         const glow=g.createRadialGradient(X(z,x),Y(z,level),0,X(z,x),Y(z,level),max(1,k*2));
         glow.addColorStop(0,'#ffd49136');glow.addColorStop(1,'#ffd49100');g.fillStyle=glow;g.fillRect(X(z,x)-k*2,Y(z,level)-k*2,k*4,k*4)
       }
     }
   }
 }
 g.restore();
 if(shine>0){
   g.fillStyle='rgba(255,236,190,'+(.19*shine*easeRoute(b/7))+')';g.fillRect(0,0,w,h)
 }
}
