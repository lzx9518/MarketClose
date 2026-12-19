const model=process.env.GEMINI_IMAGE_MODEL||'gemini-nano-banana-3'
async function generateImage(prompt,send=fetch){
 if(!process.env.GEMINI_API_KEY)throw Error('请在本地 .env 配置 GEMINI_API_KEY 并重启服务')
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>5000)throw Error('生图提示词不能为空或超过 5000 字')
 let response
 try{
  response=await send('https://generativelanguage.googleapis.com/v1beta/interactions',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(150000),
   headers:{'Content-Type':'application/json','Api-Revision':'2026-05-20','x-goog-api-key':process.env.GEMINI_API_KEY},
   body:JSON.stringify({model,input:prompt,store:false,response_format:{type:'image',mime_type:'image/png',aspect_ratio:'9:16',image_size:'4K'}})
  })
 }catch{throw Error('Gemini 无法连接或已超时，请检查服务后再试。')}
 if(!response.ok)throw Error('Gemini 返回 '+response.status+'，请检查模型、额度及密钥。未替换原图。')
 const raw=await response.json()
 const results=[raw.output_image,...(raw.outputs||[]),...(raw.steps||[]).flatMap(x=>[x,...[x.content].flat()])]
 const image=results.find(x=>x?.data&&['image/png','image/jpeg','image/webp'].includes(x.mime_type))
 if(!image)throw Error('Gemini 未返回可用图片，请检查提示词。')
 return {model,type:image.mime_type,data:image.data}
}
module.exports={model,generateImage}
