// Coordinates are in the 1600x900 battle layout. Read the grid bounds on resize.
const silk=(()=>{
 const canvas=document.querySelector('#thread'),c=canvas.getContext('2d')
 c.scale(1.2,1.2)
 const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,t)=>a+(b-a)*t
 let originX=0,originY=0,step=0,needle=null,events=[],run=null,angle=.62,target=.62
 const point=i=>[originX+(i%4+.5)*step,originY+((i>>2)+.54)*step]
 function size(){
  const r=canvas.getBoundingClientRect(),g=document.querySelector('#grid').getBoundingClientRect()
  if(!r.width)return
  originX=1600*(g.left-r.left)/r.width;originY=900*(g.top-r.top)/r.height;step=400*g.width/r.width
 }
 new ResizeObserver(size).observe(document.querySelector('#stage'));size()
 const curve=([x,y],[u,v],bend,p)=>[lerp(x,u,p)+Math.sign(y-v)*bend*4*p*(1-p),lerp(y,v,p)+Math.sign(u-x)*bend*4*p*(1-p)]
 function glow(x,y,r,color,alpha=1){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(alpha)
  const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,color+'00')
  c.fillStyle=f;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 function stroke(points,color,width){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function cord(a,b,bend,p=0){
  const pts=Array.from({length:18},(_,i)=>curve(a,b,bend,i/17))
  stroke(pts,'#260e0bba',9);stroke(pts,'#a51e12',6.6);stroke(pts,'#f1391c',4)
  stroke(pts.map(([x,y])=>[x-1,y-1]),'#ff9561',1.1)
  if(p>0){
   stroke(pts.slice(0,1+Math.ceil(17*p)),'#ffd181',2.6)
   if(p<1)glow(...curve(a,b,bend,p),30,'#ff9a37')
  }
 }
 function ring(x,y,r,ink,width=2){
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=ink;c.lineWidth=width;c.stroke()
 }
 function knot(x,y,hot){
  c.save();c.translate(x,y);c.rotate(-.68)
  c.fillStyle='#831708';c.beginPath();c.arc(0,0,7,0,tau);c.fill()
  for(let k=-1;k<=1;k+=2){
   c.beginPath();c.ellipse(k*3,0,4,6,.48,0,tau)
   c.strokeStyle=hot?'#ffcf76':'#f04121';c.lineWidth=3;c.stroke()
  }
  stroke([[-4,3],[4,-3]],'#ffad68',2);c.restore()
 }
 function pin(x,y,angle){
  c.save();c.translate(x,y);c.rotate(angle)
  c.beginPath();c.moveTo(0,0);c.lineTo(-70,3);c.quadraticCurveTo(-80,0,-70,-3);c.closePath()
  c.fillStyle='#e3d9b8';c.strokeStyle='#32251c';c.lineWidth=2;c.stroke();c.fill()
  stroke([[-66,-1],[0,0]],'#fffbe4',1.3)
  stroke([[-71,0],[-64,0]],'#732b15',2);c.restore()
 }
 function mark(i,kind){
  events.push({i,kind,t:playScene.time})
  if(kind==='undo')return
  const icon=slots[i].querySelector('.piece')
  icon.getAnimations().forEach(a=>a.cancel())
  const loud=kind==='cast',turn=layout[i]==='knife'?-21:layout[i]==='bell'?17:0
  icon.animate([{transform:'scale(.94)'},{transform:'translateY(-5%) scale('+(loud?1.13:1.05)+') rotate('+turn+'deg)',filter:'brightness(1.4) drop-shadow(0 0 6px #ffc670)',offset:.38},{transform:'none'}],{duration:loud?360:185,easing:'ease-out'})
 }
 function burst({i,kind,t},now){
  const [x,y]=point(i),big=kind==='cast',p=clamp((now-t)/(big?.56:.27)),undo=kind==='undo'
  const hue=({moth:'#fff2c2',flint:'#ff7522',gourd:'#93edb9',robe:'#88ded0',bell:'#ffcf64'})[layout[i]]||'#ffb26b'
  c.save();c.globalAlpha=(1-p)**1.4
  glow(x,y,big?108:50,hue,big?.66:.36)
  ring(x,y,undo?58*(1-p):10+(big?92:54)*p,hue,big?3:2)
  if(big&&layout[i]==='bell')ring(x,y,30+93*p,hue,1.8)
  for(let k=0;k<(big?21:7);k++){
   const a=k*2.4,r=(big?128:69)*(1-(1-p)**2)*(.54+.45*Math.abs(Math.sin(k*4)))+11
   const dx=Math.cos(a),dy=Math.sin(a),u=x+r*dx,v=y+r*dy-(layout[i]==='flint'?42*p:0)
   stroke([[u,v],[u+dx*(big?11:5),v+dy*8]],hue,1+k%3)
  }
  if(big&&layout[i]==='knife')stroke([[x-92+p*55,y+91-p*55],[x+135*p,y-135*p]],'#fff8d9',6*(1-p))
  if(big){
   c.globalAlpha=clamp((1-p)*3)
   c.textAlign='center';c.font='bold 26px KaiTi,serif';c.lineWidth=6;c.strokeStyle='#1b100c'
   c.strokeText(items[i].name,x,y-55-28*p);c.fillStyle='#ffebba';c.fillText(items[i].name,x,y-55-28*p)
  }
  c.restore()
 }
 function draw(t){
  if(!step)size()
  c.clearRect(0,0,1600,900);c.lineCap=c.lineJoin='round'
  if(!path.length)return;
  const pts=path.map(point),last=pts.at(-1),n=pts.length
  const age=run?t-run.start:-1,progress=(age-.065)/.232,travel=clamp((progress-n+.21)*.232/.32)
  if(run){
   const i=Math.floor(progress)
   while(run.next<=i&&run.next<n){
    const id=path[run.next++]
    slots.forEach((s,k)=>s.classList.toggle('lit',id===k))
    mark(id,'cast');castLabel(items[id].name)
   }
   if(travel===1&&!run.struck){
    run.at=t
    run.struck=true;slots.forEach(s=>s.classList.remove('lit'));run.done()
   }
  }
  if(drag!==null)slots.forEach((s,i)=>{
   if(s.classList.contains('next')){
    const [x,y]=point(i)
    ring(x,y,62+2*Math.sin(t*6),'#e8bd6bad',1.6)
    glow(x,y,78,'#ffc753',.14)
   }
  })
  const tension=run?clamp(age*9):0
  const heads=lines.map(line=>line[0])
  for(let k=1;k<n;k++){
   if(heads.includes(path[k]))continue
   const bend=(1-tension)*(6+1.4*Math.sin(3*t+k))+(run?Math.sin(age*36)*5*Math.exp(-age*6):0)
   cord(pts[k-1],pts[k],bend,clamp(progress-k+1))
  }
  pts.forEach(([x,y],k)=>{
   knot(x,y,progress>=k)
   const u=x-54,v=y-54
   const first=heads.includes(path[k])
   if(first)ring(u,v,18,'#ffe39e',1.7)
   c.fillStyle=first?'#972b13':'#3c2117';c.beginPath();c.arc(u,v,14,0,tau);c.fill();ring(u,v,14,'#eaaa64',1.6)
   c.textAlign='center';c.fillStyle='#fff1cc';c.font='bold 20px KaiTi,serif';c.fillText('一二三四五六七八九'[k],u,v+6)
  })
  if(needle){
   angle+=.4*Math.atan2(Math.sin(target-angle),Math.cos(target-angle))
   const [x,y]=needle,a=angle
   const eye=[x-69*Math.cos(a),y-69*Math.sin(a)]
   cord(last,eye,5)
   pin(x,y,a);glow(x,y,15,'#ffe4ab',.72)
  }else if(!run&&!fresh){
   const a=path.at(-1)%4===3?2.5:.63
   pin(last[0]+69*Math.cos(a),last[1]+69*Math.sin(a),a)
  }
  events=events.filter(e=>t-e.t<.57);events.forEach(e=>burst(e,t))
  if(run?.struck){
   const dt=t-run.at,[damage,fire]=stats()
   if(dt<.68){
    const p=dt/.68
    c.save();c.globalAlpha=(1-p)**1.6
    if(damage){
     glow(465,446,162,'#ff8c35',.59)
     if(fire){
      for(let k=0;k<36;k++){
       const x=465+Math.sin(89*k)*(40+184*p),y=477+Math.cos(k*43)*66-p*(120+k%9*31)
       glow(x,y,14+k%4*4,'#ff4f0c',.78)
       stroke([[x,y],[x-4,y+6+k%7]],k%2?'#fff0a7':'#ff8a21',2.7)
      }
     }
    }else{
     glow(259,775,127,'#83d5b1',.68)
     ring(259,775,43+76*p,'#cfebc2',4)
    }
    c.restore()
   }
  }
  if(run&&travel>0&&travel<1){
   const end=stats()[0]?[465,446]:[259,775],arc=p=>[lerp(last[0],end[0],p),lerp(last[1],end[1],p)-140*Math.sin(p*Math.PI)]
   for(let i=1;i<=17;i++){
    const p=travel-i*.021
    if(p>0)stroke([arc(p),arc(p+.021)],i<5?'#ffdd88':'#de371c',9-i*.49)
   }
   const [x,y]=arc(travel),[bx,by]=arc(travel-.01)
   pin(x,y,Math.atan2(y-by,x-bx));glow(x,y,47,'#ff9b39');glow(x,y,15,'#fff2bd')
  }
 }
 return {draw,mark,pointer(p,dx,dy){needle=p;if(Math.hypot(dx,dy)>1)target=Math.atan2(dy,dx)},start(done){run={start:playScene.time,next:0,done}},clear(){c.clearRect(0,0,1600,900);run=needle=null;events=[];angle=target=.62}}
})()
function silkFrame(time){silk.draw(time)}




