import {key} from '../web/matcher.js'

class Problem extends Error {
 constructor(status,message){ super(message);this.status=status }
}
function check(ok,status=400,message='Girilen bilgileri kontrol et.'){
 if(!ok)throw new Problem(status,message)
}
function clean(v,max,min=1){
 check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max)
 return v.trim()
}
function number(n,min=1,max=Number.MAX_SAFE_INTEGER){
 check(Number.isSafeInteger(n)&&n>=min&&n<=max)
 return n
}
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const closed='Bu ilan artık takasa açık değil.'
const denied='Bu işlem için yetkin yok.'
const conflict='Bu teklif artık geçerli değil.'
const memberRequired='Önce bir profil oluştur.'
function asset(path){
 const file=assets[path==='/'?'/index.html':path]
 if(!Array.isArray(file))return new Response('Bulunamadı',{status:404})
 return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{
  'Content-Type':file[0],'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Cache-Control':path.startsWith('/img/')?'public, max-age=3600':'no-cache',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'"
 }})
}
async function route(req,env,ctx){
 const {pathname:path,origin}=new URL(req.url)
 const post=req.method==='POST'
 check(post||req.method==='GET'||req.method==='HEAD',405)
 if(!path.startsWith('/api/'))return asset(path)
 const db=env.DB
 const q=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql)
 const rows=async(...args)=>(await q(...args).all()).results
 const one=(...args)=>q(...args).first()
 const identity=req.headers.get('oai-authenticated-user-id')
 const user=identity?await one('SELECT id,name FROM members WHERE identity=?',identity):null
 const uid=user?.id
 const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
 const admin=!!(uid&&email&&env.DENKLE_OWNER&&email===env.DENKLE_OWNER)
 if(!post&&path==='/api/reputation'){
  const params=new URL(req.url).searchParams
  return reputation(number(Number(params.get('member'))),Number(params.get('before'))||Number.MAX_SAFE_INTEGER,one,rows)
 }
 if(!post&&path==='/api/home'){
  const focus=Number(new URL(req.url).searchParams.get('focus'))||0
  const list=await rows(`${ratingStats} SELECT l.id,l.owner,m.name,l.title,l.kind,l.cat,l.condition,l.city,l.district,l.wants,l.description,
    ${ratingColumns},
    CASE WHEN photo IS NULL THEN '' ELSE '/api/photo/'||l.id END AS picture
    FROM listings l JOIN members m ON l.owner=m.id LEFT JOIN ratings r ON r.recipient=l.owner WHERE l.state='open' AND l.hidden=0 ORDER BY (l.id=?) DESC,l.id DESC LIMIT 500`,number(focus,0))
  const favs=user?(await rows("SELECT item FROM favorites JOIN listings ON item=listings.id WHERE member=? AND state='open' AND hidden=0",uid)).map(f=>f.item):[]
  return json({signed:!!identity,user:user?{...user,admin}:null,items:list.map(i=>({...withBadge(i),wants:JSON.parse(i.wants)})),favs})
 }
 if(!post&&/^\/api\/photo\/\d+$/.test(path)){
  const record=await one("SELECT photo FROM listings WHERE id=? AND state='open' AND (hidden=0 OR ?=1)",Number(path.split('/').pop()),+admin)
  const file=record?.photo&&await env.BUCKET.get(record.photo)
  check(file,404,closed)
  return new Response(file.body,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}})
 }
 check(identity,401,'Giriş yapman gerekiyor.')
 let b={}
 if(post){
  check(req.headers.get('X-Denkle')==='1'&&req.headers.get('content-type')?.split(';')[0]==='application/json',403,denied)
  if(req.headers.get('Origin'))check(req.headers.get('Origin')===origin,403,denied)
  check(Number(req.headers.get('content-length')||0)<1600000,413,'Dosya çok büyük.')
  try{b=await req.json()}catch{throw new Problem(400,'Veri okunamadı.')}
  check(b&&typeof b==='object')
  if(path==='/api/profile'){
   const name=clean(b.name,30,2)
   check(!name.includes('@')&&!/[\r\n]/.test(name))
   await q('INSERT INTO members(identity,name) VALUES(?,?) ON CONFLICT(identity) DO UPDATE SET name=excluded.name',identity,name).run()
   return json({ok:true})
  }
 }
 check(uid,403,memberRequired)
 const alertResponse=await alertApi({path,post,b,env,uid,q,rows})
 if(alertResponse)return alertResponse
 const emit=notifier({uid,ctx,env,q,rows})
 const result=await community({uid,post,path,req,admin,db,q,rows,one,b})
 if(result)return result
 if(!post&&path==='/api/rooms'){
  const rooms=await rows(`SELECT r.id,r.creator,r.status,r.created,l.title,
   (SELECT max(id) FROM messages WHERE room=r.id) AS latest
   FROM participants p JOIN rooms r ON r.id=p.room LEFT JOIN listings l ON r.topic=l.id
   WHERE p.member=? ORDER BY coalesce((SELECT max(sent) FROM messages WHERE room=r.id),r.created) DESC,r.rowid DESC LIMIT 100`,uid)
  if(!rooms.length)return json([])
  const group=await rows(`SELECT p.room,p.member,m.name,p.approved,p.received,l.title,
   EXISTS(SELECT 1 FROM reviews v WHERE v.room=p.room AND v.author=p.member) AS rated FROM participants p
   JOIN members m ON m.id=p.member LEFT JOIN listings l ON l.id=p.item
   WHERE p.room IN (SELECT value FROM json_each(?)) ORDER BY p.slot`,JSON.stringify(rooms.map(r=>r.id)))
  return json(rooms.map(r=>({...r,people:group.filter(p=>p.room===r.id)})))
 }
 if(!post&&path==='/api/messages'){
  const room=clean(new URL(req.url).searchParams.get('room'),50)
  check(await one('SELECT 1 FROM participants WHERE room=? AND member=?',room,uid),403,denied)
  const before=Number(new URL(req.url).searchParams.get('before'))||Number.MAX_SAFE_INTEGER
  return json((await rows(`SELECT id,CASE WHEN hidden=1 THEN 'Mesaj yönetici tarafından gizlendi.' ELSE body END AS body,hidden,sent,sender FROM messages WHERE room=? AND id<? ORDER BY id DESC LIMIT 60`,room,before)).reverse())
 }
 check(post,404,'Sayfa bulunamadı.')
 if(path==='/api/list'){
  const fields=[uid,clean(b.title,65),clean(b.kind,48),number(b.cat,1,8),number(b.condition,0,3),clean(b.city,32),clean(b.district||'',32,0)]
  check(Array.isArray(b.wants)&&b.wants.length>0&&b.wants.length<=10)
  fields.push(JSON.stringify(b.wants.map(w=>clean(w,48))),clean(b.description||'',600,0))
  check((await one("SELECT count(*) n FROM listings WHERE owner=? AND (state='open' OR created>unixepoch()-86400)",uid)).n<30,429,'İlan sınırına ulaştın.')
  const prohibited=banned([b.title,b.kind,b.description||'',...b.wants],(await rows('SELECT term FROM blocked_terms')).map(r=>r.term))
  check(!prohibited,422,'Bu ilan yasaklı ürün filtresine takıldı. Başlığı, açıklamayı ve istediğin ürünleri kontrol et.')
  let photo=null
  if(b.picture){
   check(typeof b.picture==='string'&&b.picture.length<1500000&&b.picture.startsWith('data:image/jpeg;base64,/9j/'),400,'Geçersiz fotoğraf.')
   let bytes
   try{bytes=Uint8Array.from(atob(b.picture.slice(23)),c=>c.charCodeAt(0))}catch{throw new Problem(400,'Fotoğraf okunamadı.')}
   photo=crypto.randomUUID()+'.jpg'
   await env.BUCKET.put(photo,bytes,{httpMetadata:{contentType:'image/jpeg'}})
  }
  const result=await q('INSERT INTO listings(owner,title,kind,cat,condition,city,district,wants,description,photo) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id',...fields,photo).first()
  await emit('match',null,result.id)
  return json(result)
 }
 if(path==='/api/favorite'){
  const item=number(b.item)
  if(b.on===true)await q("INSERT OR IGNORE INTO favorites SELECT ?,id FROM listings WHERE id=? AND state='open' AND hidden=0",uid,item).run()
  else await q('DELETE FROM favorites WHERE member=? AND item=?',uid,item).run()
  return json({ok:true})
 }
 if(path==='/api/remove'){
  const item=number(b.item)
  const [r]=await db.batch([
   q("UPDATE listings SET state='removed' WHERE id=? AND owner=? AND state='open' RETURNING photo",item,uid),
   q(`UPDATE rooms SET status='expired' WHERE status='pending' AND id IN
    (SELECT room FROM participants JOIN listings ON listings.id=item WHERE item=? AND owner=? AND state='removed')`,item,uid)
  ])
  check(r.results.length,409,closed)
  if(r.results[0].photo)await env.BUCKET.delete(r.results[0].photo)
  return json({ok:true})
 }
 if(path==='/api/chat'||path==='/api/offer'){
  const dm=path==='/api/chat'
  const ids=dm?[number(b.item)]:b.items
  check(Array.isArray(ids)&&ids.length>=(dm?1:2)&&ids.length<=4)
  ids.forEach(i=>number(i))
  const data=await rows("SELECT id,owner,kind,wants FROM listings WHERE id IN (SELECT value FROM json_each(?)) AND state='open' AND hidden=0",JSON.stringify(ids))
  check(data.length===ids.length,409,closed)
  const list=ids.map(id=>data.find(i=>i.id===id))
  check(new Set(list.map(i=>i.owner)).size===list.length)
  if(dm)check(list[0].owner!==uid)
  else{
   check(list[0].owner===uid,403,denied)
   check(list.every((i,n)=>JSON.parse(i.wants).map(key).includes(key(list[(n+1)%list.length].kind))),400,'Ürünler birbiriyle eşleşmiyor.')
  }
  const pivot=ids.indexOf(Math.min(...ids))
  const sig=dm?'dm:'+uid+':'+ids[0]:'swap:'+ids.slice(pivot).concat(ids.slice(0,pivot)).join(',')
  const active=()=>one("SELECT id FROM rooms WHERE signature=? AND status IN ('pending','chat')",sig)
  const prior=await active()
  if(prior)return json(prior)
  check((await one('SELECT count(*) n FROM rooms WHERE creator=? AND created>unixepoch()-3600',uid)).n<50,429,'Daha sonra tekrar dene.')
  const room=crypto.randomUUID()
  const members=dm?[uid,list[0].owner]:list.map(i=>i.owner)
  await db.batch([
   q(`INSERT OR IGNORE INTO rooms(id,creator,topic,signature,status)
      SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM listings WHERE state='open' AND hidden=0 AND id IN (SELECT value FROM json_each(?)))=?`,
      room,uid,dm?ids[0]:null,sig,dm?'chat':'pending',JSON.stringify(ids),ids.length),
   ...members.map((member,index)=>q('INSERT INTO participants(room,member,slot,item,approved) SELECT id,?,?,?,? FROM rooms WHERE id=?',member,index,dm?null:ids[index],+(!dm&&index===0),room))
  ])
  const created=await active()
  check(created,409,closed)
  if(!dm&&created.id===room)await emit('offer',room)
  return json(created)
 }
 if(path==='/api/send'){
  const room=clean(b.room,50),body=clean(b.body,1000)
  check(await one('SELECT 1 FROM participants WHERE room=? AND member=?',room,uid),403,denied)
  const result=await q(`INSERT INTO messages(room,sender,body) SELECT ?,?,? WHERE
   (SELECT count(*) FROM messages WHERE sender=? AND sent>unixepoch()-60)<30
   AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND status IN ('chat','pending','accepted'))`,room,uid,body,uid,room).run()
  check(result.meta.changes,409,'Sohbet kapalı veya mesaj sınırına ulaştın.')
  await emit('message',room)
  return json({ok:true})
 }
 if(path==='/api/respond'){
  const room=clean(b.room,50)
  check(typeof b.accept==='boolean')
  check(await one('SELECT 1 FROM participants WHERE room=? AND member=?',room,uid),403,denied)
  if(!b.accept){
   const r=await q("UPDATE rooms SET status='cancelled' WHERE id=? AND status='pending'",room).run()
   check(r.meta.changes,409,conflict)
   await emit('cancelled',room)
   return json({ok:true})
  }
  // Approval, unanimous decision, reservation and invalidation are a single D1 transaction.
  const [vote,locked]=await db.batch([
   q(`UPDATE participants SET approved=1 WHERE room=? AND member=? AND approved=0
    AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND status='pending')`,room,uid,room),
   q(`UPDATE rooms SET status='accepted' WHERE id=? AND status='pending'
    AND NOT EXISTS(SELECT 1 FROM participants p JOIN listings l ON p.item=l.id WHERE room=? AND (approved=0 OR l.state!='open' OR l.hidden=1))`,room,room),
   q(`UPDATE listings SET state='taken' WHERE state='open' AND hidden=0 AND id IN (SELECT item FROM participants WHERE room=?)
    AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND status='accepted')`,room,room),
   q(`UPDATE rooms SET status='expired' WHERE status='pending' AND id IN
   (SELECT p.room FROM participants p JOIN listings l ON l.id=p.item WHERE l.state!='open' AND p.item IN (SELECT item FROM participants WHERE room=?))`,room)
  ])
  check(vote.meta.changes,409,conflict)
  await emit(locked.meta.changes?'accepted':'vote',room)
  return json({ok:true})
 }
 throw new Problem(404,'İşlem bulunamadı.')
}
export default {async fetch(req,env,ctx){
 try{return await route(req,env,ctx)}catch(e){
  if(e instanceof Problem)return json({error:e.message},e.status)
  console.error('Denkle request failed',new URL(req.url).pathname,e.name)
  return json({error:'İşlem tamamlanamadı. Lütfen tekrar dene.'},500)
 }
}}
