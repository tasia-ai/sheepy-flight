const $=id=>document.getElementById(id),c=$('game'),g=c.getContext('2d'),rand=Math.random,keys=new Set(),mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
let W,H,S,base,mode='menu',score=0,high=0,combo=0,best=0,x,y,vx,vy,cam,plats,ground,buffer,grace,elapsed,last,clock=0,muted=false,audio,seq=0,scene=0,skyId=0,commentTime=0,near=false
try{best=+localStorage.skyBest||0;for(let id of ['talk'])$(id).value=localStorage['sky'+id]||''}catch{}
const pal={k:'#171434',v:'#43345e',w:'#fffdf1',s:'#c4cee9',d:'#8e90bf',p:'#ff8ca8',r:'#ee3863',a:'#ffba51',b:'#7c58cb',l:'#d29bff',m:'#57f7e3'}
function sprite(ctx,data,X,Y,u){data.forEach((row,j)=>[...row].forEach((ch,i)=>{if(pal[ch]){ctx.fillStyle=pal[ch];ctx.fillRect(X+i*u,Y+j*u,u,u)}}))}
sprite($('face').getContext('2d'),['.......kkk','.......kmk','........k','...kkkkkkkkkk','..kllllllbbbbk','.klbbbbbbbbbbbk','.kbkkkkkkkkkkbk','kkkvvvvvvvvvvkkk','mlkvvmmvvvmmvklm','mlkvvmmvvvmmvklm','mlkvvvvvvvvvvklm','kkkvvpvmmvvpvkkk','.kbkkkkkkkkkkbk','..kbbbbbbbbbbk','...kkkkkkkkkk','.....klmmbk','....kbbllbbk'].map(s=>'.'+s),0,0,1)
const wool=['.........kkkkk','.....kkkkwwwwwkkk','....kwwwwwwwwwwwwk','...kwwwwwwwwwwwwwsk','..kwwwwwswwwwswwwwwk','.kkkwwskksssskkwwwkkk','kvvvkkkkvvvvvvkkkkvvvk','kppvvkvvvvvvvvvvkvvppk','.kkkksvkvvvvvvkvskkkk','..kwwkvwkvvvvkwvkwsk','.kwwwkvkkvvvvkkvkwssk','.kwwwkvppvkkvppvkwssk','.kwwwskvvvppvvvkswssk','..kswwskkkkkkkkswwsk','..kswwrrrraarrrrrrkk','...kswsrrraarrrkskrrk','....ksssssssssssk.krrk','.....kkkkkkkkkkk...kk']
function sheep(X,Y,u,t,dir=1,run=false,air=false){
 g.save();g.translate(Math.round(X),Math.round(Y));g.scale(dir*u,u)
 if(mode!=='menu'&&!$('calm').checked){
  const q=squash/.13
  g.translate(0,-10)
  g.rotate(air&&spin?Math.PI*2*flight*flight*(3-2*flight):air?vx*dir*.00055:run?.12:0)
  g.translate(0,10)
  g.scale(1+q*.17,1-q*.21)
 }
 let a=air?(vy>0?2:-2):run?Math.round(Math.sin(t*23)*2):0
 sprite(g,['kkk','kvk','kkk'],-6-a,-3-Math.max(0,a),1);sprite(g,['kkk','kvk','kkk'],3+a,-3+Math.min(0,a),1)
 sprite(g,wool,-11,-20+(air?0:Math.round(Math.sin(t*3)*.65)),1);g.restore()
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
 let z=h/6;r(0,0,w,h,'#17153f');r(z,-z,w-2*z,h+2*z,'#17153f');r(z,z,w-2*z,h-1.6*z,'#5059b1');r(z,z,w-2*z,2.4*z,'#69c9f8')
 for(let i=2;i<w/z-3;i+=4){let l=(Math.sin(i*7+seed)+1)*1.6;r(i*z,2*z,z,(2+l)*z,'#8988e3');if(l>2){r(i*z,4*z,z,(l+1)*z,'#a2e3ff');r(i*z,2*z,z,2*z,'#efffff')}}
 r(z,0,w-2*z,1.8*z,'#fff');r(2*z,-.48*z,w-4*z,z,'#fff')
}
function resize(){W=innerWidth;H=innerHeight;c.width=W;c.height=H;S=Math.min(W/420,H/650);base=H-(mobile?106:52)}
onresize=resize;resize()
function beep(f,end,len=.12){if(muted||!window.AudioContext)return;try{audio??=new AudioContext();audio.resume();let o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+len);v.gain.value=.16;v.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(v).connect(audio.destination);o.start();o.stop(t+len)}catch{}}
const post=async(id,payload,ms)=>{let url=new URL($(id).value);if(url.protocol!=='https:'||url.username||url.password)throw Error();let res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(ms),credentials:'omit'});if(!res.ok)throw Error();return res}
async function say(event){
 const lines={start:['Run first, then jump higher!','Let’s race the snow, Sheepy!'],combo:['That wool has wings!','Keep that streak alive!'],close:['That was one fluffy save!','My pizza nearly went flying!'],milestone:['Floor '+high+'! I owe you pizza.','Look how tiny the village is!'],fall:['Gravity wins this round.','Soft landing. Probably.'],record:['New best! Pizza’s on me!']}
 let id=++seq;commentTime=clock;$('chat').hidden=false;$('line').textContent=lines[event][Math.floor(rand()*lines[event].length)]
 if(!$('talk').value)return
 try{let obj=await (await post('talk',{event,floor:high,score,combo},4000)).json(),s=obj.comment||obj.choices?.[0]?.message?.content;if(id===seq&&typeof s==='string'&&s.trim())$('line').textContent=s.slice(0,85)}catch{}
}
const photos=['mizuno-as-Big_Dipper.jpg','mizuno-as-Winter_Grand_Triangle.jpg','vale1ntin0omf-Electric_Veins_of_the_Storm.jpg','mendhak-Bluebells_Suspended_In_Time.jpg']
const photoURL=name=>name
let dust=[],facing=1,spin=0,flight=0,squash=0,wind=0,trail=0,weatherTime=0
function burst(n,color,side=0){
 if($('calm').checked)return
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
 if(!ground&&Math.abs(vx)>240&&(trail-=dt)<=0){burst(2,'#ffde69');trail=.035}
 for(const a of dust){a.life-=dt;a.x+=dt*a.dx;a.y+=dt*a.dy;a.dy-=395*dt}
 dust=dust.filter(a=>a.life>0)
}
function drawFX(scr){
 if($('calm').checked)return
 for(const a of dust){g.globalAlpha=Math.min(1,3*a.life);g.fillStyle=a.col;let z=Math.ceil(S*a.size*Math.sqrt(a.life/a.max));g.fillRect(W/2+a.x*S,scr(a.y),z,z)}
 g.globalAlpha=1
}
function weather(){
 const calm=$('calm').checked,t=calm?0:weatherTime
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
  let bar=Math.floor(beat/8)%8,i=beat%8,ch=chords[bar],m=tune[bar][i]
  note(m,.105,.38);if(beat>=64&&i%2===0)note(m?m-12:0,.055,.29,'sine')
  note(ch[[1,2,3,2,1,3,2,3][i]]+12,.038,.23,'sine')
  if(i%2===0)note(ch[i===6?1:0]-12,.15,.41)
  if(i%4===0)note(48,.17,.16,'sine',true)
  if(i%2)note(112,.009,.045,'square')
  beat=(beat+1)%128;nextBeat+=.234375
 }
}

