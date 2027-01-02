import test from 'node:test'
import assert from 'node:assert/strict'
const nodes=new Map(),events={}
function el(sel){
 if(!nodes.has(sel))nodes.set(sel,{value:'',innerHTML:'',setAttribute(){},append(){},querySelectorAll(){return []},addEventListener(){},querySelector:el,focus(){},scrollIntoView(){},showModal(){this.open=true},close(){this.open=false}})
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

test('Normal üyede panel yok, örnek ilanda bildirim yok',async()=>{
 state.user={id:1,name:'Üye',admin:false}
 state.items=[item]
 await start(4)
 await click('account')
 assert.doesNotMatch(dialog(),/Yönetim paneli/)
 await click('detail','1')
 assert.match(dialog(),/Üye profili/)
 await click('report','listing:1')
 assert.match(dialog(),/Bildirimi gönder/)
 state.items=[]
 await start(5)
 await click('sample','1')
 assert.doesNotMatch(dialog(),/data-act="report"/)
})
test('Panelde bildirim inceleme, içerik kaçışları ve kural ekranı',async()=>{
 state.user={id:9,name:'Yönetici',admin:true}
 const responses={
   home:state,
   admin:{stats:{members:2,listings:1,reviews:0,pending:1},reports:[{kind:'message',status:'open',target:4,author:1,created:1798834000,id:5,reason:'Spam',body:'<b>metin</b>'}],defaults:['Örnek'],terms:[]}
 }
 globalThis.fetch=async url=>Response.json(responses[url.slice(5).split('?')[0]]||[])
 await start(6)
 await click('account')
 assert.match(dialog(),/Yönetim paneli/)
 await click('dashboard','open')
 assert.match(dialog(),/Spam/)
 await click('ticket','5')
 assert.match(dialog(),/İçeriği gizle/);assert.match(dialog(),/&lt;b&gt;metin/)
 await click('dashboard','terms')
 assert.match(dialog(),/Filtreye ekle/)
})
test('Teslimi onaylama ve doğru takas ortağını puanlama',async()=>{
 state.user={id:1,name:'Yasemin'}
 const r={id:'room-1',status:'accepted',people:[{member:1,name:'Yasemin',title:'Kitap',received:0},{member:2,name:'Ozan',title:'Gitar',received:1},{member:3,name:'Arda',title:'Çadır',received:1}]}
 globalThis.fetch=async url=>Response.json(url.endsWith('home')?state:url.endsWith('rooms')?[r]:[])
 await start(7)
 await click('room',r.id)
 assert.match(dialog(),/Ürünü teslim aldım/)
 await click('confirmDelivery',r.id)
 assert.match(dialog(),/Henüz almadım/)
 r.people[0].received=1
 await click('room',r.id)
 assert.match(dialog(),/Takasını değerlendir/)
 await click('rate',r.id)
 assert.match(dialog(),/Ozan #2/);assert.match(dialog(),/Gitar/)
 assert.equal(dialog().match(/type="radio"/g).length,5)
})

test('Haritada 81 il, 973 ilçe ve yakınlık filtresi',async()=>{
 const {provinces,pointFor,nearby,distance,drawMap}=await import('./web/nearby.js')
 assert.equal(new Set(provinces.map(p=>p.name)).size,81)
 assert.equal(provinces.reduce((n,p)=>n+p.districts.length,0),973)
 const kadikoy=pointFor('istanbul','kadikoy')
 assert.deepEqual(kadikoy,[40.9913,29.0246])
 assert.ok(distance(kadikoy,pointFor('Ankara'))>300)
 assert.equal(nearby([{city:'İstanbul',district:'Kadıköy'},{city:'Ankara'}],kadikoy,25).length,1)
 assert.equal((drawMap([],'',null).match(/<path/g)||[]).length,81)
})
test('Harita, il seçimi, mesafe ve giriş seçenekleri',async()=>{
 state.user=null;state.signed=false;state.items=[]
 globalThis.fetch=async url=>Response.json(url.endsWith('home')?state:[])
 await start(8)
 el('#radius').value='25'
 await click('map')
 assert.match(el('#turkiye').innerHTML,/İstanbul/)
 el('#originCity').onchange({target:{value:'İstanbul'}})
 assert.match(el('#cards').innerHTML,/Kadıköy/)
 assert.doesNotMatch(el('#cards').innerHTML,/Monstera/)
 await click('map');assert.equal(el('#map').hidden,true)
 await click('account')
 assert.match(dialog(),/Google, Apple veya Microsoft/)
})
test('Çevrimdışı sayfa açılır, mesajlar ve oturum istekleri önbelleğe girmez',async()=>{
 const listeners={}
 globalThis.self={addEventListener:(name,cb)=>listeners[name]=cb}
 globalThis.location.origin='https://denkle.test'
 globalThis.caches={match:async url=>url==='/offline.html'?'offline':null}
 globalThis.fetch=async()=>{throw new Error('offline')}
 await import('./web/sw.js')
 const navigate=url=>{let result;listeners.fetch({request:{mode:'navigate',method:'GET',url:location.origin+url},respondWith:value=>result=value});return result}
 assert.equal(await navigate('/'),'offline')
 assert.equal(navigate('/api/messages'),undefined)
 assert.equal(navigate('/signin-with-chatgpt'),undefined)
})

test('Harita ve aramadan uyarı kurma, yönetme ve bildirimi açma',async()=>{
 state.user={id:1,name:'Ayşe'};state.signed=true
 state.items=[{...item,trust:90,partners:3,badge:'Güvenilir takasçı',total:3,average:4.5}]
 const saved=[],feed=[{kind:'nearby',id:1,item:1,title:'Domates',city:'İzmir',created:1798834000}]
 globalThis.fetch=async (url,options)=>{
  const data=options?.body?JSON.parse(options.body):null
  if(url.endsWith('watches')&&data){
   if(data.remove)saved.pop()
   else saved.push({...data,id:5})
  }
  return Response.json(({home:state,alerts:{feed},watches:saved,reputation:{...state.items[0],completed:3,reviews:[],created:1798834000}})[url.slice(5).split('?')[0]]||[])
 }
 await start(9)
 assert.match(el('#cards').innerHTML,/Güvenilir takasçı/)
 await click('map')
 el('#radius').value='50'
 el('#originCity').onchange({target:{value:'İzmir'}})
 el('#query').oninput({target:{value:'Domates'}})
 await click('watch')
 assert.match(dialog(),/value="Domates"/);assert.match(dialog(),/selected>İzmir/)
 assert.match(dialog(),/value="50" checked/)
 events.change({target:{id:'watchCity',value:'İzmir'}})
 assert.match(el('#watchDistrict').innerHTML,/Urla/)
 const values={query:'Domates',radius:'50',city:'İzmir',district:'Urla'}
 await events.submit({preventDefault(){},target:{id:'watchForm',values,querySelector:el}})
 assert.equal(saved[0].radius,50)
 assert.match(dialog(),/Urla, İzmir · 50 km/)
 await click('dropWatch','5')
 assert.equal(saved.length,0)
 await click('alerts')
 assert.match(dialog(),/Yakınında yeni ilan/)
 await click('alert','1')
 assert.match(dialog(),/Üye profili · Güven 90/)
 await click('reputation','2')
 assert.match(dialog(),/Güvenilir takasçı/);assert.match(dialog(),/Güven puanı nasıl hesaplanır/)
 assert.match(dialog(),/3 farklı değerlendirici/)
})
test('Misafir uyarı için girişe yönlendirilir',async()=>{
 state.user=null;state.signed=false
 globalThis.fetch=async url=>Response.json(url.endsWith('home')?state:[])
 await start(10);await click('watch')
 assert.match(dialog(),/Kaydetmek için giriş yap/)
 assert.doesNotMatch(dialog(),/Uyarıyı kaydet/)
})
