const encounter=(()=>{
 const host=$('#visit'),root=host.attachShadow({mode:'open'})
 root.append($('#visitView').content.cloneNode(true))
 const q=s=>root.querySelector(s),modal=q('dialog')
 let visit,timer
 function stats(){
  q('#money').textContent=road.coins
  q('#hp').textContent=road.hp
  q('.meter b').style.width=road.hp/CFG.hp*100+'%'
 }
 function record(msg){
  clearTimeout(timer);note(msg);lastPick=msg;stats()
  q('#toast').textContent=msg;q('#toast').hidden=false
  timer=setTimeout(()=>q('#toast').hidden=true,1550)
 }
 function leave(){
  if(phase!=='visit')return
  modal.close();journey.show()
 }
 function shop(selected){
  const goods=q('#goods'),buy=q('#buy')
  goods.replaceChildren()
  function select(id){
   selected=id
   const [name,,tip]=visit.info(id)
   for(const el of goods.children){
    const active=el.dataset.id===id
    el.classList.toggle('selected',active)
    el.setAttribute('aria-pressed',active)
   }
   q('#tip').innerHTML='<b>'+name+'</b>'+tip
   const why=visit.reason(id)
   buy.disabled=!!why;buy.textContent=why||(road.gear[id]?'购买':name)
  }
  for(const id of visit.stock){
   const [name,cost,tip]=visit.info(id)
   const b=document.createElement('button')
   b.className='good';b.dataset.id=id;b.disabled=visit.sold.has(id)
   const k=['shears','mirror','spool','sharpen','heal','refresh'].indexOf(id)
   if(k<0)b.append(iconFor(id))
   else{
    const icon=document.createElement('i');icon.className='icon'
    icon.style.backgroundPosition=k%3*50+'% '+(k>2?100:0)+'%';b.append(icon)
   }
   const label=document.createElement('span')
   label.textContent=name+' '+(b.disabled?'售罄':cost)
   b.append(label);b.setAttribute('aria-label',label.textContent+' · '+tip)
   b.onclick=()=>select(id);goods.append(b)
  }
  buy.onclick=()=>{
   const msg=visit.buy(selected)
   if(msg){record(msg);shop(selected)}
  }
  select(selected)
 }
 function choice(title,detail,fn){
  const button=document.createElement('button'),span=document.createElement('span')
  span.textContent=detail;button.append(title,span)
  button.onclick=fn;q('#choices').append(button);return button
 }
 function finish(id){
  const msg=visit.choose(id)
  if(!msg)return
  modal.close();note('井中人 · '+msg);lastPick=msg;stats()
  q('#choices').replaceChildren()
  q('#story').innerHTML='井底重归寂静。<br>'+msg+'<br>气血 '+road.hp+'/32　铜钱 '+road.coins
  choice('沿山路前行','返回舆图',leave)
 }
 function well(){
  q('#story').innerHTML='井底传来一声轻笑。<br>红线忽然绷紧了。<br>『借我一点阳气，好不好？』'
  q('#choices').replaceChildren()
  choice('伸手入井',road.hp<=5?'气血不足':'失去 5 气血，选一件流派物品',()=>{
   q('h2').textContent='井底拾遗 · 选定后扣 5 气血'
   q('#content').replaceChildren()
   for(const id of visit.stock){
    const b=document.createElement('button'),g=road.gear[id]
    b.className='reward';b.append(iconFor(id),g.name+' · '+g.school+'　'+g.tip)
    b.onclick=()=>finish(id);q('#content').append(b)
   }
   modal.showModal()
  }).disabled=road.hp<=5
  const why=road.coins<15?'铜钱不足':road.hp===32?'气血已满':''
  choice('投下铜钱',why||'花费 15 铜钱，回复 '+Math.min(7,32-road.hp)+' 气血',()=>finish('pay')).disabled=!!why
  choice('掩井离去','无事发生',()=>finish('pass'))
 }
 function open(type){
  phase='visit';host.hidden=false
  const store=type===4
  visit=createVisit(road,type)
  q('#shop').hidden=!store;q('#event').hidden=store;q('#toast').hidden=true
  q('strong').textContent=store?'荒山货郎':'荒山奇遇'
  note('抵达'+(store?'荒山货郎':'槐下荒井'))
  stats();store?shop(visit.stock[0]):well()
 }
 q('#back').onclick=()=>modal.close()
 q('#leave').onclick=leave
 q('#full').onclick=()=>$('#full').click()
 q('#log').onclick=()=>menu(true);q('#menu').onclick=()=>menu(false)
 document.addEventListener('fullscreenchange',()=>q('#full').textContent=document.fullscreenElement?'退出全屏':'全屏')
 function key(e){
  if(modal.open||e.repeat)return
  if(e.key==='Escape')closeMenu()
  if(e.code==='KeyF')$('#full').click()
  if(e.code==='KeyL')menu(false)
 }
 return {open,key}
})()
