const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true})
 p.setDefaultTimeout(4800)
 await p.route(/\/api\/(generate|image|lesson|stocks)$/,r=>r.abort())
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 const act=async(k)=>p.locator('[data-act="'+k+'"]:visible').first().click()
 const shot=async(n)=>p.screenshot({path:'/private/tmp/caijian-doc/'+n+'.jpg'})
 await p.goto('http://127.0.0.1:4387/#editor')
 await p.waitForFunction(()=>online)
 await act('artwork');await act('stockExample');await shot('form')
 const facts=await p.inputValue('#vFacts')
 await p.fill('#vFacts',facts+'\n'+facts.split('\n')[0])
 assert.ok(await p.isDisabled('[data-act=commitArt]'))
 assert.match(await p.innerText('#issues'),/重复/)
 await p.fill('#vFacts',facts)
 await act('view:prompt')
 assert.match(await p.innerText('#promptText'),/以上仅为信息整理/)
 await act('view:refs')
 if(await p.evaluate(()=>hasRefs)){
  await p.waitForFunction(()=>document.querySelector('.examplePic')?.naturalWidth)
  await shot('references')
 }
 await act('view:local')
 for(let i=1;i<4;i++){
  await p.selectOption('#kind',String(i));assert.ok(await p.isEnabled('[data-act=commitArt]'))
 }
 await act('blank');await p.fill('#vTitle','名单');await p.fill('#vSource','样本');await p.fill('#vFacts','甲公司 HK01234')
 assert.ok(await p.isDisabled('[data-act=commitArt]'))
 await p.check('#verified')
 assert.ok(await p.isEnabled('[data-act=commitArt]'))
 await act('example')
 await act('commitArt')
 await act('media')
 await p.setInputFiles('#userImage',{name:'import.png',mimeType:'image/png',buffer:Buffer.from(await p.evaluate(()=>document.getElementById('art').toDataURL().split(',')[1]),'base64')})
 await p.waitForFunction(()=>!document.querySelector('dialog').open)
 await p.reload();await p.waitForFunction(()=>document.querySelector('#art').height===1920)
 await act('media');await act('restore')
 await act('artwork')
 for(let i of [2,3,4,1]){
  await act('scene:'+i);assert.ok(await p.isEnabled('[data-act=commitArt]'))
 }
 await act('commitArt');await act('slide:1');await shot('pages')
 await act('review');await p.check('#ok')
 const dl=p.waitForEvent('download',{timeout:25000});await act('export');await (await dl).saveAs('/private/tmp/caijian-doc/art.zip')
 await act('artwork')
 await p.setViewportSize({width:768,height:970});await shot('tablet')
 await p.setViewportSize({width:390,height:844});await shot('mobile')
 assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1))
 await p.setViewportSize({width:1280,height:850})
 await p.goto('file://'+path.resolve('财笺工作台.html')+'#editor')
 await act('artwork');await act('view:refs')
 if(process.env.SOP_DOCX){
  await p.setInputFiles('#refFile',process.env.SOP_DOCX)
  await p.waitForFunction(()=>document.querySelector('.examplePic')?.naturalWidth)
 }
 assert.deepEqual(errors,[]);console.log('Studio workflow passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
