// Route anchors are positions of the edit, not survey locations of the cameras.
// rail km, road km, private photo key, credit label, horizon, relief, generated sky, signed river width
const regionRows=[
 [0,null,"f4-2","石景山 · 首钢园",0.52,"works",0,0],
 [null,0,"ct6","石景山 · 冷却塔与大跳台",0.6,"works",0,0],
 [null,7,"a4","京西 · 永定河桥影",0.52,"city",0,-1],
 [5.5,null,"a2","京西 · 永定河水坝",0.5,"city",0,0.87],
 [10,10,"f4-6","京西 · 西山天际线",0.53,"city",0,0.68],
 [14.52,null,"b0","丰台 · 青龙湖",0.51,"foothill",0,-1],
 [null,20,"a1","京西 · 莲石湖",0.59,"foothill",0,0.58],
 [null,25,"b5-6","门头沟 · 潭柘寺",0.565,"foothill",0,0],
 [20,null,"f4-0","石景山 · 远眺京西",0.54,"foothill",0,0],
 [25.3,null,"c1","房山 · 峰谷",0.6,"valley",1,0],
 [null,38,"bce0","房山 · 佛子庄山谷",0.55,"valley",1,-0.86],
 [31,null,"g6-2","房山 · 燕山石化",0.44,"works",0,0],
 [36.6,null,"bjx2","燕山 · 厂区",0.68,"works",0,0],
 [null,46,"s1-1","房山 · 山间云雾",0.673,"pass",2,0],
 [44,null,"d9-0","房山 · 云居寺群山",0.71,"terrace",2,0],
 [null,60,"bce1","房山 · 佛子庄水岸",0.67,"gorge",1,-1],
 [54,null,"d9-2","房山 · 云居寺山麓",0.405,"village",2,0],
 [null,70,"xia0","霞云岭 · 秋山",0.55,"terrace",1,0],
 [61.4,null,"c3","十渡 · 山影",0.61,"gorge",1,0.9],
 [null,80,"xia23","房山 · 霞云岭水岸",0.606,"valley",1,-1],
 [64,null,"g3-2","十渡 · 拒马河石壁",0.64,"gorge",1,-1],
 [70.78,null,"c4","十渡 · 河谷石峰",0.71,"gorge",1,-0.94],
 [null,93,"yyz0","房山 · 蒲洼梯田",0.49,"terrace",1,0],
 [73.31,null,"shidu0","十渡 · 山谷",0.626,"gorge",1,-1],
 [76.59,null,"shidu-rail","十渡 · 山间铁路",0.52,"gorge",1,-1],
 [79,null,"g3-7","十渡 · 峡谷河湾",0.68,"gorge",1,0.96],
 [null,103,"f5-5","房山 · 蒲洼群山",0.403,"pass",2,0],
 [82.8,null,"tep1","拒马河 · 山间浅滩",0.62,"valley",1,-1],
 [87,null,"g7-1","野三坡 · 拒马河",0.602,"valley",1,1],
 [null,116,"f5-3","房山 · 蒲洼秋色",0.358,"terrace",2,0],
 [92.5,null,"lai1","涞水 · 百里峡站附近",0.62,"valley",1,0.86],
 [96,null,"g7-2","涞水 · 山水",0.594,"gorge",1,-0.9],
 [null,130,"f5-1","房山 · 蒲洼盘山路",0.3,"pass",2,0],
 [101.5,null,"tep0","野三坡 · 沿河青山",0.62,"valley",1,-1],
 [108,null,"ye2","涞水 · 野三坡河谷",0.442,"village",1,-0.8],
 [null,156,"g7-2","涞水 · 太行山麓",0.594,"valley",1,0.7],
 [115,null,"tep4","涞水 · 拒马河滩",0.54,"terrace",1,1],
 [124,null,"d8-2","易县 · 紫荆关山脊",0.453,"pass",2,0],
 [null,163,"ye0","涞水 · 野三坡山谷",0.575,"gorge",1,0.95],
 [131,null,"zs3","紫荆关 · 拒马河谷",0.58,"valley",2,-1],
 [null,175,"yb1","野三坡 · 临水石峰",0.56,"valley",1,-0.91],
 [139,null,"d8-3","易县 · 紫荆关长城",0.378,"pass",2,0.83],
 [null,182,"b6-2","涞源 · 乌龙沟山脊",0.411,"pass",2,0],
 [145,null,"lyc5","易县 · 太行山下",0.55,"village",1,0],
 [151,null,"zi2","易县 · 紫荆关烽台",0.52,"valley",2,0.89],
 [null,202,"wu0","涞源 · 乌龙沟长城",0.4,"gorge",2,0],
 [161,219,"d7-7","涞源 · 太行群峰",0.491,"valley",2,-0.68],
 [166,208,"zxc0","涞源 · 乌龙沟山岭",0.56,"pass",2,0],
 [173,235,"g2-5","涞源 · 山间田野",0.535,"terrace",2,0],
 [179,null,"ms4","涞源 · 山间石壁",0.62,"gorge",2,0],
 [185,250,"g2-2","涞源 · 城区远眺",0.405,"town",2,0],
 [191,255,"yl0","涞源 · 湖畔远山",0.48,"terrace",2,-0.94],
 [196.5,265,"d7-1","涞源 · 白石山峰林",0.5,"pass",2,0],
 [200.8,null,"ms0","涞源 · 白石山远峰",0.62,"pass",2,0],
 [203,277,"d7-2","涞源 · 白石山云海",0.668,"gorge",2,0],
 [216,null,"qif0","涞源 · 白石山云雾",0.67,"pass",2,0],
 [222,282,"f7-0","灵丘 · 山间村舍",0.389,"village",2,-0.86],
 [230,301,"lg4","灵丘 · 山脚村落",0.53,"village",2,0],
 [237,null,"f7-1","灵丘 · 河谷人家",0.416,"town",2,0.82],
 [244,310,"shg2","灵丘 · 唐河碧水",0.54,"valley",1,-1],
 [250,315,"f7-6","灵丘 · 田野",0.79,"terrace",2,0],
 [258,null,"f7-3","灵丘 · 唐河峡谷",0.398,"valley",2,1],
 [null,331,"ping1","平型关 · 山口长城",0.53,"pass",2,0],
 [263,320,"shg0","灵丘 · 唐河两岸",0.65,"gorge",1,0.8],
 [269,null,"ping2","平型关 · 古长城",0.531,"pass",2,0],
 [280,342,"z4-2","平型关 · 山谷",0.426,"valley",2,0],
 [287,353,"wy2","五台山 · 山间草甸",0.57,"terrace",2,0],
 [296,363,"z3-0","五台山 · 群峰",0.521,"terrace",2,0],
 [304,372,"wy1","五台山 · 北台远眺",0.77,"foothill",2,0],
 [312,384,"z1-1","繁峙 · 砂河憨山",0.382,"town",2,0],
 [319,null,"wy0","五台山 · 北台山脊",0.59,"terrace",2,0],
 [325,396,"z3-6","五台山 · 连绵山岭",0.523,"foothill",2,0],
 [332,409,"i0","忻州 · 滹沱河湿地",0.52,"harvest",3,0.98],
 [340,422,"g0-0","忻州 · 滹沱河流域",0.4,"harvest",3,0.9],
 [346,null,"dey3","代县 · 关山",0.5,"foothill",3,0],
 [null,450,"dg1","代县 · 代州古城",0.46,"town",3,0],
 [352,430,"e0-5","代县 · 雁门群山",0.414,"terrace",3,0],
 [358,437,"dg4","代县 · 雁门山道",0.54,"foothill",3,0],
 [363,null,"e0-1","代县 · 古城落日",0.342,"harvest",3,0],
 [372,458,"d0-1","代县 · 边靖楼",0.496,"town",3,0],
 [383,467,"yan1","代县 · 雁门关外",0.552,"harvest",3,0],
 [389,474,"dey4","代县 · 雁门关山脊",0.6,"foothill",3,0],
 [null,506,"end0","原平 · 石鼓",0.65,"terminal",3,0],
 [397,486,"end4","原平 · 天涯山",0.6,"village",3,0],
 [402,493,"ypt3","原平 · 天涯山石峰",0.67,"terrace",3,0],
 [409,500,"s4-3","原平 · 滹沱河畔",0.518,"harvest",3,-1],
 [418.64,511,"s4-1","原平 · 滹沱河暮色",0.456,"terminal",3,-0.8]
];
const regionCredits={
 "f4-2": "https://xinwen.bjd.com.cn/content/s69784afbd5de6b42d6c9168b.html",
 "f4-6": "https://peking.bjd.com.cn/content/s676be65ee4b06b0a5624aecb.html",
 "b5-6": "https://www.visitbeijing.com.cn/article/47QkJrqhlS1",
 "f4-0": "https://xinwen.bjd.com.cn/content/s672edba4e4b0a29cf60e6f3d.html",
 "g6-2": "https://baike.so.com/gallery/list?eid=5692924&ghid=first&pic_idx=1&sid=5905627",
 "s1-1": "https://www.sohu.com/picture/577652304",
 "d9-0": "https://www.bjwmb.gov.cn/wmdt/fsq/10125931.html",
 "d9-2": "https://www.visitbeijing.com.cn/article/47QlPXquRag",
 "g3-2": "https://cj.sina.com.cn/articles/view/3698248113/pdc6ec9b1027010qx7",
 "f5-5": "https://s.visitbeijing.com.cn/index.php/line/647",
 "f5-3": "https://www.bjwmb.gov.cn/wmdt/fsq/10022587.html",
 "g3-7": "https://www.loongwander.com/zh-CN/article/shidu-scenic-area",
 "g7-1": "https://www.cphoto.net/thread-88600-1-1.html",
 "f5-1": "https://touch.travel.qunar.com/comment/10155113896",
 "g7-2": "https://he.people.com.cn/GB/197089/407013/407948/index.html",
 "d8-2": "https://www.chinahighlights.com/greatwall/section/zijinguan.htm",
 "b6-2": "https://touch.travel.qunar.com/comment/10155172864",
 "d8-3": "https://www.travelchinaguide.com/china_great_wall/scene/hebei/zijingguan.htm",
 "d7-7": "https://baike.so.com/gallery/list?eid=5778211&ghid=first&pic_idx=1&sid=5990991",
 "g2-5": "https://news.ifeng.com/a/20160907/49929133_0.shtml",
 "g2-2": "https://news.cnr.cn/local/dftj/20230630/t20230630_526310238.shtml",
 "d7-1": "https://inf.news/en/travel/e265bee2c94f6e0e135a159979c96cac.html",
 "d7-2": "https://travel.qunar.com/travelbook/note/7685339",
 "f7-0": "https://www.peopleapp.com/rmharticle/30048690849",
 "f7-1": "https://news.bjd.com.cn/2021/10/08/190884.shtml",
 "f7-6": "https://www.sohu.com/a/926564580_100221690",
 "f7-3": "https://cj.sina.com.cn/articles/view/6085510990/16ab9874e020017o5u",
 "z4-2": "https://m.ccdi.gov.cn/content/3c/2f/5247.html",
 "z3-0": "https://www.wenxiaobai.com/api/expends/detail?article=268f9bba-15b1-45c8-98b4-3095de47648a",
 "z1-1": "https://www.xinzhou.tv/index.php?c=show&id=415",
 "z3-6": "https://www.chinadiscovery.com/wutaishan-tours/mount-wutai-trekking-tour.html",
 "g0-0": "https://www.sohu.com/a/710500417_120161493",
 "e0-5": "https://xinwen.bjd.com.cn/content/s687eefcce4b0aabe0a03f02a.html",
 "e0-1": "https://gs.ctrip.com/html5/you/sight/daicounty1446104/145391753.html",
 "d0-1": "https://szb.xzrbw.com/epaper/2026-01/19/content_9912127.html",
 "s4-3": "https://dp.pconline.com.cn/photo/list_3365766.html",
 "s4-1": "https://dp.pconline.com.cn/dphoto/list_3365766.html",
 "xia0": "https://www.bjfsh.gov.cn/zjfs/zjfs/202306/t20230601_40062745.shtml",
 "lai1": "https://www.sohu.com/a/357076530_120153926",
 "a1": "https://www.sohu.com/a/392329664_99903343",
 "a2": "https://peking.bjd.com.cn/channels/5b165687a010550e5ddc0e70/contentShare/5ddc8921e4b0ab28c841bb12/AP65d570d1e4b0f6c5abd59572.html",
 "a4": "https://xinwen.bjd.com.cn/content/s67f84b63e4b068c68f1234c3.html",
 "b0": "https://peking.bjd.com.cn/content/s626259eae4b053b14abe60f5.html",
 "c1": "https://www.peopleapp.com/rmharticle/30046643118",
 "c3": "https://m.517njl.com/jingdian_detail/488.html",
 "c4": "https://k.sina.cn/article_3698248113_pdc6ec9b1027010qx7.html",
 "i0": "https://www.sohu.com/a/710500417_120161493",
 "lg4": "https://www.kunming.cn/news/c/2025-09-20/13980292.shtml",
 "dg1": "https://gs.ctrip.com/html5/you/sight/daicounty1446104/145391753.html",
 "yl0": "https://you.ctrip.com/sight/laiyuan2549/112650363.html",
 "dg4": "https://sd.china.com/lyzx/20000942/20250825/25972843.html",
 "wy0": "https://www.sohu.com/a/775364333_120157034",
 "wy1": "https://you.ctrip.com/travels/wutaishan184/4132231.html",
 "wy2": "https://www.fufushen.com/attraction/476",
 "zs3": "https://you.ctrip.com/travels/100059/4012451.html",
 "shg0": "https://www.amap.com/place/B0IDK5HRNM",
 "yb1": "https://www.youshanjiayuan.com/fengjing/beidahepiaoliu/",
 "shg2": "https://www.sohu.com/a/684370543_121123747",
 "ct6": "https://peking.bjd.com.cn/content/s67caea9ae4b068c68f10b323.html",
 "ms0": "https://www.bdxwnet.cn/yw/2026/05/19/detail_20260519199625.html",
 "ms4": "https://www.visitbeijing.com.cn/article/47QkNv0rs9g",
 "tep0": "https://www.cphoto.net/article-132913-1.html",
 "tep1": "https://jp.trip.com/travel-guide/attraction/laishui/juma-river-90976/",
 "zxc0": "https://news.sina.com.cn/c/2019-05-20/doc-ihvhiqax9979048.shtml",
 "tep4": "https://www.sohu.com/picture/270568661",
 "bjx2": "https://www.veolia.cn/en/business-cases/beijing-yanshan-sinopec-water-cycle-management",
 "lyc5": "https://web.cmc.hebtv.com/cms/rmt0336/0/0rmhlm/qy/hbggpd/xw6hx/10900488.shtml",
 "yyz0": "https://www.bjfsh.gov.cn/zhxw/xzrd/202304/t20230413_40060651.shtml",
 "ypt3": "https://m.tangshui.net/biji/show/61275e461c66961a61f8b291",
 "dey3": "https://app.xinhuanet.com/news/article.html?articleId=0df5c6d5-c377-4f19-8552-716ecd1726e0",
 "dey4": "https://www.sohu.com/a/772091657_267106",
 "bce0": "https://www.bjfsh.gov.cn/zjfs/zjfs/202306/t20230605_40062838.shtml",
 "bce1": "https://www.bjwmb.gov.cn/wmdt/fsq/10025700.html",
 "shidu-rail": "https://www.wingontravel.com/discovery/scenic-shidu-scenic-area-10521080"
};
// relief, vegetation, settlement, fields, urban, industrial, curvature
const landforms={
  works:    [.12,.29,.32,.04,.72,1, .32],
  city:     [.18,.30,.29,.05, 1,.15,.34],
  foothill: [.52,.75,.19,.22,.10, 0,.74],
  village:  [.34,.48,.93,.56, 0, 0,.52],
  valley:   [.68,.71,.23,.14, 0, 0,.92],
  gorge:    [1,.53,.04,0,0,0,1.1],
  pass:     [.90,.69,.05,.06,0,0,1.25],
  terrace:  [.38,.39,.26,.77,0,0,.75],
  town:     [.16,.32,.86,.42,.52,0,.43],
  harvest:  [.065,.17,.19,1,0,0,.27],
  terminal: [.10,.32,.62,.27,.82,.1,.35]
};
const settings=regionRows.map(([rail,road,key,name,horizon,kind,sky,river])=>{
  const [relief,trees,homes,fields,city,works,curves]=landforms[kind];
  const ref=Object.values(pics).flat().find(([path])=>path==='p/'+key+'.jpg');
  const url=ref?ref[2]:regionCredits[key],photo=ref?ref[0]:key==='shidu-rail'?'p/shidu-rail.jpg':key==='yl0'?'p/region-yl0.png':'p/region-'+key+'.jpg';
  return {rail,road,key,name,horizon,kind,sky,river,relief,trees,homes,fields,city,works,curves,url,photo}
});
const waypoints=['rail','road'].map((route,c)=>settings.filter(p=>p[route]!==null)
 .map(p=>({...p,km:p[route],s:c?stationToChapter(p.road,tracks[1])*360:stationProgress(railBook,p.rail)*125}))
 .sort((a,b)=>a.s-b.s));
