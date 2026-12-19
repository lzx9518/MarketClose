// One file for interviews without a local server. Source and third-party licences are included.
const fs=require('node:fs')
let html=fs.readFileSync('web/index.html','utf8')
const read=name=>fs.readFileSync('web/'+name,'utf8')
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css').replace('vendor/plex.woff2','data:font/woff2;base64,'+fs.readFileSync('web/vendor/plex.woff2').toString('base64'))+'</style>')
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>'+read(name).replaceAll('</script','<\\/script')+'\n</script>')
for(const n of ['plex','lucide','zip'])html+='\n<!-- '+read('vendor/'+n+'-LICENSE').replaceAll('--','—')+' -->'
fs.writeFileSync('财笺工作台.html',html)
