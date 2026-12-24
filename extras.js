'use strict'
;(()=>{
const thread='https://github.com/tasia-ai/sheepy-flight/issues/1'
const dialog=$('community')
let promptEvent,version=0
function show(html){
 version++
 dialog.innerHTML=html+'<button id="leave">Done</button>'
 $('leave').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function line({score,floor,hero}){return 'Sheepy v1 | '+score+' points | F'+floor+' | '+hero}
function rank(comments){
 const best=new Map(),latest=new Map()
 for(const c of comments){
  const m=/^Sheepy v1 \| ([1-9]\d{0,10}) points \| F([1-9]\d{0,8}) \| ([A-Za-z ]{1,20})$/.exec(c.body?.trim())
  if(!m||c.user?.type!=='User'||!roster.includes(m[3]))continue
  const score=Number(m[1]),floor=Number(m[2]),id=c.user.id
  if(!id||score%10||score<10*floor||score>floor*100)continue
  const item={score,floor,hero:m[3],login:c.user.login,time:Date.parse(c.created_at)}
  if(!best.has(id)||best.get(id).score<score||best.get(id).score===score&&best.get(id).floor<floor)best.set(id,item)
  if(!latest.has(id)||latest.get(id).time<item.time)latest.set(id,item)
 }
 return [[...best.values()].sort((a,b)=>b.score-a.score||b.floor-a.floor||a.time-b.time).slice(0,10),
 [...latest.values()].sort((a,b)=>b.time-a.time).slice(0,10)]
}
async function loadBoard(){
 const current=version
 $('refresh').disabled=true
 $('statusBoard').textContent='Checking GitHub…'
 try{
  const comments=[]
  for(let page=1;;page++){
   const r=await fetch('https://api.github.com/repos/tasia-ai/sheepy-flight/issues/1/comments?per_page=100&page='+page,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)})
   if(current!==version||!dialog.open)return
   if(!r.ok)throw Error()
   const batch=await r.json()
   comments.push(...batch)
   if(batch.length<100)break
  }
  if(current!==version)return
  data=rank(comments)
  try{localStorage.sheepyBoard=JSON.stringify(data)}catch{}
  $('statusBoard').textContent= data[0].length?'Updated from GitHub · Self-reported':'No scores yet. Be the first to post!'
 }catch{
  if(current!==version)return
  $('statusBoard').textContent=data[0].length?'GitHub unavailable · Saved results':'GitHub unavailable. Try again later.'
 }finally{if(current===version){$('refresh').disabled=false;render()}}
}
let data=[[],[]],tab=0
try{const cached=JSON.parse(localStorage.sheepyBoard);if(cached?.length===2&&cached.every(Array.isArray))data=cached}catch{}
function render(){
 $('rows').replaceChildren()
 for(const [i,p] of data[tab].entries()){
  const row=document.createElement('li'),points=document.createElement('strong')
  row.textContent=(i+1)+'. '+p.login+' · '+p.hero+' · F'+p.floor
  points.textContent=p.score.toLocaleString()
  row.append(points);$('rows').append(row)
 }
 for(let i=0;i<2;i++)$('tab'+i).setAttribute('aria-pressed',String(i===tab))
}
$('globalBtn').onclick=()=>{
 tab=0
 show('<h2>Global leaderboard</h2><div class="split"><button id="tab0">Top 10</button><button id="tab1">Latest 10</button></div><p id="statusBoard" role="status"></p><ol id="rows"></ol><button id="refresh">Refresh</button><h3>Post a score</h3><p>Finish Classic from floor 0. One best score per GitHub account. Latest shows each player’s newest run.</p>'+
 (gear.ranked?'<select id="entry" aria-label="Classic result"><option value="ranked">Personal best</option><option value="latest">Last run</option></select><input id="code" readonly aria-label="Score line"><button id="copyRun">Copy score</button><p>Paste the line as a new comment on GitHub. Posting makes your username and result public.</p>':'')+
 '<a href="'+thread+'" target="_blank" rel="noopener noreferrer">Open public score thread ↗</a>')
 for(let i=0;i<2;i++)$('tab'+i).onclick=()=>{tab=i;render()}
 if(gear.ranked){
  $('entry').onchange=()=>{$('code').value=line(gear[$('entry').value]);$('copyRun').textContent='Copy score'}
  $('entry').onchange()
  $('copyRun').onclick=async()=>{
   try{await navigator.clipboard.writeText($('code').value);$('copyRun').textContent='Copied ✓'}
   catch{$('code').select();$('copyRun').textContent='Select and copy the line above'}
  }
 }
 $('refresh').onclick=loadBoard;render();loadBoard()
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;if($('doInstall'))$('doInstall').hidden=false})
window.addEventListener('appinstalled',()=>{promptEvent=null;$('install').textContent='Installed ✓';if(dialog.open&&$('doInstall'))show('<h2>Installed ✓</h2>')})
$('install').onclick=()=>{
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return show('<h2>Already running as an app</h2>')
 show('<img src="sheepy-192.png" width="86" height="86" alt=""><h2>Install Sheepy Flight</h2><button id="doInstall">Install now</button><p><b>PC or Android</b><br>Open Chrome or Edge. Choose Install app from the address bar or browser menu. On Android you may see Add to Home screen.</p><p><b>iPhone or iPad</b><br>In Safari tap Share → Add to Home Screen. Enable Open as Web App if offered, then tap Add.</p><p>Open the app online once before playing offline. Scores and unlocks stay in this browser or app. Global scores need internet.</p>')
 $('doInstall').hidden=!promptEvent
 $('doInstall').onclick=async()=>{const p=promptEvent;promptEvent=null;$('doInstall').hidden=true;if(p)await p.prompt()}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
})()
