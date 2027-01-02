import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('drizzle/0000_denkle.sql','utf8'))
 db.exec(readFileSync("drizzle/0001_community.sql","utf8"))
 db.exec(readFileSync("drizzle/0002_notifications.sql","utf8"))
 db.exec(readFileSync("drizzle/0003_watches.sql","utf8"))
 const objectStore=new Map()
 const env={DENKLE_OWNER:'admin@example.test',DB:{prepare(sql){
    const s=db.prepare(sql); let params=[]
    return {bind(...p){params=p;return this},first(){return s.get(...params)},all(){return {results:s.all(...params)}},run(){return {meta:s.run(...params)}}}
   },batch(stmts){
    db.exec('BEGIN')
    try{
     const results=stmts.map(s=>{const r=s.all();r.meta=db.prepare('SELECT changes() AS changes').get();return r})
     db.exec('COMMIT');return results
    }catch(e){db.exec('ROLLBACK');throw e}
  }},BUCKET:{put:(k,v)=>objectStore.set(k,{body:v}),get:k=>objectStore.get(k),delete:k=>objectStore.delete(k)}}
 async function api(id,url,data,code=200,origin='https://denkle.test'){
  const h={'Content-Type':'application/json','Origin':origin,'X-Denkle':'1'}
  if(id)h['oai-authenticated-user-id']='test-only-'+id
  if(id===99)h['oai-authenticated-user-email']='Admin@example.test'
  const req=new Request('https://denkle.test/api/'+url,{method:data?'POST':'GET',headers:h,body:JSON.stringify(data)})
  const res=await server.fetch(req,env)
  const body=res.headers.get('content-type').includes('json')?await res.json():await res.arrayBuffer()
  assert.equal(res.status,code,url+' '+JSON.stringify(body));return body
 }
 const profile=id=>api(id,'profile',{name:'Üye '+id})
 const list=async(id,kind,wants,picture)=>(await api(id,'list',{kind,wants,title:kind,condition:0,cat:1,city:'İzmir',picture})).id
 return {api,profile,list,env}
}
test('Ziyaretçi yalnızca okur, sadece kendi profilini düzenler',async()=>{
 const {api,profile,list}=fixture()
 for(const url of ['list','profile','offer','send','chat','respond','remove'])await api(0,url,{},401)
 await api(1,'profile',{name:'Ad'},403,'https://example.org')
 await api(2,'list',{},403);await profile(1);await profile(2)
 const item=await list(1,'Gitar',['Kitap'],'data:image/jpeg;base64,/9j/2Q==')
 await api(2,'remove',{item},409);await api(2,'favorite',{item,on:true})
 assert.deepEqual((await api(2,'home')).favs,[item])
 const guest=await api(0,'home')
 assert.equal(guest.items.length,1);assert.ok(!JSON.stringify(guest).includes('test-only-'))
 assert.equal((await api(0,'photo/'+item)).byteLength,4)
 await api(1,'remove',{item});await api(0,'photo/'+item,undefined,404)
})
test('Özel mesajı yalnızca iki taraf okuyabilir ve yanıtlayabilir',async()=>{
 const {api,profile,list}=fixture()
 for(let i=1;i<=3;i++)await profile(i)
 const item=await list(1,'Tohum',['Fide'])
 const {id:room}=await api(2,'chat',{item})
 assert.equal((await api(2,'chat',{item})).id,room)
 await api(2,'send',{room,body:'Uygun mu?'})
 await api(1,'send',{room,body:'Evet'})
 assert.equal((await api(1,'messages?room='+room)).length,2)
 assert.equal((await api(2,'rooms'))[0].people.length,2)
 assert.deepEqual(await api(3,'rooms'),[])
 await api(3,'messages?room='+room,undefined,403)
 await api(3,'send',{room,body:'test'},403)
})
test('Üçlü onay, teklif çakışması ve sahte katılımcı',async()=>{
 const {api,profile,list}=fixture()
 for(let i=1;i<=4;i++)await profile(i)
 const a=await list(1,'A',['B','C']),b=await list(2,'B',['C']),c=await list(3,'C',['A'])
 const {id:room}=await api(1,'offer',{items:[a,b,c]})
 assert.equal((await api(2,'offer',{items:[b,c,a]})).id,room)
 const other=await api(1,'offer',{items:[a,c]})
 await api(4,'respond',{room,accept:true},403)
 await api(2,'respond',{room,accept:true})
 assert.equal((await api(0,'home')).items.length,3)
 await api(3,'respond',{room,accept:true})
 const rooms=await api(1,'rooms')
 assert.equal(rooms.find(t=>t.id===room).status,'accepted')
 assert.equal(rooms.find(t=>t.id===other.id).status,'expired')
 await api(3,'respond',{room:other.id,accept:true},409)
 assert.equal((await api(0,'home')).items.length,0)
 await api(1,'send',{room,body:'Teslim yeri?'})
})
test('Geçersiz zincir, ret, ilan kaldırma ve doğrudan onay',async()=>{
 const {api,profile,list}=fixture()
 await profile(1);await profile(2)
 const a=await list(1,'Çadır',['Bisiklet']),b=await list(2,'Bisiklet',['cadir']),c=await list(2,'Kupa',['Çadır'])
 await api(2,'offer',{items:[a,b]},403);await api(1,'offer',{items:[a,c]},400)
 const {id:room}=await api(1,'offer',{items:[a,b]})
 await api(2,'respond',{room,accept:false})
 await api(2,'respond',{room,accept:true},409)
 const r=await api(2,'offer',{items:[b,a]})
 await api(1,'remove',{item:a})
 await api(1,'respond',{room:r.id,accept:true},409)
 const d=await list(1,'çadır',['bisiklet'])
 const accepted=await api(1,'offer',{items:[d,b]})
 await api(2,'respond',{room:accepted.id,accept:true})
 assert.equal((await api(0,'home')).items.length,1)
})
test('Dört kişilik takasta üç onay yeterli olmaz',async()=>{
 const {api,profile,list}=fixture(),items=[]
 for(let i=1;i<=4;i++){await profile(i);items.push(await list(i,'Ürün '+i,['Ürün '+(i%4+1)]))}
 const {id:room}=await api(1,'offer',{items})
 for(let i=2;i<=3;i++)await api(i,'respond',{room,accept:true})
 assert.equal((await api(0,'home')).items.length,4)
 await api(4,'respond',{room,accept:true})
 assert.equal((await api(0,'home')).items.length,0)
})

