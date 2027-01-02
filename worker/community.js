// Shared only inside the server bundle.
const sources={listing:'listings',message:'messages',review:'reviews'}
const forbidden=['ateşli silah','tabanca','tüfek','mermi','mühimmat','patlayıcı','el bombası','uyuşturucu','kokain','eroin','esrar','metamfetamin','reçeteli ilaç','sigara','tütün','alkollü içki','sahte para','sahte kimlik','çalıntı mal','çalıntı telefon','kimlik kartı','banka kartı','kredi kartı']
const words=s=>key(s.normalize('NFKC')).replace(/[^a-z0-9]+/g,' ').trim()
function banned(texts,extra){
 const inputs=texts.map(words)
 return [...forbidden,...extra].find(t=>{
  const w=words(t)
  return w&&inputs.some(v=>(' '+v+' ').includes(' '+w+' ')||v.replaceAll(' ','')===w.replaceAll(' ',''))
 })
}
async function community({uid,post,path,req,admin,db,q,rows,one,b}){
 const params=new URL(req.url).searchParams
 if(path==='/api/receive'&&post){
  const room=clean(b.room,50)
  const result=await q(`UPDATE participants SET received=1 WHERE room=? AND member=? AND received=0
   AND EXISTS(SELECT 1 FROM rooms WHERE id=? AND status='accepted')`,room,uid,room).run()
  check(result.meta.changes,409,'Bu takas için teslim kaydı oluşturulamadı.')
  return json({ok:true})
 }
 if(path==='/api/review'&&post){
  const room=clean(b.room,50),stars=number(b.stars,1,5),body=clean(b.body??'',400,0)
  // A participant receives the item of the next person in slot order.
  const result=await q(`INSERT OR IGNORE INTO reviews(room,author,recipient,stars,body)
   SELECT me.room,me.member,giver.member,?,? FROM participants me
   JOIN rooms r ON r.id=me.room AND r.status='accepted'
   JOIN participants giver ON giver.room=me.room AND giver.slot=(me.slot+1)%(SELECT count(*) FROM participants WHERE room=me.room)
   WHERE me.room=? AND me.member=? AND NOT EXISTS(SELECT 1 FROM participants WHERE room=me.room AND received=0)`,
   stars,body,room,uid).run()
  check(result.meta.changes,409,'Teslimatlar tamamlanmamış veya bu takas daha önce değerlendirilmiş.')
  return json({ok:true})
 }
 if(path==='/api/report'&&post){
  const kind=clean(b.kind,12),target=number(b.target),reason=clean(b.reason,60),detail=clean(b.detail??'',400,0)
  check(Object.hasOwn(sources,kind))
  const conditions={
   listing:"SELECT 1 FROM listings WHERE id=? AND owner!=? AND state='open' AND hidden=0",
   review:"SELECT 1 FROM reviews WHERE id=? AND author!=? AND hidden=0",
   message:`SELECT 1 FROM messages m JOIN participants p ON p.room=m.room WHERE m.id=? AND m.sender!=? AND p.member=? AND m.hidden=0`
  }
  check(await one(conditions[kind],target,uid,...(kind==='message'?[uid]:[])),403,denied)
  const result=await q(`INSERT OR IGNORE INTO reports(reporter,kind,target,reason,detail)
   SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM reports WHERE reporter=? AND created>unixepoch()-86400)<20`,uid,kind,target,reason,detail,uid).run()
  check(result.meta.changes,409,'Daha önce bildirdin veya günlük bildirim sınırına ulaştın.')
  return json({ok:true})
 }
 if(path==='/api/my-reports'&&!post){
  return json(await rows('SELECT id,kind,reason,status,created FROM reports WHERE reporter=? ORDER BY id DESC LIMIT 50',uid))
 }
 if(path==='/api/admin'&&!post){
  check(admin,403,denied)
  const filter=params.get('status')||'open',before=Number(params.get('before'))||Number.MAX_SAFE_INTEGER
  check(['open','closed'].includes(filter))
  const reports=await rows(`SELECT rp.id,rp.kind,rp.target,rp.reason,rp.detail,rp.status,rp.created,rp.note,rp.decided,
   COALESCE(l.owner,v.author,m.sender) AS author,COALESCE(l.hidden,v.hidden,m.hidden) AS hidden,
   l.title,l.kind AS product,l.wants,l.state,l.photo IS NOT NULL AS hasPhoto,v.stars,
   COALESCE(l.description,v.body,m.body) AS body
   FROM reports rp
   LEFT JOIN listings l ON rp.kind='listing' AND rp.target=l.id
   LEFT JOIN reviews v ON rp.kind='review' AND rp.target=v.id
   LEFT JOIN messages m ON rp.kind='message' AND rp.target=m.id
   WHERE rp.id<? AND (rp.status='open')=? ORDER BY rp.id DESC LIMIT 21`,before,+(filter==='open'))
  const stats=await one(`SELECT (SELECT count(*) FROM reports WHERE status='open') AS pending,
   (SELECT count(*) FROM listings WHERE state='open' AND hidden=0) AS listings,
   (SELECT count(*) FROM members) AS members,(SELECT count(*) FROM reviews WHERE hidden=0) AS reviews`)
  return json({stats,reports:reports.slice(0,20),more:reports.length>20,terms:await rows('SELECT id,term FROM blocked_terms ORDER BY id DESC'),defaults:forbidden})
 }
 if(path==='/api/terms'&&post){
  check(admin,403,denied)
  if(b.remove){
   await q('DELETE FROM blocked_terms WHERE id=?',number(b.remove)).run()
  }else{
   const term=clean(b.term,50,3)
   check(words(term).length>=3,400,'En az üç harf veya rakam gir.')
   const result=await q(`INSERT OR IGNORE INTO blocked_terms(term,creator) SELECT ?,? WHERE (SELECT count(*) FROM blocked_terms)<100`,term,uid).run()
   check(result.meta.changes,409,'Bu ifade zaten var veya 100 ifade sınırına ulaşıldı.')
  }
  return json({ok:true})
 }
 if(path==='/api/moderate'&&post){
  check(admin,403,denied)
  const id=number(b.report),action=clean(b.action,12),note=clean(b.note,300,3)
  const ticket=await one('SELECT kind,target,status FROM reports WHERE id=?',id)
  check(ticket&&Object.hasOwn(sources,ticket.kind),404,'Bildirim bulunamadı.')
  const {kind,target}=ticket,table=sources[kind]
  check(ticket.status==='open'?['hidden','dismissed'].includes(action):ticket.status==='hidden'&&action==='restored',409,'Bu bildirim zaten işlendi.')
  // Every subsequent change depends on a successful transition of this ticket.
  const commands=[q(`INSERT INTO decisions(report,moderator,action,note)
   SELECT id,?,?,? FROM reports WHERE id=? AND status=?`,uid,action,note,id,ticket.status)]
  if(action!=='dismissed'){
   commands.push(q(`UPDATE ${table} SET hidden=? WHERE id=? AND EXISTS(SELECT 1 FROM reports WHERE id=? AND status=?)`,+(action==='hidden'),target,id,ticket.status))
   if(kind==='listing'&&action==='hidden'){
    commands.push(q(`UPDATE rooms SET status='expired' WHERE status='pending' AND id IN
     (SELECT room FROM participants JOIN listings ON listings.id=item WHERE item=? AND hidden=1)`,target))
   }
  }
  commands.push(q(`UPDATE reports SET status=?,note=?,moderator=?,decided=unixepoch()
   WHERE kind=? AND target=? AND status=? AND EXISTS(SELECT 1 FROM reports WHERE id=? AND status=?)`,action,note,uid,kind,target,ticket.status,id,ticket.status))
  const result=await db.batch(commands)
  check(result[0].meta.changes,409,'Bildirim daha önce işlendi.')
  return json({ok:true})
 }
 return null
}
// A review can be created only after unanimous delivery confirmation.
// Repeated trades with one author share one vote in the trust score.
const ratingStats=`WITH votes AS (
 SELECT recipient,author,avg(stars) vote,sum(stars) stars,count(*) n FROM reviews
 WHERE hidden=0 GROUP BY recipient,author
), ratings AS (
 SELECT recipient,count(*) partners,round(avg(vote)*20) trust,
 round(sum(stars)*1.0/sum(n),1) average,sum(n) total FROM votes GROUP BY recipient
)`
const ratingColumns='r.average,coalesce(r.total,0) total,r.trust,coalesce(r.partners,0) partners'
function withBadge(member){
 const {partners,trust}=member
 const badge=partners>=10&&trust>=90?'Usta takasçı':partners>=3&&trust>=80?'Güvenilir takasçı':null
 return {...member,badge}
}
async function reputation(member,before,one,rows){
 const summary=await one(`${ratingStats} SELECT m.id,m.name,m.created,
  (SELECT count(*) FROM participants p WHERE p.member=m.id AND p.received=1
    AND NOT EXISTS(SELECT 1 FROM participants other WHERE other.room=p.room AND other.received=0)) AS completed,
  ${ratingColumns} FROM members m LEFT JOIN ratings r ON r.recipient=m.id WHERE m.id=?`,member)
 check(summary,404,'Üye bulunamadı.')
 const reviews=await rows(`SELECT v.id,v.author,m.name,v.stars,v.body,v.created FROM reviews v JOIN members m ON m.id=v.author
   WHERE v.recipient=? AND v.hidden=0 AND v.id<? ORDER BY v.id DESC LIMIT 11`,member,before)
 return json({...withBadge(summary),reviews:reviews.slice(0,10),more:reviews.length>10})
}
