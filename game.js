const $=id=>document.getElementById(id),c=$('game'),rand=Math.random,keys=new Set()
let g=c.getContext('2d')
let mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
let W,H,S,base,mode='menu',score=0,high=0,combo=0,best=0,x,y,vx,vy,cam,plats,ground,buffer,grace,elapsed,last,clock=0,muted=false,audio,seq=0,scene=0,skyId=0,commentTime=0,near=false
try{best=+localStorage.skyBest||0;for(let id of ['talk'])$(id).value=localStorage['sky'+id]||''}catch{}
const pal={k:'#171434',v:'#43345e',w:'#fffdf1',s:'#c4cee9',d:'#8e90bf',p:'#ff8ca8',r:'#ee3863',a:'#ffba51',b:'#7c58cb',l:'#d29bff',m:'#57f7e3'}
function sprite(ctx,data,X,Y,u){data.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch]){ctx.fillStyle=pal[ch];ctx.fillRect(X+i*u,Y+j*u,u,u)}}))}
sprite($('face').getContext('2d'),['.......kkk','.......kmk','........k','...kkkkkkkkkk','..kllllllbbbbk','.klbbbbbbbbbbbk','.kbkkkkkkkkkkbk','kkkvvvvvvvvvvkkk','mlkvvmmvvvmmvklm','mlkvvmmvvvmmvklm','mlkvvvvvvvvvvklm','kkkvvpvmmvvpvkkk','.kbkkkkkkkkkkbk','..kbbbbbbbbbbk','...kkkkkkkkkk','.....klmmbk','....kbbllbbk'].map(s=>'.'+s),0,0,1)
const wool=['.........kkkkk','.....kkkkwwwwwkkk','....kwwwwwwwwwwwwk','...kwwwwwwwwwwwwwsk','..kwwwwwswwwwswwwwwk','.kkkwwskksssskkwwwkkk','kvvvkkkkvvvvvvkkkkvvvk','kppvvkvvvvvvvvvvkvvppk','.kkkksvkvvvvvvkvskkkk','..kwwkvwkvvvvkwvkwsk','.kwwwkvkkvvvvkkvkwssk','.kwwwkvppvkkvppvkwssk','.kwwwskvvvppvvvkswssk','..kswwskkkkkkkkswwsk','..kswwrrrraarrrrrrkk','...kswsrrraarrrkskrrk','....ksssssssssssk.krrk','.....kkkkkkkkkkk...kk']
function sheep(X,Y,u,t,dir=1,run=false,air=false,actor=null){
 const vertical=actor?actor.vy:vy
 g.save();g.translate(Math.round(X),Math.round(Y));g.scale(dir*u,u)
 if(mode!=='menu'&&!$('calm').checked){
  const q=actor?0:squash/.13
  g.translate(0,-10)
  g.rotate(air&&!actor&&spin?Math.PI*2*turns*flight*flight*(3-2*flight):air?(actor?actor.vx:vx)*dir*.00055:run?.12:0)
  g.translate(0,10)
  g.scale(1+q*.17,1-q*.21)
 }
 character(t,run,air,vertical>0);g.restore()
}
const glyph={S:[15,16,16,14,1,1,30],H:[17,17,17,31,17,17,17],E:[31,16,16,30,16,16,31],P:[30,17,17,30,16,16,16],Y:[17,17,10,4,4,4,4],K:[17,18,20,24,20,18,17],B:[30,17,17,30,17,17,30],O:[14,17,17,17,17,17,14],U:[17,17,17,17,17,17,14],N:[17,25,25,21,19,19,17],D:[30,17,17,17,17,17,30],A:[14,17,17,31,17,17,17],R:[30,17,17,30,20,18,17],V:[17,17,17,17,17,10,4],G:[15,16,16,23,17,17,15],M:[17,27,21,21,17,17,17]}
function title(word,cy,u,gold=false){
 let left=(W-(word.length*6-1)*u)/2
 for(let layer=0;layer<3;layer++)[...word].forEach((ch,i)=>glyph[ch].forEach((row,j)=>{for(let k=0;k<5;k++)if(row&(16>>k)){
 let pad=[.5,.15,.13][layer]*u
 g.fillStyle=layer===0?'#151237':layer===1?(gold?'#b54834':'#5867ad'):(gold?['#fff9ac','#ffe76d','#ffe76d','#ffda4a','#ffca39','#ffb332','#ff9936'][j]:j>4?'#b9eaff':'#fffefa')
 g.fillRect(Math.round(left+(6*i+k)*u-pad),Math.round(cy+(j-3.5)*u-pad+[.48,.5,0][layer]*u),Math.ceil(u+2*pad),Math.ceil(u+2*pad))
 }}))
}
function ledge(X,Y,w,h,seed){
 let r=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(Math.round(X-w/2+x),Math.round(Y+y),Math.ceil(a),Math.ceil(b))}
 let z=h/6;r(0,0,w,h,'#17153f');r(z,-z,w-2*z,h+2*z,'#17153f');r(z,z,w-2*z,h-1.6*z,world[2]);r(z,z,w-2*z,2.4*z,world[1])
 for(let i=2;i<w/z-3;i+=4){let l=(Math.sin(i*7+seed)+1)*1.6;r(i*z,2*z,z,(2+l)*z,world[1]);if(l>2){r(i*z,4*z,z,(l+1)*z,world[1]);r(i*z,2*z,z,2*z,'#efffff')}}
 r(z,0,w-2*z,1.8*z,'#fff');r(2*z,-.48*z,w-4*z,z,'#fff')
}
function resize(){W=innerWidth;H=innerHeight;c.width=W;c.height=H;S=Math.min(W/420,H/650);base=H-(mobile?106:52)}
try{const choice=localStorage.getItem('sheepyTouch');if(choice!==null)mobile=choice==='on'}catch{}
const touchKeys=new Map(), keyboardHint=$('hint').innerHTML
function touchUI(){
 $('touchMode').textContent=mobile?'Touch on':'Touch off'
 $('touchMode').setAttribute('aria-pressed',String(mobile))
 $('touch').hidden=mode!=='live'||!mobile
 if(mobile)$('hint').textContent='Hold ◀ or ▶ to run · Tap JUMP'
 else $('hint').innerHTML=keyboardHint
}
function releaseTouch(id){
 const b=touchKeys.get(id);if(!b)return
 touchKeys.delete(id)
 if(![...touchKeys.values()].includes(b)){keys.delete(b.dataset.key);b.classList.remove('held')}
}
function clearTouch(){for(const id of touchKeys.keys())releaseTouch(id)}
$('touchMode').onclick=()=>{
 clearTouch();mobile=!mobile
 try{localStorage.setItem('sheepyTouch',mobile?'on':'off')}catch{}
 resize();touchUI()
}
onresize=resize;resize()
function beep(f,end,len=.12){if(muted||!window.AudioContext)return;try{audio??=new AudioContext();audio.resume();let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+len);v.gain.value=.16;v.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(v).connect(audio.destination);o.start();o.stop(t+len)}catch{}}
const services='https://sheepy-flight-scores.easierit-6276.chatgpt.site'
const defaultRace=services+'/race'
const defaultTalk=services+'/comment'
async function localComment(payload){
 const model=window.LanguageModel
 if(!model||await model.availability()!=='available')return
 const signal=AbortSignal.timeout(2400)
 const session=await model.create({signal})
 try{return await session.prompt('As Tasia, a cheerful pizza-loving game commentator, give one friendly PG English reaction in under 75 characters. Plain text, no quotes. Use this game event: '+JSON.stringify(payload),{signal})}
 finally{session.destroy()}
}
const post=async(id,payload,ms)=>{let url=new URL($(id).value.trim()||defaultTalk);if(url.protocol!=='https:'||url.username||url.password)throw Error();let res=await fetch(url,{method:'POST',headers:{'Content-Type':url.href===defaultTalk?'text/plain':'application/json'},credentials:'omit',body:JSON.stringify(payload),signal:AbortSignal.timeout(ms)});if(!res.ok)throw Error();return res}
async function say(event){
 const lines={idle:['Fine, I’ll eat your pizza.'],rescue:['Fluffy rescue team to the rescue!'],pizza:['Hey! That was my slice!'],trick:['Who gave this sheep rockets?!','Mom, get the camera!'],start:['Run first, then jump higher!','Let’s race the wind!'],combo:['That wool has wings!','Keep that streak alive!'],close:['That was one fluffy save!','My pizza nearly went flying!'],milestone:['Floor '+high+'! I owe you pizza.','Look how tiny the village is!'],fall:['I specifically remember saying UP.','Soft landing. Probably.'],record:['New best! Pizza’s on me!']}
 let id=++seq;commentTime=clock;$('chat').hidden=false;$('line').textContent=lines[event][Math.floor(rand()*lines[event].length)]
 if($('localOnlyTalk').checked){speak();return}
 const payload={event,floor:high,score,combo,hero:avatar}
 let comment
 if(!$('talk').value)try{comment=await localComment(payload)}catch{}
 if(id!==seq)return
 if(!comment)try{
  const result=await (await post('talk',payload,3000)).json()
  comment=result.comment||result.choices?.[0]?.message?.content
 }catch{}
 if(id!==seq)return
 if(typeof comment==='string'&&comment.trim())$('line').textContent=comment.trim().slice(0,85)
 speak()
}
const photos=['mizuno-as-Big_Dipper.jpg','mizuno-as-Winter_Grand_Triangle.jpg','vale1ntin0omf-Electric_Veins_of_the_Storm.jpg','mendhak-Bluebells_Suspended_In_Time.jpg']
const photoURL=name=>name
let dust=[],facing=1,spin=0,flight=0,squash=0,wind=0,trail=0,weatherTime=0
function burst(n,color,side=0){
 if($('calm').checked)return
 if($('lite').checked)n=Math.ceil(n/3)
 for(let i=0;i<n;i++){
  const life=.22+rand()*.28
  dust.push({x:x+(rand()-.5)*18,y:y+(side?16:2),dx:side?side*(50+rand()*120):(rand()-.5)*265,dy:side?(rand()-.5)*235:20+rand()*128,col:i%3?color:'#fff',life,max:life,size:2+rand()*4})
 }
 if(dust.length>150)dust.splice(0,dust.length-150)
}
function updateFX(dt){
 squash=Math.max(0,squash-dt);wind=Math.max(0,wind-dt)
 if(Math.abs(vx)>15)facing=Math.sign(vx)
 if(spin)flight=Math.min(1,flight+dt/spin)
 if(!ground&&Math.abs(vx)>240&&(trail-=dt)<=0){burst(2,gear.spark?'#83ffff':gear.trail?'hsl('+Math.floor(elapsed*250%360)+' 95% 70%)':'#ffde69');trail=.035}
 for(const a of dust){a.life-=dt;a.x+=dt*a.dx;a.y+=dt*a.dy;a.dy-=395*dt}
 dust=dust.filter(a=>a.life>0)
}
function drawFX(scr){
 if($('calm').checked)return
 for(const a of dust){g.globalAlpha=Math.min(1,3*a.life);g.fillStyle=a.col;let z=Math.ceil(S*a.size*Math.sqrt(a.life/a.max));g.fillRect(W/2+a.x*S,scr(a.y),z,z)}
 g.globalAlpha=1
}
function weather(){
 const calm=$('calm').checked||$('lite').checked,t=calm?0:weatherTime
 $('sky').style.backgroundPosition='center '+(50+Math.sin(t*.09)*16)+'%'
 g.fillStyle=mode==='menu'?'#100f362b':'#100f3666';g.fillRect(0,0,W,H)
 if(calm)return
 for(let i=0;i<76;i++){
  const rain=scene===2,leaf=scene===3
  const sx=((i*173.37+Math.sin(t+i)*17+t*(rain?50:9))%W+W)%W
  const sy=(i*351.43+t*(rain?370:leaf?36:8+i%17)+(cam||0)*.06)%H
  g.globalAlpha=.44+.26*Math.sin(i+t*2);g.fillStyle=leaf?'#ffeb85':rain?'#b1daff':'#fff'
  g.fillRect(sx,sy,rain?1:leaf?5:i%3+1,rain?13:i%3+1)
 }
 if(mode==='live')for(const side of [-1,1])for(let i=0;i<21;i++){
  let a=(t*1.6+i*.37)%1
  g.globalAlpha=Math.sin(a*Math.PI)*(.26+wind*2);g.fillStyle='#bafcff'
  g.fillRect(W/2+side*(202-13*a+Math.sin(i+t*4)*4)*S,(H*2+i*H/21-(t*90)%H)%H,2*S,(9+wind*38)*S)
 }
 g.globalAlpha=1
}
// Original 16-bar score. Schedule just ahead of playback on the audio clock.
let bus,beat=0,nextBeat=0
const chords=[[50,57,62,66],[45,52,61,64],[47,54,62,66],[43,50,59,62],[50,57,62,66],[42,49,57,61],[43,50,59,62],[45,52,61,64]]
const tune=[[74,0,78,81,0,78,76,0],[73,76,0,81,83,0,81,76],[78,0,74,71,0,74,78,81],[79,0,78,74,0,71,69,0],[66,69,74,0,81,78,0,74],[73,0,69,73,76,0,78,0],[79,78,74,71,0,74,76,79],[81,0,76,73,69,0,73,0]]
function music(){
 if(!audio||!audio.createGain)return
 if(muted||$('quiet').checked||mode!=='live'){
  if(bus){bus.gain.setTargetAtTime(0,audio.currentTime,.018);bus=null}
  return
 }
 if(!bus){bus=audio.createGain();bus.gain.value=.45;bus.connect(audio.destination);nextBeat=audio.currentTime+.04}
 function note(midi,vol,len,type='triangle',kick=false){
  if(!midi)return
  let osc=audio.createOscillator(),amp=audio.createGain(),t=nextBeat
  osc.type=type;osc.frequency.value=440*2**((midi-69)/12)
  if(kick)osc.frequency.exponentialRampToValueAtTime(45,t+.09)
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(vol,t+.009);amp.gain.exponentialRampToValueAtTime(.0001,t+len)
  osc.connect(amp).connect(bus);osc.start(t);osc.stop(t+len+.01)
 }
 nextBeat=Math.max(nextBeat,audio.currentTime)
 while(nextBeat<audio.currentTime+.12){
  const zone=tracks[Math.max(0,worlds.findIndex(w=>world[0].startsWith(w[0])))]
  let bar=zone[2][Math.floor(beat/8)%8],i=beat%8,ch=chords[bar].map(n=>n+zone[0]),m=tune[bar][zone[0]%2?7-i:i]
  if(m)m+=zone[0]
  note(m,zone[3]==='square'?.035:.105,.38,zone[3]);if(beat>=64&&i%2===0)note(m?m-12:0,.055,.29,'sine')
  note(ch[[1,2,3,2,1,3,2,3][i]]+12,.038,.23,'sine')
  if(i%2===0)note(ch[i===6?1:0]-12,.15,.41)
  if(i%4===0)note(48,.17,.16,'sine',true)
  if(i%2)note(112,.009,.045,'square')
  beat=(beat+1)%128;nextBeat+=30/(zone[1]+(boss?18:0))
 }
}

