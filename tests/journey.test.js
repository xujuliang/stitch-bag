const assert=require('node:assert/strict')
const base=require('../data/config'),create=require('../src/road'),battle=require('../src/battle')
for(const elite of [2,5])for(const normal of [3,4]){
 const r=create(base,()=>0)
 assert.throws(()=>r.select(6))
 for(const sprite of [0,1,elite,normal,7-normal,7-elite,6]){
  r.select(sprite)
  assert.equal(r.config().boss.sprite,sprite)
  const f=r.config().boss
  const late=r.index>=4
  const expected=[
   [42,10,10,15],[60,13,10],late?[102,18,14,0,28]:[90,16,13,0,26],
   late?[78,9]:[70,8],late?[80,13,10,18]:[74,12,9,17],
   late?[98,17,13,0,27]:[88,15,11,0,25],[135,22,15,0,31,15]
  ][sprite]
  assert.deepEqual([f.hp,...f.moves.map(m=>m.power)],expected)
  if(sprite===3)assert.equal(battle(r.config()).move({turn:3}).power,late?15:14)
  if(sprite===6)break
  const before=r.coins,hard=r.config().boss.elite
  assert.equal(r.collect({hp:25,uses:1}).length,hard?4:3)
  assert.equal(r.hp,hard?29:27)
  r.advance(null)
  assert.equal(r.coins-before,10+(hard?24:12))
 }
 assert.equal(new Set(r.foes.map(f=>f.sprite)).size,7)
}
const r=create(base),l=r.layout
const rules=i=>battle({...r.config(),boss:r.foes[i]})
const hungry=rules(3)
assert.deepEqual([1,2,3].map(turn=>hungry.move({turn}).power),[8,11,14])
const lamp=rules(4),bride=rules(5)
const second=b=>b.plan(b.start(l,23),l,[[1]]).next
const lit=second(lamp),pair=second(bride)
assert.equal(lit.lit.length,4)
const cells=lit.lit.filter(i=>l[i])
assert.ok(cells.length>=2)
assert.equal(lamp.plan(lit,l,cells.slice(0,2).map(i=>[i])).hazard,2)
assert.equal(new Set(pair.pair).size,2)
assert.equal(bride.plan(pair,l,[[pair.pair[0]]]).hazard,5)
assert.equal(bride.plan(pair,l,pair.pair.map(i=>[i])).hazard,0)
console.log('Four routes, coin rewards and all three new enemies passed')
