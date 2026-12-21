let scanReady=false,rankItems=[],rankScene=2,marketSeq=0
function assetsMenu(){
 if(!online)return '<p>在线采集请打开<a target="_blank" rel="noopener" href="http://127.0.0.1:4387/#sina">本机工作台</a>。</p>'
 return `<div class="acquire">
 ${btn('stocks','Layers','<span>股票信息可视化<small>只填行业名，生成产业图谱、硬件拆分或概念介绍</small></span>'+icon('ChevronRight'),'pickup')}
 ${btn('sina:2','Newspaper','<span>新浪财经新闻榜<small>自动带入原文要点，可写新闻或播客</small></span>'+icon('ChevronRight'),'pickup')}
 ${btn('scan:3','CalendarDays','<span>识别 App 截图<small>财经事件、芝麻 AI、新浪财经热门板块</small></span>'+icon('ChevronRight'),'pickup')}
 ${btn('market','ChartNoAxesCombined','<span>三大指数收盘速览<small>新浪财经日线 · 自动取数或选择交易日</small></span>'+icon('ChevronRight'),'pickup')}
 </div>`
}
async function loadNews(scene=2){
 rankScene=scene
 show('新浪财经选题库',`<div class="tabs">${btn('rankMode:2',null,'热点新闻')}${btn('rankMode:4',null,'新闻播客')}</div>
 <div class="importLine"><input id="link" aria-label="新浪财经原文链接" placeholder="也可直接粘贴新浪财经文章链接">${btn('linkStory',null,'读取原文','outline')}</div>
 <div class="sourceNote">此处读取新浪财经网页榜，排名可能与 App 不同。要用 App 原文或芝麻 AI 摘要，可${btn('newsScan',null,'导入截图','flat')}</div>${msg}
 <div id="ranked" aria-live="polite"><p>正在读取新浪财经网页榜…</p></div>`)
 setRank(scene)
 const root=$('ranked')
 try{
  const data=await api('sina/news')
  if(!root.isConnected)return
  rankItems=data.list
  root.innerHTML='<p>财经新闻榜 · '+esc(data.date)+'</p>'+rankItems.map((r,i)=>btn('newsItem:'+i,null,'<span>'+esc(r.headline)+'</span>'+icon('ChevronRight',15),'item')).join('')
 }catch(e){root.innerHTML='<p>'+esc(e.message)+'</p>'+btn('retryNews','RefreshCw','重新获取','outline')}
}
function setRank(scene){
 rankScene=scene
 modal.querySelectorAll('[data-act^="rankMode:"]').forEach(b=>b.classList.toggle('picked',b.dataset.act==='rankMode:'+scene))
}
async function readStory(url,ranked){
 const d=await api('sina/story',{url})
 source({...d,scene:rankScene,source:ranked?'新浪财经 · 网页新闻榜':'新浪财经 · 公开原文'})
}
const scanHints=['新浪财经 → A 股 → 板块 → 热门板块。请核对证券名称和代码。','选择芝麻 AI 生成的理财知识文案截图。','新浪财经 → 搜索 → 综合 → 新闻榜。选择原文或芝麻 AI 摘要截图。','新浪财经 → 图解热点 → 财经事件。选择含日期和一周事件的截图。','新浪财经 → 综合 → 新闻榜。选择要改写成播客的新闻原文截图。']
function uploadScreen(scene=3){
 show('识别 App 截图',`<label for="scanScene">用于哪类内容</label><select id="scanScene">${options(scenes,scene)}</select>
 <p id="scanHint">${scanHints[scene]}</p>
 ${scanReady?'<label class="import scanFile">'+icon('Image',20)+'选择截图或拖放到这里<input type="file" id="capture" accept="image/png,image/jpeg"></label>':'<p>请用 Mac 在本机运行 native/build.command，刷新网页后再试。</p>'}
 <p>截图只在本机识别。先核对日期、名称和数字，确认生成时才会按所选引擎处理文字。</p>
 <div id="progress" role="status"></div>${msg}`)
 $('scanScene').onchange=e=>$('scanHint').textContent=scanHints[+e.target.value]
 if(!scanReady)return
 const zone=modal.querySelector('.scanFile')
 $('capture').onchange=e=>scanFile(e.target.files[0])
 zone.ondragover=e=>e.preventDefault()
 zone.ondrop=e=>{e.preventDefault();scanFile(e.dataTransfer.files[0])}
}
async function scanFile(file){
 if(!file||!$('scanScene')||modal.inert)return
 const scene=$('scanScene').value
 modal.inert=true;$('error').textContent='';$('progress').textContent='正在本机识别…'
 try{
  if(!['image/png','image/jpeg'].includes(file.type)||file.size>16777216)throw Error('请选择 16 MB 以内的 PNG 或 JPG')
  const r=await fetch('/api/scan/'+scene,{method:'POST',body:file})
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  source(data)
  $('scanCheck').innerHTML='<details><summary>展开截图对照原文</summary><img alt="本次导入的截图"></details>'
  const img=$('scanCheck').querySelector('img')
  const url=URL.createObjectURL(file)
  img.onload=img.onerror=()=>URL.revokeObjectURL(url)
  img.src=url
 }catch(e){$('progress').textContent='';$('error').textContent=e.message;$('capture').value=''}
 finally{modal.inert=false}
}
function marketPanel(date=''){
 if(!online)return toast('请用本机联网工作台获取行情')
 show('三大指数收盘速览',`<div class="tradeDate"><div><label for="quoteDay">交易日</label><input type="date" id="quoteDay" value="${esc(date)}"></div>${btn('market', 'RefreshCw','最近收盘','outline')}</div>
 <p>来源为新浪财经日线。涨跌幅按相邻交易日收盘价计算，保留两位小数。</p>
 <div id="quoteRows" aria-live="polite"></div>${msg}
 ${footer('makeMarket',remote?'确认并用 DeepSeek 生成':'确认生成图文','Sparkles')}`)
 $('quoteDay').onchange=e=>fetchMarket(e.target.value)
 return fetchMarket(date)
}
async function fetchMarket(date){
 const seq=++marketSeq,root=$('quoteRows'),go=modal.querySelector('[data-act="makeMarket"]')
 root.textContent='正在获取三个指数的收盘数据…';go.disabled=true;$('error').textContent=''
 try{
  const data=await api('sina/market',{date})
  if(seq!==marketSeq||!root.isConnected)return
  pending=data;$('quoteDay').value=data.date
  root.innerHTML='<div class="ticker"><small>指数</small><small>收盘点位</small><small>涨跌幅</small></div>'+data.quotes.map(q=>'<div class="ticker"><span>'+esc(q.name)+'</span><b>'+esc(q.close)+'</b><b>'+esc(q.change)+'</b></div>').join('')+
   '<p>对比交易日 '+esc(data.quotes[0].previous)+'。'+(remote?'确认后将行情发送给 DeepSeek 撰写文案，可能消耗 API 额度。':'使用本地模板，不调用模型。')+'</p>'
  go.disabled=false
 }catch(e){
  if(seq!==marketSeq||!root.isConnected)return
  root.innerHTML=btn('retryQuotes','RefreshCw','重试','outline');$('error').textContent=e.message
 }
}
function originDetails(d){
 if(d.scan)return '<p>截图识别结果，请核对资料日期、文字及数字。可删除多余的界面文字。</p>'
 if(d.quotes)return '<p>按新浪财经指数日线计算 · '+esc(d.date)+'</p>'
 if(d.url&&/^https:\/\/(?:www\.stats\.gov\.cn|finance\.sina\.com\.cn|finance\.sina\.cn)\//.test(d.url))return '<p><a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">'+esc(d.headline||'打开原文')+' ↗</a></p>'
 return ''
}
function quickMaterials(d){
 if(!online)return ''
 return '<div class="quick">'+btn('quickRank','Newspaper','新浪财经榜','flat')+btn('scan:'+d.scene,'Image','识别截图','flat')+btn('dateMarket','ChartNoAxesCombined','按日期取行情','flat')+'</div>'
}
