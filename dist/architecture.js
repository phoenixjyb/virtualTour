// Shared dimensions in metres. Subsidiary dimensions and ornament are illustrative.
function heritageSite({box,local,ring,arch,quad,tri,pos,tree,rand},site,part){
  const {cos,sin,PI,abs,pow}=Math;
  const wood=0x75442b,light=0xb8864c,dark=0x40291e,brick=0x978778,stone=0xc7b79d,slate=0x595449;
  // Shallow lower slope, upturned corners, hipped skirts and a recessed gable.
  function eave(y,w,d,h,top){
    function pt(a,v,k){
      const f=top?Math.min(v/.42,1):v;
      return pos(a*(w/2-f*(top?3.7:2.2)),y+h*pow(v,1.42)+pow(abs(a),5)*.7*(1-f),k*d/2*(1-v))
    }
    for(let k of [-1,1]){
      for(let i=0;i<56;i++){
        let a=i/28-1,b=(i+1)/28-1;
        for(let j=0;j<5;j++){
          let v=j/5,t=(j+1)/5;
          quad(pt(a,v,k),pt(b,v,k),pt(b,t,k),pt(a,t,k),i%2?0x756954:0x8d816d,(.93+.06*j)*(k>0?.82:1.04))
        }
        let p=pt(a,0,k),q=pt(b,0,k),l=p.slice(),r=q.slice();l[1]-=.29;r[1]-=.29;
        quad(l,r,q,p,0xd0a56e,.9);
        quad(l,r,pos(b*(w-4)/2,y-.59,k*(d-4)/2),pos(a*(w-4)/2,y-.59,k*(d-4)/2),dark);
      }
      for(let j=0;j<5;j++){
        let v=j/5,t=(j+1)/5;
        quad(pt(k,v,-1),pt(k,v,1),pt(k,t,1),pt(k,t,-1),top&&j>1?dark:slate,.81+.03*j)
      }
    }
    if(top){
      box(0,y+h,0,w-6.5,.34,.48,0x88745b);
      for(let k of [-1,1]){box(k*(w/2-3.44),y+h,0,.51,.76,.62,0x79654d);ring(k*(w/2-3.44),y+h+.72,0,.33,.14,.34,6,0xa28a69)}
    }
  }
  function tower(){
    let heights=[13.30,19.58,26.10,32.36],edges=[18.91,25.39,31.68,34.96];
    for(let i=0;i<4;i++){
      let w=[25.5,23.7,22.6,21.3][i],d=[16.4,15.6,14.9,14.1][i],y=heights[i],h=edges[i]-y,shade=i?dark:0xa8805d;
      box(0,y,0,w-1.4,h+.92,d-1.4,shade);
      box(0,y,0,w+.75,.29,d+.75,0x5e402e);
      for(let k of [-1,1]){
        for(let j=0;j<=7;j++){
          let x=w*(j/7-.5);
          box(x,y,k*d/2,.37,h,.37,wood);
          box(x,y+h-1.12,k*d/2,.87,.41,.75,light);
          box(x,y+h-.77,k*d/2,1.57,.26,1.15,0x956538);
          box(x,y+h-.53,k*d/2,1.98,.17,1.61,0xc49455);
          if(j<7&&i<3){
            let dx=x+w/14;
            if(i===0){
              box(dx,y+.26,k*(d-.98)/2,2.23,3.79,.27,j===3?0x211911:0x693622);
              if(j!==3)box(dx,y+.43,k*(d-.64)/2,1.79,3.1,.1,0x863527)
            }else{
              for(let f of [-1,0,1])box(dx+f*.69,y+1.31,k*(d/2-.5),.096,h-2.7,.14,light);
              box(dx,y+h-1.95,k*(d/2-.46),w/7,.14,.14,wood)
            }
          }
        }
        for(let j=1;j<5;j++){
          let z=d*(j/5-.5);box(k*w/2,y,z,.35,h,.35,wood);
          box(k*w/2,y+h-.86,z,1.22,.47,1.41,light)
        }
        if(i===1||i===2){
          for(let f of [.44,1.16]){
            box(0,y+f,k*(d/2+.14),w+.36,.15,.18,light);
            box(k*(w/2+.14),y+f,0,.18,.15,d+.36,light)
          }
          for(let j=0;j<=32;j++)box((j/32-.5)*w,y+.3,k*(d/2+.14),.11,.86,.11,0xb07844);
          for(let j=0;j<=18;j++)box(k*(w/2+.14),y+.3,(j/18-.5)*d,.11,.86,.11,0xa97042);
        }
        box(0,y+h-.49,k*d/2,w+1,.4,.5,wood);
        box(0,y+h-.19,k*(d/2+.48),w+1.4,.18,.25,light);
        if(i===2){
          box(0,y+1.18,k*(d/2+.55),8.38,3.4,.23,0x543527);
          box(0,y+1.38,k*(d/2+.69),8,3,.12,0xc09a6c)
        }
      }
      eave(edges[i],w+4.8,d+4.7,i===3?3.98:2.06,i===3)
    }
  }
  function terrace(){
    for(let k of [-1,1]){
      box(12.25*k,0,0,18.5,13.01,33,brick);
      box(k*3.19,0,0,.38,4.72,33.2,stone);
      for(let j=0;j<22;j++){
        box(k*12.39,.13+.57*j,0,18.2,.039,33.02,0x756956);
        box(k*21.51,.13+.57*j,0,.03,.048,33.02,0x756956)
      }
    }
    arch(0,4.72,6,3.06,13.01,33,brick);box(0,13.01,0,43,.29,33,stone);
    for(let k of [-1,1])for(let i of [0,1])local(0,0,0,i*PI/2,1,()=>{
      let w=i?32.5:42.5,z=k*(i?21.18:16.18);
      box(0,13.3,z,w,1.12,.39,0xb9a98d);
      for(let j=-w/2;j<=w/2;j+=1.62){
        box(j,13.3,z,.24,1.35,.57,stone);box(j,14.65,z,.36,.17,.63,0x8c7961);
        box(j+.64,13.75,z,.48,.32,.414,0x807564)
      }
    })
  }
  function industrial(){
    for(let i=-1;i<2;i++)local(i*17,0,12,0,1,()=>{
      let r=t=>5.16+3.39*pow((t-6.1)/6,2);
      for(let j=0;j<9;j++)ring(0,j*3,0,r(j),r(j+1),3,36,0xc2baac);
      ring(0,27,0,6.01,6.01,.47,36,0x716d63);
      ring(0,27.48,0,5.78,5.78,.02,36,0x393633);
      for(let j=0;j<18;j++){let a=PI*j/9;box(8.56*sin(a),0,8.56*cos(a),.38,1.48,.38,0x75685a)}
    });
    for(let j=-3;j<4;j++)box(j*6,0,24,4,3+.61*(j%2),7,0x998171)
  }
  function jump(){
    let h=t=>1.7+16.9/(1+Math.exp(-12*(t-.721)))+1.6*Math.exp(-(((t-.434)*12)**2))+2.03*Math.exp(-t*11);
    for(let i=0;i<80;i++){
      let f=i/80,x=46*f-23,y=h(f),q=h(f+.0125),b=x+.585;
      if(i%4===0)box(x,0,-7,.26,y,3.2,0x858d90);
      quad(pos(x,y,-9.42),pos(x,y,-4.58),pos(b,q,-4.58),pos(b,q,-9.42),0xe6f4f3);
      for(let k of [-1,1]){
        let z=-7+k*2.43;
        quad(pos(x,y-1.04,z),pos(b,q-1.04,z),pos(b,q+.56,z),pos(x,y+.56,z),[0xda7934,0xc29b37,0x499e7b,0x268eab,0x1371a7,0x374684][Math.floor(i*6/80)]);
        if(i%6===0){box(x,y,z,.096,3.35,.095,0x55585a);box(x,y+3.35,z,.36,.15,.28,stone)}
      }
    }
    box(21.85,16.5,-7,3.71,1.71,4.82,0x325984)
  }
  if(part!=='change'){
    if(site==='dait')terrace();else industrial()
  }
  if(part!=='base'){
    if(site==='dait')tower();else jump()
  }
}
