const journey=(()=>{
const host=mapRoot.host,q=s=>mapRoot.querySelector(s)
const kinds=['妖祟','精英','奇遇','休整','货郎']
const n=(x,y,type,title,to,sprite)=>({x,y,type,title,to,sprite,joint:type===-1})
let nodes,packing=false,motion=null,frame=0
const here=()=>road.trail.at(-1)
function createNodes(){
 const mid=road.foes[4],late=road.foes[5]
 return [
  n(175,724,-1,'山村',[1]),
  n(286,632,0,'游魂',[2],0),
  n(404,508,0,'纸扎童子',[3,4],1),
  n(545,357,4,'荒山货郎',[5,6]),
  n(555,582,2,'井中人',[5,6]),
  n(703,299,1,'缝尸婆',[7,8],2),
  n(708,520,1,'纸嫁娘',[7,8],5),
  n(852,282,0,'饿鬼',[9],3),
  n(862,526,0,'提灯寻人',[9],4),
  n(992,417,0,road.index>=4?mid.name:'山中妖祟',[10,11],mid.sprite),
  n(1104,264,4,'荒山货郎',[12]),
  n(1108,548,road.trail.includes(4)?3:2,road.trail.includes(4)?'松间亭':'井中人',[12]),
  n(1227,417,1,road.index>=3?late.name:'山中精英',[13],late.sprite),
  n(1350,457,3,'山门休整',[14]),
  n(1436,255,6,'鹿面山君',[],6)
 ]
}
const sheet=new Image()
sheet.src='assets/badges.png'
function badge(t){
 const i=document.createElement('i');i.className='medal'
 const art=document.createElement('canvas')
 const side=192
 art.width=art.height=side
 const ctx=art.getContext('2d')
 function paint(){
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(sheet,(t%3)*512+3,Math.floor(t/3)*512+3,506,506,0,0,side,side)
  i.style.backgroundImage='none';i.append(art)
 }
 if(sheet.naturalWidth)paint()
 else sheet.addEventListener('load',paint,{once:true})
 i.style.setProperty('--x',t%3*50+'%');i.style.setProperty('--y',t<3?'0%':'100%')
 return i
}

for(const t of [0,1,2,3,4]){
 const d=document.createElement('div');d.append(badge(t),kinds[t]);q('.legend').append(d)
}
function build(){
 nodes=createNodes()
 const path=road.trail,loc=here()
 const reachable=mapSilk.paths(nodes,path)
 q('#routes').replaceChildren()
 q('#hint').hidden=true
 const stop=nodes[loc].to[0]
 const guide=stop===3?'货郎购货，或入井寻物':stop===10?(road.trail.includes(4)?'购货，或在亭中回复 '+CFG.recovery.pavilion+' 气血':'货郎购货，或入井寻物'):stop===13?'入古祠前，可休整一次':stop===14?'点击古祠，挑战鹿面山君':nodes[loc].to.length===2?'择一路，另一位稍后再战':'点击金线相连的地点'
 q('#guide').textContent='第 '+(road.index+1)+' / 7 战　·　'+guide
 q('#cash').textContent=road.coins
 q('#blood').textContent='气血　'+road.hp+'/'+CFG.hp
 q('.life i').style.width=road.hp/CFG.hp*100+'%'
 q('#uses').textContent=CFG.flaskUses+'/'+CFG.flaskUses
 q('#books').replaceChildren()
 for(const key of road.learned){
  const d=document.createElement('div');d.append(iconFor(key),road.books[key].name)
  q('#books').append(d)
 }
 nodes.forEach(({x,y,title,type,sprite},id)=>{
  if(!id||id===loc)return
  const el=document.createElement('button'),active=nodes[loc].to.includes(id)
  el.className='node'+(id===14?' summit':'')+(active?' available':path.includes(id)?' past':!reachable.has(id)?' faded':'')
  el.style.left=x/16.72+'%';el.style.top=y/9.41+'%'
  el.style.setProperty('--d',type===1?'5.5cqw':'4.7cqw')
  if(type!==6)el.append(badge(type))
  const label=document.createElement('b');label.textContent=title;el.append(label)
  el.onclick=()=>go(id);el.tabIndex=active?0:-1
  el.setAttribute('aria-disabled',String(!active))
  el.setAttribute('aria-label',title+(active?'，可前往':''))
  el.onmouseenter=el.onfocus=()=>{
   if(motion)return
   const target=sprite===undefined?null:road.foeAt(sprite,road.index)
   q('#hint').textContent=title+'　·　'+(path.includes(id)?'已走过':!reachable.has(id)?'此路已过':!active?'暂不可达':target?'气血 '+target.hp+'　'+target.tip:type===4?'可购买物品、磨砺或回春，入店可空手离开':type===2?'献 5 气血取物，或花 15 铜钱回复 7 气血，也可离去':id===11?'免费回复 '+CFG.recovery.pavilion+' 气血，最多回到 32':'歇息、磨砺或祈福，三选一')
   q('#hint').hidden=false
  }
  el.onmouseleave=el.onblur=()=>q('#hint').hidden=true
  q('#routes').append(el)
 })
}
function tick(now){
 if(host.hidden)return
 mountains.frame(now)
 if(motion){
  const {from,to,start,duration}=motion,p=Math.min(1,Math.max(0,(now-start)/duration))
  mapSilk.draw(nodes[from],nodes[to],p,now,false)
  if(p>=1){
   road.trail.push(to)
   motion=null
   const next=nodes[to]
   if(next.type===2||next.type===4){
    host.hidden=true
    encounter.open(next.type)
    return
   }
   if(to===11){
    const gain=Math.min(CFG.recovery.pavilion,CFG.hp-road.hp)
    road.hp+=gain;note('松间亭 · 气血 +'+gain);show()
    q('#guide').textContent='松间亭 · 气血 +'+gain+'　　前往下一战'
    return
   }
   if(next.sprite!==undefined)road.select(next.sprite)
   hide();prepare()
   if(next.type===3){phase='rest';render()}
   return
  }
 }else mapSilk.draw(nodes[here()],null,null,now,!mountains.enabled)
 frame=requestAnimationFrame(tick)
}
function go(id){
 if(motion||!nodes[here()].to.includes(id)||!$('#options').hidden)return
 q('#hint').hidden=true
 motion={from:here(),to:id,start:performance.now(),duration:matchMedia('(prefers-reduced-motion:reduce)').matches?90:1450/rate}
}
function hide(){
 cancelAnimationFrame(frame);host.hidden=true;$('#stage').hidden=false
}
function show(){
 $('#visit').hidden=true
 cancelAnimationFrame(frame);motion=null;packing=false
 clearLine();phase='map'
 $('#stage').hidden=true;host.hidden=false
 build();tick(performance.now())
}
q('#action').onclick=()=>{if(!motion&&$('#options').hidden){hide();packing=true;prepare()}}
q('#mapFull').onclick=()=>$('#full').click()
document.addEventListener('fullscreenchange',()=>{
 q('#mapFull').textContent=document.fullscreenElement?'退出全屏':'全屏'
})
q('#bag').onclick=()=>{if(!motion)menu(true)}
q('#menu').onclick=()=>{if(!motion)menu(false)}
function key(e){
 if(e.key==='Escape'){closeMenu();return}
 if(!$('#options').hidden)return
 if(e.key==='1'||e.key==='2')go(nodes[here()].to[Number(e.key)-1])
 if(e.code==='KeyM')mountains.toggle()
 if(e.code==='KeyF')$('#full').click()
 if(e.code==='KeyL'&&!motion)menu(false)
}
return {show,key,get packing(){return packing}}
})()