// Local orthogonal metres. +z follows the station chord, +x points to the right.
function railCorridor(stations,record=null){
  const {hypot,sin,cos,PI,atan2,min,max,abs}=Math;
  const a=stations.find(s=>s[1]==='十渡站'),b=stations.find(s=>s[1]==='平峪站');
  const m0=Math.round(1000*a[0]),length=Math.round(1000*b[0])-m0;
  const kx=111320*cos((a[3]+b[3])*PI/360),ky=111030;
  const east=(b[2]-a[2])*kx,north=(b[3]-a[3])*ky,dist=hypot(east,north),u=east/dist,v=north/dist;
  const xy=([lon,lat])=>[(lon-a[2])*kx*v-(lat-a[3])*ky*u,(lon-a[2])*kx*u+(lat-a[3])*ky*v];
  const ll=([x,z])=>[a[2]+(x*v+z*u)/kx,a[3]+(-x*u+z*v)/ky];
  const gap=(p,q)=>hypot(p[0]-q[0],p[1]-q[1]);
  function arc(p){let d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+gap(p[i],p[i-1]));return d}
  // Assumed curves. Calibrate only the two station anchors and chainage difference.
  function schematic(A){return Array.from({length:641},(_,i)=>{
    const f=i/640;return [A*(.76*sin(f*3*PI)-.31*sin(f*5*PI)+.33*sin(f*2*PI)),f*dist]})}
  let path,marks=[];
  if(record){
    if(record.points.length<3||record.points.length>30000)throw Error('轨迹应含 3 至 30000 个坐标点。');
    path=record.points.map(p=>{
      if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))throw Error('请检查经纬度格式。');
      return xy(p)
    });
    if(path[0][1]>path.at(-1)[1])path.reverse();
    if(gap(path[0],[0,0])>180||gap(path.at(-1),[0,dist])>180)throw Error('请选择从十渡站到平峪站的轨迹，端点需在站点 180 米内。');
    path=path.filter((p,i)=>!i||gap(p,path[i-1])>.01);
    if(path.length<3||abs(arc(path).at(-1)-length)>length*.14)throw Error('轨迹长度与该段里程偏差超过 14%，请核对数据。');
  }else{
    let l=0,h=900;for(let i=0;i<35;i++){let c=(l+h)/2;if(arc(schematic(c)).at(-1)>length)h=c;else l=c}
    path=schematic((l+h)/2)
  }
  const cum=arc(path),meters=cum.at(-1),ratio=meters/length;
  if(record?.features)marks=record.features.map(([i,j,k])=>[cum[i]/ratio,cum[j]/ratio,k]).filter(p=>p[1]>p[0]);
  function at(s){
    const d=s*ratio;let i=0,j=path.length-1;
    while(j>i+1){let mid=i+j>>1;if(cum[mid]<d)i=mid;else j=mid}
    const t=(d-cum[i])/(cum[j]-cum[i]);
    return [path[i][0]+(path[j][0]-path[i][0])*t,path[i][1]+(path[j][1]-path[i][1])*t]
  }
  function pose(s,smooth=12){
    let p=at(s),l=at(s-smooth),r=at(s+smooth),heading=atan2(r[0]-l[0],r[1]-l[1]);
    return {s,x:p[0],z:p[1],heading,geo:ll(p),bearing:(atan2(u,v)*180/PI+heading*180/PI+360)%360}
  }
  const llAt=s=>ll(at(s));
  return {length,m0,m1:m0+length,at,pose,ll,xy,llAt,meters,marks,source:record?.source||'估算曲线',anchors:[a.slice(2),b.slice(2)],key:Math.random()}
}

// Only read the submitted file. No coordinates or filenames are sent to a server.
function localTrack(text){
  let points;
  if(text.trim().startsWith('<')){
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.querySelector('parsererror'))throw Error('无法解析 GPX 文件。');
    points=Array.from(doc.querySelectorAll('trkpt, rtept'),p=>[Number(p.getAttribute('lon')),Number(p.getAttribute('lat'))])
  }else{
    const data=JSON.parse(text),obj=data.type==='FeatureCollection'?data.features.find(f=>f.geometry?.type==='LineString'):data;
    const geom=obj?.geometry||obj;
    if(geom?.type!=='LineString')throw Error('GeoJSON 中需要一条 LineString。');
    points=geom.coordinates
  }
  return {points,source:'本地轨迹'}
}

