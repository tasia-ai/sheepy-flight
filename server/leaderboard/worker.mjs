const allowed='https://tasia-ai.github.io'
const modes=['Classic','Casual','Daily','Rescue','Race','Online','Sprint']
const heroes=['Sheepy','Agi','Tasia','Claus','Marty Mouse','Rex','Missy','Maddy','Angel','Tom','Sasa','Annita','Josie','Amber','Little Miss']
const headers={'Access-Control-Allow-Origin':allowed,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
const json=(data,status=200)=>Response.json(data,{headers,status})
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/')return Response.redirect(allowed+'/sheepy-flight/?v=17',302)
 if(url.pathname!=='/scores')return json({error:'missing'},404)
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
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
 const read=sort=>db.prepare('SELECT nickname AS login,score,floor,hero,ms,created FROM (SELECT *,ROW_NUMBER() OVER(PARTITION BY player ORDER BY '+sort+') AS n FROM runs WHERE mode=? AND created>=?) WHERE n=1 ORDER BY '+sort+' LIMIT 10').bind(mode,mode==='Daily'?Math.floor(now/86400000)*86400000:0)
 const rows=await db.batch([read(order),read('created DESC')])
 return json(rows.map(x=>x.results))
}}
