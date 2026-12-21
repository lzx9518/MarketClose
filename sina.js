const {execFile}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
const binary=path.join(__dirname,'.local-bin','recognize')
const available=()=>process.platform==='darwin'&&fs.existsSync(binary)
const dayOf=(now=new Date())=>new Date(now.getTime()+28800000).toISOString().slice(0,10)
const source='新浪财经 · 网页新闻榜'
function chinaDate(d){
 if(!/^20\d\d-\d\d-\d\d$/.test(d)||isNaN(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)throw Error('请选择有效日期')
 return d
}
const clean=html=>html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]+>/g,'').replace(/&nbsp;|&#160;|\s+/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').trim()
function read(url,referer,seconds=12){
 return new Promise((resolve,reject)=>execFile('/usr/bin/curl',['-q','-fsS',...(referer?['--referer',referer]:[]),'--max-time',String(seconds),'--max-filesize','3500000',url],{maxBuffer:3500000,timeout:14000,env:{LANG:'en_US.UTF-8'},encoding:'buffer'},(e,v)=>{
  if(e)return reject(Error('暂时无法读取新浪财经，请重试或选择 App 截图。'))
  try{resolve(new TextDecoder('utf-8',{fatal:true}).decode(v))}catch{resolve(new TextDecoder('gb18030').decode(v))}
 }))
}
// Rebuild a fixed HTTPS address instead of forwarding arbitrary pasted URLs or redirects.
function link(value){
 const raw=String(value).match(/https?:\/\/(?:finance\.sina\.com\.cn|finance\.sina\.cn)\/[a-zA-Z0-9_./-]+?\.s?html\b/i)?.[0]
 if(!raw)throw Error('请提供新浪财经文章完整链接，短链接可改用截图。')
 const u=new URL(raw)
 const m=u.pathname.match(/^\/(?:[\w-]+\/)*(20\d\d-\d\d-\d\d)\/(?:doc|detail)-[\w-]+(?:\.d)?\.s?html$/)
 if(!m)throw Error('仅支持新浪财经带日期的文章链接。可使用 App 截图。')
 return {url:'https://'+u.hostname+u.pathname,date:chinaDate(m[1])}
}
function shortTitle(headline){
 if(headline.length<=36)return headline
 const prefix=headline.slice(0,36)
 const end=Math.max(...Array.from(prefix.matchAll(/[！。？；]/g),m=>m.index+1))
 if(end>=8)return prefix.slice(0,end)
 const split=Math.max(prefix.lastIndexOf('，'),prefix.lastIndexOf('：'))
 return split>=8?prefix.slice(0,split):Array.from(headline).slice(0,35).join('').slice(0,35)+'…'
}
function rank(text){
 const first=text.indexOf('{'),last=text.lastIndexOf('}')
 if(first<0||last<=first)throw Error('新浪财经榜单暂不可用，请重试。')
 const data=JSON.parse(text.slice(first,last+1)).data
 const map=new Map()
 for(const item of data||[]){
  try{
   const l=link(item.url),title=clean(item.title||'')
   if(title&&!map.has(l.url))map.set(l.url,{...l,topic:shortTitle(title),headline:title,source})
  }catch{}
 }
 return [...map.values()].slice(0,12)
}
async function news(load=read){
 const current=dayOf()
 for(const date of [current,new Date(Date.parse(current)-86400000).toISOString().slice(0,10)]){
  const top='https://top.finance.sina.com.cn/ws/GetTopDataList.php?top_type=day&top_cat=finance_0_suda&top_time='+date.replaceAll('-','')+'&top_show_num=20&top_order=DESC&js_var=channel_'
  const list=rank(await load(top))
  if(list.length)return {date,list}
 }
 throw Error('暂未获取到榜单，可使用新浪财经原文或截图。')
}
function parseStory(html){
 const head=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||''
 const headline=clean(head).split(/[|_]/)[0]
 const body=html.split(/<(?:div|section)\b[^>]+(?:id=["']artibody["']|class=["'][^"']*(?:article-body|art-body|art_content|article_content)[^"']*["'])[^>]*>/i)[1]||''
 const region=body.split(/<\/section>|<!--\s*(?:正文下|总声明|正文结束)|(?:责任编辑|海量资讯|打开新浪财经APP|新浪声明|新浪财经公众号|相关阅读|热门推荐|扫码下载)/)[0]
 const paragraphs=[...region.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>clean(m[1])).filter(t=>t.length>9&&!/^(?:来源[：:]|转自[：:]|点击|广告|下载|登录)|微信号|版权声明|二维码|@@/.test(t))
 const lines=[...new Set(paragraphs.flatMap(t=>t.split(/(?<=[。！？])\s*/)).map(t=>t.trim()).filter(t=>t.length>=10&&t.length<=320))]
 if(!headline||!lines.length)throw Error('这篇内容未能提取到正文，请换一篇或导入截图。')
 const facts=lines.slice(0,5).join('\n')
 return {topic:shortTitle(headline),headline,facts}
}
async function story(value,load=read){
 const l=link(value)
 return {...l,...parseStory(await load(l.url)),source:'新浪财经 · 公开原文',scene:2,sample:false}
}
const tickers=[['sh000001','上证指数'],['sz399001','深证成指'],['sz399006','创业板指']]
async function market(requested,load=read,now=new Date()){
 const today=dayOf(now)
 const cutoff=new Date(+now+8*3600000).toISOString().slice(11,16)<'15:05'?new Date(Date.parse(today)-86400000).toISOString().slice(0,10):today
 if(requested&&chinaDate(requested)>cutoff)throw Error('当天尚未收盘或属于未来日期，请选其他交易日。')
 const results=await Promise.all(tickers.map(async ([symbol,name])=>{
  const url='https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketDataService.getKLineData?symbol='+symbol+'&scale=240&ma=no&datalen=240'
  const list=JSON.parse(await load(url))
  if(!Array.isArray(list))throw Error('新浪指数日线暂不可用')
  const rows=list.filter(r=>r.day<=cutoff).sort((a,b)=>a.day.localeCompare(b.day))
  const index=requested?rows.findIndex(r=>r.day===requested):rows.length-1
  if(index<1)throw Error('该日没有完整收盘数据，请选择近期交易日。')
  const row=rows[index],prev=Number(rows[index-1].close),close=Number(row.close)
  if(![prev,close].every(n=>Number.isFinite(n)&&n>0)||rows[index-1].day>=row.day)throw Error('缺少有效收盘价，已暂停取数。')
  const change=(close/prev-1)*100
  return {name,date:chinaDate(row.day),previous:rows[index-1].day,close:close.toFixed(2),change:(change>=0?'+':'')+change.toFixed(2)+'%',url}
 }))
 if(results.some(r=>r.date!==results[0].date||r.previous!==results[0].previous))throw Error('三个指数的交易日尚未对齐，请稍后重试。')
 return {date:results[0].date,quotes:results,source:'新浪财经 · 指数日线',scene:0,topic:'三大指数收盘速览',sample:false,
 facts:results.map(r=>r.name+' '+r.change).join('\n')+'\n'+results.map(r=>r.name+'收盘 '+r.close+'点').join('\n')}
}
function calendar(lines){
 const result=[]
 for(const text of lines){
  const m=text.match(/^((?:20\d{2}[-年./])?\d{1,2}[-月./]\d{1,2}日?(?:\s*(?:周|星期)[一二三四五六日天])?|(?:周|星期)[一二三四五六日天])\s*[|｜:：]?\s*(.*)$/)
  if(m)result.push({date:m[1].replace(/\s/g,''),events:m[2]?[m[2]]:[]})
  else if(result.length&&!/以上仅|投资建议|免责声明/.test(text))result.at(-1).events.push(text)
 }
 const rows=result.filter(r=>r.events.length).map(r=>r.date+' '+r.events.join(' ').replace(/[；;] /g,'；').replace(/(?<=\p{Script=Han}) (?=\p{Script=Han})/gu,''))
 return rows.length?rows:lines
}
function prepareScan(data,scene){
 const raw=data.sort((a,b)=>a.y-b.y||a.x-b.x).map(l=>l.t.trim()).filter(t=>t&&!/^(返回|关注|搜索|分享|评论|转发|收藏|首页|自选|我的|综合|新闻榜|芝麻AI摘要|新浪财经|\d\d?:\d\d)$/.test(t))
 if(!raw.length)throw Error('未读到文字，试试更清晰的截图。')
 const rows=scene===3?calendar(raw):raw
 const names=['新浪财经 · 热门板块截图','芝麻 AI · 知识文案截图','新浪财经 · 新闻截图','新浪财经 · 财经事件截图','新浪财经 · 播客素材截图']
 const first=raw.find(t=>t.length>=5&&!/^\d/.test(t))||raw[0]
 const date=raw.join('\n').match(/(20\d{2})[-./年](\d\d?)[-./月](\d\d?)/)
 let day=dayOf()
 if(date)try{day=chinaDate([date[1],date[2].padStart(2,'0'),date[3].padStart(2,'0')].join('-'))}catch{}
 const facts=rows.join('\n')
 if(facts.length>2500)throw Error('文字超过 2500 字，请裁出需要的区域再导入。')
 return {scene,topic:scene===3?'本周财经日历':shortTitle(first),source:names[scene],date:day,facts,scan:true,sample:false}
}
function scan(bytes,scene){
 if(!available())throw Error('本机未安装截图识别组件。')
 return new Promise((resolve,reject)=>{
  const child=execFile(binary,[],{env:{LANG:'en_US.UTF-8'},timeout:30000,maxBuffer:1200000},(e,out)=>{
   if(e)return reject(Error('无法识别这张图，请重新选择清晰的 PNG 或 JPG。'))
   try{resolve(prepareScan(JSON.parse(out),scene))}catch(err){reject(err)}
  })
  child.stdin.on('error',()=>{});child.stdin.end(bytes)
 })
}
module.exports={read,dayOf,available,scan,news,story,market,rank,link,parseStory,prepareScan}
