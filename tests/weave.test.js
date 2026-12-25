const assert=require('node:assert/strict')
const make=require('../src/battle'),base=require('../data/config')
const road=require('../src/road')(base)
const test=(layout,lines,bases={},other={})=>{
 const b=make({...road.config(),bases})
 return b.plan({...b.start(layout),marks:{},bank:1,...other},layout,lines)
}
const L=road.layout
assert.equal(test(L,[[1,2],[5,9]]).spent,5)
assert.equal(test(L,[[1],[2],[6]]).spent,5)
assert.throws(()=>test(L,[[1,2,6,5,9]]))
assert.throws(()=>test(L,[[1,2],[5,9]],{},{tangled:true}))
assert.equal(test(L,[[1],[2]],{},{tangled:true}).spent,4)
assert.equal(test(L,[[1,2,6,5,9]],{1:'dragon'}).refund,1)
assert.throws(()=>test(L,[[1,2,6,5,9]],{9:'dragon'}))
assert.equal(test(L,[[1,2,6]],{1:'bird',6:'tiger'}).damage,16)
assert.equal(test(L,[[6,2]],{6:'tiger'}).damage,6)
assert.equal(test(L,[[5,9]],{9:'turtle'}).armor,8)
assert.equal(test(L,[[10]],{10:'lotus'},{hp:12}).heal,7)
assert.equal(test(L,[[6]],{},{burn:1}).damage,8)
assert.equal(test({3:'coin',4:'flint'},[[3]]).damage,5)
assert.equal(test({2:'coin',3:'flint'},[[2]]).damage,6)
assert.equal(test({1:'spool',0:'knife',2:'coin'},[[0],[2]]).refund,1)
assert.equal(test({1:'spool',0:'knife',2:'coin'},[[0],[2]],{0:'dragon'},{marks:{0:'gold'}}).refund,2)
assert.equal(test({5:'mirror',4:'robe',6:'doll',9:'spool'},[[4],[6],[9]]).armor,10)
assert.equal(test({5:'thorn',4:'robe',6:'doll'},[[5]]).damage,6)
assert.equal(test({5:'thorn',0:'robe',2:'doll'},[[5]]).damage,2)
for(let n=0;n<50;n++){
 const r=require('../src/road')(base)
 const initial={...r.bases}
 assert.equal(new Set(Object.values(initial)).size,2)
 for(let k=0;k<3;k++){
  r.advance(null)
  assert.deepEqual(r.config().bases,initial)
 }
}
console.log('Weave, adjacency, placement and second line costs passed')
