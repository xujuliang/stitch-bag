const base=require('../data/config'),create=require('../src/road'),battle=require('../src/battle')
function pick(state,rules,layout){
    let best=-1e9,choice
    function walk(paths,n){
     if(n){
      const r=rules.plan(state,layout,paths),s=r.next
      const score=(s.hp?0:-1000)+(s.enemy?0:1000)+s.hp*1.45-s.enemy+s.burn*1.8+s.bank*2
      if(score>best){best=score;choice=paths}
     }
     if(n>=8)return
     const tail=paths.at(-1),money=rules.balance(state,paths,layout)
     for(let i of Object.keys(layout).map(Number))if(!paths.flat().includes(i)){
      if(money&&tail&&rules.adjacent(i,tail.at(-1)))walk([...paths.slice(0,-1),[...tail,i]],n+1)
      if(money>=rules.startPrice(state,paths.length)&&n<7)walk([...paths,[i]],n+2)
     }
    }
    walk([],0);return choice

}
// Fixed item preferences, no rearranging. One preparation and one cast per battle.
const visit=require('../encounters/rules')
const losses=Array(7).fill(0)
let wins=0
for(let start=1;start<=50;start++){
 let seed=start
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=create(base,rand),layout=r.layout,record=[]
 for(let k=0;k<7;k++){
  if(k===2&&start%2)r.select(5)
  if(k===3&&start%4>=2)r.select(4)
  if(process.argv.includes("--shop")&&(k===2||k===5)){
   let stockSeed=start*7+k
   const shop=visit(r,4,()=>((stockSeed=Math.imul(stockSeed,1664525)+1013904223>>>0)/4294967296))
   if(r.hp<=19)shop.buy('heal')
   if(k===5)shop.buy('sharpen')
   const pref=['plate','mirror','incense','shears','oil','clasp','spool','bell','needle']
   for(const id of new Set([...pref,...shop.stock.slice(0,3)]))shop.buy(id)
  }
  const rules=battle(r.config())
  if(k===0)rand()
  rand()
  let s={...rules.start(layout,rand()*4294967296>>>0),hp:r.hp}
  while(s.hp&&s.enemy&&s.turn<16){
   const lines=pick(s,rules,layout)
   s=rules.plan(s,layout,lines).next
  }
  record.push([s.hp,s.enemy])
  if(s.enemy){losses[k]++;break}
  if(k===6){wins++;console.log('WIN',start,r.picked,r.learned,record);break}
  const opts=r.collect(s)
  const id=['oil','spool','incense','plate','mirror','shears','clasp','bell','flint'].find(i=>opts.includes(i))||opts[0]
  r.advance(id)
  if(k===0||k===2){
   rand()
   const books=r.study()
   const key=['patch','rich','iron','revive','kindle','twin','cleanse'].find(i=>books.includes(i))||books[0]
   r.learned.push(key)
  }
  if(k===5){rand();r.restAtShrine(r.hp<25?'歇息':'祈福')}
 }
 if(start===1)console.log(record)
}
console.log('wins',wins,'losses',losses.join(','))