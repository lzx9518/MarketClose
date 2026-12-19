// All text is typeset from the approved source or the current headline.
const themes=[['深海','#082e35','#f8fff9','#8cf2c9','#bee1d8'],['纸白','#f7f4ea','#172f33','#146f65','#435e61'],['朱红','#822b26','#fff9e9','#ffd09e','#ffe3ce']]
function paint(c,s){
 const g=c.getContext('2d'),[label,bg,ink,bright,pale]=themes[s.theme]
 const W=c.width=1080,H=c.height=1440
 function text(str,x,y,size,col=ink,wt=500,width=940,align='left'){
  g.fillStyle=col;g.textAlign=align;g.font=wt+' '+size+'px "IBM Plex Sans","PingFang SC",sans-serif'
  g.fillText(str,x,y,width)
 }
 function rule(y,opacity=0.34){g.globalAlpha=opacity;g.fillStyle=pale;g.fillRect(67,y,946,2);g.globalAlpha=1}
 function cut(t,n){return Array.from(t).length>n?Array.from(t).slice(0,n-1).join('')+'…':t}
 g.fillStyle=bg;g.fillRect(0,0,W,H)
 for(let i=0;i<3;i++){g.fillStyle=bright;g.fillRect(68+18*i,95-i*11,12,21+i*11)}
 text('财笺  /  '+english[s.scene],143,111,35,ink,600,520)
 text(s.date.replaceAll('-','.'),1010,111,37,pale,500,330,'right')
 rule(159)
 const title=s.title.trim().replace(/[\r\n]+/g,' ')||'待编辑'
 const words=Array.from(title)
 let pivot=words.length<=6?words.length:Math.ceil(words.length/2)
 if(title.includes('｜')&&title.indexOf('｜')<10)pivot=title.indexOf('｜')+1
 const a=words.slice(0,pivot).join('').replace(/｜$/,''),b=words.slice(pivot).join('')
 const size=Math.min(150,Math.floor(915/Math.max(a.length,b.length,1)))
 text(a,62,b?336:421,size,ink,800,926)
 if(b)text(b,62,504,size,ink,800,926)
 // Fine engraved topographic lines are decorative, never plotted as price data.
 g.save()
 g.fillStyle=bright;g.beginPath();g.arc(866,541,71,0,Math.PI*2);g.fill()
 for(let j=0;j<3;j++){
  for(let i=0;i<=44;i++){
   g.beginPath()
   for(let x=-5;x<=1090;x+=4){
    let t=x/1080,p=i/44
    let y=608+j*97+p*172+Math.sin(6*t+j*2.6+p)*80+Math.cos(12*t+j+p)*26+Math.sin(20*t+2*p)*10-t*51
    if(j===1)y+=Math.cos(6*t+2*p)*37
    g.lineTo(x,y)
   }
   if(i===0){g.lineTo(W,1400);g.lineTo(0,1400);g.closePath();g.fillStyle=bg;g.fill()}
   g.globalAlpha=(1-i/47)*[.48,.8,.98][j];g.lineWidth=2.1;g.strokeStyle=bright;g.stroke();g.globalAlpha=1
  }
 }
 g.restore();g.fillStyle=bg;g.fillRect(0,928,W,512)
 const items=lines(s).slice(0,3)
 rule(945,.6)
 if(s.scene===0&&items.every(t=>/^.{1,14}\s+[+-]?[\d.]+%$/.test(t))){
  items.forEach((t,i)=>{
   const [value,...rest]=t.split(/\s+/).reverse()
   text(rest.reverse().join(' '),68,1034+108*i,46,ink,500,600)
   if(s.quotes?.[i])text(s.quotes[i].close+'点',654,1032+108*i,36,pale,500,310,'right')
   text(value,1010,1038+108*i,66,bright,600,330,'right')
   rule(1070+i*108)
  })
 }else{
  const parts=[]
  for(const item of items)for(let i=0;i<item.length;i+=21)parts.push(item.slice(i,i+21))
  parts.slice(0,4).forEach((t,i)=>text(i===3&&parts.length>4?cut(t+'…',21):t,67,1024+i*71,42,ink,500))
  rule(1286)
 }
 text(cut(s.source,23),67,1374,31,pale,400,528)
 text(s.sample?'模拟数据  /  仅供演示':'资料整理  /  非投资建议',1010,1374,31,bright,500,400,'right')
 c.setAttribute('aria-label',s.title+' · '+items.join('，'))
}

