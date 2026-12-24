function paintSeason(ctx,w,h,time,theme,strength,still=false,lite=false){
 if(theme==='fireworks'){
  const colors=['#ffd162','#80fff3','#ff7ba6','#b69aff','#fff7cc']
  const bursts=strength+(lite?0:1),rays=lite?10:20
  ctx.save()
  for(let i=0;i<bursts;i++){
   const tick=still?i+.46:(time/2.5+i/bursts),cycle=Math.floor(tick),phase=tick-cycle
   const x=w*(.15+.7*((cycle*.38197+i*.618+.13)%1)),y=h*(.12+.32*((cycle*.718+i*.43+.16)%1))
   const r=Math.min(w,h)*.16
   ctx.fillStyle=colors[(cycle+i)%colors.length]
   if(phase<.22){
    ctx.globalAlpha=.85
    ctx.fillRect(x,y+(1-phase/.22)*h*.38,2,8)
    continue
   }
   const t=(phase-.22)/.78
   for(let j=0;j<rays;j++){
    const angle=Math.PI*2*j/rays+i,reach=r*(j%2?.72:1)
    for(let k=0;k<(lite?1:3);k++){
     const age=Math.max(0,t-k*.028),d=reach*(1-(1-age)**3)
     ctx.globalAlpha=(1-t*t)*.86/(k+1)
     ctx.fillStyle=j%4?colors[(cycle+i)%colors.length]:'#fff9da'
     ctx.fillRect(Math.round(x+d*Math.cos(angle)),Math.round(y+d*Math.sin(angle)+r*age*age*.8),3,3)
    }
   }
  }
  ctx.restore()
  return
 }
 if(theme==='christmas'){
  paintSeason(ctx,w,h,time,'winter',strength,still,lite)
  const count=Math.max(8,Math.ceil(w/29)),step=w/count
  const bulbs=['#ff526e','#ffda54','#52ffaf','#7ddcff','#ff84ce']
  ctx.save()
  for(let i=0;i<count;i++){
   const x=Math.round((i+.5)*step),y=Math.round(6+12*Math.sin(Math.PI*x/w*3)**2)
   ctx.globalAlpha=.9;ctx.fillStyle='#15364b'
   ctx.fillRect(x-Math.ceil(step/2),y,Math.ceil(step)+1,2)
   ctx.fillRect(x-2,y,4,5)
   ctx.fillStyle=bulbs[i%bulbs.length]
   const glow=still?.9:.78+.21*Math.sin(2*time+i*1.7)
   if(!lite){ctx.globalAlpha=glow*.19;ctx.fillRect(x-7,y+1,14,14)}
   ctx.globalAlpha=glow;ctx.fillRect(x-3,y+5,6,6);ctx.fillRect(x-2,y+11,4,2)
   ctx.fillStyle='#fff';ctx.fillRect(x-1,y+6,2,3)
  }
  ctx.restore()
  return
 }
 const shades={winter:'#71bdff',spring:'#ff88b4',summer:'#ffbe48',autumn:'#f88832',spooky:'#a557ef',festive:'#30dfad'}
 if(!shades[theme])return
 const t=still?0:time,unit=Math.max(1,Math.min(w/220,h/135,3))
 ctx.save()
 ctx.globalAlpha=.035*strength
 ctx.fillStyle=shades[theme];ctx.fillRect(0,0,w,h)
 const n=Math.floor((lite?6:14)*strength*Math.min(1.7,w/420))
 const palettes={winter:['#e2feff','#b3dcff','#ffffff'],spring:['#ffd4ed','#ff92ba','#ffedef'],summer:['#ffed7d','#fffdd1','#f5cd46'],autumn:['#ffaf48','#e06e43','#ffda67'],spooky:['#e7d3ff','#ff9e38','#ceabff'],festive:['#ffe978','#ea4775','#67f6c4']}
 for(let i=0;i<n;i++){
  const size=unit*(.7+(i%5)*.11),c=palettes[theme][i%3]
  let x=(i*.618034%1)*w+Math.sin(i+t*.8)*16
  let y=((i*.38196%1)*(h+40)+t*(15+i%13))%(h+40)-20
  if(theme==='summer'||theme==='spooky')y=h-y
  if(theme==='festive'){
   const count=Math.max(6,Math.floor(w/28))
   if(i<count){x=(i+.5)*w/count;y=7+Math.sin(Math.PI*x/w*3)**2*13}
  }
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(size,size)
  ctx.globalAlpha=(.62+.2*Math.sin(i+t*2))*(Math.abs(x-w/2)<w*.23?.55:1)
  ctx.fillStyle=c
  if(theme==='spring'||theme==='autumn'){
   ctx.rotate(t*.7+i)
   ctx.fillRect(-2,-3,4,6);ctx.fillRect(-3,-1,6,3)
   ctx.fillStyle=theme==='spring'?'#ffebc4':'#78392e';ctx.fillRect(0,0,1,theme==='spring'?1:5)
  }else if(theme==='spooky'&&i%2){
   ctx.fillRect(-4,-2,8,5);ctx.fillRect(-3,-3,6,7)
   ctx.fillStyle='#411849';ctx.fillRect(-2,-1,1,2);ctx.fillRect(1,-1,1,2);ctx.fillRect(-1,2,2,1)
   ctx.fillStyle='#80d998';ctx.fillRect(0,-5,1,2)
  }else if(theme==='winter'||theme==='spooky'){
   const r=1+i%3;ctx.fillRect(-r,0,r*2+1,1);ctx.fillRect(0,-r,1,r*2+1)
  }else{
   ctx.fillRect(-2,-2,4,4);ctx.globalAlpha*=.25;ctx.fillRect(-4,-4,8,8)
   ctx.fillStyle='#fff';ctx.fillRect(-1,-1,2,2)
  }
  ctx.restore()
 }
 ctx.restore()
}
let seasonNow=null
function seasonalLayer(){
 if(!seasonNow||seasonNow.until<=Date.now())return
 paintSeason(g,W,H,weatherTime,seasonNow.content,seasonNow.intensity,$('calm').checked||matchMedia('(prefers-reduced-motion: reduce)').matches,$('lite').checked)
}
;(()=>{
 let current=null,muted='',busy=false,timer,hideTimer,startTimer
 const banner=$('announcement')
 try{muted=localStorage.getItem('sf.dismissed')||''}catch{}
 function hide(){banner.hidden=true;document.body.classList.remove('broadcasting')}
 function present(){
  if(!current||current.until<=Date.now()||muted===current.revision){hide();return}
  banner.hidden=false;document.body.classList.add('broadcasting')
  $('announcementText').textContent=current.content
  clearTimeout(hideTimer);hideTimer=setTimeout(hide,Math.max(0,current.until-Date.now()))
 }
 $('announcementClose').onclick=()=>{
  if(current){muted=current.revision;try{localStorage.setItem('sf.dismissed',muted)}catch{}}
  hide()
 }
 async function refresh(){
  if(busy||document.hidden)return
  busy=true
  try{
   const r=await fetch(services+'/events',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000)})
   if(!r.ok)return
   const data=await r.json()
   const offset=Date.now()-data.now
   const rows=data.events.concat(data.upcoming||[])
   function apply(){
    clearTimeout(startTimer)
    const now=Date.now()-offset
    const active=channel=>{
     const item=rows.find(e=>e.channel===channel&&e.created<=now&&e.expires>now)
     return item?{...item,until:offset+item.expires}:null
    }
    current=active('announcement');seasonNow=active('season');present()
    const next=Math.min(...rows.filter(e=>e.created>now).map(e=>e.created))
    if(Number.isFinite(next))startTimer=setTimeout(apply,next-now)
   }
   apply()
  }catch{}finally{busy=false;clearTimeout(timer);if(!document.hidden)timer=setTimeout(refresh,20000)}
 }
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden){present();refresh()}})
 window.addEventListener('online',refresh)
 refresh()
})()
