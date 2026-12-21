let hasSolar=false
const sectorExamples=[['光伏','半导体','锂电池'],['人形机器人','商业航天','新能源汽车','可控核聚变'],['脑机接口','数据中心','人工智能']]
function stockStart(k=0,topic=''){
 if(!online)return openBrief(fromBrief(k))
 if(![0,1,2].includes(k))k=0
 show('股票信息可视化',`<div class="modes">${['产业图谱','硬件拆分','概念介绍'].map((name,i)=>btn('stockMode:'+i,null,'<b>'+name+'</b><small>'+['上中下游 · 每组至多四家','核心部件 · 虚线关联','一句话定义 · 公司清单'][i]+'</small>',i===k?'on':'')).join('')}</div>
 <label for="sector">行业或概念名</label><input id="sector" list="concepts" autocomplete="off" maxlength="24" value="${esc(topic)}" placeholder="例如${sectorExamples[k].join('、')}"><datalist id="concepts"></datalist>
 <div class="suggest">${sectorExamples[k].map((v,i)=>btn('sector:'+i,null,v,'flat')).join('')}</div>
 <small id="catalogHint">正在读取新浪财经概念目录…</small>
 <p>DeepSeek 按行业整理 A 股、港股候选，新浪财经核对简称和代码。你可以先看排版，再确认业务分类。</p>
 <div class="route">${textModel?'本次仅调用 DeepSeek，可能消耗额度。OpenAI 生图另行确认。':'未配置 DEEPSEEK_API_KEY，可先用自选名单。'}</div>${msg}
 ${hasSolar?'<div class="sourceNote">'+btn('solar','Image','对比光伏实测成图与本地排版 · 不调用模型','flat')+'</div>':''}
 <footer class="stockFoot">${btn('stockManual',null,'使用自选名单','flat')}${btn('stockExample',null,'查看示例','flat')}${btn('buildStock','Sparkles','生成图谱预览','primary')}</footer>`,'sectorPanel')
 const field=$('sector'),hint=$('catalogHint'),go=modal.querySelector('[data-act=buildStock]')
 field.dataset.k=k
 go.disabled=!textModel
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!modal.inert){e.preventDefault();go.click()}}
 field.focus()
 api('concepts').then(({list})=>{
  if(!hint.isConnected)return
  $('concepts').innerHTML=list.map(x=>'<option value="'+esc(x.name)+'"></option>').join('')
  hint.textContent='新浪财经 · '+list.length+' 个概念可选，也可直接输入行业名称'
 }).catch(()=>hint.textContent='概念目录暂不可用，仍可直接输入行业名称')
}
async function planStock(){
 const field=$('sector'),topic=field.value.trim(),k=+field.dataset.k
 if(!topic)throw Error('输入行业或概念名即可，无需填写证券。')
 const data=await api('stocks',{topic,k})
 if(!field.isConnected)return
 showStockPlan(data)
}
function showStockPlan(data){
 const d=fromBrief(data.k)
 Object.assign(d,{topic:data.title,title:data.title,source:data.source,date:data.date,sample:false,
  facts:data.facts,body:data.facts,originalFacts:data.facts,evidence:data.evidence})
 openBrief(d)
}
function evidenceView(d){
 const e=d.evidence
 if(!e)return ''
 const board=e.board&&/^https:\/\/vip\.stock\.finance\.sina\.com\.cn\/quotes_service\//.test(e.board)
 return '<details class="evidence"><summary>核对初稿来源 · '+e.items.length+' 家通过行情匹配'+(e.excluded?'，排除 '+e.excluded+' 条':'')+'</summary><p>'+
 (board?'<a href="'+esc(e.board)+'" target="_blank" rel="noopener">新浪财经板块参考</a>。':'未读取到对应的新浪财经板块明细。')+
 '下列为初稿匹配结果。业务归类来自 DeepSeek，需复核。后续手改的名单未联网复验。</p>'+
 e.items.map(q=>/^https:\/\/(?:stock\.)?finance\.sina\.com\.cn\//.test(q.url)?'<a target="_blank" rel="noopener noreferrer" href="'+esc(q.url)+'">'+esc(q.name+' '+q.code+' · '+q.date)+' ↗</a>':'').join('')+'</details>'
}

async function solarPreview(){
 if(!hasSolar)return stockStart()
 show('光伏产业链图谱 · 实测记录','<p>读取本机保存的图谱…</p>'+msg)
 const state=$('error')
 try{
  const plan=await api('solar.json')
  if(!state.isConnected)return
  const d={...fromBrief(0),...plan,sample:false,body:plan.facts}
  show('光伏产业链图谱 · 实测记录',`<div class="comparison">
   <div><h3>OpenAI · GPT Image</h3><a href="/api/solar.png" target="_blank" rel="noopener"><img src="/api/solar.png" alt="光伏产业链图谱，点击查看 4K 原图"></a></div>
   <div><h3>财笺 · 本地排版</h3><canvas id="solarLocal"></canvas></div></div>
   <p>行情日期 ${esc(d.date)}。两张图使用同一份名单。OpenAI 图中上海电力的水坝配图与光伏运营标签不符，请在发布前核对。查看记录不会调用模型。</p>
   ${evidenceView(d)}<footer class="makeOptions"><a class="import" href="/api/solar.png" download="光伏产业链图谱-OpenAI.png">下载 4K 原图</a>${btn('stocks','Layers','换个行业','outline')}${btn('reuseSolar','SquarePen','编辑名单与排版','primary')}</footer>`,'compareDialog')
  paintVertical($('solarLocal'),d,0,2)
  modal.querySelector('[data-act=reuseSolar]').onclick=()=>showStockPlan(plan)
 }catch(e){state.textContent=e.message}
}
