const c=require('../data/config'),b=require('../src/battle')(c)
const pool=Object.keys(c.layout).map(Number),routes=[]
function walk(lines,n){
 if(n)routes.push(lines)
 if(n>=10)return
 const tail=lines.at(-1)
 for(let i of pool)if(!lines.flat().includes(i)){
  if(tail&&b.adjacent(i,tail.at(-1)))walk([...lines.slice(0,-1),[...tail,i]],n+1)
  if(n<10)walk([...lines,[i]],n+b.startPrice({},lines.length))
 }
}
walk([],0)
console.log('候选路线',routes.length)
let fixed=routes.filter(l=>b.cost(l)<=c.thread)
let res=fixed.map(l=>{
 let count=0
 for(let k=0;k<50;k++){
 let s=b.start(c.layout,k*39111119)
 while(s.hp&&s.enemy&&s.turn<=12)s=b.plan(s,c.layout,l).next
 if(!s.enemy)count++
 }
 return [count,l]
})
console.log(JSON.stringify(res.sort((a,b)=>b[0]-a[0]).slice(0,3)),fixed.length)
let win=0,hp=0
for(let k=0;k<50;k++){
 let s=b.start(c.layout,k*39111119)
 while(s.hp&&s.enemy&&s.turn<=12){
 let best=-Infinity,choice
 for(const l of routes){
 if(b.balance(s,l)<0)continue
 const r=b.plan(s,c.layout,l),t=r.next
 const val=(t.hp?0:-1000)+(t.enemy?0:1000)+t.hp*1.45-t.enemy+t.burn*1.8+t.bank*2
 if(val>best){best=val;choice=r}
 }
 s=choice.next
 }
 if(!s.enemy){win++;hp+=s.hp}
}
console.log('按回合选线胜场、平均剩余气血',win,hp/win)
