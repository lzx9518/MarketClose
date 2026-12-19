// Node fetch does not pick up macOS network settings by default. Only use an
// already-enabled local HTTPS proxy when no explicit environment override exists.
const {execFileSync}=require('node:child_process')
const http=require('node:http')
function localProxy(settings){
 const values=Object.fromEntries([...settings.matchAll(/^\s*(HTTPS(?:Enable|Proxy|Port))\s*:\s*(\S+)\s*$/gm)].map(m=>[m[1],m[2]]))
 const {HTTPSEnable,HTTPSProxy,HTTPSPort}=values
 if(HTTPSEnable!=='1'||!['localhost','127.0.0.1'].includes(HTTPSProxy)||!/^\d{1,5}$/.test(HTTPSPort)||+HTTPSPort>65535||+HTTPSPort<1)return null
 return 'http://'+HTTPSProxy+':'+HTTPSPort
}
function configureNetwork(){
 if(typeof http.setGlobalProxyFromEnv!=='function'||process.env.CAIJIAN_SYSTEM_PROXY==='0')return
 const env={...process.env}
 if(!env.HTTPS_PROXY&&!env.https_proxy&&process.platform==='darwin'){
  try{
   const proxy=localProxy(execFileSync('/usr/sbin/scutil',['--proxy'],{encoding:'utf8',timeout:1400,env:{}}))
   if(proxy)env.HTTPS_PROXY=proxy
  }catch{}
 }
 if(!env.HTTPS_PROXY&&!env.https_proxy)return
 env.NO_PROXY=env.no_proxy=[env.NO_PROXY||env.no_proxy,'localhost','127.0.0.1'].filter(Boolean).join(',')
 http.setGlobalProxyFromEnv(env)
}
module.exports={localProxy,configureNetwork}
