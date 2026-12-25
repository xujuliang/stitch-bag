const $=s=>document.querySelector(s),grid=$('#grid'),thread=$('#thread')
const rules=createBattle(CFG),items={},slots=[]
let state,layout,phase,selected=null,path=[],drag=null,gesture=null,preview=null,rate=1
const stats=()=>[preview?.damage||0,preview?.added||0]
const castLabel=label=>{
 $('#cast').dataset.size=Array.from(label).length
 $('#cast b').textContent=label
}
for(let i=0;i<16;i++){
 const cell=document.createElement('div')
 cell.className='slot';grid.append(cell);slots.push(cell)
}
function place(){
 slots.forEach((cell,i)=>{
  const id=layout[i]
  delete items[i];cell.replaceChildren()
  if(!id)return
  items[i]=CFG.gear[id]
  const img=new Image();img.src='assets/items/'+id+'.png';img.alt=items[i].name
  cell.append(img)
  if(id==='gourd')cell.insertAdjacentHTML('beforeend','<small class="uses"></small>')
 })
}
function intent(){
 const a=rules.move(state)
 const icon=a.id==='bell'?'M5 21L9 16Q7 5 15 6V2H18V6Q26 6 24 16L28 21ZM5 23H28V26H5ZM13 28H20Q16 34 13 28':'M1 27Q7 9 18 3L5 26ZM9 29Q15 10 26 3L14 27ZM18 29Q23 14 32 7L22 27Z'
 $('.intent').innerHTML='<svg viewBox="0 0 32 32"><path d="'+icon+'"/></svg><span>'+a.name+'</span><em>'+a.power+'</em>'
}
function vitals(s,armor=0){
 $('#hp').textContent=s.enemy+'/'+CFG.boss.hp
 $('#life').style.width=(s.enemy/CFG.boss.hp*98)+'%'
 $('#blood').textContent='气血 '+s.hp+'/'+CFG.hp
 $('.player i').style.width=s.hp/CFG.hp*98+'%'
 $('.gold').textContent='护甲 '+armor
 $('#burn').textContent=s.burn?'灼烧 '+s.burn+' 层':''
 $('.uses').textContent=s.uses+'/'+CFG.flaskUses
}
function render(){
 const prep=phase==='prep',busy=phase==='busy',last=path.at(-1)
 if(!busy)preview=path.length?rules.plan(state,layout,path):null
 $('#stage').classList.toggle('prep',prep)
 grid.classList.toggle('drawing',drag!==null&&!prep)
 slots.forEach((el,i)=>{
  el.classList.toggle('active',i===selected||path.includes(i))
  el.classList.toggle('next',!!items[i]&&!busy&&path.length>0&&path.length<CFG.maxChain&&!path.includes(i)&&rules.adjacent(i,last))
  el.classList.remove('lit')
 })
 $('#encounter').textContent='荒山古祠'
 $('#round').textContent=prep?'战前布阵':'第 '+state.turn+' 回合'
 $('#cast').disabled=busy||(!prep&&!path.length)
 $('#cast').className=$('#cast').disabled?'':'ready'
 $('.player small').textContent=prep?'开战后阵型锁定':busy?'交锋中':'本回合可出手一次'
 if(prep){
  $('#count').textContent='每回合最多 '+CFG.maxChain+' 连';$('#damage').textContent='移动';$('#fire').textContent='换位'
  $('#guide').textContent=selected===null?'拖动物品调整位置，或点两格交换。悬停可查看效果。':'点另一格移动或交换，再点原格取消。'
  castLabel('开战')
 }else{
  $('#count').textContent=path.length+'/'+CFG.maxChain
  $('#damage').textContent='伤害 '+stats()[0]
  $('#fire').textContent='灼烧 '+stats()[1]
  castLabel(busy?'收线':drag!==null?'松手出招':path.length?'出招':'请连线')
  $('#guide').textContent=preview?['护甲 +'+preview.armor,'回复 +'+preview.heal,preview.afterPlayer.enemy===0?'可直接击败':preview.next.hp===0?'此招将败':preview.next.enemy===0?'灼烧可击败':'预计承伤 '+preview.taken].join('　·　'):'拖过相邻物品，最多四连。点选也可连线，右键取消。'
 }
}
function note(msg){
 const line=document.createElement('p');line.textContent=msg;$('#log').prepend(line)
}
function clearLine(){
 drag=gesture=selected=null;path=[];silk.clear();$('#info').hidden=true
}
function start(keep){
 closeMenu()
 playScene.cue('',null)
 for(const a of $('#stage').getAnimations({subtree:true}))a.cancel()
 clearLine();phase='prep';state=rules.start()
 if(!keep)layout={...CFG.layout}
 $('#result').hidden=true;$('#log').replaceChildren()
 place();vitals(state);intent();render()
}
function popup(text,player=false){
 const el=$('#hit')
 el.textContent=text;el.style.left=player?'15%':'30%';el.style.top=player?'72%':'28%'
 el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0,transform:'translateY(-5cqw)'}],750/rate)
}
function finish(){
 const r=preview
 const log='第 '+state.turn+' 回合　'+r.used.map(i=>items[i].name).join(' → ')+'。直伤 '+r.damage+'，护甲 '+r.armor+'，回复 '+r.heal+'。'+(r.afterPlayer.enemy?r.action.name+' 承伤 '+r.taken+'，灼烧伤害 '+r.burnDamage+'。':'山君未能出手。')
 note(log);state=r.next;vitals(state)
 clearLine()
 if(!state.hp||!state.enemy){
  phase='end';$('#result').hidden=false
  $('#result h2').textContent=state.hp?'山君伏诛':'红线已断'
  $('#result p').textContent='历经 '+(state.turn-1)+' 回合　·　'+(state.hp?'余下气血 '+state.hp:'山君剩余气血 '+state.enemy)
  return
 }
 phase='turn';intent();render()
}
function respond(){
 const r=preview
 if(!r.afterPlayer.enemy){finish();return}
 castLabel(r.action.name)
 playScene.cue(r.action.id,done=>{
  if(done){
   if(r.burnDamage){
    vitals(r.next);popup('灼 −'+r.burnDamage);castLabel('灼烧')
    playScene.cue('guard',end=>{if(end)finish()})
   }else finish()
   return
  }
  vitals({...r.afterPlayer,hp:r.next.hp})
  popup(r.taken?'−'+r.taken:'格挡',true)
  for(const el of document.querySelectorAll('.scene,.player,.monster,#foreground')){
   el.animate([0,1,-.72,.45,-.2,0].map(i=>({transform:'translateY('+i*(r.action.id==='bell'?.13:.53)+'cqw)'})),286/rate)
  }
 })
}
function cast(){
 if(drag!==null||playScene.paused)return
 if(phase==='prep'){
  clearLine();phase='turn';note('入祠。山君将轮流施放踏祟与引魂铃。');render();return
 }
 if(phase!=='turn'||!preview)return
 phase='busy';$('#info').hidden=true;path=preview.used;render()
 silk.start(()=>{
  const r=preview
  vitals(r.afterPlayer,r.armor)
  castLabel(r.damage?'出招':'护身')
  popup(r.damage?'−'+r.damage:r.heal?'+'+r.heal:'护身',!r.damage)
  playScene.cue(r.damage?'hit':'guard',done=>{if(done)respond()})
 })
}
function at(e){
 const r=grid.getBoundingClientRect(),x=(e.clientX-r.left)*4/r.width,y=(e.clientY-r.top)*4/r.height
 return x>=0&&x<4&&y>=0&&y<4?Math.floor(x)+4*Math.floor(y):-1
}
function hint(i){
 const el=$('#info')
 el.hidden=!items[i]||drag!==null||phase==='busy'||phase==='end'||playScene.paused
 if(!el.hidden)el.textContent=items[i].name+'　·　'+items[i].tip
}
function pick(i){
 const j=path.at(-1)
 if(i===j||i===path.at(-2)){
  silk.mark(path.pop(),'undo')
 }else if(items[i]&&path.length<CFG.maxChain&&!path.includes(i)&&(!path.length||rules.adjacent(i,j))){
  path.push(i);silk.mark(i,'add')
 }else return
 render()
}
function cancel(){
 if(phase==='busy'||phase==='end')return
 clearLine();render()
}
function move(e){
 const i=at(e)
 if(drag===null){hint(i);return}
 if(e.pointerId!==drag)return
 const g=gesture,r=$('#stage').getBoundingClientRect()
 if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<6&&i===g.from)return
 if(!g.moved&&phase==='turn'){path=[];pick(g.from)}
 g.moved=true
 if(phase==='prep'){
  selected=g.from
  const img=slots[g.from].querySelector('img')
  img.style.transform='translate('+(e.clientX-g.x)+'px,'+(e.clientY-g.y)+'px)'
  slots.forEach((s,k)=>s.classList.toggle('drop',k===i));return
 }
 const dx=e.clientX-g.x,dy=e.clientY-g.y,n=Math.ceil(Math.hypot(dx,dy)/(r.width*.027))
 for(let k=1;k<=n;k++){
  const j=at({clientX:g.x+dx*k/n,clientY:g.y+dy*k/n})
  if(j!==path.at(-1))pick(j)
 }
 g.x=e.clientX;g.y=e.clientY
 silk.pointer([(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height],dx,dy)
 castLabel(i<0?'松开取消':path.length===4?'四连·出招':'松手出招')
}
function stopDrag(){
 if(phase==='prep'){
  slots.forEach(s=>s.classList.remove('drop','moving'))
  const img=slots[gesture.from].querySelector('img')
  if(img)img.style.transform=''
 }
 drag=null;gesture=null;silk.pointer(null);grid.classList.remove('drawing')
}
grid.onpointerdown=e=>{
 const i=at(e)
 if(e.button!==0||drag!==null||playScene.paused||!['prep','turn'].includes(phase))return
 if(!items[i]){
  if(phase==='prep'&&selected!==null&&i>=0){layout[i]=layout[selected];delete layout[selected];selected=null;place();vitals(state);render()}
  return
 }
 grid.setPointerCapture(e.pointerId);drag=e.pointerId;gesture={from:i,x:e.clientX,y:e.clientY,moved:false}
 if(phase==='prep')slots[i].classList.add('moving')
 $('#info').hidden=true
}
grid.onpointermove=move
grid.onpointerleave=()=>hint(-1)
grid.onpointerup=e=>{
 if(e.pointerId!==drag)return
 move(e)
 const {from,moved}=gesture,i=at(e)
 stopDrag()
 if(i<0){cancel();return}
 if(phase==='prep'){
  if(!moved&&selected===null)selected=from
  else{
   const source=moved?from:selected
   const tmp=layout[i];layout[i]=layout[source]
   if(tmp)layout[source]=tmp;else delete layout[source]
   selected=null;place();vitals(state)
  }
  render()
 }else if(!moved)pick(i)
 else cast()
}
grid.onpointercancel=grid.onlostpointercapture=e=>{if(e.pointerId===drag){stopDrag();cancel()}}
grid.oncontextmenu=e=>{e.preventDefault();if(drag!==null)stopDrag();cancel()}
function closeMenu(){
 $('#options').hidden=true;playScene.pause(false)
}
function menu(history){
 if(drag!==null){stopDrag();cancel()}
 if(!$('#options').hidden&&$('#history').hidden===!history){closeMenu();return}
 hint(-1);$('#options').hidden=false;$('#history').hidden=!history;$('#help').hidden=history
 playScene.pause(true)
}
$('#book').onclick=$('#report').onclick=()=>menu(true)
$('#settings').onclick=()=>menu(false)
$('#close').onclick=closeMenu
$('#again').onclick=$('#restart').onclick=()=>start(true)
$('#speed').onclick=()=>{rate=rate===1?2:1;playScene.speed(rate);$('#speed').textContent='动画 ×'+rate}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.body.requestFullscreen()
$('#cast').onclick=cast
document.onkeydown=e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){
  if(!$('#options').hidden)closeMenu()
  else {if(drag!==null)stopDrag();cancel()}
 }
 if(e.key.toLowerCase()==='l')menu(false)
 if(e.key.toLowerCase()==='f')$('#full').click()
}
start(false)

