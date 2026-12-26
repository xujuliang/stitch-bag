// 1672 × 941 reference coordinates. Only the needle and working seam repaint per frame.
const mapSilk=(()=>{
 const ground=mapRoot.getElementById('seams').getContext('2d')
 const layer=mapRoot.getElementById('moving').getContext('2d')
 const needle=new Image();needle.src='assets/needle.svg'
 const {PI,sin,cos}=Math
 const palettes={
  red:['#490e08','#b51e0e','#ff6440','#ffd5a2'],
  gold:['#653408','#e3a746','#ffe399','#fff9d6'],
  old:['#260b06','#691d12','#973722','#c37d55'],
  dark:['#30241a','#523b30','#82715e','#a89982']
 }
 function stroke(c,p,color,width,dash=[]){
  c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.setLineDash(dash);c.stroke(p);c.setLineDash([])
 }
 function arc(a,b,t){
  const bend=(a.x+b.y)%2?1:-1
  const ease=t*t*(3-2*t)
  const sag=bend*sin(PI*t)
  return [a.x+(b.x-a.x)*t+sag*(b.y-a.y)*.086,
   a.y+(b.y-a.y)*(.47*t+.53*ease)+sag*(b.x-a.x)*.105+sin(t*2*PI)*3]
 }
 function cord(c,a,b,kind,until=1){
  const colors=palettes[kind],w=kind==='red'?6:kind==='gold'?5:3.9
  const p=new Path2D(),high=new Path2D()
  const count=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2)
  for(let i=0;i<=Math.ceil(until*count);i++){
   const t=Math.min(until,i/count),[x,y]=arc(a,b,t)
   p.lineTo(x,y);high.lineTo(x-.25,y-1)
  }
  c.save()
  c.shadowColor='#110702c0';c.shadowOffsetY=2.4;c.shadowBlur=3
  stroke(c,p,colors[0],kind==='red'?1.2:w+1)
  c.shadowColor='transparent'
  const gaps=kind==='red'?[13,7]:[]
  if(kind==='red')stroke(c,p,colors[0],w+1,gaps)
  stroke(c,p,colors[1],w,gaps)
  stroke(c,high,colors[2],w*.43,gaps)
  stroke(c,high,colors[3],w*.16,kind==='red'?[7,13]:[1.7,4.3])
  if(kind==='gold'){
   c.translate(.6,1.9);stroke(c,p,'#704018',1.7,[2,4.5])
   c.translate(-.7,-2);stroke(c,p,'#fff2af',1.4,[3,3.5])
  }
  c.restore()
 }
 function knot(c,x,y,size,kind='old'){
  c.save();c.translate(x,y);c.scale(size,size)
  const colors=palettes[kind]
  c.shadowColor='#190902';c.shadowBlur=size*3;c.shadowOffsetY=size*3
  for(let i=0;i<4;i++){
   c.rotate(PI/2)
   const p=new Path2D('M-1 0 C-14 -3 -8 -16 0 -16 C9 -16 12 -5 2 1 L-6 7')
   stroke(c,p,colors[0],6);c.shadowColor='transparent'
   stroke(c,p,colors[1],4.5);c.translate(-.7,-.7);stroke(c,p,colors[2],1.3);c.translate(.7,.7)
  }
  stroke(c,new Path2D('M-8 4L4 -7M-4 7L9 -4'),colors[0],5)
  stroke(c,new Path2D('M-8 3L4 -8M-4 6L9 -5'),colors[2],2)
  c.restore()
 }
 function paths(nodes,history){
  ground.clearRect(0,0,1672,941)
  const current=history.at(-1),reachable=new Set([current])
  for(const id of reachable)for(const j of nodes[id].to)reachable.add(j)
  for(const [id,a] of nodes.entries())for(const j of a.to){
   const kind=history.includes(j)&&history[history.indexOf(j)-1]===id?'red':id===current?'gold':reachable.has(id)?'old':'dark'
   cord(ground,a,nodes[j],kind)
   if(a.to.length===1&&kind==='old'&&nodes[j].x-a.x>118)knot(ground,...arc(a,nodes[j],.5),.32)
  }
  for(const j of history)if(nodes[j].joint&&j!==current)knot(ground,nodes[j].x,nodes[j].y,.55,'red')
  return reachable
 }
 function ribbon(c,p,width){
  stroke(c,p,'#380d07',width+1.4);stroke(c,p,'#b22413',width)
  c.save();c.translate(-.6,-.7);stroke(c,p,'#f7653a',.87);c.restore()
 }
 function draw(a,b,p,time,still){
  const c=layer,t=still?0:time*.001,fly=p!=null
  c.clearRect(0,0,1672,941)
  const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
  const progress=fly?smooth((p-.12)/.6):0
  const [x,y]=fly?arc(a,b,progress):[a.x,a.y]
  const lift=fly?smooth(p/.2)*(1-smooth((p-.52)/.22)):0
  const settle=fly&&p>.73?sin((p-.73)*39)*Math.exp(-(p-.73)*14)*9:0
  const angle=(a.angle??-.51)*(1-progress)+(b?.angle??-.51)*progress+lift*(.47+.49*sin(progress*PI))+settle*.014
  const height=y-(42+sin(PI*progress)*23)*lift+settle
  const ex=x+143*sin(angle),ey=height-143*cos(angle)
  if(fly){
   // The first stitches lock in place. Free silk trails the eye, then slips
   // through the new puncture and pulls flat against the printed route.
   const lock=.52*smooth((p-.29)/.46)+.48*smooth((p-.78)/.2)
   const takeUp=smooth((p-.59)/.17)
   const [ax,ay]=arc(a,b,lock)
   const tx=ex+(x-ex)*takeUp,ty=ey+(height-ey)*takeUp
   const taut=smooth((p-.19)/.37)
   const slack=(1-taut)*58+sin(PI*takeUp)*26
   const recoil=p>.74?Math.exp(-14*(p-.74))*sin((p-.74)*34)*14:0
   const open=new Path2D()
   open.moveTo(ax,ay)
   const finish=smooth((p-.75)/.23)
   for(let j=1;j<=32;j++){
    const f=j/32,mid=sin(f*PI),[u,v]=arc(a,b,lock+(1-lock)*f)
    const dx=ax+(tx-ax)*f-mid*(slack+recoil)
    const dy=ay+(ty-ay)*f+mid*(slack*.84+recoil+8*lift*sin(f*PI*2-p*8))
    open.lineTo(dx+(u-dx)*finish,dy+(v-dy)*finish)
   }
   c.save()
   c.globalAlpha=smooth(p/.11)*(1-smooth((p-.93)/.06))
   c.shadowColor='#2406029c';c.shadowBlur=5;c.shadowOffsetY=5+7*lift
   ribbon(c,open,3.45);c.restore()
   if(lock>0)cord(c,a,b,'red',lock)
   if(takeUp>0&&p<.94){
    const tail=new Path2D();tail.moveTo(ex,ey)
    tail.quadraticCurveTo(ex+(tx-ex)*.45-22*(1-finish),ey+(ty-ey)*.54,tx,ty)
    c.save();c.globalAlpha=1-smooth((p-.76)/.18);ribbon(c,tail,2.4);c.restore()
   }
   knot(c,a.x,a.y,1.15-.38*progress,'red')
  }
  if(!fly||p>.72)knot(c,x,y,1.15*(fly?smooth((p-.72)/.16):1),'red')
  c.save();c.translate(x,height);c.rotate(angle)
  c.shadowColor='#100904aa';c.shadowBlur=4+lift*7;c.shadowOffsetX=-7;c.shadowOffsetY=5+lift*23
  if(needle.naturalWidth)c.drawImage(needle,-12,-159,24,160)
  c.restore()
  const sway=sin(t*1.65)*4
  const pull=fly?smooth((p-.12)/.4)*(1-smooth((p-.76)/.24)):0
  c.save();c.translate(ex,ey)
  c.rotate(pull*(.24*sin(p*PI*2)-.38));c.scale(1-.57*pull,1-.72*pull)
  c.translate(-ex,-ey)
  for(let i=0;i<2;i++){
   const q=new Path2D()
   q.moveTo(ex,ey)
   q.bezierCurveTo(ex-24,ey-44+i*24,ex-58-sway,ey+34-i*6,ex-83,ey+31+i*5)
   q.bezierCurveTo(ex-110,ey+34+i*20,ex-113+sway*1.8,ey+65+i*4,ex-143+i*22,ey+78+sway+i*13)
   ribbon(c,q,2.25-i*.65)
  }
  c.restore()
  if(fly&&p>.84){
   const s=(p-.84)/.16
   c.save();c.globalAlpha=sin(s*PI)
   for(let i=0;i<15;i++){
    const r=13+s*(18+i%6*6),u=i*2.4
    c.fillStyle=i%3?'#ffdfa1':'#ac3523';c.beginPath()
    c.arc(x+cos(u)*r,y+sin(u)*r*.73,2.2-s,0,2*PI);c.fill()
   }
   c.restore()
  }
 }
 return {paths,draw}
})()
