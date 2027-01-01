import {key,findTrades} from './matcher.js'
import {categories,conditions,stock,kinds} from './catalog.js'
const $=s=>document.querySelector(s),modal=$('dialog')
const icons={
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
let state={mine:[],favs:[],plans:[],hidden:[]}
try{Object.assign(state,JSON.parse(localStorage.getItem('denkle-v1')))}catch{}
let items,trades,cat=0,query='',city='',condition='',wanted='',tab='home',timer
const byId=id=>items.find(i=>i.id===Number(id))
const mine=i=>i.owner==='me'
const person=i=>mine(i)?'Sen':i.owner
const matcher=(p,id)=>p.some(i=>i.id===+id)
const planKey=p=>p.map(i=>i.id).join('-')
function notify(t){
  clearTimeout(timer);const box=$('#toast');(modal.open?modal:document.body).append(box);box.textContent=t;box.className='show';timer=setTimeout(()=>box.className='',2900)
}
function save(next){
  try{localStorage.setItem('denkle-v1',JSON.stringify(next))}
  catch{notify('Tarayıcıya kaydedilemedi. Depolama alanını kontrol et.');return false}
  state=next;refresh();return true
}
const flip=(arr,id)=>arr.includes(id)?arr.filter(x=>x!==id):[...arr,id]
const opts=(arr,val)=>arr.map(o=>`<option ${o===val?'selected':''}>${esc(o)}</option>`).join('')
function refresh(){
  items=[...state.mine,...stock].filter(i=>!state.hidden.includes(i.id))
  trades=findTrades(items)
  $('#count').textContent=trades.length
  const cities=[...new Set(items.map(i=>i.city))].sort((a,b)=>a.localeCompare(b,'tr'))
  if(!cities.includes(city))city=''
  $('#city').innerHTML='<option value="">Tüm Türkiye</option>'+opts(cities,city)
  draw()
}
const pic=i=>`<span class="photo">${i.picture?`<img alt="" src="${esc(i.picture)}">`:icon(i.cat)}</span>`
const meta=i=>`<span class="meta">${icon('pin')}${esc([i.district,i.city].filter(Boolean).join(', '))} · ${conditions[i.condition]}</span>`
function card(i){
  const saved=state.favs.includes(i.id)
  return `<article class="card"><button class="open" data-act="detail" data-id="${i.id}">${pic(i)}<strong>${esc(i.title)}</strong><span class="want">${icon('swap')}<span>${esc(i.wants.join(', '))}</span></span>${meta(i)}</button>
  <button class="circle fav ${saved?'saved':''}" aria-label="${esc(i.title)} favorisi" aria-pressed="${saved}" data-act="fav" data-id="${i.id}">${icon('heart')}</button></article>`
}
function draw(){
  $('.categories').innerHTML=categories.map((c,n)=>`<button data-act="cat" data-id="${n}" aria-pressed="${cat===n}">${icon(n)}${c}</button>`).join('')
  const set=items.filter(i=>(!cat||cat===i.cat)&&(!city||city===i.city)&&(!condition||condition===conditions[i.condition])&&(!wanted||i.wants.includes(wanted))&&
    (tab==='home'||(tab==='mine'?mine(i):state.favs.includes(i.id)))&&key([i.title,i.kind,i.description,categories[i.cat]].join(' ')).includes(key(query)))
  if($('#sort').value==='oldest')set.reverse()
  if($('#sort').value==='name')set.sort((a,b)=>a.title.localeCompare(b.title,'tr'))
  $('#heading').textContent=tab==='favs'?'Favorilerim':tab==='mine'?'İlanlarım':query?'Sonuçlar':cat||city||condition||wanted?'İlanlar':'Son ilanlar'
  $('#filterLabel').textContent='Filtrele'+(condition||wanted?' •':'')
  const tags=[query,city,condition,wanted&&'Aranan: '+wanted]
  $('#tags').innerHTML=tags.map((t,n)=>t?btn('clear',esc(t)+icon('x'),'badge',n):'').join('')
  const personal=tab==='favs'?'Henüz favorilerine ilan eklemedin.':tab==='mine'?'Henüz ilanın yok.':''
  $('#cards').innerHTML=set.map(card).join('')||`<div class="empty">${(!cat&&!tags.some(Boolean)&&personal)||'Bu seçimlere uygun ilan bulunamadı.'}${btn('home','Tüm ilanları göster')}</div>`
}
function reset(t='home'){
  tab=t;query=city=wanted=condition='';cat=0;$('#query').value='';$('#sort').value='latest';$('#city').value='';$('.categories').scrollLeft=0;draw()
}
function show(title,html){
  document.body.append($('#toast'));modal.innerHTML=`<div class="top row"><h2 id="modalTitle">${esc(title)}</h2><button class="circle" aria-label="Kapat" data-act="close">${icon('x')}</button></div><div class="body">${html}</div>`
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
  show(i.title,`<div>${pic(i)}${meta(i)}</div><div class="row"><strong>${mine(i)?'Benim ilanım':esc(i.owner)}</strong><span class="badge">${categories[i.cat]}</span></div><p>${esc(i.description)}</p>
  <div><h3>${mine(i)?'Aradıklarım':'Takas etmek istediği ürünler'}</h3><p>${esc(i.wants.join(', '))}</p></div>
  ${n?btn('related',n+' eşleşmeyi gör','primary',i.id):mine(i)?'<p class="note">Henüz uygun takas yok. Diğer ilanların aradığı ürünleri kontrol et.</p>':btn('add','Bu ürün için ilan ekle','primary',i.id)}
  ${mine(i)?btn('remove','İlanı kaldır','outline danger',i.id):btn('bookmark',icon('heart')+(state.favs.includes(i.id)?'Favorilerden çıkar':'Favorilere ekle'),'outline',i.id)}`)
}
function matches(id){
  const subset=id!==undefined?trades.filter(p=>matcher(p,id)):trades
  show(id!==undefined?'İlana uygun takaslar':'Eşleşmelerim',`<p>${id!==undefined?esc(byId(id).title)+' için bulunan seçenekler.':'Her seçenekte herkes aradığı ürünlerden birini alır.'} Seçenekler birbirinden bağımsızdır.</p>${subset.map(p=>{
    const selected=state.plans.includes(planKey(p))
    return `<section class="trade"><div class="row"><h3 class="flex">${p.length===2?'Doğrudan takas':'Zincirleme takas'}</h3><span class="badge">${p.length} kişi</span></div>
    ${p.map((i,n)=>`<div class="exchange">${pic(i)}<div><b>${esc(i.title)}</b><span>Veren: ${esc(person(i))} · Alan: ${esc(person(p[(n+p.length-1)%p.length]))}</span></div></div>`).join('')}
    <button data-act="plan" data-id="${planKey(p)}" class="outline ${selected?'selected':''}">${selected?'Plandan çıkar':'Planıma ekle'}</button></section>`
  }).join('')||'<p class="note">Uygun takas bulunamadı. Eşleşme için elindekini ve aradığın ürünü ilanına yaz.</p>'}
  ${btn('add','İlan ver','primary')}<p class="note">Bu demo planları yalnızca bu tarayıcıya kaydeder. Kimseye teklif gönderilmez.</p>`)
}
function add(target){
 const kindsAll=[...new Set([...kinds,...items.flatMap(i=>[i.kind,...i.wants])])]
 show('İlan ver',`<p class="note">Demo ilanı yalnızca bu tarayıcıda saklanır.</p>
 <form class="stack" id="add">
 ${field('İlan başlığı','<input required name="title" maxlength="65" placeholder="Örn. Kırmızı şehir bisikleti">')}
 <div class="two">${field('Kategori',select('cat',categories.slice(1)))}${field('Durum',select('condition',conditions))}</div>
 <datalist id="kinds">${opts(kindsAll)}</datalist>
 ${field('Sende ne var?','<input list="kinds" required name="kind" maxlength="48" placeholder="Ürün türü, örn. Bisiklet">')}
 ${field('Karşılığında ne istiyorsun?',`<input list="kinds" required name="wants" maxlength="150" value="${target?esc(target.kind):''}" placeholder="Örn. Gitar, Çadır">`)}
 <p>Ürün türlerini listeden seçebilir veya yazabilirsin. Alternatifleri virgülle ayır.</p>
 <div class="two">${field('Şehir','<input required name="city" maxlength="32" placeholder="İstanbul">')}${field('İlçe (isteğe bağlı)','<input name="district" maxlength="32" placeholder="Kadıköy">')}</div>
 ${field('Açıklama','<textarea name="description" maxlength="600" rows="2" placeholder="Ürünün özelliklerini anlat."></textarea>')}
 ${field('Fotoğraf (isteğe bağlı)','<input name="picture" type="file" accept="image/jpeg,image/png,image/webp">')}
 <p role="alert" class="danger" id="err"></p><button class="primary">İlanı kaydet</button></form>`)
}
function account(){
 show('Demo hesabı',`<div class="row account"><b>DE</b><h3>Deniz E.</h3><span class="badge">${items.filter(mine).length} ilan</span></div>
 ${btn('mine',icon(0)+'İlanlarım','menu')}${btn('matches',icon('swap')+'Eşleşmelerim ('+trades.length+')','menu')}${btn('favs',icon('heart')+'Favorilerim','menu')}${btn('how',icon(5)+'Nasıl çalışır?','menu')}
 <p class="note">Örnek ilanlarla hazırlanmış bu demoda değişikliklerin yalnızca bu cihazda ve tarayıcıda tutulur.</p>${state.hidden.includes(8)?btn('restore','Örnek gitar ilanını geri getir'):''}`)
}
function how(){
 show('Denkle nasıl çalışır?',`<h3>Elindekini ekle</h3><p>Ürün türünü ve karşılığında alabileceğin ürünleri seç. Örneğin gitarın için fotoğraf makinesi veya bisiklet isteyebilirsin.</p>
 <h3>Doğrudan takas</h3><p>Senin istediğin makine Can’da, onun istediği gitar sende. İkiniz de aradığınızı birbirinizden alırsınız.</p>
 <h3>Zincirleme takas</h3><p>Bisiklet Mert’te ama o çadır arıyor. Ada ise çadırına karşılık gitar istiyor. Gitarını Ada’ya verirsin, Ada çadırını Mert’e verir. Mert de bisikletini sana verir.</p>
 <p class="note">Denkle, ürün türlerini karşılaştırarak iki, üç ve dört kişilik takaslar bulur. Fiyatı, konumu ve ürün durumunu sen değerlendirirsin. Bu demoda takaslar plan olarak kalır.</p>${btn('matches','Eşleşmelerimi gör','primary')}`)
}
function brand(){
 show('Denkle marka kimliği',`<img class="feature" src="img/kimlik.webp" alt="Denkle logolu bez çanta ve defter"><h3>Her şeyin bir dengi var.</h3><p>Bir avuç tohumla başlayan fikir, her tür ürüne açık bir takas ağına dönüştü. Logodaki birbirine geçen iki ok, birinin verdiğiyle diğerinin aradığını buluşturuyor.</p><div class="row">${['#6639EA','#23193F','#EDE5FD'].map((v,i)=>`<span class="badge" style="background:${v};color:${i===2?'#23193F':'white'};padding:10px">${v}</span>`).join('')}</div><p>Yazı tipi DM Sans. Açık zeminde tam logoyu, küçük alanlarda yalnızca simgeyi kullan.</p><div class="row"><a class="outline flex" download href="denkle.svg">Logo (SVG)</a><a class="outline flex" download href="simge.svg">Simge (SVG)</a></div><a class="primary" download href="denkle-marka.zip">Marka dosyalarını indir</a>`)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el)return
 const a=el.dataset.act,id=el.dataset.id,i=byId(id)
 if(['home','favs','mine'].includes(a)){
   modal.close();reset(a);if(a==='home')window.scrollTo(0,0);else $('#results').scrollIntoView();return
 }
 switch(a){
 case 'close':modal.close();break
 case 'cat':cat=+id;draw();$('.categories button[aria-pressed=true]').focus({preventScroll:true});break
 case 'clear':if(+id===0)query=$('#query').value='';if(+id===1)city=$('#city').value='';if(+id===2)condition='';if(+id===3)wanted='';draw();break
 case 'fav':case 'bookmark':if(save({...state,favs:flip(state.favs,i.id)})&&a==='bookmark')detail(i);break
 case 'filters':filters();break
 case 'resetfilters':condition=wanted='';modal.close();draw();break
 case 'detail':detail(i);break
 case 'add':add(id!==undefined&&id!==''?i:null);break
 case 'account':account();break
 case 'how':how();break
 case 'brand':brand();break
 case 'restore':if(save({...state,hidden:[]}))matches();break
 case 'matches':matches();break
 case 'related':matches(id);break
 case 'plan':{
  const already=state.plans.includes(id),ids=id.split('-')
  const rest=state.plans.filter(k=>!k.split('-').some(item=>ids.includes(item)))
  const newPlans=already?rest:rest.concat(id)
  const replaced=!already&&rest.length<state.plans.length
  if(save({...state,plans:newPlans})){
    modal.querySelectorAll('[data-act=plan]').forEach(b=>{
     const selected=newPlans.includes(b.dataset.id);b.textContent=selected?'Plandan çıkar':'Planıma ekle';b.classList.toggle('selected',selected)
    })
    notify(already?'Plan kaldırıldı':replaced?'Aynı ürünü kullanan önceki plan değiştirildi.':'Takas planına eklendi.')
  }break}
 case 'remove':show('İlanı kaldır',`<p>“${esc(i.title)}” ve bu ilana bağlı takas planları kaldırılsın mı?</p>${btn('delete','Evet, kaldır','outline danger',id)}${btn('detail','Vazgeç','outline',id)}`);break
 case 'delete':if(mine(i)&&save({...state,mine:state.mine.filter(n=>n.id!==i.id),hidden:i.id===8?[8]:state.hidden,favs:state.favs.filter(n=>n!==i.id),plans:state.plans.filter(p=>!p.split('-').includes(id))})){modal.close();notify('İlan kaldırıldı.')}break
 }
})
modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}})
$('#city').onchange=e=>{city=e.target.value;draw()}
$('#sort').onchange=draw
$('#query').oninput=e=>{query=e.target.value.trim();draw()}
$('#search').onsubmit=e=>{e.preventDefault();query=$('#query').value.trim();draw();$('#results').scrollIntoView()}
document.addEventListener('submit',async e=>{
 const f=e.target;if(f.id==='search')return
 e.preventDefault()
 const data=Object.fromEntries(new FormData(f))
 if(f.id==='filters'){condition=data.condition;wanted=data.wanted;modal.close();draw();return}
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
  }catch{error.textContent='Fotoğraf açılamadı. JPG veya PNG seç.';return}finally{f.querySelector('button').disabled=false}
 }
 if(!modal.open||!f.isConnected)return
 const cityName=items.find(i=>key(i.city)===key(data.city))?.city||data.city
 const listing={...data,city:cityName,wants,picture,cat:categories.indexOf(data.cat),condition:conditions.indexOf(data.condition),id:Date.now(),owner:'me'}
 if(save({...state,mine:[listing,...state.mine]})){
  reset();detail(listing);notify('İlan bu tarayıcıya kaydedildi.')
 }
})
refresh()