let stage=-1
function scenery(){
 const floor=Math.floor(high/20)*20
 if(stage===floor)return
 stage=floor
 scene=(scene+1+Math.floor(rand()*(photos.length-1)))%photos.length
 $('sky').style.backgroundImage='url("'+photoURL(photos[scene])+'")'
 if(floor)burst(50,'#ffe36b')
}
$('sky').style.backgroundImage='url("'+photoURL(photos[0])+'")'
function ui(){
 let live=mode==='live';document.body.classList.toggle('live',live);$('menu').hidden=live;$('pause').hidden=!live;$('touch').hidden=!live||!mobile;$('chat').hidden=false
 $('label').textContent=mode==='pause'?'RESUME':mode==='over'?'RETRY':'PLAY'
 $('best').textContent='BEST '+best
 if(mobile)$('hint').textContent='Hold ◀ or ▶ to run · Tap JUMP'
 if(!live)keys.clear()
}
ui()
function start(){
 if(mode==='live')return
 if(mode==='pause'){mode='live';ui();return}
 x=y=vx=vy=score=high=elapsed=combo=cam=0;last=-5;grace=.09;buffer=.15;near=false
 plats=[{x:0,y:0,w:420,n:0},{x:52,y:78,w:160,n:1}];ground=plats[0];mode='live';ui();stage=-1;dust=[];spin=flight=squash=wind=beat=0;facing=1;scenery();say('start');beep(350,550)
}
function pause(){if(mode==='live'){mode='pause';ui();music()}else if(mode==='pause')start()}
function tick(dt){
 elapsed+=dt;updateFX(dt)
 while(plats.at(-1).y<cam+H/S+300){
 let p=plats.at(-1),n=p.n+1,w=Math.max(87,158-n*.8)+rand()*20,limit=210-w/2
 let nx=p.x+(rand()<.5?-1:1)*(70+rand()*95)
 if(Math.abs(nx)>limit)nx=p.x-Math.sign(nx)*(70+rand()*80)
 plats.push({n,x:Math.min(limit,Math.max(-limit,nx)),w,y:p.y+78})
 }
 let d=+keys.has('ArrowRight')-keys.has('ArrowLeft')
 vx=d?Math.max(-370,Math.min(370,vx+d*dt*(ground?1700:1250))):vx*Math.exp(-dt*(ground?10:3))
 x+=vx*dt;if(Math.abs(x)>196){x=Math.sign(x)*196;vx*=-.91;wind=.26;burst(16,'#65ffe5',Math.sign(vx));beep(195,330,.08)}
 if(ground&&Math.abs(x-ground.x)>ground.w/2+9)ground=null
 grace=ground?.095:grace-dt
 if(grace>0&&(buffer>0||keys.has('Space'))){vy=545+Math.abs(vx)*.58;ground=null;grace=buffer=0;flight=0;spin=Math.abs(vx)>245?.69:0;burst(spin?24:13,spin?'#ffe272':'#88e4ff');beep(300,660+combo*25)}
 buffer-=dt
 if(!ground){
 let old=y;vy-=1360*dt;y+=vy*dt
 if(vy<0)for(let i=plats.length-1;i>=0;i--){
 let p=plats[i];if(old>=p.y&&y<=p.y&&Math.abs(x-p.x)<p.w/2+10){
 y=p.y;burst(vy<-430?15:7,"#afffff");squash=.13;spin=0;vy=0;ground=p
 if(p.n>high){
 combo=elapsed-last<1.38?Math.min(10,combo+1):1;last=elapsed
 score+=(p.n-high)*10*combo
 let milestone=Math.floor(high/10)<Math.floor(p.n/10);high=p.n;scenery();beep(440+combo*45,640+combo*45,.09)
 if(milestone)say('milestone');else if(near)say('close');else if(combo>=3&&clock-commentTime>4)say('combo')
 }else combo=0
 near=false;break
 }}
 }
 if(elapsed-last>1.38)combo=0
 cam=Math.max(cam+(elapsed>3?dt*Math.min(105,18+elapsed*.8):0),y-base*.53/S)
 if(y<cam-5)near=true
 while(plats.length>2&&plats[0].y<cam-(H-base)/S-90)plats.shift()
 if(y<cam-(H-base)/S-40){
 mode='over';let record=score>best;best=Math.max(best,score);try{localStorage.skyBest=best}catch{}ui();say(record?'record':'fall');beep(380,60,.5)
 }
}
function draw(){
 g.clearRect(0,0,W,H)
 weather()
 if(mode==='menu'){
 let u=Math.min(W/43,H/71),mid=H*(W<=850||H<=650?.53:.565)
 title('SHEEPY',H*.226,u);title('SKYBOUND',H*.226+u*8.15,u*.84,true)
 let scale=Math.min(H/150,W/100);ledge(W/2,mid,scale*42,scale*5,5);sheep(W/2,mid,scale,clock)
 }else{
 let scr=a=>base-(a-cam)*S
 for(let p of plats){ledge(W/2+p.x*S,scr(p.y),p.w*S,17*S,p.n)}
 drawFX(scr);sheep(W/2+x*S,scr(y),S*1.72,clock,facing,Math.abs(vx)>20,!ground)
 if(mode==='live'){
 $('best').textContent='F'+high+' · '+score+(combo>1?' ×'+combo:'')
 if(clock-commentTime>3.5)$('chat').hidden=true
 }else{
 g.fillStyle='#100e36ae';g.fillRect(0,0,W,H)
 title(mode==='over'?'GAME':'PAUSE',H*.31,Math.min(W/36,H/67))
 if(mode==='over')title('OVER',H*.445,Math.min(W/36,H/67),true)
 g.textAlign='center';g.fillStyle='white';g.font='bold '+Math.min(26,W/17)+'px monospace';g.fillText('FLOOR '+high+'   SCORE '+score,W/2,H*.57)
 }
 }
}
let prev=0
function frame(t){let dt=Math.min(.06,(t-prev)/1000);prev=t;if(mode==='live'||mode==='menu')weatherTime+=dt;clock=t/1000;music();while(dt>0&&mode==='live'){let step=Math.min(dt,.008);tick(step);dt-=step}draw();requestAnimationFrame(frame)}
requestAnimationFrame(frame)
$('play').onclick=start;$('pause').onclick=pause
$('settings').onclick=()=>{if(mode==='live')pause();$('prefs').showModal()}
for(const id of ['quiet','calm']){
 try{$(id).checked=localStorage['flight'+id]==='1'}catch{}
 $(id).onchange=()=>{try{localStorage['flight'+id]=$(id).checked?'1':'0'}catch{}}
}
$('prefs').onclose=()=>{try{localStorage.skytalk=$('talk').value}catch{}}
$('sound').onclick=()=>{muted=!muted;music();$('sound').style.opacity=muted?.5:1;$('sound').setAttribute('aria-pressed',String(muted));beep(350,650)}
function key(k){return ({KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'Space',ArrowUp:'Space'})[k]||k}
onkeydown=e=>{if($('prefs').open)return;let k=key(e.code);if(!['Space','ArrowLeft','ArrowRight','Escape','KeyP','Enter'].includes(k))return;if(e.code==='Enter'&&e.target.tagName==='BUTTON')return;e.preventDefault();if(e.repeat)return;if(['Escape','KeyP'].includes(k))return pause();if(k==='Space'||k==='Enter'){if(mode!=='live')return start();buffer=.14}keys.add(k)}
onkeyup=e=>keys.delete(key(e.code));onblur=()=>{keys.clear();if(mode==='live')pause()}
for(let b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);if(b.dataset.key==='Space')buffer=.15};b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
