// Home, acquisition, confirmation, then the existing saved-document editor.
let studioPage=true,busyFlow=false,sinaMac=false,job={},sourceURL
const formats=['股票信息图','理财小课堂','热点新闻','财经日历','AI 播客视频']
const sublines=['从行业名生成股票图谱','把一个概念讲成四页','从新闻榜生成摘要海报','把一周事件排成时间线','生成口播稿和分镜配图']
const hints=['板块 → 热门板块，选一个概念或截取板块列表。','在芝麻 AI 中生成理财科普文案，复制文字或截图。','搜索 → 综合 → 新闻榜，复制原文链接或截取芝麻 AI 摘要。','图解热点 → 财经事件，截取包含日期的一周日程。','搜索 → 综合 → 新闻榜，选择一篇新闻作为播客素材。']
const today=()=>new Date().toLocaleDateString('sv-SE')
function progress(index){
 return ['选类型','取素材','确认与生成','预览与导出'].map((t,i)=>'<span class="phase '+(i===index?'current':i<index?'past':'')+'"><i>'+(i<index?icon('Check',14):i+1)+'</i>'+t+'</span>').join('<div class="connector"></div>')
}
function frame(index,title,content){
 studioPage=true
 app.innerHTML=`<aside>${nav()}</aside><div class="right">
 <header><div>${btn('menu','Menu','','mobile','菜单')}${logo}<strong>财笺 Studio</strong><i></i>财经内容生产工具</div><div>${btn('drafts','FolderOpen','稿件箱','flat')}${btn('config','Settings2','生成设置','flat')}</div></header>
 <main class="creation"><div class="workarea"><div class="top"><h1>${title}</h1>${index?btn('go-back',null,'上一步','outline'):''}</div><div id="steps">${progress(index)}</div>
 ${content}<div class="error" id="flowError" role="alert"></div><div id="working" role="status" hidden></div></div></main></div>`
 window.scrollTo(0,0)
}
function startPage(){
 if(sourceURL){URL.revokeObjectURL(sourceURL);sourceURL=null}
 job={}
 frame(0,'选择要创作的内容',`
 ${!online?'<p>离线浏览 · 可用样例体验本地排版。联网取材请打开 <a href="http://127.0.0.1:4387/">本机工作台</a>。</p>':''}
 <div class="covers">${formats.map((name,i)=>btn('go-type:'+i,null,'<canvas id="cover'+i+'" aria-hidden="true"></canvas><span><b>'+name+icon('ChevronRight',16)+'</b><small>'+sublines[i]+'</small></span>','cover')).join('')}</div>
 <div class="homehelp">上方为版式示例，选择类型后再填入你的素材。</div>
 <div class="resumeRow"><h2>最近的创作</h2>${btn('drafts',null,'全部稿件','flat')}</div>
 <div class="latest">${latestDocs()}</div>
 ${hasSolar?btn('solar','Image','查看光伏实测图与本地排版对比 · 免费','flat sampleLink'):''}`)
 ;[0,4,5,6,7].forEach((k,i)=>paintVertical($('cover'+i),fromBrief(k),0,.5))
}
function inputFiles(){
 return scanReady?'<label class="import">导入截图<input id="snap" type="file" accept="image/png,image/jpeg"></label>':''
}
function selectType(n,back=false){
 if(!back){job={scene:n,k:n?3+n:0};if(sourceURL){URL.revokeObjectURL(sourceURL);sourceURL=null}}
 const j=job,isNews=n===2||n===4
 j.stage=1
 frame(1,formats[n],`<div class="getgrid"><div>
 <h2>${['选择股票图类型','确定课堂选题','选择一篇新闻','导入一周财经事件','选择播客素材'][n]}</h2>
 ${n===0?`<div class="modes">${['产业图谱','硬件拆分','概念介绍'].map((t,i)=>btn('go-kind:'+i,null,'<b>'+t+'</b><small>'+['按上中下游分组','按核心部件连线','解释概念和列公司'][i]+'</small>',j.k===i?'on':'')).join('')}</div>`:''}
 ${n===0||n===1?`<label for="sector">${n?'理财知识点':'行业或概念名'}</label><div class="inputAction"><input id="sector" maxlength="${n?36:24}" value="${esc(j.keyword)}" placeholder="${n?'例如，什么是基金净值？':'输入行业名，无需填写股票代码'}">${btn('go-search','Sparkles','整理素材','primary')}</div>
 <div class="suggest" id="suggestions"></div><small>${textModel?'点击整理素材会调用 DeepSeek，可能消耗额度。':'本机未连接 DeepSeek，可导入素材或使用示例。'}</small>`:''}
 ${isNews?'<div class="inputAction"><input id="link" value="'+esc(j.link)+'" aria-label="新浪财经原文链接" placeholder="可粘贴新浪财经分享链接">'+btn('go-link',null,'读取原文','outline')+'</div>':''}
 ${n===3&&scanReady?'<label class="droparea" id="calendarZone">'+icon('CalendarDays',28)+'<strong>把财经事件截图拖到这里</strong><span>也可按 ⌘V 粘贴截图，自动识别日期与事件</span>'+inputFiles()+'</label>':n===3?'<p>请在「日期和事件」中粘贴一周日程，每行写一个日期和对应事件。截图识别需启动 Mac 本机服务并安装识别组件。</p>':''}
 ${n===0||isNews?'<div id="pool" aria-live="polite">正在获取新浪财经公开数据…</div>':''}
 </div><div class="sinaBox" id="transfer">
 <h2>从新浪财经 App 取材</h2><p>${hints[n]}</p>
 <div class="bar">${sinaMac?btn('go-launch',null,'打开新浪财经 App ↗','outline'):'<a href="https://finance.sina.com.cn/" target="_blank" rel="noopener">新浪财经网页版 ↗</a>'}${n!==3?inputFiles():''}</div>
 <p id="handoff">${scanReady?'截图可拖入此页或按 ⌘V 粘贴，文字在 Mac 本机识别。':'可将选中的文字粘贴到下方。'}</p>
 <label for="raw">${n===0?'板块名或自选名单':n===1?'芝麻 AI 文案':n===3?'日期和事件':'新闻原文或芝麻 AI 摘要'}</label>
 <textarea id="raw" maxlength="2500" placeholder="${n===0?'填一个板块名，或每行填写简称与代码':n===3?'每行一个日期及事件':'也可以直接粘贴文字'}">${esc(j.raw)}</textarea>
 ${btn('go-raw',null,'整理这些素材','outline')}
 <p class="miniNote">工作台只接收你主动导入的内容，不读取 App 登录数据。</p>
 ${btn('go-example',null,'用示例走一遍 · 免费','flat sampleLink')}
 </div></div>`)
 if($('sector')){
  showSuggestions()
  $('sector').oninput=e=>j.keyword=e.target.value
  $('sector').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)document.querySelector('[data-act="go-search"]').click()}
 }
 if($('link'))$('link').oninput=e=>j.link=e.target.value
 $('raw').oninput=e=>j.raw=e.target.value
 if($('snap'))$('snap').onchange=e=>scanInput(e.target.files[0])
 if($('pool'))fetchPool(j)
}
function showSuggestions(){
 $('suggestions').innerHTML=(job.scene?['基金净值','复利','债券久期']:sectorExamples[job.k]).map(t=>btn('go-pick',null,esc(t),'flat')).join('')
}
async function fetchPool(j){
 const root=$('pool'),stock=!j.scene
 try{
  if(!online)throw Error('联网取材请打开本机工作台。')
  const data=await api(stock?'concepts':'sina/news')
  if(!root.isConnected)return
  j.pool=data.list
  root.innerHTML='<h3>新浪财经 · '+(stock?'概念板块':'网页新闻榜')+'</h3><small>'+(stock?'按公开行情成交额排序，右侧为涨跌幅。':'榜单日期 '+esc(data.date)+'。')+'与 App 热度排名可能不同。</small><div class="poolRows">'+j.pool.map((x,i)=>btn(stock?'go-pick':'go-story:'+i,null,'<span>'+esc(stock?x.name:x.headline)+'</span>'+(stock?'<small>'+esc(x.change)+'%</small>':'')+icon('ChevronRight',14))).join('')+'</div>'
 }catch(e){root.innerHTML='<p>'+esc(e.message)+'</p>'+btn('go-retry',null,'重新读取','outline')}
}
function waitJob(message){
 busyFlow=true
 $('flowError').textContent=''
 $('working').hidden=false
 $('working').textContent=message
 app.querySelectorAll('button,input,textarea,select').forEach(b=>{if(!b.disabled){b.disabled=true;b.dataset.lock='1'}})
}
function unlockJob(){
 busyFlow=false
 if($('working'))$('working').hidden=true
 app.querySelectorAll('[data-lock]').forEach(b=>{b.disabled=false;delete b.dataset.lock})
}
function flowFail(e){
 unlockJob()
 const message=e.message==='Failed to fetch'?'本机服务已断开，请重新启动工作台。':e.message
 if($('flowError')){$('flowError').textContent=message;$('flowError').scrollIntoView({block:'nearest'})}
 else toast(message)
}
async function scanInput(file){
 if(!file||busyFlow||!$('transfer'))return
 try{
  if(!scanReady||!['image/png','image/jpeg'].includes(file.type)||file.size>16777216)throw Error('请在本机工作台使用 16 MB 以内的 PNG 或 JPG。')
  waitJob('正在本机识别截图…')
  const res=await fetch('/api/scan/'+job.scene,{method:'POST',body:file}),data=await res.json()
  if(!res.ok)throw Error(data.error)
  if(sourceURL)URL.revokeObjectURL(sourceURL)
  sourceURL=URL.createObjectURL(file)
  job.raw=data.facts;job.scan=data;$('raw').value=data.facts
  if(!job.scene){
   unlockJob()
   $('handoff').textContent='已识别截图。点选一个板块，再点「整理素材」。'
   $('pool').innerHTML='<h3>截图中的文字</h3><div class="suggest">'+data.facts.split('\n').map(t=>t.replace(/[\s+\-\d.%]+$/,'').trim()).filter(t=>t&&t.length<=24).map(t=>btn('go-pick',null,esc(t),'outline')).join('')+'</div>'
   return
  }
  prepare(data)
 }catch(e){flowFail(e)}finally{if($('snap'))$('snap').value=''}
}
document.addEventListener('paste',e=>{
 if(!modal.open&&$('transfer')&&e.clipboardData.files[0]){e.preventDefault();scanInput(e.clipboardData.files[0])}
})
document.addEventListener('dragover',e=>{if($('transfer')&&e.dataTransfer.types.includes('Files'))e.preventDefault()})
document.addEventListener('drop',e=>{if(!modal.open&&$('transfer')&&e.dataTransfer.files.length){e.preventDefault();scanInput(e.dataTransfer.files[0])}})
function prepare(data){
 unlockJob()
 const j=job,n=j.scene
 j.stage=2
 const k=data.k??(n?n+3:j.k),base=fromBrief(k)
 const title=data.title||data.topic
 let rows=data.facts.trim().split(/\n+/).map(x=>x.trim()).filter(Boolean)
 if(n===2||n===4||n===1){
  const cap=n===4?100:n===1?120:96
  const sentences=rows.flatMap(x=>x.length>cap?x.split(/(?<=[。！？；])/):[x])
  let fit=sentences.filter(x=>x&&x.length<=cap)
  if(n===1&&rows.length!==4){
   const parts=rows.flatMap(x=>x.split(/(?<=[。！？；])/)).filter(Boolean)
   while(parts.length>4){
    let next=-1,min=121
    for(let i=1;i<parts.length;i++){
     const size=parts[i-1].length+parts[i].length+1
     if(size<min){next=i-1;min=size}
    }
    if(next<0)break
    parts.splice(next,2,parts[next]+' '+parts[next+1])
   }
   fit=parts
  }
  if(n===1&&rows.length!==4)rows=fit
  else if(n!==1&&fit.length)rows=fit.slice(0,n===4?4:6)
 }
 const facts=rows.join('\n')
 const d=j.plan={...base,...data,title,topic:title,sample:!!data.sample,scene:n,originalFacts:data.facts,facts,body:facts,visual:base.visual}
 frame(2,'确认'+formats[n]+'素材',`<div class="getgrid confirmGrid"><div>
 <label for="vTitle">标题 ${d.sample?'<em>演示素材，仅本地排版</em>':''}</label><input id="vTitle" value="${esc(title)}" maxlength="36">
 <div class="pair"><div><label for="vSource">来源</label><input id="vSource" value="${esc(d.source)}" maxlength="32"></div><div><label for="vDate">资料日期</label><input id="vDate" type="date" value="${esc(d.date)}"></div></div>
 ${originDetails(d)}${evidenceView(d)}
 ${d.scan&&sourceURL?'<details><summary>对照截图</summary><img class="scanOriginal" src="'+esc(sourceURL)+'" alt="导入的截图"></details>':''}
 ${d.originalFacts!==facts?'<details><summary>已按版面摘选素材，展开核对原文</summary><div class="read">'+esc(d.originalFacts)+'</div></details>':''}
 <label for="vFacts">${['证券名单','四页讲义','新闻要点','日期和事件','播客分镜'][n]}<small>${stepsOf(k)}</small></label>
 <textarea id="vFacts" maxlength="1800">${esc(facts)}</textarea>
 <div id="ruleResult"></div>
 ${!n&&!d.sample?'<label class="confirm"><input id="verified" type="checkbox">我已复核证券简称、代码、业务归类和上市状态</label>':''}
 <label for="look">画面风格</label><select id="look">${options(looks,looks.indexOf(d.visual.look))}</select>
 </div>
 <div class="previewPane"><h2>排版预览</h2><div id="planPic"></div><div id="pg"></div><small>本地预览 · AI 生成后画面会变化</small></div></div><div id="generateOptions"></div>`)
 j.page=0
 for(const id of ['vTitle','vSource','vDate','vFacts','look','verified'])$(id)?.addEventListener('input',()=>{
  if($('verified')&&id!=='verified'&&id!=='look')$('verified').checked=false
  showPlan()
 })
 showPlan()
}
function showPlan(){
 const d=job.plan
 d.title=d.topic=$('vTitle').value.trim()
 d.facts=d.body=$('vFacts').value.trim()
 d.source=$('vSource').value.trim();d.date=$('vDate').value
 d.visual.look=looks[+$('look').value]
 d.visual.verified=!!$('verified')?.checked
 const errors=validate({...d,visual:{...d.visual,verified:true}})
 if(!d.scene&&d.evidence&&d.facts!==d.originalFacts) $('ruleResult').textContent='名单已修改，需手动核实新增内容。'
 else $('ruleResult').textContent=d.scene===1?'请核对概念、示例和风险提示。':d.scene===3?'请将同一天的事件放在同一行，最多七天。':d.scene?'已检查版面长度和风险用语，请对照原文核实事实与日期。':'请核对每家公司与环节的关系。'
 if(errors.length)$('ruleResult').textContent=errors.join('。')
 $('ruleResult').className=errors.length?'error':'valid'
 job.page=Math.max(0,Math.min(job.page,pageCount(d)-1))
 $('pg').innerHTML=errors.length?'':pager(job.page,pageCount(d),'go-page')
 $('planPic').innerHTML=errors.length?'<p>修正左侧素材后可以预览</p>':'<canvas id="proofPic"></canvas>'
 if(!errors.length)paintVertical($('proofPic'),d,job.page)
 refreshOptions()
}
function refreshOptions(){
 const d=job.plan,count=pageCount(d)
 const ai=online&&remote&&imageModel&&!d.sample
 const blocked=validate(d).length>0
 $('generateOptions').innerHTML=`<p>${ai?'将向 DeepSeek 发送已确认素材生成文案，并用 OpenAI 生成 '+count+' 张 4K 图片，按实际调用计费。':d.sample?'示例仅使用本地模板，不消耗额度。':'当前使用本地排版。要生成 AI 图文，请在生成设置中启用 DeepSeek 并配置 OpenAI。'}</p>
 <div class="bar">${ai?btn('go-ai','Sparkles','生成 AI 图文 · '+count+' 张','primary'):''}${btn('go-local',null,'生成本地图文',ai?'outline':'primary')}</div>${blocked?'<small>请完成上方核对，再生成图文。</small>':''}`
 $('generateOptions').querySelectorAll('button').forEach(b=>b.disabled=blocked)
}
async function produce(useAI){
 const original=job.plan
 if(validate(original).length)throw Error('请先完成素材核对')
 const plan=structuredClone(original)
 const paid=useAI&&remote&&imageModel&&!plan.sample
 if(useAI&&!paid)throw Error('当前无法使用 AI 图文服务')
 waitJob(paid?'DeepSeek 正在撰写文案…':'正在生成排版…')
 const item={topic:plan.title,facts:plan.facts,source:plan.source,date:plan.date,scene:plan.scene}
 const copy=paid?await api('generate',item):{body:plan.facts,engine:'本地排版'}
 const d={...create(plan),...copy,title:plan.title,trace:copy.trace||[],art:{},guided:true}
 const problems=validate(d)
 if(problems.length)throw Error('文案未通过校验，未调用生图。'+problems.join('。'))
 docs.unshift(d);s=d;artPage=0;save()
 if(paid&&!saving){
  d.productionNote='浏览器存储空间不足，文案仅在当前页面保留。已暂停生图，请先导出。'
 }else if(paid){
  const count=pageCount(d)
  for(let page=0;page<count;page++){
   $('working').textContent='文案已保存，OpenAI 正在生成第 '+(page+1)+' / '+count+' 张图。请保持页面开启。'
   try{
    const data=await api('image',{prompt:imagePrompt(d,page)})
    const blob=new Blob([Uint8Array.from(atob(data.data),c=>c.charCodeAt(0))],{type:data.type})
    const pic=await createImageBitmap(blob)
    if(Math.abs(pic.width/pic.height-9/16)>.015||pic.width*pic.height>16500000){pic.close();throw Error('图片比例或尺寸异常')}
    const id=crypto.randomUUID()
    await imageStore(id,blob)
    images.set(id,pic)
    d.art[page]={id,provider:data.model,width:pic.width,height:pic.height}
    save()
    if(!saving)throw Error('浏览器存储空间不足，请先导出')
   }catch(e){
    artPage=page
    d.productionNote='文案已生成。第 '+(page+1)+' 张处理失败，已停止后续调用。未生成页显示本地排版。'+e.message+' 可在配图制作中单独处理。'
    break
   }
  }
 }
 unlockJob();render()
}
async function wizardAction(b){
 const [cmd,arg]=b.dataset.act.slice(3).split(':'),j=job,n=j.scene
 try{
  if($('flowError'))$('flowError').textContent=''
  switch(cmd){
   case 'type':return selectType(+arg)
   case 'back':return j.stage===2?selectType(n,true):startPage()
   case 'kind':j.k=+arg;document.querySelectorAll('.modes button').forEach(x=>x.classList.toggle('on',x===b));return showSuggestions()
   case 'pick':j.keyword=b.querySelector('span')?.textContent||b.textContent;$('sector').value=j.keyword;$('sector').focus();return
   case 'retry':return await fetchPool(j)
   case 'example':return prepare({...fromBrief(j.k),k:j.k})
   case 'page':j.page=+arg;return showPlan()
   case 'launch':await api('sina/open',{});if($('handoff'))$('handoff').textContent='在新浪财经选中内容，复制后回到此页按 ⌘V。按 ⌃⇧⌘4 可截取选区到剪贴板。';return
   case 'search':{
    const topic=$('sector').value.trim()
    if(!topic)throw Error('请先填写选题或选择下方的概念。')
    if(!textModel)throw Error('需要配置 DeepSeek 才能自动整理。可使用示例或导入已有资料。')
    waitJob(n?'正在将课堂选题整理成四页…':'正在查询新浪板块、整理候选公司并核对行情…')
    return prepare(await api(n?'lesson':'stocks',{topic,k:j.k}))
   }
   case 'raw':{
    const text=$('raw').value.trim()
    if(!text)throw Error('请先粘贴文字或导入截图。')
    if(!n&&!/\b(SH|SZ|HK|BJ)\d/i.test(text)){
     j.keyword=text.split('\n')[0].trim();$('sector').value=j.keyword;$('sector').focus();toast('已填入板块名，点「整理素材」继续');return
    }
    if((n===2||n===4)&&/https?:\/\/finance\.sina\./.test(text)){$('link').value=text;return await readRanked(text,n)}
    return prepare({scene:n,k:n?j.k:3,topic:!n?'自选股票清单':n===3?'本周财经日历':j.keyword||text.split('\n')[0].slice(0,30),date:j.scan?.date||today(),source:j.scan?.source||'手动导入 · 请核对出处',facts:text,scan:!!j.scan})
   }
   case 'story':return await readRanked(j.pool[+arg].url,n)
   case 'link':return await readRanked($('link').value,n)
   case 'local':case 'ai':return await produce(cmd==='ai')
  }
 }catch(e){flowFail(e)}
}
async function readRanked(url,scene){
 waitJob('正在读取新浪原文、提取日期和要点…')
 prepare({...await api('sina/story',{url}),scene})
}
