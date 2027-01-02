// No message content or account details are sent to a push provider.
function validEndpoint(value){
 try{
  const u=new URL(value)
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.length>1&&
   (['fcm.googleapis.com','updates.push.services.mozilla.com','push.services.mozilla.com','web.push.apple.com'].includes(u.hostname)
    ||u.hostname.endsWith('.notify.windows.com')||u.hostname.endsWith('.push.apple.com'))
 }catch{return false}
}
const url64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const encode=value=>new TextEncoder().encode(JSON.stringify(value))
const publicKey=jwk=>{
 const coordinate=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 return url64([4,...coordinate(jwk.x),...coordinate(jwk.y)])
}
async function pushWakeups(env,members,q,rows){
 if(!env.DENKLE_PUSH_KEY||!members.length)return
 const devices=await rows('SELECT endpoint FROM devices WHERE member IN (SELECT value FROM json_each(?)) ORDER BY created DESC LIMIT 40',JSON.stringify(members))
 if(!devices.length)return
 const jwk=JSON.parse(env.DENKLE_PUSH_KEY)
 const signing=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign'])
 await Promise.allSettled(devices.map(async ({endpoint})=>{
  if(!validEndpoint(endpoint))return
  const header=url64(encode({typ:'JWT',alg:'ES256'}))
  const claims=url64(encode({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+3600,sub:'https://denkle-takas.lemony-giant-6346.chatgpt.site/'}))
  const data=header+'.'+claims
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signing,new TextEncoder().encode(data))
  const token=data+'.'+url64(new Uint8Array(sig))
  const response=await fetch(endpoint,{method:'POST',redirect:'error',headers:{TTL:'1800',Authorization:'vapid t='+token+', k='+publicKey(jwk)},body:new Uint8Array(0)})
  if(response.status===410||response.status===404)await q('DELETE FROM devices WHERE endpoint=?',endpoint).run()
  await response.body?.cancel()
 }))
}
async function alertApi({path,post,b,env,uid,q,rows}){
 if(path==='/api/watches')return watchApi({uid,post,b,q,rows})
 if(path==='/api/alerts'&&!post){
  const feed=await rows(`SELECT a.id,CASE WHEN a.nearby=1 THEN 'nearby' ELSE a.kind END AS kind,a.room,a.item,a.seen,a.created,
    l.title,l.city,l.district FROM alerts a LEFT JOIN listings l ON a.nearby=1 AND l.id=a.item AND l.hidden=0 AND l.state='open'
    WHERE a.member=? ORDER BY a.id DESC LIMIT 100`,uid)
  return json({feed,pushKey:env.DENKLE_PUSH_KEY?publicKey(JSON.parse(env.DENKLE_PUSH_KEY)):null})
 }
 if(path==='/api/seen'&&post){
  if(b.through)await q('UPDATE alerts SET seen=1 WHERE member=? AND id<=?',uid,number(b.through)).run()
  else await q('UPDATE alerts SET seen=1 WHERE member=? AND id=?',uid,number(b.id)).run()
  return json({ok:true})
 }
 if(path==='/api/device'&&post){
  const endpoint=clean(b.endpoint,2400)
  check(validEndpoint(endpoint),400,'Bu tarayıcının bildirim servisi desteklenmiyor.')
  if(b.enabled===false)await q('DELETE FROM devices WHERE endpoint=? AND member=?',endpoint,uid).run()
  else{
   check(b.enabled===true&&env.DENKLE_PUSH_KEY,400,'Bildirimler şu an açılamıyor.')
   await env.DB.batch([
    q('INSERT OR REPLACE INTO devices(endpoint,member) VALUES(?,?)',endpoint,uid),
    q('DELETE FROM devices WHERE member=? AND rowid NOT IN (SELECT rowid FROM devices WHERE member=? ORDER BY rowid DESC LIMIT 5)',uid,uid)
   ])
  }
  return json({ok:true})
 }
 return null
}
function notifier({uid,ctx,env,q,rows}){
 return async (kind,room=null,item=null)=>{
  try{
   let recipients=[],watchers=new Set()
   if(kind==='match'){
    const list=(await rows("SELECT id,owner,kind,wants FROM listings WHERE state='open' AND hidden=0 ORDER BY id DESC LIMIT 500"))
      .map(i=>({...i,wants:JSON.parse(i.wants)})).filter(i=>i.owner!==uid||i.id===item)
    const paths=findTrades(list,uid)
    watchers=new Set(await watchRecipients(rows,uid,item))
    recipients=[...new Set([...paths.flatMap(path=>path.map(i=>i.owner)),...watchers])]
   }else{
    recipients=(await rows('SELECT member FROM participants WHERE room=? AND member!=?',room,uid)).map(p=>p.member)
   }
   if(!recipients.length)return
   const entries=recipients.map(id=>[id,+watchers.has(id)])
   await q(`INSERT INTO alerts(member,nearby,kind,room,item)
    SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),?,?,? FROM json_each(?)`,kind,room,item,JSON.stringify(entries)).run()
   const send=pushWakeups(env,recipients,q,rows).catch(()=>console.error('Push delivery failed'))
   if(ctx?.waitUntil)ctx.waitUntil(send)
   else await send
  }catch(err){console.error('Notification unavailable',err.name)}
 }
}

// Only a chosen administrative area is stored. Device coordinates never leave the browser.
async function watchApi({uid,post,b,q,rows}){
 if(!post)return json(await rows('SELECT id,query,city,district,radius FROM watches WHERE member=? ORDER BY id DESC',uid))
 if(b.remove!==undefined){
  const r=await q('DELETE FROM watches WHERE id=? AND member=?',number(b.remove),uid).run()
  check(r.meta.changes,404,'İlan uyarısı bulunamadı.')
  return json({ok:true})
 }
 const query=clean(b.query,90,2),city=clean(b.city,32),district=clean(b.district??'',32,0)
 const province=provinces.find(p=>p.name===city)
 check(province&&(!district||province.districts.some(d=>d[0]===district)),400,'Geçerli bir il ve ilçe seç.')
 check([25,50,100,250].includes(b.radius))
 const terms=[...new Set(key(query).match(/[\p{L}\p{N}]+/gu)||[])].sort()
 check(terms.join('').length>=2,400,'En az iki harf veya rakam gir.')
 const result=await q(`INSERT OR IGNORE INTO watches(member,query,terms,city,district,radius)
  SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM watches WHERE member=?)<20`,
  uid,query,JSON.stringify(terms),city,district,b.radius,uid).run()
 check(result.meta.changes,409,'Bu uyarı zaten var veya 20 uyarı sınırına ulaştın.')
 return json({ok:true})
}
async function watchRecipients(rows,uid,item){
 const [listing]=await rows("SELECT title,kind,city,district FROM listings WHERE id=? AND state='open' AND hidden=0",item)
 if(!listing)return []
 const point=pointFor(listing.city,listing.district)
 if(!point)return []
 const matches=await rows(`SELECT member,city,district,radius FROM watches w
  WHERE member!=? AND NOT EXISTS(SELECT 1 FROM json_each(w.terms) t WHERE instr(?,t.value)=0)`,
  uid,key(listing.title+' '+listing.kind))
 return matches.filter(w=>distance(point,pointFor(w.city,w.district))<=w.radius).map(w=>w.member)
}
