import {findTrades} from './web/matcher.js'
import {stock} from './web/catalog.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const list=rows=>findTrades(rows).map(a=>a.map(i=>i.id))
test('2, 3 ve 4 kişi',()=>assert.deepEqual(list(stock),[[8,2],[8,3,5],[8,0,4,6]]))
test('uzunluk sınırı',()=>assert.equal(findTrades(stock,'me',3).length,2))
test('aynı sahip zincirde iki kere yer alamaz',()=>assert.deepEqual(list(stock.map(i=>i.id===5?{...i,owner:"Mert"}:i)),[[8,2],[8,0,4,6]]))
test('yayında olmayan ilan ve açık zincir',()=>assert.deepEqual(list(stock.map(i=>[2,3,6].includes(i.id)?{...i,active:false}:i)),[]))
test('kendisiyle takas yok',()=>assert.deepEqual(list([{...stock[8],wants:['Gitar']}]),[]))
test('Türkçe karakter ve yinelenen talep',()=>assert.deepEqual(list([...stock.slice(0,8),{...stock[8],wants:['FOTOGRAF MAKİNESİ','fotoğraf makinesi']}]),[[8,2]]))
test('yalnızca başlangıç ilanına dönen zincirler',()=>assert.deepEqual(list([...stock.slice(0,8),{...stock[8],kind:'Piyano'},{...stock[8],id:10,wants:[]}]),[]))