async function deal(three=false){
 const f=fixture(),{api,list,profile}=f
 for(const n of [1,2,3,99])await profile(n)
 const items=[await list(1,'A',['B']),await list(2,'B',[three?'C':'A'])]
 if(three)items.push(await list(3,'C',['A']))
 const {id:room}=await api(1,'offer',{items})
 return {...f,room,items}
}
test('Teslimler tamamlanmadan puan yok, üçlü takasta doğru kişiye tek puan',async()=>{
 const {api,room}=await deal(true)
 const review={room,stars:5,recipient:3,body:'Çok iyi'}
 await api(1,'receive',{room},409)
 for(const id of [2,3])await api(id,'respond',{room,accept:true})
 await api(99,'receive',{room},409)
 for(const id of [1,2])await api(id,'receive',{room})
 await api(1,'review',review,409)
 await api(3,'receive',{room})
 await api(1,'review',{...review,stars:6},400)
 await api(99,'review',review,409)
 await api(1,'review',review)
 await api(1,'review',review,409)
 await api(3,'review',{room,stars:4})
 const rep=await api(0,'reputation?member=2')
 assert.equal(rep.completed,1);assert.equal(rep.average,5);assert.equal(rep.total,1)
 assert.equal((await api(0,'reputation?member=3')).total,0)
 assert.equal((await api(0,'reputation?member=1')).average,4)
 assert.equal((await api(1,'rooms'))[0].people[0].rated,1)
})
test('Yorum denetimi, ortalama ve geri alma',async()=>{
 const {api,room}=await deal()
 await api(2,'respond',{room,accept:true})
 for(const id of [1,2])await api(id,'receive',{room})
 await api(1,'review',{room,stars:2,body:'Yorum'})
 const target=(await api(0,'reputation?member=2')).reviews[0].id
 await api(2,'report',{kind:'review',target,reason:'Hakaret'})
 const report=(await api(99,'admin')).reports[0].id
 await api(99,'moderate',{report,action:'hidden',note:'İncelendi'})
 assert.equal((await api(0,'reputation?member=2')).total,0)
 await api(99,'moderate',{report,action:'restored',note:'İkinci inceleme'})
 assert.equal((await api(0,'reputation?member=2')).average,2)
})
test('Panel, şikâyet yetkisi, gizleme ve çakışma iptali',async()=>{
 const {api,items,room}=await deal()
 await api(0,'admin',undefined,401)
 await api(2,'admin',undefined,403)
 assert.equal((await api(99,'home')).user.admin,true)
 assert.equal((await api(1,'home')).user.admin,false)
 const ticket={kind:'listing',target:items[0],reason:'Yasaklı ürün'}
 await api(1,'report',ticket,403);await api(2,'report',ticket)
 await api(2,'report',ticket,409);await api(3,'report',ticket)
 assert.equal((await api(0,'home')).items.length,2)
 const report=(await api(99,'admin')).reports[0].id
 const hide={report,action:'hidden',note:'Ürün incelemesi'}
 await api(1,'moderate',hide,403)
 await api(99,'moderate',hide)
 assert.equal((await api(99,'admin')).stats.pending,0)
 assert.equal((await api(2,'my-reports'))[0].status,'hidden')
 assert.equal((await api(0,'home')).items.length,1)
 assert.equal((await api(1,'rooms'))[0].status,'expired')
 await api(2,'respond',{room,accept:true},409)
 await api(1,'offer',{items},409)
 await api(99,'moderate',{...hide,action:'restored'})
 assert.equal((await api(0,'home')).items.length,2)
})
test('Mesaj ihbarında yalnızca bildirilen içerik gösterilir',async()=>{
 const {api,room}=await deal()
 await api(1,'send',{room,body:'diğer özel mesaj'})
 await api(1,'send',{room,body:'bildirilen mesaj'})
 const target=(await api(2,'messages?room='+room))[1].id
 const ticket={target,kind:'message',reason:'Spam'}
 await api(3,'report',ticket,403);await api(2,'report',ticket)
 const queue=await api(99,'admin')
 assert.equal(queue.reports[0].body,'bildirilen mesaj')
 assert.ok(!JSON.stringify(queue).includes('diğer özel mesaj'))
 await api(99,'messages?room='+room,undefined,403)
 await api(99,'moderate',{report:queue.reports[0].id,action:'hidden',note:'Spam içerik'})
 assert.equal((await api(2,'messages?room='+room))[1].hidden,1)
})
test('Yasaklı ürünler ve özel kurallar, Türkçe ve noktalama',async()=>{
 const {api,profile,list}=fixture()
 await profile(1);await profile(99)
 const data={title:'El emeği',kind:'Kitap',wants:['Bisiklet'],cat:2,condition:0,city:'Ankara'}
 await api(1,'list',{...data,title:'TABANCA!'},422)
 await api(1,'list',{...data,wants:['TÜFEK']},422)
 await api(1,'list',{...data,description:'Ateşli-silah'},422)
 await api(1,'list',{...data,kind:'Tütün'},422)
 await list(1,'Biber tohumu',['Salon bitkisi'])
 await api(1,'terms',{term:'Test ifadesi'},403)
 await api(99,'terms',{term:'Test ifadesi'})
 await api(1,'list',{...data,title:'Test ifadesi'},422)
 await api(99,'terms',{remove:(await api(99,'admin')).terms[0].id})
 await api(1,'list',{...data,title:'Test ifadesi'})
})

