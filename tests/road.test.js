const assert=require('node:assert/strict')
const base=require('../data/config'),createRoad=require('../src/road'),battle=require('../src/battle')
const a=createRoad(base,()=>0)
assert.equal(Object.keys(a.layout).length,6)
assert.equal(Object.keys(a.gear).length,30)
const got=[]
for(let k=0;k<3;k++){
 const options=a.collect({hp:19,uses:0})
 assert.equal(new Set(options).size,k===2?4:3)
 assert.equal(a.hp,k===2?23:21);assert.equal(battle(a.config()).start().uses,2)
 for(const x of options)assert(!Object.values(a.layout).includes(x))
 got.push(options[0]);a.advance(options[0])
 assert.equal(Object.keys(a.layout).length,7+k)
}
assert.equal(a.config().boss.hp,70)
assert.equal(a.foes[6].hp,135)
a.restAtShrine('歇息');assert.equal(a.hp,32)
a.restAtShrine('磨砺');assert.equal(a.gear.coin.damage,5)
const b=createRoad(base);b.restAtShrine('磨砺')
assert.equal(b.gear.coin.damage,7);assert.equal(base.gear.coin.damage,5)
b.bases={};b.advance(null);assert.equal(Object.keys(b.layout).length,6)
const child=battle(b.config())
const t=child.plan(child.start(),b.layout,[[1]]).next
assert.equal(Object.values(t.marks).filter(m=>m==='curse').length,2)
b.advance(null)
const elite=battle(b.config())
const state={...elite.start(),turn:2,marks:{}}
const tangled=elite.plan(state,b.layout,[[1,2,6]]).next
assert.equal(tangled.tangled,true)
// Isolate the tangle surcharge from the random gold refund.
tangled.marks={}
assert.equal(elite.balance(tangled,[[1]]),1)
assert.equal(elite.balance(tangled,[[1],[6]]),0)
assert.equal(elite.plan(tangled,b.layout,[[1]]).next.tangled,false)
function chain(...keys){
 const layout=Object.fromEntries(keys.map((id,i)=>[i,id]))
 return elite.plan({...elite.start(layout),marks:{}},layout,[keys.map((_,i)=>i)])
}
assert.equal(chain('oil','ember').damage,5)
assert.equal(chain('flint','knife','oil').added,6)
assert.equal(chain('robe','mirror','thorn').damage,8)
assert.equal(chain('knife','shears').damage,11)
assert.equal(chain('knife','coin','spool').next.bank,0)
assert.equal(chain('spool','knife').refund,0)
const prayer=createRoad(base);prayer.restAtShrine('祈福')
prayer.bases={}
const bb=battle(prayer.config())
assert.equal(bb.plan({...bb.start(),marks:{}},prayer.layout,[[1]]).armor,1)
console.log('Road, rewards, encounters, gear and rest passed')
