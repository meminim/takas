import test from 'node:test'
import assert from 'node:assert/strict'
const nodes=new Map(),events={}
function el(sel){
 if(!nodes.has(sel))nodes.set(sel,{value:'',innerHTML:'',querySelectorAll(){return []},append(){},addEventListener(){},querySelector:el,focus(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}})
 return nodes.get(sel)
}
globalThis.document={querySelector:el,querySelectorAll:()=>[],addEventListener:(event,cb)=>events[event]=cb,body:el('body')}
globalThis.window={scrollTo(){}}
globalThis.localStorage={setItem(k,v){this.data=JSON.parse(v)},getItem(){return null}}
globalThis.FormData=class {constructor(form){return Object.entries(form.values)}}
await import('./web/demo.js')
const click=(act,id)=>events.click({target:{closest:()=>({dataset:{act,id}})}})
const cards=()=>el('#cards').innerHTML
const dialog=()=>el('dialog').innerHTML
test('katalog, arama, şehir, kategori ve favoriler',()=>{
 assert.match(cards(),/Monstera/)
 assert.equal(el('#count').textContent,3)
 el('#query').oninput({target:{value:'fotograf'}})
 assert.match(cards(),/Analog/);assert.doesNotMatch(cards(),/Monstera/)
 el('#city').onchange({target:{value:'İzmir'}})
 assert.match(cards(),/bulunamadı/)
 click('home');click('cat','3');assert.match(cards(),/domates/);assert.doesNotMatch(cards(),/Analog/)
 click('fav','7');click('favs');assert.match(cards(),/domates/);assert.doesNotMatch(cards(),/Monstera/)
})
test('eşleşme, detay ve çakışan plan',()=>{
 click('home');click('matches');assert.match(dialog(),/4 kişi/);assert.match(dialog(),/Doğrudan/)
 click('plan','8-2');click('plan','8-3-5');assert.deepEqual(localStorage.data.plans,['8-3-5'])
 click('detail','2');assert.match(dialog(),/1 eşleşmeyi gör/)
 click('related','2');assert.doesNotMatch(dialog(),/3 kişi/)
})
test('ilan ekleme, eşleştirme, güvenli metin ve kaldırma',async()=>{
 click('add');assert.match(dialog(),/Sende ne var/)
 const values={title:'<i>Deneme</i>',kind:'Domates tohumu',wants:'Salon bitkisi',city:'izmir',district:'Urla',cat:'Bitki & Tohum',condition:'Yeni',picture:{size:0},description:''}
 await events.submit({target:{id:'add',values,isConnected:true,querySelector:el},preventDefault(){}})
 assert.match(dialog(),/1 eşleşmeyi gör/);assert.match(cards(),/&lt;i&gt;Deneme/)
 assert.equal(el('#count').textContent,4)
 click('delete',localStorage.data.mine[0].id.toString());assert.equal(el('#count').textContent,3)
})
