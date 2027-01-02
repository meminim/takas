import {provinces,pointFor,nearby,drawMap} from './nearby.js'
let mapOpen=false,origin=null,originCity='',gpsRequest=0
import {key,findTrades} from './matcher.js'
import {categories,conditions,stock,kinds} from './catalog.js'
const $=s=>document.querySelector(s),modal=$('dialog')
const icons={
shield:'M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6zM8 12l3 3 5-6',
map:'m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zm6-2v15m6-12v15',
bell:'M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7m5 10q2 3 4 0',
heart:'M20 5c-2.6-2.5-6-1.7-8 1C9 2 3 3 2 8c-1 4 3 8 10 13 7-5 13-11 8-16Z',
down:'m6 9 6 6 6-6',plus:'M12 5v14M5 12h14',search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
filter:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
sort:'M7 20V4L3 8m14-4v16l4-4',
swap:'M3 8h17l-4-4M21 16H4l4 4',x:'m6 6 12 12M18 6 6 18',
0:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
1:'M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1ZM4 16l-2 3q0 1 1 1h18q1 0 1-1l-2-3',
2:'M5 11V7q0-3 3-3h8q3 0 3 3v4M7 15v-3a2.5 2.5 0 0 0-5 0v5a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2.5 2.5 0 0 0-5 0v3ZM5 19v2m14-2v2',
3:'M12 21v-6C12 6 5 6 2 6q0 10 10 9m0-3C12 4 17 3 22 3q0 10-10 9M7 21h10',
4:'m4 11 9 9m-2-16 9 9M3 8l5-5 4 4-5 5zm9 9 5-5 4 4-5 5zM2 5l3-3m14 20 3-3',
5:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
6:'M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6Z',
7:'M14 4v12a3.5 3 0 1 1-3.5-3H14M14 4l7 2v4l-7-2',
8:'M5 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0m8 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0'
}
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="${icons[n]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const btn=(a,t,c='outline',id='')=>`<button type="button" class="${c}" data-act="${a}" data-id="${id}">${t}</button>`
let state={signed:false,user:null,items:[],favs:[]},example=false,rooms=[],currentRoom=null,poll,ready=false
let items,trades,cat=0,query='',city='',condition='',wanted='',tab='home',timer
const byId=id=>items?.find(i=>i.id===Number(id))
const mine=i=>!!state.user && i.owner===state.user.id
const person=i=>mine(i)?'Sen':i.name
const matcher=(p,id)=>p.some(i=>i.id===+id)
const planKey=p=>p.map(i=>i.id).join('-')
function notify(t){
  clearTimeout(timer);const box=$('#toast');(modal.open?modal:document.body).append(box);box.textContent=t;box.className='show';timer=setTimeout(()=>box.className='',2900)
}
const opts=(arr,val)=>arr.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')
function refresh(){
  example=!state.items.length&&tab==='home'
  items=example?stock:state.items
  trades=state.user&&!example?findTrades(items,state.user.id):[]
  $('#avatar').textContent=state.user?state.user.name.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toLocaleUpperCase('tr-TR'):state.signed?'Üye':'Giriş'
  $('#sample').innerHTML=example?'<div class="sample"><span>İlk ilanını ekle veya örneklerle takası dene.</span><a href="demo.html">Demoyu dene</a></div>':''
  $('#count').hidden=!trades.length
  $('#count').textContent=trades.length
  const cities=[...new Set(items.map(i=>i.city))].sort((a,b)=>a.localeCompare(b,'tr'))
  if(!cities.includes(city))city=''
  $('#city').innerHTML='<option value="">Tüm Türkiye</option>'+opts(cities,city)
  draw()
}
const pic=i=>`<span class="photo">${i.picture?`<img loading="lazy" alt="" src="${esc(i.picture)}">`:icon(i.cat)}</span>`
const distanceLine=i=>mapOpen&&origin&&Number.isFinite(i.km)?`<span class="distance">${icon('pin')}${esc(i.district||i.city)} · ≈ ${Math.round(i.km)} km</span>`:''
const meta=i=>`<span class="meta">${icon('pin')}${esc([i.district,i.city].filter(Boolean).join(', '))} · ${conditions[i.condition]}</span>`
function card(i){
  const saved=state.favs.includes(i.id)
  if(example)return `<article class="card"><button class="open" data-act="sample" data-id="${i.id}">${pic(i)}<strong>${esc(i.title)}</strong>${distanceLine(i)}<span class="want">${icon("swap")}${esc(i.wants[0])}</span><span class="badge label">Örnek</span></button></article>`
  return `<article class="card"><button class="open" data-act="detail" data-id="${i.id}">${pic(i)}<strong>${esc(i.title)}</strong>${distanceLine(i)}<span class="want">${icon('swap')}<span>${esc(i.wants.join(', '))}</span></span>${meta(i)}<span class="repLine">${esc(i.name)} · ${score(i)}</span>${trustBadge(i)}</button>
  <button class="circle fav ${saved?'saved':''}" aria-label="${esc(i.title)} favorisi" aria-pressed="${saved}" data-act="fav" data-id="${i.id}">${icon('heart')}</button></article>`
}
function draw(){
  $('.categories').innerHTML=categories.map((c,n)=>`<button data-act="cat" data-id="${n}" aria-pressed="${cat===n}">${icon(n)}${c}</button>`).join('')
  let set=items.filter(i=>(!cat||cat===i.cat)&&(!city||city===i.city)&&(!condition||condition===conditions[i.condition])&&(!wanted||i.wants.includes(wanted))&&
    (tab==='home'||(tab==='mine'?mine(i):state.favs.includes(i.id)))&&key([i.title,i.kind,i.description,categories[i.cat]].join(' ')).includes(key(query)))
  if($('#sort').value==='oldest')set.reverse()
  if($('#sort').value==='name')set.sort((a,b)=>a.title.localeCompare(b.title,'tr'))
  if(mapOpen){
   set=nearby(set,origin,Number($('#radius').value)||Infinity)
   $('#turkiye').innerHTML=drawMap(set,originCity,origin)
   $('#mapStatus').textContent=(origin?(originCity||'Konumun')+' · '+set.length+' ilan, yakından uzağa':'Haritadan bir il seç veya konumunu kullan.')
  }
  $('#heading').textContent=example?'Örnek ilanlar':tab==='favs'?'Favorilerim':tab==='mine'?'İlanlarım':query?'Sonuçlar':cat||city||condition||wanted?'İlanlar':'Son ilanlar'
  $('#filterLabel').textContent='Filtrele'+(condition||wanted?' •':'')
  const tags=[query,city,condition,wanted&&'Aranan: '+wanted]
  $('#tags').innerHTML=tags.map((t,n)=>t?btn('clear',esc(t)+icon('x'),'badge',n):'').join('')+(query&&!mapOpen&&tab==='home'?btn('watch',icon('bell')+'Yakınıma gelince haber ver','badge watchBtn'):'')
  const personal=tab==='favs'?'Henüz favorilerine ilan eklemedin.':tab==='mine'?'Henüz ilanın yok.':''
  $('#cards').innerHTML=set.map(card).join('')||`<div class="empty">${(!cat&&!tags.some(Boolean)&&personal)||'Bu seçimlere uygun ilan bulunamadı.'}${btn('home','Tüm ilanları göster')}</div>`
}
function reset(t='home'){
  closeMap();tab=t;query=city=wanted=condition='';cat=0;$('#query').value='';$('#sort').value='latest';$('#city').value='';$('.categories').scrollLeft=0;refresh()
}
function show(title,html){
  clearInterval(poll);currentRoom=null;document.body.append($('#toast'));modal.innerHTML=`<div class="top row"><h2 id="modalTitle">${esc(title)}</h2><button class="circle" aria-label="Kapat" data-act="close">${icon('x')}</button></div><div class="body">${html}</div>`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0;modal.querySelector('.top button').focus({preventScroll:true})
}
const field=(l,control)=>`<label class="field">${l}${control}</label>`
const select=(name,arr,val='',placeholder='')=>`<select name="${name}">${placeholder?`<option value="">${placeholder}</option>`:''}${opts(arr,val)}</select>`
function filters(){
  const choices=[...new Set(items.flatMap(i=>i.wants))].sort((a,b)=>a.localeCompare(b,'tr'))
  show('İlanları filtrele',`<form id="filters" class="stack">${field('Ürün durumu',select('condition',conditions,condition,'Tüm durumlar'))}${field('Karşılığında istenen ürün',select('wanted',choices,wanted,'Tüm ürünler'))}<div class="row">${btn('resetfilters','Sıfırla')}<button class="primary flex">İlanları göster</button></div></form>`)
}
function detail(i){
  const n=trades.filter(p=>matcher(p,i.id)).length
  show(i.title,`<div>${pic(i)}${meta(i)}</div><div class="row"><strong>${mine(i)?'Benim ilanım':esc(i.name)+' · #'+i.owner}</strong><span class="badge">${categories[i.cat]}</span></div>${trustBadge(i)}<div class="row">${btn('reputation','Üye profili · '+(i.trust==null?score(i):'Güven '+i.trust+'/100'),'linkBtn flex',i.owner)}${mine(i)?'':reportButton('listing',i.id)}</div><p>${esc(i.description)}</p>
  <div><h3>${mine(i)?'Aradıklarım':'Takas etmek istediği ürünler'}</h3><p>${esc(i.wants.join(', '))}</p></div>
  ${n?btn('related',n+' eşleşmeyi gör','primary',i.id):mine(i)?'<p class="note">Henüz uygun takas yok. Diğer ilanların aradığı ürünleri kontrol et.</p>':btn('add','Bu ürün için ilan ekle','primary',i.id)}
  ${!mine(i)?btn('chat','Mesaj gönder','outline',i.id):''}
  ${mine(i)?btn('remove','İlanı kaldır','outline danger',i.id):btn('bookmark',icon('heart')+(state.favs.includes(i.id)?'Favorilerden çıkar':'Favorilere ekle'),'outline',i.id)}`)
}
function matches(id){
  const subset=id!==undefined?trades.filter(p=>matcher(p,id)):trades
  show(id!==undefined?'İlana uygun takaslar':'Eşleşmelerim',`<p>${id!==undefined?esc(byId(id).title)+' için bulunan seçenekler.':'Her seçenekte herkes aradığı ürünlerden birini alır.'} Seçenekler birbirinden bağımsızdır.</p>${subset.map(p=>{
    return `<section class="trade"><div class="row"><h3 class="flex">${p.length===2?'Doğrudan takas':'Zincirleme takas'}</h3><span class="badge">${p.length} kişi</span></div>
    ${p.map((i,n)=>`<div class="exchange">${pic(i)}<div><b>${esc(i.title)}</b><span>Veren: ${esc(person(i))} · Alan: ${esc(person(p[(n+p.length-1)%p.length]))}</span></div></div>`).join('')}
    ${btn('offer','Takas teklif et','primary',planKey(p))}</section>`
  }).join('')||'<p class="note">Uygun takas bulunamadı. Eşleşme için elindekini ve aradığın ürünü ilanına yaz.</p>'}
  ${btn('add','İlan ver','primary')}<p class="note">Teklif gönderdiğinde kendi payını onaylarsın. Tüm katılımcılar onayladığında ilanlar kapanır.</p>`)
}
function add(target){
 const kindsAll=[...new Set([...kinds,...items.flatMap(i=>[i.kind,...i.wants])])]
 show('İlan ver',`<p class="note">İlanın, görünen adın ve fotoğrafın herkese açık olacak. Adres ve telefon bilgilerini paylaşma.</p>
 <form class="stack" id="add">
 ${field('İlan başlığı','<input required name="title" maxlength="65" placeholder="Örn. Kırmızı şehir bisikleti">')}
 <div class="two">${field('Kategori',select('cat',categories.slice(1)))}${field('Durum',select('condition',conditions))}</div>
 <datalist id="kinds">${opts(kindsAll)}</datalist>
 ${field('Sende ne var?','<input list="kinds" required name="kind" maxlength="48" placeholder="Ürün türü, örn. Bisiklet">')}
 ${field('Karşılığında ne istiyorsun?',`<input list="kinds" required name="wants" maxlength="150" value="${target?esc(target.kind):''}" placeholder="Örn. Gitar, Çadır">`)}
 <p>Ürün türlerini listeden seçebilir veya yazabilirsin. Alternatifleri virgülle ayır.</p>
 <div class="two">${field('İl',`<select required name="city" id="newCity"><option value="">İl seç</option>${opts(provinces.map(p=>p.name))}</select>`)}${field('İlçe (isteğe bağlı)','<select name="district" id="newDistrict"><option value="">İlçe seç</option></select>')}</div>
 ${field('Açıklama','<textarea name="description" maxlength="600" rows="2" placeholder="Ürünün özelliklerini anlat."></textarea>')}
 ${field('Fotoğraf (isteğe bağlı)','<input name="picture" type="file" accept="image/jpeg,image/png,image/webp">')}
 <p role="alert" class="danger" id="err"></p><button class="primary">İlanı yayımla</button></form>`)
}
function how(){
 show('Denkle nasıl çalışır?',`<h3>Elindekini ekle</h3><p>Ürün türünü ve karşılığında alabileceğin ürünleri seç. Örneğin gitarın için fotoğraf makinesi veya bisiklet isteyebilirsin.</p>
 <h3>Doğrudan takas</h3><p>Senin istediğin makine Can’da, onun istediği gitar sende. İkiniz de aradığınızı birbirinizden alırsınız.</p>
 <h3>Zincirleme takas</h3><p>Bisiklet Mert’te ama o çadır arıyor. Ada ise çadırına karşılık gitar istiyor. Gitarını Ada’ya verirsin, Ada çadırını Mert’e verir. Mert de bisikletini sana verir.</p>
 <p class="note">Denkle, ürün türlerini karşılaştırarak iki, üç ve dört kişilik takaslar bulur. Fiyatı, konumu ve ürün durumunu sen değerlendirirsin. Teklifi herkes onayladığında ürünler takasa ayrılır. Teslimatı mesajlarda kararlaştırın. Herkes ürünü teslim aldığını doğruladığında puanlama açılır.</p>${btn('matches','Eşleşmelerimi gör','primary')}`)
}
function brand(){
 show('Denkle marka kimliği',`<img class="feature" src="img/kimlik.webp" alt="Denkle logolu bez çanta ve defter"><h3>Her şeyin bir dengi var.</h3><p>Bir avuç tohumla başlayan fikir, her tür ürüne açık bir takas ağına dönüştü. Logodaki birbirine geçen iki ok, birinin verdiğiyle diğerinin aradığını buluşturuyor.</p><div class="row">${['#6639EA','#23193F','#EDE5FD'].map((v,i)=>`<span class="badge" style="background:${v};color:${i===2?'#23193F':'white'};padding:10px">${v}</span>`).join('')}</div><p>Yazı tipi DM Sans. Açık zeminde tam logoyu, küçük alanlarda yalnızca simgeyi kullan.</p><div class="row"><a class="outline flex" download href="denkle.svg">Logo (SVG)</a><a class="outline flex" download href="simge.svg">Simge (SVG)</a></div><a class="primary" download href="denkle-marka.zip">Marka dosyalarını indir</a>`)
}

