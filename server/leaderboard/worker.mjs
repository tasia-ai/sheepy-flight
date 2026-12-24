const allowed='https://tasia-ai.github.io'
const modes=['Classic','Casual','Daily','Rescue','Race','Online','Sprint']
const heroes=['Sheepy','Agi','Tasia','Claus','Marty Mouse','Rex','Missy','Maddy','Angel','Tom','Sasa','Annita','Josie','Amber','Little Miss']
const headers={'Access-Control-Allow-Origin':allowed,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
const json=(data,status=200)=>Response.json(data,{headers,status})
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/events'&&req.method==='GET'){
  const now=Date.now()
  const records=await env.DB.prepare('SELECT * FROM live_events WHERE expires>? UNION ALL SELECT * FROM scheduled_events WHERE expires>? AND created<=?').bind(now,now,now+30000).all()
  return json({now,events:records.results.filter(r=>r.created<=now),upcoming:records.results.filter(r=>r.created>now)})
 }
 if(url.pathname==='/manage')return manage(req,env)
 if(url.pathname==='/')return Response.redirect(allowed+'/sheepy-flight/?v=22',302)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(['/race','/comment'].includes(url.pathname))return gameService(req,env.DB,url.pathname)
 if(url.pathname!=='/scores')return json({error:'missing'},404)
 const db=env.DB,now=Date.now(),mode=url.searchParams.get('mode')||'Classic'
 if(!modes.includes(mode))return json({error:'mode'},400)
 if(req.method==='POST'){
  if(req.headers.get('Origin')!==allowed)return json({error:'origin'},403)
  if(Number(req.headers.get('content-length'))>768)return json({error:'size'},413)
  let r
  try{r=await req.json()}catch{return json({error:'json'},400)}
  const {name,id,score,floor,hero,ms}=r||{}
  if(typeof name!=='string'||!/^[\p{L}\p{N} _-]{1,16}$/u.test(name)||name!==name.trim()||
   typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id)||!heroes.includes(hero)||
   ![score,floor,ms].every(Number.isSafeInteger)||floor<1||floor>1000000||score<floor*10||score>floor*100||score%10||
   ms<floor*30||ms>86400000||mode==='Sprint'&&floor!==30)return json({error:'invalid'},400)
  const key=name.normalize('NFKC').toLowerCase()
  const result=await db.prepare('INSERT OR IGNORE INTO runs SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM runs WHERE player=? AND created>?)<12').bind(id,key,name,mode,score,floor,hero,ms,now,key,now-60000).run()
  if(!result.meta.changes&&!await db.prepare('SELECT id FROM runs WHERE id=?').bind(id).first())return json({error:'slow'},429)
  return json({saved:true})
 }
 if(req.method!=='GET')return json({error:'method'},405)
 const order=mode==='Sprint'?'ms ASC,created ASC':'score DESC,floor DESC,created ASC'
 const read=sort=>db.prepare('SELECT nickname AS login,score,floor,hero,ms,created FROM (SELECT *,ROW_NUMBER() OVER(PARTITION BY player ORDER BY '+sort+') AS n FROM runs WHERE id NOT IN (SELECT run_id FROM hidden_runs) AND mode=? AND created>=?) WHERE n=1 ORDER BY '+sort+' LIMIT 10').bind(mode,mode==='Daily'?Math.floor(now/86400000)*86400000:0)
 const rows=await db.batch([read(order),read('created DESC')])
 return json(rows.map(x=>x.results))
}}

