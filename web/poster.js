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
