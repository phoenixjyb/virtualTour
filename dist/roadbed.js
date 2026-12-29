// Source pixel registration for the four 836 x 470 landscape frames.
// Keep vehicle motion on the source texture through projection, pan and crop.
const laneProfile=[
 [[347,399.5],[361,400],[379,400.5],[395,400.7],[423,400.35],[442,400],[470,399]],
 [[350,554],[354,563],[360,571],[365,576],[371,578.6],[379,579.5],[384,578.9],[396,575.2],[406,572.1],[428,559.6],[453,545],[470,535]],
 [[357,499],[361,488],[366,480.2],[374,471.9],[379,468.8],[387,464.9],[395,463.2],[416,461.2],[439,461.8],[470,464]],
 [[306,395],[326,396],[340,397],[351,397.7],[363,398],[378,399.3],[404,400.1],[427,401.2],[470,403.4]]
];
const railProfile=[
 [[253,417,1],[308,418,23],[380,420,49],[470,422,82]],
 [[264,548,5],[281,559,13],[320,561,25],[388,561.5,50],[470,561.6,78]],
 [[280,493,11],[303,482,19],[348,476.5,35],[411,476,55],[470,478,76]],
 [[237,428,3],[300,428,28],[375,428.5,55],[470,429.5,87]]
];
function axisAt(profile,y,n=1){
 let j=1;while(j<profile.length-1&&y>profile[j][0])j++;
 let a=profile[j-1],b=profile[j];
 return a[n]+(b[n]-a[n])*Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
}
function cabPlate(img,cell,road){
 const make=()=>{const c=document.createElement('canvas');c.width=836;c.height=470;return c};
 const plate=make(),base=make(),egress=make(),g=plate.getContext('2d'),b=base.getContext('2d');
 b.drawImage(img,(cell%2)*836,cell<2?0:471,836,470,0,0,836,470);
 const p=(road?laneProfile:railProfile)[cell],start=p[0][0],h=470-start;
 // Replace the baked dash strip once with adjacent pavement in the same scanline.
 if(road){
   const data=b.getImageData(0,start,836,h),out=data.data,src=out.slice();
   for(let y=start;y<470;y++){
     let m=axisAt(p,y+.5),w=Math.ceil(4+7*(y-start)/h),k=Math.round(m);
     for(let i=-w;i<=w;i++){
       const x=4*((y-start)*836+k+i),f=(i+w)/(2*w);
       for(let a=0;a<3;a++)out[x+a]=src[x+a-(w+2)*4]*(1-f)+src[x+a+(w+2)*4]*f
     }
   }
   b.putImageData(data,0,start)
 }
 const ground=y=>(y-start)/h;
 function ribbon(a,z,width,c,alpha){
   if(z<start||a>=470)return;
   a=Math.max(a,start);z=Math.min(470,z);
   const dx=y=>(road?6.9*ground(y):Math.max(0,axisAt(p,y,2)*.82-2))*width;
   g.globalAlpha=alpha;g.fillStyle=c;g.beginPath();
   g.moveTo(axisAt(p,a)-dx(a),a);
   for(let y=a+1;y<z;y++)g.lineTo(axisAt(p,y)-dx(y),y);
   g.lineTo(axisAt(p,z)-dx(z),z);g.lineTo(axisAt(p,z)+dx(z),z);
   for(let y=z-1;y>a;y--)g.lineTo(axisAt(p,y)+dx(y),y);
   g.lineTo(axisAt(p,a)+dx(a),a);g.closePath();g.fill()
 }
 return (time,bore)=>{
   g.globalAlpha=1;g.drawImage(base,0,0);
   const step=road?6.2:.63,l=road?2.64:.236,phase=(time*(road?12:10))%step;
   const project=z=>start+h*5.6/Math.max(1,z);
   if(!road)ribbon(start+13,470,1,'#483e36',.9);
   for(let j=road?31:140;j>=0;j--){
     const z=(j+1)*step-phase;if(z+l<5.6)continue;
     const y=project(z),a=project(z+l),f=Math.min(1,(y-start)/18);
     ribbon(a,y,1,road?'#f5bb58':cell===3?'#b79579':'#9f9081',f*.96);
     if(!road)ribbon(a,project(z+l*.75),1,'#d4c0a8',.77*f)
   }
   g.globalAlpha=1;
   if(bore&&bore.to>0){
     egress.getContext('2d').drawImage(plate,0,0);
     boreView(g,road,p,bore,time,egress)
   }
   return plate
 }
}