// Select one connected main-line alignment between both station anchors.
function osmTrack(elements,ref){
  let nodes=new Map(),edges=new Map();
  for(let way of elements){
    if(way.type!=='way'||!way.geometry||way.tags.railway!=='rail'||way.tags.service)continue;
    let kind=way.tags.tunnel&&way.tags.tunnel!=='no'?'隧道':way.tags.bridge&&way.tags.bridge!=='no'?'桥梁':null;
    way.nodes.forEach((id,i)=>{
      const g=way.geometry[i];if(!g)return;
      const p=[g.lon,g.lat];nodes.set(id,p);if(!edges.has(id))edges.set(id,[]);
      const prev=way.nodes[i-1];
      if(i&&nodes.has(prev)){
        const [x,z]=ref.xy(p),[u,v]=ref.xy(nodes.get(prev)),d=Math.hypot(x-u,z-v);
        if(d<.01)return;
        edges.get(id).push([prev,d,kind]);edges.get(prev).push([id,d,kind])
      }
    })
  }
  function closest(anchor){
    const [x,z]=ref.xy(anchor);let best=180,id;
    for(const [k,p] of nodes){let q=ref.xy(p),d=Math.hypot(q[0]-x,q[1]-z);if(d<best){id=k;best=d}}
    if(!id)throw Error('两站附近没有找到连通的正线。');
    return id
  }
  const [start,end]=ref.anchors.map(closest),cost=new Map([[start,0]]),active=new Set([start]),prev=new Map();
  while(active.size){
    let here,d=Infinity;for(let n of active)if(cost.get(n)<d){here=n;d=cost.get(n)}
    active.delete(here);if(here===end)break;
    for(let [next,l,kind] of edges.get(here))if(d+l<(cost.get(next)??Infinity)){
      prev.set(next,[here,kind]);cost.set(next,d+l);active.add(next)
    }
  }
  if(!prev.has(end))throw Error('未能连接两站之间的正线。');
  let points=[nodes.get(end)],links=[];
  for(let i=end;i!==start;){let [j,kind]=prev.get(i);points.push(nodes.get(j));links.push(kind);i=j}
  points.reverse();links.reverse();let features=[];
  for(let i=0;i<links.length;i++)if(links[i]){
    if(i&&links[i-1]===links[i])features.at(-1)[1]=i+1;
    else features.push([i,i+1,links[i]])
  }
  return {points,features,source:'开放街图正线'}
}
async function fetchTrack(ref){
  const query='[out:json][timeout:12];way["railway"="rail"](39.632,115.523,39.68,115.592);out geom;';
  const resp=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(query),{signal:AbortSignal.timeout(18000),credentials:'omit',referrerPolicy:'no-referrer'});
  if(!resp.ok)throw Error('开放街图暂时无法访问。');
  return osmTrack((await resp.json()).elements,ref)
}
function tileUV(lon,lat){
  return [(lon+180)*4096/360,2048*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)]
}
function terrainField(buffer){
  // 2 by 2 Terrarium tiles, 3362–3363 and 1555–1556 at z12.
  function sample(x,y){
    const i=4*(Math.max(0,Math.min(511,y))*512+Math.max(0,Math.min(511,x)));
    return buffer[i]*256+buffer[i+1]+buffer[i+2]/256-32768
  }
  return (lon,lat)=>{
    const [u,v]=tileUV(lon,lat),x=(u-3362)*256-.5,y=(v-1555)*256-.5;
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    return (1-b)*((1-a)*sample(i,j)+a*sample(i+1,j))+b*((1-a)*sample(i,j+1)+a*sample(i+1,j+1))
  }
}
async function fetchHeights(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  await Promise.all([0,1,2,3].map(async i=>{
    const x=i%2,y=i>>1;
    const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/'+(3362+x)+'/'+(1555+y)+'.png',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(16000)});
    if(!r.ok)throw Error('高程瓦片暂时无法访问。');
    const bitmap=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});
    if(bitmap.width!==256||bitmap.height!==256)throw Error('高程瓦片尺寸异常。');
    c.drawImage(bitmap,x*256,y*256);bitmap.close()
  }));
  const field=terrainField(c.getImageData(0,0,512,512).data);
  for(let p of [[115.583216,39.646175],[115.532636,39.660734]])if(field(...p)<0||field(...p)>2000)throw Error('高程数据超出预期范围。');
  return field
}
