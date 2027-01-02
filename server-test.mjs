import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('drizzle/0000_denkle.sql','utf8'))
 db.exec(readFileSync("drizzle/0001_community.sql","utf8"))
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
 return {api,profile,list}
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
