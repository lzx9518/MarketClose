const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:920}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6500)
  const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click()
  const file=process.env.STOCK_FIXTURE
  const plan=file?JSON.parse(fs.readFileSync(file,'utf8')):{title:'光伏产业链图谱',topic:'光伏',k:0,date:'2026-01-05',facts:require('../web/recipes').fromBrief(0).facts,source:'测试资料',evidence:{items:[],topic:'光伏'}}
  await p.route('**/api/stocks',r=>r.fulfill({json:plan}))
  await p.route('**/api/generate',r=>r.abort())
  await p.route('**/api/image',r=>r.fulfill({status:400,json:{error:'OpenAI 429 · 项目消费达到上限，请查看项目限额'}}))
  await p.goto('http://127.0.0.1:4387/#stocks')
  await p.fill('#sector','光伏')
  await p.screenshot({path:'/private/tmp/caijian-stock-input.png'})
  await click('buildStock')
  assert.equal(await p.inputValue('#vFacts'),plan.facts)
  await p.waitForSelector('#proofPic')
  assert.ok(await p.isDisabled('[data-act=commitArt]'))
  await p.screenshot({path:'/private/tmp/caijian-stock-proof.png'})
  if(file){
   const images=await p.evaluate(async()=>{
    await document.fonts.ready
    const c=document.createElement('canvas'),small=document.createElement('canvas')
    paintVertical(c,brief,0,2)
    small.width=675;small.height=1200
    small.getContext('2d').drawImage(c,0,0,675,1200)
    return [c,small].map(pic=>pic.toDataURL().split(',')[1])
   })
   for(const [i,b] of images.entries())fs.writeFileSync(i?'../outputs/光伏产业链图谱-预览.png':'../outputs/光伏产业链图谱-本地4K.png',Buffer.from(b,'base64'))
  }
  await p.check('#verified')
  await click('commitArt')
  await click('media')
  if(await p.locator('[data-act=openai]').count()){
   await click('openai');await p.waitForSelector('#billLinks:visible');assert.match(await p.innerText('#error'),/项目/)
  }
  await click('close')
  await p.setViewportSize({width:390,height:840})
  await click('menu');await click('stocks')
  await click('stockMode:1');await click('sector:0')
  assert.equal(await p.inputValue('#sector'),'人形机器人')
  assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1))
  if(file){
   await p.goto('http://127.0.0.1:4387/#solar')
   await p.waitForFunction(()=>document.querySelector('.comparison img')?.naturalWidth===2160)
   assert.equal(await p.evaluate(()=>document.getElementById('solarLocal').height),3840)
   await click('reuseSolar')
   assert.equal(await p.inputValue('#vFacts'),plan.facts)
  }
  assert.deepEqual(errors,[])
  console.log('股票选题、来源、确认、4K 排版、429 错误提示和移动端通过')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
