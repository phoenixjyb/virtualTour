const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const [url,root]=process.argv.slice(2);
async function test(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({viewport:{width:1920,height:1080}});
   page.setDefaultTimeout(18000);
   const errors=[],loads=[];
   page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   page.on('request',r=>{if(r.url().includes('/_sections/m')&&!r.url().endsWith('manifest'))loads.push(r.url())});
   const local=()=>page.waitForFunction(()=>!document.querySelector('#splats').hidden);
   const modal=async()=>{await page.locator('#about').click();await page.locator('#addSegment').waitFor()};
   await page.goto(url+'/?journey=rail&autoplay=0&quality=low&library=1');
   await modal();await page.locator('#serverSegment').click();await local();
   await page.keyboard.press('Space');
   assert.equal(await page.evaluate(()=>localPlayer.entries.length),3);
   assert.equal(await page.evaluate(()=>localPlayer.info.count),3);
   assert.equal(loads.length,1);
   const seek=async k=>page.evaluate(k=>{
     play(false);t=leg*stationToChapter(k,stops);dirty=true;
   },k);
   await seek(73.61);await page.waitForFunction(()=>localPlayer.selected===1);await local();
   await seek(74);await page.waitForFunction(()=>document.querySelector('#splats').hidden);
   await modal();await page.locator('#sectionChoice').selectOption('2');await page.locator('#playSegment').click();
   await local();assert.equal(await page.evaluate(()=>car),1);
   await modal();await page.locator('#forgetSegment').click();
   assert.equal(await page.evaluate(()=>localPlayer.entries.length),0);
   await page.locator('#segmentFiles').setInputFiles(['rail.json','rail.splat','road.json','road.splat'].map(s=>root+'/'+s));
   await local();assert.equal(await page.evaluate(()=>localPlayer.entries.length),2);
   const result=await page.evaluate(async()=>{
     play(false);
     const el=document.querySelector('#splats'),gl=el.getContext('webgl2');
     const begin=performance.now();
     for(let i=0;i<15;i++){
       await new Promise(requestAnimationFrame);localPlayer.draw(73.4+.01*i,0,.28,1)
     }
     if(gl)gl.finish();
     return {webgl:!!gl,width:el.width,height:el.height,frames:15,elapsedMs:Math.round(performance.now()-begin)}
   });
   console.log('SYNTHETIC_BROWSER',JSON.stringify(result));assert(result.webgl);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
