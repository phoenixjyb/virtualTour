const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)];
const paths={
 train:'<rect x="5" y="2" width="14" height="17" rx="4"/><path d="M5 11h14M8 6h8M8 19l-3 3m11-3 3 3M8 15h1m6 0h1"/>',
 car:'<path d="M3 11l2-5q.4-1.5 2-1.5h10q1.6 0 2 1.5l2 5M2 11h20v7H2zM5 14.5h2m10 0h2M4 18v2m16-2v2M1 9h3m16 0h3"/>',
 play:'<path d="M6 4q0-2 2-1l13 8q1.4 1 0 2L8 21q-2 1-2-1Z" stroke="none" fill="currentColor"/>',
 pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" stroke="none"/>',
 prev:'<path fill="currentColor" d="M19 5 8 12l11 7zM5 5h1v14H5z"/>',next:'<path fill="currentColor" d="M5 5 16 12 5 19zM18 5h1v14h-1z"/>',
 sound:'<path d="M3 9v6h4l5 5V4L7 9H3M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9v6h4l5 5V4L7 9H3m13 0 6 6m0-6-6 6"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 info:'<circle cx="12" cy="12" r="9.2"/><path d="M12 11v6m0-10v.4"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
 ride:'<path d="M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 13h20M6 20l4-7m8 7-4-7M12 8h.1"/>',
 fly:'<path d="M5 6l14 12M19 6 5 18M2 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0m14 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0m14 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/><rect x="9" y="9" width="6" height="6" rx="2"/>',
 film:'<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 6-4v12l-6-4"/>',
 map:'<path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15"/>',
 expand:'<path d="M14 4h6v6m0-6-7 7M4 14v6h6m-6 0 7-7"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 pic:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m4 19 6-6 3 3 4-6 4 6"/>',
 target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 eye:'<path d="M2 12q10-15 20 0-10 15-20 0z"/><circle cx="12" cy="12" r="3"/>',
 hide:'<path d="m3 3 18 18M5 7l-3 5q8 10 15 5m2-2 3-3Q16 4 9 5"/>',
 cube:'<path d="m12 2 10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10"/>',
 replay:'<path d="M4 4v6h6m-6 0a8.5 8.5 0 1 1 2 8"/>'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>'}
all('[data-icon]').forEach(b=>{b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));if(b.title)b.setAttribute('aria-label',b.title)});
const localPlayer=localSectionPlayer();
let passage,lastProjection="",areaKey="";
let car=0,stops=tracks[0],len=418.64,home=true,playing=false,mode='ride',speed=1,t=0,active=0,km=0,phase=0,instant=0,three=true,rotate=0,tilt=.28,zoom=1,dirty=true,world,cinema,modelWorld,showModel=false,modelKey,az=.48,alt=.35,distance=1,auto=true,detailIndex,restorePlay=false,sceneId='',lastDraw=0,lastStart=0,toastId;
const leg=16,duration=leg*11+8,body=document.body;
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function toast(s){$('toast').hidden=false;$('toast').textContent=s;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,2600)}
function localKm(k){return (car?'约 ':'')+(k===len?k:k.toFixed(1).replace(/\.0$/,''))+' 公里'}
function updateNav(){
 bookShown=false;$('directoryBtn').hidden=!!car;
 $('rail').classList.toggle('active',!car);$('road').classList.toggle('active',!!car);
 $('rail').setAttribute('aria-pressed',!car);$('road').setAttribute('aria-pressed',!!car);
 $('kicker').textContent=car?'京原公路  ·  约 511 公里':'京原铁路  ·  50 站  ·  全长 418.64 公里';
 $('cover').style.backgroundImage='url('+(car?'road':'rail')+'.webp)';
 $('lead').textContent=car?'沿着 108 国道翻越太行，从京西山谷驶向晋北。':'从永定河畔出发，穿越太行山，走进滹沱河谷。';
 $('scrub').max=leg*11;$('ticks').innerHTML='';$('names').innerHTML='';
 let nodes=car?['北京','霞云岭','涞水','涞源','灵丘','繁峙','代县','原平']:['北京','十渡','野三坡','涞源','灵丘','繁峙','代县','原平'];
 let indices=[0,2,3,5,6,8,9,11];
 for(let i=0;i<12;i++){let tick=document.createElement('b');tick.style.left=(i/11*100)+'%';$('ticks').append(tick);
 if(indices.includes(i)){let b=document.createElement('button');b.style.left=tick.style.left;b.textContent=nodes[indices.indexOf(i)];b.dataset.step=i;b.onclick=()=>go(i);$('names').append(b)}}
 dirty=true;sceneId='';lastMap=''
}
function setCar(n){if(n===car)return;if(!home)bridge();car=n;areaKey='';len=car?511:418.64;stops=tracks[car];resetView();updateNav();if($('modal').open)closeModal();if(!home)toast('已切换至'+(n?'京原公路':'京原铁路'))}
function resetView(){rotate=0;tilt=.28;zoom=1;dirty=true}
function bridge(){
 if(home||mode==='map'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let src=!$('splats').hidden?$('splats'):!$('passage').hidden?$('passage'):$('world').hidden?$('photo'):$('world');
 if(!src.width)return;
 $('bridgeFrame')?.remove();
 const layer=document.createElement('canvas');layer.id='bridgeFrame';layer.width=src.width;layer.height=src.height;
 const g=layer.getContext('2d');
 if(src===$('world'))g.drawImage($('rangeSky'),0,0,src.width,src.height);
 g.drawImage(src,0,0);
 if(!$('motion').hidden)g.drawImage($('motion'),0,0,layer.width,layer.height);
 $('stage').insertBefore(layer,$('grade'));
 layer.animate([{opacity:1},{opacity:0}],{duration:620,fill:'forwards',easing:'ease-in-out'}).onfinish=()=>layer.remove();
}
function enter(v){if(v!==mode&&v!=='map')bridge();home=false;mode=v;body.classList.remove('home');resetView();sceneId='';if(v==='map'){mapScale=1;moveX=moveY=0;lastMap=''}}
function go(i){if(home){three=true;enter('ride')}t=clamp(i,0,11)*leg;resetView();sceneId='';dirty=true}
function play(value){if(home){three=true;enter('ride')}if(value&&t>=(mode!=='film'?11*leg:duration))t=0;playing=value;dirty=true;syncSound()}
function toggle(){play(!playing)}
function changeView(v){let initial=home;enter(v);if(initial&&v!=='map')play(true);dirty=true}
function calc(){
 active=Math.min(11,Math.floor(t/leg));phase=t-active*leg;let f=phase/leg;
 instant=active+(active===11?0:f);km=mix(stops[active][0],stops[Math.min(11,active+1)][0],f);
}

function seekTunnel(carMode=car,first=false){
   if(car!==carMode)setCar(carMode);
   if(home||mode==='film'||mode==='map')enter('ride');
   calc();readIndex();let z=car?instant*360:railCursor*125,sections=car?tunnelEpisodes.road:tunnelEpisodes.rail;
   const [a]=first?sections[0]:(sections.find(([start])=>start>z+(car?72:57))||sections[0]);
   t=car?(a-66)/22.5:railTime((a-50)/125);
   if(mode==='fly')three=true;
   resetView();sceneId='';play(true)
}
$('tunnelHop').onclick=()=>seekTunnel();
let lastTitle='',lastFrame='',warm=0;
const preload=new Map();
function prepare(src){
 if(!preload.has(src)){const img=new Image();img.src=src;preload.set(src,img);if(preload.size>8)preload.delete(preload.keys().next().value)}
}
function setGrade(){
 const u=t/duration,am=Math.max(0,1-u*4),pm=clamp((u-.59)/.41,0,1);
 const tone=.032+.115*am+.185*pm*pm;
 $('grade').style.opacity=tone.toFixed(3);
 $('grade').style.background='linear-gradient(180deg,rgba(255,173,91,.89),rgba(255,203,106,.33) 62%,rgba(114,66,12,.38))'
}
function areaOf(i){return i===0?0:i<4?1:i<8?2:3}
function thumb(k,i){return hasPhotos?'<img src="'+pics[k][0][0]+'" alt="">':'<div class="simthumb" style="background-image:url(air.webp);background-position:'+(areaOf(i)%2*100)+'% '+(areaOf(i)>1?100:0)+'%">模拟</div>'}
function render(stamp){
 calc();readIndex();
 if(byStation()!==bookShown){if(byStation())stationNav();else updateNav()}
 let map=mode==='map',live=(mode==='ride'||mode==='fly')&&three&&!home;
 let i=active,[m,key,station,side]=stops[i],next=stops[Math.min(11,i+1)][2],end=byStation()?stationIndex===bookLast:t>=(mode==='film'?duration:11*leg);
 let cell=areaOf(i);
 let isPOI=mode==='film'&&(phase<9||i===11||end),key2=side&&phase>=4.5?side:key;
 let usePhoto=isPOI&&hasPhotos;
 let sky=mode==='fly'||mode==='film'&&!isPOI&&[1,3,4,6,8,10].includes(i);
 const local=live&&localPlayer.active(car,mode,km);
 if(!live)localPlayer.idle();
 const mesh=!home&&!map&&!local&&(live||sky),cab=!local&&!home&&!map&&!mesh&&!usePhoto;
 const scene=home?'home':map?'map':local?'splat':mesh?'3d':usePhoto?'photo':'forward';
 const distance3=car?instant*360:railCursor*125,area=district(car,distance3);
 if(!home&&!map&&(mode==='film'||local||lastProjection==='splat')&&lastProjection&&scene!==lastProjection)bridge();
 lastProjection=home||map?'':scene;
 let no=phase>=4.5&&!side&&isPOI?(['yun','wu','ling'].includes(key)?2:1):0;
 let src=usePhoto?pics[key2][no][0]:'';
 if(usePhoto&&i===11)src=pics.end[phase>=4.5?0:1][0];
  let id=[scene,mode,live,i,key2,sky,car,playing,end,src,byStation()?stationIndex:-1].join('-');
 if(id!==sceneId){
 sceneId=id;body.classList.toggle('cruise',!home&&!map&&mode!=='film');
 if(!map&&!home&&mode==='film'){
 if(hasPhotos){
 let a=stops[Math.min(11,i+1)];prepare(pics[a[1]][0][0]);prepare(pics[a[1]][1][0]);
 prepare(pics[key][0][0]);prepare(pics[key][1][0]);if(pics[key][2])prepare(pics[key][2][0]);if(side)prepare(pics[side][0][0])
 }
 }
 $('grade').hidden=map||home;$('tunnelHop').hidden=mode==='film';
 $('intro').hidden=!home;$('atlas').hidden=!map;$('caption').hidden=home||map;$('inset').hidden=map;$('switches').hidden=home||map;
 $('jumpTime').hidden=!['dait','shidu','start'].includes(key);$('styleSwitch').hidden=mode==='film';$('styleSwitch').textContent=live?(sky?'电影跟拍':'写实前视'):'切换三维行进';
 $('styleSwitch').title=live?'切换到另一种模拟镜头':'切换三维行进';
 $('splats').hidden=!local;$('images').hidden=map||mesh||cab||local;$('world').hidden=$('rangeSky').hidden=!mesh;
 $('cover').hidden=!home;$('photo').hidden=home||mesh||map||cab||local;$('passage').hidden=!cab;
 $('reality').hidden=home||map||usePhoto||local;
 $('reality').title=hasPhotos?'查看取材原图和沿线区段':'查看区段与实拍出处';
 $('play').innerHTML=icon(end?'replay':playing?'pause':'play');$('play').title=end?'重新播放':playing?'暂停':'播放';$('play').setAttribute('aria-label',$('play').title);
 $('prev').disabled=t===0;$('next').disabled=active===11;
 all('#views button').forEach(b=>{b.classList.toggle('active',b.dataset.view===mode);b.setAttribute('aria-pressed',b.dataset.view===mode)});
 let last=0;all('#names button').forEach(b=>{if(+b.dataset.step<=(byStation()?stationIndex:i))last=+b.dataset.step;b.classList.remove('active')});document.querySelector('[data-step="'+last+'"]').classList.add('active');
 $('placeTitle').textContent=end?'抵达原平':isPOI?info[key2][0]:i===11?'原平':station+' · '+next;
 $('placeText').textContent=isPOI?info[key2][3]:i===11?'旅程到达山西原平。':live?'拖动画面调整视角，滚轮缩放。':'';
 const kind=(hasPhotos?'实景取材 · ':'')+(live?'三维行进':mode==='fly'?'空中俯瞰':'模拟前视');
 if(byStation())railCaption(railBook[stationIndex],railBook[stationIndex+1],kind);
 let desc=$('placeTitle').textContent;
 if(desc!==lastTitle){lastTitle=desc;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('caption').animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:520,easing:'ease-out'})}
 if(!byStation())$('detail').innerHTML=icon('pic')+(isPOI?(hasPhotos?'实景与介绍':'看点介绍'):info[key][0]);
 $('compare').textContent=other?'隐藏对照线路':'对照'+(car?'京原铁路':'京原公路');
 }
 if(car&&!home&&!map&&mode!=='film'){
    const n=approachName(1,km);
    if($('placeTitle').textContent!==n)$('placeTitle').textContent=n;
 }
 if(!home&&!map&&!usePhoto&&areaKey!==area.near.key){
   areaKey=area.near.key;
   $('reality').innerHTML=(hasPhotos?'<img alt="" src="'+area.near.photo+'">':icon('pic'))+'<span>'+(hasPhotos?'取材原图':'取材出处')+'</span><em> · '+area.near.name.split(' · ').pop()+'</em>';
   $('reality').title=area.near.name+' · '+(area.index+1)+' / '+waypoints[car].length
 }
 if(byStation()){
 $('scrub').value=railCursor;$('done').style.width=railCursor/bookLast*100+'%';
 $('clock').innerHTML=time(railCursor*hop)+'<span>/ '+time(bookLast*hop)+'</span>';
 all('#ticks b').forEach((b,j)=>b.classList.toggle('passed',j<=stationIndex));
 $('next').disabled=stationIndex===bookLast;
 }else{
 $('scrub').value=Math.min(t,leg*11);$('done').style.width=instant/11*100+'%';
 if(t>=leg*11)$('done').style.width='100%';
 $('clock').innerHTML=time(t)+'<span>/ '+time(mode==='film'?duration:11*leg)+'</span>';
 all('#ticks b').forEach((b,j)=>b.classList.toggle('passed',j<=active));
 }$('motion').hidden=true;
 const section=live&&localPlayer.section(car,mode);
 if(section){
    const elapsed=localPlayer.toClock(section,km),total=localPlayer.toClock(section,len);
    $('clock').innerHTML=time(elapsed)+'<span>/ '+time(total)+'</span>'
 }
 const bore=home||map||local||usePhoto||mode==='film'&&sky?null:tunnelState(car,mode==='film',t,distance3);
 $('boreName').hidden=!bore;
 if(bore)$('boreName').textContent=bore.title+' · '+bore.status+' · 示意';
 if(amp&&enabled){
   let f=bore?bore.level:0;
   rumble.frequency.setTargetAtTime((car?720:350)+f*820,audioCtx.currentTime,.22);
   motor.frequency.setTargetAtTime((car?65:44)+f*7,audioCtx.currentTime,.18)
 }
 if(live&&mode==='ride'&&bore)$('world').style.filter='brightness('+(1-.42*bore.level)+')';
 else $('world').style.filter='';
 if(map){$('mapInfo').textContent=station+' · '+localKm(km)+(other?'　金色为当前线路，蓝色为对照线路':'');if(!car)currentStationMap();mapPaint($('map'),true,km,car,stops,car?i:stationIndex);return}
 if(!home){
 setGrade();
 if(byStation()){
   let s=railBook[stationIndex],kind=(hasPhotos?'实景取材 · ':'')+(live?'三维行进':mode==='fly'?'空中俯瞰':'模拟前视');
   $('placeLine').textContent=kind+'  /  '+(s.historic?'历史乘降所 · '+s.rank:'第 '+s.no+' / 50 站 · '+s.area)+'  /  '+(s.historic?'区间示意':localKm(Math.min(km,418.578)));
 }else $('placeLine').textContent=(isPOI?info[key2][1]+'  ·  '+info[key2][2]+(hasPhotos?'  ·  实拍':'  ·  模拟'):(hasPhotos?'实景取材 · ':'')+(live?'三维行进':'写实模拟')+' · '+(sky?'空中俯瞰':car?'公路前视':'列车前视'))+'  /  '+localKm(km);
 if(local){
    $('placeLine').textContent='3DGS · 本地模型  /  '+(car?'京原公路':'京原铁路')+'  /  '+km.toFixed(3)+' 公里';
    localPlayer.draw(km,rotate,tilt,zoom)
 }else if(mesh){
    world??=createWorld($('world'));
    world(sky?'fly':'ride',distance3,car,stops,rotate,tilt,zoom,playing,!live)
 }else if(cab){
    passage??=makePassage($('passage'));
    // The film's time compression varies by chapter. Keep the lens velocity independent of it.
    const pos=mode==='film'?stationScenePosition(car,i,phase):distance3;
    passage(car,pos,bore,rotate,tilt,zoom,distance3)
 }else{
    cinema??=makeCinema($('photo'));
    let p=clamp(phase<4.5?phase/4.5:(phase-4.5)/(i===11?3.5:4.5),0,1);
    if(lastFrame!==src){lastFrame=src;lastStart=stamp}
    const ready=cinema(src,-1,p,key2,rotate*.05,(tilt-.28)*.17,zoom,stamp,t,null);
    if(!ready||stamp-lastStart<1050)dirty=true;
 }
 }
 mapPaint($('mini'),false,km,car,stops,i)
}
function stationScenePosition(car,i,phase){
 const k=tracks[+car][i][0],a=car?360*i:stationProgress(railBook,k)*125;
 const b=car?360*(i+1):stationProgress(railBook,tracks[0][Math.min(i+1,11)][0])*125;
 return Math.max(a,b-(16-phase)*(car?22.5:125/7))
}
let lastTime=0;
function frame(now){
 let dt=Math.min(.22,(now-lastTime)*.001);lastTime=now;
 if(playing&&!document.hidden&&!(three&&(mode==='ride'||mode==='fly')&&!landscapes.low&&!landscapes.version)){
 const section=three&&!home&&localPlayer.section(car,mode);
 if(section){
    calc();
    const elapsed=localPlayer.toClock(section,km)+dt*speed;
    t=localPlayer.toChapter(section,elapsed)
 }else if(byStation()){
    calc();readIndex();
    let pos=Math.min(bookLast,railCursor+speed*dt/hop);t=railTime(pos);
    if(pos>=bookLast){play(false);body.classList.remove('quiet')}
 }else t+=speed*dt;
 if(t>=(mode==='film'?duration:leg*11)){t=mode==='film'?duration:leg*11;play(false);body.classList.remove('quiet')}}
 if((playing||dirty||now-lastStart<1100)&&now-lastDraw>14){lastDraw=now;dirty=false;render(now)}
 if(showModel&&modelWorld&&$('modal').open){if(auto)az+=dt*.23;modelWorld(modelKey,0,0,[],az,alt,distance)}
 requestAnimationFrame(frame)
}
function modal(html,detail=false){
 if(!$('modal').open){restorePlay=playing;playing=false;syncSound();$('modal').showModal()}
 showModel=false;$('inner').className=detail?'detail':'';$('inner').innerHTML=html;$('modal').scrollTop=0
}
function closeModal(resume=true){showModel=false;$('modal').close();if(restorePlay&&resume)play(true);restorePlay=false;dirty=true}
function list(){
 let items=stops.flatMap(([m,k,s,b],i)=>[[k,i],...(b?[[b,i]]:[])]);modal('<h2>沿途看点</h2><p class="desc">'+(car?'京原公路':'京原铁路')+' · 12 个旅程节点，2 处支线风景</p><div id="list">'+items.map(([k,i])=>'<button class="tile" data-key="'+k+'" data-idx="'+i+'">'+thumb(k,i)+'<span>'+info[k][2]+'</span><b>'+info[k][0]+'</b><small>'+info[k][1]+'</small></button>').join('')+'</div>');all('.tile').forEach(b=>b.onclick=()=>details(+b.dataset.idx,b.dataset.key))
}
let savedModel;
function details(i,k){
 let [title,region,kind,desc,model]=info[k],stop=stops[i],extra=stop[3]&&k!==stop[3]?stop[3]:null;
 modal('<div id="media"><img id="shot" alt="'+title+'"><div class="modelBtns" hidden id="modelBtns"><button id="away" class="glass">缩小</button><button id="spin" class="glass">暂停旋转</button><button id="near" class="glass">放大</button></div></div><div class="panel"><div class="byline">'+region+' · '+kind+'</div><h2>'+title+'</h2><div class="byline">'+'主线节点 · '+stop[2]+' · '+localKm(stop[0])+'</div><p class="desc">'+desc+'</p><div id="thumbs">'+(hasPhotos?pics[k]:[]).map(([img],j)=>'<button aria-label="实拍照片 '+(j+1)+'"><img src="'+img+'" alt=""></button>').join('')+'</div><a id="credit" rel="noopener noreferrer" target="_blank"></a><div class="actions">'+(model?'<button class="glass" id="modelBtn">'+icon('cube')+'三维结构</button>':'')+'<button id="depart" class="primary">'+icon('play')+'从这里出发</button></div><p id="structure" class="desc" hidden>示意复原 · '+model+'。拖动旋转，滚轮缩放。</p><div class="actions"><button id="backList" class="glass">全部看点</button>'+(extra?'<button id="extra" class="glass">支线 · '+info[extra][0]+'</button>':'')+'</div></div>',true);
 if(!hasPhotos){
 $('shot').remove();$('thumbs').replaceChildren();
 const media=document.createElement('div');media.id='shot';media.className='publicScene';
 media.style.backgroundImage='url('+(car?'road':'rail')+'.webp)';media.textContent='沿途模拟画面';$('media').prepend(media);
 pics[k].forEach(([,name,url],j)=>{let a=document.createElement('a');a.target='_blank';a.rel='noreferrer';a.href=url;a.textContent='实拍来源 '+(j+1);a.title=name;$('thumbs').append(a)})
 }
 let idx=0;function photo(j){idx=j;showModel=false;if(savedModel)savedModel.hidden=true;$('structure').hidden=$('modelBtns').hidden=true;$('shot').hidden=false;let [src,name,url]=pics[k][j];if(hasPhotos)$('shot').src=src;$('credit').href=url;$('credit').textContent='实拍来源 · '+new URL(url).hostname.replace('www.','');$('credit').title=name;$('credit').hidden=!hasPhotos;all('#thumbs button').forEach((b,h)=>b.classList.toggle('chosen',j===h));if(model)$('modelBtn').innerHTML=icon('cube')+'三维结构'}
 all('#thumbs button').forEach((b,j)=>b.onclick=()=>photo(j));photo(0);
 if(model)$('modelBtn').onclick=()=>{
 if(showModel){photo(idx);return}
 if(!savedModel){savedModel=document.createElement('canvas');savedModel.id='model';modelWorld=createWorld(savedModel);drag(savedModel,(dx,dy)=>{az-=dx*.009;alt=clamp(alt+dy*.007,.04,1.38);auto=false;$('spin').textContent='自动旋转'},d=>distance=clamp(distance*(1+d*.001),.54,1.8))}
 $('media').prepend(savedModel);savedModel.hidden=false;showModel=true;modelKey=k;az=.46;alt=.29;distance=k==='guo'?.92:1;auto=true;$('shot').hidden=$('credit').hidden=true;$('structure').hidden=$('modelBtns').hidden=false;$('modelBtn').innerHTML=icon('pic')+(hasPhotos?'返回实拍':'返回介绍');$('spin').textContent='暂停旋转';
 $('away').onclick=()=>distance=clamp(distance*1.16,.54,1.8);$('near').onclick=()=>distance=clamp(distance*.86,.54,1.8);$('spin').onclick=()=>{auto=!auto;$('spin').textContent=auto?'暂停旋转':'自动旋转'}
 };
 if(['dait','shidu','start'].includes(k)){
  let bt=document.createElement('button');bt.className='glass';bt.innerHTML=$('timeEntry').innerHTML;
  bt.onclick=()=>timeEntry(k);$('backList').parentNode.prepend(bt)
 }
 $('backList').onclick=list;if(extra)$('extra').onclick=()=>details(i,extra);
 if(!hasPhotos&&model)$('modelBtn').click();
 $('depart').onclick=()=>{closeModal(false);enter('film');go(i);if(k===stop[3])t+=4.51;play(true)}
}
function about(){
 modal(`<div class="aboutText"><h2>关于京原漫游</h2>
 <h3>两条路，同一个终点</h3><p class="desc">京原铁路从石景山南站到原平站，全长 418.64 公里。京原公路以石景山衙门口为起点，按历史京原公路约 511 公里的口径，沿 108 国道走廊展开。线路切换会保留相应章节的进度。两条路线在京西分开，到涞源附近重新靠拢。</p>
 <h3>怎么看这趟旅程</h3><p class="desc">${hasPhotos?'电影漫游将景点实拍与写实模拟镜头交替呈现。':'公开版配图为写实模拟，景点详情内可访问实拍来源。'}在首页选择铁路或公路，点“三维行进”从北京出发。拖动改变观察方向，滚轮缩放。点击“第一视角”或“空中俯瞰”可切换机位，右上角可切到写实前视或电影跟拍。电影版约三分钟，铁路第一视角和俯瞰版按全站序行进，每区间七秒。右上角“全线车站”可搜索旧称、历史乘降所并跳转。按空格播放或暂停，左右键跳站，按 H 隐藏或显示界面。</p>
 <h3>影像和地图</h3><p class="desc">${hasPhotos?'景点详情里的实拍照片标有来源，可点开查看原文。实拍镜头采用估算景深呈现轻微视差。':''}${hasPhotos?'车窗外的远景取材于区段实拍照片，可以点“取材原图”看照片和出处。照片拍摄于不同季节和机位，部分展示主线周边风景，不能据此判断列车或汽车经过时的实际视野。':'公开版使用生成的远景，可点“取材出处”查阅各段的参考影像。'}片头、近景材质和部分场景由人工智能生成。前视和俯瞰共享压缩后的路线，沿途物体、地形和光照均为模拟。未使用沿线实测扫描或连续行车录像。环境声为合成音效。</p>
 <p class="desc">地图以车站坐标和道路途经地为锚点，连接线、山地晕渲和公路分段里程为示意。公里数代表主线进度，未计入景区接驳和支线距离。线路节点不代表实际车次停站。请勿用于行车导航。</p>
 <h3>穿越山体</h3><p class="desc">第一视角或俯瞰时点“下一隧道”，即可跳到接近洞口的镜头。俯瞰会进入三维动画。隧道数量、洞长、断面、照明与洞口位置经过艺术与时间压缩，场景仅表达穿山过程。铁路参考<a target="_blank" rel="noreferrer" href="https://www.tdbzy.com/index.php?a=index&aid=495094&c=View&m=home">铁道兵建设回忆</a>和<a target="_blank" rel="noreferrer" href="https://zh.wikipedia.org/wiki/京原铁路">京原线资料</a>。</p><h3>沿途影像原片</h3><p class="desc">以下链接会在新窗口打开原作者的行车记录，拍摄日期和方向与本次漫游可能不同。</p><a target="_blank" rel="noreferrer" href="https://www.bilibili.com/video/BV1cY4y1X7wi/">铁路实录 · 北京西与涞源往返</a>　<a target="_blank" rel="noreferrer" href="https://www.bilibili.com/video/BV1zN4y1q7Y5/">公路实录 · 晋冀界至涞源湖</a>
 <h3>本地三维重建</h3><p class="desc">一次可选择多个区段的 .json 和 .splat 文件。可同时载入铁路与公路。未覆盖的路段仍显示模拟场景。文件只在当前页面读取。</p>
 <div id="localControls" class="actions"><button id="addSegment" class="glass">导入本地 3DGS</button><button id="serverSegment" class="glass" hidden>连接本地模型库</button></div>
 <div id="sectionLibrary" hidden><select id="sectionChoice" aria-label="选择重建区段"></select>
 <div class="actions"><button id="playSegment" class="glass">播放区段</button><button id="forgetSegment" class="glass">移除全部</button></div></div><p id="segmentStatus" role="status"></p>
 <h3>线路与文物资料</h3><p class="desc"><a target="_blank" rel="noreferrer" href="https://zh.wikipedia.org/wiki/京原铁路车站列表">京原铁路车站列表</a>　<a target="_blank" rel="noreferrer" href="https://baike.baidu.com/item/京原公路/16828409">京原公路</a>　<a target="_blank" rel="noreferrer" href="https://jtgl.beijing.gov.cn/jgj/jgxx/94246/mtlj/127235/index.html">北京交管局</a>　<a target="_blank" rel="noreferrer" href="https://www.xzrbw.com/info/3078/365525.htm">边靖楼</a>　<a target="_blank" rel="noreferrer" href="https://www.sxwhzyw.cn/pd512393558.html">普济桥</a>　<a target="_blank" rel="noreferrer" href="https://zhuanti.mct.gov.cn/xcss2024_xcygj/shanxi/detail/7212.html">乐游原平</a></p></div>`)
 const entries=localPlayer.entries,picker=$('sectionChoice');
 $('sectionLibrary').hidden=!entries.length;
 entries.forEach(({s,a,b},i)=>{
   const label=(s.route==='rail'?'京原铁路':'京原公路')+' · '+(s.view==='ride'?'前视':'俯瞰')+' · '+a.toFixed(3)+' – '+b.toFixed(3)+' km';
   picker.add(new Option(label,String(i)))
 });
 picker.selectedIndex=localPlayer.selected;
 if(entries.length)$('segmentStatus').textContent='已载入 '+entries.length+' 段，按位置预读下一段。再次导入会替换当前列表。';
 $('addSegment').onclick=()=>$('segmentFiles').click();
 $('playSegment').onclick=()=>localPlayer.start(picker.selectedIndex);
 $('forgetSegment').onclick=()=>{localPlayer.clear();$('segmentStatus').textContent='已移除本地模型';$('sectionLibrary').hidden=true};
 if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('library')==='1'){
   $('serverSegment').hidden=false;
   $('serverSegment').onclick=async()=>{
     $('segmentStatus').textContent='正在读取本地模型目录…';
     try{await localPlayer.load(await serverSections())}
     catch(err){if($('segmentStatus'))$('segmentStatus').textContent='未能加载。'+err.message}
   }
 }
}
$('segmentFiles').onchange=async e=>{
 const el=e.currentTarget;
 if(!el.files.length)return;
 $('segmentStatus').textContent='正在读取…';
 try{await localPlayer.load(el.files)}
 catch(err){if($('segmentStatus'))$('segmentStatus').textContent='未能加载。'+err.message;else toast(err.message)}
 finally{el.value=''}
};
let audioCtx,amp,motor,rumble,clack,timer,enabled=false;
function sound(){
 if(!audioCtx){
 audioCtx=new AudioContext();let a=audioCtx; amp=a.createGain();amp.gain.value=0;amp.connect(a.destination);
 let buffer=a.createBuffer(1,a.sampleRate*3,a.sampleRate),channel=buffer.getChannelData(0);for(let n=0;n<channel.length;n++)channel[n]=Math.random()*2-1;
 let wind=a.createBufferSource();wind.buffer=buffer;wind.loop=true;rumble=a.createBiquadFilter();rumble.frequency.value=400;wind.connect(rumble);rumble.connect(amp);wind.start();
 motor=a.createOscillator();motor.type='sine';let volume=a.createGain();volume.gain.value=.086;motor.connect(volume);volume.connect(amp);motor.start();
 timer=setInterval(()=>{if(!enabled||!playing||car||document.hidden)return;for(let delay of [0,.118]){let s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),at=a.currentTime+delay;s.buffer=buffer;s.connect(f);f.type='bandpass';f.frequency.value=840;f.connect(g);g.connect(amp);g.gain.setValueAtTime(.54,at);g.gain.exponentialRampToValueAtTime(.001,at+.126);s.start(at,Math.random());s.stop(at+.15)}},880)
 }enabled=!enabled;audioCtx.resume();syncSound();$('sound').innerHTML=icon(enabled?'sound':'mute');$('sound').title=enabled?'关闭环境音':'开启环境音';$('sound').setAttribute('aria-label',$('sound').title);toast(enabled?(playing?'已开启环境音':'播放时将开启环境音'):'已静音')
}
function syncSound(){if(!amp)return;let a=audioCtx.currentTime;amp.gain.setTargetAtTime(enabled&&playing&&!document.hidden?.36:0,a,.17);motor.frequency.setTargetAtTime(car?65:44,a,.12);rumble.frequency.setTargetAtTime(car?670:345,a,.2)}
function drag(el,move,scroll){let prev;el.onpointerdown=e=>{prev=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};el.onpointermove=e=>{if(!prev||!el.hasPointerCapture(e.pointerId))return;move(e.clientX-prev[0],e.clientY-prev[1]);prev=[e.clientX,e.clientY];dirty=true};el.onpointerup=el.onpointercancel=()=>prev=null;el.onwheel=e=>{e.preventDefault();scroll(clamp(e.deltaY,-130,130));dirty=true}}
function scaleMap(n){let old=mapScale;mapScale=clamp(n,1,4);moveX*=mapScale/old;moveY*=mapScale/old;if(mapScale===1)moveX=moveY=0;dirty=true}
drag($('map'),(x,y)=>{moveX=clamp(moveX+x,-innerWidth*.45*mapScale,innerWidth*.45*mapScale);moveY=clamp(moveY+y,-innerHeight*.36*mapScale,innerHeight*.36*mapScale)},d=>scaleMap(mapScale*(1-d*.002)));
drag($('splats'),(x,y)=>{rotate=clamp(rotate-x*.003,-.85,.85);tilt=clamp(tilt+y*.002,.02,.82)},d=>zoom=clamp(zoom*(1+d*.001),.65,1.25));
drag($('world'),(x,y)=>{rotate-=x*.005;if(mode==='ride')rotate=clamp(rotate,-1,1);tilt=clamp(tilt+y*.003,.07,.95)},d=>zoom=clamp(zoom*(1+d*.001),.55,1.5));
drag($('passage'),(x,y)=>{rotate=clamp(rotate-x*.002,-.95,.95);tilt=clamp(tilt-y*.0015,.03,.72)},d=>zoom=clamp(zoom*(1-d*.001),.81,1.66));
drag($('photo'),(x,y)=>{rotate=clamp(rotate-x*.009,-1,1);tilt=clamp(tilt+y*.002,.08,.49)},d=>zoom=clamp(zoom*(1-d*.001),1,1.9));
$('fit').onclick=()=>scaleMap(1);$('zoomIn').onclick=()=>scaleMap(mapScale*1.42);$('zoomOut').onclick=()=>scaleMap(mapScale/1.42);
$('compare').onclick=()=>{other=!other;sceneId='';dirty=true};
$('rail').onclick=()=>{setCar(0);syncSound()};$('road').onclick=()=>{setCar(1);syncSound()};
$('inset').onclick=()=>changeView('map');$('about').onclick=about;$('close').onclick=()=>closeModal();$('modal').oncancel=e=>{e.preventDefault();closeModal()};
$('modal').onclick=e=>{if(e.target===$('modal'))closeModal()};
$('directoryBtn').onclick=()=>stationSheet();$('places').onclick=$('more').onclick=list;$('detail').onclick=()=>byStation()?stationSheet():details(active,stops[active][3]&&phase>=4.5&&phase<9&&mode==='film'?stops[active][3]:stops[active][1]);
$('styleSwitch').onclick=()=>{bridge();three=!three;resetView();sceneId=''};$('play').onclick=toggle;$('begin').onclick=()=>{three=true;enter('ride');play(true)};
$('brand').onclick=()=>{playing=false;syncSound();t=0;home=true;body.className='home';mode='ride';sceneId='';dirty=true};
$('sound').onclick=sound;$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('此浏览器不支持网页全屏，可使用浏览器的全屏功能。')}};
$('clean').onclick=$('restore').onclick=()=>{body.classList.toggle('quiet');dirty=true};
$('prev').onclick=()=>railStep(-1);$('next').onclick=()=>railStep(1);
$('speed').onclick=()=>{speed=({1:1.5,1.5:2,2:.5,.5:1})[speed];$('speed').textContent=speed+'×'};
all('#views button').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
$('scrub').oninput=e=>{
 let u=+e.target.value/+e.target.max;
 if(home){three=true;enter('ride')}
 t=byStation()?railTime(u*bookLast):u*leg*11;dirty=true
};
$('scrub').onpointermove=e=>{
 const box=e.currentTarget.getBoundingClientRect(),u=clamp((e.clientX-box.left)/box.width,0,1);
 const rail=byStation(), pos=rail?u*bookLast:u*11, idx=Math.floor(pos);
 const k=rail?positionAtStation(railBook,pos):mix(stops[idx][0],stops[Math.min(11,idx+1)][0],pos-idx);
 const p=district(car,car?pos*360:stationProgress(railBook,k)*125).near;
 const image=$('previewPhoto');image.hidden=!hasPhotos||mode==='film'&&!home;
 if(!image.hidden&&image.getAttribute('src')!==p.photo)image.src=p.photo;
 $('previewLabel').textContent=(rail?railBook[idx].name:car?approachName(1,k).split(' · ')[0]:stops[idx][2])+' · '+time(pos*(rail?hop:leg));
 const tip=$('tip');tip.hidden=false;
 tip.style.left=clamp(u*box.width,Math.min(76,box.width*.25),box.width-Math.min(76,box.width*.25))+'px'
};
$('scrub').onpointerleave=$('scrub').onpointerup=()=>$('tip').hidden=true;
window.addEventListener('keydown',e=>{if($('modal').open)return;
 if(e.code==='Space'&&!home){e.preventDefault();toggle()}
 if(e.code==='ArrowRight'||e.code==='ArrowLeft'){e.preventDefault();railStep(e.code==='ArrowLeft'?-1:1)}
 if(e.code==='KeyH'&&!home&&mode!=='map')$('clean').click();if(e.code==='Escape')body.classList.remove('quiet')});