async function gameService(req,db,path){
 if(req.method!=='POST'||req.headers.get('Origin')!==allowed)return json({error:'origin'},403)
 if(Number(req.headers.get('content-length'))>1024)return json({error:'size'},413)
 let payload
 try{payload=await req.json()}catch{return json({error:'json'},400)}
 const {room,player,action,hero,x,y,high,score,event,floor,combo}=payload||{}
 if(path==='/comment'){
  if(![floor,score,combo].every(Number.isSafeInteger)||!heroes.includes(hero))return json({error:'invalid'},400)
  const next=50*(1+Math.floor(floor/50))
  const lines={
   idle:'I’m keeping your pizza warm. Mostly.',
   start:floor?'Back at floor '+floor+'! Next stop, '+next+'.':'Go, '+hero+'! Build speed before you leap.',
   close:'That was close, '+hero+'! Aim for the middle.',
   rescue:'Teamwork! Nobody gets left below floor '+floor+'.',
   pizza:'Pizza jets on! Save me the crust, '+hero+'.',
   combo:combo+'× already! Keep hopping to hold that streak.',
   milestone:'Floor '+floor+'! Just '+(next-floor)+' to your next checkpoint.',
   trick:'Did you see '+hero+' fly? That’s a '+combo+'× combo!',
   record:'New best! '+score+' points. Pizza party at my place!',
   fall:floor?'Floor '+floor+'! Next time, let’s get to '+(floor+1)+'.':'Hold jump to bounce. You’ve got this!'
  }
  return json({comment:Object.hasOwn(lines,event)?lines[event]:'Up we go!'})
 }
 if(action==='board'){
  const r=await db.prepare("SELECT hero, floor AS high, score FROM runs WHERE id NOT IN (SELECT run_id FROM hidden_runs) AND mode='Online' ORDER BY score DESC LIMIT 10").all()
  return json(r.results)
 }
 if(typeof room!=='string'||!/^[A-Z0-9]{4,24}$/.test(room)||typeof player!=='string'||!/^[a-f0-9-]{36}$/.test(player))return json({error:'code'},400)
 const now=Date.now()
 if(action==='join'){
  if(!heroes.includes(hero))return json({error:'hero'},400)
  const pos=JSON.stringify({x:0,y:0,high:0,hero})
  const seed=crypto.getRandomValues(new Uint32Array(1))[0]>>>1
  const [, ,out]=await db.batch([
   db.prepare('DELETE FROM races WHERE (room=? AND (ended<? OR max(seen_a,coalesce(seen_b,0))<?)) OR max(seen_a,coalesce(seen_b,0))<?').bind(room,now-8000,now-60000,now-3600000),
   db.prepare('INSERT INTO races(room,seed,a,pos_a,seen_a) VALUES(?,?,?,?,?) ON CONFLICT(room) DO UPDATE SET b=excluded.a,pos_b=excluded.pos_a,seen_b=excluded.seen_a,start_at=? WHERE b IS NULL AND a<>excluded.a AND ended IS NULL').bind(room,seed,player,pos,now,now+3600),
   db.prepare('SELECT seed FROM races WHERE room=? AND (a=? OR b=?) AND ended IS NULL').bind(room,player,player)
  ])
  return out.results.length?json(out.results[0]):json({error:'full'},409)
 }
 if(!['tick','fell','leave'].includes(action))return json({error:'action'},400)
 if(action==='leave'||action==='fell'){
  await db.batch([
   db.prepare('DELETE FROM races WHERE room=? AND a=? AND b IS NULL').bind(room,player),
   db.prepare('UPDATE races SET winner=CASE WHEN a=? THEN b ELSE a END,ended=? WHERE room=? AND (a=? OR b=?) AND winner IS NULL').bind(player,now,room,player,player)
  ])
  return json({left:true})
 }
 if(![x,y,high].every(Number.isSafeInteger)||Math.abs(x)>220||Math.abs(y)>12000||high<0||high>100)return json({error:'position'},400)
 const pos=JSON.stringify({x,y,high})
 const row=await db.prepare(`UPDATE races SET
  pos_a=CASE WHEN a=?1 THEN json_patch(pos_a,?2) ELSE pos_a END,
  pos_b=CASE WHEN b=?1 THEN json_patch(pos_b,?2) ELSE pos_b END,
  seen_a=CASE WHEN a=?1 THEN ?3 ELSE seen_a END,
  seen_b=CASE WHEN b=?1 THEN ?3 ELSE seen_b END,
  winner=CASE WHEN winner IS NULL AND start_at<=?3 AND (?4>=50 OR (CASE WHEN a=?1 THEN seen_b ELSE seen_a END)<?3-30000) THEN ?1 ELSE winner END
  WHERE room=?5 AND (a=?1 OR b=?1) RETURNING a,pos_a,pos_b,start_at,winner,ended`).bind(player,pos,now,high,room).first()
 if(!row)return json({error:'expired'},410)
 if(row.winner&&!row.ended)await db.prepare('UPDATE races SET ended=? WHERE room=? AND ended IS NULL AND winner=?').bind(now,room,row.winner).run()
 return json({other:JSON.parse(row.a===player?row.pos_b:row.pos_a),countdown:Math.max(0,row.start_at-now),result:row.winner?row.winner===player?'win':'loss':null})
}

