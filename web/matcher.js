// One listing = one indivisible item. A directed edge points to an item the owner wants.
export function key(value){
  return value.trim().toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ı','i').replace(/\s+/g,' ')
}
export function findTrades(items,owner='me',limit=4){
  const available=items.filter(i=>i.active!==false)
  const index=new Map()
  for(const i of available){
    const k=key(i.kind)
    if(!index.has(k)) index.set(k,[])
    index.get(k).push(i)
  }
  const trades=[]
  let checks=0
  for(const start of available.filter(i=>i.owner===owner)){
    const used=new Set([owner]), path=[start]
    function visit(item){
      for(const wanted of new Set(item.wants.map(key))){
        for(const next of index.get(wanted)||[]){
          if(++checks>100000||trades.length>=120)return
          if(next.id===start.id && path.length>1) trades.push(path.slice())
          if(used.has(next.owner)||path.length>=limit) continue
          used.add(next.owner);path.push(next)
          visit(next)
          path.pop();used.delete(next.owner)
        }
      }
    }
    visit(start)
  }
  return trades.sort((a,b)=>a.length-b.length)
}