const signout='<a class="outline" href="/signout-with-chatgpt?return_to=%2F" target="_top">Çıkış yap</a>'
async function api(url,body){
 const res=await fetch('/api/'+url,body?{method:'POST',headers:{'Content-Type':'application/json','X-Denkle':'1'},body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'İşlem tamamlanamadı.')
 return data
}
function fail(e){notify(e.message||'Bağlantıyı kontrol et.')}
async function reload(){
 state=await api('home');ready=true;refresh()
}
function profile(){
 show(state.user?'Profilimi düzenle':'Denkle’ye katıl',`<form id="profile" class="stack">
 <p>İlanlarda ve mesajlarda görünecek bir ad seç. E-posta adresin gösterilmez.</p>
 ${field('Görünen ad',`<input name="name" value="${esc(state.user?.name||'')}" placeholder="Örn. Deniz A." minlength="2" maxlength="30" required>`)}
 <button class="primary">${state.user?'Kaydet':'Profil oluştur'}</button></form>${signout}`)
}
function account(){
 if(!state.signed){
  show('Denkle’ye giriş yap',`<p>İlan ver, diğer üyelerle konuş ve takas tekliflerini yönet.</p>
  <div class="authBox"><strong>Google, Apple veya Microsoft</strong><p>Sonraki ekranda ChatGPT hesabınla kullandığın giriş yöntemini seç. Açık oturumun varsa doğrudan Denkle’ye dönebilirsin.</p>
  <a class="primary" target="_top" href="/signin-with-chatgpt?return_to=%2F%3Fprofil%3D1">ChatGPT ile devam et</a></div>
  ${btn('install','Telefona kur','outline')}
  ${btn('how','Nasıl çalışır?')}<a href="demo.html">Örnek hesapla dene</a>`)
  return
 }
 if(!state.user)return profile()
 show('Hesabım',`<div><h3>${esc(state.user.name)} · #${state.user.id}</h3><p>${state.items.filter(mine).length} aktif ilan</p></div>
 ${state.user.admin?btn('dashboard','Yönetim paneli','primary','open'):''}
 ${btn('reputation','Güven puanım ve yorumlarım','menu',state.user.id)}${btn('alerts','Bildirimler','menu')}${btn('watches','İlan uyarılarım','menu')}${btn('myReports','Şikâyetlerim','menu')}${btn('install','Telefona kur','menu')}
 ${btn('mine','İlanlarım','menu')}${btn('inbox','Mesajlar ve takas teklifleri','menu')}${btn('matches','Eşleşmelerim','menu')}${btn('favs','Favorilerim','menu')}${btn('profile','Profilimi düzenle','menu')}${btn('how','Nasıl çalışır?','menu')}${signout}`)
}
const statuses={chat:'Özel mesaj',pending:'Onay bekliyor',accepted:'Takas onaylandı',cancelled:'İptal edildi',expired:'İlan kapandı'}
const roomTitle=r=>r.title||(r.people.length===2?'Doğrudan takas':r.people.length+' kişilik takas')
const memberName=p=>p.member===state.user.id?'Sen':p.name+' #'+p.member
async function getRooms(){
 if(!state.user)return
 rooms=await api('rooms')
 const pending=rooms.filter(r=>r.status==='pending'&&r.people.some(p=>p.member===state.user.id&&!p.approved)).length
 $('#pending').hidden=!pending;$('#pending').textContent=pending
}
async function inbox(){
 await getRooms()
 show('Mesajlar ve teklifler',`${rooms.map(r=>`<button class="thread" data-act="room" data-id="${r.id}"><span class="badge">${r.status==='accepted'&&r.people.every(p=>p.received)?'Takas tamamlandı':statuses[r.status]}</span><strong>${esc(roomTitle(r))}</strong><span>${esc(r.people.filter(p=>p.member!==state.user.id).map(memberName).join(', '))}</span></button>`).join('')||'<p class="note">Henüz mesajın yok. Bir ilandan mesaj gönderebilir veya eşleşmelerinden teklif oluşturabilirsin.</p>'}${btn('matches','Eşleşmelerimi gör','primary')}`)
}
function participants(r){
 const me=r.people.find(p=>p.member===state.user.id)
 if(r.status==='chat')return `<p>${esc(memberName(r.people.find(p=>p!==me)))} ile özel sohbet</p>`
 const pending=r.status==='pending'
 return `<div class="trade"><div class="row"><span class="badge">${statuses[r.status]}</span>${pending?r.people.filter(p=>p.approved).length+' / '+r.people.length+' onay':''}</div>
 ${r.people.map((p,i)=>`<div><b>${esc(p.title)}</b><p>Veren: ${esc(memberName(p))} · Alan: ${esc(memberName(r.people.at(i-1)))}</p></div>`).join('')}
 ${pending?`<p>Onayı beklenenler: ${esc(r.people.filter(p=>!p.approved).map(memberName).join(', '))}</p>
 <p>Herkes onayladığında bu ilanlar kapanır.</p><div class="row">${me.approved?'':btn('yes','Takası onayla','primary flex',r.id)}${btn('no',me.approved?'Teklifi iptal et':'Reddet','outline danger',r.id)}</div>`:''}
 ${r.status==='accepted'?delivery(r,me):''}</div>`
}
let log=[]
async function updateChat(id,before){
 const data=await api('messages?room='+id+(before?'&before='+before:''))
 if(!modal.open||currentRoom!==id)return
 const r=rooms.find(r=>r.id===id)
 if(!r)return
 const list=$('#messages')
 const prior=list.scrollHeight
 const newest=log.at(-1)?.id
 if(!before&&newest&&newest===data.at(-1)?.id&&data.every(m=>log.some(n=>n.id===m.id&&n.hidden===m.hidden)))return
 log=before?[...data,...log]:data
 list.innerHTML=(log.length>=60&&data.length===60?btn('earlier','Önceki mesajlar','outline',id):'')+(log.map(m=>{
 const p=r.people.find(p=>p.member===m.sender)
 return `<div class="bubble ${m.sender===state.user.id?'sent':''}"><b>${esc(memberName(p))} · ${new Date(m.sent*1000).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})}</b><div>${esc(m.body)}</div>${m.sender!==state.user.id&&!m.hidden?reportButton('message',m.id):''}</div>`
 }).join('')||'<p>Henüz mesaj yok.</p>')
 list.scrollTop=before?list.scrollHeight-prior:list.scrollHeight
}
async function room(id){
 await getRooms()
 const r=rooms.find(r=>r.id===id)
 if(!r)throw Error('Sohbet bulunamadı.')
 show(roomTitle(r),`<div class="row">${btn('inbox','Tüm mesajlar') }${btn('room','Yenile','outline',id)}</div>
 <section id="people">${participants(r)}</section><div id="messages" aria-live="polite">Yükleniyor…</div>
 <form id="message" class="row" ${['expired','cancelled'].includes(r.status)?'hidden':''}><input name="body" required maxlength="1000" autocomplete="off" placeholder="Mesaj yaz…" aria-label="Mesaj"><button class="primary">Gönder</button></form>`)
 log=[];currentRoom=id
 await updateChat(id)
 if(!modal.open||currentRoom!==id)return
 poll=setInterval(async()=>{
  if(document.hidden||!modal.open||currentRoom!==id)return
  try{
   await getRooms()
   if(!modal.open||currentRoom!==id)return
   const fresh=rooms.find(t=>t.id===id)
   if(!fresh)return
   if(fresh.status!==r.status||fresh.people.some((p,i)=>p.approved!==r.people[i].approved||p.received!==r.people[i].received||p.rated!==r.people[i].rated)){
    Object.assign(r,fresh);$('#people').innerHTML=participants(r);$('#message').hidden=['expired','cancelled'].includes(r.status)
    await reload()
   }
   await updateChat(id)
  }catch{clearInterval(poll);notify('Sohbet yenilenemedi. Yenile düğmesini kullan.')}
 },7000)
}
modal.addEventListener('close',()=>{if(!modal.open){clearInterval(poll);currentRoom=null}})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act]');if(!el)return
 const a=el.dataset.act,id=el.dataset.id,i=byId(id)
 try{
 if(a==='retry'){await start();return}
 if(['watches','alerts','favs','mine','fav','bookmark','inbox','matches','add','chat','offer','related','account','report'].includes(a)){
  if(!ready)await reload()
  if(!state.user)return account()
 }

 if(['home','favs','mine'].includes(a)){
   modal.close();reset(a);if(a==='home')window.scrollTo(0,0);else $('#results').scrollIntoView();return
 }
 switch(a){
 case 'watch':watchForm();break
 case 'watchLogin':rememberWatch();break
 case 'watchProfile':rememberWatch();profile();$('#profile').dataset.resume='watch';break
 case 'watches':await watchesView();break
 case 'dropWatch':el.disabled=true;await api('watches',{remove:Number(id)});await watchesView();notify('Uyarı kaldırıldı.');break
 case 'map':toggleMap();break
 case 'locate':locate();break
 case 'province':setOrigin(provinces[Number(id)].name);break
 case 'install':installInfo();break
 case 'installNow':await installNow();break
 case 'alerts':await alertsView();break
 case 'refreshAlerts':await alertsView();break
 case 'alert':await visitAlert(Number(id));break
 case 'allSeen':if(feed.length){await api('seen',{through:feed[0].id});await alertsView()}break
 case 'push':el.disabled=true;await changePush();break
 case 'rules':rules();break
 case 'reputation':await reputation(id);break
 case 'report':reportForm(id);break
 case 'myReports':await myReports();break
 case 'dashboard':await dashboard(id||'open');break
 case 'ticket':ticket(id);break
 case 'removeTerm':await api('terms',{remove:Number(id)});await dashboard('terms');break
 case 'confirmDelivery':
  show('Teslimi doğrula',`<p>Ürünü gerçekten teslim aldın mı? Bu kayıt geri alınamaz. Herkes teslim aldığında değerlendirmeler açılır.</p>${btn('received','Evet, teslim aldım','primary',id)}${btn('room','Henüz almadım','outline',id)}`);break
 case 'received':
  el.disabled=true;await api('receive',{room:id});await room(id);break
 case 'rate':rate(id);break
 case 'close':modal.close();break
 case 'cat':cat=+id;draw();$('.categories button[aria-pressed=true]').focus({preventScroll:true});break
 case 'clear':if(+id===0)query=$('#query').value='';if(+id===1)city=$('#city').value='';if(+id===2)condition='';if(+id===3)wanted='';draw();break
 case 'filters':filters();break
 case 'resetfilters':condition=wanted='';modal.close();draw();break
 case 'detail':detail(i);break
 case 'add':add(id!==undefined&&id!==''?i:null);break
 case 'account':account();break
 case 'how':how();break
 case 'brand':brand();break
 case 'matches':matches();break
 case 'related':matches(id);break

 case 'profile':profile();break
 case 'sample':show(i.title,`${pic(i)}<p>Örnek ilan. Gerçek bir üyeye ait değil.</p><p>${esc(i.description)}</p><a href="demo.html" class="primary">Örnek hesapla dene</a>${btn('add','Kendi ilanını ver')}`);break
 case 'fav':case 'bookmark':{
  const on=!state.favs.includes(i.id)
  await api('favorite',{item:i.id,on});await reload()
  if(a==='bookmark'&&byId(i.id))detail(byId(i.id))
  break}
 case 'inbox':await inbox();break
 case 'chat':el.disabled=true;await room((await api('chat',{item:i.id})).id);break
 case 'offer':el.disabled=true;await room((await api('offer',{items:id.split('-').map(Number)})).id);break
 case 'room':await room(id);break
 case 'earlier':await updateChat(id,log[0].id);break
 case 'yes':case 'no':
  el.disabled=true;await api('respond',{room:id,accept:a==='yes'});await reload();await room(id);break
 case 'remove':show('İlanı kaldır',`<p>“${esc(i.title)}” kaldırıldığında bu ilana bağlı bekleyen teklifler kapanır.</p>${btn('delete','İlanı kaldır','outline danger',id)}${btn('detail','Vazgeç','outline',id)}`);break
 case 'delete':await api('remove',{item:i.id});modal.close();await reload();notify('İlan kaldırıldı.');break
 }
 }catch(e){fail(e)}finally{el.disabled=false}
})
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}})
$('#city').onchange=e=>{city=e.target.value;draw()}
$('#sort').onchange=draw
$('#query').oninput=e=>{query=e.target.value.trim();draw()}
$('#search').onsubmit=e=>{e.preventDefault();query=$('#query').value.trim();draw();$('#results').scrollIntoView()}
document.addEventListener('submit',async e=>{
 const f=e.target;if(f.id==='search')return
 e.preventDefault()
 const data=Object.fromEntries(new FormData(f)),button=f.querySelector('button[type="submit"],button:not([type])')
 if(button&&f.id!=='decisionForm')button.disabled=true
 try{
 if(f.id==='watchForm'){
  if(!state.user){rememberWatch();if(state.signed){profile();$('#profile').dataset.resume='watch'}else f.querySelector('a').click();return}
  await api('watches',{...data,radius:Number(data.radius)})
  await watchesView();notify('İlan uyarın kaydedildi.');return
 }
 if(f.id==='ratingForm'){
   await api('review',{room:f.dataset.room,stars:Number(data.stars),body:data.body})
   await reload();await room(f.dataset.room);return
 }
 if(f.id==='reportForm'){
   const [kind,target]=f.dataset.key.split(':')
   await api('report',{kind,target:Number(target),reason:data.reason,detail:data.detail})
   show('Bildirimin alındı',`<p>Yönetici incelemesinin sonucunu Şikâyetlerim ekranından takip edebilirsin.</p>${btn('myReports','Şikâyetlerim','primary')}`);return
 }
 if(f.id==='decisionForm'){
   if(!e.submitter?.value)return
   await api('moderate',{report:Number(f.dataset.id),action:e.submitter.value,note:data.note})
   await reload();await dashboard();notify('Karar kaydedildi.');return
 }
 if(f.id==='termForm'){
   await api('terms',{term:data.term});await dashboard('terms');return
 }
 if(f.id==='filters'){condition=data.condition;wanted=data.wanted;modal.close();draw();return}
 if(f.id==='profile'){await api('profile',data);await reload();if(f.dataset.resume==='watch')resumeWatch();else account();return}
 if(f.id==='message'){
  const id=currentRoom
  await api('send',{body:data.body,room:id})
  f.reset();await updateChat(id);f.elements.body.focus();return
 }
 if(f.id!=='add')return
 const error=f.querySelector('#err')
 for(const k in data)if(typeof data[k]==='string')data[k]=data[k].trim()
 const wants=data.wants.split(',').map(x=>x.trim()).filter(Boolean)
 if(!data.title||!data.kind||!data.city||!wants.length){error.textContent='Başlık, şehir ve ürün türlerini doldur.';return}
 let picture=''
 if(data.picture.size){
  if(data.picture.size>12000000){error.textContent='Fotoğraf en fazla 12 MB olabilir.';return}
  f.querySelector('button').disabled=true
  try{
   const file=await createImageBitmap(data.picture)
   const canvas=document.createElement('canvas'),scale=Math.min(1,850/Math.max(file.width,file.height))
   canvas.width=Math.max(1,Math.round(file.width*scale));canvas.height=Math.max(1,Math.round(file.height*scale))
   canvas.getContext('2d').drawImage(file,0,0,canvas.width,canvas.height);file.close()
   picture=canvas.toDataURL('image/jpeg',.8)
  }catch{error.textContent='Fotoğraf açılamadı. JPG veya PNG seç.';return}
 }
 if(!modal.open||!f.isConnected)return
 const cityName=items.find(i=>key(i.city)===key(data.city))?.city||data.city
 const result=await api('list',{...data,city:cityName,wants,picture,cat:categories.indexOf(data.cat),condition:conditions.indexOf(data.condition)})
 await reload();reset();detail(byId(result.id));notify('İlanın yayımlandı.')
 }catch(e){if(f.id==='add')f.querySelector('#err').textContent=e.message;else fail(e)}finally{if(button)button.disabled=false}
})
async function start(){
 try{
  await reload()
  if(new URLSearchParams(location.search).has('profil')){
   history.replaceState(null,'','/')
   account()
  }
  await getRooms()
  if(new URLSearchParams(location.search).has('harita'))toggleMap()
  if(new URLSearchParams(location.search).has('uyari')){
   history.replaceState(null,'','/')
   if(state.signed&&!state.user){profile();$('#profile').dataset.resume='watch'}
   else resumeWatch()
  }
  if(new URLSearchParams(location.search).has('bildirim'))await alertsView()
  else if(state.user)await fetchAlerts(false)
 }catch(e){
  if(!ready)$('#cards').innerHTML=`<div class="empty">İlanlar yüklenemedi.${btn('retry','Tekrar dene')}</div>`
  fail(e)
 }
}

