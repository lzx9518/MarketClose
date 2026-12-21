// Render a local video from the saved pages, using the imported audio clock.
function moviePanel(){
 const podcast=s.scene===4,d=s
 show(podcast?'合成播客视频':'添加配乐',`<p>${podcast?'复制口播稿到豆包制作音频，导出后在这里选择音频文件。':'选择你有使用权的音乐。'}音频只在本机处理，${pageCount(d)} 张图将均分播放时间。</p>
 ${podcast?btn('copy','Copy','复制口播稿','outline')+'　<a href="https://www.doubao.com/" target="_blank" rel="noreferrer">打开豆包 ↗</a>':''}
 <label for="song">${podcast?'豆包播客音频':'背景音乐'}</label><input id="song" type="file" accept="audio/*"><audio controls id="listen" hidden></audio>
 <label class="confirm"><input id="cut" type="checkbox" ${podcast?'checked':''}>跳过开头 4 秒${podcast?'（有欢迎语时适用）':''}</label>
 <p>合成需要与音频等长的时间，保持当前页面在前台。也可导出图文包后在剪映中继续编辑。</p>
 <label class="confirm"><input type="checkbox" id="movieOK">已检查图文和音频，确认用于视频</label>
 ${msg}<div role="status" id="movieState"></div><div class="bar"><button class="primary" id="record">开始合成</button><button id="stop" class="outline" hidden>取消合成</button></div><div id="movieOut"></div>`,'movieTools')
 const urls=[],makeURL=b=>{const u=URL.createObjectURL(b);urls.push(u);return u}
 const input=$('song'),go=$('record'),stop=$('stop'),state=$('movieState'),out=$('movieOut')
 let abort
 const clear=()=>{out.innerHTML='';state.textContent='';$('movieOK').checked=false}
 input.onchange=()=>{clear();if(input.files.length){$('listen').src=makeURL(input.files[0]);$('listen').hidden=false}}
 $('cut').onchange=clear
 modal.addEventListener('close',()=>{abort?.();urls.forEach(URL.revokeObjectURL)},{once:true})
 stop.onclick=()=>abort?.()
 go.onclick=async()=>{
  const error=$('error'),file=input.files[0],offset=$('cut').checked?4:0
  if(!file||!$('movieOK').checked||validate(d).length){error.textContent='请先选择音频、修正稿件错误并勾选确认。';return}
  if(!window.MediaRecorder||!window.AudioContext){error.textContent='当前浏览器不支持本地合成，可用 Chrome 或在剪映中制作。';return}
  $('listen').pause();go.disabled=input.disabled=$('cut').disabled=true
  stop.hidden=false;error.textContent='';out.innerHTML='';state.textContent='正在准备图片及音轨…'
  let ctx,stream,rec,tick,cancelled=false
  abort=()=>{cancelled=true;if(rec?.state==='recording')rec.stop()}
  try{
   ctx=new AudioContext();await ctx.resume()
   const audio=await ctx.decodeAudioData(await file.arrayBuffer())
   const duration=audio.duration-offset
   if(duration<=0)throw Error('音频不足 4 秒，请取消跳过片头。')
   const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920
   const g=canvas.getContext('2d'),pages=[]
   for(let i=0;i<pageCount(d);i++){
    const pic=document.createElement('canvas')
    await paintPage(pic,d,i)
    const frame=document.createElement('canvas');frame.width=1080;frame.height=1920
    frame.getContext('2d').drawImage(pic,0,0,1080,1920);pages.push(frame)
   }
   if(cancelled)return
   const dest=ctx.createMediaStreamDestination(),src=ctx.createBufferSource()
   src.buffer=audio;src.connect(dest)
   g.drawImage(pages[0],0,0)
   stream=canvas.captureStream(15);stream.addTrack(dest.stream.getAudioTracks()[0])
   const mimeType=['video/mp4;codecs=avc1.42E028,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   if(!mimeType)throw Error('当前浏览器无法编码视频，请切换 Chrome。')
   const blobs=[]
   rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:4500000})
   rec.ondataavailable=e=>{if(e.data.size)blobs.push(e.data)}
   await new Promise((res,rej)=>{
    rec.onstop=res;rec.onerror=()=>rej(Error('视频编码失败，请切换 Chrome。'))
    src.onended=()=>{if(rec.state==='recording')rec.stop()}
    const start=ctx.currentTime
    rec.start(1000);src.start(start,offset)
    tick=setInterval(()=>{
     const f=Math.min(1,(ctx.currentTime-start)/duration)
     g.drawImage(pages[Math.min(pages.length-1,Math.floor(f*pages.length))],0,0)
     state.textContent='合成进度 '+Math.floor(f*100)+'%'
    },66)
   })
   if(cancelled){state.textContent='已取消';return}
   if(!blobs.length)throw Error('未录制到视频')
   const ext=mimeType.includes('mp4')?'mp4':'webm',url=makeURL(new Blob(blobs,{type:'video/'+ext}))
   state.textContent='合成完成 · '+duration.toFixed(1)+' 秒'
   out.innerHTML='<video controls src="'+url+'"></video><a class="import" download="'+esc(d.title)+'.'+ext+'" href="'+url+'">下载视频</a>'
  }catch(e){error.textContent=e.message;state.textContent=''}
  finally{clearInterval(tick);stream?.getTracks().forEach(t=>t.stop());ctx?.close();stop.hidden=true;go.disabled=input.disabled=false;if(state.isConnected)$('cut').disabled=false}
 }
}