test('Bildirimler yalnızca ilgili üyeye gider ve okundu durumu kişiseldir',async()=>{
 const {api,room}=await deal(true)
 const feed=async uid=>(await api(uid,'alerts')).feed
 await api(0,'alerts',undefined,401)
 assert.deepEqual(await feed(99),[])
 assert.equal((await feed(1))[0].kind,'match')
 assert.deepEqual((await feed(2)).map(a=>a.kind),['offer','match'])
 await api(2,'send',{room,body:'Buluşalım'})
 assert.equal((await feed(2)).length,2)
 const a=(await feed(1))[0]
 assert.equal(a.kind,'message')
 assert.ok(!JSON.stringify(a).includes('Buluşalım'))
 await api(3,'seen',{id:a.id})
 assert.equal((await feed(1))[0].seen,0)
 await api(1,'seen',{through:a.id})
 assert.ok((await feed(1)).every(v=>v.seen===1))
 await api(2,'respond',{room,accept:true})
 assert.equal((await feed(1))[0].kind,'vote')
 await api(3,'respond',{room,accept:true})
 assert.equal((await feed(1))[0].kind,'accepted')
})
test('Web Push izni, cihazı kaldırma ve içeriksiz teslim isteği',async t=>{
 const {api,env,room}=await deal()
 const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
 env.DENKLE_PUSH_KEY=JSON.stringify(await crypto.subtle.exportKey('jwk',keys.privateKey))
 const endpoint='https://fcm.googleapis.com/fcm/send/test-device'
 const calls=[]
 t.mock.method(globalThis,'fetch',async (url,opts)=>{calls.push([url,opts]);return new Response(null,{status:201})})
 await api(1,'device',{enabled:true,endpoint:'https://example.org/test'},400)
 await api(1,'device',{enabled:true,endpoint})
 const feed=await api(1,'alerts')
 assert.equal(feed.pushKey.length,87)
 await api(2,'send',{room,body:'Özel mesaj'})
 assert.equal(calls.length,1)
 assert.equal(calls[0][0],endpoint);assert.equal(calls[0][1].body.length,0)
 assert.ok(calls[0][1].headers.Authorization.endsWith('k='+feed.pushKey))
 await api(1,'device',{enabled:false,endpoint})
 await api(2,'send',{room,body:'Bir diğer mesaj'})
 assert.equal(calls.length,1)
})
test('PWA dosyaları, kurulum ve çevrimdışı içerik sunuluyor',async()=>{
 const file=async path=>server.fetch(new Request('https://denkle.test/'+path),{})
 const manifest=await file('manifest.webmanifest')
 assert.match(manifest.headers.get('content-type'),/manifest/)
 const m=await manifest.json();assert.equal(m.display,'standalone')
 for(const i of m.icons){
  const bytes=await (await file(i.src.slice(1))).arrayBuffer()
  assert.equal(new DataView(bytes).getUint32(16),parseInt(i.sizes))
 }
 const sw=await (await file('sw.js')).text()
 assert.match(sw,/notificationclick/)
 assert.match(await (await file('offline.html')).text(),/Bağlantı yok/)
})

