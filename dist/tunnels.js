const stoneAtlas=typeof Image!=='undefined'?new Image():null;
if(stoneAtlas)stoneAtlas.src='materials.webp';
// The longitudinal units below are compressed scene metres, never survey chainages.
const tunnelEpisodes={
  road:[[154,256,'京西山路'],[507,570,'房山山路'],[948,1050,'霞云岭山区'],[1375,1480,'太行山路'],[2030,2124,'晋冀山地']],
  rail:[[156,209,'大灰厂隧道'],[903,973,'东域寺隧道'],[1022,1102,'横岭隧道'],[1162,1220,'三合庄至十渡'],[1278,1320,'十渡至平峪'],[1650,1724,'百里峡至福山口'],[2166,2227,'南城司至奇峰塔'],[3532,3725,'驿马岭隧道'],[4530,4603,'平型关隧道']],
  filmRail:[[42.9,46.62,'十渡至百里峡'],[90.86,94.51,'驿马岭隧道'],[122.8,126.2,'平型关隧道']],
  filmCar:[[42.9,46.62,'霞云岭山区'],[90.86,94.51,'晋冀山地']]
};
function tunnelState(car,film,t,journey){
  const list=film?(car?tunnelEpisodes.filmCar:tunnelEpisodes.filmRail):car?tunnelEpisodes.road:tunnelEpisodes.rail;
  const speed=car?22.5:125/7,z=film?t:journey;
  const scene=list.find(([a,b])=>z>=a-(film?1.83:3.05*speed)&&z<=b+(film?.33:1.12*speed));
  if(!scene)return null;
  const [a,b,title]=scene,enter=(a-z)/(film?1:speed),exit=(b-z)/(film?1:speed);
  return {title,enter,exit,visibleSeconds:film?1.83:3.05,from:enter*speed,to:exit*speed,level:Math.max(0,Math.min(1,.79-enter*1.1,exit*1.34+.39)),
    status:enter>.26?'接近洞口':enter>-.6?'驶入隧道':exit>1.35?'穿行隧道':exit>0?'前方出口':'驶出隧道'}
}

