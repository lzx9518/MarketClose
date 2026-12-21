const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:1280,height:850},acceptDownloads:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.setDefaultTimeout(6500)
 const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click()
 const shot=async name=>{if(process.env.CJ_SCREEN)await p.screenshot({path:process.env.CJ_SCREEN+'/'+name+'.png'})}
 let generation=0,fail=0
 const solar=fs.existsSync('.local-refs/solar.json')?require('../.local-refs/solar.json'):{title:'光伏产业链图谱',k:0,topic:'光伏',source:'测试资料',date:'2026-12-18',facts:require('../web/recipes').fromBrief(0).facts}
 try{
 await p.route('**/api/**',async r=>{
  const endpoint=r.request().url().split('/api/')[1]
  let json
  switch(endpoint){
   case 'config':json={studio:true,sinaMac:true,textModel:'mock',imageModel:'mock',ocr:true};break
   case 'concepts':json={list:[{name:'光伏概念',change:'2.30'}]};break
   case 'stocks':json=solar;break
   case 'sina/open':json={opened:true};break
   case 'lesson':json={scene:1,topic:'基金净值',date:'2026-12-19',source:'测试',facts:'定义｜基础知识\n含义｜净资产\n举例｜按份额计算\n风险｜会有波动'};break
   case 'sina/news':json={date:'2026-12-19',list:[{headline:'测试新闻素材',url:'https://finance.sina.cn/2026-12-19/detail-example.d.html'}]};break
   case 'sina/story':json={topic:'测试新闻素材',date:'2026-12-19',source:'新浪财经',facts:'测试新闻要点。\n这是一条已确认的测试信息。'};break
   case 'generate':json={title:'测试',body:r.request().postDataJSON().facts,engine:'测试文案'};break
   case 'image':
    generation++
    if(fail===generation)return r.fulfill({status:400,json:{error:'测试 429'}})
    json={model:'mock',type:'image/png',data:await p.evaluate(()=>{const c=document.createElement('canvas');c.width=90;c.height=160;return c.toDataURL().split(',')[1]})};break
   case 'scan/3':return r.continue()
   default:return r.abort()
  }
  await r.fulfill({json})
 })
 await p.goto('http://127.0.0.1:4387/')
 await click('go-type:0');await p.fill('#sector','光伏');await shot('stock')
 await click('go-search')
 assert.equal(await p.inputValue('#vFacts'),solar.facts)
 assert.ok(await p.isDisabled('[data-act="go-ai"]'));await p.check('#verified');await shot('confirm')
 await click('go-ai');await p.waitForSelector('#art');assert.equal(generation,1);await shot('result')
 await click('new');await click('go-type:1');await p.fill('#sector','基金净值');await click('go-search')
 fail=3;await click('go-ai');await p.waitForSelector('#art')
 assert.match(await p.innerText('#productionNote'),/429/);assert.equal(generation,3)
 assert.equal(await p.evaluate(()=>Object.keys(s.art).length),1)
 await click('new');await click('go-type:2');await click('go-story:0');await click('go-local')
 await click('review');await p.check('#ok');const download=p.waitForEvent('download');await click('export');assert.match((await download).suggestedFilename(),/zip$/)
 await click('new');await click('go-type:3')
 if(fs.existsSync('.local-refs/image24.png')){
  await p.setInputFiles('#snap','.local-refs/image24.png')
  assert.equal((await p.inputValue('#vFacts')).split('\n').length,6)
 }else await click('go-example')
 await click('go-local')
 await click('new');await click('go-type:4');await click('go-story:0');await click('go-ai');await p.waitForSelector('#art')
 assert.equal(generation,5)
 await click('movie')
 const size=8000*2*6,buf=Buffer.alloc(44+size)
 buf.write('RIFF');buf.writeUInt32LE(size+36,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(8000,24);buf.writeUInt32LE(16000,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(size,40)
 for(let i=0;i<size/2;i++)buf.writeInt16LE(Math.round(1000*Math.sin(i*.2)),44+i*2)
 await p.setInputFiles('#song',{name:'sample.wav',mimeType:'audio/wav',buffer:buf})
 await p.check('#movieOK');await p.click('#record');await p.waitForSelector('#movieOut video',{timeout:12000})
 assert.match(await p.innerText('#movieState'),/2.0 秒/);console.log('video',await p.innerText('#movieOut'))
 await click('close')
 await click('new')
 for(const width of [1440,768,390]){
  await p.setViewportSize({width,height:900})
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await click('go-type:0');await click('go-example')
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await click('go-back');await click('go-back')
 }
 assert.deepEqual(errors,[])
 console.log('all five flows passed')
 }catch(e){console.log((await p.innerText('body')).slice(-600));throw e}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