const easeRoute=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function district(car,s){
 const list=waypoints[+car];let lo=0,hi=list.length-1;
 while(lo+1<hi){const mid=(lo+hi)>>1;if(list[mid].s>s)hi=mid;else lo=mid}
 const a=list[lo],b=list[hi],gap=b.s-a.s,t=(s-a.s)/gap;
 const blend=easeRoute(.5+(t-.5)*Math.max(1.7,gap/(car?32:29))),u=easeRoute(t);
 const R={a,b,blend,near:blend<.5?a:b,index:blend<.5?lo:hi};
 for(const k of ['relief','trees','homes','fields','city','works','river','curves'])R[k]=a[k]+(b[k]-a[k])*u;
 return R
}
// Integrate the heading by metre once. Both cameras query the same smooth, non-repeating axis.
const routeAxes=[0,1].map(car=>{
 const last=car?3960:6500,out=new Float32Array(last+1602);
 let x=0,m=0,heading=0;
 const tunnels=car?tunnelEpisodes.road:tunnelEpisodes.rail;
 for(let z=-460;z<=last+1140;z++){
   const r=district(car,z),t=z+(car?31:0);
   let a=(.18*Math.sin(.0127*t+.53)+.123*Math.cos(.0231*t-.27)+.11*Math.sin(.0042*t+2.4));
   if(car)a+=.16*Math.sin(.032*t+1.3*Math.cos(t*.009))+.045*Math.cos(.055*t);
   const inCut=tunnels.some(([l,h])=>z>=l-22&&z<=h+18);
   const want=a*r.curves*(inCut?.24:1);
   m+=(want-m)*(car?.075:.045);
   heading+=(m-heading)*.11;
   out[z+460]=x+=heading
 }
 return out
});
function travelAxis(s,car){
 const path=routeAxes[+car],z=Math.max(0,Math.min(path.length-2,s+460)),i=Math.floor(z);
 return path[i]+(z-i)*(path[i+1]-path[i])
}

