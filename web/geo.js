import {provinces} from './provinces.js'
import {key} from './matcher.js'
const lookup=new Map(provinces.map(p=>[key(p.name),p]))
export {provinces}
export function pointFor(city,district=''){
 const p=lookup.get(key(city))
 if(!p)return null
 const d=p.districts.find(([name])=>key(name)===key(district))
 return d?d.slice(1):p.point
}
export function distance(a,b){
 if(!a||!b)return Infinity
 const rad=Math.PI/180
 const h=Math.sin((b[0]-a[0])*rad/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin((b[1]-a[1])*rad/2)**2
 return 12742*Math.asin(Math.min(1,Math.sqrt(h)))
}