const targetName={listing:'İlan',message:'Mesaj',review:'Değerlendirme'}
const reportState={open:'İncelenecek',hidden:'Gizlendi',dismissed:'İhlal görülmedi',restored:'Yeniden görünür'}
const day=stamp=>new Date(stamp*1000).toLocaleDateString('tr-TR',{day:'numeric',month:'short',year:'numeric'})
const score=i=>i.total?'★ '+Number(i.average).toLocaleString('tr-TR',{minimumFractionDigits:1})+' ('+i.total+')':'Henüz puan yok'
const reportButton=(kind,id)=>btn('report','Bildir','linkBtn',kind+':'+id)
function delivery(r,me){
 const provider=r.people[(r.people.indexOf(me)+1)%r.people.length]
 const left=r.people.filter(p=>!p.received)
 const done=!left.length
 let action=''
 if(!me.received)action=`<p>${esc(memberName(provider))} adlı üyeden “${esc(provider.title)}” ürününü aldıktan sonra teslimi doğrula.</p>${btn('confirmDelivery','Ürünü teslim aldım','primary',r.id)}`
 else if(!done)action=`<p>Teslim kaydın alındı. ${left.length} kişinin onayı bekleniyor.</p>`
 else if(!me.rated)action=`<p>Ürünü aldığın üyeyle deneyimini paylaş.</p>${btn('rate','Takasını değerlendir','primary',r.id)}`
 else action='<p>Değerlendirmen kaydedildi.</p>'
 return `<div class="stack delivery"><strong>${done?'Takas tamamlandı':'Teslimler · '+(r.people.length-left.length)+' / '+r.people.length}</strong>${action}${btn('reputation','Üye profili · #'+provider.member,'linkBtn',provider.member)}</div>`
}
function rate(id){
 const r=rooms.find(t=>t.id===id),me=r.people.find(p=>p.member===state.user.id)
 const p=r.people[(r.people.indexOf(me)+1)%r.people.length]
 show('Takasını değerlendir',`<p>${esc(memberName(p))} · ${esc(p.title)}</p>
 <form id="ratingForm" data-room="${id}" class="stack">
 <fieldset class="ratings"><legend>Kaç yıldız verirsin?</legend>
 ${[1,2,3,4,5].map(n=>`<label><input required type="radio" name="stars" value="${n}"><span>${n} ★</span></label>`).join('')}</fieldset>
 ${field('Yorum (isteğe bağlı)','<textarea rows="3" name="body" maxlength="400" placeholder="Ürün anlatıldığı gibi miydi? İletişim nasıldı?"></textarea>')}
 <p class="note">Adın, puanın ve yorumun herkese görünür. İletişim bilgisi yazma. Her takas için bir kez değerlendirme yapabilirsin.</p>
 <button class="primary">Değerlendirmeyi yayımla</button>${btn('room','Vazgeç','outline',id)}</form>`)
}
async function reputation(id){
 const [member,before]=String(id).split(':')
 const p=await api('reputation?member='+member+(before?'&before='+before:''))
 show(p.name+' · #'+p.id,`${trustPanel(p)}
 <h3>Üye yorumları</h3>${p.reviews.map(v=>`<section class="review"><div class="row"><b class="flex">${esc(v.name)} · #${v.author}</b><span class="stars" aria-label="${v.stars} yıldız">${'★'.repeat(v.stars)}</span></div>
 <p>${esc(v.body||'Yalnızca puan verdi.')}</p><div class="row"><span class="meta flex">${day(v.created)}</span>${state.user?.id!==v.author?reportButton('review',v.id):''}</div></section>`).join('')||'<p>Henüz bir değerlendirme yok.</p>'}
 ${p.more?btn('reputation','Önceki yorumlar','outline',member+':'+p.reviews.at(-1).id):''}${before?btn('reputation','En yeni yorumlar','outline',member):''}`)
}
function reportForm(id){
 const [kind]=id.split(':')
 show(targetName[kind]+' bildir',`<form id="reportForm" data-key="${id}" class="stack">
 <p>${kind==='message'?'Yalnızca bildirdiğin mesaj ve açıklaman yöneticiye gösterilir.':'Yönetici bu içeriği inceleyecek. Bildirimin herkese açık olmayacak.'}</p>
 ${field('Bildirim nedeni',select('reason',['Yasaklı ürün','Yanıltıcı içerik','Dolandırıcılık şüphesi','Hakaret veya taciz','Kişisel bilgi','Spam','Diğer']))}
 ${field('Açıklama (isteğe bağlı)','<textarea name="detail" rows="3" maxlength="400" placeholder="İncelemeye yardımcı olacak ayrıntılar"></textarea>')}
 <button class="primary">Bildirimi gönder</button></form>`)
}
async function myReports(){
 const list=await api('my-reports')
 show('Şikâyetlerim',list.map(r=>`<div class="trade"><div class="row"><b class="flex">${targetName[r.kind]} · #${r.id}</b><span class="badge">${reportState[r.status]}</span></div><p>${esc(r.reason)} · ${day(r.created)}</p></div>`).join('')||'<p>Henüz bir bildirim göndermedin.</p>')
}
let queue
async function dashboard(page='open'){
 const [section,before]=page.split(':')
 const status=section==='closed'?'closed':'open'
 queue=await api('admin?status='+status+(before?'&before='+before:''))
 const {stats,reports,terms,defaults,more}=queue
 const controls=`<div class="modStats">${[['Açık bildirim',stats.pending],['Üye',stats.members],['Aktif ilan',stats.listings],['Yorum',stats.reviews]].map(([name,num])=>`<div><strong>${num}</strong>${name}</div>`).join('')}</div>
 <div class="modTabs">${[['open','İnceleme'],['closed','Geçmiş'],['terms','Kurallar']].map(([id,label])=>btn('dashboard',label,id===section?'primary':'outline',id)).join('')}</div>`
 if(section==='terms'){
  show('Yönetim paneli',controls+`<form id="termForm" class="stack">${field('Yeni yasaklı ifade','<input name="term" required minlength="3" maxlength="50" placeholder="Ürün adı veya ifade">')}<button class="primary">Filtreye ekle</button></form>
  <p>Kurallar yeni ilanların metnine uygulanır. Mevcut ilanlar değişmez.</p>
  ${terms.map(t=>`<div class="row"><b class="flex">${esc(t.term)}</b>${btn('removeTerm','Kaldır','outline',t.id)}</div>`).join('')}
  <h3>Varsayılan ifadeler</h3><p>${esc(defaults.join(', '))}</p>`)
  return
 }
 show('Yönetim paneli',controls+`${reports.map(r=>`<button class="thread" data-act="ticket" data-id="${r.id}"><span class="badge">${targetName[r.kind]} · #${r.id} · ${reportState[r.status]}</span><strong>${esc(r.reason)}</strong><span>${esc((r.title||r.body||'Puan').slice(0,90))} · ${day(r.created)}</span></button>`).join('')||'<p class="note">Bu listede bildirim yok.</p>'}
 ${more?btn('dashboard','Daha eski kayıtlar','outline',section+':'+reports.at(-1).id):''}`)
}
function ticket(id){
 const r=queue.reports.find(x=>x.id===+id)
 if(!r)return dashboard()
 const open=r.status==='open'
 show(targetName[r.kind]+' bildirimi #'+id,`${btn('dashboard','Listeye dön','linkBtn',open?'open':'closed')}
 <div class="note"><b>${esc(r.reason)}</b><p>${esc(r.detail||'Açıklama eklenmemiş.')}</p></div>
 <div class="trade"><b>${targetName[r.kind]} #${r.target} · Üye #${r.author}</b>
 ${r.hasPhoto&&r.state==='open'?`<img class="feature" src="/api/photo/${r.target}" alt="İlan fotoğrafı">`:''}
 ${r.title?`<strong>${esc(r.title)}</strong><p>${esc(r.product)} · Aranan ürünler: ${esc(JSON.parse(r.wants).join(', '))}</p>`:''}
 ${r.stars?`<span>${r.stars} yıldız</span>`:''}<p>${esc(r.body)}</p></div>
 ${!open?`<p>${reportState[r.status]} · ${day(r.decided)}<br>${esc(r.note)}</p>`:''}
 ${open||r.status==='hidden'?`<form class="stack" id="decisionForm" data-id="${r.id}">
 ${field('Karar gerekçesi','<textarea name="note" rows="2" minlength="3" maxlength="300" required></textarea>')}
 <p>Karar aynı içeriğe ait ilgili bildirimlere de uygulanır. ${r.kind==='listing'?'Gizlenen ilanın bekleyen teklifleri kapanır. Yeniden görünür yapmak teklifleri geri açmaz.':''}</p>
 ${open?'<button class="primary" value="dismissed">İhlal yok, kapat</button><button class="outline danger" value="hidden">İçeriği gizle</button>':'<button class="primary" value="restored">Gizlemeyi kaldır</button>'}</form>`:''}`)
}
function rules(){
 show('Topluluk kuralları',`<h3>Takas edilemeyen ürünler</h3>
 <p>Silah, mühimmat, patlayıcı, uyuşturucu, reçeteli ilaç, tütün, alkollü içki, çalıntı veya sahte ürün, kimlik belgesi ve banka kartı ilanı verme.</p>
 <p>Bu kurallar takasta istediğin ürünler için de geçerli. İlan metinlerinde yasaklı ifadeler otomatik kontrol edilir.</p>
 <h3>İçerik bildirimi</h3><p>İlan, mesaj veya yorumdaki Bildir düğmesini kullan. Sonucu Hesabım içindeki Şikâyetlerim bölümünde görebilirsin.</p>
 <h3>Değerlendirmeler</h3><p>Herkes teslim aldığını doğruladıktan sonra ürünü aldığın üyeye 1–5 yıldız verebilirsin. Yalnızca kendi takas deneyimini anlat. Adres, telefon ve özel konuşmaları paylaşma.</p>${trustGuide()}`)
}



function closeMap(){
 mapOpen=false;gpsRequest++;origin=null;originCity=''
 $('#map').hidden=true;$('#mapToggle').setAttribute('aria-expanded','false')
 $('#sort').disabled=false;$('#originCity').value='';$('#locate').disabled=false
}
function toggleMap(){
 if(!items)return
 if(mapOpen)closeMap()
 else{
  mapOpen=true;$('#map').hidden=false;$('#mapToggle').setAttribute('aria-expanded','true')
  $('#originCity').innerHTML='<option value="">İl seç</option>'+opts(provinces.map(p=>p.name))
  if(city&&pointFor(city)){setOrigin(city);return}
 }
 draw()
}
function setOrigin(name,gps=null){
 gpsRequest++;$('#locate').disabled=false
 originCity=name;origin=gps||pointFor(name)
 $('#originCity').value=name;$('#sort').disabled=!!origin
 city=$('#city').value=''
 draw()
}
function locate(){
 if(!navigator.geolocation){$('#mapStatus').textContent='Konum kullanılamıyor. Haritadan bir il seç.';return}
 const turn=++gpsRequest
 $('#locate').disabled=true;$('#mapStatus').textContent='Konumun belirleniyor…'
 navigator.geolocation.getCurrentPosition(pos=>{
  if(turn===gpsRequest)setOrigin('',[pos.coords.latitude,pos.coords.longitude])
 },()=>{
  if(turn!==gpsRequest)return
  $('#locate').disabled=false;$('#mapStatus').textContent='Konum alınamadı. Başlangıç ilini kendin seçebilirsin.'
 },{timeout:10000,maximumAge:60000,enableHighAccuracy:false})
}
$('#originCity').onchange=e=>setOrigin(e.target.value)
$('#radius').onchange=draw
document.addEventListener('change',e=>{
 if(e.target.id==='watchCity')$('#watchDistrict').innerHTML=areaOptions(e.target.value)
 if(e.target.id!=='newCity')return
 const p=provinces.find(t=>t.name===e.target.value)
 $('#newDistrict').innerHTML='<option value="">İlçe seç</option>'+opts((p?.districts||[]).map(d=>d[0]))
})

let installPrompt=null,registration=null,feed=[],pushKey='',lastAlert=null,enabled=false
const messages={nearby:'Yakınında yeni ilan',match:'Yeni takas eşleşmesi',message:'Yeni mesaj',offer:'Yeni takas teklifi',accepted:'Takas onaylandı',cancelled:'Teklif iptal edildi',vote:'Bir katılımcı onay verdi'}
const installed=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
function installInfo(){
 const steps=installed()?'<p>Bu cihazda uygulama olarak kullanıyorsun.</p>':`${installPrompt?btn('installNow','Denkle’yi yükle','primary'):''}
 <div class="note"><strong>iPhone ve iPad</strong><p>Safari’de Paylaş menüsünü aç. Ana Ekrana Ekle seçeneğine dokun ve Ekle ile onayla.</p></div>
 <div class="note"><strong>Android</strong><p>Chrome menüsünden Ana ekrana ekle veya Uygulamayı yükle seçeneğini kullan.</p></div>`
 show('Denkle’yi kur',`<div class="row"><img class="installIcon" src="/icon-192.png" alt=""><b>Denkle · Takas Platformu</b></div>${steps}<p>Güncel ilanlar ve mesajlar için internet gerekir. Bağlantın yokken örnek ilanları inceleyebilirsin.</p>`)
}
async function installNow(){
 if(!installPrompt)return installInfo()
 const prompt=installPrompt;installPrompt=null
 await prompt.prompt()
 if((await prompt.userChoice).outcome==='accepted'){modal.close();notify('Denkle yükleniyor.')}
 else installInfo()
}
async function fetchAlerts(announce){
 if(!state.user)return
 const result=await api('alerts')
 feed=result.feed||[];pushKey=result.pushKey
 const unread=feed.filter(a=>!a.seen).length
 $('#unread').hidden=!unread;$('#unread').textContent=unread>99?'99+':unread
 const newest=feed[0]
 if(announce&&newest&&!newest.seen&&lastAlert!==null&&newest.id>lastAlert){
  if(!newest.room||newest.room!==currentRoom)notify(messages[newest.kind])
  if(feed.some(a=>a.id>lastAlert&&['match','nearby','accepted'].includes(a.kind)))await reload()
  await getRooms()
 }
 lastAlert=newest?.id||0
}
function pushAvailable(){
 return !!(pushKey&&registration?.pushManager&&'Notification' in window&&'PushManager' in window)
}
async function alertsView(){
 if(!state.user)return account()
 await fetchAlerts(false)
 const webPush=pushAvailable()
 const sub=webPush?await registration.pushManager.getSubscription():null
 enabled=!!sub&&localStorage.getItem('denkle-device')===String(state.user.id)
 let pushControl=webPush?btn('push',enabled?'Cihaz bildirimlerini kapat':'Cihaz bildirimlerini aç','outline'):'<p class="note">Cihaz bildirimleri bu tarayıcıda kullanılamıyor. Uygulama içi bildirimler açık.</p>'
 if(isIOS()&&!installed())pushControl=`<p class="note">iPhone’da cihaz bildirimleri için Denkle’yi ana ekrana ekleyip simgesinden aç.</p>${btn('install','Kurulum adımları')}`
 show('Bildirimler',`${btn('watches',icon('bell')+'İlan uyarılarım','primary')}${pushControl}<div class="row">${btn('refreshAlerts','Yenile','linkBtn flex')}${feed.some(a=>!a.seen)?btn('allSeen','Tümünü okundu say','linkBtn'):''}</div>
 ${feed.map(a=>`<button class="thread alertItem ${a.seen?'':'unseen'}" data-act="alert" data-id="${a.id}"><strong>${messages[a.kind]}</strong>${a.kind==='nearby'?'<span>'+esc(a.title?[a.title,a.district,a.city].filter(Boolean).join(' · '):'İlan artık açık değil.')+'</span>':''}<span>${a.seen?'':'Okunmadı · '}${new Date(a.created*1000).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})}</span></button>`).join('')||'<p class="note">Henüz bildirim yok. Yeni bir mesaj, teklif veya eşleşme geldiğinde burada göreceksin.</p>'}`)
}
async function visitAlert(id){
 const a=feed.find(n=>n.id===id)
 if(!a)return
 await api('seen',{id})
 await fetchAlerts(false)
 if(a.kind==='nearby'){
  state=await api('home?focus='+a.item)
  state.items.sort((x,y)=>y.id-x.id)
  refresh()
  const i=state.items.find(i=>i.id===a.item)
  if(i)detail(i)
  else show('İlan bulunamadı',`<p>Bu ilan artık takasa açık değil.</p>${btn('alerts','Bildirimlere dön')}`)
 }else if(a.kind==='match'){
  await reload()
  if(!example&&trades.some(p=>matcher(p,a.item)))matches(a.item)
  else show('Eşleşme değişti',`<p>Bu ürün için artık uygun eşleşme yok.</p>${btn('matches','Güncel eşleşmeler')}`)
 }else await room(a.room)
}
async function disconnectDevice(){
 const sub=await registration?.pushManager?.getSubscription()
 if(sub){
  try{await api('device',{endpoint:sub.endpoint,enabled:false})}
  finally{await sub.unsubscribe()}
 }
 localStorage.removeItem('denkle-device')
}
async function changePush(){
 if(enabled)await disconnectDevice()
 else{
  if(await Notification.requestPermission()!=='granted'){
   notify('Bildirim izni verilmedi. Tarayıcı ayarlarından değiştirebilirsin.');return
  }
  const raw=atob(pushKey.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-pushKey.length%4)%4))
  const sub=await registration.pushManager.getSubscription()||await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(raw,c=>c.charCodeAt(0))})
  try{
   await api('device',{endpoint:sub.endpoint,enabled:true})
   localStorage.setItem('denkle-device',String(state.user.id))
  }catch(e){await sub.unsubscribe();throw e}
 }
 await alertsView()
}
if(typeof window.addEventListener==='function'){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event})
 window.addEventListener('appinstalled',()=>{installPrompt=null;notify('Denkle kuruldu.')})
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>{registration=reg}).catch(()=>{})
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='alerts')alertsView().catch(fail)})
 }
 document.addEventListener('click',async event=>{
  const link=event.target.closest('a[href^="/signout-with-chatgpt"]')
  if(!link||!registration||!localStorage.getItem('denkle-device'))return
  event.preventDefault()
  try{await disconnectDevice()}finally{window.open(link.href,'_top')}
 })
 setInterval(()=>{if(!document.hidden&&state.user)fetchAlerts(true).catch(()=>{})},25000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.user)fetchAlerts(true).catch(()=>{})})
}
start()

// Optional search alerts use a selected area, never a GPS coordinate.
function areaOptions(city,district){
 const p=provinces.find(p=>p.name===city)
 return '<option value="">İl merkezi</option>'+opts((p?.districts||[]).map(d=>d[0]),district)
}
function watchForm(draft={}){
 const area=draft.city||originCity||city
 const km=Number(draft.radius)||(mapOpen&&Number($('#radius').value))||25
 show('Yakın ilan uyarısı',`<form class="stack" id="watchForm">
 <p>Aradığın ürün yakında takasa açıldığında haberin olsun. İlan vermen gerekmez.</p>
 ${field('Aradığın ürün',`<input required name="query" minlength="2" maxlength="90" placeholder="Örn. domates tohumu" value="${esc(draft.query??query)}">`)}
 <div class="two">${field('İl',`<select required name="city" id="watchCity"><option value="">İl seç</option>${opts(provinces.map(p=>p.name),area)}</select>`)}
 ${field('İlçe (isteğe bağlı)',`<select name="district" id="watchDistrict">${areaOptions(area,draft.district)}</select>`)}</div>
 <fieldset class="watchRange"><legend>En fazla kaç km uzakta?</legend>${[25,50,100,250].map(r=>`<label><input type="radio" name="radius" value="${r}" ${km===r?'checked':''}><span>${r} km</span></label>`).join('')}</fieldset>
 <p class="watchHint">Tüm sözcükler yeni ilanın başlığında veya ürün türünde aranır. Mesafe seçtiğin il veya ilçe merkezinden kuş uçuşu hesaplanır.</p>
 ${state.user?'<button class="primary">Uyarıyı kaydet</button>':state.signed?btn('watchProfile','Profil oluştur ve devam et','primary'):'<a data-act="watchLogin" class="primary" target="_top" href="/signin-with-chatgpt?return_to=%2F%3Fuyari%3D1">Kaydetmek için giriş yap</a>'}
 </form>${state.user?btn('watches','Kayıtlı uyarılarım','outline'):''}`)
}
function rememberWatch(){
 try{sessionStorage.setItem('denkle-watch',JSON.stringify(Object.fromEntries(new FormData($('#watchForm')))))}catch{}
}
function resumeWatch(){
 let draft={}
 try{draft=JSON.parse(sessionStorage.getItem('denkle-watch'))||{};sessionStorage.removeItem('denkle-watch')}catch{}
 watchForm(draft)
}
async function watchesView(){
 const watches=await api('watches')
 show('İlan uyarılarım',`${btn('watch',icon('plus')+'Yeni uyarı','primary')}
 ${watches.map(w=>`<div class="watchRow"><div><strong>${esc(w.query)}</strong><p>${esc([w.district,w.city].filter(Boolean).join(', '))} · ${w.radius} km</p></div>${btn('dropWatch','Kaldır','linkBtn',w.id)}</div>`).join('')||'<p>Henüz kayıtlı bir araman yok.</p>'}
 <p class="note">Yeni ilanlar Bildirimler’e düşer. Telefonuna da uyarı gelmesi için cihaz bildirimlerini açabilirsin.</p>${btn('alerts','Bildirimler')}`)
}
function trustBadge(p){
 return p.badge?`<span class="trustBadge">${icon('shield')}${esc(p.badge)}</span>`:''
}
function trustGuide(){
 return `<details class="trustGuide"><summary>Güven puanı nasıl hesaplanır?</summary>
 <p>Herkes teslimi onayladıktan sonra alıcı, ürünü veren üyeyi değerlendirir. Aynı kişiden gelen yıldızların ortalaması tek oy sayılır. Bu oyların ortalaması 20 ile çarpılır ve en yakın tam sayıya yuvarlanır. Gizli yorumlar sayılmaz.</p>
 <p><b>Güvenilir takasçı</b> için en az 3 farklı kişiden değerlendirme ve 80 puan gerekir.</p>
 <p><b>Usta takasçı</b> için en az 10 farklı kişiden değerlendirme ve 90 puan gerekir.</p>
 <p>Rozet geçmiş deneyimleri yansıtır. Ürünü ve teslim koşullarını ayrıca kontrol et.</p></details>`
}
function trustPanel(p){
 const next=p.partners>=10&&p.trust>=90?null:p.partners>=3&&p.trust>=80?['Usta takasçı',10,90]:['Güvenilir takasçı',3,80]
 return `<section class="scorecard"><div class="row"><b class="flex">Güven puanı</b>${trustBadge(p)}</div>
 ${p.trust==null?'<span>İlk değerlendirmeden sonra hesaplanır.</span>':`<div><strong>${p.trust}</strong> / 100</div><progress value="${p.trust}" max="100" aria-label="Güven puanı"></progress>`}
 <span>${p.completed} tamamlanan takas · ${p.partners} farklı değerlendirici</span>
 <span>${score(p)} · ${day(p.created)} tarihinden beri üye</span>
 ${next&&state.user?.id===p.id?`<small>Sıradaki rozet için hedefin ${next[1]} farklı değerlendirici ve en az ${next[2]} puan.</small>`:''}</section>${trustGuide()}`
}
