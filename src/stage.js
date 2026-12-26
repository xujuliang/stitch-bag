const $=s=>document.querySelector(s),grid=$('#grid'),thread=$('#thread')
const items={},slots=[]
let state,layout,phase,selected=null,lines=[],fresh=false,path=[],drag=null,gesture=null,preview=null,rate=1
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
  delete items[i];cell.replaceChildren();embroidery(cell,i)
  if(!id)return
  items[i]=road.gear[id]
  cell.append(iconFor(id))
  if(id==='herb')cell.insertAdjacentHTML('beforeend','<small class="uses herbs"></small>')
  if(id==='gourd')cell.insertAdjacentHTML('beforeend','<small class="uses"></small>')
 })
}
const marks={
 gold:['金','返还 1 点针线'],blood:['血','额外伤害 4'],
 ward:['护','额外护甲 3'],curse:['咒','先扣 3 气血，前接黄符免扣']
}
function intent(){
 const a=rules.move(state),upcoming=rules.move({...state,turn:state.turn+1})
 $('#omen').textContent=phase==='prep'?'':({
  attack:'踏祟伤身 · 下回合引魂铃 '+upcoming.power,bell:'咒物先扣 3 血 · 前接黄符可解',
  charge:'本回合不攻击 · 下回合冲撞 '+upcoming.power,heavy:'重击将至 · 下回合引魂铃 '+upcoming.power
 })[a.id]
 if(foe.sprite!==6)$('#omen').textContent=(state.tangled?'缠线 · 首针 3 点':a.tangle?'下回合首针 3 点':a.id==='bell'?'两道咒 · 前接黄符解咒':'下回合 '+upcoming.name+' '+(upcoming.power||''))
 if(a.light)$('#omen').textContent='照亮一行或一列 · 每件扣 1 血'
 if(a.pair)$('#omen').textContent='黑线两端只用一件 · 扣 5 血'
 if(foe.growth)$('#omen').textContent='每击 +'+foe.growth+' · 下回合吞食 '+upcoming.power
 $('.intent').classList.toggle('heavy',a.id==='heavy')
 const icon=a.id==='bell'?'M5 21L9 16Q7 5 15 6V2H18V6Q26 6 24 16L28 21ZM5 23H28V26H5ZM13 28H20Q16 34 13 28':'M1 27Q7 9 18 3L5 26ZM9 29Q15 10 26 3L14 27ZM18 29Q23 14 32 7L22 27Z'
 $('.intent').innerHTML='<svg viewBox="0 0 32 32"><path d="'+icon+'"/></svg><span>'+a.name+'</span><em>'+a.power+'</em>'
}
function vitals(s,armor=0){
 $('#hp').textContent=s.enemy+'/'+foe.hp
 $('#life').style.width=(s.enemy/foe.hp*98)+'%'
 $('#blood').textContent='气血 '+s.hp+'/'+CFG.hp
 $('.player i').style.width=s.hp/CFG.hp*98+'%'
 $('.gold').textContent='护甲 '+armor
 $('#burn').textContent=s.burn?'灼烧 '+s.burn+' 层':''
 if($('.herbs'))$('.herbs').textContent=s.herbs+'/2'
 if($('.uses:not(.herbs)'))$('.uses:not(.herbs)').textContent=s.uses+'/'+CFG.flaskUses
}
const left=()=>rules.balance(state,lines,layout)
function render(){
 const prep=camp()&&phase!=='trial',busy=phase==='busy',last=lines.at(-1)?.at(-1)
 path=lines.flat()
 if(!busy)preview=path.length?rules.plan(state,layout,lines):null
 const remaining=left()
 $('#stage').classList.toggle('prep',prep)
 grid.classList.toggle('drawing',drag!==null&&!prep)
 slots.forEach((el,i)=>{
  el.classList.toggle('lamp',!prep&&state.lit.includes(i))
  el.classList.toggle('bound',!prep&&state.pair.includes(i))
  const mark=prep?null:state.marks[i]
  if(el.dataset.mark!==(mark||'')){
   el.dataset.mark=mark||''
   el.dataset.label=mark?marks[mark][0]:''
  }
  el.classList.toggle('active',i===selected||path.includes(i))
  el.classList.toggle('next',!!items[i]&&!busy&&!fresh&&remaining>0&&path.length>0&&!path.includes(i)&&rules.adjacent(i,last))
  el.classList.remove('lit')
 })
 const bond=$('#bond')
 if(!prep&&state.pair.length===2){
  const [i,j]=state.pair
  bond.setAttribute('d','M'+(i%4*100+50)+' '+((i>>2)*100+50)+' L'+(j%4*100+50)+' '+((j>>2)*100+50))
 }else bond.removeAttribute('d')
 showCamp()
 $('#encounter').textContent='第 '+(road.index+1)+' / 7 场'
 $('#round').textContent=camp()?({prep:'整囊',loot:'拾遗',study:'习谱',rest:'休整',trial:'试针'})[phase]:'第 '+state.turn+' 回合'
 $('#cast').disabled=busy||['loot','study','rest'].includes(phase)||(!prep&&!path.length&&phase!=='trial')||drag!==null
 $('#cast').className=$('#cast').disabled?'':'ready'
 $('#tools').hidden=prep
 $('#budget').textContent='针线 '+remaining+'/'+rules.budget(state)
 $('#ticks').replaceChildren(...Array.from({length:rules.budget(state)},(_,i)=>{
  const dot=document.createElement('i')
  dot.className=i<remaining?'available':''
  return dot
 }))
 for(const id of ['#undo','#clear','#newLine'])$(id).disabled=!lines.length||busy||drag!==null
 $('#newLine').disabled||=remaining<rules.startPrice(state,lines.length)
 $('#newLine').textContent='另起 '+rules.startPrice(state,lines.length)+' 针'
 $('#newLine').setAttribute('aria-pressed',fresh)
 $('.player small').textContent=prep?'开战后阵型锁定':busy?'交锋中':'下回合针线 '+(CFG.thread+Math.min(remaining,rules.reserve))+' 点'
 if(prep){
  $('#count').textContent='针线 '+CFG.thread+' 点　·　第二线起针只用 1 点'
  $('#guide').textContent=selected===null?'拖动物品调整位置，或点两格交换。悬停可查看效果。':'点另一格移动或交换，再点原格取消。'
  castLabel(phase==='prep'?(journey.packing?'返回舆图':'开战'):phase==='loot'?'择一物':'择一项')
  if(phase!=='prep'){
   $('#count').textContent=phase==='study'?'绣谱三选一　·　本局生效':phase==='loot'?(offers.length===4?'四':'三')+'选一　·　新物品自动入囊':'古祠休整　·　仅可选择一次'
   $('#guide').textContent='悬停查看布囊中的物品。选择后可重新布阵。'
  }
 }else{
  $('#count').textContent=lines.length+' 条线'
  $('#damage').textContent='伤害 '+stats()[0]
  $('#fire').textContent='灼烧 '+(preview?.afterPlayer.burn??state.burn)
  castLabel(busy?'收线':drag!==null?'松手留线':path.length?'确认出招':'请连线')
  const r=preview
  if(r?.refund)$('#budget').textContent+=' 返'+r.refund
  $('#guide').textContent=r?[
   '护甲 '+r.armor,r.next.uses<state.uses?'葫芦 −1':'',r.hazard?'妖术 −'+r.hazard:'',r.pierced?'耗甲 '+r.pierced:'',r.paid?'献血 '+r.paid:'',r.reflected?'反伤 '+r.reflected:'',r.heal?'回复 '+r.heal:'',r.curse?'咒伤 '+r.curse:'',r.purified?'已解咒':'',
   !r.next.hp?'此招将败':!r.afterPlayer.enemy?'直接击败':!r.next.enemy?'反击后击败':'承伤 '+r.taken,
   '余血 '+r.next.hp
  ].filter(Boolean).join(' · '):('每回合最多返 2 针　·　血 +'+marks.blood[1].at(-1)+' 伤　护 +'+marks.ward[1].at(-1)+' 甲')
  if(phase==='trial'){
   castLabel('返回整囊')
   $('.player small').textContent='试针不消耗资源'
   $('#guide').textContent=r?'耗针 '+(r.spent-r.refund)+'　护甲 '+r.armor+'　回复 '+r.heal+'　返针 '+r.refund+(r.paid?'　献血 '+r.paid+'　余血 '+r.next.hp:''):'从右侧物品起针，可画多条红线。'
  }

 }
}
function note(msg){
 const line=document.createElement('p');line.textContent=msg;$('#log').prepend(line)
}
function clearLine(){
 drag=gesture=selected=null;lines=[];fresh=false;path=[];silk.clear();$('#info').hidden=true
}
function popup(text,player=false){
 const el=$('#hit')
 el.textContent=text;el.style.left=player?'15%':'30%';el.style.top=player?'72%':'28%'
 el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:0,transform:'translateY(-5cqw)'}],750/rate)
}
function finish(){
 const r=preview
 road.turns++
 const log='第 '+state.turn+' 回合　'+r.spent+' 点针线　'+r.resolved.map(row=>row.map(i=>items[i].name).join(' → ')).join(' ／ ')+'。直伤 '+r.damage+'，护甲 '+r.armor+'，回复 '+r.heal+'。'+(!r.afterPlayer.hp?'气血耗尽。':r.afterPlayer.enemy?r.action.name+' 承伤 '+r.taken+'，灼烧伤害 '+r.burnDamage+'。':foe.name+'未能出手。')
 note(log+(r.next.uses<state.uses?' 葫芦剩余 '+r.next.uses+' 次。':'')+' 妖术扣血 '+r.hazard+'，献血 '+r.paid+'，耗甲 '+r.pierced+'，反伤 '+r.reflected+'，存甲 '+r.next.carry+'，耗灼烧 '+r.consumed+'。'+r.triggers.map(id=>'《'+road.books[id].name+'》').join('')+' 返针 '+r.refund+'，存线 '+r.next.bank+'，咒伤 '+r.curse+'，解咒 '+r.purified+'，余血 '+r.next.hp+'。');state=r.next;vitals(state)
 clearLine()
 if(!state.hp||!state.enemy){
  endBattle()
  return
 }
 phase='turn';vitals(state,road.bonus+state.carry);intent();render()
}
function respond(){
 const r=preview
 if(!r.afterPlayer.enemy||!r.afterPlayer.hp){finish();return}
 castLabel(r.action.name)
 playScene.cue(({heavy:'attack',charge:'guard'})[r.action.id]||r.action.id,done=>{
  if(done){
   if(r.burnDamage||r.reflected){
    vitals(r.next);popup((r.reflected?'反伤 ':'灼烧 ')+'−'+(r.burnDamage+r.reflected));castLabel(r.reflected?'反伤':'灼烧')
    playScene.cue('guard',end=>{if(end)finish()})
   }else finish()
   return
  }
  if(r.action.id==='charge'){popup('蓄势');return}
  vitals({...r.afterPlayer,hp:r.next.hp})
  popup(r.taken?'−'+r.taken:'格挡',true)
  for(const el of document.querySelectorAll('.scene,.player,.monster,#foreground')){
   el.animate([0,1,-.72,.45,-.2,0].map(i=>({transform:'translateY('+i*(r.action.id==='bell'?.13:.53)+'cqw)'})),286/rate)
  }
 })
}
function cast(){
 if(phase==='trial'&&drag===null&&!playScene.paused){prepare();return}
 if(drag!==null||playScene.paused)return
 if(phase==='prep'&&journey.packing){journey.show();return}
 if(phase==='prep'){
  clearLine();phase='turn';state=freshBattle();intent();note('第 '+(road.index+1)+' 场 · '+foe.name);render();return
 }
 if(phase!=='turn'||!preview)return
 phase='busy';$('#info').hidden=true;fresh=false;lines=preview.resolved;render()
 silk.start(()=>{
  const r=preview
  vitals(r.afterPlayer,r.armor)
  castLabel(r.damage?'出招':'护身')
  popup(!r.afterPlayer.hp?'气绝':r.damage?'−'+r.damage:r.heal?'+'+r.heal:'护身',!r.damage||!r.afterPlayer.hp)
  playScene.cue(r.damage?'hit':'guard',done=>{if(done)respond()})
 })
}
function at(e){
 const r=grid.getBoundingClientRect(),x=(e.clientX-r.left)*4/r.width,y=(e.clientY-r.top)*4/r.height
 return x>=0&&x<4&&y>=0&&y<4?Math.floor(x)+4*Math.floor(y):-1
}
function hint(i){
 const el=$('#info')
 const base=road.bases[i]
 el.hidden=(!items[i]&&!base)||drag!==null||phase==='busy'||phase==='end'||playScene.paused
 if(!el.hidden)el.textContent=[
  items[i]?items[i].name+' · '+items[i].tip:'',
  base?weave[base].join('纹 · ')+(rules.links(layout,i).base?'（已激活）':'（待布阵）'):'',
  slots[i].dataset.link,phase==='turn'&&state.lit.includes(i)?'照魂 · 使用前失去 1 气血':'',phase==='turn'&&state.pair.includes(i)?'黑线 · 两端只用一件扣 5 血':'',phase==='turn'&&state.marks[i]?marks[state.marks[i]].join('纹 · '):''
 ].filter(Boolean).join('　')
}
function warn(text){$('#guide').textContent=text}
function take(i,start){
 if(path.includes(i)){warn('本回合已用过这件物品。');return false}
 if(left()<(start?rules.startPrice(state,lines.length):1)){
  warn(left()===2?'缠线使第一次起针需要 3 点。':!left()?'针线已用完，可撤线或确认出招。':'只剩 1 点，可从最后一针续接。')
  return false
 }
 if(start)lines.push([i]);else lines.at(-1).push(i)
 fresh=false;render();silk.mark(i,'add');return true
}
function trim(){
 const tail=lines.at(-1)
 silk.mark(tail.pop(),'undo')
 if(!tail.length)lines.pop()
 fresh=false;render()
}
function clickItem(i){
 const tail=lines.at(-1)
 if(!fresh&&tail&&(tail.at(-1)===i||tail.at(-2)===i)){trim();return}
 take(i,fresh||!tail||!rules.adjacent(i,tail.at(-1)))
}
function cancel(){
 if(['busy','end','loot','study','rest'].includes(phase))return
 clearLine();render()
}
function undo(){
 if(!['turn','trial'].includes(phase)||drag!==null||playScene.paused)return
 lines.pop();fresh=false;silk.clear();render()
}
$('#undo').onclick=undo
$('#clear').onclick=cancel
$('#newLine').onclick=()=>{fresh=!fresh;render();if(fresh)warn('另起一针　·　请选择未用物品。')}
function move(e){
 const i=at(e)
 if(drag===null){hint(i);return}
 if(e.pointerId!==drag)return
 const g=gesture,r=$('#stage').getBoundingClientRect()
 if(!g.moved&&Math.hypot(e.clientX-g.x,e.clientY-g.y)<6&&i===g.from)return
 if(!g.moved&&['turn','trial'].includes(phase)){
  if(g.from===path.at(-1)&&!fresh)render()
  else if(!take(g.from,true))g.invalid=true
 }
 g.moved=true
 if(g.invalid)return
 if(phase==='prep'){
  selected=g.from
  const img=slots[g.from].querySelector('.piece')
  img.style.transform='translate('+(e.clientX-g.x)+'px,'+(e.clientY-g.y)+'px)'
  slots.forEach((s,k)=>s.classList.toggle('drop',k===i));return
 }
 const dx=e.clientX-g.x,dy=e.clientY-g.y,n=Math.ceil(Math.hypot(dx,dy)/(r.width*.027))
 for(let k=1;k<=n;k++){
  const j=at({clientX:g.x+dx*k/n,clientY:g.y+dy*k/n})
  const tail=lines.at(-1)
  if(j===tail.at(-2))trim()
  else if(items[j]&&rules.adjacent(j,tail.at(-1))&&!path.includes(j)&&left())take(j,false)
 }
 g.x=e.clientX;g.y=e.clientY
 silk.pointer([(e.clientX-r.left)*1600/r.width,(e.clientY-r.top)*900/r.height],dx,dy)
 castLabel(i<0?'松开取消':!left()?'针线用尽':'松手留线')
}
function rollback(){
 const g=gesture
 stopDrag();lines=g.before;fresh=g.fresh;selected=null;silk.clear();render()
}
function stopDrag(){
 if(phase==='prep'){
  slots.forEach(s=>s.classList.remove('drop','moving'))
  const img=slots[gesture.from].querySelector('.piece')
  if(img)img.style.transform=''
 }
 drag=null;gesture=null;silk.pointer(null);grid.classList.remove('drawing')
}
grid.onpointerdown=e=>{
 const i=at(e)
 if(e.button!==0||drag!==null||playScene.paused||!['prep','turn','trial'].includes(phase))return
 if(!items[i]){
  if(phase==='prep'&&selected!==null&&i>=0){layout[i]=layout[selected];delete layout[selected];selected=null;place();vitals(state);render()}
  return
 }
 grid.setPointerCapture(e.pointerId);drag=e.pointerId;gesture={before:lines.map(line=>line.slice()),fresh,from:i,x:e.clientX,y:e.clientY,moved:false}
 if(phase==='prep')slots[i].classList.add('moving')
 $('#info').hidden=true
}
grid.onpointermove=move
grid.onpointerleave=()=>hint(-1)
grid.onpointerup=e=>{
 if(e.pointerId!==drag)return
 move(e)
 const {from,moved}=gesture,i=at(e)
 if(i<0||gesture.invalid){const msg=$('#guide').textContent;rollback();if(i>=0)warn(msg);return}
 stopDrag()
 if(phase==='prep'){
  if(!moved&&selected===null)selected=from
  else{
   const source=moved?from:selected
   const tmp=layout[i];layout[i]=layout[source]
   if(tmp)layout[source]=tmp;else delete layout[source]
   selected=null;place();vitals(state)
  }
  render()
 }else if(!moved)clickItem(i)
 else render()
}
grid.onpointercancel=grid.onlostpointercapture=e=>{if(e.pointerId===drag)rollback()}
grid.oncontextmenu=e=>{e.preventDefault();if(drag!==null)rollback();else if(phase==='prep')pocket(at(e));else undo()}
function closeMenu(){
 $('#options').hidden=true;playScene.pause(false)
}
function menu(history){
 if(drag!==null)rollback()
 if(!$('#options').hidden&&$('#history').hidden===!history){closeMenu();return}
 hint(-1);$('#options').hidden=false;$('#history').hidden=!history;$('#help').hidden=history
 playScene.pause(true)
}
$('#book').onclick=$('#report').onclick=()=>menu(true)
$('#settings').onclick=()=>menu(false)
$('#close').onclick=closeMenu
$('#again').onclick=()=>start()
$('#restart').onclick=()=>{if(confirm('放弃本次夜行，重新从第一场出发？'))start()}
$('#speed').onclick=()=>{rate=rate===1?2:1;playScene.speed(rate);$('#speed').textContent='动画 ×'+rate}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.body.requestFullscreen()
$('#cast').onclick=cast
document.onkeydown=e=>{
 if(phase==='visit'){encounter.key(e);return}
 if(phase==='map'){journey.key(e);return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'){
  if(!$('#options').hidden)closeMenu()
  else if(drag!==null)rollback();else cancel()
 }
 if(e.key.toLowerCase()==='z')undo()
 if(e.key.toLowerCase()==='l')menu(false)
 if(e.key.toLowerCase()==='f')$('#full').click()
}


