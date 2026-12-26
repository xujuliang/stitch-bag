// The adventure owns permanent changes. Battles receive a fresh turn state.
function createRoad(base,random=Math.random){
 const initial={1:'coin',2:'seal',5:'robe',6:'knife',9:'doll',10:'gourd'}
 const gear={...base.gear,
  oil:{name:'灯油',tip:'施加 2 层灼烧。已有灼烧时改为 4 层。'},
  ember:{name:'火折子',damage:3,tip:'造成 3 点伤害，额外引爆当前灼烧层数的伤害，不消耗层数。'},
  mirror:{name:'护心镜',armor:3,tip:'获得 3 点护甲，已有护甲时额外获得 1 点。相邻防具护甲 +1，每回合限两件。'},
  thorn:{name:'铁蒺藜',damage:2,tip:'造成 2 点伤害，再加当前护甲的一半，向下取整，最多加 8。每件相邻防具再加 2 伤。'},
  shears:{name:'剪刀',damage:3,tip:'造成 3 点伤害，作为本线末件额外造成 4 点。'},
  spool:{name:'线轴',armor:1,tip:'获得 1 点护甲。从相邻物品起针返 1 针，每回合一次。'}
 }
 const catalog=[
  ['incense','燃魂香','焚祟','施加 2 层灼烧，起针时多 1 层。'],
  ['char','焦骨','焚祟','每 2 层灼烧获得 1 护甲，最多 4 点。',{defense:true}],
  ['blaze','赤焰符','焚祟','消耗至多 4 层灼烧，每层造成 3 点伤害。',{spell:true,attack:true}],
  ['ink','朱砂','镇邪','同线紧接的符咒主效果 +3。'],
  ['peach','桃木剑','镇邪','造成 4 伤害，本线此前每张符咒再加 3。',{damage:4}],
  ['bagua','八卦镜','镇邪','造成 3 伤害，本回合此前每次解咒再加 4，最多两次。',{damage:3}],
  ['shell','龟甲','护身','回合结束时，保留至多 3 点未用护甲到下一回合。',{defense:true}],
  ['plate','铜甲片','护身','获得 2 护甲，起针时再加 2。',{armor:2}],
  ['awl','破阵锥','护身','消耗至多 6 护甲，每点造成 2 伤害。',{attack:true}],
  ['needle','银针','针法','造成 3 伤害，作为第二线起点时再加 4。',{damage:3}],
  ['thimble','顶针','针法','本线到此每次转折获得 2 护甲，最多 4 点。',{defense:true}],
  ['clasp','鸳鸯扣','针法','首线造成 2 伤害，后续线造成 7 伤害。',{damage:2}],
  ['jade','血玉','血契','先献 2 气血，再造成 8 伤害。气血不足会身亡。',{damage:8}],
  ['pin','人骨簪','血契','造成 4 伤害，低于半血再加 5。',{damage:4}],
  ['herb','还魂草','血契','本回合已献血时回复 4 气血，每场最多两次。',{heal:4}]
 ]
 catalog.forEach(([id,name,school,tip,data],sprite)=>gear[id]={name,school,tip,sprite,...data})
 const paths={焚祟:['oil','ember','flint','knife'],镇邪:['seal','bell'],护身:['robe','mirror','thorn','doll'],针法:['shears','spool','moth'],血契:['gourd']}
 for(const [school,ids] of Object.entries(paths))for(const id of ids)gear[id]={...gear[id],school}
 gear.seal.spell=true
 const books={}
 ;[
  ['kindle','引火诀','焚祟','每回合首次施加灼烧时，多加 1 层。'],
  ['cinder','余烬生花','焚祟','每逢第 3、6、9…回合，结算灼烧后不减层。'],
  ['cleanse','断煞纹','镇邪','每回合首次解咒，额外造成 5 伤害。'],
  ['script','朱书镇魂','镇邪','同线连续触发两张符咒，额外造成 6 伤害，每回合一次。'],
  ['patch','百衲衣','护身','每回合首件防具额外获得 2 护甲。'],
  ['iron','铁树开花','护身','完全格挡一次有伤害的攻击，反弹 4 伤害。'],
  ['twin','双蝶穿花','针法','完成两条至少含两件物品的红线，造成 5 伤害，每回合一次。'],
  ['turn','回锋针','针法','每回合首次在同一条线上转折两次，造成 4 伤害。'],
  ['pact','血线缠身','血契','每回合首次主动献血时，额外造成 4 伤害。'],
  ['revive','残命续魂','血契','首次降至 1～9 气血时回复 5，每场一次。无法抵挡致命伤。'],
  ['store','藏针法','通用','储存上限从 2 针提高到 3 针。'],
  ['rich','锦上添花','通用','血纹伤害和护纹护甲各增加 2 点。']
 ].forEach(([id,name,school,tip],i)=>books[id]={name,school,tip,sprite:i+15})
 const hit=(name,power,id='attack')=>({name,power,id})
 const enemies=[
  {name:'游魂',hp:42,moves:[hit('阴风',10),hit('阴风',10),hit('索命',15)]},
  {name:'纸扎童子',hp:60,moves:[hit('纸刃',13),hit('招魂',10,'bell')]},
  {name:'缝尸婆',hp:90,moves:[hit('挥剪',16),{...hit('缠线',13),tangle:true},hit('蓄势',0,'charge'),hit('穿心',26,'heavy')]},
  {name:'饿鬼',hp:70,growth:3,moves:[hit('吞食',8)]},
  {name:'提灯寻人',hp:74,moves:[hit('探路',12),{...hit('照魂',9),light:true},hit('灯灭',17)]},
  {name:'纸嫁娘',hp:88,moves:[hit('红盖头',15),{...hit('牵姻缘',11),pair:true},hit('蓄势',0,'charge'),hit('迎亲',25,'heavy')]},
  {...base.boss}
 ]
 const tips=['阴风两次后索命。绣衣与纸人收针可护身。','招魂咒住两件物品，在它前面接黄符可解咒。','缠线使下回合首次起针多耗 1 点。蓄势后穿心。','','照魂标记一行或一列。每触发一件被照物品，先失去 1 气血。','牵姻缘以黑线系住两物，只用其中一件时额外失去 5 气血。','引魂铃带来两道咒。留意蓄势后的鹿角冲撞。']
 enemies.forEach((f,i)=>Object.assign(f,{sprite:i,tip:tips[i],elite:i===2||i===5}))
 // Keep the move flags when applying the later encounter's stats.
 const late={
  2:{hp:102,power:[18,14,0,28]},
  3:{hp:78,power:[9],growth:3},
  4:{hp:80,power:[13,10,18]},
  5:{hp:98,power:[17,13,0,27]}
 }
 function foeAt(sprite,index){
  const f=enemies[sprite],variant=index>=4&&late[sprite]
  const tuned=variant?{...f,hp:variant.hp,moves:f.moves.map((m,j)=>({...m,power:variant.power[j]}))}:{...f}
  if(f.growth){
   tuned.growth=variant?variant.growth:f.growth
   tuned.tip='每次攻击后，吞食伤害永久增加 '+tuned.growth+' 点。'
  }
  return tuned
 }
 const foes=enemies.map((f,i)=>foeAt(i,i))
 const bases={},squares=Array.from({length:16},(_,i)=>i)
 const types=['bird','turtle','tiger','dragon','lotus']
 const pick=arr=>arr.splice(Math.floor(random()*arr.length),1)[0]
 for(let k=0;k<2;k++)bases[pick(squares)]=pick(types)
 const run={trail:[0],rerolls:2,coins:15,gain:0,books,learned:[],bases,index:0,hp:base.hp,layout:initial,bag:[],turns:0,gear,foes,bonus:0,rest:'',picked:[]}
 function config(){return {...base,layout:initial,gear,bases:run.bases,boss:foes[run.index],learned:[...run.learned],bonus:run.bonus}}
 let pending=null
 function collect(state){
  const elite=foes[run.index].elite
  run.hp=Math.min(base.hp,state.hp+(elite?base.recovery.elite:base.recovery.battle))
  run.gain=(elite?24:12)+Math.floor(random()*7)
  run.coins+=run.gain
  pending=loot([])
  return pending
 }
 function reroll(){
  if(!pending||!run.rerolls)return null
  run.rerolls--
  pending=loot(pending)
  return pending
 }
 function loot(previous){
  const held=[...Object.values(initial),...run.bag]
  const eligible=Object.keys(gear).filter(id=>!held.includes(id)&&(id!=='herb'||held.includes('jade')))
  const elite=foes[run.index].elite,count=elite?4:3
  const options=eligible.filter(id=>!previous.includes(id))
  const repeats=eligible.filter(id=>previous.includes(id))
  while(options.length<count&&repeats.length)options.push(pick(repeats))
  const focus=run.learned.map(id=>books[id].school).filter(x=>x!=='通用')
  const owned=run.picked.map(id=>gear[id].school)
  const related=school=>options.filter(id=>school.includes(gear[id].school)||(id==='blaze'&&school.includes('镇邪')))
  const preferred=related(focus)
  const main=preferred.length?preferred:related(owned.length?owned:['护身','镇邪'])
  if(!elite)return offer(options,run.index?main:[],count)
  const totals={}
  for(const id of held){
   const school=gear[id].school
   if(school&&school!=='通用')totals[school]=(totals[school]||0)+1
  }
  const max=Math.max(...Object.values(totals))
  const dominant=options.filter(id=>totals[gear[id].school]===max)
  // Reserve the sole dominant candidate if another scroll match exists.
  const first=dominant.length===1?main.filter(id=>id!==dominant[0]):main
  return offer(options,first.length?first:main,count,dominant)
 }
 function offer(pool,matching,count,secondary=[]){
  const choices=[]
  if(matching.length)choices.push(pool.splice(pool.indexOf(pick(matching)),1)[0])
  const extra=secondary.filter(id=>pool.includes(id))
  if(extra.length)choices.push(pool.splice(pool.indexOf(pick(extra)),1)[0])
  while(choices.length<count)choices.push(pick(pool))
  const result=[]
  while(choices.length)result.push(pick(choices))
  return result
 }
 function study(){
  const pool=Object.keys(books).filter(id=>!run.learned.includes(id))
  const have=id=>run.picked.includes(id)
  const viable=pool.filter(id=>{
   if(id==='pact')return have('jade')
   if(id==='script')return have('blaze')
   if(id==='kindle'||id==='cinder')return ['flint','oil','incense'].some(have)
   return true
  })
  const focus=run.picked.map(id=>gear[id].school)
  const related=viable.filter(id=>focus.includes(books[id].school))
  return offer(viable,related.length?related:viable.filter(id=>['patch','iron','twin','turn','cleanse'].includes(id)),3)
 }
 // Branches change encounter order without skipping enemies.
 function select(sprite){
  const i=run.index,j=foes.findIndex(f=>f.sprite===sprite)
  if(j!==i&&!((i===2&&j===5)||(i===3&&j===4)))throw Error('该路线不可达')
  if(j===i)return
  foes[j]=foeAt(foes[i].sprite,j)
  foes[i]=foeAt(sprite,i)
 }
 function acquire(id){
  if(!gear[id]||Object.values(initial).includes(id)||run.bag.includes(id))return false
  const open=Array.from({length:16},(_,i)=>i).filter(i=>!initial[i])
  const weight=i=>[i-4,i+4,i%4?i-1:-1,i%4<3?i+1:-1].filter(k=>initial[k]).length
  if(!open.length)run.bag.push(id)
  else initial[open.sort((a,b)=>weight(b)-weight(a))[0]]=id
  run.picked.push(id)
  return true
 }
 function advance(id){
  pending=null
  if(!id)run.coins+=10
  else acquire(id)
  run.index++
 }
 function rest(kind){
  if(run.rest)return
  run.rest=kind
  if(kind==='歇息')run.hp=Math.min(base.hp,run.hp+base.recovery.shrine)
  if(kind==='磨砺')sharpen()
  if(kind==='祈福')run.bonus=1
 }
 function sharpen(){gear.coin={...gear.coin,damage:7,tip:'已磨砺，造成 7 点伤害。'}}
 return Object.assign(run,{foeAt,sharpen,acquire,select,config,collect,reroll,study,advance,restAtShrine:rest})
}
if(typeof module!=='undefined')module.exports=createRoad
