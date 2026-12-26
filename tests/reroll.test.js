const assert=require('node:assert/strict')
const cfg=require('../data/config'),create=require('../src/road')
for(let seed=1;seed<=100;seed++){
 let n=seed
 const r=create(cfg,()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296))
 assert.equal(r.reroll(),null)
 r.learned.push('kindle')
 r.bag.push('plate')
 for(let k=0;k<6;k++){
  const elite=k===2||k===5
  let opts=r.collect({hp:16})
  const resources=[r.index,r.coins,r.hp]
  if(elite){
   assert.ok(opts.some(i=>r.gear[i].school==='焚祟'))
   assert.ok(opts.some(i=>r.gear[i].school==='护身'))
   const next=r.reroll()
   assert.equal(next.length,4)
   assert.equal(new Set([...opts,...next]).size,8)
   assert.ok(!next.includes('plate'))
   assert.deepEqual([r.index,r.coins,r.hp],resources)
   opts=next
  }
  r.advance(null)
  assert.equal(r.reroll(),null)
 }
 assert.equal(r.rerolls,0)
}
const r=create(cfg)
const a=r.collect({hp:24}),b=r.reroll(),c=r.reroll()
assert.equal(new Set([...a,...b]).size,6)
assert.equal(new Set([...b,...c]).size,6)
assert.equal(r.reroll(),null)
assert.equal(create(cfg).rerolls,2)
console.log('Normal and elite rerolls, targeting and reset passed')
