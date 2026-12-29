// Locations refer to the compressed animation, not the inventory of actual bridges.
// Each span has a different centre, length and offset of the channel underneath it.
const spans=[
 [[35,90],[270,330],[1400,1465],[1540,1595],[1780,1850],[2275,2345],[2660,2725],[4280,4345],[5400,5475],[6400,6475]],
 [[50,125],[405,460],[615,675],[1075,1140],[1560,1630],[1815,1855],[2270,2330],[2800,2885],[3755,3840]]
];
function spanAt(car,z){
 return spans[+car].find(([a,b])=>z>=a&&z<=b)
}
// Smooth simulated grades. Every vertex, the vehicles and the camera use this profile.
const grades=[0,1].map(car=>{
  const a=new Float32Array(8201);
  let y=0,pitch=0;
  for(let t=-500;t<=7700;t++){
    const d=district(car,t);
    const want=(.23+d.relief)*(car?.063:.026)*(.84*Math.sin(t*.0195)+.41*Math.cos(t*.0077)+.52*Math.cos(t*.028));
    pitch+=(want-pitch)*.027;
    a[t+500]=y+=pitch
  }
  return a
});
function gradeAt(car,s){
  let a=grades[+car],i=clamp(s+500,0,a.length-2),j=Math.floor(i);
  return mix(a[j],a[j+1],i-j)
}
function trafficAt(s){
  const ret=[];
  for(let i=0;i<38;i++){
    const v=.63+roadRandom(i,485)*.37,pass=94+111*i+roadRandom(i,520)*59;
    const z=pass-(s-pass)*v;
    if(z>s-150&&z<s+230)ret.push([z,i])
  }
  return ret
}
function approachName(car,km){
 const stations=car?roadPath:railBook;
 let i=0;
 while(i<stations.length-1&&(car?stations[i+1][0]:stations[i+1].km)<=km+.000001)i++;
 const label=j=>car?stations[j][1]:stations[j].name;
 return i===stations.length-1?label(i):label(i)+' · '+label(i+1)
}
