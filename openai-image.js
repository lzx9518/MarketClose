const fs=require('node:fs'),path=require('node:path'),{parseEnv}=require('node:util')
const model=process.env.OPENAI_IMAGE_MODEL||'gpt-image-2.5-sunburst'
function key(){
 try{
  const local=parseEnv(fs.readFileSync(path.join(__dirname,'.env'),'utf8'))
  if(Object.hasOwn(local,'OPENAI_API_KEY'))return local.OPENAI_API_KEY.trim()
 }catch{}
 return process.env.OPENAI_API_KEY?.trim()
}
function configured(){return !!key()}
async function generateImage(prompt,send=fetch,token=key()){
 if(!token)throw Error('请在本地 .env 设置 OPENAI_API_KEY 后刷新页面')
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>5000)throw Error('生图提示词不能为空或超过 5000 字')
 let response
 try{
  response=await send('https://api.openai.com/v1/images/generations',{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(300000),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({model,prompt,n:1,size:'2160x3840',quality:'high',output_format:'png'})
  })
 }catch{throw Error('OpenAI 连接中断或超时，未自动重试。请先核对用量再决定是否重试。')}
 const raw=await response.json().catch(()=>({}))
 if(!response.ok){
  const code=raw.error?.code||raw.error?.type
  if(response.status===429)throw Error(explain429(code,raw.error?.message,response.headers))
  const specific={billing_hard_limit_reached:'已达到 API 账单上限，请检查 OpenAI API 余额及消费上限',insufficient_quota:'OpenAI API 余额或可用额度不足，请检查 API 账单',content_policy_violation:'请调整生图提示词',model_not_found:'当前项目不可用此生图模型'}
  const status={400:'请检查图像参数或 API 账单',401:'请检查 OPENAI_API_KEY',402:'请检查 API 余额',403:'请核对模型权限和组织验证',404:'当前项目无法访问生图模型',429:'请核对 API 额度或速率限制'}
  throw Error('OpenAI 返回 '+response.status+'，'+(specific[code]||status[response.status]||'服务暂不可用')+'。已保留本地排版。')
 }
 const data=raw.data?.[0]?.b64_json
 if(typeof data!=='string'||!data.startsWith('iVBORw0KGgo')||data.length>42666668)throw Error('OpenAI 未返回可用的 PNG 或文件大于 32 MB，已保留原图。')
 return {model,type:'image/png',data}
}
function explain429(code,message='',headers){
 const limits={
  credit_balance_exhausted:'组织的 API 预付余额已用完，请先检查账单余额',
  insufficient_quota:'可用 API 配额不足，请检查余额和消费上限',
  billing_hard_limit_reached:'触及 API 账单硬上限，请检查组织账单',
  project_spend_limit_exceeded:'项目消费达到上限，请查看项目限额',
  organization_spend_limit_exceeded:'组织消费达到上限，请查看组织限额',
  api_key_spend_limit_exceeded:'当前密钥消费达到上限，请查看密钥限额',
  organization_usage_limit_exceeded:'组织使用量达到上限，请查看组织用量',
  rate_limit_error:'请求过快，请降低生图频率',
  rate_limit_exceeded:'触及模型速率限制，请检查每分钟图片或请求限额'
 }
 const seconds=Number(headers?.get('retry-after'))
 const reason=Object.hasOwn(limits,code)?limits[code]:
  /quota|billing|balance|credits/i.test(message)?limits.insufficient_quota:
  /rate.limit|requests per min|images per min/i.test(message)?limits.rate_limit_exceeded:
  '服务未明确原因，请核对 API 余额、项目限额和生图速率'
 return 'OpenAI 429 · '+reason+(seconds>0&&seconds<86400?'。建议至少等待 '+Math.ceil(seconds)+' 秒':'')+
  (typeof code==='string'&&/^[a-z_]{2,55}$/.test(code)?'（'+code+'）':'')+'。未重试，已保留原稿。'
}
module.exports={configured,model,generateImage,explain429}
