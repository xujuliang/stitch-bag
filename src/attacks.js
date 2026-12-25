function makeAttacks(ctx,glow,mist,sparks,arc){
 const seal=new Image()
 seal.src='assets/items/seal.png'
 // Ritual attack uses the existing bell joint, seal icon and the shared particle pass.
 function toll(t){
  const pi=Math.PI,limit=v=>Math.max(0,Math.min(v,1))
  const charge=limit(t/.76)*limit((1.57-t)/.55)
  const originX=665,originY=666
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  glow(ctx,originX,originY,162,'#fe6b1a',charge*.45)
  glow(ctx,originX,originY,52,'#ffe490',charge*(.65+.25*Math.sin(27*t)))
  for(let i=0;i<3;i++){
   const p=(t-.39-i*.19)/.95
   if(p<=0||p>=1)continue
   const r=36+p*670
   arc(ctx,originX,originY,r,r*.92,(1-p)*.66)
   arc(ctx,originX,originY,r+9,r*.92+8,(1-p)*.23)
  }
  ctx.restore()
  for(let j=-1;j<=1;j++){
   const a=t-.08*Math.abs(j),p=limit((a-.65)/.67)
   const x=originX+Math.sin(a*4+j*2)*114*(1-p)-460*p
   const y=originY-210*Math.sin(limit(a/.96)*pi*.88)+414*p*p+60*j
   ctx.save();ctx.translate(x,y);ctx.rotate(.38*Math.sin(a*6+j)+p*.67)
   ctx.globalAlpha=limit(a*3.5)*limit((1.43-a)*8)
   ctx.drawImage(seal,-44,-58,88,116);ctx.restore()
  }
  if(t>1.32)sparks(ctx,205,1020,(t-1.32)/.62,true)
 }
 return {ready:seal.decode(),toll,impact:.975}
}


