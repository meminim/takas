import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
function fixture(){
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('drizzle/0000_denkle.sql','utf8'))
 const objectStore=new Map()
 const env={DB:{prepare(sql){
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
