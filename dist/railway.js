// The original film retains its chapters. The other rail cameras have an independent, denser clock.
const hop=7,bookLast=railBook.length-1;
let railCursor=0,stationIndex=0,bookShown=false,bookForm={q:'',region:'全线',point:0};
const byStation=()=>!car&&!home&&mode!=='film';
const railTime=pos=>pos>=bookLast?11*leg:leg*stationToChapter(positionAtStation(railBook,pos),tracks[0]);
const railRegion=s=>s.province==='北京'?s.area:s.historic?s.area:s.province+' · '+s.area;
function readIndex(){
 railCursor=stationProgress(railBook,km);
 stationIndex=Math.min(bookLast,Math.floor(railCursor+.000001))
}
function jumpTo(index,run=false,keepMap=false){
 index=clamp(index,0,bookLast);
 if($('modal').open)closeModal(false);
 if(car)setCar(0);
 if(home||mode==='film'||(run&&mode==='map'&&!keepMap))enter('ride');
 t=railTime(index);resetView();dirty=true;sceneId='';calc();readIndex();play(run)
}
function railStep(dir){
 if(byStation())jumpTo(stationIndex+dir,playing,true);
 else go(active+dir)
}
function stationNav(){
 bookShown=true;$('ticks').replaceChildren();$('names').replaceChildren();$('scrub').max=bookLast;
 const labels={1:'北京',10:'十渡',15:'白涧',25:'涞源',31:'灵丘',39:'砂河',45:'代县',50:'原平'};
 railBook.forEach((s,i)=>{
   const x=(100*i/bookLast)+'%',dot=document.createElement('b');dot.style.left=x;
   dot.className=s.historic?'pastStop':labels[s.no]?'keyStop':'smallStop';$('ticks').append(dot);
   if(!labels[s.no])return;
   const btn=document.createElement('button');btn.style.left=x;btn.textContent=labels[s.no];btn.dataset.step=i;
   btn.title=s.name;btn.onclick=()=>jumpTo(i,playing,true);$('names').append(btn)
 })
}
function railCaption(s,next,kind){
 $('placeTitle').textContent=s.name+(next?' · '+next.name:'');
 $('placeText').textContent=s.note;
 const railTag=s.historic?'历史乘降所 · '+s.rank:'第 '+s.no+' / 50 站 · '+s.area;
 $('placeLine').textContent=kind+'  /  '+railTag;
 $('detail').innerHTML=icon('train')+'本站档案';
 $('jumpTime').hidden=![1,10,11,45].includes(s.no)
}
function currentStationMap(){
 const s=railBook[stationIndex];
 $('mapInfo').textContent=s.name+' · '+(s.historic?'历史区间示意':s.label)+(other?'  /  金色为铁路，蓝色为公路':'')
}
function railMapLayer(env){
 const {g,w,h,xy,dot,labels,add,small}=env;
 const boxes=[],order=railBook.map((s,i)=>({s,i}))
   .sort((a,b)=>(a.i===stationIndex?-1:b.i===stationIndex?1:0)||Number(b.s.chapter>=0)-Number(a.s.chapter>=0)||Number(b.s.historic)-Number(a.s.historic));
 for(let {s,i} of order){
   const [x,y]=xy(s.lon,s.lat),sel=i===stationIndex;
   if(x<6||x>w-6||y<10||y>h-8)continue;
   dot(x,y,sel?7:4,s.historic?'#8bdded':'#ffe0a9');dot(x,y,2.25,'#162a27');
   if(!add)continue;
   const label=s.name.replace(/站$/,'').replace('乘降所','旧址'),len=label.length*(small?13:14)+16;
   let box;
   for(let dy of (i%2?[20,-20,43,-43]:[-20,20,-43,43])){
     let xx=clamp(x,len/2+5,w-len/2-5),yy=y+dy;
     if(yy<(small?144:86)||yy>h-(small?183:122))continue;
     if(!boxes.some(([X,Y,W])=>Math.abs(X-xx)<(W+len)/2+2&&Math.abs(Y-yy)<24)){
       box=[xx,yy,len];break
     }
   }
   const btn=document.createElement('button');
   if(box){boxes.push(box);btn.textContent=label}
   btn.style.left=(box?box[0]:x)+'px';btn.style.top=(box?box[1]:y)+'px';
   btn.className=(s.historic?'former ':'')+(sel?'active ':'')+(box?'railLabel':'railDot');
   btn.title=s.name+' · '+s.label;btn.setAttribute('aria-label',btn.title);
   btn.onclick=()=>{jumpTo(i);stationSheet(i)};
   labels.append(btn)
 }
}
function infoLinks(){
 return '<div class="railRefs">'+stationSources.map(([n,url])=>'<a target="_blank" rel="noreferrer" href="'+url+'">'+n+'</a>').join('')+'</div>'
}
function stationSheet(startHere=stationIndex){
 bookForm={q:'',point:startHere,region:'全线'};
 modal('<div class="sheetHead"><div><div class="byline">京原铁路　/　北京至原平</div><h2>全线车站</h2><p>50 座车站　·　3 处历史乘降所</p></div><input type="search" placeholder="站名、旧称、区县或里程" aria-label="搜索站名、旧称、区县或里程" id="findStation"></div>'+
 '<div id="areas"></div><div id="directory"><section id="railList" aria-label="车站列表"></section><section id="railPanel"></section></div>'+
 '<p class="railFoot">按线路站序收录，客车并非站站停。蓝色空心点表示已撤销或废弃的乘降所，只定位到所在区间。线路全长与终点站中心里程口径不同。</p>'+infoLinks());
 $('inner').classList.add('railDirectory');
 const filters=['全线','北京','河北','山西','旧站与旧称'];
 for(let name of filters){
   let bt=document.createElement('button');bt.textContent=name;bt.onclick=()=>{bookForm.region=name;paintBook(true)};
   $('areas').append(bt)
 }
 $('findStation').oninput=e=>{bookForm.q=e.target.value.trim().toLowerCase();paintBook(true)};
 paintBook(false)
}
function paintBook(first){
 let {q,region,point}=bookForm;
 let matches=railBook.map((s,i)=>({s,i})).filter(({s,i})=>
   (region==='全线'||s.province===region||region==='旧站与旧称'&&(s.historic||s.former.length))&&
   (!q||[s.name,s.area,s.province,s.label,...s.former,s.historic?'':String(s.km)].some(str=>str.toLowerCase().includes(q))));
 all('#areas button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===region));
 const list=$('railList');list.replaceChildren();
 if(!matches.length){list.textContent='没有匹配的站点。试试旧站名或切换到全线。';$('railPanel').replaceChildren();return}
 if(first||!matches.some(a=>a.i===point))point=matches[0].i;
 for(let {s,i} of matches){
   let btn=document.createElement('button');btn.dataset.id=i;
   btn.innerHTML='<span>'+(s.historic?'旧':String(s.no).padStart(2,'0'))+'</span><span>'+s.name+(s.former.length?'<small>'+s.former.join(' · ')+'</small>':'')+'</span><em>'+(s.historic?'历史':s.label)+'</em>';
   if(s.historic)btn.classList.add('retired');if(i===stationIndex)btn.classList.add('located');
   btn.onclick=()=>panel(i);list.append(btn)
 }
 panel(point);
 const sel=list.querySelector('.selected');if(sel)list.scrollTop=Math.max(0,sel.offsetTop-list.clientHeight*.39)
}
function panel(i){
 const s=railBook[i],p=railBook[i-1],n=railBook[i+1],media=stationMedia[s.no];
 bookForm.point=i;
 all('#railList button').forEach(b=>{b.classList.toggle('selected',+b.dataset.id===i);b.setAttribute('aria-pressed',+b.dataset.id===i)});
 const img=media&&hasPhotos?'<div class="railPhoto"><img src="'+media[0]+'" alt="'+media[1]+'"><a href="'+media[2]+'" target="_blank" rel="noreferrer">'+media[1]+' ↗</a></div>':'';
 const nearby=[1,10,11,45].includes(s.no),hasPOI=s.chapter>=0;
 $('railPanel').innerHTML=img+'<div class="railContent"><div class="byline">'+railRegion(s)+' · '+s.rank+'</div><h3>'+s.name+'</h3>'+
 '<p class="coord">'+(s.historic?s.label+' · 里程未核定':s.label+'　/　'+(s.approx?'站位插值示意':s.lon.toFixed(4)+'°E　'+s.lat.toFixed(4)+'°N'))+'</p>'+
 (s.former.length?'<div class="alias">旧称与别名　'+s.former.join('、')+'</div>':'')+
 '<p class="shortHistory">'+s.note+'</p><div class="connections">'+(p?'<button id="upRail">‹　'+p.name+'</button>':'<span>起点</span>')+(n?'<button id="downRail">'+n.name+'　›</button>':'<span>终点</span>')+'</div>'+
 '<div class="railActions"><button class="primary" id="travelFrom">'+icon('play')+(n?'从这里漫游':'抵达原平')+'</button><button class="glass" id="locateStop">'+icon('map')+'地图定位</button>'+
 (nearby?'<button class="glass" id="portal">时光机</button>':'')+(hasPOI?'<button class="glass" id="railPOI">'+info[tracks[0][s.chapter][1]][0]+'</button>':'')+'</div>'+
 (media&&!hasPhotos?'<a class="external" target="_blank" rel="noreferrer" href="'+media[2]+'">'+media[1]+' · 来源 ↗</a>':'')+'</div>';
 function jump(j){bookForm={q:'',point:j,region:'全线'};$('findStation').value='';paintBook(false)}
 if(p)$('upRail').onclick=()=>jump(i-1);if(n)$('downRail').onclick=()=>jump(i+1);
 $('railPanel').scrollTop=0;
 $('travelFrom').onclick=()=>jumpTo(i,!!n);
 $('locateStop').onclick=()=>{jumpTo(i);enter('map');mapScale=2.65;focusRail(s)};
 if(nearby)$('portal').onclick=()=>{jumpTo(i);timeEntry(s.no===1?'start':s.no===45?'dait':'shidu',s.no===11?5064:0)};
 if(hasPOI)$('railPOI').onclick=()=>details(s.chapter,tracks[0][s.chapter][1])
}
function focusRail(s){
 const w=innerWidth,h=innerHeight,small=w<700;
 const scale=Math.max(43,Math.min((w-(small?80:205))/3.55,(h-(small?415:310))/1.55))*mapScale;
 moveX=(114.46-s.lon)*scale;moveY=(s.lat-39.32)*1.285*scale;dirty=true;lastMap=''
}
