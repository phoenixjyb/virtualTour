// Draw one world in metres. The time curtain only clips objects added later.
function pilotWorld(api,opt){
  const {mesh,project,epoch,box,quad,tri,tree,local,ring,seed,rand,gl,aspect}=api;
  const {cos,sin,PI,min,max,abs,floor,hypot,pow}=Math;
  const {site,spin,tilt,zoom,route,dem,view,metres}=opt;
  if(site!=='shidu'){
    const tower=site==='dait';
    mesh('plaza'+site,()=>{
      seed(1219);
      ring(0,-5,0,100,99,4.98,80,0x879466);
      ring(0,-.34,0,34,34,.34,72,0xbfb69c);
      if(tower){
        box(0,-.12,0,8.6,.12,192,0xc7b899);box(0,-.12,0,188,.12,7.2,0xc7b899)
      }else box(0,.01,-51,132,.08,66,0x4e969a);
      for(let i=0;i<110;i++){
        let a=rand()*PI*2,r=35+rand()*54,x=r*cos(a),z=r*sin(a);
        if((!tower&&z<-15)||abs(x)<7||abs(z)<7)continue;
        if(i%4===1&&r>50){
          let h=rand()*3+4;box(x,0,z,8,h,8,0xd0aa86);box(x,h,z,9,1.05,9,0x5f594f)
        }else tree(x,0,z,4+rand()*9,rand()<.63)
      }
      heritageSite(api,site,'base')
    });
    epoch(opt.split);mesh('building'+site,()=>heritageSite(api,site,'change'));
    let y=tower?18:11,d=(tower?78:68)*max(1,.99/aspect)*zoom;
    project([d*sin(spin)*cos(tilt),y+d*sin(tilt),-d*cos(spin)*cos(tilt)],[0,y,0],.87,.0016);
    return
  }
  const at=route.at,pose=route.pose;
  const bores=route.source==='估算曲线'?[[1490,1940],[3225,3670]]:route.marks.filter(m=>m[2]==='隧道');
  const covered=(s,pad=0)=>bores.some(([a,b])=>s>=a-pad&&s<=b+pad);
  const startH=dem?dem(...route.anchors[0]):0,endH=dem?dem(...route.anchors[1]):0;
  const grade=s=>(endH-startH)*s/route.length;
  const phase=s=>route.marks.find(([l,r])=>s>=l&&s<r)?.[2]||'';
  const viaduct=s=>route.source==='估算曲线'?((s>640&&s<1320)||(s>2380&&s<3020)||(s>3840&&s<4180)):phase(s)==='桥梁';
  function slot(s,side,height){
    const p=pose(s,4);
    return [p.x+side*cos(p.heading),grade(s)+height,p.z-side*sin(p.heading)]
  }
  function span(s,l,x,w,h,c){
    quad(slot(s,x-w/2,h),slot(s,x+w/2,h),slot(s+l,x+w/2,h),slot(s+l,x-w/2,h),c)
  }
  // Feather the space occupied by the permanent way into the surrounding relief.
  function terrain(id){
    seed(1409+619*id);
    const offsets=[0,3.7,7.1,14,25,44,69,103,156,219,301,418,573,772,1050,1430];
    function row(s,k){
      const p=pose(s,4),g=grade(s),open=viaduct(s);
      const out=[];
      let influence=0;for(let i=-3;i<=3;i++)if(viaduct(s+i*12))influence+=(4-abs(i))/16;
      for(let j=0;j<offsets.length;j++){
        let r=offsets[j],t=Math.min(1,r/425),x=p.x+k*r*(1-t+t*.86),z=p.z;
        if(j<=2){x=p.x+k*r*cos(p.heading);z=p.z-k*r*sin(p.heading)}
        let slope=.53+.19*cos(s*.011+j*.77)+.14*sin(s*.026-j*.9)+.1*cos(s*.048+j*1.37)+.056*sin(s*.111);
        let wave=.57+.23*cos(s*.004+j*.44+k)+.19*sin(s*.0019+j*.29);
        let level=min(1,abs(s)/260,abs(s-route.length)/260);
        let h=[-.36,-.5,-1.78,1.7,8,18,49,77,135,183,243,274,306,321,385,504][j];
        if(k<0)h=[-.36,-.5,-4,-9,-11,-11,-11,-11,-6,28,108,181,231,297,362,428][j];
        if(h>0)h*=.25+2.98*wave*slope*(.4+.6*level);
        if(dem&&j>1){
          const real=dem(...route.ll([x,z]))-startH-g;
          h=(j===2?-1.2:Math.max(-160,real))*min(1,r/24)
        }
        if(j<6){
          const strength=j<2?(open?1:0):influence*[1,1,.98,.76,.44,.13][j];
          h+=strength*(min(h,-12+min(1,r/44)*2)-h)
        }
        if(j>2&&j<9&&h>0)h+=2*sin(s*.085+j*.44)+1.5*cos(s*.126+j);
        if(j<4&&covered(s,5))h=min(h,-.54);
        if(!dem&&j>2&&j<=7&&k<0)x+=4.2*sin(s*.023)+1.2*cos(s*.071+j*.83);
        if(!open&&j<2)h=-.39;
        out.push([x,h+g,z])
      }
      return out
    }
    for(let k of [-1,1]){
      let a=row(id*160,k);
      for(let s=id*160;s<(id+1)*160;s+=10){
        let b=row(s+10,k);
        for(let j=0;j<offsets.length-1;j++){
          let A=a[j],B=a[j+1],C=b[j+1],D=b[j];
          let water=!dem&&k===-1&&j>3&&j<=6;
          let cliff=max(abs((A[1]-B[1])/(B[0]-A[0])),abs((C[1]-D[1])/(C[0]-D[0])),abs(B[1]-C[1])/10,abs(A[1]-D[1])/10)>1.04;
          let c=water?0x378a88:j===0?0x858b53:j<3?0x84904b:cliff?0x9c8d72:[0x3b674a,0x628051,0x527859,0x789452,0x537555,0x6b8145][j%6];
          let val=water?.98:.92+.086*sin(j*.61+s*.018);
          tri(A,B,C,c,val);tri(C,D,A,c,val+(water?.008:.045));
          if(api.rich&&!water&&j>=2&&j<=9&&(j>3||!covered(s,12))){
            for(let n=0;n<(j<=3?6:5);n++){
              const u=rand(),v=rand(),p=A.map((e,k)=>e*(1-v)*(1-u)+B[k]*u*(1-v)+D[k]*v*(1-u)+C[k]*u*v);
              if(j===2||cliff||j===3){
                api.foliage(p[0],p[1]-.28,p[2],1+rand()*(cliff?4:1.86),rand()>.31?9:10)
              }else tree(p[0],p[1]-.98,p[2],5+rand()*11,rand()>.22)
            }
          }
          if(!api.rich&&water&&rand()<.34){
            let [x,y,z]=B;quad([x,y+.08,z],[x+8,y+.08,z],[x+6,y+.08,z+.31],[x+3,y+.08,z+.39],0x90baa4)
          }
          if(j>=3&&j<=9&&!water&&(j>3||!covered(s,12))&&rand()<(gl?.78:.37)&&!cliff){
            let f=rand(),x=A[0]+f*(B[0]-A[0]),y=A[1]+f*(B[1]-A[1]),z=A[2]+f*(B[2]-A[2]);
            tree(x,y-.87,z,4+rand()*9,rand()<.76)
          }
        }
        a=b
      }
    }
  }
  function line(id){
    for(let s=id*160;s<(id+1)*160;s+=5){
      const open=viaduct(s),p=pose(s,5),y=grade(s);
      span(s,5,0,open?4.64:5.42,-.107,0x7d7468);
      for(let j=0;j<6;j++)span(s+j*5/6,.29,0,2.65,-.055,0x4e4035);
      for(let side of [-1,1]){
        const x=.755*side;span(s,5,x,.12,.124,0xdad8ce);
        for(let k of [-1,1]){
          const e=x+.061*k;quad(slot(s,e,-.08),slot(s,e,.124),slot(s+5,e,.124),slot(s+5,e,-.08),0x50433b)
        }
        const b=side*(open?2.31:2.7);
        quad(slot(s,b,-.1),slot(s+5,b,-.1),slot(s+5,b,open?-1.5:-.67),slot(s,b,open?-1.5:-.67),0xada493);
        if(open){
          quad(slot(s,b,.78),slot(s+5,b,.78),slot(s+5,b,.895),slot(s,b,.895),0xb4aaa0);
          local(p.x,y,p.z,p.heading,1,()=>box(b,-.11,0,.1,1,.1,0xb2aa97))
        }
      }
      local(p.x,y,p.z,p.heading,1,()=>{
        if(open&&s%25===0){
          api.shadow(p.x,y,p.z,25,-3,p.heading);
          box(0,-21,0,3.6,19.1,2.5,0xc6bdae);box(0,-2.12,0,4.8,1.28,3.94,0x938879)
        }
        if(!open&&s%160===0&&!covered(s,4)){
          box(2.98,-.49,0,.23,4.7,.23,0x969182);box(2.98,3.24,0,.73,1.34,.35,0x25392f);box(2.98,4.03,-.21,.31,.32,.12,0x85ecc2)
        }
        if((s===0||s===5065)){
          box(7,-6,0,7,6.86,116,0xbcac90);box(11,.86,0,7,3.92,26,0xe0c59d);box(11,4.78,0,9,1,29,0x63564b);
          for(let i=-4;i<=4;i++)box(7.45,1.82,i*2.72,.22,1.64,1.51,0x355258);
          for(let i=-5;i<6;i++)box(3.9,.85,i*10,.21,4.23,.21,0x725d4b);
          box(6.1,5.08,0,6.48,.32,105,0x544d46);
          for(let k of [-1,1]){
            box(3.62,4.02,k*21,.19,1.01,8.14,0x21415f);
            api.stationSign(s===0?10:11,3.51,4.08,k*21,8,.91)
          }
        }
      })
    }
  }
  function train(){
    for(let i=0;i<7;i++){
      const l=i?24.6:20.8,s=metres-10.4-i*24.6+(i?1.9:0),f=at(s+l*.37),b=at(s-l*.37);
      const dx=f[0]-b[0],dz=f[1]-b[1];
      local((f[0]+b[0])*.5,grade(s),(f[1]+b[1])*.5,Math.atan2(dx,dz),1,()=>{
        if(api.rich){api.trainCar(l,!i);return}
        box(0,.48,0,2.93,.75,l-.27,0x282923);
        box(0,1.16,0,3.18,2.86,l-.28,i?0x184735:0x225676);
        box(0,4.02,0,3.14,.22,l-.36,0x848c84);
        box(0,4.24,0,2.78,.19,l-.56,0xb3b6a7);
        for(let j of [-1,1]){
          box(0,.19,j*l*.327,2.56,.65,3.16,0x28272a);
          box(0,4.43,j*l*.32,1.93,.23,2.52,0x838c86)
        }
        for(let y of [1.84,3.61])box(0,y,0,3.22,.18,l-.26,0xffcb5c);
        for(let j=-5;j<=5;j++){
          box(0,2.26,j*(i?1.91:1.61),3.22,1.04,i?1.43:.92,i?0x9ab8b5:0x273836);
          box(0,3.25,j*(i?1.91:1.61),3.235,.12,i?1.46:.97,0x3c6462);
        }
        for(let k of [-1,1]){
          if(!i){
            box(k*.75,2.36,l/2-.09,1.25,1.14,.12,0x202f31);
            box(k*1.13,1.52,l/2,.44,.29,.18,0xffefbe);
            box(0,2,l/2-.091,3.11,.24,.15,0xe9c064)
          }else{
            box(k*1.1,1.49,-l/2+.09,.28,.23,.2,0xe72921);
            box(0,1.04,-l/2+.12,1.1,2.31,.22,0x172d25)
          }
        }
      })
    }
  }
  const block=floor(metres/160),from=block-(gl?4:2),to=block+(gl?7:4),token=route.key+(dem?'dem':'default');
  for(let i=from;i<=to;i++)mesh('land'+token+':'+i,()=>terrain(i));
  epoch(opt.split);
  for(let i=from;i<=to;i++)mesh('way'+token+':'+i,()=>line(i));
  for(const [lo,hi] of bores)if(hi>metres-540&&lo<metres+990)
    mesh('bore'+token+lo,()=>tunnelMesh(api,lo,hi,false,s=>({...pose(s,4),y:grade(s)})));
  if(view!=='cab')mesh('pilotTrain',train,true);
  const cab=pose(metres,21);
  let look=pose(metres-56,78),a=look.heading+spin,eye,target;
  if(view==='cab'){
    let b=cab.heading+spin;
    eye=[cab.x,grade(metres)+3.44,cab.z];
    target=[eye[0]+sin(b)*45,eye[1]+tilt*45,eye[2]+cos(b)*45];
    project(eye,target,min(1.74,(aspect<.9?1.34:1.06)*zoom),.0032)
  }else{
    let d=zoom*(view==='air'?291:107)*max(1,min(1.46,.86/aspect));
    target=[look.x,grade(metres-56)+1.9,look.z];
    eye=[target[0]-sin(a)*d*cos(tilt),target[1]+d*sin(tilt),target[2]-cos(a)*d*cos(tilt)];
    project(eye,target,aspect<.83?1.18:.89,view==='air'?.00115:.00172)
  }
}
