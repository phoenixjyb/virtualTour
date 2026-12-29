'use strict';
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const scenes={
  dait:{title:'代州边靖楼',area:'山西 · 代县',date:'1471',event:'火后',now:'三层四檐',
    image:'p/dait0.jpg',source:pics.dait[0][2],sourceName:'京报网',
    note:'沿着台基向上看，火后重建的木楼有三层，却能数出四道屋檐。',
    model:'台基高 13.3 米，木楼高 26.7 米。拖动视角，绕到侧面看重檐。',
    fact:'明洪武七年建楼，成化七年（1471 年）遭火灾，此后增高台基重建。现存券洞台基长 43 米、宽 33 米、高 13.3 米，楼身高 26.7 米。模型依这些尺度制作，屋檐、柱网、斗栱和周围环境按照片概括。为对齐视角，火后画面沿用现台基，无法据此判断旧台基高度和损毁范围。',
    refs:[['同济大学博物馆 · 边靖楼','https://museum.tongji.edu.cn/zgjzyjzwhzst/list.htm']]},
  start:{title:'首钢园 · 雪飞天',area:'北京 · 石景山',date:'2017',event:'开工前',now:'大跳台建成',
    image:'p/bj1.jpg',source:pics.start[1][2],sourceName:'京报网',
    note:'以湖边的冷却塔为参照，看一道蓝色弧线怎样改变了老厂区的天际线。',
    model:'绕到跳台侧面，沿着助滑坡的曲线回望冷却塔。',
    fact:'首钢滑雪大跳台于 2018 年 12 月开工，2019 年 11 月 27 日交付，北京冬奥会期间用于自由式和单板滑雪大跳台比赛。2017 年画面用于表示开工前的状态，厂房、管线、植被与塔群布局为推演。三维模型仅说明冷却塔和跳台的空间关系。',
    refs:[['首钢集团 · 滑雪大跳台建设与利用','https://www.shougang.com.cn/m1/sgyw/20261202/15400.html']]},
  shidu:{title:'十渡至平峪',area:'北京 · 房山',date:'1964',event:'铺轨前',now:'铁路通车后',
    image:'p/shidu-rail.jpg',source:'https://www.wingontravel.com/discovery/scenic-shidu-scenic-area-10521080',sourceName:'永安旅游 · 十渡风景名胜区',
    note:'看火车从山脚驶入隧道。切换到跟车、车头或俯瞰，沿两站之间的线路行进。',
    fact:'以京原铁路施工准备前的 1964 年为参照。左侧只展示去除铁路后的地貌设想，地形沿用今日模型。右侧列车及桥站为示意。景区照片未核准具体桥孔、拍摄位置及拍摄日期，不与三维里程强行配准。',
    refs:[['京原铁路 · 建设沿革','https://baike.baidu.com/item/京原铁路'],['车站坐标与中心里程','https://zh.wikipedia.org/wiki/京原铁路车站列表']]}
};
let site,view,engine,route=railCorridor(railPath),dem=null,record=null;
let metres=clamp(Number(new URLSearchParams(location.search).get('m'))||0,0,5064),spin=0,tilt=.36,zoom=1,split=50,speed=1,dx=0,dy=0,prev=0,render=true;
let switchID=0,playing=false,sweep=null,grabbing=false,pan=null,noteTimer=0,returnPlay=false,arrival=false;
const params=new URLSearchParams(location.search),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const travel=()=>site==='shidu'&&view!=='image';
const pct=(node,n)=>node.style.setProperty('--pc',n+'%');
function highlight(nodes,fn){for(let b of nodes){const active=fn(b);b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)}}
function note(t){$('note').textContent=t;$('note').hidden=false;clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('note').hidden=true,2600)}
function shareState(){
 let url=new URL(location.href);url.hash=site+'-'+view;history.replaceState(null,'',url)
}
function setSplit(n){
 split=clamp(n,0,100);
 document.body.style.setProperty('--split',split+'%');
 $('curtain').hidden=split<=.05||split>=99.95;
 $('left').style.opacity=split<16?'0':'1';$('right').style.opacity=split>84?'0':'1';
 $('grip').setAttribute('aria-valuenow',Math.round(split));
 highlight(all('[data-at]'),b=>+b.dataset.at===(split<.05?0:split>99.95?100:50));render=true
}
function goSplit(n){
 if(view==='image')play(false);
 if(reduced)setSplit(n);else sweep={from:split,to:n,elapsed:0}
}
function ease(dt){
 if(!sweep)return;
 sweep.elapsed+=dt;let u=Math.min(1,sweep.elapsed/.66);
 setSplit(sweep.from+(sweep.to-sweep.from)*u*u*(3-2*u));if(u===1)sweep=null
}
function play(val){
 if(travel()&&metres>=route.length&&val){metres=0;arrival=false}
 playing=val;render=true;
 $('playback').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3l15 9-15 9z')+'"/></svg>';
 const label=playing?'暂停':view==='image'?'自动对照':travel()?metres>=route.length?'再走一遍':'行进':'自动环绕';
 $('playLabel').textContent=label;$('playback').title=label;$('playback').setAttribute('aria-label',label)
}
function reset(){
 [spin,tilt,zoom]=view==='cab'?[0,-.083,1]:view==='air'?[.21,1.01,1]:view==='follow'?[.68,.37,1]:[site==='dait'?.55:-.29,site==='dait'?.275:.29,1];
 dx=dy=0;render=true
}
function bridge(){
 if(reduced||!view||view==='image'||!engine||$('scene').hidden)return;
 const frame=$('freeze'),scene=$('scene');frame.width=scene.width;frame.height=scene.height;
 frame.getContext('2d').drawImage(scene,0,0);
 for(let a of frame.getAnimations())a.cancel();frame.hidden=false;
 frame.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-in-out'}).onfinish=()=>frame.hidden=true
}
function openView(v,init=false){
 if(v===view&&!init)return;
 const keep=!init&&travel()&&playing&&v!=='image';
 if(!init)bridge();
 view=v;let photo=v==='image',s=scenes[site];if(init)sweep=null;
 $('pair').hidden=!photo;$('scene').hidden=photo;
 document.body.classList.toggle('travel',travel());
 $('chain').hidden=$('routeCard').hidden=$('rate').hidden=!travel();
 $('oldNote').textContent=s.event+(photo?' · AI 推演':' · 示意');
 $('newNote').textContent=photo?'实拍参考':s.now+' · 示意';
 $('story').textContent=photo?s.note:s.model||'';
 $('title').textContent=photo&&site==='shidu'?'十渡 · 山间铁路':s.title;
 let id=++switchID;
 if(photo){
   const oldImage=new Image(),newImage=new Image();
   oldImage.src='p/'+site+'-epoch.webp';newImage.src=s.image;
   $('pair').style.opacity=0;
   Promise.all([oldImage.decode(),newImage.decode()]).then(()=>{
     if(id!==switchID)return;
     $('former').src=oldImage.src;$('former').alt=s.date+' 年的人工智能推演';
     $('recent').src=newImage.src;$('recent').alt=s.title+'实拍照片';
     $('pair').style.opacity=1
   }).catch(()=>{if(id===switchID){note('影像未载入，已切换到三维示意。');openView(site==='shidu'?'follow':'orbit')}});
 }else engine??=createWorld($('scene'));
 highlight(all('[data-view]'),b=>v===b.dataset.view);
 reset();play(keep);shareState()
}
function select(key,v){
 site=key;const s=scenes[key];
 if(!s)return;
 document.body.dataset.site=key;document.title=s.title+' · 京原时光机';
 $('area').textContent=s.area;$('oldTitle').textContent=s.date;
 highlight(all('[data-site]'),b=>key===b.dataset.site);
 for(let b of all('[data-view]'))b.hidden=b.dataset.view==='image'?!hasPhotos:b.dataset.view==='orbit'?site==='shidu':site!=='shidu';
 let fallback=hasPhotos?'image':key==='shidu'?'follow':'orbit';
 if(!all('[data-view]').some(b=>!b.hidden&&b.dataset.view===v))v=fallback;
 setSplit(v==='follow'?26:50);openView(v,true)
}
function showPhoto(){
 const cover=$('pair'),w=cover.clientWidth,h=cover.clientHeight;
 dx=clamp(dx,-w*(zoom-1)/2,w*(zoom-1)/2);dy=clamp(dy,-h*(zoom-1)/2,h*(zoom-1)/2);
 cover.style.setProperty('--scale',zoom);
 cover.style.setProperty('--x',dx+'px');cover.style.setProperty('--y',dy+'px')
}
function roadInfo(){
 const p=route.pose(metres),d=Math.round(route.m0+metres),height=dem?' · 地表约 '+Math.round(dem(...p.geo))+' 米':'';
 $('story').textContent=route.source+' · '+(dem?'地形瓦片':'模拟地形')+' · 桥隧示意'+height;
 $('mile').textContent='K'+Math.floor(d/1000)+'+'+String(d%1000).padStart(3,'0')+'　'+(metres/1000).toFixed(2)+' / 5.064 公里';
 $('position').value=metres;pct($('position'),100*metres/route.length);
 $('stats').textContent=p.geo[0].toFixed(4)+'°E · '+p.geo[1].toFixed(4)+'°N · '+Math.round(p.bearing)%360+'°';
 drawMap(p)
}
let mapPoints=[];
function drawMap(p){
 const c=$('stripMap'),g=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;const r=Math.min(2,devicePixelRatio);
 if(c.width!==Math.round(w*r)||c.height!==Math.round(h*r)){c.width=Math.round(w*r);c.height=Math.round(h*r)}
 g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
 const ll=route.anchors,small=w<215;
 const path=Array.from({length:141},(_,i)=>route.llAt(i/140*route.length));
 const west=Math.min(...path.map(a=>a[0])),east=Math.max(...path.map(a=>a[0]));
 const south=Math.min(...path.map(a=>a[1])),north=Math.max(...path.map(a=>a[1]));
 const fit=Math.min((w-34)/((east-west)*.77),(h-32)/(north-south));
 const pt=([lon,lat])=>[w/2+(lon-(west+east)/2)*fit*.77,h/2+((north+south)/2-lat)*fit];
 mapPoints=path.map(pt);
 g.font=(small?10:12)+'px sans-serif';
 function line(ps,width,col){
   g.beginPath();for(let [x,y] of ps)g.lineTo(x,y);g.lineWidth=width;g.lineJoin='round';g.strokeStyle=col;g.stroke()
 }
 function dot(pt,r,c){g.beginPath();g.arc(...pt,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
 const here=pt(p.geo);
 line(mapPoints,2.4,'#8ca69e');line([...mapPoints.slice(0,Math.floor(metres/route.length*140)+1),here],3,'#f4be6e');
 for(let [i,P] of [mapPoints[0],mapPoints.at(-1)].entries()){
   dot(P,3.3,'#fff4da');g.fillStyle='white';g.textAlign=i?'left':'right';
   g.fillText(i?'平峪':'十渡',P[0]+(i?7:-7),P[1]+(i?-5:10))
 }
 dot(here,8,'#ffe09059');dot(here,4.5,'white');dot(here,3,'#e88d31');
 if(!small){g.textAlign='right';g.fillStyle='#d4dfd5';g.fillText('↑ 北',w-12,20)}
}
function frame(stamp){
 const dt=Math.min(.12,Math.max(0,(stamp-prev)/1000));prev=stamp;
 if(!document.hidden){
   ease(dt);
   if(playing&&!$('details').open&&(view==='image'||landscapes.low||landscapes.version)){
     if(view==='image'&&!grabbing&&!sweep){
       const dir=arrival?-1:1;let n=split+dir*dt*14;
       if(n>=100||n<=0)arrival=!arrival;setSplit(n)
     }else if(travel()){
       metres=Math.min(route.length,metres+dt*speed*22.22222);
       if(metres===route.length){play(false);note('抵达平峪站 · 区间 5.064 公里')}
     }else if(view==='orbit'&&!pan)spin+=.18*dt;
     render=true
   }
   if(render){
     render=false;
     if(view==='image')showPhoto();
     else{
       engine('epoch',{site,view,metres,spin,tilt,zoom,split,route,dem},null,null,0,.28,1,playing);
       if(travel())roadInfo();
       const tunnel=site==='shidu'&&route.source==='估算曲线'&&view==='cab';
       const cover=tunnel?Math.max(...[[1490,1940],[3225,3670]].map(([l,r])=>clamp(Math.min(metres-l+17,r-metres+12)/23,0,1))):0;
       $('scene').style.filter=cover?'brightness('+(1-.48*cover*(1-split/100))+')':''
     }
   }
 }
 requestAnimationFrame(frame)
}
function magnify(k){
 zoom=clamp(zoom*k,view==='image'?1:.56,view==='image'?3.1:1.6);render=true
}
const stage=$('stage'),grip=$('grip');
stage.onpointerdown=e=>{
 if(view==='orbit')play(false);
 stage.setPointerCapture(e.pointerId);pan=[e.clientX,e.clientY]
};
stage.onpointermove=e=>{
 if(!pan||!stage.hasPointerCapture(e.pointerId))return;
 let x=e.clientX-pan[0],y=e.clientY-pan[1];pan=[e.clientX,e.clientY];
 if(view==='image'){dx+=x;dy+=y}
 else{
   spin-=x*.007;tilt+=y*.005;
   if(view==='cab'){spin=clamp(spin,-1.35,1.35);tilt=clamp(tilt,-.5,.44)}
   else tilt=clamp(tilt,travel()?.24:.025,1.415)
 }
 render=true
};
stage.onlostpointercapture=()=>pan=null;
stage.onwheel=e=>{e.preventDefault();magnify(Math.exp((view==='image'?-1:1)*clamp(e.deltaY,-130,130)*.0016))};
stage.ondblclick=reset;
function scrub(e){setSplit(clamp(e.clientX/innerWidth*100,2,98))}
grip.onpointerdown=e=>{if(view==='image')play(false);grabbing=true;sweep=null;grip.setPointerCapture(e.pointerId);scrub(e)};
grip.onpointermove=e=>{if(grabbing)scrub(e)};
grip.onlostpointercapture=()=>grabbing=false;
grip.onkeydown=e=>{if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();if(view==='image')play(false);setSplit(clamp(split+(e.code==='ArrowLeft'?-3:3),2,98))}};
$('position').oninput=e=>{metres=Number(e.target.value);render=true;play(playing&&metres<route.length)};
$('stripMap').onclick=e=>{
 if(!mapPoints.length)return;
 let b=e.currentTarget.getBoundingClientRect(),best=Infinity;
 mapPoints.forEach(([x,y],i)=>{let d=Math.hypot(e.clientX-b.left-x,e.clientY-b.top-y);if(d<best){best=d;metres=route.length*i/(mapPoints.length-1)}});
 render=true;play(playing&&metres<route.length)
};
$('plus').onclick=()=>magnify(view==='image'?1.21:.84);
$('minus').onclick=()=>magnify(view==='image'?.83:1.19);$('reset').onclick=reset;
$('playback').onclick=$('playLabel').onclick=()=>play(!playing);
$('rate').onclick=()=>{speed=({1:2,2:4,4:8,8:.5,.5:1})[speed];$('rate').textContent=speed+'×'};
for(let b of all('[data-site]'))b.onclick=()=>{if(site!==b.dataset.site)select(b.dataset.site,view==='image'?'image':b.dataset.site==='shidu'?'follow':'orbit')};
for(let b of all('[data-at]'))b.onclick=()=>goSplit(+b.dataset.at);
for(let b of all('[data-view]'))b.onclick=()=>openView(b.dataset.view);
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('请使用浏览器的全屏功能')}};
const link=(text,href)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+text+'</a>';
function dataLabel(){
 $('dataLabel').textContent=route.source+' · 几何长度 '+(route.meters/1000).toFixed(3)+' 公里 · '+(dem?'已载入地表高程':'模拟地形');
}
$('sources').onclick=()=>{
 const s=scenes[site];returnPlay=playing;play(false);
 $('inputs').hidden=site!=='shidu';dataLabel();
 $('evidence').innerHTML='<h3>'+s.title+'</h3><p>'+s.fact+'</p><p>'+s.refs.map(a=>link(...a)).join('　')+'</p>'+
 (hasPhotos?'<p>影像对照左侧为 AI 生成的历史推演，右侧为现代实拍，拍摄日期未核实。“今日”表示现代形态。两幅画面共享取景范围，局部细节可能有偏差。</p>':'<p>公开版仅展示历史变化的三维示意。</p>')+
 '<p>实拍资料见 '+link(s.sourceName,s.source)+'。</p>'+
 (site==='shidu'?'<p>站间中心里程为 K73+307 至 K78+371。车头、各节车厢和线路图按同一条曲线取样。区间 1× 以模拟时速 80 公里运行。桥墩、站房和隧道剖面没有测绘。默认两段隧道为示意，开放街图模式按桥隧标签呈现，本地轨迹不附加虚构隧道。</p><p>选用在线数据时，路线来自 '+link('© OpenStreetMap 贡献者 · ODbL','https://www.openstreetmap.org/copyright')+'，经 Overpass 获取。地形来自 '+link('Mapzen Terrain Tiles','https://registry.opendata.aws/terrain-tiles/')+'，参见 '+link('高程数据署名','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')+'。线路高程由两站地表高程插值，未获线路纵断面。</p>':'');
 $('details').showModal()
};
$('close').onclick=()=>$('details').close();
$('details').onclose=()=>{if(returnPlay)play(true);returnPlay=false};
$('details').onclick=e=>{if(e.target===$('details')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('details').close()}};
function applyTrack(input){
 const updated=railCorridor(railPath,input);route=updated;record=input;render=true
}
async function useData(task){
 const buttons=all('#inputs button');buttons.forEach(b=>b.disabled=true);
 $('status').textContent='正在读取并检查数据…';
 try{
   await task();render=true;dataLabel();$('status').textContent='已更新。切换到跟车、车头或俯瞰查看。'
 }catch(e){$('status').textContent='保留原数据。'+(/[一-龥]/.test(e.message)?e.message:'读取失败，请检查文件格式或网络连接。')}
 finally{buttons.forEach(b=>b.disabled=false)}
}
$('fetchOSM').onclick=()=>useData(async()=>applyTrack(await fetchTrack(route)));
$('fetchDEM').onclick=()=>useData(async()=>{dem=await fetchHeights()});
$('original').onclick=()=>useData(()=>{applyTrack(null);dem=null});
$('import').onclick=()=>$('upload').click();
$('upload').onchange=()=>useData(async()=>{
 let f=$('upload').files[0];$('upload').value='';if(!f||f.size>5*1024*1024)throw Error('请选择不超过 5 MB 的区间轨迹。');
 applyTrack(localTrack(await f.text()))
});
$('export').onclick=()=>{
 const geo={type:'Feature',properties:{source:route.source,attribution:record?.features?'© OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright':null,chainage_m:[route.m0,route.m1]},geometry:{type:'LineString',coordinates:record?.points||Array.from({length:641},(_,i)=>route.llAt(i/640*route.length))}};
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(geo)],{type:'application/geo+json'}));a.download='Shidu-Pingyu.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
};
window.onkeydown=e=>{
 if($('details').open||['INPUT','BUTTON','A'].includes(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();play(!playing)}
};
window.onresize=()=>{render=true};
document.onvisibilitychange=()=>prev=performance.now();
if(params.has('r'))$('return').href='index.html?resume='+encodeURIComponent(params.get('r'));
const [requested,v]=location.hash.slice(1).split('-');
select(Object.hasOwn(scenes,requested)?requested:'dait',v);
if(params.get('today')==='1')setSplit(0);
if(params.get('play')==='1')play(true);
requestAnimationFrame(frame);
window.addEventListener('sceneReady',()=>{render=true});