const worlds=[
 ['Meadow','#6be788','#285856','🌲'],['Frost peaks','#91efff','#395caf','🏔️'],['Sakura','#ffadcb','#903f78','🌸'],['Neon city','#4dffe8','#652895','🌃'],['Sky islands','#84dffa','#4778ac','☁️'],['Candy kingdom','#ffd3e9','#ba5483','🍭'],['Atlantis','#58e9db','#16436d','🪸'],['Moon','#dfdcfc','#554a87','🌑'],['Deep space','#a196ff','#291f60','🪐'],['Pizza dimension','#ffd057','#a23932','🍕']]
let world=worlds[0],stage=-1,kind='Classic',avatar='Sheepy',turns=1,idle=0,checkpoint=0,seed=1,fly=0,notice='',until=0,lost=false,partner,history=[],ghostData=[],raceEnd='',saves=0,streak=0,personal=0,runDay='',room='',server='',other=null,serial=0
let gear={coins:0,badges:[],runs:[],items:[]}
try{Object.assign(gear,JSON.parse(localStorage.flightGear||'{}'));server=localStorage.raceHost||''}catch{}
Object.assign(pal,{h:'#6b3141',j:'#ad4939',o:'#ed8550',f:'#ffdab2',n:'#ec946e',t:'#258c99',u:'#9affef'})
const agiHead=[
'.....kkkkkkkk',
'...kkjjjjjjjjkk',
'..kjjojjoooojjjk',
'.khjojjjjjjjjjjhk',
'.khjjjjjjjjjjjjhk',
'khhjjjjjjjhjjjjjhk',
'khhjjjjjjhffhjjjhk',
'khhjjjjhhffffhhjhk',
'khhhhhhfffffffffhk',
'khhhfffnfffffnffhk',
'khhfnffkkffffkkffk',
'.khffnfwkffffwkffk',
'.khhnffkkffffkkffk',
'..khffppffffffppk',
'...khfffnhhhnffk',
'....kkfnfffffnk',
'......kkkkkkkk'
]
function drawAgi(t,run,air,rise){
 const calm=$('calm').checked
 const step=run&&!air?Math.sin(t*21):0
 const bob=air||calm?0:run?-Math.round(Math.abs(step)):Math.round(Math.sin(t*3)*.52)
 const sway=calm?0:Math.round(Math.sin(t*(run?16:5))*1.4)
 g.scale(.715,.715)
 const art=(rows,x,y)=>sprite(g,rows,x,y,1)
 // Keep shoe soles on the shared collision plane.
 for(const side of [-1,1]){
  const stride=air?(rise?3:2):Math.round(step*3)
  const dx=side*(2+stride)
  const dy=air?(side===1&&rise?-3:-1):Math.min(0,side*Math.round(step*2))
  art(['kvvk','kbvk','kwsk','krprk','krrrwk','kkkkkk'],dx-2,-6+dy)
 }
 g.translate(0,bob)
 if(gear.cape)art(['...kmmmmk','..kmmmtk','.kmmttk','kttttk','kkkkk'],-11,-12+sway)
 // Ponytail lifts behind her on takeoff and fans upward on descent.
 const lift=air?(rise?2:6):run?3:0
 if(styleFor(avatar).hair===1||(!styleFor(avatar).hair&&['Agi','Missy','Sasa'].includes(avatar)))for(let i=8;i>=0;i--){
  const dx=-8-Math.round(Math.sin(i*.32)*3+i*(run||air?.65:.12)+sway*i/9)
  const dy=-25+i-Math.round(lift*i/8)
  art(i>6?['khjk','khk']:['khjjjk','khhojk','khhhk'],dx,dy)
 }
 for(const side of [-1,1]){
  let dx=side*(6+(air?2:0)),dy=air?(rise&&side===1?-19:-14):Math.round(-11+step*side*2)
  art(['.kkk','kmumk','kmtmk','.kffk','.knnk','..kk'],dx-2,dy)
  if(air)art(['kmmmk','ktttk'],side===1?4:-8,-13)
 }
 art(['..kkkkkkk','..kmtuutk','.ktmmummtk','.ktmmummtk','.kttmmtttk','ktttttttttk','kbbbbbbbbbk','kkkkkkkkkkk'],-5,-13)
 art(agiHead,-9,-29)
 if(avatar==='Agi')art(['kk...kk','kpk.kpk','krppprk','kpk.kpk','kk...kk'],-11,-27)
 if(gear.crown)art(['a..a..a','apapapa','aaaaaaa','rrrrrrr'],-3,-32)
}
const duo=()=>kind==='Rescue'||kind==='Race'
const day=()=>new Date().toISOString().slice(0,10)
function save(){try{localStorage.flightGear=JSON.stringify(gear)}catch{}}
function speak(){if($('voice').checked&&window.speechSynthesis){speechSynthesis.cancel();let v=new SpeechSynthesisUtterance($('line').textContent);v.lang='en-US';v.pitch=1.2;speechSynthesis.speak(v)}}
function wear(){
 if(gear.crown)sprite(g,['a..a..a','apapapa','aaaaaaa','rrrrrrr'],-3,-23,1)
 if(gear.cape)sprite(g,['mmmmmm','bmmmm','bbmm','bbb'],-13,-6,1)
}
function message(s,t=1.6){notice=s;until=elapsed+t}
const badges=['First hop','Five in a row','Cloud 50','Pizza pilot','Rescuer','World traveler','Daily finisher']
function award(i){if(!gear.badges.includes(i)){gear.badges.push(i);prizeToast='★ '+badges[i]+' +5';prizeEnd=elapsed+2.6;gear.coins+=5;message(badges[i]+'  +5 wool');save()}}
function home(){
 if(kind==='Online'&&player&&mode!=='over')request({action:'leave',room,player}).catch(()=>{})
 runMate=null;mode='menu';roomGame=boss=null;player='';serial++;keys.clear();raceEnd='';avatar=gear.hero||'Sheepy';stage=-1;world=worlds[0];idle=clock;ui();music()
}
avatar=gear.hero||'Sheepy'
$('options').onclick=()=>mode==='menu'?hub(false):home()
$('locker').onclick=()=>hub(true)
const tips={Sprint:'Race to floor 30. Gold within 14s, silver within 21s. Beat your ghost and compare splits every 10 floors.',Classic:'Climb forever. Build speed and chain landings to launch higher.',Casual:'Retry from your last 50-floor checkpoint.',Daily:'Reach floor 40 on today’s UTC course to earn 25 wool once.',Rescue:'Two players, one keyboard. Land higher within 4 seconds to pull your friend back.',Race:'Two players, one keyboard. First to 50 wins. A fall ends the race.',Online:'Race a friend to floor 50. Share a room code and join on two devices. The first fall ends the race.'}
function hub(shop){
 const el=$('hub'),pair=s=>'<div class="pair">'+s+'</div>',btn=(id,t,on)=>'<button data-op="'+id+'" class="'+(on?'chosen':'')+'">'+t+'</button>'
 let html='<h2>'+(shop?'Wool shop · '+gear.coins:'Choose your climb')+'</h2>'
 if(!shop){
  html+='<label>Player 1<select id="playerOne">'+roster.filter(available).map(n=>'<option '+(n===avatar?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
  if(duo())html+='<label>Player 2<select id="playerTwo">'+(teammates().length?teammates():['Sheepy']).map(n=>'<option '+(n===mate()?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
  html+=btn('heroes','Heroes · '+roster.filter(available).length+'/15',false)
  if(kind==='Sprint'&&gear.sprint)html+='<p>Personal best · '+timeLabel(gear.sprint.ms)+' · '+medalFor(gear.sprint.ms)+'</p>'
  html+=pair(Object.keys(tips).map(n=>btn(n,n,n===kind)).join(''))+'<p>'+tips[kind]+'</p>'
  if(duo())html+='<p>P1 '+avatar+' uses ← → and ↑ or Space. P2 uses A D and W.</p>'
  if(kind==='Online')html+='<label>Room code<input id="room" maxlength="24" autocomplete="off" placeholder="4–24 letters or numbers"></label><button id="generateRoom">Generate code</button><p>Both players enter the same code. The built-in server shares your hero and position with your rival. A random ID is used for this match.</p><details><summary>Advanced · custom server</summary><label>Race service URL<input id="host" type="url" placeholder="Automatic · Sheepy Flight"></label><p>Leave blank to use the built-in server.</p></details><p id="onlineStatus" role="status"></p>'
  html+='<details><summary>Field guide</summary><p>Green chevrons move. Cyan ice slides. Pink pads spring. Orange ledges break. Purple ledges blink. Catch a golden slice for a protected flight. Hold jump to bounce. Every 20 floors brings a new view and every 100 a world.</p></details>'
 }else{
  for(const [id,title,cost] of [['crown','Sun crown',10],['cape','Aqua cape',20],['trail','Rainbow trail',30]])html+=btn(id,title+' · '+(gear.items.includes(id)?gear[id]?'Equipped':'Equip':cost+' wool'),gear[id])
  if(gear.items.includes('spark'))html+=btn('spark','Comet trail',gear.spark)
  html+='<p>Pick up glowing wool coins during a climb.</p><details><summary>Achievements · '+gear.badges.length+'/'+badges.length+'</summary>'+badges.map((n,i)=>(gear.badges.includes(i)?'★ ':'☆ ')+n).join('<br>')+'</details><details open><summary>Best runs on this device</summary>'+(gear.runs.map(r=>r.hero+' · '+r.kind+' · F'+r.floor+' · '+r.score).join('<br>')||'Finish a run to set a score.')+'</details>'
  if(server&&server!==defaultRace)html+='<details><summary>Shared race scores</summary><p id="board">Loading…</p></details>'
 }
 el.innerHTML=html+'<button id="go">'+(kind==='Online'&&!shop?'Join race':'Done')+'</button>'
 if(!el.open)el.showModal()
 if(!shop){
   $('playerOne').onchange=e=>{selectHero(e.target.value);hub(false)}
   if(duo())$('playerTwo').onchange=e=>{if(available(e.target.value))gear.mate=e.target.value;save();ui();hub(false)}
  }
 if($('host')){
  $('host').value=server===defaultRace?'':server;$('room').value=room
  $('generateRoom').onclick=()=>{$('room').value=room=crypto.randomUUID().slice(0,6).toUpperCase()}
  $('room').oninput=e=>room=e.target.value.trim().toUpperCase()
 }
 if($('board'))board()
 el.onclick=async e=>{
  let op=e.target.dataset.op
  if(e.target.id==='go'){
   if(!shop&&kind==='Online'){
    if(gear.nick===undefined){playerSetup(()=>$('go')?.click());return}
    if(!await join())return
   }
   el.close();ui();if(!shop&&kind==='Online')start();return
  }
  if(!op)return
  if(op==='spark'){gear.spark=!gear.spark;save();hub(true);return}
  if(Object.hasOwn(tips,op))kind=op
  else if(op==='heroes'){el.close();journal('Heroes');return}
  else{
   let cost={cape:20,crown:10,trail:30}[op]
   if(!gear.items.includes(op)){if(gear.coins<cost){e.target.textContent='Need '+(cost-gear.coins)+' more wool';return}gear.coins-=cost;gear.items.push(op)}
   gear[op]=!gear[op];save()
  }
  ui();hub(shop)
 }
}
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function scenery(){
 let next=Math.floor(high/20)*20
 if(next===stage)return
 stage=next
 let i=Math.floor(stage/100),a=i<10?i:(i*7+Math.floor(i/10))%10
 world=worlds[a].slice()
 if(i>=10){world[0]+=' × '+worlds[(a+3)%10][0];world[2]=worlds[(a+3)%10][2]}
 scene=(scene+1+Math.floor(rand()*3))%4
 $('sky').style.backgroundImage='url("'+photos[scene]+'")'
 $('sky').style.filter='hue-rotate('+a*13+'deg)'
 if(stage){burst(50,world[1]);message(world[0]+' · '+stage);if(stage>=100)award(5)}
}
$('sky').style.backgroundImage='url("'+photos[0]+'")'
function backdrop(){
 if(mode==='menu'||$('lite').checked)return
 let t=$('calm').checked?0:weatherTime
 g.save();g.fillStyle=world[2];g.globalAlpha=.22+.14*Math.sin(t*.09);g.fillRect(0,0,W,H)
 g.globalAlpha=.38;g.fillStyle='#ffae78';g.globalAlpha=.11*(1+Math.sin(t*.09));g.fillRect(0,0,W,H)
 for(let j=0;j<2;j++){
  g.globalAlpha=.45+j*.24;g.font=(28+j*24)+'px sans-serif'
  for(let i=0;i<8;i++){let px=((i*193+j*74-t*(3+6*j))%(W+80)+W+80)%(W+80)-40
   let py=(i*171+(cam||0)*(.035+j*.06))%(H+100)-30
   if(Math.abs(px-W/2)>174*S)g.fillText(world[3],px,py)}
 }
 g.globalAlpha=.75;g.font='34px sans-serif';g.fillText(['🎈','✈️','🐉','🛸'][Math.floor(t/18)%4],t%18/18*(W+100)-50,H*.26+15*Math.sin(t))
 if(t%12<1.6){g.fillStyle='#fff';for(let i=0;i<18;i++){g.globalAlpha=(18-i)/20;g.fillRect(W*.85-t%12*198+i*4,H*.12+t%12*70-i*1.4,4,2)}}
 if(scene===2&&t%15<.24){g.globalAlpha=.12;g.fillRect(0,0,W,H)}
 g.restore()
}
const colors={spring:'#ff70b6',slide:'#82ebff',move:'#56ff9c',break:'#ff8c43',blink:'#c986ff'}
function platform(p,scr){
 const xx=W/2+p.x*S,yy=scr(p.y)
 if(p.broken||yy < -40*S||yy>H+55*S)return
 if(p.off)g.globalAlpha=.25
 ledge(xx,yy,p.w*S,17*S,p.n)
 if(kind==='Sprint'&&p.n%10===0&&p.n>0&&p.n<=30){
  g.save();g.fillStyle='#ffdc63';g.fillRect(xx-p.w*S/2,yy,p.w*S,5*S)
  g.fillStyle='#151434';g.fillRect(xx-41*S,yy+11*S,82*S,17*S)
  g.fillStyle='#ffefb0';g.textAlign='center';g.font='bold '+12*S+'px monospace'
  g.fillText(p.n===30?'FINISH':'SPLIT '+p.n,xx,yy+24*S);g.restore()
 }
 if(p.type){g.fillStyle=colors[p.type];g.fillRect(xx-p.w*S/2,yy,p.w*S,6*S);g.fillStyle='#15133c';g.textAlign='center';g.font='bold '+Math.ceil(12*S)+'px monospace';g.fillText({spring:'^^^',move:'< >',break:'/ / /',blink:'· · ·',slide:'≈≈≈'}[p.type],xx,yy+11*S)}
 g.globalAlpha=1
 if(p.hazard&&!p.hit){g.textAlign='center';g.font=20*S+'px sans-serif';g.fillText('⚡',xx+Math.sin(elapsed*2+p.n)*p.w*S*.4,yy-5*S)}
 if(p.item){g.textAlign='center';g.font=(p.item>1?24:17)*S+'px sans-serif';g.fillStyle='#ffdf55';g.fillText(pickups[p.item],xx,yy-18*S+3*Math.sin(elapsed*5))}
}
function extras(scr){
 let prevHero=avatar
 function render(px,py,hero,alpha,actor={vx:0,vy:0,ground:true}){
  g.save();g.globalAlpha=alpha;avatar=hero;sheep(W/2+px*S,scr(py),1.72*S,clock,actor.vx<0?-1:1,Math.abs(actor.vx)>20,!actor.ground,actor);avatar=prevHero;g.restore()
 }
 if(duo()&&!partner.down){
  render(partner.x,partner.y,mate(),1,partner)
  if(mate()===avatar){g.save();g.font='bold 14px monospace';g.textAlign='center';g.fillStyle='#66ffdc';g.fillText('P2',W/2+partner.x*S,scr(partner.y)-42*S);g.restore()}
 }
 if(kind==='Online'&&other)render(other.x,other.y,other.hero,.75)
 let a=ghostData[Math.floor(elapsed*10)]
 if(!duo()&&(kind==='Sprint'||$('ghost').checked)&&a)render(a[0],a[1],avatar,.32)
}
function hud(){
 $('biome').textContent=kind==='Sprint'?'SPRINT · '+timeLabel(elapsed*1000)+' · '+high+'/30':world[0]+' · '+gear.coins+' wool'+(duo()?' · P2 F'+partner.high:kind==='Online'?' · Rival '+(other?'F'+other.high:'…'):'')
 $('power').style.width=Math.min(100,kind==='Sprint'?high/30*100:combo*10)+'%'
 $('msg').textContent=lost||partner?.down?'Climb to rescue! '+Math.ceil(saves):fly>0?'Pizza flight '+Math.ceil(fly):elapsed<until?notice:''
}
let waiting=false,raceSeed=0,nextSync=0,busy=false,player='',rivalSeen=false
async function request(data){
 const r=await fetch(server,{method:'POST',headers:{'Content-Type':server===defaultRace?'text/plain':'application/json'},body:JSON.stringify(data),credentials:'omit',signal:AbortSignal.timeout(4500)})
 if(!r.ok)throw Error(r.status===409?'Room full or just finished. Try another code.':'Race service unavailable. Please try again.')
 return await r.json()
}
async function join(){
 const el=$('hub'),go=$('go'),status=$('onlineStatus')
 room=$('room').value.trim().toUpperCase()
 if(!/^[A-Z0-9]{4,24}$/.test(room)){status.textContent='Generate a code or enter 4–24 letters or numbers.';return false}
 const controls=Array.from(el.querySelectorAll('button,input,select'))
 try{
  const u=new URL($('host').value.trim()||defaultRace)
  if(u.protocol!=='https:'||u.username||u.password)throw Error('Enter a secure HTTPS URL or clear the custom server.')
  server=u.href
  const token=crypto.randomUUID()
  controls.forEach(c=>c.disabled=true);status.textContent='Connecting…'
  const r=await request({room,player:token,action:'join',hero:avatar})
  if(!Number.isInteger(r.seed))throw Error('Unexpected race response.')
  if(!el.open||go!==$('go')){request({action:'leave',player:token,room}).catch(()=>{});return false}
  player=token;raceSeed=r.seed
  try{localStorage.raceHost=server===defaultRace?'':server}catch{}
  return true
 }catch(err){player='';status.textContent=err.message||'Connection failed.';return false}
 finally{controls.forEach(c=>c.disabled=false)}
}
async function board(){
 try{let r=await request({action:'board'});$('board').textContent=r.map(p=>p.hero+' · F'+p.high+' · '+p.score).join(' / ')||'No finishes yet.'}catch{if($('board'))$('board').textContent='Race service unavailable.'}
}
let failures=0,waitStarted=0
async function syncRace(action='tick'){
 if(action==='tick'&&(busy||clock<nextSync))return
 if(waiting&&clock-waitStarted>120){request({action:'leave',room,player}).catch(()=>{});finish('Room timed out');return}
 nextSync=clock+(waiting&&!other?1.4:.55);busy=true;let id=serial
 try{
  let r=await request({action,room,player,x:Math.round(x),y:Math.round(y),high,score})
  if(id!==serial||mode!=='live')return
  failures=0;other=r.other
  if(r.result){finish(r.result==='win'?'You win!':'Rival wins');return}
  if(other&&waiting&&r.countdown>0){message('Ready · '+Math.ceil(r.countdown/1000),999);return}
  if(other&&waiting){waiting=false;message('Race to 50!')}
  if(!other)message('Room '+room+' · Waiting…',999)
 }catch{if(id===serial&&mode==='live'){if(++failures>=3)finish('Disconnected');else message('Reconnecting…',2)}}
 finally{busy=false}
}
const roster=['Sheepy','Agi','Tasia','Claus','Marty Mouse','Rex','Missy','Maddy','Angel','Tom','Sasa','Annita','Josie','Amber','Little Miss']
const skins=['#f45176','#56e6ce','#b08aff','#518aff','#ffab48','#79df65','#ff7eca','#ef476f','#92caff','#ffd344','#40d4ff','#ff875b','#a5ef59','#ffb43e','#f594e1']
const hair=['#fff','#b64734','#7661c6','#704034','#805777','#328458','#4b2d62','#c35935','#ffcd70','#543239','#173d71','#8c3537','#51348c','#bd5621','#733c69']
const looks=['Original','Ponytail','Short','Braids'],suits=['Classic','Star','Stripes','Jacket']
gear.stats??={jumps:0,climb:0,time:0,peak:0,combo:0,runs:0,bosses:0,rooms:0,rescues:0}
const stats=gear.stats
stats.peak=Math.max(stats.peak,...gear.runs.map(r=>r.floor),0)
gear.styles??={};gear.played??=[]
const abilities={
 'Sheepy':['Wool parachute','Hold jump while falling to slow your descent.'],
 'Agi':['Air step','Tap jump again for a second jump after every takeoff.'],
 'Tasia':['Pizza jet','Pizza flights last twice as long.'],
 'Claus':['Hard hat','Start each climb with a shield against one hit or fall.'],
 'Marty Mouse':['Pocket magnet','Attract wool within 145 units throughout the climb.'],
 'Rex':['Dino springs','Every third takeoff gets a powerful vertical boost.'],
 'Missy':['Soft paws','Land on ledges from a little farther away.'],
 'Maddy':['Lucky heart','Earn two wool from every wool pickup.'],
 'Angel':['Guardian wings','Recover from one fall per climb without a shield.'],
 'Tom':['Storm runner','Ignore wind gusts in midair.'],
 'Sasa':['Ice cleats','Run and stop normally on slippery ice.'],
 'Annita':['Safe footing','Cracking platforms last four times longer.'],
 'Josie':['Lightning rod','Turn lightning strikes into a high jump.'],
 'Amber':['Turbo start','Accelerate faster on the ground and in the air.'],
 'Little Miss':['Moon boots','Jump higher on every takeoff.']
}
const heroFloors=[0,5,10,15,20,25,30,40,50,60,70,80,90,100,125]
const available=n=>roster.includes(n)&&stats.peak>=heroFloors[roster.indexOf(n)]
const teammates=()=>roster.filter(n=>available(n)&&n!==avatar)
let runMate=null
const mate=()=>runMate||preferredMate()
const preferredMate=()=>teammates().includes(gear.mate)?gear.mate:teammates()[0]||'Sheepy'
function selectHero(name){
 if(!available(name))return
 gear.hero=avatar=name;save();ui()
}
function heroGallery(){
 const next=roster.findIndex(n=>!available(n))
 return '<h2>Heroes · '+roster.filter(available).length+'/'+roster.length+'</h2><p>Best floor '+stats.peak+' · '+(next<0?'All heroes unlocked!':'Next up — '+roster[next]+' at F'+heroFloors[next])+'</p><p class="trait">Abilities work on climbs, outside duels, Sprint and races.</p><div class="heroes">'+roster.map((n,i)=>
 '<button data-hero="'+i+'" '+(available(n)?'':'disabled')+' aria-pressed="'+(avatar===n)+'"><canvas id="portrait'+i+'" width="94" height="84"></canvas>'+n+'<span>'+abilities[n][0]+'</span><span class="desc">'+abilities[n][1]+'</span><small>'+(avatar===n?'✓ Playing':available(n)?'Choose':'Floor '+heroFloors[i])+'</small></button>').join('')+'</div>'
}
function portraits(){
 const before=g,hero=avatar
 try{roster.forEach((n,i)=>{avatar=n;g=$('portrait'+i).getContext('2d');sheep(47,76,2.9,0)})}
 finally{g=before;avatar=hero}
}
const styleFor=n=>gear.styles[n]??={hair:0,suit:0,color:roster.indexOf(n)}
const goals=['Land on a higher ledge','Chain five landings','Reach floor 50','Collect a pizza','Rescue your partner','Reach floor 100','Clear the daily challenge','Open a daily box','Find a treasure room','Enter a secret portal','Collect the rare gem','Win a duel or escape Tasia','Feed giant Tasia','Use a shield','Perform a double jump','Launch with rocket boots','Attract wool with a magnet','Carry a friend','Launch together','Hug at a checkpoint','Jump 100 times','Play 13 different heroes','Reach a 10× combo','Reach floor 200','Unlock a friendship dance','Climb 1,000 floors in total']
badges.push('Surprise!','Treasure hunter','Through the veil','Gem keeper','Chase champion','Pizza delivery','Second chance','Air step','Liftoff','Wool magnet','Piggyback','Twin comets','Warm welcome','Centurion','Full house','Perfect chain','Storm rider','Dance partners','Mile high')
badges.push('Head over heels')
goals.push('Bounce off a boss’s head')
const heroHead={
 Tasia:['.......mm','.......kk','..kkkkkkkkkkk','.kllbbbbbbbblk','kmbkkkkkkkkkbmk','kmbkmmmmmmmkbmk','kmbkvmmvmmvkbmk','kmbkvmmvmmvkbmk','klbkppvvvppkblk','.kbkkkmmmkkkbk','..kkkkkkkkkkk'],
 'Marty Mouse':['.kkkk.....kkkk','ksssskk.kkssssk','kspppskkkspppsk','ksppsssssssppsk','.kkssssssssskk','..ksswssswssk','..kskkssskksk','..ksppfffp psk'.replace(' ',''),'..ksffkkkffsk','...kkffpffkk','.....kkkkk'],
 Rex:['..aa..aa..aa','..kaakmaakmak','.kmmmmmttttttk','.kmwwmmtmmmmmk','kmmkkmmttmmmmmk','kmmmmmmmmmmkmkk','kmtmkkkkkkkkkk','.ktmwvwvwvwk','.kttkkkkkkkkk','..kttmmmmmmmk','...kkkkkkkkk']
}
function character(t,run,air,rise){
 const id=roster.indexOf(avatar),st=styleFor(avatar),old={...pal}
 pal.j=hair[id];pal.o=['#ffe9a8','#f89964','#d8beff','#c78563','#ddae89','#79df65','#995aad','#ff9860','#fff2c3','#926348','#57c8f5','#ffae79','#c885ff','#ffcd59','#ffb9e8'][id]
 pal.m=skins[st.color];pal.t='#343059'
 const art=(rows,x,y)=>sprite(g,rows,x,y,1)
 const swing=$('calm').checked?0:Math.round(Math.sin(t*13))
 if(avatar==='Sheepy'){
  pal.r=pal.m
  let a=air?(rise?2:-2):run?Math.round(Math.sin(t*23)*2):0
  art(['kkk','kvk','kkk'],-6-a,-3-Math.max(0,a));art(['kkk','kvk','kkk'],3+a,-3+Math.min(0,a))
  art(wool,-11,-20+(air?0:Math.round(Math.sin(t*3)*.65)));wear()
 }else{
  if(avatar==='Angel'){
   art(['www','swww','sswww','..swww'], -10,-11+swing);art(['...www','..wwws','.wwwss','wwws'],4,-11+swing)
  }
  if(heroHead[avatar]){
   const h=heroHead[avatar],step=air?2:run?swing*2:0
   for(let d of [-1,1]){art(['kvk','kbk','kwwk'],d*(2+step)-1,-3);art(['kmk','kfk'],d*5-1,-8+d*step)}
   if(gear.cape)art(['...mmmm','..mmbb','mmmbb'],-9,-7)
   art(['kmmmmmmmk','kmmuwummk','kmmmummmk','ktmmmmmtk','ktttttttk','kkkkkkkkk'],-4,-9)
   art(h,-7,-9-h.length+(air?0:Math.round(Math.sin(t*4)*.6)))
   if(gear.crown)art(['a..a..a','aaaaaaa','rrrrrrr'],-3,-22)
  }else{
   g.save();drawAgi(t,run,air,rise);g.restore()
   if(avatar==='Claus')art(['kwwwwwwwk','kssrrrssk','.kwwwwwk','..ksssk','...kwk'],-4,-11)
   if(avatar==='Missy')art(['k.......k','kpk...kpk','khhh.hhhk'],-4,-22)
   if(avatar==='Maddy')art(['rr.rr','rpppr','.rrr.','..r'],1,-20)
   if(avatar==='Angel')art(['.aaaaaaa.','aa.....aa','.aaaaaaa.'],-4,-24)
   if(avatar==='Sasa')art(['..w..','.wmw.','wwaww','.wmw.','..w..'],-7,-20)
   if(avatar==='Annita')art(['.rr.rr.','rppappr','.rrarr.','..r.r..'],0,-20)
   if(avatar==='Josie')art(['.kk.....kk.','kmmk...kmmk','kmakkkkkamk','.kk.....kk.'],-5,-22)
   if(avatar==='Amber')art(['.kkkkkkkkk.','kaawkaakwaak','kaakkkkkaak','.kk.....kk.'],-5,-19)
   if(avatar==='Little Miss')art(['.pp.....pp.','prrp...prrp','.pp.....pp.','..p.....p..'],-5,-22)
   if(avatar==='Tom')art(['..kkkkkk','.kmmmmmkk','kmmmaammmkkk','kkkkkkkkkkkk'],-5,-22)
  }
 }
 if(st.hair===1&&avatar!=='Agi')art(['.jjjj','jjoh','jhh','hh','h'],-10,-18+swing)
 if(st.hair===2)art(['jjjjjjj','hjjhjjh'],-3,-19)
 if(st.hair===3)for(let d of [-1,1])art(['hj','jh','hj','jh','pp'],d*6,-15+swing)
 if(st.suit===1)art(['..a..','aaaaa','.aaa.','.a.a.'],-2,-9)
 if(st.suit===2)art(['wwwwwww','mmmmmmm','wwwwwww'],-3,-8)
 if(st.suit===3)art(['kmmwmmk','ktmwmtk','ktmwmtk','kkkkkkk'],-3,-8)
 Object.assign(pal,old)
}
let tabPage='Stats',rewardText='',styleTarget=''
function dailyBox(){
 if(gear.box===day())return
 gear.box=day();let prize=5+Math.floor(rand()*11)
 gear.coins+=prize
 rewardText='Mystery box · +'+prize+' wool'
 if(rand()<.18&&!gear.items.includes('spark')){gear.items.push('spark');gear.spark=true;rewardText+=' + comet trail'}
 award(7);save()
}
function journal(page){
 tabPage=page
 let el=$('journal'),st=styleFor(avatar)
 let html='<div class="tabs">'+['Heroes','Style','Stats','Awards','Daily'].map(n=>'<button data-tab="'+n+'" class="'+(page===n?'chosen':'')+'">'+n+'</button>').join('')+'</div>'
 if(page==='Heroes')html+=heroGallery()
 else if(page==='Stats'){
  html+='<h2>Flight log</h2><div class="metrics">'+[['Top floor',stats.peak],['Floors climbed',stats.climb],['Jumps',stats.jumps],['Best combo',stats.combo+'×'],['Time played',Math.floor(stats.time/60)+'m '+Math.floor(stats.time%60)+'s'],['Runs',stats.runs],['Bosses beaten',stats.bosses],['Bonus rooms',stats.rooms],['Rescues',stats.rescues],['Wool',gear.coins]].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'
 }else if(page==='Awards'){
  html+='<h2>Achievements · '+gear.badges.length+'/'+badges.length+'</h2><p>Earn 5 wool for each new achievement.</p>'+badges.map((n,i)=>'<div class="medal">'+(gear.badges.includes(i)?'⭐':'○')+' '+n+'<small>'+goals[i]+'</small></div>').join('')
 }else if(page==='Style'){
  html+='<h2>'+avatar+'</h2><canvas width="140" height="114" id="preview"></canvas><button data-cycle="hair">Hair · '+looks[st.hair]+'</button><button data-cycle="suit">Outfit · '+suits[st.suit]+'</button><div class="swatches">'+skins.map((color,i)=>'<button aria-label="Color '+(i+1)+'" style="background:'+color+'" data-color="'+i+'">'+(i===st.color?'✓':'')+'</button>').join('')+'</div><p>Pick a character in Heroes. Find crowns, capes and trails in the Wool shop.</p>'
 }else{
  html+='<h2>Daily rewards</h2><p>One mystery box each UTC day. Find wool and a chance at the rare comet trail.</p><button id="box" '+(gear.box===day()?'disabled':'')+'>'+(gear.box===day()?rewardText||'Box claimed today':'Open mystery box')+'</button><p>Reach floor 40 in Daily mode for another 25 wool. '+(gear.day===day()?'Completed!':'')+'</p>'
 }
 el.innerHTML=html+'<button id="journalDone">Done</button>'
 if(!el.open)el.showModal()
 if(page==='Heroes')portraits()
 if(page==='Style'){
  const ctx=$('preview').getContext('2d'),before=g
  try{g=ctx;sheep(70,102,4,0)}finally{g=before}
 }
 el.onclick=e=>{
  let b=e.target.closest('button')
  if(!b)return
  if(b.dataset.hero!==undefined){selectHero(roster[+b.dataset.hero]);journal('Heroes');return}
  if(b.id==='journalDone'){el.close();ui();return}
  if(b.dataset.tab){journal(b.dataset.tab);el.scrollTop=0;return}
  if(b.id==='box')dailyBox()
  else if(b.dataset.cycle){let k=b.dataset.cycle;st[k]=(st[k]+1)%4}
  else if(b.dataset.color!==undefined)st.color=+b.dataset.color
  else return
  save();journal(page)
 }
}
$('logBtn').onclick=()=>journal('Awards')
$('styleBtn').onclick=()=>journal('Heroes')
$('giftBtn').onclick=()=>journal('Daily')
let boss=null,roomGame=null,pizza=0,hearts=0,carry=0,hug=0,superTime=0,gust=0,clockSave=0,friendDance=0,prizeToast='',prizeEnd=0
let powers,pressed=[false,false]
const cooperative=()=>kind==='Rescue'
const adventure=()=>!['Race','Online','Sprint'].includes(kind)
const pickups=['','🪙','🍕','🧲','🛡️','🪽','🚀','💗','🌀']
function resetExpansion(n){
 runMate=duo()?preferredMate():null
 boss=roomGame=null;pizza=hearts=carry=hug=superTime=gust=friendDance=prizeEnd=0
 pressed=[false,false];powers=[avatar,runMate].map(name=>{
  const hero=adventure()?name:null
  return {hero,magnet:0,shield:hero==='Claus',wing:hero==='Angel',extra:false,air:false,boots:0,jumps:0}
 })
 stats.runs++;if(!gear.played.includes(avatar))gear.played.push(avatar)
 if(roster.filter(n=>gear.played.includes(n)).length>=13)award(21)
 save()
}
function itemFor(n){
 if(kind==='Sprint')return 0
 if(!adventure())return n%17===0?2:n%2===0?1:0
 if(n%37===13)return 8
 if(n%17===0)return 2
 if(cooperative()&&n%4===2)return 7
 if(n%5===3)return 3+Math.floor(n/5)%4
 return n%2===0?1:0
}
function take(q,id){
 let p=powers[+!!q.second]
 if(id===1){gear.coins+=p.hero==='Maddy'?2:1;beep(880,1360,.08)}
 if(id===2){pizza++;q.boost=p.hero==='Tasia'?3.2:1.6;award(3);say('pizza');beep(520,1150,.32)}
 if(id===3){p.magnet=10;message('Magnet · 10 seconds')}
 if(id===4){p.shield=true;message('Shield · one save')}
 if(id===5){p.extra=true;message('Tap jump again in midair')}
 if(id===6){p.boots=7;message('Rocket boots · 7 seconds')}
 if(id===7){hearts++;if(hearts===3){hearts=0;superTime=1.25;award(18);message('Twin super jump!')}}
 if(id===8&&!boss&&!roomGame)enterRoom(true)
 save()
}
function enterRoom(secret){
 const count=secret?17:13
 roomGame={secret,time:8,x:0,xx:44,count:0,stars:Array.from({length:count},(_,i)=>({x:Math.sin(i*37+high)*160,y:30+i*46,gem:i===7}))}
 stats.rooms++;award(secret?9:8);save();beep(380,1220,.38)
}
function bonusTick(dt){
 const r=roomGame;r.time-=dt
 const slide=(x,l,h)=>Math.max(-180,Math.min(180,x+dt*320*(Number(keys.has(h))-Number(keys.has(l)))))
 r.x=slide(r.x,'ArrowLeft','ArrowRight');r.xx=slide(r.xx,'KeyA','KeyD')
 for(const a of r.stars){
  a.y-=dt*(r.secret?121:97)
  if(!a.got&&Math.abs(a.y)<23&&(Math.abs(a.x-r.x)<29||cooperative()&&Math.abs(a.x-r.xx)<29)){
   a.got=true;r.count+=a.gem?15:r.secret?3:2
   if(a.gem){award(10);gear.items.includes('spark')||gear.items.push('spark');gear.spark=true}
   beep(650,1200,.08)
  }
 }
 if(r.time<=0){gear.coins+=r.count;message('Room clear · +'+r.count+' wool');roomGame=null;save()}
}
function drawBonus(){
 let r=roomGame,sy=H-(mobile?144:82),scale=Math.min(S,(sy-145)/440)
 g.fillStyle=r.secret?'#211143ef':'#3e2137f2';g.fillRect(0,0,W,H);g.textAlign='center'
 g.fillStyle='#ffde75';g.font='bold 20px monospace';g.fillText(r.secret?'Moon jelly grotto':'Treasure room',W/2,112,W*.9)
 g.font='bold 15px monospace';g.fillStyle='white';g.fillText('Move to catch · '+Math.ceil(r.time)+'s · +'+r.count+' wool',W/2,138,W*.92)
 for(let i=0;i<8;i++){g.globalAlpha=.22;g.font='34px sans-serif';g.fillText(r.secret?'🪼':'💎',W*(i%2?.1:.9),170+(i*79+50*r.time)%Math.max(1,sy-160))}
 g.globalAlpha=1
 ledge(W/2,sy,400*S,14*S,2)
 for(let a of r.stars)if(!a.got&&a.y>=-20&&sy-a.y*scale>164){g.font=24*S+'px sans-serif';g.fillText(a.gem?'💎':'🪙',W/2+a.x*S,sy-a.y*scale-12*S)}
 sheep(W/2+r.x*S,sy,S*1.72,clock)
 if(cooperative()){const keep=avatar;avatar=mate();sheep(W/2+r.xx*S,sy,S*1.72,clock);avatar=keep}
}
const rivals=[
 ['Ember Fox','#ff854d',['mk.........km','mmk.......kmm','mpmkkkkkkkmpm','kmmmmmmmmmmmk','kmkkmmmmmkkmk','kmwwkmmmkwwmk','kmwkkmmmkkwmk','kwwwwkkkwwwwk','.kwwwwkwwwwk.','..kkwwwwwkk..']],
 ['Bramble Beetle','#99ec67',['..kk.....kk..','...k.....k...','.kkmmmmmmmkk.','kmmammkmmammk','kmmmmmkmmmmmk','kkkkkkkkkkkkk','kmbwwbkbwwbmk','kmwkkbkbkkwmk','.kbbbbbbbbbk.','..kkkkkkkkk..']],
 ['Nightwing','#bb9cff',['kk.........kk','kmkkkkkkkkkmk','kmmmmmbmmmmmk','kmbkkbbbkkbmk','kmawakbkawamk','kmaakkbkkaamk','kbbbbaaabbbbk','.kbbbbabbbbk.','..kbbbbbbbk..','...kkkkkkk...']],
 ['Crag','#65dafa',['..kkkkkkkkk..','.kmmmmmmmsmk.','kmmkkmmkmmmsk','kmkmmmkmmmkmk','kkkkmmmmmkkkk','krwkkmmmkkrwk','krrrkmmmkrrrk','kmmmmmkmmmmmk','kmmkkkkkkkmmk','.kkkkkkkkkkk.']]
]
function duel(n){
 const unit=x=>({x,y:0,v:0,vx:0,guard:0,buffer:0})
 const type=(n/100-1)%4
 return {arena:true,base:n,type,name:rivals[type][0],hp:3,life:3,x:108,y:0,v:0,dir:-1,
  time:38,cool:0,attack:2,dash:0,actors:cooperative()?[unit(-142),unit(-79)]:[unit(-142)]}
}
function endDuel(){
 const b=boss
 gear.duels??=[];if(!gear.duels.includes(b.base))gear.duels.push(b.base)
 boss=null;stats.bosses++;gear.coins+=35;award(11);save()
 const pad={x:0,y:high*78,n:high,w:400}
 plats=[pad,...plats.filter(p=>p.n>high)]
 x=b.actors[0].x;y=cam=pad.y;vx=fly=buffer=carry=superTime=0;vy=830;ground=null;grace=0
 if(cooperative())Object.assign(partner,{x:b.actors[1].x,y,vy,vx:0,high,down:false,boost:0,ground:null,grace:0})
 lost=false;pressed=[false,false];message(b.name+' beaten! +35 wool',2)
}
function duelTick(dt){
 const b=boss
 elapsed+=dt;b.time-=dt;b.cool-=dt;b.attack-=dt;b.dash-=dt
 if(b.time<=0)return finish('Time up!')
 const hits=3-b.hp,oldTop=56+b.y
 if(b.attack<=0){
  b.dash=.34;b.attack=2.65-.38*hits-.12*b.type
  if(b.type===2||b.type===0&&hits>0)b.v=260
 }
 // Patrol away from the previous impact so idle jumping cannot win.
 if(b.avoid&&b.dir===-b.avoid.side&&(b.x-b.avoid.x)*b.avoid.side<88){
  b.dir=b.avoid.side;b.dash=.19
 }
 if(b.attack>.38||b.dash>0){
  b.x+=b.dir*dt*(b.dash>0?324+hits*34:94+hits*43+b.type*8)
  if(Math.abs(b.x)>169){b.dir=-Math.sign(b.x);b.x=-169*b.dir;b.dash=0}
 }
 b.v-=1100*dt;b.y=Math.max(0,b.y+b.v*dt);if(!b.y)b.v=0
 for(const [i,a] of b.actors.entries()){
  let k=i?['KeyA','KeyD','KeyW']:['ArrowLeft','ArrowRight','Space']
  a.guard-=dt;a.buffer=pressed[i] ? .13 : a.buffer-dt;pressed[i]=false
  let d=Number(keys.has(k[1]))-Number(keys.has(k[0]))
  if(a.guard<1.04)a.vx+=(d*275-a.vx)*Math.min(1,dt*15)
  a.x=Math.max(-195,Math.min(195,a.x+a.vx*dt))
  if(!a.y&&(a.buffer>0||keys.has(k[2]))){a.v=538;a.buffer=0;stats.jumps++;if(stats.jumps>=100)award(20);beep(330,690)}
  const old=a.y
  a.v-=1300*dt;a.y=Math.max(0,a.y+a.v*dt);if(!a.y)a.v=0
  if(b.cool>0||Math.abs(a.x-b.x)>36)continue
  if(a.v<0&&old>=oldTop&&a.y<=b.y+56&&Math.abs(a.x-b.x)<=31){
   award(26);a.v=585;a.y=b.y+56;b.hp--;b.cool=.65;b.dir=b.x>0?-1:1;b.avoid={x:a.x,side:b.dir};b.dash=.36;b.attack=1.65
   beep(510,1450,.23)
   if(!b.hp)return endDuel()
  }else if(a.guard<=0&&a.y<b.y+48&&a.y+31>b.y){
   a.guard=1.26;a.vx=a.x<b.x?-320:320;a.v=312;a.y+=2
   if(powers[i].shield){powers[i].shield=false;award(13)}else b.life--
   beep(300,85,.2)
   if(!b.life)return finish(b.name+' wins!')
  }
 }
}
function drawDuel(){
 const b=boss,floor=Math.min(H*.72,base-22*S),cx=W/2,unit=Math.min(W/420,Math.max(0.35,(floor-128)/252))
 const [name,color,face]=rivals[b.type]
 g.save();g.fillStyle='#140d3b80';g.fillRect(0,0,W,H)
 g.translate(cx,floor);g.scale(unit,unit);g.textAlign='center'
 g.fillStyle='#151337ed';g.fillRect(-182,-252,364,71)
 g.fillStyle=color;g.font='bold 20px monospace';g.fillText(name+'  '+'◆'.repeat(b.hp)+'◇'.repeat(3-b.hp),0,-228)
 g.fillStyle='#ffffff';g.font='bold 15px monospace';g.fillText('TEAM '+'♥'.repeat(b.life)+'  ·  '+Math.ceil(b.time)+'s  ·  '+(3-b.hp)+'/3 hits',0,-200)
 ledge(0,0,420,18,3)
 g.save();g.translate(b.x,-b.y)
 if(b.cool>0&&!$('calm').checked)g.globalAlpha=.55
 const old=pal.m;pal.m=color
 for(let d of [-1,1])sprite(g,['.kkk.','kmmmk','kkkkk'],d*15-10,-12-(Math.sin(b.x*.09)*d>0?3:0),4)
 sprite(g,face,-26,-52,4);pal.m=old
 g.fillStyle=b.cool>0?'#aaa4bd':'#5bfcc2';g.fillRect(-25,-56,50,5)
 if(b.attack<=.38){g.fillStyle='#ffdc42';g.font='bold 24px monospace';g.fillText(b.dir<0?'← !':'! →',0,-65)}
 g.restore()
 const hero=avatar,otherHero=mate()
 b.actors.forEach((a,i)=>{
  avatar=i?otherHero:hero;g.globalAlpha=a.guard>0?.55:1
  sheep(a.x,-a.y,1.8,clock,a.vx<0?-1:1,Math.abs(a.vx)>10,a.y>0,{vx:a.vx,vy:a.v})
 })
 avatar=hero;g.restore()
 hud();$('msg').textContent='';$('chat').hidden=true;$('medal').textContent=elapsed<prizeEnd?prizeToast:''
 $('buffs').textContent=H<510?'':'Land on the mint strip 3 times · Avoid side hits'
}
const bossX=()=>0
const headY=()=>boss.y+56
const headRadius=()=>46
function stomp(q,old,dt){
 if(!boss||q.vy>=0||q.boost>0)return false
 const top=headY()
 if(old<top-boss.speed*dt||q.y>top||Math.abs(q.x-bossX())>headRadius()+6)return false
 q.y=top;q.vy=940;q.ground=null;q.grace=0
 if(!q.second){spin=.9;turns=1;buffer=0}
 boss=null;stats.bosses++;gear.coins+=35
 award(26);message('Boss bounce! +35 wool',2);beep(370,1400,.28);save()
 return true
}
function bossStart(n){
 let giant=n%500===0
 if(!giant){boss=duel(n);combo=0;return}
 if(giant&&pizza>=3){pizza-=3;award(12);stats.bosses++;gear.coins+=50;message('Tasia fed! +50 wool',3);friendDance=2;save();return}
 boss={giant,speed:giant?129:103,y:high*78-335,goal:n+16,base:n}
 message(giant?'Tasia is hungry! Climb!':'Escape the cloud beast!',2)
}
function milestoneEvent(old){
 const newly=roster.filter((n,i)=>heroFloors[i]>stats.peak&&heroFloors[i]<=high)
 stats.climb+=high-old;stats.peak=Math.max(stats.peak,high);stats.combo=Math.max(stats.combo,combo)
 if(combo>=10)award(22)
 if(high>=200)award(23)
 if(stats.climb>=1000)award(25)
 if(newly.length){prizeToast="★ Unlocked "+newly.join(" + ");prizeEnd=elapsed+3;save()}
 if(!adventure())return
 if(boss?.giant&&high>=boss.goal){stats.bosses++;boss=null;gear.coins+=25;award(11);message('Escaped! +25 wool');save()}
 let n=100*Math.floor(high/100)
 if(n>old)bossStart(n)
 else if(!boss&&!roomGame&&Math.floor((old+25)/50)<Math.floor((high+25)/50))enterRoom(false)
 if(cooperative()&&Math.floor(old/50)<Math.floor(high/50)&&!lost&&!partner.down){
  hug=1.3;award(19);gear.bond=(gear.bond||0)+1
  if(gear.bond>=2){award(24);gear.dance=true;save()}
 }
}
function tickExpansion(dt){
 stats.time+=dt;clockSave+=dt
 if(clockSave>4){clockSave=0;save()}
 if(roomGame){bonusTick(dt);return true}
 if(hug>0){hug-=dt;return true}
 if(boss?.arena){duelTick(dt);return true}
 if(friendDance>0)friendDance-=dt
 if(superTime>0)superTime-=dt
 if(boss){
  boss.y+=dt*boss.speed
  if(boss.giant)for(const p of plats)if(p.y<boss.y+20)p.expire=-1
 }
 gust=adventure()&&high>=30&&elapsed%11>7?Math.min(320,80+high*.75)*(Math.floor(elapsed/11)%2?1:-1):0
 for(const p of powers){p.magnet=Math.max(0,p.magnet-dt);p.boots=Math.max(0,p.boots-dt)}
 return false
}
function safe(q){
 let p=powers[+!!q.second]
 if(q.boost<=0&&superTime<=0){
  if(p.shield){p.shield=false;award(13)}
  else if(p.wing)p.wing=false
  else return false
 }
 q.y=Math.max(cam+50,(boss?.y??-999)+90);q.vy=640;q.ground=null;q.boost=.42;message('Safe landing!');return true
}
function together(){
 if(!cooperative()||lost||partner.down){carry=0;return}
 if(!carry&&Math.abs(partner.x-x)<48&&Math.abs(partner.y-y)<44){
  if(keys.has('ArrowDown'))carry=1
  else if(keys.has('KeyS'))carry=2
  if(carry)award(17)
 }
 if(carry===1&&!keys.has('ArrowDown')||carry===2&&!keys.has('KeyS'))carry=0
 if(carry===1)Object.assign(partner,{x,y:y+30,vx,vy,ground:null,high,boost:0})
 if(carry===2){x=partner.x;y=partner.y+30;vx=partner.vx;vy=partner.vy;ground=null;fly=0}
}
function overlay(scr){
 g.save();g.textAlign='center'
 if(boss?.giant){
  let py=scr(boss.y),cx=W/2+bossX()*S,top=scr(headY()),r=headRadius()*S
  if(py<H){g.fillStyle='#c6426ac9';g.fillRect(0,py,W,H-py)}
  g.save();g.translate(cx,top);g.scale(S,S)
  g.scale(6,6);sprite(g,heroHead.Tasia,-7,0,1)
  g.restore()
  g.fillStyle='#171434';g.fillRect(cx-r-2,top-2,2*r+4,10*S+4)
  g.fillStyle='#58efbb';g.fillRect(cx-r,top,2*r,10*S)
  g.fillStyle='#15364b';g.font='bold '+10*S+'px monospace';g.fillText('↑ BOUNCE ↑',cx,top+9*S)
 }
 if(hug>0||friendDance>0){
  let a=avatar,b=friendDance>0?'Tasia':mate(),cx=W/2,cy=H*.49
  g.fillStyle='#15102edb';g.fillRect(cx-110,cy-88,220,128)
  let gap=hug>0?Math.min(49,20+Math.max(0,hug-.82)*60):35
  for(let d of [-1,1]){avatar=d<0?a:b;sheep(cx+d*gap,cy+(gear.dance?d*Math.sin(clock*15)*6:0),friendDance>0&&d>0?3.5:2.4,clock,-d,true,false)}
  avatar=a;g.font='22px sans-serif';g.fillText(hug>0?'💞':'🍕',cx,cy-61)
  g.fillStyle='white';g.font='bold 14px monospace';g.fillText(hug>0?'Checkpoint hug!':'Thanks for the pizza!',cx,cy+24)
 }
 g.restore()
}
const tracks=[
 [0,128,[0,1,2,3,4,5,6,7],'triangle'],[3,108,[2,6,4,7,5,3,1,0],'sine'],
 [5,118,[3,1,4,0,6,2,7,4],'triangle'],[-2,148,[5,2,1,6,2,7,4,1],'square'],
 [7,116,[4,3,6,1,0,2,5,7],'sine'],[2,142,[0,4,1,3,7,6,0,5],'triangle'],
 [-5,96,[2,5,6,3,4,0,7,1],'sine'],[-7,103,[6,3,2,0,5,4,1,7],'triangle'],
 [-3,136,[5,6,1,2,3,0,4,7],'sine'],[4,154,[7,4,3,2,0,6,5,1],'triangle']]
function effectsHUD(){
 const p=powers.map((a,i)=>i&&!duo()?'':[a.shield?'🛡️':'',a.extra||a.air?'🪽':'',a.wing?'🪶':'',a.hero==='Rex'?'Jump '+(a.jumps%3+1)+'/3':'',a.magnet?'🧲'+Math.ceil(a.magnet):'',a.boots?'🚀'+Math.ceil(a.boots):''].join(''))
 const parts=[p[0],p[1]?'P2 '+p[1]:'',cooperative()?'💗 '+hearts+'/3':'',pizza?'🍕 '+pizza:'',gust?(gust>0?'Wind →':'← Wind'):'',boss?.giant?'Tasia · Escape F'+boss.goal:'']
 $('buffs').textContent=parts.filter(Boolean).join('  ')
 $('medal').textContent=elapsed<prizeEnd?prizeToast:''
}

const saveKey='sheepy.highestCheckpoint.v1'
const allowsCheckpoint=()=>['Classic','Casual','Rescue'].includes(kind)
let originFloor=0,localOnly=false
function readCheckpoint(){
 try{const n=Number(localStorage.getItem(saveKey));if(Number.isSafeInteger(n)&&n>=0&&n%50===0)return n}catch{}
 return 0
}
// Recover milestones from the previous version's saved run history.
let unlocked=readCheckpoint()
function bank(floor){
 const n=Math.floor(floor/50)*50
 if(!Number.isSafeInteger(n)||n<=unlocked)return
 unlocked=Math.max(n,readCheckpoint())
 try{localStorage.setItem(saveKey,String(unlocked));localOnly=false}catch{localOnly=true}
}
for(const r of gear.runs)bank(r.floor)
if(gear.badges.includes(2))bank(50);if(gear.badges.includes(5))bank(100)
stats.peak=Math.max(stats.peak,unlocked)
if(!available(avatar))gear.hero=avatar='Sheepy'
function saveButton(){
 unlocked=Math.max(unlocked,readCheckpoint())
 $('savesBtn').hidden=!(mode==='menu'||mode==='over')||!allowsCheckpoint()
 $('savesBtn').textContent=unlocked?'Checkpoints · F'+unlocked:'Checkpoints'
}
$('savesBtn').onclick=()=>{
 if(!allowsCheckpoint()||!['menu','over'].includes(mode))return
 saveButton()
 const list=$('floors')
 list.replaceChildren()
 const add=(n,title)=>{
  const btn=document.createElement('button')
  btn.textContent=title
  btn.onclick=()=>{$('savesBox').close();start(n)}
  list.append(btn)
 }
 if(unlocked)add(unlocked,'Continue · Floor '+unlocked)
 add(0,'Start fresh')
 for(let n=unlocked-50;n>0;n-=50)add(n,'Floor '+n)
 $('savesInfo').textContent=(unlocked?kind+' · Score and combo reset. Wool and gear stay yours.':'Land on floor 50 or higher to unlock your first checkpoint.')+(localOnly?' Storage unavailable. Saves last for this tab only.':' Progress saves every 50 floors in this browser.')
 $('savesBox').showModal();list.scrollTop=0
}
function ui(){
 $('results').hidden=mode!=='over'
 document.body.classList.toggle('finished',mode==='over')
 $('sprintBtn').hidden=mode!=='menu'
 $('more').hidden=mode!=='menu'&&mode!=='over';$('install').hidden=mode==='over'
 saveButton()
 let live=mode==='live';document.body.classList.toggle('live',live);$('menu').hidden=live;$('pause').hidden=!live;touchUI();$('chat').hidden=false
 $('label').textContent=mode==='pause'?'RESUME':mode==='over'?'RETRY':'PLAY'
 $('best').textContent='BEST '+best
 if(mobile)$('hint').textContent='Hold ◀ or ▶ to run · Tap JUMP'
 if(!live){clearTouch();keys.clear();pressed=[false,false];save()}
 $('ribbon').hidden=!live;$('msg').hidden=!live
 $('options').textContent=mode==='menu'?avatar+' · '+kind:'Main menu'
 $('locker').hidden=mode!=='menu'
 if(mode==='over'&&kind==='Casual'&&checkpoint)$('label').textContent='F'+checkpoint+' RETRY'
 $('tools').hidden=mode!=='menu';$('giftBtn').textContent=gear.box===day()?'Daily ✓':'Daily gift';$('medal').hidden=!live;$('buffs').hidden=!live;
 if(mode==='menu'){
  const target=heroFloors.findIndex(n=>n>stats.peak)
  $('line').textContent=target<0?'All heroes unlocked! Ready for a gold sprint?':'Reach floor '+heroFloors[target]+' to unlock '+roster[target]+'!'
 }
}
ui()
function start(chosen){
 if(mode!=='pause'&&mode!=='live'&&gear.nick===undefined){playerSetup(()=>start(chosen));return}
 if(mode==='menu'&&kind==='Online'&&!player){hub(false);return}
 if(mode==='live')return
 if(mode==='over'&&kind==='Online'){home();hub(false);return}
 if(mode==='pause'){mode='live';ui();return}
 let resumeAt=mode==='over'&&kind==='Casual'?checkpoint:0
 if(allowsCheckpoint()&&Number.isSafeInteger(chosen)&&chosen>=0&&chosen<=unlocked&&chosen%50===0)resumeAt=chosen
 originFloor=resumeAt; x=y=vx=vy=score=high=elapsed=combo=cam=0;last=-5;grace=.09;buffer=.15;near=false
 plats=[{x:0,y:0,w:420,n:0},{x:52,y:78,w:160,n:1}];ground=plats[0];mode='live';ui();stage=-1;dust=[];spin=flight=squash=wind=beat=0;facing=1;newRun(resumeAt);scenery();say('start');beep(350,550)
}
function pause(){if(mode==='live'){mode='pause';ui();music()}else if(mode==='pause')start()}
function newRun(n){
 splitTimes=[];runCoins=gear.coins;runChain=0;runJumps=stats.jumps
 resetExpansion(n);runDay=day();serial++;raceEnd='';lost=false;fly=saves=until=0;checkpoint=high=n;other=null
 seed=kind==='Daily'?Number(runDay.replaceAll('-','')):kind==='Online'?raceSeed:271828
 if(n){plats=[{x:0,y:n*78,n,w:310},{x:52,y:(n+1)*78,n:n+1,w:160}];ground=plats[0];y=cam=n*78}
 partner={x:-40,y:n*78,vx:0,vy:0,high:n,ground:plats[0],grace:.09,down:false,boost:0,auto:true}
 if(adventure()&&n&&n%100===0&&n%500!==0&&!gear.duels?.includes(n))bossStart(n)
 history=[];ghostData=kind==='Sprint'?gear.sprint?.ghost||[]:[];personal=0
 if(kind==='Classic'&&!originFloor)try{const old=JSON.parse(localStorage.flightGhost);if(old){ghostData=old.data;personal=old.score}}catch{}
 if(kind==='Online'){waitStarted=clock;failures=0;nextSync=0;waiting=true;elapsed=0;message('Room '+room+' · Waiting…',999)}
}
function populate(){
 while(plats.at(-1).y<cam+(H/S)+1250){
 let p=plats.at(-1),n=p.n+1,w=Math.max(97,164-n*.8)+random()*20,limit=210-w/2
 let nx=p.x+(random()<.5?-1:1)*(70+random()*85)
 if(Math.abs(nx)>limit)nx=p.x-Math.sign(nx)*(70+random()*70)
 let xx=Math.min(limit,Math.max(-limit,nx))
 let type=kind==='Sprint'&&n%10===0?'':n>3&&n%3===0?['spring','move','slide','break','blink'][Math.floor(random()*5)]:''
 plats.push({n,x:xx,ox:xx,w,y:p.y+78,type,item:itemFor(n),hazard:adventure()&&n>40&&n%11===7})
 }
}
function finish(result=''){
 if(mode!=='live')return
 raceEnd=result;mode='over';let record=score>best;best=Math.max(best,score)
 if(kind==='Online'&&!result)request({action:'fell',room,player,x:Math.round(x),y:Math.round(y),high,score}).catch(()=>{})
 endSummary()
 if(kind==='Classic'&&!originFloor&&score>0){
  gear.latest={score,floor:high,hero:avatar}
  if(!gear.ranked||score>gear.ranked.score)gear.ranked=gear.latest
 }
 gear.runs.push({hero:avatar,kind,floor:high,score});gear.runs.sort((a,b)=>b.score-a.score);gear.runs.length=Math.min(gear.runs.length,5);save()
 try{localStorage.skyBest=best;if(kind==='Classic'&&!originFloor&&score>personal)localStorage.flightGhost=JSON.stringify({score,data:history})}catch{}
 ui();music();say(record?'record':'fall');beep(380,60,.5)
}
function climb(p,q){
 const prev=q.high
 if(p.n<=prev){if(!q.second)combo=0;return}
 q.high=p.n
 if(kind==='Online'&&q.high>=50)nextSync=0
 if(kind==='Race'&&q.high>=50)raceEnd=q.second?'P2 wins!':'P1 wins!'
 if(kind==='Rescue'&&(lost||partner.down)){
  if(lost){lost=false;x=q.x;y=q.y;ground=p;vx=vy=0}
  else Object.assign(partner,{down:false,x:q.x,y:q.y,ground:p,vx:0,vy:0})
  stats.rescues++;saves=0;award(4);say('rescue')
 }
 if(p.n<=high)return
 const gain=(kind==='Sprint'?Math.min(30,p.n):p.n)-high
 combo=elapsed-last<2.1?Math.min(10,combo+1):1;last=elapsed
 score+=gain*10*combo
 let milestone=Math.floor(high/10)<Math.floor(p.n/10);high+=gain;runChain=Math.max(runChain,combo);scenery()

 if(kind==='Daily'&&high>=40&&gear.day!==runDay){gear.day=runDay;gear.coins+=25;award(6);save();message('Daily clear · +25 wool')}
 if(high>=1)award(0);if(combo>=5)award(1);if(high>=50)award(2)
 if(gain>=4){message((gain>=7?'Double flip':'Sky spin')+' · +'+gain+' floors');say('trick')}
 else if(milestone)say('milestone');else if(near)say('close');else if(combo>=3&&clock-commentTime>4)say('combo')
 if(high>=checkpoint+50){
  checkpoint=Math.floor(high/50)*50
  bank(checkpoint)
  message('Floor '+checkpoint+(localOnly?' · Session checkpoint':' · Checkpoint saved'),2.4)
 }
 milestoneEvent(high-gain)
 if(kind==='Sprint'){sprintSplit(high-gain);if(high>=30)raceEnd="Finish!"}
 beep(440+combo*45,640+combo*45,.09)
}
function move(q,dt){
 let b=q.second,k=b?['KeyA','KeyD','KeyW']:['ArrowLeft','ArrowRight','Space']
 const fx=powers[+!!b],hero=fx.hero
 let d=+keys.has(k[1])-keys.has(k[0]),ice=hero!=='Sasa'&&q.ground?.type==='slide'
 q.vx=d?Math.max(-390,Math.min(390,q.vx+d*dt*(hero==='Amber'?1.65:1)*(ice?650:q.ground?1700:1250))):q.vx*Math.exp(-dt*(ice?.75:q.ground?10:3))
 if(!q.ground&&hero!=='Tom')q.vx=Math.max(-390,Math.min(390,q.vx+gust*dt))
 q.x+=q.vx*dt
 if(Math.abs(q.x)>196){q.x=Math.sign(q.x)*196;q.vx*=-.94;wind=.26;if(!b)burst(16,'#65ffe5',Math.sign(q.vx));beep(195,330,.08)}
 if(q.ground&&(q.ground.broken||q.ground.off||Math.abs(q.x-q.ground.x)>q.ground.w/2+(hero==='Missy'?28:9)))q.ground=null
 q.grace=q.ground?.095:q.grace-dt
 const tap=pressed[+!!b];pressed[+!!b]=false
 if(superTime>0){q.ground=null;q.grace=0;q.boost=Math.max(q.boost,superTime)}
 if(tap&&!q.ground&&q.grace<=0&&(fx.air||fx.extra)&&q.boost<=0){if(fx.air)fx.air=false;else fx.extra=false;q.vy=700;stats.jumps++;award(14);beep(540,950)}
 if(q.grace>0&&(keys.has(k[2])||(b?q.auto:buffer>0)||q.ground?.type==='spring')){
  let speed=Math.abs(q.vx),power=Math.max(0,(speed-235)/155)
  q.vy=545+speed*.49+power*(250+Math.min(combo,8)*57)+(q.ground?.type==='spring'?420:0)
  fx.air=hero==='Agi';fx.jumps++
  if(hero==='Rex'&&fx.jumps%3===0)q.vy+=380
  if(hero==='Little Miss')q.vy+=110
  stats.jumps++;if(stats.jumps>=100)award(20);if(fx.boots>0){q.vy+=480;award(15)}q.vy=Math.min(1480,q.vy);q.auto=false;q.ground=null;q.grace=0
  if(!b){buffer=flight=0;turns=q.vy>1150?2:1;spin=speed>245?q.vy/950:0;burst(spin?24:13,spin?'#ffe272':'#88e4ff');beep(300,660+combo*25)}
 }
 if(q.ground)return
 let old=q.y;q.vy-=1360*dt
 if(hero==='Sheepy'&&keys.has(k[2]))q.vy=Math.max(-275,q.vy)
 if(q.boost>0){q.vy=390;q.boost-=dt}
 q.y+=q.vy*dt
 // A higher ledge catches the player first.
 if(boss&&q.vy<0&&q.y<=headY()&&old>=headY()-dt*boss.speed&&
    !plats.some(p=>!p.off&&!p.broken&&p.y>headY()&&p.y<=old&&Math.abs(q.x-p.x)<p.w/2+(hero==='Missy'?28:10))&&stomp(q,old,dt))return
 for(let i=plats.length-1;i>=0;i--){
  let p=plats[i]
  if(p.item&&!p.off&&!p.broken&&Math.abs(q.x-p.x)<(p.item!==1?29:fx.magnet>0?260:hero==='Marty Mouse'?145:29)&&Math.abs(q.y-p.y-8)<27){
   if(fx.magnet>0&&p.item===1)award(16)
   take(q,p.item);p.item=0
  }
  if(p.hazard&&!p.hit&&!p.off&&!p.broken&&q.boost<=0&&Math.abs(q.y-p.y)<17&&Math.abs(q.x-p.x-Math.sin(elapsed*2+p.n)*p.w*.4)<17){
   p.hit=true
   if(hero==='Josie')q.vy=920;else if(fx.shield){fx.shield=false;award(13)}else{q.vx=q.x>0?-340:340;q.vy=350;combo=0;beep(380,90)}
  }
  if(q.vy<0&&!p.off&&!p.broken&&old>=p.y&&q.y<=p.y&&Math.abs(q.x-p.x)<p.w/2+(hero==='Missy'?28:10)){
   q.y=p.y;q.vy=0;q.ground=p
   if(p.type==='break')p.expire??=elapsed+(hero==='Annita'?2:.5)
   if(!b){burst(12,'#afffff');squash=.13;spin=0}
   climb(p,q);near=false;break
  }
 }
}
function tick(dt){
 if(kind==='Online'){syncRace();if(waiting||high>=50)return}
 if(tickExpansion(dt))return
 elapsed+=dt;updateFX(dt);populate()
 for(const p of plats){
  if(p.type==='move'){let old=p.x;p.x=p.ox*.8+29*Math.sin(elapsed*2+p.n);if(ground===p)x+=p.x-old;if(partner.ground===p)partner.x+=p.x-old}
  p.off=p.type==='blink'&&(elapsed+p.n)%3>2.42;p.broken=p.expire<elapsed
 }
 if(elapsed-last>2.1)combo=0
 together()
 if(!lost&&carry!==2){
  let q={x,y,vx,vy,ground,grace,high,boost:fly};move(q,dt);({x,y,vx,vy,ground,grace,boost:fly}=q)
 }
 if(boss?.arena)return
 if(duo()&&!partner.down&&!raceEnd&&carry!==1){partner.second=true;move(partner,dt)}
 if(boss?.arena)return
 together();buffer-=dt
 if((kind==='Classic'||kind==='Sprint')&&!originFloor&&history.length<18000&&history.length<=elapsed*10)history.push([Math.round(x),Math.round(y)])
 let top=duo()?Math.max(y,partner.y):y
 cam=Math.max(cam+(elapsed>3?dt*Math.min(105,18+elapsed*.8):0),top-base*(duo()?.7:.53)/S)
 if(y<cam-5)near=true
 while(plats.length>2&&plats[0].y<cam-(H-base)/S-90)plats.shift()
 let bottom=Math.max(cam-(H-base)/S-40,boss?boss.y:-Infinity)
 if(y<bottom&&!lost){const q={y,vy,ground,boost:fly};if(safe(q))({y,vy,ground,boost:fly}=q)}
 if(duo()&&partner.y<bottom&&!partner.down)safe(partner)
 if(raceEnd)return finish(raceEnd)
 if(kind==='Race'&&(y<bottom||partner.y<bottom))return finish(y<bottom?'P2 wins!':'P1 wins!')
 if(kind==='Rescue'){
  if(!lost&&y<bottom){lost=true;saves=4}
  if(!partner.down&&partner.y<bottom){partner.down=true;saves=4}
  if((lost&&partner.down)||((lost||partner.down)&&(saves-=dt)<=0))finish('Team down')
 }else if(y<bottom)finish()
}
function draw(){
 g.clearRect(0,0,W,H)
 weather();backdrop();if(typeof seasonalLayer==='function')seasonalLayer()
 if(mode==='menu'){
 let u=Math.min(W/43,H/71),mid=H*(W<=850||H<=650?.53:.565)
 title('SHEEPY',H*.226,u);title('SKYBOUND',H*.226+u*8.15,u*.84,true)
 let scale=Math.min(H/150,W/100);ledge(W/2,mid,scale*42,scale*5,5);sheep(W/2,mid,scale,clock)
 }else{
 if(boss?.arena&&mode==='live'&&hug<=0){drawDuel();return}
 if(roomGame&&mode==='live'){drawBonus();$('chat').hidden=true;$('msg').textContent='';$('buffs').textContent='';$('medal').textContent='';return}
 let scr=a=>base-(a-cam)*S
 for(let p of plats)platform(p,scr);extras(scr)
 drawFX(scr);if(!lost) sheep(W/2+x*S,scr(y),S*1.72,clock,facing,Math.abs(vx)>20,!ground)
 if(mode==='live'){
 $('best').textContent='F'+high+' · '+score+(combo>1?' ×'+combo:'')
 overlay(scr);hud();effectsHUD();if(clock-commentTime>3.5)$('chat').hidden=true
 }else{
 g.fillStyle='#100e36ae';g.fillRect(0,0,W,H)
 if(mode==='over')return
 title('PAUSE',H*.31,Math.min(W/36,H/67))
 g.textAlign='center';g.fillStyle='white';g.font='bold '+Math.min(26,W/17)+'px monospace';g.fillText((raceEnd?raceEnd+' · ':'')+'FLOOR '+high+'   SCORE '+score,W/2,H*.57,W*.94)
 }
 }
}
let prev=0
let heldPad=new Set(),padStart=false,padJump=false
function controller(){
 if(!navigator.getGamepads)return
 let pads
 try{pads=Array.from(navigator.getGamepads()).filter(p=>p?.mapping==='standard').slice(0,2)}catch{return}
 const next=new Set(),down=(p,n)=>!!p?.buttons[n]?.pressed
 const menu=down(pads[0],9),jump=down(pads[0],0)
 if(!document.querySelector('dialog[open]')&&document.hasFocus()){
  if(menu&&!padStart){if(mode==='live'||mode==='pause')pause();else start()}
  else if(jump&&!padJump&&mode!=='live')start()
  if(mode==='live')pads.forEach((pad,i)=>{
   if(i&&!duo())return
   let codes=i?['KeyA','KeyD','KeyS','KeyW']:['ArrowLeft','ArrowRight','ArrowDown','Space']
   if(down(pad,14)||pad.axes[0]<-.32)next.add(codes[0])
   if(down(pad,15)||pad.axes[0]>.32)next.add(codes[1])
   if(down(pad,13)||pad.axes[1]>.6)next.add(codes[2])
   if(down(pad,0)){
    next.add(codes[3])
    if(!heldPad.has(codes[3])){pressed[i]=true;if(!i)buffer=.15}
   }
  })
 }
 for(const k of heldPad)if(!next.has(k))keys.delete(k)
 for(const k of next)keys.add(k)
 heldPad=next;padStart=menu;padJump=jump
}
function frame(t){controller();let dt=Math.min(.06,(t-prev)/1000);prev=t;if(mode==='live'||mode==='menu')weatherTime+=dt;clock=t/1000;music();if(mode==="menu"&&clock-idle>30){idle=clock;say("idle")}while(dt>0&&mode==='live'){let step=Math.min(dt,.008);tick(step);dt-=step}draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame)
$('sprintBtn').onclick=()=>{kind='Sprint';ui();start(0)}
$('play').onclick=start;$('pause').onclick=pause
$('settings').onclick=()=>{if(mode==='live')pause();$('prefs').showModal()}
for(const id of ['quiet','calm','voice','ghost','lite','localOnlyTalk']){
 try{$(id).checked=localStorage['flight'+id]==='1'}catch{}
 $(id).onchange=()=>{try{localStorage['flight'+id]=$(id).checked?'1':'0'}catch{}}
}
$('prefs').onclose=()=>{try{localStorage.skytalk=$('talk').value}catch{}}
$('sound').onclick=()=>{muted=!muted;music();$('sound').style.opacity=muted?.5:1;$('sound').setAttribute('aria-pressed',String(muted));beep(350,650)}
function key(k){if(duo()&&['KeyA','KeyD','KeyW'].includes(k))return k;return ({KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'Space',ArrowUp:'Space'})[k]||k}
onkeydown=e=>{if($('community').open||$('journal').open||$('prefs').open||$('hub').open||$('guide').open||$('savesBox').open)return;let k=key(e.code);if(!['ArrowDown','KeyS','KeyA','KeyD','KeyW','Space','ArrowLeft','ArrowRight','Escape','KeyP','Enter'].includes(k))return;if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();if(e.repeat)return;if(mode==='live'&&(k==='Space'||k==='KeyW'))pressed[+(k==='KeyW')]=true;if(['Escape','KeyP'].includes(k))return pause();if(k==='Space'||k==='Enter'){if(mode!=='live'){start();if(mode==='live'&&k==='Space')keys.add(k);return}buffer=.14}keys.add(k)}
onkeyup=e=>keys.delete(key(e.code));onblur=()=>{keys.clear();if(mode==='live')pause()}
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{
  if(!mobile||mode!=='live')return
  e.preventDefault();b.setPointerCapture(e.pointerId)
  touchKeys.set(e.pointerId,b);b.classList.add('held')
  keys.add(b.dataset.key);if(b.dataset.key==='Space'){buffer=.15;pressed[0]=true}
 }
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>releaseTouch(e.pointerId)
 b.oncontextmenu=e=>e.preventDefault()
}

$('help').onclick=()=>{
 clearTouch();keys.clear()
 $('guide').showModal()
 $('guide').scrollTop=0
}
