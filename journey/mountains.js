// All coordinates refer to the original 1672 × 941 woven map.
const mountains=(()=>{
 const canvas=mapRoot.querySelector('#weather'), c=canvas.getContext('2d')
 const plate=mapRoot.querySelector('.land')
 const {sin,cos,PI}=Math
 let seed=635
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let enabled=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=-100
 function surface(w,h){
  const s=document.createElement('canvas');s.width=w;s.height=h;return s
 }
 // Soft ink wash made of separate patches of vapour. No scrolling of the mountain plate.
 const wisps=Array.from({length:5},()=>{
  const s=surface(480,110),g=s.getContext('2d')
  for(let i=0;i<115;i++){
   const q=rand()*2-1,x=240+q*159,y=54+sin(q*5)*7+(rand()-.5)*32
   const w=25+rand()*55,h=(9+rand()*26)*(1-.55*Math.abs(q))
   const f=g.createRadialGradient(0,0,0,0,0,1)
   f.addColorStop(0,'rgba(235,231,211,.18)');f.addColorStop(1,'rgba(226,224,208,0)')
   g.save();g.translate(x,y);g.scale(w,h);g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
  }
  return s
 })
 const banks=[
  // valley centre, width, depth, distance travelled, speed, opacity
  [310,203,325,67,88,9,.43],[740,284,500,90,167,-14,.44],
  [1094,238,389,75,115,10,.41],[460,420,412,90,132,14,.39],
  [893,505,594,103,183,-18,.44],[1210,422,331,74,97,-13,.39],
  [579,596,451,94,152,19,.44],[950,609,360,78,115,-14,.3],
  [1330,670,316,70,95,-13,.32],[706,814,302,50,85,13,.22]
 ]
 function fog(t){
  for(const [i,[x,y,w,h,spread,speed,opacity]] of banks.entries()){
   for(let j=0;j<3;j++){
    const u=((t*speed/(2*spread)+j/3+i*.374)%1+1)%1
    const dx=(u*2-1)*spread,dy=sin(u*PI*2+i)*h*.12+(j-1)*h*.16
    c.globalAlpha=opacity*sin(PI*u)**2*(1+.16*cos(t*.85+i))
    c.drawImage(wisps[(i+j)%5],x+dx-w/2,y+dy-h/2,w,h)
   }
  }
  c.globalAlpha=1
 }
 function glow(x,y,r,a,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'rgba(255,160,64,0)')
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1
 }
 // Water follows the painted lip of each fall. Stagger narrow tapering filaments.
 const falls=[
  [[631,179,14],[641,184,13],[648,186,12],[655,188,11],[663,190,10],[668,193,8]],
  [[785,449,37],[797,454,27],[805,460,22],[812,462,20],[822,465,16],[834,466,12],[845,469,9]],
  [[1239,349,-13],[1246,347,-14],[1253,346,-12],[1260,344,-10],[1268,342,-8],[1278,337,-11]]
 ]
 const drops=falls.flatMap((stream,j)=>stream.flatMap(([x,y,dx])=>Array.from({length:8},()=>({
  x:x+rand()*3-1.5,y,dx:dx+rand()*3-1.5,h:[113,66,67][j]*(.8+rand()*.2),
  u:rand(),speed:.58+rand()*.66,w:.55+rand()*1.15,dark:rand()<.25
 }))))
 function water(t){
  c.save();c.lineCap='round'
  for(const v of drops){
   const u=(v.u+t*v.speed)%1
   c.globalAlpha=sin(u*PI)*.46
   c.strokeStyle=v.dark?'#444f48':'#fff9df';c.lineWidth=v.w
   c.beginPath()
   for(let i=0;i<6;i++){
    const f=Math.max(0,u-i*.033)
    c.lineTo(v.x+v.dx*(1-(1-f)**3)+sin(12*f+t*3+v.u*32)*.62,v.y+v.h*f**1.68)
   }
   c.stroke()
  }
  // Eddies and white water downstream of the bridge.
  for(let i=0;i<38;i++){
   const u=(t*(.29+(i%7)*.017)+i*.673)%1,x=995+(i*19%68)+u*70-116*u*u,y=777+u*66+sin(i)*4
   c.globalAlpha=.52*sin(PI*u);c.lineWidth=.9+(i%5)*.23;c.strokeStyle='#e6efdb'
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+7,y+sin(i)*2,x+15,y+1);c.stroke()
  }
  c.restore()
  for(const [j,x,y] of [[0,657,288],[1,831,522],[2,1247,408]]){
   c.globalAlpha=.47+sin(t*2+j)*.09;c.drawImage(wisps[j],x-71,y-19,143,39);c.globalAlpha=1
  }
 }
 // x,y of pivot, bounding box, clean adjacent sample, initial slant of paper.
 const slips=[
  [66,335,55,334,28,43,30,0,.08],[157,293,147,292,23,51,-24,0,.05],
  [210,316,200,317,22,49,22,0,.02],[254,346,233,345,32,53,29,7,-.24],
  [126,379,116,380,23,67,54,-22,-.01],[272,475,259,473,24,61,24,0,-.05],
  [1170,66,1160,67,20,59,-21,2,.02],[1253,110,1232,107,28,53,-28,4,-.22],
  [1314,94,1301,95,22,49,-22,0,-.1],[1566,127,1555,128,20,47,-19,0,-.07],
  [1600,92,1591,93,18,57,-18,0,0],[1423,768,1412,766,34,55,33,-3,.12],
  [1523,726,1499,722,36,74,-36,-7,-.15]
 ]
 // Contours trace the frayed tips and the diagonal edges of the original tags.
 const contours={
  66:[57,335,74,335,76,353,82,375,73,373,68,376,64,370,56,375],
  157:[151,293,164,295,168,341,153,339,149,338],
  210:[204,314,216,319,220,364,205,357,200,359],
  254:[249,345,264,350,256,382,255,401,249,394,234,393],
  126:[122,382,136,383,138,438,135,437,134,446,131,446,130,437,117,437],
  272:[265,475,280,479,281,534,267,524,259,524],
  1170:[1169,73,1176,77,1177,125,1165,122],
  1253:[1245,111,1257,109,1252,158,1233,157],
  1314:[1308,99,1320,99,1319,143,1310,139,1302,141],
  1423:[1413,774,1431,767,1436,791,1446,818,1431,814,1417,819],
  1523:[1513,727,1533,723,1529,794,1511,789,1500,794]
 }
 const lights=[
  [133,561,123,570,20,37,20,0],[210,651,202,661,16,34,16,0],
  [911,678,903,687,16,27,-16,0],[1136,668,1128,678,16,27,16,0],
  [1372,544,1365,553,14,30,14,0],[1446,601,1439,609,14,30,14,0],
  [1394,201,1386,207,16,22,-16,0],[1468,198,1461,206,14,23,14,0]
 ]
 const repair=surface(canvas.width,canvas.height)
 function patch(data,paper){
  const [px,py,x,y,w,h,sx,sy,slant]=data
  const sprite=surface(w,h),g=sprite.getContext('2d')
  const outline=new Path2D()
  if(contours[px]){
   const points=contours[px]
   for(let i=0;i<points.length;i+=2)outline.lineTo(points[i]-x,points[i+1]-y)
  }else if(paper){
   const a=px-x,b=a+h*slant
   const reach=w*.35
   outline.moveTo(a-w*.23,0);outline.lineTo(a+w*.23,0)
   outline.lineTo(Math.min(w,b+reach),h*.96)
   outline.lineTo(b+w*.12,h*.86);outline.lineTo(b,h)
   outline.lineTo(b-w*.16,h*.87);outline.lineTo(Math.max(0,b-reach),h*.94)
  }else{
   outline.roundRect(1,1,w-2,h*.82,w*.37)
   outline.rect(w*.42,h*.77,w*.16,h*.23)
  }
  outline.closePath()
  g.clip(outline);g.drawImage(plate,x,y,w,h,0,0,w,h)
  const back=repair.getContext('2d')
  back.save();back.translate(x,y)
  back.clip(outline)
  back.drawImage(plate,x+sx,y+sy,w,h,0,0,w,h);back.restore()
  return {...{px,py,x,y,w,h,sprite},phase:rand()*6}
 }
 let papers,lamps
 function animateCloth(t){
  for(const o of papers){
   const {px,py,w,h,phase,sprite}=o
   const wind=t*2.35-px*.007+phase*.32
   let x=px,y=o.y
   for(let j=0;j<10;j++){
    const f=j/10,len=h/10
    const tilt=.145*sin(wind-f*1.8)+.096*sin(1.7*wind-f*3+phase)+f*.13*sin(t*4.8-f*4+phase)
    c.save();c.translate(x,y);c.rotate(tilt)
    c.drawImage(sprite,0,f*h,w,len+.45,o.x-px,0,w,len+.45)
    c.restore()
    x-=len*sin(tilt);y+=len*cos(tilt)
   }
  }
  for(const {px,py,x,y,w,h,phase,sprite} of lamps){
   const a=.155*sin(2.65*t+phase)+.066*sin(t*1.38+px*.04)
   const dist=y-py+h*.41,light=.7+.17*sin(t*3+phase)+.08*sin(t*8)
   c.save();c.translate(px,py);c.rotate(a)
   c.strokeStyle='#322116';c.lineWidth=1.3;c.beginPath();c.moveTo(0,0);c.lineTo(0,y-py+2);c.stroke()
   c.drawImage(sprite,x-px,y-py)
   c.globalCompositeOperation='screen'
   glow(0,dist,1.55*w,light*.58,'#ff6518')
   glow(0,dist,.52*w,light*.72,'#ffd575')
   c.restore()
  }
 }
 function frame(now){
  if(!enabled||now-last<32||!plate.naturalWidth)return
  last=now
  if(!papers){
   papers=slips.map(s=>patch(s,true));lamps=lights.map(s=>patch(s,false))
  }
  c.clearRect(0,0,canvas.width,canvas.height)
  c.drawImage(repair,0,0)
  const t=now*.001
  water(t);fog(t);animateCloth(t)
 }
 function toggle(){enabled=!enabled;if(!enabled)c.clearRect(0,0,canvas.width,canvas.height)}
 return {frame,toggle,get enabled(){return enabled}}
})()