// A perspective lining on the same source canvas as the roadbed, with visible vanishing point.
function boreView(g,road,profile,state,time,egress){
  if(!state||state.to<=.9)return;
  const textured=stoneAtlas?.naturalWidth>0;
  const texture=(i,x,y,w,h,alpha=1)=>{
    if(!textured)return;
    g.save();g.clip();g.globalAlpha*=alpha;
    g.drawImage(stoneAtlas,i%2*768+4,Math.floor(i/2)*512+4,760,504,x,y,w,h);g.restore()
  };
  const {min,max,PI,cos,sin}=Math;
  const f=state.from,b=state.to,inside=max(0,min(1,-f/17,b/20)),near=max(f,.9);
  const y0=profile[0][0],height=470-y0;
  const approach=axisAt(profile,y0+height*min(1,5.6/max(f,5.6)));
  const outlet=axisAt(profile,y0+height*min(1,5.6/max(b,5.6)));
  const weight=clamp(.5-f/28,0,1),cx=approach+(outlet-approach)*weight,cy=y0-109*inside*clamp((b-5.6)/9,0,1);
  const width=road?1540:1590,depth=5.6*height,roof=road?1630:1690;
  const section=(z,i,scale=1)=>{
    const a=PI*(i-1)/20;
    const x=(i<1?-1:i>21?1:-cos(a))*width;
    const y=i===0||i===22?depth:-roof*(.155+.845*sin(a));
    return [cx+x*scale/z,cy+y*scale/z]
  };
  const path=(z,scale=1)=>{
    g.beginPath();for(let i=0;i<=22;i++)g.lineTo(...section(z,i,scale));g.closePath()
  };
  function poly(p,c){
    g.fillStyle=c;g.beginPath();for(let a of p)g.lineTo(...a);g.closePath();g.fill()
  }
  g.save();
  g.globalAlpha=clamp((state.visibleSeconds-state.enter)*1.4,0,1);
  if(f>0){
    // Embankment, concrete portal and two separate stone rings.
    const h=width/near,y=cy+depth/near;
    const bank=[[cx-h*4.1,y],[cx-2.72*h,cy-1.19*h],[cx-2.47*h,cy-1.69*h],[cx-1.34*h,cy-2.3*h],[cx-.67*h,cy-2.19*h],[cx+.51*h,cy-2.59*h],[cx+1.99*h,cy-1.85*h],[cx+3.82*h,y]];
    poly(bank,'#515736');
    for(let i=0;i<bank.length-1;i++)poly([bank[i],bank[i+1],[cx,cy]],['#605e46','#475031','#58633f','#687349','#556442','#374932','#444d36'][i]);
    g.beginPath();
    for(let i=0;i<bank.length-1;i++){
      const [x,y]=bank[i],[X,Y]=bank[i+1];
      for(let j=0;j<24;j++){
        let u=j/24,crag=sin(33*i+5*j)*.038;
        g.lineTo(x+(X-x)*u+h*crag,y+(Y-y)*u-h*max(0,crag))
      }
    }
    g.lineTo(...bank.at(-1));g.closePath();
    texture(0,cx-h*4.23,cy-2.72*h,8.22*h,3.67*h,.95);
    if(!textured)for(let i=0;i<43;i++){
      let t=i*6/43,j=Math.floor(t),u=t-j,[x1,y1]=bank[j],[x2,y2]=bank[j+1];
      let xx=x1+(x2-x1)*u,yy=y1+(y2-y1)*u,r=h*(.08+.11*(1+Math.sin(i*18.37)));
      g.beginPath();g.arc(xx,yy,r,0,PI*2);g.fillStyle=['#465433','#5a6637','#464f32','#78844c'][i%4];g.fill()
    }
    let shade=g.createLinearGradient(cx-1.5*h,0,cx+1.5*h,0);
    shade.addColorStop(0,'#746f62');shade.addColorStop(.55,'#b3ab96');shade.addColorStop(1,'#797367');
    poly([[cx-1.97*h,y],[cx-1.38*h,cy-1.47*h],[cx+1.38*h,cy-1.47*h],[cx+1.97*h,y]],shade);
    texture(1,cx-1.97*h,cy-1.49*h,3.94*h,2.37*h,.83);
    g.fillStyle='#665f50';g.fillRect(cx-h*1.42,cy-1.49*h,2.84*h,.076*h);
    for(let m=0;m<3;m++){
      path(near,1.17-.067*m);g.fillStyle=['#5a574f','#c4bcaa','#343435'][m];g.fill()
    }
    for(let j=1;j<=20;j++){
      g.strokeStyle='#716c62';g.lineWidth=Math.max(.5,.003*h);g.beginPath();
      g.moveTo(...section(near,j,1.04));g.lineTo(...section(near,j,1.16));g.stroke()
    }
    for(let k of [-1,1])for(let i=0;i<8;i++){
      g.fillStyle=i%2?'#e4bd4f':'#292f2f';g.fillRect(cx+h*k*1.158-.05*h,y-(i+1)*.108*h,.108*h,.108*h)
    }
  }
  path(near);g.clip();
  // Floor and side walls follow the projected bore. The opening at the far portal stays transparent.
  const colors=road?['#272a2b','#242629','#1a2024','#1b1e21']:['#161c20','#1f2325','#171b1c','#181e20'];
  for(let i=0;i<22;i++){
    let c=i===0||i===21?'#414342':colors[(i>>1)%4];
    poly([section(near,i),section(near,i+1),section(b,i+1),section(b,i)],c);
    g.strokeStyle=c;g.lineWidth=1.2;g.stroke()
  }
  // Screen-space rings share the same physical z as the ceiling lamps.
  if(textured){
    const pitch=road?8:10;
    for(let far=b;far>near;far-=pitch){
      const close=max(near,far-pitch),l=width/close,h=roof/close;
      path(close);
      for(let j=22;j>=0;j--)g.lineTo(...section(far,j));g.closePath();
      texture(2,cx-l,cy-h,2*l,h+depth/close,.29)
    }
  }
  // Lining joints and ceiling light strips are fixed to the tunnel and move past the camera.
  for(let z=b-1;z>=near;z-=road?8:10){
    let w=width/z;
    path(z);g.strokeStyle='rgba(158,147,126,.39)';g.lineWidth=max(.37,w*.01);g.stroke();
    for(let k of [-1,1]){
      const x=k*width*.62,y=-roof*.797,end=min(b,z+1.42);
      const lamp=(dx,dz)=>[cx+(x+dx*width)/dz,cy+y/dz];
      g.shadowColor='#ffd592';g.shadowBlur=min(23,w*.14);
      poly([lamp(-.047,z),lamp(.047,z),lamp(.047,end),lamp(-.047,end)],road?'#fff1c7':'#efe2c3');g.shadowBlur=0
    }
  }
  const point=(x,z,h=1)=>[cx+x*width/z,cy+h*depth/z];
  const strip=(x,w,z,end,c,h=1)=>poly([point(x-w,z,h),point(x+w,z,h),point(x+w,end,h),point(x-w,end,h)],c);
  strip(0,1,near,b,road?'#373b3c':'#363434');
  if(textured){
    for(let far=b;far>near;far-=6.2){
      const close=max(near,far-6.2);
      strip(0,1,close,far,road?'#373b3c':'#363434');
      let y=cy+depth/far;
      texture(3,cx-width/close,y,2*width/close,(cy+depth/close)-y,road?.17:.09)
    }
  }
  if(!road){
    for(let z=b-.5;z>=near;z-=.7)strip(0,.46,z,min(b,z+.28),'#625444');
  }
  for(let k of [-1,1]){
    strip(.925*k,.075,near,b,'#676960',.93);
    strip(.926*k,.074,near,b,'#242322',.99);
    strip(.986*k,.016,near,b,'#eab756',.37);
    strip(.991*k,.012,near,b,'#b9b8a6',.24);
    if(road)strip(.78*k,.013,near,b,'#c9c9ba');
    else{
      strip(.287*k,.039,near,b,'#131615');strip(.287*k,.017,near,b,'#c0b69e',.986)
    }
  }
  if(road)for(let z=b-1;z>near-3;z-=6.2)strip(0,.021,max(near,z),min(b,z+2.64),'#ecbb4c');
  // Put the outdoor rail crown underneath the last sleeper. The camera's vertical
  // exposure move is applied to both the exit landscape and the receding floor.
  if(egress){
    g.save();path(b);g.clip();
    g.drawImage(egress,cx-outlet,cy-y0);
    g.restore()
  }
  // Soften daylight at the portal. No full-screen blackout.
  const r=width/b;
  let glow=g.createRadialGradient(cx,cy,.04*r,cx,cy,2.6*r);glow.addColorStop(0,'rgba(255,249,222,'+(.58*clamp(b/5,0,1))+')');glow.addColorStop(1,'#fffbd800');
  g.fillStyle=glow;g.fillRect(0,0,836,470);g.restore();g.globalAlpha=1
}

