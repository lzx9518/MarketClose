const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const p=await browser.newPage({viewport:{width:1280,height:850}})
 const errors=[],calls=[]
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>localStorage.setItem('caijian-engine','local'))
 await p.route(/\/api\/(generate|image|lesson|stocks)/,r=>{calls.push(r.request().url());return r.abort()})
 const go=h=>p.goto('http://127.0.0.1:4387/#'+h)
 const click=k=>p.locator('[data-act="'+k+'"]:visible').first().click()
 const check=async selector=>{
  await p.waitForFunction(q=>document.querySelector(q)||document.querySelector('#error')?.textContent,selector)
  assert.equal(await p.locator('#error').textContent(),'')
 }
 try{
 for(const [route,k] of [['sina',5],['podcast',7]]){
  await go(route)
  await p.waitForSelector('[data-act="go-story:0"]')
  await click('go-story:0')
  await p.waitForSelector('#vFacts')
  assert.match(await p.inputValue('#vSource'),/新浪财经/)
  assert.ok((await p.inputValue('#vFacts')).length>9)
  assert.equal(await p.evaluate(()=>job.plan.visual.k),k)
  console.log(route,await p.innerText('#ruleResult'))
  await click('go-local')
  assert.ok(await p.evaluate(()=>!s.sample&&s.url&&s.originalFacts))
 }
 if(fs.existsSync('.local-refs/image24.png')){
  await go('scan')
  await p.setInputFiles('#snap','.local-refs/image24.png')
  await p.waitForSelector('#vFacts')
  const rows=(await p.inputValue('#vFacts')).split('\n')
  assert.equal(rows.length,6)
  await click('go-local')
  assert.ok(await p.evaluate(()=>s.scan&&s.visual.k===6))
 }
 await go('market')
 await check('[data-act="makeMarket"]:enabled')
 await p.fill('#quoteDay','2026-08-19')
 await p.locator('#quoteDay').blur()
 await check('[data-act="makeMarket"]:enabled')
 const values=await p.innerText('#quoteRows')
 console.log(values)
 for(const value of ['3894.42','13890.15','3473.49'])assert.ok(values.includes(value))
 await click('makeMarket')
 assert.equal(await p.evaluate(()=>s.quotes?.length),3)
 assert.deepEqual(await p.evaluate(()=>validate(s)),[])
 assert.deepEqual(calls,[])
 assert.deepEqual(errors,[])
 }catch(e){console.error(errors,await p.locator('dialog').innerText().catch(()=>''));throw e}
 finally{await browser.close()}
})()