async function manage(req,env){
 const reply=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}})
 const secret=env.SHEEPY_ADMIN_SECRET
 if(!secret||secret.length<48||req.headers.get('X-Sheepy-Admin')!==secret||req.method!=='POST')return reply({error:'Forbidden'},403)
 const db=env.DB,now=Date.now()
 const {action,id,room,seed,mode,query,view,page,channel,revision,content,intensity,duration,start}=await req.json()
 if(action==='cancel'||action==='endScheduled'){
  if(typeof revision!=='string')return reply({error:'Missing revision'},400)
  const when=action==='cancel'?'created>?':'created<=?'
  const result=await db.prepare('DELETE FROM scheduled_events WHERE revision=? AND channel=? AND '+when+' AND expires>?').bind(revision,channel,now,now).run()
  return reply({changed:result.meta.changes})
 }
 if(action==='publish'||action==='stop'||action==='schedule'){
  if(!['announcement','season'].includes(channel))return reply({error:'Invalid channel'},400)
  const minutes=Number(duration)
  if(action!=='stop'&&!(channel==='announcement'?[5,15,60,360,1440]:[60,1440,10080,43200]).includes(minutes))return reply({error:'Invalid duration'},400)
  if(action==='stop'){
   if(typeof revision!=='string')return reply({error:'Missing revision'},400)
   const result=await db.prepare('DELETE FROM live_events WHERE channel=? AND revision=?').bind(channel,revision).run()
   return reply({changed:result.meta.changes})
  }
  const value=typeof content==='string'?content.trim().replace(/\s+/gu,' '):''
  if(!value||value.length>140||/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(value))return reply({error:'Invalid content'},400)
  if(channel==='season'&&(!['winter','spring','summer','autumn','spooky','festive','christmas','fireworks'].includes(value)||![1,2,3].includes(intensity)))return reply({error:'Invalid effect'},400)
  if(action==='schedule'){
   if(!Number.isSafeInteger(start)||start<=now||start>now+366*86400000)return reply({changed:0,invalidTime:true})
   const end=start+minutes*60000
   const result=await db.prepare('INSERT INTO scheduled_events (revision,content,intensity,created,expires,channel) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM scheduled_events WHERE channel=? AND created<? AND expires>?) AND NOT EXISTS (SELECT 1 FROM live_events WHERE channel=? AND expires>?)').bind(crypto.randomUUID(),value,channel==='season'?intensity:0,start,end,channel,channel,end,start,channel,start).run()
   return reply({changed:result.meta.changes})
  }
  const args=[crypto.randomUUID(),value,channel==='season'?intensity:0,now,now+minutes*60000,channel]
  const result=await db.prepare('INSERT INTO live_events (revision,content,intensity,created,expires,channel) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM scheduled_events WHERE channel=? AND created<? AND expires>?) ON CONFLICT(channel) DO UPDATE SET revision=excluded.revision,content=excluded.content,intensity=excluded.intensity,created=excluded.created,expires=excluded.expires WHERE live_events.revision=? OR live_events.expires<=?').bind(...args,channel,now+minutes*60000,now,typeof revision==='string'?revision:'',now).run()
  return reply({changed:result.meta.changes})
 }

 if(action==='hide'||action==='restore'){
  if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))return reply({error:'Invalid run'},400)
  const stmt=action==='hide'?db.prepare('INSERT OR IGNORE INTO hidden_runs SELECT id,? FROM runs WHERE id=?').bind(now,id):db.prepare('DELETE FROM hidden_runs WHERE run_id=?').bind(id)
  return reply({changed:(await stmt.run()).meta.changes})
 }
 if(action==='close'){
  if(!Number.isInteger(seed)||typeof room!=='string'||!/^[A-Z0-9]{4,24}$/.test(room))return reply({error:'Invalid room'},400)
  const r=await db.prepare('DELETE FROM races WHERE room=? AND seed=? AND winner IS NULL AND ended IS NULL').bind(room,seed).run()
  return reply({changed:r.meta.changes})
 }
 if(action!=='list')return reply({error:'Unknown command'},400)
 const offset=Number.isInteger(page)&&page>=0&&page<100000?page*25:0
 const filter=modes.includes(mode)?mode:''
 const search=typeof query==='string'?query.slice(0,40).normalize('NFKC').toLowerCase().trim():''
 const scope=view==='hidden'?'h.run_id IS NOT NULL':view==='visible'?'h.run_id IS NULL':'1'
 const items=await db.batch([
  db.prepare('SELECT count(*) AS total,count(distinct player) AS players,count(CASE WHEN created>=? THEN 1 END) AS today,(SELECT count(*) FROM hidden_runs) AS hidden FROM runs').bind(now-86400000),
  db.prepare('SELECT room,seed,b IS NOT NULL AS paired,max(seen_a,coalesce(seen_b,0)) AS seen FROM races WHERE winner IS NULL AND ended IS NULL AND max(seen_a,coalesce(seen_b,0))>? ORDER BY seen DESC LIMIT 101').bind(now-60000),
  db.prepare('SELECT r.id,nickname,mode,score,floor,hero,ms,created,h.hidden_at FROM runs r LEFT JOIN hidden_runs h ON h.run_id=r.id WHERE '+scope+" AND (?='' OR mode=?) AND instr(player,?)>0 ORDER BY created DESC,id DESC LIMIT 26 OFFSET ?").bind(filter,filter,search,offset),
  db.prepare("SELECT * FROM live_events WHERE expires>?").bind(now),
  db.prepare("SELECT * FROM scheduled_events WHERE expires>? ORDER BY created").bind(now)
 ])
 return reply({stats:items[0].results[0],rooms:items[1].results,runs:items[2].results,events:items[3].results.concat(items[4].results.filter(e=>e.created<=now).map(e=>({...e,scheduled:true}))),queue:items[4].results.filter(e=>e.created>now)})
}