// Local editorial layout is deterministic. Detailed materials are passed to OpenAI only on request.
function paintVertical(canvas,d,page=0,scale=1){
 const {k,look}=d.visual
 const palettes=[
 ['#171e24','#ffefd2','#edc27a','#222d36','#c1c4c5'],
 ['#072732','#edfcff','#7ae4d9','#113746','#aed0d5'],
 ['#f6f3e9','#223440','#096969','#e3ebe5','#485d62'],
 ['#eef4fa','#1f3449','#286398','#dae7f4','#4a5869'],
 ['#fff3df','#4a2a2a','#99462a','#f4dfc2','#6c4831']]
 const [bg,ink,accent,panel,muted]=palettes[[0,1,2,3,4,0,1,2,3,4,4,3,2,0,1][looks.indexOf(look)]??1]
 canvas.width=1080*scale;canvas.height=1920*scale
 const g=canvas.getContext('2d');g.scale(scale,scale)
 if(k===0&&look==='黑金科技感')return chainPoster(g,d,parseList(d).items)
 function box(x,y,w,h,color,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function print(t,x,y,size,color=ink,weight=500,max=946,align='left'){
  g.fillStyle=color;g.font=weight+' '+size+'px "IBM Plex Sans","PingFang SC",sans-serif';g.textAlign=align;g.fillText(t,x,y,max)
 }
 function line(x,y,u,v,col=accent,weight=2){g.strokeStyle=col;g.lineWidth=weight;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
 function wrap(str,x,y,n,sz,leading,width=936){
  const a=Array.from(str)
  let row=0
  for(let i=0;i<a.length;){
   let end=Math.min(i+n,a.length)
   if(/[，。；、？！）】」]/.test(a[end]||''))end++
   print(a.slice(i,end).join(''),x,y+row*leading,sz,ink,500,width)
   row++;i=end
  }
 }
 box(0,0,1080,1920,bg)
 print('财笺    /    '+briefs[k][0],64,108,39,accent,600)
 print(d.sample?'虚构数据 · 仅供演示':d.date,1014,108,34,muted,500,410,'right')
 line(64,154,1016,154,muted)
 const title=Array.from(d.title),split=title.length>11?Math.ceil(title.length/2):11
 wrap(d.title,60,290,split,Math.min(110,Math.floor(950/Math.min(split,title.length||1))),88)
 // A small isometric line illustration. No price or trend information is encoded.
 function layers(x,y,size){
  g.save();g.translate(x,y);g.scale(size,size)
  for(let layer=3;layer>=0;layer--){
   g.save();g.translate(0,layer*32)
   g.beginPath();g.moveTo(-200,0);g.lineTo(0,-90);g.lineTo(200,0);g.lineTo(0,90);g.closePath()
   g.fillStyle=layer?panel:accent;g.fill();g.strokeStyle=accent;g.lineWidth=4;g.stroke()
   if(!layer)for(let i=1;i<8;i++){
    const t=i/8;line(-200+t*200,-90*t,200*t,90-90*t,bg,2);line(200-t*200,-90*t,-200*t,90-90*t,bg,2)
   }
   g.restore()
  }
  g.restore()
 }
 function illustration(){
  g.save()
  g.translate(540,800)
  function circle(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  circle(0,0,235,panel)
  if(k===7){
   for(let i=-22;i<=22;i++){
    const amp=(35+Math.abs(130*Math.cos(i*.45+page)*Math.sin(i*1.2+1)))*(1-Math.abs(i)/32)
    box(i*18-5,-amp,10,2*amp,accent,5)
   }
  }else if(k===4){
   if(page===1){
    g.fillStyle=accent;g.beginPath();g.moveTo(-67,165);g.lineTo(0,24);g.lineTo(67,165);g.fill()
    line(-314,-41,317,132,ink,13)
    for(let i=0;i<4;i++)box(128,51-i*44,142,38,accent,14)
    box(-263,-86,110,40,accent,14)
   }else if(page===3){
    g.fillStyle=accent;g.beginPath();g.moveTo(0,-166);g.lineTo(165,-110);g.quadraticCurveTo(168,111,0,191);g.quadraticCurveTo(-168,111,-165,-110);g.fill()
    line(-78,-2,-17,61,bg,18);line(-22,61,87,-57,bg,18)
   }else{
    for(let i=-1;i<=1;i++){
     const h=[3,6,4][i+1]+(page===2?i*2:0)
     for(let j=0;j<h;j++)box(i*197-90,130-j*47,180,39,i===0?accent:muted,18)
    }
    line(-329,196,329,196,ink,6)
   }
  }else if(k===6){
   box(-232,-159,464,341,accent,32);box(-216,-84,432,250,bg,16)
   for(let j=0;j<2;j++)for(let i=0;i<5;i++)box(-180+i*78,-40+j*98,48,48,i===1&&j===0?accent:panel,9)
   for(const x of [-132,132])box(x,-191,26,72,ink,12)
  }else if(k===5){
   for(let i=2;i>=0;i--){g.save();g.rotate((i-1)*.15);box(-209+i*21,-133-i*16,401,316,i===0?bg:accent,18);g.restore()}
   box(-144,-71,128,136,accent,9)
   for(let i=0;i<4;i++)line(9,-64+39*i,135,-64+39*i,ink,12)
   line(-145,105,137,105,muted,10)
  }
  g.restore()
 }
 const rows=rowsOf(d),{items}=parseList(d),count=pageCount(d)
 const stock=(a,x,y,w)=>{
  print(a.name,x,y,46,ink,600,w)
  print(a.code,x,y+55,37,accent,500,w)
  if(a.tag)print(a.tag,x,y+108,33,muted,400,w)
 }
 if(k===0){
  ;['上游','中游','下游'].forEach((group,i)=>{
   const top=433+i*427,set=items.filter(a=>a.group===group)
   box(60,top,960,392,panel,30);print(group,104,top+91,60,accent,600)
   layers(896,top+57,.34)
   line(104,top+136,973,top+136,muted,1.5)
   set.forEach((a,j)=>stock(a,104+j*884/set.length,top+220,884/set.length-22))
  })
 }else if(k===1){
  layers(540,992,.93)
  items.forEach((a,i)=>{
   const y=478+Math.floor(i/2)*312,x=i%2?720:64
   print(a.group,x,y,42,accent,500,288)
   stock(a,x,y+66,292)
   g.setLineDash([8,12]);line(i%2?697:353,y-10,i%2?620:460,1012,muted,3);g.setLineDash([])
  })
 }else if(k===2||k===3){
  if(k===2)wrap(rows[0],70,489,20,45,62)
  else{layers(540,468,.54);line(63,605,1014,605,muted)}
  items.forEach((a,i)=>{
   const x=i%2?555:64,y=(k===2?758:645)+Math.floor(i/2)*(k===2?241:212)
   box(x,y,460,195,panel,20);stock(a,x+32,y+63,390)
  })
 }else if(count>1||k===7){
  print((page+1)+' / '+count,65,525,65,accent,600)
  illustration()
  const [lead,...rest]=rows[page].split('｜')
  if(rest.length)print(lead,72,1193,68,accent,600,930)
  wrap(rest.length?rest.join('｜'):lead,72,rest.length?1300:1170,18,50,65)
 }else{
  const pitch=Math.min(335,1290/rows.length)
  if(rows.length<4){g.save();g.translate(216,81);g.scale(.6,.6);illustration();g.restore()}
  rows.forEach((row,i)=>{
   const y=(rows.length<4?740:432)+i*pitch
   box(60,y,960,pitch-22,panel,23)
   const m=k===6&&row.match(/^(\S+)\s+(.+)$/)
   const value=m?m[2]:row
   const width=m?22:24, n=Math.ceil(Array.from(value).length/width)
   const height=pitch-22, head=m?Math.min(62,height*.29):0
   const step=Math.min(52,(height-head-14)/n)
   if(m)print(m[1],92,y+head-5,Math.min(37,head*.74),accent,600,817)
   wrap(value,92,y+head+(height-head-step*n)/2+step*.79,width,Math.min(39,step*.84),step,880)
  })
 }
 line(65,1754,1015,1754,muted)
 print(d.source,66,1819,31,muted,400,685)
 print(d.sample?'示例':d.date,1014,1819,31,muted,400,253,'right')
 print(disclaimer,66,1880,33,ink,500)
 canvas.setAttribute('aria-label',d.title+' '+(page+1)+' / '+count)
}

// Editorial layout for the dark supply-chain theme. All lettering is rendered from checked fields.
function chainPoster(g,d,items){
 const gold='#f2c781',paper='#faf3e6',muted='#abb3bf'
 const gradient=(x,y,u,v,colors)=>{const a=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
 const rect=(x,y,w,h,fill,r=0,edge=null)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=1.5;g.stroke()}}
 const stroke=(x,y,u,v,color,width=1.5)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=width;g.strokeStyle=color;g.stroke()}
 const text=(t,x,y,size,fill=paper,weight=500,width=980)=>{g.fillStyle=fill;g.font=weight+' '+size+'px "IBM Plex Sans","PingFang SC",sans-serif';g.fillText(t,x,y,width)}
 const sun=/光伏|太阳能/.test(d.title)
 rect(0,0,1080,1920,gradient(0,0,420,1920,['#19212b','#0e141e','#111922']))
 const light=g.createRadialGradient(899,155,0,899,155,383)
 light.addColorStop(0,'#b37c3b88');light.addColorStop(1,'#131c2500');rect(0,0,1080,640,light)
 for(let i=0;i<3;i++){g.save();g.translate(65+i*18,62-i*4);g.transform(1,-.42,0,1,0,0);rect(0,0,12,34-i*3,gold);g.restore()}
 text('财笺　/　产业观察',137,86,31,gold,600)
 text(d.sample?'模拟数据 · 仅供演示':d.date.replaceAll('-','.'),785,86,32,paper,500,255)
 stroke(62,122,1018,122,'#ffffff38')
 const large=d.title.length>11
 if(large){const mid=Math.ceil(d.title.length/2);text(d.title.slice(0,mid),58,222,78,paper,700,637);text(d.title.slice(mid),58,312,78,paper,700,637)}
 else text(d.title,58,263,91,paper,700,672)
 text('上游   /   中游   /   下游',65,large?371:339,34,gold,500)
 g.save();g.translate(874,254)
 if(sun){
  for(let i=0;i<32;i++){const a=i*Math.PI/16;stroke(25+Math.cos(a)*49,-42+Math.sin(a)*49,25+Math.cos(a)*68,-42+Math.sin(a)*68,'#ffe0aaa6',2)}
  g.beginPath();g.arc(25,-42,39,0,2*Math.PI);g.fillStyle=gradient(5,-80,38,-13,['#fff6d5','#f8b44f']);g.fill()
  for(const dx of [-70,40]){stroke(dx,42,dx,101,gold,7);stroke(dx-20,102,dx+22,102,gold,6)}
  g.transform(1,.174,-.5,.74,-79,-49)
  rect(0,8,212,136,'#a27749',5)
  rect(0,0,212,136,gradient(0,0,210,136,['#5f7082','#1e3348','#111929']),4,gold)
  for(let j=0;j<=6;j++)stroke(j*35.3,0,j*35.3,136,'#ffdda7',1.8)
  for(let j=0;j<=4;j++)stroke(0,j*34,212,j*34,'#ffdda7',1.8)
 }else{
  g.transform(1,.43,-1,.43,0,0)
  for(let i=2;i>=0;i--)rect(-67+i*46,-67+i*46,134,134,gradient(-70,-70,90,90,['#d9b16e','#725335','#17232f']),10,gold)
 }
 g.restore()
 const names=['上游','中游','下游']
 names.forEach((group,i)=>{
  const y=420+447*i,rows=items.filter(r=>r.group===group)
  rect(54,y,972,416,gradient(54,y,968,y+320,['#252f3d','#18212d']),26,'#49505a')
  text('0'+(i+1),90,y+77,38,gold,600);stroke(165,y+41,165,y+78,'#9a815b',2)
  text(group,194,y+80,49,gold,650)
  const roles=[...new Set(rows.map(r=>r.tag).filter(Boolean))].join(' · ')
  g.textAlign='right';text(roles,986,y+76,29,'#cfb994',400,630);g.textAlign='left'
  stroke(90,y+111,988,y+111,'#ffffff2f')
  rows.forEach((r,j)=>{
   const x=91+j%2*469,v=y+185+139*Math.floor(j/2)
   if(j===1)stroke(535,y+141,535,y+383,'#ffffff22')
   text(r.name,x,v,46,paper,600,401)
   text(r.code,x,v+50,31,muted,500,163)
   if(r.tag){const width=Math.min(230,28+r.tag.length*27);rect(x+177,v+16,width,45,'#f4ca8414',8);text(r.tag,x+190,v+49,27,gold,500,width-26)}
  })
 })
 text(d.source+'  ·  业务分类仅供参考',64,1807,26,muted,400,944)
 stroke(62,1830,1018,1830,'#ffffff29')
 text(disclaimer,64,1883,31,paper,400)
}
