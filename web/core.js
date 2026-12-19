const scenes=['股票可视化','理财科普','热点新闻','财经日历','新闻播客']
const english=['MARKET CLOSE','MONEY NOTES','DAILY BRIEF','CALENDAR','AUDIO BRIEF']
const phrasing=[
 ['从收盘数据看，','你会先看指数涨跌，还是先看成交额？'],
 ['先分清这几个概念。','下次看到这个词，你会先核对哪一项？'],
 ['这条消息里，有这些值得关注的信息。','阅读原文时，记得核对数据对应的时间和范围。'],
 ['把日程按时间排好，方便逐项对照。','具体时间请以主办方公告为准。'],
 ['欢迎收听本期财经简报。','以上是本期内容，感谢收听。']
]
const samples=[
 ['三大指数收盘速览','上证指数 +1.28%\n深证成指 +1.56%\n创业板指 +2.13%\n两市成交额 1.62万亿元','行情演示表'],
 ['读懂基金净值','单位净值是每份基金对应的净资产价值\n累计净值通常在单位净值基础上加回历史分红\n比较时需要留意分红和份额折算','投教练习稿'],
 ['城市消费季启动','海湾市公布消费季日程\n书店、影院和夜市将参与活动\n活动范围以主办方公告为准','虚构新闻稿'],
 ['本周财经日历','周一 09:30 行业交流会\n周三 10:00 消费数据说明会\n周五 15:00 企业业绩会','日程演示表'],
 ['午间商业观察','海湾书店试行夜间营业\n试点门店将延长营业至晚间十点\n门店计划收集读者反馈','虚构播客素材']
].map(([topic,facts,source],scene)=>({scene,topic,facts,source,sample:true,date:'2026-06-12'}))
const lines=s=>s.facts.split(/\n+/).map(t=>t.trim()).filter(Boolean)
const numbers=s=>[...s.normalize('NFKC').matchAll(/[+\-−]?\d+(?:,\d{3})*(?:\.\d+)?(?:%|万亿元|亿元|万元|元|亿|万|点|倍|年|月|日|家|份|个)?/g)].map(x=>x[0].replaceAll(',','').replace('−','-'))
function draft(s,v=0){
 const l=lines(s), [intro,end]=phrasing[s.scene]
 const title=v?['收盘观察','概念笔记','消息速读','日程提醒','声音简报'][s.scene]+'｜'+s.topic:s.topic
 const details=l.map(t=>t.replace(/[。；]$/,'')).join('。\n')+'。'
 let body=(v?'':intro+'\n\n')+details+'\n\n'+(v?'资料整理自'+s.source+'。':end)
 if(s.quotes){
  body=s.date+' 收盘\n\n'+s.quotes.map(q=>q.name+' '+q.change+'，报 '+q.close+'点').join('\n')+'\n\n资料来源 · '+s.source
 }
 if(s.scene===0&&s.facts===samples[0].facts){
 const [a,b,c,total]=l
 body=(v?'收盘后，先看成交额。'+total+'。':'三大指数集体收涨，创业板指涨幅居首。')+'\n\n'+[a,b,c].join('\n')+'\n\n'+(v?'三大指数中，创业板指涨幅最大。':total+'。你最关注哪个指数的表现？')
 }
 return {title,body,engine:'本地模板',v}
}
function validate(s){
 const text=s.title+'\n'+s.body
 const basis=s.topic+'\n'+s.facts+'\n'+s.source+'\n'+s.date
 const allow=new Set(numbers(basis)),extra=[...new Set(numbers(text).filter(n=>!allow.has(n)))]
 const mismatches=[]
 for(const l of lines(s)){
  const m=l.match(/^([\u4e00-\u9fffA-Za-z]{2,})\s+([+-]?\d+(?:\.\d+)?%)/)
  if(m)for(const line of text.split(/[\n，。；、]/)){
   if(line.includes(m[1])&&numbers(line).some(n=>n.endsWith('%')&&n!==m[2]))mismatches.push(m[1])
  }
 }
 const errors=[]
 if(s.quotes)for(const q of s.quotes){
  const row=s.body.split('\n').find(l=>l.includes(q.name))
  if(!row||!numbers(row).includes(q.change)||!numbers(row).includes(q.close+'点'))errors.push('请核对 '+q.name+' 的点位及涨跌幅')
 }
 if(!s.title.trim()||!s.body.trim())errors.push('标题和正文不能为空')
 if(extra.length)errors.push('素材中未找到 '+extra.join('、'))
 if(mismatches.length)errors.push('请核对涨跌幅 · '+[...new Set(mismatches)].join('、'))
 if(/稳赚|必涨|保本保收益|保证收益|零风险|建议买入|强烈推荐|涨停预定|翻倍首选|闭眼买/.test(text+s.facts))errors.push('含收益承诺或交易引导，请修改')
 if(/[\uFFFD\u0000-\u0008]|\?{3}|□{2}/.test(text+s.facts))errors.push('发现疑似乱码')
 if(s.visual)errors.push(...(typeof module!=='undefined'?require('./recipes.js').checkBrief:checkBrief)(s))
 return errors
}
function create(s){return {...s,...draft(s),id:crypto.randomUUID(),theme:0,approved:false,time:Date.now()}}
// Bounded agent loop. The model can inspect source data, request editorial input or submit a draft.
async function runEditor(item,call,engine){
 const trail=[],observations=[]
 let corrected=false
 for(let i=0;i<4;i++){
  const a=await call({item,observations})
  if(a.action==='clarify')throw Error('需要补充素材 · '+String(a.reason||'请核对原文').slice(0,120))
  if(a.action==='lookup'){
   if(observations.some(x=>x.tool==='lookup'))throw Error('重复核对仍缺少依据，请补充素材。')
   const rows=item.facts.split('\n').map((line,index)=>({line:index+1,numbers:numbers(line)}))
   observations.push({tool:'lookup',rows});trail.push('模型请求逐行核对数字 · 返回 '+rows.length+' 行');continue
  }
  if(a.action!=='draft'||typeof a.title!=='string'||typeof a.body!=='string')throw Error('工作流输出缺少稿件字段')
  const result={title:a.title.trim(),body:a.body.trim(),engine,trace:trail}
  const problems=validate({...item,...result})
  if(result.title.length>36||result.body.length>1800||/[\r\n]/.test(result.title))problems.push('标题限一行 36 字，正文限 1800 字')
  if(!problems.length){trail.push('规则检查通过，转人工终审');return result}
  if(corrected)throw Error('修订后仍有问题，已拦截 · '+problems.join('，'))
  corrected=true;trail.push('退回修订 · '+problems.join('，'));observations.push({tool:'revise',problems,previous:a})
 }
 throw Error('达到调用上限，请人工核对资料。')
}

// Exercise the same decision loop with reproducible fixtures. No inference or network.
async function replay(){
 const sample=samples[0]
 const corrected=draft(sample)
 const actions=[{action:'lookup'},{action:'draft',title:corrected.title,body:corrected.body.replace('+1.28%','+9.99%')},{action:'draft',...corrected}]
 const output=await runEditor(sample,async()=>actions.shift(),'Agent 回放（模拟输出）')
 output.trace.unshift('仅演示 · 由预设样本提供模型动作，实际执行检查和拦截。')
 output.trace.splice(-1,0,'修订稿将 +9.99% 恢复为素材中的 +1.28%')
 return {...create(sample),...output}
}
if(typeof module!=='undefined')module.exports={runEditor,replay,validate,create,samples,numbers,draft}
