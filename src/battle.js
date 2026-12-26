// Pure turn resolver shared by the live preview and the animation timeline.
function createBattle(config){
 const boss=config.boss,known=new Set(config.learned)
 const has=id=>known.has(id)
 const reserve=config.reserve+Number(has('store'))
 const defense=id=>config.gear[id]?.armor||config.gear[id]?.defense
 const start=(layout=config.layout,seed=Math.random()*4294967296>>>0)=>deal({seed,bank:0,carry:0,herbs:2,saved:false,hp:config.hp,enemy:boss.hp,burn:0,uses:config.flaskUses,turn:1},layout)
 function move(s){
  const action=boss.moves[(s.turn-1)%boss.moves.length]
  return boss.growth?{...action,power:action.power+boss.growth*(s.turn-1)}:action
 }
 const adjacent=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))===1
 const startPrice=(s,n)=>n===1?1:config.startCost+(!n&&s.tangled?1:0)
 const cost=(lines,s={})=>lines.reduce((total,line,n)=>total+startPrice(s,n)+line.length-1,0)
 const weapon=id=>['knife','coin','shears','peach','awl','needle','pin'].includes(id)
 const near=(layout,i)=>[i-4,i+4,i%4?i-1:-1,i%4<3?i+1:-1].map(j=>layout[j]).filter(Boolean)
 function links(layout,i){
  const id=layout[i],g=config.gear[id],neighbors=near(layout,i)
  const base=config.bases?.[i]
  const enabled=!!g&&({bird:!!(g.damage||g.attack),turtle:!!defense(id),tiger:weapon(id),dragon:true,lotus:!!g.heal})[base]
  return {base:enabled?base:null,flint:weapon(id)&&neighbors.includes('flint'),
   mirror:!!defense(id)&&neighbors.includes('mirror'),spool:neighbors.includes('spool'),
   thorn:id==='thorn'?neighbors.filter(defense).length:0}
 }
 // Deal once per turn. Replanning consumes no randomness.
 function deal(s,layout,previous=[]){
  const pool=Object.keys(layout).map(Number), marks={}
  function draw(key,filter=()=>true){
   const choices=pool.filter(filter)
   if(!choices.length)return false
   s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
   const i=choices[Math.floor(s.seed/4294967296*choices.length)]
   pool.splice(pool.indexOf(i),1);marks[i]=key
   return true
  }
  if(move(s).id==='bell'){
   const near=i=>pool.some(j=>layout[j]==='seal'&&adjacent(i,j))
   draw('curse',near)||draw('curse')
   if(move(s).curses!==1)draw('curse',i=>previous.includes(i)&&layout[i]!=='seal')||draw('curse',i=>layout[i]!=='seal')
  }
  for(const key of ['blood','ward'])draw(key,i=>!previous.includes(i))||draw(key)
  draw('gold')
  const action=move(s),occupied=Object.keys(layout).map(Number)
  const pair=[],lit=[]
  function choose(arr){s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return arr[Math.floor(s.seed/4294967296*arr.length)]}
  if(action.pair&&occupied.length>=2){
   pair.push(choose(occupied));pair.push(choose(occupied.filter(i=>i!==pair[0])))
  }
  if(action.light){
   const bands=Array.from({length:8},(_,k)=>Array.from({length:4},(_,n)=>k<4?k*4+n:k-4+4*n))
   const count=row=>row.filter(i=>layout[i]).length
   const many=bands.filter(row=>count(row)>=2)
   lit.push(...choose(many.length?many:bands.filter(count)))
  }
  return {...s,marks,pair,lit}
 }
 const budget=s=>config.thread+s.bank
 function balance(s,lines,layout=config.layout){
  let n=budget(s),spooled=false,returned=0
  function give(){if(returned<2){n++;returned++}}
  for(const [index,line] of lines.entries())for(const [k,i] of line.entries()){
   n-=k?1:startPrice(s,index)
   if(n<0)return n
   if(s.marks[i]==='gold')give()
   if(k===0){
    if(config.bases?.[i]==='dragon')give()
    if(!spooled&&near(layout,i).includes('spool')){give();spooled=true}
   }
  }
  return n
 }
 function plan(s,layout,lines){
  if(!Array.isArray(lines)||!lines.length||lines.some(line=>!Array.isArray(line)||!line.length))throw Error('红线不能为空')
  const all=lines.flat()
  if(s.hp<=0||s.enemy<=0||balance(s,lines,layout)<0||new Set(all).size!==all.length||
     lines.some(line=>line.some((i,k)=>!Number.isInteger(i)||i<0||i>=16||!layout[i]||(k&&!adjacent(i,line[k-1])))))throw Error('不能这样连线')
  const action=move(s),bell=action.id==='bell'
  const next={...s,turn:s.turn+1,tangled:!!action.tangle}
  const used=[],resolved=[],triggers=[]
  let armor=(config.bonus||0)+s.carry,added=0,consumed=0,heal=0,curse=0,purified=0,mirrors=0
  let hazard=0,paid=0,pierced=0,longLines=0,saveArmor=false
  const activeBurn=()=>s.burn+added-consumed
  function proc(id){
   if(!has(id)||triggers.includes(id))return false
   triggers.push(id);return true
  }
  function hurt(n){next.enemy=Math.max(0,next.enemy-n)}
  function restore(n){
   const amount=Math.min(config.hp-next.hp,n)
   next.hp+=amount;heal+=amount
  }
  function lose(n){
   next.hp=Math.max(0,next.hp-n)
   if(n&&next.hp>0&&next.hp<10&&!next.saved&&proc('revive')){
    next.saved=true;restore(5)
   }
  }
  function ignite(n){if(n>0)added+=n+Number(proc('kindle'))}
  for(const [lineNo,path] of lines.entries()){
   let flame=0,boost=0,clean=false,ink=0,spells=0,priorSpell=false,bends=0
   const current=[]
   resolved.push(current)
   for(const [k,i] of path.entries()){
    const key=layout[i],g=config.gear[key],mark=s.marks[i],link=links(layout,i)
    const first=k===0,last=k===path.length-1
    if(k>=2&&i-path[k-1]!==path[k-1]-path[k-2])bends++
    used.push(i);current.push(i)
    if(s.lit?.includes(i)){hazard++;lose(1);if(!next.hp)break}
    if(mark==='curse'){
     if(clean){purified++;if(proc('cleanse'))hurt(5)}
     else{curse+=Math.min(next.hp,3);lose(3)}
    }
    if(!next.hp||!next.enemy)break
    if(key==='jade'){
     paid=Math.min(2,next.hp);lose(2)
     if(!next.hp)break
     if(proc('pact'))hurt(4)
    }
    if(mark==='ward'||mark==='blood'){
     const rich=has('rich')?2:0
     proc('rich')
     if(mark==='ward')armor+=3+rich
     else hurt(4+rich)
    }
    if(!next.enemy)break
    if(link.mirror&&mirrors++<2)armor++
    if(link.base==='turtle')armor++
    if(defense(key)&&proc('patch'))armor+=2
    if(g.spell)boost+=ink
    if(key==='oil')ignite((activeBurn()?4:2)+boost)
    if(key==='incense')ignite(2+Number(first)+boost)
    if(key==='shell')saveArmor=true
    if(key==='mirror'&&armor)armor++
    if(key==='plate'&&first)armor+=2
    if(key==='char')armor+=Math.min(4,Math.floor(activeBurn()/2))+boost
    if(key==='thimble')armor+=Math.min(4,bends*2)+boost
    if(g.damage||g.attack){
     let damage=(g.damage||0)+boost+(bell?g.vsBell||0:0)
     damage+=(link.base==='bird'?2:link.base==='tiger'&&last?3:0)+Number(link.flint)+link.thorn*2
     switch(key){
      case 'knife':if(activeBurn())damage+=4;break
      case 'ember':damage+=activeBurn();break
      case 'thorn':damage+=Math.min(8,Math.floor(armor/2));break
      case 'shears':if(last)damage+=4;break
      case 'blaze':consumed=Math.min(4,activeBurn());damage+=3*consumed;break
      case 'peach':damage+=3*spells;break
      case 'bagua':damage+=Math.min(2,purified)*4;break
      case 'awl':pierced=Math.min(6,armor);armor-=pierced;damage+=2*pierced;break
      case 'needle':if(lineNo===1&&first)damage+=4;break
      case 'clasp':if(lineNo>0)damage+=5;break
      case 'pin':if(next.hp<config.hp/2)damage+=5;break
     }
     hurt(damage)
     if(bell)armor+=g.guardBell||0
     if(key==='knife'||key==='coin')ignite(flame)
    }
    if(g.armor)armor+=g.armor+boost+(last?g.finish||0:0)
    if(g.heal&&(key==='gourd'||next.hp<config.hp)){
     const counter=key==='herb'?'herbs':'uses'
     if(next[counter]&&(key!=='herb'||paid)){
      next[counter]--;restore(g.heal+boost+(link.base==='lotus'?2:0))
     }
    }
    if(g.spell){
     spells++
     if(priorSpell&&proc('script'))hurt(6)
    }
    priorSpell=!!g.spell
    if(bends>=2&&proc('turn'))hurt(4)
    if(last&&k>=1&&++longLines===2&&proc('twin'))hurt(5)
    if(!next.enemy)break
    flame=g.ignite?g.ignite+boost:0
    boost=g.boost||0
    clean=key==='seal'
    ink=key==='ink'?3:0
   }
   if(!next.enemy||!next.hp)break
  }
  if(next.enemy&&next.hp&&s.pair?.filter(i=>used.includes(i)).length===1){
   hazard+=5;lose(5)
  }
  next.burn=activeBurn()
  const afterPlayer={...next,turn:s.turn},damage=s.enemy-next.enemy
  const taken=next.enemy&&next.hp?Math.max(0,action.power-armor):0
  lose(taken)
  const reflected=next.enemy&&next.hp&&action.power>0&&!taken&&proc('iron')?Math.min(4,next.enemy):0
  hurt(reflected)
  next.carry=saveArmor?Math.min(3,Math.max(0,armor-action.power)):0
  const burnDamage=next.hp?Math.min(next.enemy,next.burn):0
  if(burnDamage){
   hurt(burnDamage)
   if(s.turn%3!==0||!proc('cinder'))next.burn--
  }
  const spent=cost(resolved,s),left=balance(s,resolved,layout),refund=left+spent-budget(s)
  next.bank=Math.min(reserve,left)
  if(next.bank>config.reserve)proc('store')
  return {hazard,spent,curse,purified,refund,resolved,used,damage,heal,armor,added,consumed,paid,pierced,reflected,triggers,afterPlayer,taken,burnDamage,next:deal(next,layout,used),action}
 }
 return {reserve,links,startPrice,start,move,adjacent,cost,plan,budget,balance}
}
if(typeof module!=='undefined')module.exports=createBattle
