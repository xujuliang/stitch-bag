// Pure turn resolver shared by the live preview and the animation timeline.
function createBattle(config){
 const boss=config.boss
 const start=()=>({hp:config.hp,enemy:boss.hp,burn:0,uses:config.flaskUses,turn:1})
 const move=s=>boss.moves[(s.turn-1)%boss.moves.length]
 const adjacent=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))===1
 function plan(s,layout,path){
  if(s.hp<=0||s.enemy<=0||!path.length||path.length>config.maxChain||new Set(path).size!==path.length||
     path.some((i,k)=>!layout[i]||(k&&!adjacent(i,path[k-1]))))throw Error('不能这样连线')
  const action=move(s),bell=action.id==='bell'
  const next={...s,turn:s.turn+1}
  let flame=0,boost=0,armor=0,added=0
  const used=[]
  for(const i of path){
   const key=layout[i],g=config.gear[key]
   used.push(i)
   if(g.damage){
    next.enemy=Math.max(0,next.enemy-g.damage-boost-(bell?g.vsBell||0:0))
    if(bell)armor+=g.guardBell||0
    if(key==='knife'||key==='coin')added+=flame
   }
   if(g.armor)armor+=g.armor+boost+(i===path.at(-1)?g.finish||0:0)
   if(g.heal&&next.uses&&next.hp<config.hp){
    next.uses--;next.hp=Math.min(config.hp,next.hp+g.heal+boost)
   }
   flame=g.ignite?g.ignite+boost:0
   boost=g.boost||0
   if(next.enemy===0)break
  }
  next.burn+=added
  const afterPlayer={...next,turn:s.turn},damage=s.enemy-next.enemy,heal=next.hp-s.hp
  const taken=next.enemy?Math.max(0,action.power-armor):0
  next.hp=Math.max(0,next.hp-taken)
  const burnDamage=next.hp?Math.min(next.enemy,next.burn):0
  if(burnDamage){next.enemy-=burnDamage;next.burn--}
  return {used,damage,heal,armor,added,afterPlayer,taken,burnDamage,next,action}
 }
 return {start,move,adjacent,plan}
}
if(typeof module!=='undefined')module.exports=createBattle

