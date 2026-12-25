const assert=require('node:assert/strict')
const base=require('../data/config'),make=require('../src/battle'),create=require('../src/road')
const road=create(base)
function run(items,learned=[],state={},paths=[items.map((_,i)=>i)],power=0){
 const layout=Object.fromEntries(items.map((id,i)=>[i,id]))
 const b=make({...road.config(),layout,learned,bases:{},boss:{hp:100,moves:[{id:'attack',power}]}})
 const s={...b.start(),marks:{},bank:2,...state}
 const original=JSON.stringify(s),result=b.plan(s,layout,paths)
 assert.deepEqual(result,b.plan(s,layout,paths))
 assert.equal(JSON.stringify(s),original)
 return result
}
const total=Object.keys(road.gear)
assert.equal(total.length,30)
assert.equal(Object.keys(road.books).length,12)
assert.equal(new Set([...Object.values(road.gear),...Object.values(road.books)].filter(x=>x.sprite!=null).map(x=>x.sprite)).size,27)
const flame=run(['incense','oil','char','blaze'],['kindle','cinder'],{turn:3})
assert.deepEqual([flame.added,flame.armor,flame.consumed,flame.damage,flame.burnDamage,flame.next.burn],[8,4,4,12,4,4])
assert.equal(run(['incense','blaze','char']).armor,0)
assert.equal(run(['ink','seal','peach']).damage,12)
assert.equal(run(['seal','blaze','peach','bagua'],['script','cleanse'],{marks:{1:'curse'}}).damage,30)
assert.equal(run(['ink','seal'],[],{},[[0],[1]]).damage,2)
assert.equal(run(['plate','awl'],['patch']).damage,12)
const guard=run(['plate','shell'],['patch','iron'],{},undefined,3)
assert.deepEqual([guard.next.carry,guard.reflected,guard.next.hp],[3,4,32])
assert.equal(run(['plate'],['iron']).reflected,0)
assert.equal(run(['plate'],['iron'],{carry:3},undefined,8).taken,1)
assert.equal(run(['robe','clasp','needle','clasp'],['twin'],{},[[0,1],[2,3]]).damage,21)
const bent=run(['coin','robe','thimble','clasp','seal','shears'],['turn'],{},[[0,1,5,4]])
assert.equal(bent.damage,14)
assert.equal(run(['robe','coin','seal','thimble','plate','clasp'],['turn'],{},[[0,1,5,4]]).armor,5)
assert.equal(run(['robe','coin','thimble','plate','clasp','seal','thimble'],['turn'],{},[[0,1,5,6]]).armor,7)
assert.equal(run(['jade','pin','herb'],['pact'],{hp:17}).damage,21)
const pact=run(['jade','herb'],['pact','revive'],{hp:11})
assert.deepEqual([pact.next.hp,pact.paid,pact.heal,pact.next.herbs,pact.next.saved],[18,2,9,1,true])
assert.equal(run(['jade','herb'],['revive'],{hp:2}).next.hp,0)
assert.equal(run(['jade','herb'],['revive'],{hp:11,saved:true,herbs:0}).next.hp,9)
assert.equal(run(['herb'],['pact'],{hp:20,marks:{0:'curse'}}).heal,0)
assert.equal(run(['coin'],['revive'],{hp:13},undefined,4).next.hp,14)
assert.equal(run(['coin'],['store']).next.bank,3)
const rich=run(['coin','doll'],['rich'],{marks:{0:'blood',1:'ward'}})
assert.deepEqual([rich.damage,rich.armor],[11,9])
for(let k=1;k<=100;k++){
 let seed=k
 const r=create(base,()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 for(let j=0;j<3;j++){
  const choices=r.collect({hp:15,uses:0})
  assert.equal(new Set(choices).size,j===2?4:3)
  if(!r.picked.includes('jade'))assert(!choices.includes('herb'))
  if(j>0){
   const schools=[...r.learned.map(id=>r.books[id].school),...r.picked.map(id=>r.gear[id].school)]
   assert(choices.some(id=>schools.includes(r.gear[id].school)||id==='blaze'&&schools.includes('镇邪')))
  }
  r.advance(choices[0])
  if(j!==1){
   const books=r.study()
   assert.equal(new Set(books).size,3)
   assert(!books.some(id=>r.learned.includes(id)))
   r.learned.push(books[0])
  }
 }
 assert.equal(r.learned.length,2)
}
console.log('All schools, scrolls and 100 reward sequences passed')
