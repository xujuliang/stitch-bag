const newFoes=new Image();newFoes.src='assets/foes.png'
const atlas=new Image()
atlas.src='assets/road.png'
const art05=new Image()
art05.src='assets/patterns.png'
const cuts={oil:[23,262],ember:[270,490],mirror:[496,751],thorn:[762,1013],shears:[1017,1271],spool:[1285,1536]}
function iconFor(id){
 const cut=cuts[id]
 const entry=road.books[id]||road.gear[id],sprite=entry.sprite
 const node=document.createElement(cut||sprite!=null?'canvas':'img')
 node.className='piece'
 node.setAttribute('aria-label',entry.name)
 if(sprite!=null){
  const row=Math.floor(sprite/6),ys=[0,225,420,616,811,1024]
  node.width=node.height=256
  const height=ys[row+1]-ys[row]
  const draw=()=>node.getContext('2d').drawImage(art05,sprite%6*256,ys[row],256,height,0,(256-height)/2,256,height)
  if(art05.naturalWidth)draw()
  else art05.addEventListener('load',draw,{once:true})
  return node
 }
 if(!cut)node.src='assets/items/'+id+'.png'
 else{
  node.width=node.height=320
  const draw=()=>node.getContext('2d').drawImage(atlas,cut[0],705,cut[1]-cut[0],300,160-(cut[1]-cut[0])/2,10,cut[1]-cut[0],300)
  if(atlas.naturalWidth)draw()
  else atlas.addEventListener('load',draw,{once:true})
 }
 return node
}
const weave={
 bird:['朱雀','攻击伤害 +2'],turtle:['玄武','防具护甲 +1'],tiger:['白虎','兵器收针伤害 +3'],
 dragon:['青龙','起针返 1 针'],lotus:['莲花','回复物品治疗 +2']
}
function embroidery(cell,i){
 const base=road.bases[i],a=rules.links(layout,i)
 if(base){
  const badge=document.createElement('span')
  badge.className='woven '+base+(a.base?' on':'')
  badge.textContent=weave[base][0]
  cell.append(badge)
 }
 const effects=[a.flint?'火石增伤 1':'',a.spool?'线轴起针返 1（每回合一次）':'',a.mirror?'护心镜加甲 1（前两件）':'',a.thorn?'邻接防具增伤 '+a.thorn*2:''].filter(Boolean)
 cell.dataset.link=effects.join(' · ')
 if(effects.length){
  const tag=document.createElement('span');tag.className='knot';tag.textContent='结';cell.append(tag)
 }
}
const panel=$('#roadPanel')
let road,rules,foe,offers=[],lastPick='',recovery=''
const camp=()=>['prep','loot','study','rest','trial'].includes(phase)
function start(){
 closeMenu();playScene.cue('',null)
 for(const a of $('#stage').getAnimations({subtree:true}))a.cancel()
 $('#result').hidden=true;$('#log').replaceChildren()
 road=createRoad(CFG);layout=road.layout;lastPick='';recovery=''
 prepare();journey.show()
}
function freshBattle(){
 return {...rules.start(layout),hp:road.hp}
}
function prepare(){
 marks.blood[1]='额外伤害 '+(road.learned.includes('rich')?6:4)
 marks.ward[1]='额外护甲 '+(road.learned.includes('rich')?5:3)
 clearLine();phase='prep';foe=road.foes[road.index]
 const land=({3:'槐下荒井',4:'雾江夜渡',1:'槐下荒井',0:'雾江夜渡'})[foe.sprite]||'temple'
 const backdrop=$('.scene img')
 if(backdrop.dataset.land!==land){
  backdrop.dataset.land=land;backdrop.src='assets/'+land+'.png';backdrop.alt=land==='temple'?'深山祭庙':land
 }
 rules=createBattle(road.config());state=freshBattle()
 $('.enemy strong').textContent=foe.name
 $('#stage').classList.toggle('minor',foe.sprite!==6)
 place();vitals(state,road.bonus);intent();render()
}
function practice(){
 clearLine()
 phase='trial'
 rules=createBattle({...road.config(),boss:{hp:999,moves:[{id:'attack',power:0}]}})
 state={...freshBattle(),marks:{}}
 render()
}
function pocket(i){
 if(!items[i]||phase!=='prep')return
 if(Object.keys(layout).length<=3){warn('布囊至少保留三件物品。');return}
 road.bag.push(layout[i]);delete layout[i];prepare()
}
function putBack(id){
 const i=Array.from({length:16},(_,n)=>n).find(n=>!layout[n])
 layout[i]=id;road.bag.splice(road.bag.indexOf(id),1);prepare()
}
function endBattle(){
 if(!state.hp||road.index===6){
  phase='end';$('#result').hidden=false
  $('#result small').textContent='荒山夜行　·　'+foe.name
  $('#result h2').textContent=state.hp?'山君伏诛':'红线已断'
  $('#result p').textContent='击败 '+(road.index+Number(!!state.hp))+' 敌　·　共 '+road.turns+' 回合　·　'+(state.hp?'余血 '+state.hp:foe.name+' 剩余气血 '+state.enemy)
  $('#spoils').textContent=road.picked.length?'拾遗　'+road.picked.map(id=>road.gear[id].name).join(' · ')+(road.rest?'　／　'+road.rest:''):''
  $('#spoils').textContent+='　'+road.learned.map(id=>'《'+road.books[id].name+'》').join('')
  return
 }
 phase='loot';offers=road.collect(state)
 recovery='气血 '+state.hp+' → '+road.hp+'　铜钱 +'+road.gain
 note(foe.name+'已伏。'+recovery)
 state.hp=road.hp;state.burn=0;vitals(state);render()
}
function choose(id){
 if(phase!=='loot')return
 road.advance(id)
 lastPick=id?'新得 · '+road.gear[id].name:'放弃拾取 · +10 钱'
 note(lastPick)
 if(![1,3].includes(road.index)){journey.show();return}
 prepare()
 phase='study';offers=road.study();render()
}
function learn(id){
 if(phase!=='study'||!offers.includes(id))return
 road.learned.push(id)
 note('习得《'+road.books[id].name+'》 · '+road.books[id].tip)
 journey.show()
}
function bookBar(){
 const bar=$('#books')
 bar.replaceChildren()
 for(const id of road.learned){
  const b=document.createElement('button'),data=road.books[id]
  b.append(iconFor(id),data.name)
  b.classList.toggle('lit',!!preview?.triggers.includes(id))
  b.title=data.tip
  const show=()=>{if(drag===null){$('#info').hidden=false;$('#info').textContent=data.school+' · '+data.name+'　'+data.tip}}
  b.onmouseenter=b.onfocus=show
  b.onmouseleave=b.onblur=()=>{$('#info').hidden=true}
  b.onclick=show
  bar.append(b)
 }
}
function showCamp(){
 bookBar()
 panel.classList.toggle('four',phase==='loot'&&offers.length===4)
 panel.hidden=!camp()
 $('#stage').classList.toggle('camp',camp())
 if(panel.hidden)return
 const study=phase==='study',loot=phase==='loot',rest=phase==='rest',trial=phase==='trial'
 const heading=study?'习 绣 谱':loot?'拾 遗':rest?'古 祠 休 整':trial?'试 针':'整 囊'
 const desc=study?'第 '+(road.learned.length+1)+' 卷　·　择一习得，本局持续生效':loot?foe.name+'已伏　'+recovery:rest?'山君在前，择一休整。当前气血 '+road.hp+' / 32':trial?'不消耗气血与葫芦。无绣纹、无敌人行动。':(lastPick||'荒山夜行')+'　·　'+(foe.elite?'精英':road.index===6?'首领':'妖祟')+' · 铜钱 '+road.coins
 panel.innerHTML='<div class="steps">'+road.foes.map((f,k)=>'<span class="'+(k===road.index?'here':k<road.index?'past':'')+'">'+(k<road.index?'✓ ':'')+(k>road.index&&k<6?'第'+(k+1)+'战':f.name)+'</span>').join('<i></i>')+'</div><h2>'+heading+'</h2><div class="desc">'+desc+'</div>'
 function option(id,title,tip,fn){
  const b=document.createElement('button');b.className='choice'
  b.innerHTML='<span><b>'+title+'</b><small>'+tip+'</small></span><em>›</em>'
  b.prepend(iconFor(id));b.onclick=fn;panel.append(b)
 }
 function button(title,fn,cls='smallBtn'){
  const b=document.createElement('button');b.className=cls;b.textContent=title;b.onclick=fn;panel.append(b)
 }
 if(study){
  for(const id of offers){
   const data=road.books[id]
   option(id,data.name+'　<small class="school">'+data.school+'</small>',data.tip,()=>learn(id))
  }
 }else if(loot){
  for(const id of offers)option(id,road.gear[id].name+'　<small class="school">'+road.gear[id].school+'</small>',road.gear[id].tip,()=>choose(id))
  button('免费重抽 · 余 '+road.rerolls+' 次',()=>{
   if(phase!=='loot')return
   const next=road.reroll()
   if(!next)return
   offers=next
   note('拾遗重抽 · 本局剩余 '+road.rerolls+' 次')
   render()
  },'testBtn reroll')
  panel.lastElementChild.disabled=!road.rerolls
  button('放弃拾取 · +10 钱',()=>choose(null))
 }else if(rest){
  for(const [id,label,tip] of [['gourd','歇息','回复 '+CFG.recovery.shrine+' 点气血，最多回到 32 点。'],['coin','磨砺','铜钱剑的伤害从 5 提升至 7。'],['seal','祈福','与山君交锋时，每回合获得 1 点护甲。']]){
   if(label==='磨砺'&&road.gear.coin.damage>=7)continue
   option(id,label,tip,()=>{road.restAtShrine(label);note('古祠休整 · '+label);lastPick=label;journey.show()})
  }
 }else{
  const text=trial?'第二线起针只需 1 针，其余起针 2 针。续线 1 针。':foe.tip
  const box=document.createElement('div');box.className='scout'
  box.innerHTML='<b>'+foe.name+'　·　气血 '+foe.hp+'</b><p>'+foe.moves.map(m=>m.name+(m.power?' '+m.power:'')).join('　›　')+'</p>'+text
  panel.append(box)
  if(trial){
   const sample=document.createElement('div');sample.className='samples'
   sample.textContent=lines.length?'':'红线经过的物品会按顺序列在这里。'
   lines.forEach((line,n)=>{
    const row=document.createElement('div')
    row.textContent='第 '+(n+1)+' 线　'+line.map(i=>items[i].name).join(' → ')
    sample.append(row)
   })
   panel.append(sample)
  }else{
   const motifs=document.createElement('div');motifs.className='motifs'
   for(const [n,key] of Object.entries(road.bases)){
    const active=rules.links(layout,+n).base
    const entry=document.createElement('div')
    entry.innerHTML='<b>'+weave[key][0]+'纹</b>　'+weave[key][1]+'　<em>'+(active?items[n].name+' · 已激活':'待布阵')+'</em>'
    motifs.append(entry)
   }
   panel.append(motifs)
   const row=document.createElement('div');row.className='pocket'
   row.textContent=road.bag.length?'行囊　':'行囊空空　·　右键收起，点击物品名放回'
   for(const id of road.bag){
    const b=document.createElement('button');b.textContent=road.gear[id].name;b.onclick=()=>putBack(id);row.append(b)
   }
   panel.append(row)
  }
  if(!trial)button('试针',practice,'testBtn')
 }
}
