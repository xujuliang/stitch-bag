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
let wins=0
for(let start=1;start<=50;start++){
 let seed=start
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=create(base,rand),layout=r.layout,record=[]
 for(let k=0;k<4;k++){
  const rules=battle(r.config())
  rand();rand()
  let s={...rules.start(layout,rand()*4294967296>>>0),hp:r.hp,uses:r.uses}
  while(s.hp&&s.enemy&&s.turn<16){
   const lines=pick(s,rules,layout)
   s=rules.plan(s,layout,lines).next
  }
  record.push([s.hp,s.enemy])
  if(s.enemy)break
  if(k===3){wins++;console.log('WIN',start,r.picked,r.learned,record);break}
  const opts=r.collect(s)
  const id=['oil','spool','incense','plate','mirror','shears','clasp','bell','flint'].find(i=>opts.includes(i))||opts[0]
  r.advance(id)
  if(k!==1){
   rand()
   const books=r.study()
   const key=['patch','rich','iron','revive','kindle','twin','cleanse'].find(i=>books.includes(i))||books[0]
   r.learned.push(key)
  }
  if(k===2){rand();r.restAtShrine(r.hp<25?'歇息':'祈福')}
 }
 if(start===1)console.log(record)
}
console.log('wins',wins)