// A projection centre is fixed to each location. The observer's displacement, direction,
// focal length and height come from the same camera as the moving road or railway.
const highViews = new Set('f5-1 f5-3 f5-5 f7-3 wu0 f7-1 d8-3 ye2 b6-2 f7-0 z1-1 i0 yyz0 lyc5 dg4 g2-2 f4-2 ct1 shidu-rail f7-6'.split(' '));
function regionalImages(){
 const cache=new Map(), maxImages=10;
 function fetchImage(src){
   let im=cache.get(src);
   if(!im){
     im=new Image(); im.decoding='async';
     im.onload=im.onerror=()=>window.dispatchEvent(new Event('sceneReady'));
     im.src=src;
   }else cache.delete(src);
   cache.set(src,im);
   if(cache.size>maxImages)cache.delete(cache.keys().next().value);
   return im.complete&&im.naturalWidth?im:null
 }
 // Compensate for different capture heights. Preserve the photo's aspect ratio, including
 // on phones. Feather high-angle coverage into a distant sky when the frame has no sky.
 const buffers=new WeakMap();
 function preparePhoto(im,p){
   if(buffers.has(im))return buffers.get(im);
   const w=im.naturalWidth,h=im.naturalHeight;
   const thumb=document.createElement('canvas');thumb.width=thumb.height=1;
   const c=thumb.getContext('2d',{willReadFrequently:true});
   c.drawImage(im,0,h*Math.max(.01,p.horizon-.2),w,h*.33,0,0,1,1);
   const [red,green,blue]=c.getImageData(0,0,1,1).data;
   const luma=(red+green+blue)/3;
   const light=[red,green,blue].map(v=>.98+clamp((luma-116)*.0015+(v-luma)*.0028,-.17,.15));
   let asset=im;
   if(highViews.has(p.key)){
     asset=document.createElement('canvas');asset.width=w;asset.height=h;
     const ctx=asset.getContext('2d');ctx.drawImage(im,0,0);
     const fade=ctx.createLinearGradient(0,0,0,h*.22);
     fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
     ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,0,w,h)
   }
   const value={asset,light};buffers.set(im,value);return value
 }
 function backdrop(g,w,h,car,s,line,yaw,scale=1,camera=null){
   const D=district(car,s),r=waypoints[+car];
   const sky=fetchImage('skies.webp');
   const a=hasPhotos&&fetchImage(D.a.photo),b=hasPhotos&&fetchImage(D.b.photo);
   if(hasPhotos){
     if(r[D.index+2])fetchImage(r[D.index+2].photo);
     if(r[D.index+1])fetchImage(r[D.index+1].photo)
   }
   const tint=g.createLinearGradient(0,0,0,h);
   tint.addColorStop(0,'#8caeca');tint.addColorStop(.52,'#e5dec1');tint.addColorStop(1,'#566540');
   g.fillStyle=tint;g.fillRect(0,0,w,h);
   function paint(p,opacity,ref){
     if(!opacity||!ref&&!sky)return;
     const real=!!ref,im=real?ref.asset:sky;
     const sw=real?im.width:im.width/2-6,sh=real?im.height:im.height/2-6;
     const top=real?0:3+(p.sky>>1)*im.height/2,left=real?0:3+p.sky%2*im.width/2;
     const high=real&&highViews.has(p.key);
     const v=real?p.horizon:.825;
     const base=travelAxis(p.s,car),dx=(camera?camera[0]:travelAxis(s,car))-base;
     const dz=(camera?camera[2]:s)-p.s,eyeY=camera?camera[1]:2.4;
     const depth=(real?870-270*p.relief:3200);
     const yaw0=Math.atan((travelAxis(p.s+20,car)-travelAxis(p.s-20,car))/40);
     const fwd=dz*Math.cos(yaw0)+dx*Math.sin(yaw0),across=dx*Math.cos(yaw0)-dz*Math.sin(yaw0);
     const z=depth/(depth-clamp(fwd,-220,225));
     const side=Math.sin(yaw-yaw0);
     // Keep a little side room to pan, without cropping the whole formation out of view.
     const anchor=line+h*(real?.085:.025)+h*(eyeY-3)*.62/depth;
     const mag=Math.max(w*(real?1.14:1.17)/sw,(high?Math.max(h*.25,anchor-h*.2):Math.max(h*.28,anchor)*1.03)/(v*sh));
     const k=Math.max(mag*clamp(1.075*z*Math.max(.86,scale),.85,1.74),w*1.012/sw,high?0:anchor/(v*sh));
     const dw=sw*k,dh=sh*k,off=(dw-w)*.5;
     const shift=Math.tanh(((side*.45+across*z/depth)*w)/Math.max(1,off))*off;
     g.globalAlpha=opacity;g.drawImage(im,left,top,sw,sh,-off-shift,anchor-dh*v,dw,dh);g.globalAlpha=1
   }
   const A=a?preparePhoto(a,D.a):null,B=b?preparePhoto(b,D.b):null;
   const blend=!A?1:!B?0:D.blend;
   paint(D.a,1,null);if(D.a.sky!==D.b.sky)paint(D.b,D.blend,null);
   if(A&&blend<1)paint(D.a,1,A);
   if(B&&blend>0)paint(D.b,blend,B);
   const fog=g.createLinearGradient(0,line-.085*h,0,line+h*.19);
   fog.addColorStop(0,'#ede8d600');fog.addColorStop(.38,'#eee0cd27');fog.addColorStop(1,'#c7c4a644');
   g.fillStyle=fog;g.fillRect(0,0,w,h);
   D.light=[0,1,2].map(i=>mix(A?.light[i]??1,B?.light[i]??1,blend));
   D.visible=A||B?blend<.5?D.a:D.b:null;
   return D
 }
 return {backdrop,fetchImage}
}
const regionArt=regionalImages();
function skyBackdrop(canvas,car,s,heading,elevation,focus,eye){
 const layer=document.getElementById('rangeSky'),w=canvas.clientWidth,h=canvas.clientHeight;
 if(!layer||!w||!h)return;
 const res=Math.min(devicePixelRatio,1920/w,1340/h),W=Math.round(w*res),H=Math.round(h*res);
 if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
 return regionArt.backdrop(layer.getContext('2d'),W,H,car,s,H/2+Math.tan(elevation)*focus*res,heading,focus/(h*1.05),eye)
}
