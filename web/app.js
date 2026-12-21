const modal=document.getElementById('modal'),app=document.getElementById('app')
const $=id=>(modal.open&&modal.querySelector('#'+CSS.escape(id)))||document.getElementById(id)
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(name,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
function btn(cmd,ic,label,cls='',tip=''){
 return '<button type="button" data-act="'+cmd+'" class="'+cls+'" '+(tip?'aria-label="'+esc(tip)+'" title="'+esc(tip)+'"':'')+'>'+(ic?icon(ic):'')+label+'</button>'
}
const logo='<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M2 11l8-5v20l-8 5zm10-5 8-5v20l-8 5zm10 6 8-5v14l-8 5z" fill="currentColor"/></svg>'
let saved,stored
try{stored=localStorage.getItem('caijian-v1');saved=JSON.parse(stored)}catch{}
function persist(rows,active){
 const json=JSON.stringify({docs:rows,active:active.id})
 if(localStorage.getItem('caijian-v1')!==stored)throw Error('其他页面已更改稿件，请刷新后重试。')
 localStorage.setItem('caijian-v1',json)
 stored=json
}
let docs=saved?.docs||[create(samples[0])],s=docs.find(x=>x.id===saved?.active)||docs[0],pending,online=false,remote=false,textModel=null,noticeTimer,saving=true
function save(touch=false){
 if(touch)s.time=Date.now()
 try{persist(docs,s);saving=true}catch(e){if(saving)toast('未保存。'+e.message);saving=false}
 if($('saved'))$('saved').innerText=saving?'已保存至本机':'仅本次有效'
}
function toast(text){clearTimeout(noticeTimer);$('notice').textContent=text;noticeTimer=setTimeout(()=>$('notice').textContent='',3200)}
const recent=()=>docs.filter(x=>!x.sample||x.edited||x.approved||x.visual||x.trace?.length).sort((a,b)=>b.time-a.time)
const binIcon='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>'
const editTime=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
function description(d){
 return esc(scenes[d.scene])+' · '+(d.approved?'已终审':'草稿')+(Number.isFinite(d.time)?' · '+editTime.format(d.time):'')
}
function docRow(d,place){
 const box=place==='box',title=d.title||'无标题稿件'
 const check=box?'<label class="docCheck"><input type="checkbox" name="draft" value="'+esc(d.id)+'" aria-label="选择《'+esc(title)+'》"></label>':''
 const detail=box?'<small>'+description(d)+'</small>':place==='home'?'<small>'+esc(formats[d.scene])+'</small>':''
 const open=btn('open:'+esc(d.id),d.approved?'FileCheck2':'FileText','<span>'+esc(title)+'</span>'+detail,'doc',title)
 const remove=btn('remove:'+esc(d.id),null,binIcon,'trash','删除《'+title+'》')
 return '<div class="docRow'+(d===s&&!studioPage?' currentDoc':'')+'">'+check+open+remove+'</div>'
}
function list(){
 return recent().slice(0,5).map(d=>docRow(d,'side')).join('')||'<p class="minor">暂时没有稿件</p>'
}
function latestDocs(){
 return recent().slice(0,3).map(d=>docRow(d,'home')).join('')||'<p>第一份作品生成后会保存在这里。</p>'
}
function showDrafts(){
 const rows=recent()
 if(!rows.length)return show('稿件箱','<p>暂无稿件。生成图文后会保存在当前浏览器中。</p>'+footer('new','开始创作'))
 show('稿件箱','<div class="draftBar"><label class="docCheck"><input type="checkbox" id="selectAll">全选</label><small id="pickedCount" aria-live="polite"></small>'+btn('removePicked',null,binIcon+'删除所选','removePicked outline')+'</div><div class="draftRows">'+rows.map(d=>docRow(d,'box')).join('')+'</div>','draftBox')
 const all=$('selectAll'),checks=[...modal.querySelectorAll('input[name=draft]')]
 function updateSelection(){
  const count=checks.filter(x=>x.checked).length
  all.indeterminate=count>0&&count<rows.length
  all.checked=count===rows.length
  $('pickedCount').textContent=count?'已选 '+count+' / '+rows.length+' 篇':'共 '+rows.length+' 篇'
  modal.querySelector('.removePicked').disabled=!count
 }
 all.onchange=()=>{for(const c of checks)c.checked=all.checked;updateSelection()}
 for(const c of checks)c.onchange=updateSelection
 updateSelection()
}
function confirmRemoval(ids){
 const items=recent().filter(d=>ids.has(d.id))
 if(!items.length)return
 const dialog=document.createElement('dialog')
 dialog.className='removeDialog'
 dialog.setAttribute('aria-labelledby','removeTitle')
 dialog.innerHTML='<h2 id="removeTitle">删除这 '+items.length+' 篇稿件？</h2><div class="removeList">'+
 items.map(d=>'<div>'+esc(d.title||'无标题稿件')+'<small>'+description(d)+'</small></div>').join('')+
 '</div><p>稿件会从稿件箱和最近编辑中同时删除，无法恢复。已下载的文件不受影响。</p><div role="alert" class="error"></div><footer><button class="outline" autofocus>取消</button><button class="confirmDelete">确认删除</button></footer>'
 document.body.append(dialog)
 dialog.addEventListener('close',()=>dialog.remove(),{once:true})
 dialog.querySelector('.outline').onclick=()=>dialog.close()
 dialog.querySelector('.confirmDelete').onclick=()=>{
  const keep=docs.filter(d=>!ids.has(d.id)),activeRemoved=ids.has(s.id)
  if(!keep.length)keep.push(create(samples[0]))
  const next=activeRemoved?keep[0]:s
  try{
   persist(keep,next)
  }catch(e){
   dialog.querySelector('.error').textContent='删除未完成。'+e.message
   return
  }
  docs=keep;s=next;saving=true
  dialog.close()
  const box=modal.open&&modal.classList.contains('draftBox'),drawer=modal.open&&modal.classList.contains('drawer')
  if(activeRemoved&&!studioPage){
   artPage=0
   startPage()
  }
  app.querySelector('#recent').innerHTML=list()
  const latest=app.querySelector('.latest')
  if(latest)latest.innerHTML=latestDocs()
  if(box)showDrafts()
  else if(drawer)show('工作台菜单',nav(),'drawer')
  else toast('已删除 '+items.length+' 篇稿件')
  releaseArtwork(items,keep).catch(()=>toast('稿件已删除，部分本地图片缓存未清理。'))
 }
 dialog.showModal()
}
const nav=()=>`<div class="nav">
 <div class="brand">${logo}财笺 <b>Studio</b></div>
 <div class="menu">
 ${btn('new','Plus','新建创作',studioPage?'active':'')}
 ${btn('drafts','FolderOpen','稿件箱')}
 ${!studioPage?btn('flow','Workflow','当前稿件记录'):''}
 ${btn('tools','Layers','更多工具')}
 </div>
 <div class="history"><div class="minor">最近编辑</div><div id="recent">${list()}</div></div>
 <div class="bottom">${btn('config','Settings2','生成设置')}${btn('guide','CircleHelp','使用指南')}
 </div>
</div>`
const status=()=>s.approved?'已终审':validate(s).length?'待修正':'待终审'
function render(){
 studioPage=false
 artPage=Math.min(artPage,pageCount(s)-1)
 app.innerHTML=`<aside>${nav()}</aside>
 <div class="right">
 <header><div>${btn('menu','Menu','','mobile','打开菜单')}<span class="desk">财笺 Studio</span><span class="mobile">财笺 Studio</span>${icon('ChevronRight',14)}<strong>创作工作台</strong></div>
 <div>${icon('CloudCheck',16)}<span id="saved"></span><i></i>${btn('config','Database',remote?'DeepSeek 文案':'本地模式','flat')}</div></header>
 <main><div class="top"><h1>财经图文工作台</h1><div class="actions">${btn('new','Plus','新建创作','outline')}${s.visual?btn('movie','Headphones',s.scene===4?'合成播客视频':'添加配乐','outline'):''}${btn('review','Download','审核并导出','primary')}</div></div>
 <div id="steps"></div><div id="productionNote" role="status">${esc(s.productionNote)}</div>
 <div class="columns">
 <section class="editor">
 <div class="row"><h2>${icon('FilePenLine',19)}稿件编辑</h2>${btn('regen','Sparkles','重新生成','flat')}</div>
 <button class="source" data-act="source">${icon('Layers',19)}<span><b>${scenes[s.scene]}</b> <small>${esc(s.source)}</small></span>${s.sample?'<em>演示数据</em>':''}${icon('ChevronRight',15)}</button>
 <label for="title">标题<small id="tc"></small></label>
 <input id="title" maxlength="36" value="${esc(s.title)}">
 <label for="body">正文<span>${btn('copy','Copy','复制','flat')}<small id="bc"></small></span></label>
 <textarea id="body" maxlength="1800">${esc(s.body)}</textarea>
 <div class="byline">${icon('Sparkles',14)}${esc(s.engine)} · ${s.scene===4?'口播稿':'社媒图文'}${s.edited?' · 已编辑':''}</div>
 <div id="quality"></div>
 </section>
 <section class="preview ${s.visual?'vertical':''}"><div class="row"><h2>${icon('Image',19)}海报预览</h2><div>${btn('artwork','Sparkles',s.visual?'编辑方案':'生图工作流','flat')}<small>${s.visual?'9:16':'3:4'}</small>${btn('zoom','Maximize2','','flat','放大预览')}</div></div>
 <div class="stage"><canvas id="art" role="img" data-act="zoom"></canvas></div>
 ${s.visual?'<div class="artTools">'+pager(artPage,pageCount(s),'slide')+btn('media','Image','配图制作','outline')+'</div><small class="artMeta">'+esc(briefs[s.visual.k][0]+' · '+s.visual.look+' · '+(s.art?.[artPage]?.provider||'本地排版'))+'</small>':`<div class="swatches"><span>配色</span>${themes.map(([name,bg],i)=>btn('theme:'+i,null,'<u style="background:'+bg+'"></u>'+name,i===s.theme?'selected':'')).join('')}</div>`}
 </section>
 </div></main></div>`
 save();update()
}
function update(){
 const errors=validate(s)
 $('steps').innerHTML=progress(3)
 $('tc').textContent=s.title.length+' / 36';$('bc').textContent=s.body.length+' 字'
 $('quality').innerHTML=`<button class="check ${errors.length?'bad':''}" data-act="check"><span>${icon(errors.length?'ShieldAlert':'ShieldCheck',20)}<b>内容检查</b></span><span>${errors.length?errors.length+' 项待修正':s.approved?'人工终审通过':'规则检查通过'}${icon('ChevronRight',15)}</span></button>
 ${errors.length?'<p class="error">'+errors.map(esc).join('，')+'</p>':''}`
 $('recent').innerHTML=list()
 drawPage($('art'),s,artPage)
}
function show(title,html,cls=''){
 modal.className=cls
 modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','X','','flat','关闭')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const footer=(cmd,label,ic='ArrowRight')=>'<footer>'+btn(cmd,ic,label,'primary')+'</footer>'
const msg='<div id="error" class="error" role="alert"></div>'
function topics(){
 show('更多工具',`<div class="bar">${btn('market',null,'三大指数收盘','outline')}${btn('artwork',null,'高级排版','outline')}${btn('new',null,'新建创作','outline')}</div><div class="bar">${btn('manual','SquarePen','录入素材','outline')}${btn('feed','Rss','采集统计局选题','outline')}</div>${msg}<div id="feed"></div>
 <div class="replay">${btn('replay','Play','Agent 纠错回放','outline')}<small>模拟模型输出 · 实际运行校验规则</small></div><p>示例选题 · 模拟数据</p>
 ${samples.map((item,i)=>btn('sample:'+i,['ChartNoAxesCombined','BookOpen','Newspaper','CalendarDays','Headphones'][i],'<span>'+esc(item.topic)+'</span><small>'+scenes[i]+'</small>'+icon('ChevronRight',14),'item')).join('')}`)
}
function source(o,editing=false){
 pending={...o}
 show(editing?'核对原始素材':'确认选题与素材',`
 <div class="pair"><div><label for="scene">内容场景</label><select id="scene">${scenes.map((t,i)=>'<option value="'+i+'" '+(i===o.scene?'selected':'')+'>'+t+'</option>').join('')}</select></div>
 <div><label for="date">资料日期</label><input type="date" id="date" value="${esc(o.date)}"></div></div>
 ${quickMaterials(o)}
 <label for="topic">选题</label><input id="topic" maxlength="36" value="${esc(o.topic)}">
 ${originDetails(o)}
 ${o.scan?'<div id="scanCheck"></div>':''}
 <label for="source">来源 ${o.sample?'<em>模拟数据</em>':''}</label><input id="source" maxlength="80" value="${esc(o.source)}" placeholder="例如公告名称或原文链接">
 <label for="facts">事实清单<small>每行一项，前三项用于海报摘要</small></label>
 <textarea id="facts" maxlength="2500" placeholder="选取资讯或识别截图后会自动填入，也可手动输入。">${esc(o.facts)}</textarea>
 <p>${remote?'确认后将以上素材发送给 DeepSeek 撰写文案，可能消耗 API 额度。':'本地模板生成文案，海报按清单排版。'}${editing?'原稿保留在稿件箱。':''}</p>
 ${msg}<footer class="makeOptions">${o.scan||o.url?.includes('finance.sina.')?btn('toArt','Layers','直接排版 · 本地','outline'):''}${btn('generate','Sparkles',remote?'确认并用 DeepSeek 生成':editing?'确认并另存新稿':'确认素材并生成','primary')}</footer>`)
}
function review(){
 const errors=validate(s)
 show('审核并导出',`<div class="review"><canvas id="mini"></canvas><div><h3>${esc(s.title)}</h3><p>${esc(s.source)} · ${s.date}${s.sample?' · 模拟数据':''}</p><div class="read">${esc(s.body)}</div></div></div>
 <h3>已确认素材</h3>${originDetails(s)}${evidenceView(s)}<div class="read">${esc(s.facts)}</div>
 ${s.originalFacts&&s.originalFacts!==s.facts?'<details><summary>对照导入时的原文</summary><div class="read">'+esc(s.originalFacts)+'</div></details>':''}
 ${errors.length?'<p class="error">'+errors.map(esc).join('<br>')+'</p>'+footer('close','返回修改','PencilLine'):`<p>规则检查通过。请人工核对名称、数字对应关系、时间及海报摘要。${s.sample?'演示内容不可作为真实资讯发布。':''}</p>
 <label class="confirm"><input id="ok" type="checkbox" ${s.approved?'checked':''}>我已核对全部图片、正文与来源，确认${s.sample?'仅作演示':'导出'}</label>
 ${msg}${footer('export','导出图文包 ZIP','Download')}`}`)
 drawPage($('mini'),s,0)
 if(s.visual){
  const strip=document.createElement('div');strip.className='proofStrip'
  $('mini').closest('.review').after(strip)
  for(let i=1;i<pageCount(s);i++){const c=document.createElement('canvas');strip.append(c);drawPage(c,s,i)}
 }
 if($('ok')){let b=modal.querySelector('[data-act=export]');b.disabled=!$('ok').checked;$('ok').onchange=()=>b.disabled=!$('ok').checked}
}
async function exportDoc(){
 if(!$('ok')?.checked||validate(s).length)return
 const current=s,stamp=new Date().toISOString()
 const u=fflate.strToU8,files={}
 for(let i=0;i<pageCount(current);i++){
  const c=document.createElement('canvas'),prefix=current.visual?'配图-'+(i+1):'海报'
  await paintPage(c,current,i,2)
  const png=await new Promise(r=>c.toBlob(r,'image/png'))
  if(!png)throw Error('图片生成失败，请重新尝试')
  files[prefix+'.png']=new Uint8Array(await png.arrayBuffer())
  if(current.visual)files[prefix+'-提示词.txt']=u(imagePrompt(current,i))
  c.width=c.height=0
 }
 if(current.visual?.k===7)files['播客制作.txt']=u(audioBrief(current))
 const blob=new Blob([fflate.zipSync({...files,'正文.txt':u((current.sample?'【模拟数据，仅供演示】\n':'')+current.title+'\n\n'+current.body+'\n\n来源：'+current.source+' '+current.date+'\n'+(current.url||'')+'\n仅供参考，不构成投资建议。'),'审核记录.json':u(JSON.stringify({...current,scene:scenes[current.scene],theme:current.visual?.look||themes[current.theme][0],approved:true,reviewedAt:stamp},null,2))},{level:1})],{type:'application/zip'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(current.sample?'演示-':'')+current.title.replace(/[/\\:*?"<>|]/g,'_')+'.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 current.approved=true;current.reviewedAt=stamp;save();modal.close();render();toast('图文包已生成，包含海报、正文与审核记录')
}
function flow(index){
 const rows=[
 ['选题确认',scenes[s.scene]+' · '+s.topic,s.sample?'内置演示素材':s.evidence?'DeepSeek 分类 · 新浪财经行情核对':s.scan?'App 截图 · 本机文字识别':s.quotes?'新浪财经 · 三项指数日线':s.url?s.source+'\n'+s.url:'人工录入'],
 ['素材整理',s.source+' · '+s.date,lines(s).length+' 条素材\n'+s.facts],
 ['文案生成',s.engine+' · '+scenes[s.scene],(s.trace||[]).join('\n')+'\n当前稿件 · '+s.title+'\n'+s.body],
 s.visual?['配图制作',briefs[s.visual.k][0]+' · '+nPage(s),pathsToArt[s.scene]+'\n'+Array.from({length:pageCount(s)},(_,i)=>(s.art?.[i]?.provider||'本地排版')+' · '+imagePrompt(s,i)).join('\n')]:['海报排版',themes[s.theme][0]+' · 1080 × 1440 px','Canvas 按当前标题及原始清单排版。长文只展示摘要，完整稿件随包导出。'],
 ['人工终审',status(),validate(s).join('\n')|| (s.approved?'已核对并生成图文包。':'数字、乱码和高风险用语初筛通过，仍需人工核对。')]]
 show('工作流记录',`<p>${esc(s.topic)} · ${s.sample?'演示稿':'当前稿件'}</p>`+rows.map(([k,v,detail],i)=>`<details ${i===index?'open':''}><summary><strong>${k}</strong><small>${esc(v)}</small></summary><div class="read">${esc(detail.trim())}</div></details>`).join('')+footer('review','进入终审','ClipboardCheck'))
}
function config(){
 const status=textModel?'文案模型已配置。生成时仅发送选题、来源、日期、素材和必要的修订记录，可能产生费用。':online?'在项目 .env 内填写 DEEPSEEK_API_KEY 后重启服务。':'当前打开的是离线文件。<a href="http://127.0.0.1:4387/" target="_blank" rel="noopener">打开本机工作台</a> 使用已配置的模型。'
 show('生成设置',`<label for="mode">文案引擎</label><select id="mode"><option value="local">本地模板 · 离线可用</option><option value="remote" ${textModel?'':'disabled'} ${remote?'selected':''}>DeepSeek · ${esc(textModel||'未连接')}</option></select>
 <p>${status}</p><p>本地模板不调用模型。DeepSeek 初稿会先通过数字和用语检查，必要时退回修订一次，再由你终审。</p>
 <h3>生图引擎</h3><p>${esc(imageModel||'未配置 OPENAI_API_KEY')}。股票图由 DeepSeek 整理名单并在本地排版。选择 AI 图文时按预告页数发送提示词到 OpenAI，也可只用本地排版。</p>${footer('set','应用设置','Check')}`)
}
function chooseEngine(enabled){
 remote=!!textModel&&enabled
 try{localStorage.setItem('caijian-engine',remote?'deepseek':'local')}catch{}
}
async function api(uri,body){
 const r=await fetch('/api/'+uri,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'请求失败，请重试')
 return data
}
async function run(item,again=false){
 let result=draft(item,again?1-(item.v||0):0)
 if(remote){
  const obj={market:!!item.quotes,topic:item.topic,scene:item.scene,source:item.source,date:item.date,facts:item.facts}
  result=await api('generate',obj)
 }
 const d={...create(item),...result,edited:false,approved:false,reviewedAt:null,trace:result.trace||[]}
 if(d.visual){delete d.art;delete d.productionNote;d.title=item.title;if(!remote)d.body=(again?'根据已确认的清单整理。\n':'')+item.facts}
 docs.unshift(d);s=d;artPage=0;save();modal.close();render();toast('新稿已保存 · '+s.engine)
}
let feed=[]
async function act(cmd,b){
 const [k,arg]=cmd.split(':')
 switch(k){
 case 'solar':await solarPreview();break
 case 'stocks':stockStart(+(arg||0),arg&&brief?.evidence?.topic||'');break
 case 'stockMode':stockStart(+arg,$('sector').value);break
 case 'sector':$('sector').value=sectorExamples[+$('sector').dataset.k][+arg];$('sector').focus();break
 case 'stockExample':openBrief(fromBrief(+$('sector').dataset.k));break
 case 'stockManual':openBrief({...fromBrief(3),sample:false,facts:'',body:'',title:'',topic:'',source:''});break
 case 'buildStock':await planStock();break
 case 'artwork':if(online&&!s.visual&&s.scene===0&&!s.scan)stockStart();else openBrief();break
 case 'scene':if(+arg===0&&online){stockStart();break}if(+arg!==brief.scene)openBrief(fromBrief(+arg?3+(+arg):0),tab);break
 case 'own':{
  const k=brief.visual.k
  openBrief({...s,body:s.facts,scene:sceneFor(k),visual:{...brief.visual,verified:false}},tab);break}
 case 'blank':openBrief({...fromBrief(brief.visual.k),sample:false,source:'',topic:'',title:'',facts:'',body:''},tab);break
 case 'example':openBrief(fromBrief(brief.visual.k),tab);break
 case 'view':tab=arg;previewPage=0;drawEditor();break
 case 'turn':previewPage=+arg;refreshProof();break
 case 'commitArt':commitBrief();break
 case 'copyImagePrompt':await copyPrompt(b);break
 case 'slide':artPage=+arg;render();break
 case 'media':if(validate(s).length){toast('请先修正稿件错误');break}managePage();break
 case 'openai':await requestOpenAI();break
 case 'restore':delete s.art[artPage];edit();modal.close();render();break
 case 'menu':show('工作台菜单',nav(),'drawer');break
 case 'new':modal.close();startPage();break
 case 'movie':moviePanel();break
 case 'tools':modal.close();topics();break
 case 'home':case 'close':modal.close();break
 case 'topics':topics();break
 case 'sina':await loadNews(+arg);break
 case 'quickRank':await loadNews(+$('scene').value===4?4:2);break
 case 'retryNews':await loadNews(rankScene);break
 case 'rankMode':setRank(+arg);break
 case 'newsItem':await readStory(rankItems[+arg].url,true);break
 case 'linkStory':await readStory($('link').value,false);break
 case 'newsScan':uploadScreen(rankScene);break
 case 'scan':uploadScreen($('scene')?+$('scene').value:+arg);break
 case 'market':await marketPanel();break
 case 'dateMarket':await marketPanel($('date').value);break
 case 'retryQuotes':await fetchMarket($('quoteDay').value);break
 case 'makeMarket':if(pending?.quotes&&pending.date===$('quoteDay').value)await run(pending);break
 case 'replay':s=await replay();docs.unshift(s);save();render();flow(2);break
 case 'sample':source(samples[+arg]);break
 case 'manual':source({topic:'',facts:'',source:'',scene:2,date:new Date().toLocaleDateString('sv-SE')});break
 case 'source':s.visual?openBrief(s):source(s,true);break
 case 'toArt':case 'generate':{
 const o={scene:+$('scene').value,sample:!!pending.sample}
 for(const key of ['topic','source','date','facts']){o[key]=$(key).value.trim();if(!o[key])throw Error('请填写选题、来源、日期和事实清单')}
 if(pending.url&&o.source===pending.source){o.url=pending.url;o.headline=pending.headline}
 if(pending.scan)o.scan=true
 if(pending.quotes&&o.source===pending.source&&o.date===pending.date&&o.facts===pending.facts&&o.scene===0)o.quotes=pending.quotes
 if(k==='toArt'){openBrief(sourceBrief({...o,title:o.topic}));break}
 await run(o);break}
 case 'regen':show('重新生成文案','<p>将用原始素材和'+(remote?' DeepSeek 模型（将发送原始素材，可能产生费用）':'另一版本地模板')+'另建一份稿件，当前版本会保留。</p>'+msg+footer('again','生成新版本','Sparkles'));break
 case 'again':await run(s,true);break
 case 'feed':{
 if(!online)throw Error('联网采集需要本地服务，请双击项目中的「启动工作台.command」。')
 feed=await api('feed')
 $('feed').innerHTML='<p>国家统计局 · 按发布日期排序</p>'+feed.map((o,i)=>btn('story:'+i,'Newspaper','<span>'+esc(o.topic)+'</span><small>'+o.date+'</small>','item')).join('');break}
 case 'story':{const o=feed[+arg];source({...o,...await api('story',{path:o.path})});break}
 case 'config':config();break
 case 'set':chooseEngine($('mode').value==='remote');modal.close();if(!studioPage)render();else if($('generateOptions'))refreshOptions();toast(remote?'已切换到 DeepSeek':'已切换到本地模板');break
 case 'theme':if(s.theme!==+arg){s.theme=+arg;edit();render()}break
 case 'drafts':showDrafts();break
 case 'remove':confirmRemoval(new Set([arg]));break
 case 'removePicked':confirmRemoval(new Set([...modal.querySelectorAll('input[name=draft]:checked')].map(x=>x.value)));break
 case 'open':artPage=0;s=docs.find(x=>x.id===arg);modal.close();render();break
 case 'copy':{
 const value=(s.sample?'【模拟数据，仅供演示】\n':'')+s.title+'\n\n'+s.body
 try{await navigator.clipboard.writeText(value);toast('已复制标题和正文')}catch{show('复制文案','<textarea id="manualCopy" readonly>'+esc(value)+'</textarea>');$('manualCopy').select()}
 break}
 case 'flow':flow(+(arg||2));break
 case 'zoom':show(s.visual?'竖版预览 · 第 '+(artPage+1)+' 张':'海报预览 · 1080 × 1440 px','<canvas id="big"></canvas>','zoom');drawPage($('big'),s,artPage);break
 case 'review':review();break
 case 'export':await exportDoc();break
 case 'check':show('内容检查','<p>只检查数字是否出现于素材、部分涨跌幅对应关系、常见乱码和高风险用语。请人工复核语义和来源。</p><div class="read">'+esc(s.facts)+'</div><p class="'+(validate(s).length?'error':'')+'">'+esc(validate(s).join('，')||'规则检查通过，未发现上述问题。')+'</p>'+btn('source','Layers','查看或更新素材','outline')+footer('close','返回编辑','PencilLine'));break
 case 'guide':show('使用指南','<h3>新建创作</h3><p>先选内容类型。股票图只需填行业，新闻和播客可从新浪财经榜点选，理财课及日历可直接粘贴截图。</p><h3>确认素材</h3><p>检查日期、来源与要点。每次收费调用前都会标注模型。也可选本地模板，不调用生图模型。</p><h3>预览与导出</h3><p>可编辑正文，换图，导入音乐或豆包音频合成视频。核对图文后导出 ZIP。稿件箱可勾选多篇删除。最近编辑中的删除也会移除稿件箱里的原稿。</p>'+footer('new','新建创作','Plus'));break
 }
}
function edit(){s.edited=true;s.approved=false;delete s.reviewedAt;save(true)}
document.addEventListener('input',e=>{if(['body','title'].includes(e.target.id)){s[e.target.id]=e.target.value;if(e.target.id==='title'&&s.art){delete s.art;delete s.productionNote;$('productionNote').textContent='';toast('标题已改，配图恢复为本地排版');const a=document.querySelector('.artMeta');if(a)a.textContent='本地排版'}edit();update()}})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled||busyFlow)return
 if(b.dataset.act.startsWith('go-')){await wizardAction(b);return}
 const busy=['newsItem','linkStory','makeMarket','generate','again','feed','story','export','openai','buildStock'].includes(b.dataset.act.split(':')[0])
 const html=b.innerHTML
 if(busy){if($('error'))$('error').textContent='';b.disabled=true;b.textContent='处理中…';modal.inert=true}
 try{await act(b.dataset.act,b)}catch(err){
 const t=err.message==='Failed to fetch'?'本地服务未连接，请重新启动。':err.message
 if($('error')&&modal.open)$('error').textContent=t;else toast(t)
 }finally{if(busy){b.disabled=false;b.innerHTML=html;modal.inert=false}}
})
modal.oncancel=e=>{if(modal.inert)e.preventDefault()}
app.innerHTML='<main><h1>财笺 Studio</h1><p>正在打开创作工作台…</p></main>'
document.fonts.ready.then(()=>{if($('art'))drawPage($('art'),s,artPage)})
function openSection(){
 if(busyFlow)return
 if(modal.open)modal.close()
 if(!location.hash||location.hash==='#new')return startPage()
 if(location.hash==='#stocks')return selectType(0)
 if(location.hash==='#lesson')return selectType(1)
 if(location.hash==='#podcast')return selectType(4)
 if(location.hash==='#sina')return selectType(2)
 if(location.hash==='#scan')return selectType(3)
 if(location.hash==='#solar'||location.hash==='#settings')startPage()
 else render()
 if(location.hash==='#solar'&&online)solarPreview()

 if(location.hash==='#settings')config()

 if(online&&location.hash==='#market')marketPanel()

 if(location.hash==='#artwork'&&online&&!s.visual&&!s.scene&&!s.scan)return stockStart()
 if(location.hash==='#artwork'||location.hash==='#references')openBrief(undefined,location.hash==='#references'?'refs':'local')
}
window.addEventListener('hashchange',openSection)
if(location.protocol.startsWith('http'))api('config').then(x=>{online=!!x.studio;hasSolar=!!x.solar;scanReady=!!x.ocr;textModel=x.textModel;hasRefs=!!x.refs;imageModel=x.imageModel
 sinaMac=!!x.sinaMac
 let localOnly=false
 try{localOnly=localStorage.getItem('caijian-engine')==='local'}catch{}
 remote=!!textModel&&!localOnly
}).catch(()=>{}).finally(openSection)
else openSection()
