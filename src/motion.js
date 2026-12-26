const playScene=(()=>{
 const q=s=>document.querySelector(s)
 function layer(id){
  const el=q(id)
  el.width=el.height=1254
  return el.getContext('2d')
 }
 const air=layer('#air'),body=layer('#beast'),front=layer('#foreground')
 const temple=q('.scene img'),idle=new Image()
 idle.src=deerPNG;let rig
 const {sin,cos,PI}=Math
 const clamp=x=>Math.max(0,Math.min(x,1))
 function glow(c,x,y,r,color,alpha,ratio=1){
  c.save();c.translate(x,y);c.scale(1,ratio)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,color);g.addColorStop(1,color+'00')
  c.globalAlpha=clamp(alpha);c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 // Build a reusable, wispy cloud instead of generating per-frame noise.
 const fog=document.createElement('canvas');fog.width=780;fog.height=260
 for(let i=0;i<135;i++)glow(fog.getContext('2d'),120+Math.random()*540,80+Math.random()*100,35+Math.random()*85,'#d3decf',.042,.54)
 function mist(c,x,y,w,h,alpha){
  c.globalAlpha=alpha;c.drawImage(fog,x-w/2,y-h/2,w,h);c.globalAlpha=1
 }
 function lamp(t,x,y,w,h,offset,period){
  const sway=.078*sin(t*period+offset)+.014*sin(t*3+offset)
  // Each path follows the paper shell and the entire fringe in temple.png.
  const outline=new Path2D(w>90
   ? 'M-9 -32L11 -32L18 -10L41 2L62 34L66 129L55 179L41 198L40 276L-49 276L-47 207L-61 174L-63 55L-48 13L-13 -6Z'
   : 'M-8 -24L7 -24L16 -5L35 13L40 97L32 132L25 190L-41 192L-36 142L-42 110L-42 33L-32 9L-13 -2Z')
  air.save();air.translate(x,y)
  air.save();air.clip(outline)
  air.fillStyle=w>90?'#181816':'#242421';air.fillRect(-76,-40,152,330)
  air.restore()
  air.translate(0,-45);air.rotate(sway);air.translate(0,45)
  air.save();air.clip(outline);air.drawImage(temple,-x,-y);air.restore()
  glow(air,0,h*.45,w*1.45,'#ffb455',.18+.06*sin(t*3+offset),1.25)
  glow(air,0,h*.44,w*.55,'#ffdf8d',.45+.1*sin(t*4+offset),1.65)
  air.restore()
 }
 function smoke(c,x,y,t,size){
  c.save();c.translate(x,y);c.scale(size,size)
  for(let j=0;j<10;j++){
   c.beginPath()
   for(let k=0;k<51;k++){
    const p=k/50,h=p*(128+j*6)
    c.lineTo(p*(sin(h*.064-t*1.8+j*.07)*16+cos(h*.038-t)*18-32+j*3),-h)
   }
   c.strokeStyle='rgba(224,218,190,.056)';c.lineWidth=1.4+j*.37;c.stroke()
  }
  glow(c,0,0,18,'#ff6417',.83+.16*sin(t*12));glow(c,0,0,5,'#fff7a6',1)
  c.restore()
 }
 function scenery(t){
  air.clearRect(0,0,1254,1254)
  mist(air,200+sin(t*.26)*220,405,1230,395,.52)
  mist(air,540+sin(t*.34)*210,811,1400,360,.48)
  if(temple.dataset.land!=='temple'){
   const dock=temple.dataset.land==='雾江夜渡'
   glow(air,dock?1100:1128,dock?260:205,128,'#ffb567',.15+.045*sin(t*3))
   if(dock)for(let i=0;i<17;i++){
    glow(air,1022+sin(i*3+t)*7,514+i*12,17,'#ffc67a',.15+.11*sin(t*2+i),.08)
   }
   return
  }
  lamp(t,918,405,76,145,0,1.79);lamp(t,1141,248,116,191,1.72,1.51)
  smoke(air,1152,732,t,.95);smoke(air,1167,724,t+3,.81)
  for(let i=0;i<22;i++){
   const p=(t*.18+i*.371)%1
   glow(air,1160-100*p+30*sin(i*43+p*5),763-p*223,3+i%3,'#ffb864',sin(p*PI)*.78)
  }
 }
 function arc(c,x,y,r,ry,a){
  c.save();c.globalAlpha=clamp(a);c.beginPath();c.ellipse(x,y,r,ry,0,0,PI*2)
  c.strokeStyle='#ffe0a3';c.lineWidth=3;c.stroke();c.restore()
 }
 function sparks(c,x,y,p,hit){
  if(p<=0||p>=1)return
  c.save();c.globalAlpha=1-p
  for(let i=1;i<48;i++){
   const a=i*2.4,s=80+(i*97)%420,dx=cos(a)*s,dy=(hit?sin(a): -Math.abs(sin(a)))*s
   c.fillStyle=i%3?'#eac486':hit?'#b5351b':'#372d20'
   c.save();c.translate(x+dx*p,y+dy*p+220*p*p);c.rotate(a+p);c.fillRect(0,0,3+i%16,2+i%3);c.restore()
  }
  c.restore()
 }
 const moves=makeAttacks(body,glow,mist,sparks,arc)
 let rate=1,time=0,last=0,start=0,mode='',paused=false,impact=false,callback=null
 function draw(t){
  const d=t-start,hit=mode==='hit'||mode==='both'?d:10
  const atk=mode==='attack'?d:mode==='both'?d-1:10
  const bell=mode==='bell',fall=bell?d-1.32:atk-moves.impact
  body.clearRect(0,0,1254,1254);front.clearRect(0,0,1254,1254)
  const environment=!q('.scene').hidden
  if(environment)scenery(t)
  if(!q('.monster').hidden){
   const lift=clamp((atk-.23)*4)*clamp((moves.impact-atk)*9)
   glow(body,490,1062,536,'#050706',.92,.081)
   for(const x of [113,367,509,844])glow(body,x,1062,122,'#060705',x<400?1:1-lift,.19)
   if(foe.sprite===6)rig(body,t,atk,hit,bell?d:10)
   else if(atlas.naturalWidth){
    const j=foe.sprite,w=[590,542,663,445,412,423][j],h=w*(j<3?700:1024)/512
    const rush=Math.exp(-Math.pow((fall+.03)*6,2))
    body.save()
    const x=[575,563,550,572,573,560][j],y=[1098,1110,1098,1105,1105,1105][j]
    if(j)glow(body,x,y-8,w*.58,'#090604',.94,.10)
    else mist(body,x+42*sin(t*.7),y-62,590,111,.52)
    body.translate(x+105*rush-36*Math.sin(Math.min(1,hit*2)*Math.PI),y+(j?0:-32+18*sin(t*2)))
    body.rotate(.11*rush+.016*sin(t*1.7))
    body.scale(1,1+.009*sin(2.5*t))
    if(j<3)body.drawImage(atlas,j*512,0,512,703,-w/2,-h,w,h)
    else if(newFoes.naturalWidth){
     body.drawImage(newFoes,(j-3)*512,0,512,1024,-w/2,-h,w,h)
     if(j===4)glow(body,w*.31,-h*.55,122,'#fa8730',.34+.1*sin(t*5),1)
    }
    body.restore()
   }
   if(bell)moves.toll(d)
   if(hit<.64){
    sparks(body,631,537,hit/.64,true)
    if(hit<.25){
     glow(body,642,528,305,'#ffb25b',.68-hit*2.7)
     body.save();body.globalAlpha=1-hit*4
     body.fillStyle='#ffedc3';body.fill(new Path2D('M310 846 Q670 500 941 209 Q629 588 310 846'));body.restore()
    }
   }
   if(!bell&&fall>=0&&fall<.72){
    const p=fall/.72
    arc(body,795,1057,44+605*p,12+86*p,(1-p)*.8)
    sparks(body,802,1054,p,false);mist(body,805,1026,555+980*p,126+p*215,.95*(1-p))
   }
  }
  if(environment){
   if(temple.dataset.land==='temple'&&temple.naturalWidth){front.save();front.clip(new Path2D('M0 918 L21 909 97 916 154 923 171 948 185 981 244 989 277 1031 286 1065 335 1094 329 1195 0 1210Z'));front.drawImage(temple,0,0);front.restore()}
   mist(front,506+sin(t*.46)*407,945+28*sin(t*.8),1290,250,.35)
  }
  if(fall>=0&&!impact&&mode&&mode!=='hit'&&mode!=='guard'){impact=true;callback?.(false)}
  if(mode&&d>({attack:2.15,both:3.15,bell:2.24,hit:1.26,guard:.75})[mode]){mode='';callback?.(true)}
 }
 function tick(now){
  if(window.sceneReady&&!paused&&phase!=='map'&&phase!=='visit'&&now-last>=1000/60-1){
   time+=rate*Math.min(.075,(now-last)/1000);last=now;silkFrame(time);draw(time)
  }
  requestAnimationFrame(tick)
 }
 Promise.all([temple.decode().catch(()=>{}),idle.decode(),moves.ready]).then(()=>{rig=makeRig(idle);requestAnimationFrame(tick)})
 return {
  speed(n){rate=n},
  get time(){return time},
  cue(type,cb){mode=type;callback=cb;impact=false;start=time},
  pause(on){paused=on;q('#stage').classList.toggle('paused',on)
   for(const a of q('#stage').getAnimations({subtree:true}))on?a.pause():a.play()
  },
  get paused(){return paused}
 }
})()










