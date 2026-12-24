function paintSeason(ctx,w,h,time,theme,strength,still=false,lite=false){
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
 let current=null,muted='',busy=false,timer,hideTimer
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
   const active=channel=>{
    const item=data.events.find(e=>e.channel===channel&&e.expires>data.now)
    return item?{...item,until:Date.now()+item.expires-data.now}:null
   }
   current=active('announcement');seasonNow=active('season');present()
  }catch{}finally{busy=false;clearTimeout(timer);if(!document.hidden)timer=setTimeout(refresh,20000)}
 }
 document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden){present();refresh()}})
 window.addEventListener('online',refresh)
 refresh()
})()
