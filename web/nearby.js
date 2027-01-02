import {provinces,pointFor,distance} from './geo.js'
import {key} from './matcher.js'
export {provinces,pointFor,distance}
export function project([lat,lon]){
 return [(lon-25.5)*110,(42.42-lat)*142]
}
export function nearby(list,origin,km=Infinity){
 const result=list.map(i=>({...i,km:distance(origin,pointFor(i.city,i.district))}))
 if(!origin)return result
 return result.filter(i=>Number.isFinite(i.km)&&i.km<=km).sort((a,b)=>a.km-b.km)
}
export function drawMap(list,selected,origin){
 const counts=new Map()
 for(const i of list)counts.set(key(i.city),(counts.get(key(i.city))||0)+1)
 const area=provinces.map((p,n)=>{
  const nitems=counts.get(key(p.name))||0
  return `<path class="${selected===p.name?'selected':nitems?'available':''}" data-act="province" data-id="${n}" d="${p.path}"><title>${p.name} · ${nitems} ilan</title></path>`
 }).join('')
 const pins=provinces.map(p=>{
  const count=counts.get(key(p.name))
  if(!count)return ''
  const [x,y]=project(p.point)
  return `<g transform="translate(${x},${y})"><circle r="28"/><text y="11">${count}</text></g>`
 }).join('')
 const [x,y]=origin?project(origin):[-100,-100]
 return `<svg viewBox="0 0 2160 965" role="img" aria-label="Türkiye ilan haritası"><g class="lands">${area}</g><g class="markers">${pins}${origin?`<circle class="me" cx="${x}" cy="${y}" r="36"/>`:''}</g></svg>`
}
