// Each visit owns a single stock or a single well outcome.
function createVisit(run,type,random=Math.random){
 const store=type===4,gear=run.gear
 const services={
  sharpen:['磨砺',45,'本局铜钱剑伤害从 5 提升至 7。'],
  heal:['回春',25,'回复 8 气血，最多回到 32。'],
  refresh:['换货',8,'更换未售出的物品，限一次。']
 }
 const sold=new Set()
 if(gear.coin.damage>=7)sold.add('sharpen')
 const focus=run.learned.map(id=>run.books[id].school).filter(s=>s!=='通用')
 if(!focus.length)focus.push(...run.picked.map(id=>gear[id].school))
 function draw(exclude=[]){
  const pool=Object.keys(gear).filter(id=>!run.bag.includes(id)&&!Object.values(run.layout).includes(id)&&!exclude.includes(id)&&(id!=='herb'||run.picked.includes('jade')))
  const result=[]
  while(pool.length&&result.length<3){
   const match=pool.filter(id=>focus.includes(gear[id].school))
   const set=match.length&&(!store||result.length===0)?match:pool
   const pick=set[Math.floor(random()*set.length)]
   result.push(pick);pool.splice(pool.indexOf(pick),1)
  }
  return result
 }
 const stock=draw()
 if(store)stock.push('sharpen','heal','refresh')
 const prices={shears:32,mirror:36,spool:42,needle:30,plate:33,peach:35}
 function info(id){
  if(services[id])return services[id]
  const g=gear[id]
  return [g.name,prices[id]??(g.sprite!=null?36:32),g.tip]
 }
 let result=''
 function reason(id){
  if(!store||!stock.includes(id)||sold.has(id))return '已售罄'
  if(id==='refresh'&&stock.slice(0,3).every(i=>sold.has(i)))return '无货可换'
  if(id==='heal'&&run.hp===32)return '已满血'
  if(run.coins<info(id)[1])return '钱不足'
  return ''
 }
 function buy(id){
  if(reason(id))return
  const [name,cost]=info(id)
  let effect=name+'入囊'
  if(id==='sharpen'){run.sharpen();effect='铜钱剑已磨砺 · 伤害 7'}
  else if(id==='heal'){
   const gain=Math.min(8,32-run.hp);run.hp+=gain;effect='气血 +'+gain
  }else if(id==='refresh'){
   const fresh=draw(stock)
   for(let i=0;i<3;i++)if(!sold.has(stock[i])&&fresh.length)stock[i]=fresh.shift()
   effect='货郎换了一批货'
  }else if(!run.acquire(id))return
  run.coins-=cost;sold.add(id)
  return effect+'　铜钱 −'+cost
 }
 function choose(id){
  if(store||result)return
  if(id==='pass')result='掩井离去，未取一物。'
  else if(id==='pay'){
   if(run.coins<15||run.hp===32)return
   const gain=Math.min(7,32-run.hp);run.coins-=15;run.hp+=gain
   result='铜钱 −15　气血 +'+gain
  }else if(stock.includes(id)&&run.hp>5&&run.acquire(id)){
   run.hp-=5;result='取回'+gear[id].name+'　气血 −5'
  }
  return result||undefined
 }
 return {stock,info,buy,reason,choose,sold}
}
if(typeof module!=='undefined')module.exports=createVisit
