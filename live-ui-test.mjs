import test from 'node:test'
import assert from 'node:assert/strict'
const nodes=new Map(),events={}
function el(sel){
 if(!nodes.has(sel))nodes.set(sel,{value:'',innerHTML:'',append(){},querySelectorAll(){return []},addEventListener(){},querySelector:el,focus(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}})
 return nodes.get(sel)
}
globalThis.document={querySelector:el,querySelectorAll:()=>[],addEventListener:(event,cb)=>events[event]=cb,body:el('body')}
globalThis.window={scrollTo(){}}
globalThis.location={search:''}
globalThis.FormData=class {constructor(form){return Object.entries(form.values)}}
const item={title:'Domates',city:'Urla',cat:3,condition:1,owner:2,id:1,kind:'Tohum',name:'Ayşe',wants:['Fide'],description:'Tohum'}
const state={items:[],signed:false,user:null,favs:[]}
const calls=[]
globalThis.fetch=async(url,options)=>{
 calls.push(url)
 return Response.json(url==='/api/home'?state:[])
}
const click=(act,id)=>events.click({target:{closest:()=>({dataset:{act,id}})}})
const dialog=()=>el('dialog').innerHTML
const start=async n=>{await import('./web/app.js?test='+n);await new Promise(r=>setImmediate(r))}
test('Anonim ziyaretçi, örnek ilanlar ve giriş ekranı',async()=>{
 await start(1)
 assert.match(el('#cards').innerHTML,/Örnek/)
 await click('add')
 assert.match(dialog(),/signin-with-chatgpt/)
 assert.deepEqual(calls,['/api/home'])
})
test('Gerçek ilanlar ve profil formu',async()=>{
 state.items=[item];state.signed=true
 await start(2)
 assert.doesNotMatch(el('#cards').innerHTML,/Örnek/)
 await click('detail','1')
 assert.match(dialog(),/Mesaj gönder/)
 await click('chat','1')
 assert.match(dialog(),/Profil oluştur/)
})
test('Üye ekranı, eşleşme ve mesaj listesi',async()=>{
 state.user={id:1,name:'Uğur'}
 state.items.push({...item,owner:1,name:'Uğur',title:'Biber fidesi',kind:'Fide',id:2,wants:['Tohum']})
 await start(3)
 await click('matches')
 assert.match(dialog(),/Takas teklif et/)
 await click('inbox')
 assert.match(dialog(),/Henüz mesajın yok/)
 await click('add')
 assert.match(dialog(),/İlanı yayımla/)
})