window.onresize=()=>{dirty=true;lastMap=''};document.onvisibilitychange=()=>{lastTime=performance.now();syncSound()};
function timeEntry(key,metres=0){
 const resume=[car,home?'home':mode,t,+three,speed].join(',');
 const view=key==='shidu'&&mode==='ride'?'cab':key==='shidu'&&mode==='fly'?'air':hasPhotos?'image':key==='shidu'?'follow':'orbit';
 location.href='time.html?r='+encodeURIComponent(resume)+'&m='+Math.round(metres)+'#'+key+'-'+view
}
$('timeEntry').onclick=()=>timeEntry('dait');
$('jumpTime').onclick=()=>{
 let no=railBook[stationIndex].no;
 if(byStation()&&(no===10||no===11))timeEntry('shidu',clamp((km-73.307)*1000,0,5064));
 else timeEntry(stops[active][1])
};
updateNav();
let direct=new URLSearchParams(location.search),resume=direct.get('resume');
if(resume){
 const [route,v,at,live,rate]=resume.split(',');
 if(route==='1')setCar(1);
 if(['film','ride','map','fly'].includes(v)&&Number.isFinite(+at)){
   enter(v);t=clamp(+at,0,duration);three=live==='1';
   if([.5,1,1.5,2].includes(+rate)){speed=+rate;$('speed').textContent=speed+'×'}
 }
 history.replaceState(null,'',location.pathname)
}
// Camera links use the same distance mapping as the timeline and photo index.
let trip=direct.get('journey')||direct.get('ride'),tunnelParam=direct.get('tunnel');
if(['rail','road'].includes(trip)){
  setCar(trip==='road'?1:0);
  enter(['fly','film','map'].includes(direct.get('view'))?direct.get('view'):'ride');
  const kmInput=Number(direct.get('km'));
  t=stationToChapter(clamp(Number.isFinite(kmInput)?kmInput:0,0,len),stops)*leg;
  if(direct.get('autoplay')!=='0'&&t<11*leg)play(true);
  if(direct.get('clean')==='1')body.classList.add('quiet')
}
if(direct.has('three'))three=direct.get('three')==='1';
if(["rail","road"].includes(tunnelParam))seekTunnel(tunnelParam==="road"?1:0,true);
if(direct.has('stations')){
 const n=railBook.findIndex(s=>s.name===direct.get('stations')||s.former.includes(direct.get('stations')));
 stationSheet(Math.max(0,n))
}
requestAnimationFrame(frame);
window.addEventListener('sceneReady',()=>{dirty=true});

