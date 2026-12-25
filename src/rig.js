// Joint-weighted cutout rig in the original 1254 px drawing coordinates.
// Bone weights are sampled once. A triangle renderer keeps file:// previews offline.
function makeRig(source){
 const S=1254,N=96,vertices=[],indices=[]
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 const ramp=(x,a,b)=>smooth((x-a)/(b-a))
 const bones=[]
 function bone(x,y,weight){
  const b={x,y,weight,dx:0,dy:0,a:0}
  bones.push(b);return b
 }
 const hip=bone(355,826,(x,y)=>ramp(y,1104,734))
 const neck=bone(782,581,(x,y)=>Math.max(ramp(y,470,278),ramp(x,663,914)*ramp(y,900,568)))
 const heel=bone(440,1000,(x,y)=>ramp(y,933,1090)*ramp(x,260,360)*ramp(x,580,526))
 // The two hooves keep rigid outlines. Blend leg weights above the fetlock,
 // and only in the transparent gap between near foreleg and rear hoof.
 const knee=bone(501,716,(x,y)=>{
  const z=Math.max(0,y-1000)
  const split=ramp(z,0,104)
  const inner=ramp(x,421+119*split,538+64*split)
  return inner*ramp(x,823,750)*ramp(y,495,1010)
 })
 const far=bone(958,960,(x,y)=>ramp(x,834,949)*ramp(y,796,1084))
 const bell=bone(860,660,(x,y)=>ramp(y,670,754)*ramp(y,801,766)*ramp(Math.abs(x-857),67,42))
 const locks=[
  [1080,507,110,347],[976,563,85,237],[762,510,74,152],
  [113,818,120,292],[249,714,112,246],[360,662,81,191],[730,732,128,265],
  [211,271,48,136],[448,280,54,162],[666,322,43,83],[837,134,36,109],[1017,199,52,133],[1160,305,40,143]
 ].map(([cx,cy,w,h],i)=>bone(cx,cy,(x,y)=>{
  const v=(y-cy)/h,axis=cx+(i>=3&&i<=5?-v*54:0)
  return ramp(v,0,.8)*ramp(v,1.36,.99)*ramp(Math.abs(x-axis)/w,1.27,.62)
 }))
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
  const x=i*S/N,y=j*S/N,links=[]
  for(const b of bones){const w=b.weight(x,y);if(w>0)links.push({b,w,u:x-b.x,v:y-b.y})}
  vertices.push({x,y,links})
  const a=i+j*(N+1)
  if(i<N&&j<N)indices.push(a,a+1,a+N+1,a+N+1,a+1,a+N+2)
 }
 const points=new Float32Array(vertices.length*2)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=S
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false})
 let paint
 if(gl){
  const program=gl.createProgram()
  function shader(type,src){
   const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(program,sh)
  }
  shader(gl.VERTEX_SHADER,'attribute vec2 pos,uv; varying vec2 p; void main(){p=uv;gl_Position=vec4(pos*vec2(2.,-2.)/1254.+vec2(-1.,1.),0.,1.);}')
  shader(gl.FRAGMENT_SHADER,'precision highp float; varying vec2 p; uniform sampler2D tex; void main(){gl_FragColor=texture2D(tex,p);}')
  gl.linkProgram(program);gl.useProgram(program)
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  for(const key of ['uv','pos']){
   const loc=gl.getAttribLocation(program,key)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0)
   if(key==='uv')gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices.flatMap(v=>[v.x/S,v.y/S])),gl.STATIC_DRAW)
  }
  paint=()=>{
   gl.clear(gl.COLOR_BUFFER_BIT);gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW)
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }
 }else{
  const ctx=canvas.getContext('2d')
  ctx.drawImage(source,0,0)
  const src=new Uint32Array(ctx.getImageData(0,0,S,S).data.buffer)
  const frame=ctx.createImageData(S,S),dst=new Uint32Array(frame.data.buffer)
  paint=()=>{
   dst.fill(0)
   for(let k=0;k<indices.length;k+=3){
    const a=indices[k],b=indices[k+1],c=indices[k+2]
    const x=points[a*2],y=points[a*2+1],u=points[b*2]-x,v=points[b*2+1]-y,r=points[c*2]-x,s=points[c*2+1]-y
    const det=u*s-v*r
    if(det<.01)continue
    const x0=Math.max(0,Math.ceil(x+Math.min(u,r,0))),x1=Math.min(S-1,x+Math.max(u,r,0))
    const y0=Math.max(0,Math.ceil(y+Math.min(v,s,0))),y1=Math.min(S-1,y+Math.max(v,s,0))
    const step=(k%6?-1:1)*S/N/det,ox=vertices[a].x,oy=vertices[a].y
    for(let j=y0;j<=y1;j++){
     let l=(x0-x)*s-(j-y)*r,m=(j-y)*u-(x0-x)*v
     for(let i=x0;i<=x1;i++,l+=s,m-=v)
      if(l>=-.001&&m>=-.001&&l+m<=det+.001)dst[j*S+i]=src[Math.floor(oy+m*step)*S+Math.floor(ox+l*step)]
    }
   }
   ctx.putImageData(frame,0,0)
  }
 }
 return function draw(ctx,t,atk,hit,ring=10){
  const pulse=(a,b,c,d)=>ramp(atk,a,b)*(1-ramp(atk,c,d))
  const crouch=pulse(0,.19,.19,.39),lift=pulse(.15,.64,.73,.975)
  const slam=pulse(.735,.975,1.025,1.68),kick=pulse(.24,.655,.698,.99)
  const hurt=ramp(hit,0,.09)*ramp(hit,.54,.09)
  const breath=Math.sin(t*1.92)
  const spring=(x,f)=>x<0?0:Math.sin(x*f)*Math.exp(-x*5)
  const jolt=spring(atk-.975,17)+spring(hit,19)
  hip.a=-.151*lift+.158*slam+.059*crouch-.067*hurt+.009*breath+.026*jolt
  hip.dx=-42*lift+58*slam-39*hurt
  hip.dy=21*crouch-35*lift+24*slam+5*breath
  neck.a=.077*lift+.11*slam-.1*hurt+.038*jolt+.012*Math.sin(t*1.92-.7)
  neck.dx=32*slam-11*lift
  neck.dy=40*lift+22*slam+10*jolt+5*Math.sin(t*1.92-.6)
  heel.dy=39
  knee.a=-.094*kick-.04*slam
  knee.dx=20*kick+31*slam;knee.dy=-141*kick-11*hurt
  far.a=-.124*lift;far.dx=14*lift+35*slam;far.dy=-103*lift
  bell.a=.094*Math.sin(t*3)+.28*jolt
  const toll=ramp(ring,0,.42)*ramp(ring,1.72,.69)
  bell.a+=.46*Math.sin(ring*18)*toll
  neck.a-=.119*toll
  neck.dy-=22*toll
  locks.forEach((b,i)=>{
   const wind=Math.sin(t*2.42-i*.78)+.42*Math.sin(t*4.31+i*2)
   const drag=spring(atk-.19-i*.009,10)-1.5*spring(atk-.965-i*.006,14)+spring(hit-i*.007,15)
   b.a=(i<3?.049:i<7?.037:.123)*wind+(i<7?.089:.24)*drag
   b.a+=toll*Math.sin(ring*10+i*.65)*(i<7?.075:.21);b.dy=(i<7?4:1)*wind
  })
  for(const b of bones){b.cos=Math.cos(b.a)-1;b.sin=Math.sin(b.a)}
  let n=0
  for(const pt of vertices){
   let x=pt.x,y=pt.y
   for(const {b,w,u,v} of pt.links){
    x+=w*(b.dx+b.cos*u-b.sin*v);y+=w*(b.dy+b.sin*u+b.cos*v)
   }
   points[n++]=x*.778;points[n++]=1062+(y-1230)*.778
  }
  paint();ctx.drawImage(canvas,0,0)
 }
}





