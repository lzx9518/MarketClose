const {test}=require('node:test'),assert=require('node:assert/strict')
const {create,validate,draft,samples}=require('../web/core')
const {generate,parseFeed,article}=require('../server')
const item=samples[0]
for(const s of samples)test('模板 '+s.topic,()=>{
 for(let v=0;v<2;v++)assert.deepEqual(validate({...s,...draft(s,v)}),[])
})
test('未知数字、交换、风险和乱码触发拦截',()=>{
 for(const body of ['+9.99%','上证指数 +2.13%','保证收益','疑似�'])assert.ok(validate({...create(item),body}).length)
})
test('模型工具选择、修订、核验通过',async()=>{
 let n=0
 const result=await generate(item,async({observations})=>{
  n++
  if(n===1)return {action:'lookup'}
  if(n===2){assert.equal(observations[0].rows.length,4);return {action:'draft',title:'简报',body:'涨幅 +9.99%'}}
  assert.equal(observations[1].tool,'revise')
  return {action:'draft',...draft(item)}
 })
 assert.equal(result.trace.length,3)
})
test('两次错误、循环查询、缺失依据时停止',async()=>{
 await assert.rejects(()=>generate(item,async()=>({action:'draft',title:'简报',body:'9.99%'})),/拦截/)
 await assert.rejects(()=>generate(item,async()=>({action:'lookup'})),/重复/)
 await assert.rejects(()=>generate(item,async()=>({action:'clarify',reason:'缺日期'})),/缺日期/)
})
test('采集结果去重，排除其他网站',()=>{
 const tag='<a href="./202601/t20260101_123.html" title="示例">'
 assert.equal(parseFeed(tag+tag+'<a href="https://example.com" title="x">').length,1)
 assert.throws(()=>article(''))
})
test('回放使用同一套校验逻辑',async()=>{
 const d=await require('../web/core').replay()
 assert.ok(d.sample)
 assert.match(d.trace.join(' '),/退回修订/)
 assert.deepEqual(validate(d),[])
})
test('DeepSeek 只读取 JSON 消息，不泄露错误响应',async()=>{
 const {callDeepSeek,textModel}=require('../editor')
 const key=process.env.DEEPSEEK_API_KEY
 try{
  process.env.DEEPSEEK_API_KEY='test-key'
  const result=await generate(item,ctx=>callDeepSeek(ctx,async(url,request)=>{
   assert.equal(url,'https://api.deepseek.com/chat/completions')
   assert.equal(request.headers.Authorization,'Bearer test-key')
   const body=JSON.parse(request.body)
   assert.equal(JSON.parse(body.messages[1].content).item.facts,item.facts)
   assert.match(body.messages[0].content,/股票/)
   assert.equal(body.response_format.type,'json_object')
   return Response.json({choices:[{message:{content:JSON.stringify({action:'draft',...draft(item),reason:''})}}]})
  }))
  assert.equal(result.engine,'DeepSeek · '+textModel)
  await assert.rejects(()=>callDeepSeek({item,observations:[]},async()=>new Response('private',{status:429})),/额度/)
  await assert.rejects(()=>callDeepSeek({item,observations:[]},async()=>Response.json({})),/没有返回内容/)
 }finally{if(key===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=key}
})
test('只识别系统已开启的回环代理',()=>{
 const {localProxy}=require('../network')
 const settings='  HTTPSEnable : 1\n  HTTPSProxy : 127.0.0.1\n  HTTPSPort : 7897'
 assert.equal(localProxy(settings),'http://127.0.0.1:7897')
 assert.equal(localProxy(settings.replace('127.0.0.1','external.example')),null)
 assert.equal(localProxy(settings.replace('Enable : 1','Enable : 0')),null)
})
const {briefs,fromBrief,checkBrief,imagePrompt,pageCount}=require('../web/recipes.js')
for(const [k,[label]] of briefs.entries())test(label+' · 本地和提示词共用资料',()=>{
 const draft=fromBrief(k)
 assert.deepEqual(validate(draft),[])
 for(let i=0;i<pageCount(draft);i++){
  const prompt=imagePrompt(draft,i)
  assert.ok(prompt.includes(draft.facts.split('\n')[i]))
  assert.match(prompt,/9:16/)
  assert.match(prompt,/以上仅为信息整理，不作为投资建议。/)
 }
})
test('人工录入需确认，拒绝重复代码、错配和未知代码',()=>{
 const d=fromBrief(3);d.sample=false
 assert.match(checkBrief(d).join(),/上市状态/)
 d.visual.verified=true
 assert.deepEqual(checkBrief(d),[])
 d.body='示例影像 HK00003'
 assert.match(checkBrief(d).join(),/不匹配/)
 d.facts+='\n另一家公司 HK00003'
 assert.match(checkBrief(d).join(),/重复/)
 d.facts+='\n代码错误 US1234'
 assert.match(checkBrief(d).join(),/格式/)
})
test('拒绝缺页理财图和没有日期的日历',()=>{
 for(const k of [4,6])assert.ok(checkBrief({...fromBrief(k),facts:'一行信息'}).length)
})
test('OpenAI 生图只发送选定页，输出竖版 4K，模拟接口',async()=>{
 const {generateImage}=require('../openai-image')
 const r=await generateImage(imagePrompt(fromBrief(4),1),async(url,opt)=>{
  assert.equal(url,'https://api.openai.com/v1/images/generations')
  const b=JSON.parse(opt.body)
  assert.equal(b.size,'2160x3840')
  assert.equal(b.n,1)
  assert.doesNotMatch(b.prompt,/定义｜/)
  assert.match(b.prompt,/原理｜/)
  return Response.json({data:[{b64_json:'iVBORw0KGgo='}]})
 },'fake')
 assert.equal(r.type,'image/png')
})
test('429 根据细分原因提示，不重试，不回显原始消息',async()=>{
 const {generateImage,explain429}=require('../openai-image')
 assert.match(explain429('credit_balance_exhausted'),/余额/)
 assert.match(explain429('project_spend_limit_exceeded'),/项目/)
 assert.match(explain429('rate_limit_exceeded'),/速率/)
 let calls=0
 await assert.rejects(generateImage('测试',async()=>{
  calls++
  return Response.json({error:{code:'insufficient_quota',message:'private'}},{status:429})
 },'fake'),e=>/额度|配额/.test(e.message)&&!e.message.includes('private'))
 assert.equal(calls,1)
})
const {assemble,symbol,concepts,parseQuotes}=require('../stocks')
test('概念去重和股票市场代码校验',()=>{
 const list=concepts('var data = '+JSON.stringify({gn_a:'gn_a,光伏,30,1,0,2.5,32,99',gn_b:'gn_b,风电,12,1,0,3.8,11,123',gn_bad:'gn_bad,空值,0,0,0,0,0,0'}))
 assert.deepEqual(list.map(x=>x.name),['风电','光伏'])
 assert.equal(list[1].change,'2.50')
 assert.equal(symbol('SZ000001'),'sz000001')
 assert.equal(symbol('HK00700'),'rt_hk00700')
 for(const code of ['SH000001','SZ399001','SH510050','HK00000','US12345','SH600000&foo'])assert.equal(symbol(code),undefined)
 const hk='var hq_str_rt_hk00700="'+['TEST','示例',1,1,1,1,4,...Array(10).fill(1),'2026/01/04'].join(',')+'";'
 assert.equal(parseQuotes(hk).get('HK00700').name,'示例')
})
test('排除过期、名称错配、重复与无行情候选，三类图共用核对流程',()=>{
 const date='2026-01-04',rows=['甲公司','乙公司','丙公司','错名','旧记录','无数据'].map((name,i)=>({name,group:['上游','中游','下游'][i]||'中游',code:'SH60000'+i,tag:'组件'}))
 const table=new Map(rows.slice(0,5).map(r=>[r.code,{name:r.name,date}]))
 table.set('SH000001',{date})
 table.get(rows[3].code).name='别的公司'
 table.get(rows[4].code).date='2025-09-01'
 for(const k of [0,1,2]){
  const data=assemble('光伏',k,{definition:'概念定义',items:[...rows,rows[1]]},table,null,date)
  assert.equal(data.evidence.items.length,3)
  assert.doesNotMatch(data.facts,/错名|旧记录|无数据/)
  assert.equal(data.facts.split('乙公司').length,2)
  if(k===2)assert.ok(data.facts.startsWith('概念定义'))
 }
 assert.throws(()=>assemble('光伏',0,{items:rows.slice(1)},table,null,date),/上游/)
})
const sina=require('../sina')
const {sourceBrief}=require('../web/recipes')
test('新浪榜单去重，移除分享参数，拒绝非新浪地址',()=>{
 const url='https://finance.sina.com.cn/test/2026-01-07/doc-example.shtml'
 const list=sina.rank('var channel_='+JSON.stringify({data:[{url,title:'选题'},{url:url+'?from=share',title:'重复'},{url:'https://example.org',title:'其他'}]})+';')
 assert.equal(list.length,1)
 assert.equal(list[0].url,url)
 assert.throws(()=>sina.link('https://finance.sina.cn.example.org/test/2026-01-07/doc-example.shtml'))
 assert.throws(()=>sina.link(url.replace('01-07','02-31')))
})
test('网页与移动版文章提取正文，排除页尾推荐',async()=>{
 const text='交流会的详细活动安排已在官网公布。'
 for(const part of ['<section class="art_pic_card art_content">','<div id="artibody">']){
  const d=await sina.story('https://finance.sina.cn/tech/2026-01-07/detail-example.d.html?vt=4',async()=>'<h1>活动消息</h1>'+part+'<p>'+text+'</p>责任编辑<p>另一篇不相关的信息与推荐</p>')
  assert.equal(d.facts,text)
  assert.equal(d.date,'2026-01-07')
  assert.equal(d.sample,false)
 }
})
test('截图按日期合并事件，换行不拆开中文，竖版保留全部日期',()=>{
 const data=['财经事件','2026-01-05 周一','活动甲；','活动乙','2026-01-06 周二','此处是一条超过原来日历单行限制的消息，换行处需要拼','接正确。'].map((t,y)=>({t,y}))
 const d=sina.prepareScan(data,3)
 assert.equal(d.date,'2026-01-05')
 assert.match(d.facts,/活动甲；活动乙\n2026-01-06周二 .+拼接正确/)
 const brief=sourceBrief(create(d))
 assert.equal(brief.facts,d.facts)
 assert.deepEqual(validate(brief),[])
 assert.throws(()=>sina.prepareScan([],3))
})
test('新闻排版选择整句，保留原始摘录供核对',()=>{
 const facts='长'.repeat(110)+'。\n第二条完整的新闻。'
 const d=sourceBrief({...samples[2],sample:false,title:'活动消息',facts})
 assert.equal(d.originalFacts,facts)
 assert.equal(d.facts,'第二条完整的新闻。')
})
test('日线取相邻交易日，拒绝未收盘、日期错位或缺少前日数据',async()=>{
 const today=new Date('2026-01-07T14:00:00+08:00')
 const rows=[{day:'2026-01-05',close:100},{day:'2026-01-06',close:98},{day:'2026-01-07',close:101}]
 const load=async()=>JSON.stringify(rows)
 const d=await sina.market('',load,today)
 assert.equal(d.date,'2026-01-06')
 assert.equal(d.quotes[0].change,'-2.00%')
 assert.deepEqual(validate(create(d)),[])
 await assert.rejects(sina.market('2026-01-07',load,today))
 await assert.rejects(sina.market('2026-01-05',load,today))
 await assert.rejects(sina.market('',async url=>JSON.stringify(url.includes('sh000001')?[{day:'2026-01-02',close:99},rows[0]]:rows),today),/未对齐/)
})