// The visitor can inspect every reference unprojected, see its source, or start at that cut.
function openFieldBook(){
 const rows=waypoints[+car],here=district(car,car?instant*360:railCursor*125).index;
 modal('<section class="fieldbook"><div class="fieldview"><div id="uncropped"></div><div class="creditBar"><span id="seqNo"></span><a id="fieldLink" target="_blank" rel="noopener noreferrer"></a></div></div>'+
  '<aside><div class="byline">'+(car?'京原公路':'京原铁路')+'　/　沿途取材</div><h2 id="fieldName"></h2><p class="desc">'+(hasPhotos?'照片构成远景，近处的路、建筑与植被为三维模拟。':'公开版使用生成的远景。点击来源可以查看对应区段的实拍资料。')+'公里数标记漫游进度，取材地可能位于主线附近或支线上。</p><div id="fieldList">'+rows.map((p,i)=>'<button data-field="'+i+'">'+(hasPhotos?'<img loading="lazy" src="'+p.photo+'" alt="">':'')+'<small>'+p.km.toFixed(1)+' 公里</small><span>'+p.name+'</span></button>').join('')+'</div><button id="fromField" class="primary">'+icon('play')+'从这里出发</button></aside></section>');
 $('inner').className='sources';
 const options=all('[data-field]'),box=$('fieldList');
 function select(i){
   const p=rows[i],e=options[i],host=new URL(p.url).hostname.replace(/^www\./,'');
   $('fieldName').textContent=p.name;$('fieldLink').href=p.url;$('fieldLink').textContent='实拍出处 · '+host;
   $('seqNo').textContent=String(i+1).padStart(2,'0')+' / '+rows.length;
   $('uncropped').innerHTML=hasPhotos?'<img src="'+p.photo+'" alt="'+p.name+'取材原图">':'<div class="simthumb" style="background-image:url(skies.webp);background-position:'+(p.sky%2*100)+'% '+(p.sky>1?100:0)+'%">模拟远景</div>';
   options.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
   box.scrollTop=e.offsetTop-.42*box.clientHeight;
   $('fromField').onclick=()=>{
     closeModal(false);if(mode==='film')enter('ride');else resetView();three=true;
     t=leg*stationToChapter(p.km,stops);sceneId='';dirty=true;
     play(i<rows.length-1)
   }
 }
 options.forEach((el,i)=>el.onclick=()=>select(i));select(here)
}
$('reality').onclick=openFieldBook;
