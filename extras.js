'use strict'
const scoresAPI='https://sheepy-flight-scores.easierit-6276.chatgpt.site/scores?mode='
const timeLabel=ms=>(ms/1000).toFixed(2)+'s'
const medalFor=ms=>ms<=14000?'Gold':ms<=21000?'Silver':'Bronze'
let splitTimes=[],runCoins=0,runChain=0,runJumps=0,queueBusy=false,runId='',scoreState=''
function playerSetup(next){
 const d=$('community')
 d.innerHTML='<form id="nicknameForm"><img src="sheepy-192.png" alt="" width="68" height="68"><h2>Choose a nickname</h2><p>Finished runs post automatically. Your nickname, hero and results are public. Use a unique alias. Matching names share a rank.</p><input required id="nickname" aria-label="Nickname" autocomplete="off" placeholder="Nickname" maxlength="16"><p id="validation" role="status">1–16 letters, numbers, spaces, _ or -</p><button class="primary">Save nickname</button><button type="button" id="solo">Play privately</button></form>'
 const field=$('nickname')
 field.value=gear.nick||''
 if(!d.open)d.showModal()
 field.focus()
 function complete(n){gear.nick=n;save();d.close();next()}
 $('nicknameForm').onsubmit=e=>{
  e.preventDefault()
  const n=field.value.trim().normalize('NFC')
  if(!/^[\p{L}\p{N} _-]{1,16}$/u.test(n)){$('validation').textContent='Use letters, numbers, spaces, _ or -';return}
  complete(n)
 }
 $('solo').onclick=()=>complete('')
}
function stateFor(id,text){
 if(runId!==id)return
 scoreState=text
 if(mode==='over')$('postState').textContent=text
}
async function sendRuns(){
 if(queueBusy||!gear.pending?.length)return
 queueBusy=true
 try{
  for(const entry of [...gear.pending]){
   const {mode:category,day:date,...r}=entry
   if(category==='Daily'&&date!==day()){gear.pending=gear.pending.filter(e=>e.id!==r.id);save();continue}
   const res=await fetch(scoresAPI+category,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify(r),signal:AbortSignal.timeout(9000)})
   if(res.status===400){stateFor(r.id,'Score rejected')}
   else if(!res.ok||!(await res.json()).saved)throw Error()
   else stateFor(r.id,'✓ Posted as '+r.name)
   gear.pending=gear.pending.filter(e=>e.id!==r.id);save()
  }
 }catch{if(gear.pending?.some(e=>e.id===runId))stateFor(runId,'Saved · retry pending')}
 finally{queueBusy=false}
}
function endSummary(){
 const ms=Math.round(elapsed*1000),sprint=kind==='Sprint',won=sprint&&high>=30
 const record=won&&(!gear.sprint||ms<gear.sprint.ms)
 if(record){gear.sprint={ms,splits:splitTimes,ghost:history};save()}
 const earned=gear.coins-runCoins
 $('resultTitle').textContent=won?medalFor(ms)+' · '+timeLabel(ms):raceEnd||'Run complete'
 $('resultTop').textContent=record?'NEW SPRINT BEST':kind.toUpperCase()+' · '+avatar.toUpperCase()
 $('recap').textContent='Floor '+high+'  ·  '+score+' pts  ·  '+runChain+'× combo'
 $('breakdown').textContent=won?'Best '+timeLabel(gear.sprint.ms)+' · '+(ms<=14000?'Gold achieved':ms<=21000?'Gold target 14s':'Silver target 21s'):timeLabel(ms)+'  ·  '+(stats.jumps-runJumps)+(stats.jumps-runJumps===1?' jump':' jumps')+'  ·  +'+earned+' wool'
 runId=crypto.randomUUID()
 const floor=high-originFloor
 if(!gear.nick)return stateFor(runId,'Private run')
 if(!score||!floor||sprint&&!won)return stateFor(runId,sprint?'Finish floor 30 to rank':'Climb a floor to rank')
 gear.pending??=[]
 gear.pending.push({mode:kind,day:runDay,id:runId,name:gear.nick,score,floor,hero:avatar,ms})
 save();stateFor(runId,'Posting…');sendRuns()
}
function sprintSplit(old){
 for(const f of [10,20,30])if(old<f&&high>=f){
  let ms=Math.round(elapsed*1000),prev=gear.sprint?.splits[f]
  splitTimes[f]=ms
  message('F'+f+' · '+timeLabel(ms)+(prev?'  '+(ms>prev?'+':'')+timeLabel(ms-prev):''),2)
 }
}
;(()=>{
const dialog=$('community')
let promptEvent,version=0,data=[[],[]],tab=0,category='Classic'
function show(html){
 version++
 dialog.innerHTML=html+'<button id="leave">Done</button>'
 $('leave').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
async function loadBoard(){
 const current=++version
 const key='sf.board.'+category+(category==='Daily'?day():'')
 data=[[],[]]
 try{const a=JSON.parse(localStorage.getItem(key));if(a?.length===2&&a.every(Array.isArray))data=a}catch{}
 render()
 $('refresh').disabled=true
 $('statusBoard').textContent='Updating…'
 try{
  await sendRuns()
  const r=await fetch(scoresAPI+category,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error()
  const a=await r.json()
  if(current!==version||!$('rows'))return
  data=a
  try{localStorage.setItem(key,JSON.stringify(data))}catch{}
  $('statusBoard').textContent=data[0].length?'Live · '+(category==='Sprint'?'Fastest finishes':'Best per nickname'):'No scores yet · Take the first spot!'
 }catch{
  if(current!==version||!$('rows'))return
  $('statusBoard').textContent=data[0].length?'Offline · Saved results':'Results unavailable · Try again later'
 }finally{if(current===version&&$('rows')){$('refresh').disabled=false;render()}}
}
function render(){
 $('rows').replaceChildren()
 for(const [i,p] of data[tab].entries()){
  const row=document.createElement('li'),points=document.createElement('strong')
  row.textContent=(i+1)+'. '+p.login+' · '+p.hero+' · F'+p.floor
  if(p.login.toLowerCase()===gear.nick?.toLowerCase())row.className='mine'
  points.textContent=category==='Sprint'?timeLabel(p.ms):p.score.toLocaleString()
  row.append(points);$('rows').append(row)
 }
 for(let i=0;i<2;i++)$('tab'+i).setAttribute('aria-pressed',String(i===tab))
}
$('globalBtn').onclick=()=>{
 tab=0;category=kind
 show('<h2>Global leaderboard</h2><select aria-label="Mode" id="boardMode">'+Object.keys(tips).map(k=>'<option>'+k+'</option>').join('')+'</select><div class="split"><button id="tab0">Top 10</button><button id="tab1">Latest 10</button></div><p id="statusBoard" role="status"></p><ol id="rows"></ol><button id="refresh">Refresh</button><button id="editNick"></button><p>Automatic scores · One rank per nickname. Floors count from your starting point. Daily resets at midnight UTC.</p>')
 $('editNick').textContent=gear.nick?'Nickname · '+gear.nick:'Set nickname'
 $('editNick').onclick=()=>{version++;playerSetup($('globalBtn').onclick)}
 $('boardMode').value=category
 $('boardMode').onchange=e=>{category=e.target.value;loadBoard()}
 for(let i=0;i<2;i++)$('tab'+i).onclick=()=>{tab=i;render()}
 $('refresh').onclick=loadBoard;loadBoard()
}
window.addEventListener('online',sendRuns)
setInterval(sendRuns,60000)
sendRuns()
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