test('İlan uyarıları üyeye özel, geçerli konumlu, sınırlı ve kaldırılabilir',async()=>{
 const {api,profile,list}=fixture()
 await profile(1);await profile(2)
 const w={query:'ÇİÇEK tohumu',city:'İzmir',district:'Urla',radius:50}
 await api(0,'watches',undefined,401)
 await api(0,'watches',w,401)
 await api(1,'watches',{...w,district:'Kadıköy'},400)
 await api(1,'watches',{...w,radius:999},400)
 await api(1,'watches',{...w,query:'...'},400)
 await api(1,'watches',{...w,member:2,lat:20,lon:30})
 await api(1,'watches',{...w,query:'tohumu cicek'},409)
 const [saved]=await api(1,'watches')
 assert.deepEqual(saved,{id:saved.id,...w})
 assert.deepEqual(await api(2,'watches'),[])
 await api(2,'watches',{remove:saved.id},404)
 for(let n=1;n<20;n++)await api(1,'watches',{...w,query:'Ürün '+n})
 await api(1,'watches',{...w,query:'Başka'},409)
 await api(1,'watches',{remove:saved.id})
 await list(2,'Çiçek tohumu',['Kalem'])
 assert.equal((await api(1,'alerts')).feed.length,0)
})
test('Yakın ilanlar için gerçek mesafe, tüm sözcükler, tek bildirim ve kaldırılan ilanın gizliliği',async()=>{
 const {api,profile}=fixture()
 for(const i of [1,2,3])await profile(i)
 const w={query:'sehir bisikleti',city:'İstanbul',district:'Kadıköy',radius:25}
 for(const i of [1,2])await api(i,'watches',w)
 await api(1,'watches',{...w,radius:100})
 await api(3,'watches',{...w,district:'Silivri'})
 const ad={kind:'Bisiklet',title:'ŞEHİR bisikleti',city:'İstanbul',district:'Üsküdar',wants:['Kitap'],condition:0,cat:4}
 await api(2,'list',{...ad,city:'İzmir',district:'Urla'})
 await api(2,'list',{...ad,title:'Dağ bisikleti',wants:['Şehir bisikleti']})
 const {id:item}=await api(2,'list',ad)
 const feed=async n=>(await api(n,'alerts')).feed
 assert.deepEqual(await feed(2),[])
 assert.deepEqual(await feed(3),[])
 const alerts=await feed(1)
 assert.equal(alerts.length,1);assert.equal(alerts[0].kind,'nearby')
 assert.equal(alerts[0].item,item);assert.equal(alerts[0].title,ad.title)
 await api(2,'remove',{item})
 assert.equal((await feed(1))[0].title,null)
})
test('Aynı üründe takas ve arama eşleşmesi tek uyarıda birleşir',async()=>{
 const {api,profile,list}=fixture()
 await profile(1);await profile(2)
 await api(1,'watches',{city:'İzmir',query:'kitap',radius:25})
 await list(1,'Gitar',['Kitap'])
 await list(2,'Kitap',['Gitar'])
 assert.deepEqual((await api(1,'alerts')).feed.map(a=>a.kind),['nearby'])
 assert.deepEqual((await api(2,'alerts')).feed.map(a=>a.kind),['match'])
})
test('Güven puanı kişi başına eşit ağırlıklı, rozetler farklı takas ortaklarına bağlı',async()=>{
 const {api,profile,list}=fixture()
 await profile(1)
 const score=()=>api(0,'reputation?member=1')
 assert.equal((await score()).trust,null)
 async function exchange(id,stars){
  await profile(id)
  const a=await list(1,'Gitar',['Kitap']),b=await list(id,'Kitap',['Gitar'])
  const {id:room}=await api(1,'offer',{items:[a,b]})
  await api(id,'respond',{room,accept:true})
  for(const n of [1,id])await api(n,'receive',{room})
  await api(id,'review',{room,stars})
 }
 for(const stars of [5,5,2])await exchange(2,stars)
 assert.equal((await score()).partners,1);assert.equal((await score()).badge,null)
 await exchange(3,5);await exchange(4,5)
 const early=await score()
 assert.equal(early.trust,93);assert.equal(early.badge,'Güvenilir takasçı')
 await profile(99)
 await api(1,'report',{kind:'review',target:early.reviews[0].id,reason:'İnceleme'})
 const report=(await api(99,'admin')).reports[0].id
 await api(99,'moderate',{report,action:'hidden',note:'Gizlendi'})
 assert.equal((await score()).badge,null)
 await api(99,'moderate',{report,action:'restored',note:'Geçerli'})
 for(let n=5;n<=11;n++)await exchange(n,5)
 const veteran=await score()
 assert.equal(veteran.completed,12);assert.equal(veteran.partners,10)
 assert.equal(veteran.trust,98);assert.equal(veteran.badge,'Usta takasçı')
 await list(1,'Kitap',['Tohum'])
 const card=(await api(0,'home')).items[0]
 assert.equal(card.trust,veteran.trust);assert.equal(card.badge,veteran.badge)
})