// Shared solid tunnel mesh. The portal is open to the track and the flyover sees a ridge above it.
function tunnelMesh(api,start,end,road,pose){
  const {quad,tri}=api,{sin,cos,PI,max,min}=Math;
  const r=road?5.45:3.45,base=road?2.43:3.19;
  const point=(s,x,h)=>{
    let p=pose(s);return [p.x+x*cos(p.heading),(p.y||0)+h,p.z-x*sin(p.heading)]
  };
  const arch=(s,j,offset=0)=>{
    let t=PI*max(0,min(16,j-1))/16;
    return point(s,-(r+offset)*cos(t),j===0||j===18?-.62:base+(r+offset)*sin(t))
  };
  function portal(s,dir){
    for(let j=0;j<18;j++){
      const p=arch(s,j),q=arch(s,j+1),u=arch(s,j,1),v=arch(s,j+1,1);
      quad(p,q,v,u,j%2?0xa59986:0x867b69);
      quad(u,v,arch(s+dir*2,j+1,4),arch(s+dir*2,j,4),0x92816c);
      const front=(a,k)=>arch(s+dir*(2+6*a),k,4+10*a);
      if(api.rich){
        // Unwrap the stone over the arch, preserving its scale even on the crown.
        let A=front(0,j),B=front(0,j+1),C=front(1,j+1),D=front(1,j);
        api.panel(A,D,C,B,2,.84+.12*sin(j*.41),.82,j/8,(j+1)/8);
        if(j>0&&j<17){
          let p=front(.96,j);
          api.foliage(p[0],p[1]-1,p[2],2.1+1.42*sin(j*.91),9)
        }
      }else quad(front(0,j),front(0,j+1),front(1,j+1),front(1,j),0x716953);
    }
    for(let k of [-1,1])for(let j=0;j<9;j++){
      const h=j*.34;
      quad(point(s-dir*.022,k*(r+.14),h),point(s-dir*.022,k*(r+.66),h),point(s-dir*.022,k*(r+.66),h+.34),point(s-dir*.022,k*(r+.14),h+.34),j%2?0x252828:0xd89c36)
    }
  }
  if(end-start<19)return;
  portal(start,1);portal(end,-1);
  const count=Math.ceil((end-start)/3.6),dz=(end-start)/count;
  const envelope=(s,j)=>{
    let d=min(s-start,end-s),t=max(0,min(1,(d-8)/18)),a=PI*max(0,min(16,j-1))/16;
    if(d<=8)return arch(s,j,14);
    let radius=14+r+t*(18+4*sin(s*.26+j*.53)+4*cos(s*.143+j*1.77)+3*sin(s*.71+j*3.52));
    return point(s,-radius*cos(a),j===0||j===18?-4:base+radius*sin(a))
  };
  for(let i=0;i<count;i++){
    let z=start+i*dz,b=z+dz;
    const light=.48+.13*cos(i*PI*2/3);
    for(let j=0;j<18;j++){
      quad(arch(z,j),arch(z,j+1),arch(b,j+1),arch(b,j),j===0||j===17?0x65615a:0x363d40,light);
      if(i%3===0)quad(arch(z,j,-.048),arch(z,j+1,-.048),arch(z+.095,j+1,-.048),arch(z+.095,j,-.048),0x4f5451);
      const a=max(start+8,z),e=min(end-8,b);
      if(e>a){
        const p=envelope(a,j);
        quad(p,envelope(a,j+1),envelope(e,j+1),envelope(e,j),j<4||j>14?0x716953:0x527747,.86+.096*sin(i*.46+j*.61));
        if(api.rich&&j>1&&j<17){
          api.foliage(p[0],p[1]-.77,p[2],3.1+1.7*sin(j*.78+i*6.91),9);
          if((i+j)%3===0)api.tree(p[0],p[1]-.84,p[2],6+2.9*cos(i+j*.52),j%6!==0)
        }
      }
    }
    for(let k of [-1,1]){
      const x=(r-.08)*k;
      for(let h of [.65,1.03])quad(point(z,x,h),point(z,x,h+.11),point(b,x,h+.11),point(b,x,h),h<1?0xe09c3a:0x9f9d8c);
      if(i%3===0){
        let j=k>0?12:5;
        quad(arch(z,j,-.16),arch(z,j+1,-.16),arch(z+2.25,j+1,-.16),arch(z+2.25,j,-.16),0xffe4a8)
      }
    }
  }
}
