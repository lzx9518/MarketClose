// This editor shares the current project, draft store and export with the writing view.
let hasRefs=false,imageModel=null,refs={},brief,tab='local',previewPage=0,artPage=0
const getRef=n=>refs[n]||(hasRefs?'/api/reference/'+n:'')
const options=(list,current)=>list.map((t,i)=>'<option value="'+i+'" '+(current===i?'selected':'')+'>'+esc(t)+'</option>').join('')
const stepsOf=k=>['产业环节 名称 代码 业务标签','核心部件 名称 代码','第一行写定义，之后每行写名称和代码','每行填写名称和代码','每行一页，用「｜」分隔小标题与正文','每行一条已核实的新闻要点','每行填写日期和对应事件','每行一张图，按音频内容排列'][k]
function openBrief(item,view='local'){
 const imported=!s.sample&&(s.scan||s.url?.includes('finance.sina.'))
 brief=structuredClone(item||(s.visual?s:imported?sourceBrief(s):fromBrief(s.scene?3+s.scene:0)))
 tab=view;previewPage=0
 drawEditor()
}
function drawEditor(){
 const k=brief.visual.k,stock=k<4
 show('生图工作流',`<div class="recipeNav">${scenes.map((name,i)=>btn('scene:'+i,null,name,brief.scene===i?'picked':'')).join('')}</div>
 <div class="recipeGrid"><div class="fields">
 <div class="route">${pathsToArt[brief.scene]}</div>
 ${stock?'<label for="kind">股票图类型</label><select id="kind">'+options(briefs.slice(0,4).map(a=>a[0]),k)+'</select>':''}
 ${online?'<div class="sourceNote">'+(stock?btn('stocks:'+(k<3?k:0),'Layers','按行业生成名单','flat'):'')+([2,4].includes(brief.scene)?btn('sina:'+brief.scene,'Newspaper','从新浪财经新闻榜选取','flat'):'')+btn('scan:'+brief.scene,'Image','识别 App 截图','flat')+'</div>':''}
 <div class="starter">${btn('own',null,'用当前稿件','flat')}${btn('blank',null,'录入新素材','flat')}${btn('example',null,'载入示例','flat')}</div>
 <label for="vTitle">画面标题 ${brief.sample?'<em>演示素材</em>':'<small>自有素材</small>'}</label>
 <input id="vTitle" maxlength="36" value="${esc(brief.title)}">
 <div class="pair"><div><label for="vSource">资料来源</label><input id="vSource" maxlength="32" value="${esc(brief.source)}"></div><div><label for="vDate">资料日期</label><input id="vDate" type="date" value="${esc(brief.date)}"></div></div>
 <label for="vFacts">${stock?'证券名单':'配图素材'}<small>${stepsOf(k)}</small></label>
 <textarea id="vFacts" spellcheck="false" maxlength="1800" placeholder="${esc(briefs[k][4])}">${esc(brief.facts)}</textarea>
 ${brief.originalFacts&&brief.originalFacts!==brief.facts?'<details><summary>已摘选适合版面的短句，展开核对完整素材</summary><div class="read">'+esc(brief.originalFacts)+'</div></details>':''}
 ${evidenceView(brief)}
 ${stock?'<small>SH / SZ / BJ 加六位数字，HK 加五位数字。每行一家公司。</small>':''}
 ${stock&&!brief.sample?'<label class="confirm"><input type="checkbox" id="verified" '+(brief.visual.verified?'checked':'')+'>已核对简称、代码、业务归类和上市状态</label>':''}
 <div class="pair"><div><label for="look">视觉风格</label><select id="look">${options(looks,looks.indexOf(brief.visual.look))}</select></div>
 <div><label for="more">补充风格词</label><input id="more" maxlength="100" value="${esc(brief.visual.extra)}" placeholder="如弥散光、立体图标"></div></div>
 <div id="issues"></div>
 </div><div class="proof">
 <div class="tabs">${[['local','排版预览'],['prompt','提示词'],['refs','文档图例']].map(([key,name])=>btn('view:'+key,null,name,tab===key?'picked':'')).join('')}</div>
 <div id="output"></div>
 </div></div>
 <div class="recipeFoot"><small>保存为新稿，原稿保留。可在稿件中点「配图制作」使用 OpenAI 或导入成图。</small>${btn('commitArt','Layers','生成排版稿','primary')}</div>`,'recipes')
 $('kind')?.addEventListener('change',e=>switchKind(+e.target.value))
 for(const id of ['vTitle','vSource','vDate','vFacts','verified','look','more'])$(id)?.addEventListener('input',e=>{
  if(['vSource','vFacts','vDate','vTitle'].includes(id)&&$('verified'))$('verified').checked=false
  syncBrief();refreshProof()
 })
 refreshProof()
}
function switchKind(k){
 if(brief.evidence&&k<3)return stockStart(k,brief.evidence.topic)
 if(brief.sample&&brief.facts===briefs[brief.visual.k][4]&&brief.title===briefs[brief.visual.k][1])return openBrief(fromBrief(k),tab)
 brief.scene=sceneFor(k);brief.visual={...fromBrief(k).visual};previewPage=0;drawEditor()
}
function syncBrief(){
 brief.title=brief.topic=$('vTitle').value.trim()
 brief.date=$('vDate').value;brief.source=$('vSource').value.trim()
 brief.facts=brief.body=$('vFacts').value.trim()
 Object.assign(brief.visual,{look:looks[+$('look').value],extra:$('more').value.trim(),verified:!!$('verified')?.checked})
}
function pager(i,count,tag='turn'){
 return count>1?'<div class="pager">'+btn(tag+':'+((i+count-1)%count),null,'上一张','flat')+'<span>'+(i+1)+' / '+count+'</span>'+btn(tag+':'+((i+1)%count),null,'下一张','flat')+'</div>':''
}
function refreshProof(){
 const k=brief.visual.k,errors=validate(brief)
 const ids=briefs[k][5],refsTab=tab==='refs',n=refsTab?ids.length:pageCount(brief)
 previewPage=Math.min(Math.max(0,n-1),previewPage)
 $('issues').className=errors.length?'error':'valid'
 $('issues').textContent=errors.length?errors.slice(0,3).join('。'):k<4?parseList(brief).items.length+' 家公司 · 格式与重复检查通过':'素材格式通过 · 共 '+nPage(brief)
 modal.querySelector('[data-act="commitArt"]').disabled=!!errors.length
 const output=$('output')
 if(refsTab){
  const url=getRef(ids[previewPage])
  output.innerHTML=(url?'<img class="examplePic" alt="方法文档图例" src="'+url+'">'+pager(previewPage,n)+'<small>历史图例，仅供参考。不作为证券资料或稿件导出。</small>':'<p>选择原始《生图方法文档(终).docx》查看对应图例。文件仅在当前浏览器解析。</p>')+
   '<label class="import">载入本地图例<input id="refFile" type="file" accept=".docx"></label><div class="error" id="refError"></div>'
  $('refFile').onchange=loadRefs
  return
 }
 if(errors.length&&!(brief.evidence&&errors.length===1&&errors[0].includes('上市状态'))){output.innerHTML='<p>请先修正左侧素材，再生成排版与提示词。</p>';return}
 if(tab==='prompt'){
  output.innerHTML='<div class="promptBlock" id="promptText">'+esc(imagePrompt(brief,previewPage))+'</div>'+pager(previewPage,n)+btn('copyImagePrompt','Copy','复制本页提示词','outline')+(k===7?'<details><summary>豆包与剪映</summary><p>'+esc(audioBrief(brief))+'</p></details>':'')
 }else{
  output.innerHTML='<canvas id="proofPic"></canvas>'+pager(previewPage,n)+'<small>9:16 本地排版 · 详细风格词用于 OpenAI</small>'
  paintVertical($('proofPic'),brief,previewPage)
 }
}
const nPage=d=>pageCount(d)+' 张'
async function loadRefs(e){
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>80000000)throw Error()
  let total=0
  const raw=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:f=>{
   if(!/^word\/media\/image([1-9]|1[0-9]|2[0-8])\.(png|jpeg)$/.test(f.name))return false
   total+=f.originalSize;return total<90000000
  }})
  if(Object.keys(raw).length!==28)throw Error()
  Object.values(refs).forEach(URL.revokeObjectURL)
  refs={}
  for(const [name,bytes] of Object.entries(raw))refs[name.match(/image(\d+)/)[1]]=URL.createObjectURL(new Blob([bytes],{type:'image/'+name.split('.').pop()}))
  refreshProof()
 }catch{$('refError').textContent='未识别到完整的 28 张图例，请选用原始文档。'}
}
function commitBrief(){
 syncBrief()
 if(validate(brief).length)return refreshProof()
 const {title,source,date,sample,visual,scene,facts}=brief
 const d=create({topic:title,source,date,sample,visual,scene,facts})
 d.body=facts;d.engine='人工素材 · 本地排版'
 if(brief.evidence){d.evidence=brief.evidence;d.originalFacts=brief.originalFacts;d.engine='DeepSeek 分类 · 本地排版'}
 if(brief.source===(brief.originalSource||s.source)){
  if(brief.url){d.url=brief.url;d.headline=brief.headline}
  if(brief.scan)d.scan=true
  if(brief.originalFacts)d.originalFacts=brief.originalFacts
 }
 docs.unshift(d);s=d;artPage=0;save();modal.close();render();toast('排版稿已存入稿件箱 · '+nPage(s))
}
async function copyPrompt(b){
 const str=$('promptText').innerText
 try{await navigator.clipboard.writeText(str);b.textContent='已复制'}catch{
  const range=document.createRange();range.selectNodeContents($('promptText'));getSelection().removeAllRanges();getSelection().addRange(range);b.textContent='文字已选中，请复制'
 }
}
const images=new Map()
async function releaseArtwork(removed,kept){
 const ids=rows=>rows.flatMap(d=>Object.values(d.art||{}).map(a=>a?.id).filter(Boolean))
 const unused=new Set(ids(removed))
 for(const id of ids(kept))unused.delete(id)
 if(!unused.size)return
 await imageStore([...unused],null)
 for(const id of unused){images.get(id)?.close();images.delete(id)}
}
async function imageStore(id,blob){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('caijian-artwork',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('pictures')
  req.onerror=()=>reject(Error('无法打开本地图片库'))
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('pictures',blob===undefined?'readonly':'readwrite')
   const store=tx.objectStore('pictures')
   let query
   if(blob===null){for(const key of id)store.delete(key)}
   else query=blob?store.put(blob,id):store.get(id)
   tx.oncomplete=()=>{db.close();resolve(query?.result)}
   tx.onabort=()=>{db.close();reject(Error('本地图片存储失败'))}
  }
 })
}
async function getImage(id){
 if(!images.has(id)){
  const blob=await imageStore(id)
  if(!blob)throw Error('本机缺少该图，请重新导入或恢复本地排版')
  images.set(id,await createImageBitmap(blob))
 }
 return images.get(id)
}
async function paintPage(c,d,p=0,scale=1){
 if(!d.visual)return paint(c,d)
 const id=d.art?.[p]?.id
 c.dataset.key=d.id+'-'+p+'-'+id
 if(!id)return paintVertical(c,d,p,scale)
 const image=await getImage(id)
 if(c.dataset.key!==d.id+'-'+p+'-'+id)return
 c.width=image.width;c.height=image.height;c.getContext('2d').drawImage(image,0,0)
}
function drawPage(c,d,p=0){
 paintPage(c,d,p).catch(e=>{c.width=0;toast(e.message)})
}
function managePage(){
 const existing=s.art?.[artPage]
 show('配图制作 · 第 '+(artPage+1)+' 张',`<p>本页使用${esc(existing?.provider||'本地排版')}。如有错字，请根据原始提示词整张重生，再核对名称与数字。</p>
 <div class="promptBlock" id="promptText">${esc(imagePrompt(s,artPage))}</div>
 <div class="imageButtons">${btn('copyImagePrompt','Copy','复制提示词','outline')}<label class="import">导入 9:16 成图<input id="userImage" type="file" accept="image/png,image/jpeg,image/webp"></label>
 ${existing?btn('restore','RotateCcw','恢复本地排版','flat'):''}</div>
 ${imageModel?'<p>点击生成会把上方提示词发送至 OpenAI '+esc(imageModel)+'，可能产生费用。每次仅生成这一页。</p>'+btn('openai','Sparkles','用 OpenAI 生成本页 · 4K','primary'):'<p>本机 .env 中配置 OPENAI_API_KEY 后刷新即可使用 OpenAI 生图。</p>'}${msg}<div id="billLinks" hidden><a href="https://platform.openai.com/settings/organization/billing/overview" target="_blank" rel="noreferrer">查看 API 账单 ↗</a>　<a href="https://platform.openai.com/settings/organization/limits" target="_blank" rel="noreferrer">查看速率和用量上限 ↗</a></div>`)
 $('userImage').onchange=async e=>{
  if(!e.target.files[0])return
  modal.inert=true
  try{await replaceImage(e.target.files[0],'本地导入')}catch(e){$('error').textContent=e.message}finally{modal.inert=false}
 }
}
async function replaceImage(blob,provider){
 if(blob.size>32000000||!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('请使用 32 MB 以内的 PNG、JPEG 或 WebP')
 const pic=await createImageBitmap(blob)
 if(Math.abs(pic.width/pic.height-9/16)>0.015||pic.width*pic.height>16500000){pic.close();throw Error('请导入 9:16 竖图，尺寸不超过 1650 万像素')}
 const id=crypto.randomUUID()
 await imageStore(id,blob);images.set(id,pic)
 s.art??={};s.art[artPage]={id,provider,width:pic.width,height:pic.height}
 if(s.productionNote){
  const missing=Array.from({length:pageCount(s)},(_,i)=>s.art[i]?null:i+1).filter(Boolean)
  if(missing.length)s.productionNote='第 '+missing.join('、')+' 页仍使用本地排版，可在配图制作中逐页补图。'
  else delete s.productionNote
 }
 edit();modal.close();render();toast('已替换本页，请重新核对并终审')
}
async function requestOpenAI(){
 if(!imageModel||validate(s).length)throw Error('请检查生图设置和素材')
 let data
 try{data=await api('image',{prompt:imagePrompt(s,artPage)})}
 catch(e){if($('billLinks')&&/429|账单|额度/.test(e.message))$('billLinks').hidden=false;throw e}
 const bytes=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0))
 await replaceImage(new Blob([bytes],{type:data.type}),data.model)
}
