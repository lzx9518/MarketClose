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
test('Dify HTTP 请求及响应字段（模拟服务）',async()=>{
 const previous=global.fetch,key=process.env.DIFY_API_KEY
 try{
  process.env.DIFY_API_KEY='test-key'
  global.fetch=async(url,request)=>{
   assert.equal(url.pathname,'/v1/workflows/run')
   const body=JSON.parse(request.body)
   assert.equal(JSON.parse(body.inputs.payload).item.facts,item.facts)
   assert.equal(body.response_mode,'blocking')
   return Response.json({data:{status:'succeeded',outputs:{result:JSON.stringify({action:'draft',...draft(item)})}}})
  }
  assert.equal((await generate(item)).engine,'Dify 工作流')
 }finally{
  global.fetch=previous
  if(key===undefined)delete process.env.DIFY_API_KEY;else process.env.DIFY_API_KEY=key
 }
})
