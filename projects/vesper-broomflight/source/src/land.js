import * as T from 'three'
import {Batch,texture,rand,pick,noise,fbm,tau,cos,sin,mix,clamp,mesh,V} from './utils.js'

// Volumes shared by the broom and the chase camera. Tapered volumes follow roofs and cliffs.
export function space(){
  const forms=[]
  function disc(x,z,b,t,r,R=r){forms.push({x,z,b,t,r,R})}
  function box(x,z,b,t,w,d){forms.push({x,z,b,t,w:w/2,d:d/2})}
  function arch(x,z,b,t,w,d){forms.push({x,z,b,t,w:w/2,d:d/2,arch:true})}
  function solid(p,pad=.55,camera=false){
    if(camera ? p.y<.24 : (p.y<.95||p.y>206||p.x*p.x+p.z*p.z>510*510))return true
    for(const f of forms){
      if(p.y+pad<f.b||p.y-pad>f.t)continue
      let x=Math.abs(p.x-f.x),z=Math.abs(p.z-f.z)
      if(f.w){
        if(x>=f.w+pad||z>=f.d+pad)continue
        if(f.arch&&p.y+pad<f.b+(f.t-2.1-f.b)*Math.sqrt(Math.max(0,1-(x/f.w)**2)))continue
        return true
      }
      const r=mix(f.r,f.R,clamp((p.y-f.b)/(f.t-f.b),0,1))+pad
      if(x*x+z*z<r*r)return true
    }
    return false
  }
  return {disc,box,arch,solid}
}

function pineMap(){
  return texture(256,512,(c,w,h)=>{
    c.fillStyle='#514942';c.fillRect(125,66,6,446)
    function twig(x,y,size,a,depth,b){
      const dx=cos(a)*size,dy=sin(a)*size
      c.strokeStyle='rgb('+b*.62+','+b+','+b*.96+')'
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx*.6,y+dy*.7+size*.06);c.lineTo(x+dx,y+dy)
      c.lineWidth=depth*1.24+.95;c.stroke()
      if(depth)for(let j=0;j<11;j++){
        let k=rand(0,.97)
        twig(x+k*dx,y+k*dy+size*.044,size*rand(.15,.52)*(1-k*.68),a+rand(-1.4,.88),depth-1,b*rand(.81,1.16))
      }
    }
    for(let j=0;j<118;j++){
      const l=rand(0,.97),len=(.18+.82*l)*rand(59,116)
      const dir=rand()>.5?1:-1
      twig(128,1+l*433,len,dir>0?rand(-.27,.74):Math.PI-rand(-.27,.74),2,rand(83,159))
    }
  })
}
function rockMap(){
  return texture(512,512,(ctx,w,h)=>{
    const d=ctx.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      let x=i%w,z=i>>9
      let s=fbm(x/34,z/70),v=fbm(x/6+s*5,z/14+s*4)
      const q=90+110*s+64*v+rand(-19,19)+20*noise(x/3,z/4)-45*(Math.abs(v-.5)<.045)
      d.data.set([q,q,q,255],4*i)
    }
    ctx.putImageData(d,0,0)
  },true)
}
export function landscape(scene,collision,lite){
  const ground=new Batch(new T.MeshLambertMaterial({map:rockMap(),flatShading:true,side:T.DoubleSide}))
  const trees=new Batch(new T.MeshLambertMaterial({map:pineMap(),side:T.DoubleSide,alphaTest:.34}))
  const fir=(x,y,z,h,far)=>{
    const a=rand(0,tau),shade=new T.Color(pick([0x486573,0x688788,0x43556a,0x69888a])).multiplyScalar(rand(.55,1.1))
    for(let j=0;j<(far?1:2);j++){
      let dx=h*.265*cos(a+j*1.571),dz=h*.265*sin(a+j*1.571)
      trees.quad([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],shade)
    }
  }
  // Irregular concentric strata, steep near the water, gently rolling at the crown.
  const peaks=[]
  function crag(x,z,r,h,green=1,wild=false){
    const n=wild?44:r<9?12:r<30?27:56
    const seed=rand(45,300),top=wild?.21:.69
    const profile=wild?[[1,-.06],[.88,.22],[.72,.38],[.6,.52],[.4,.79],[.28,.89],[.12,.98],[0,1]]:[[1,-.09],[1,.035],[.93,.13],[.874,.34],[.82,.63],[.79,.852],[.733,.948],[top,1],[.43,1.009],[0,1.01]]
    let prev=[]
    profile.forEach(([q,e],j)=>{
      const row=[]
      for(let i=0;i<=n;i++){
        const a=tau*i/n,s=sin(a),c=cos(a)
        let rough=fbm(seed+s*3+e,c*3+e*.5)-.5
        let radius=r*q*(1+(wild?.62:.36)*rough+.115*(noise(17*s+seed,17*c+e*2)-.5))
        let px=x+radius*s,pz=z+radius*c
        let y=h*(e+(wild?.5:.14)*rough*(q>top?1:.05))+Math.min(1,r*.03)*rand(-1,1)
        if(j===0)y=-3
        const grassy=wild||e>.93
        const tint=new T.Color(grassy?0x486265:pick([0x655f6b,0x5f5a65,0x716d77,0x746f74]))
        tint.multiplyScalar((.43+.69*Math.max(e,0)+rough*.45)*rand(.7,1.22))
        const k=ground.vert(px,y,pz,(x+q*r*i*6/n)/16,(y+(1-q)*r)/16,tint)
        row.push(k)
        if(j&&i)ground.idx.push(prev[i-1],prev[i],k,prev[i-1],k,row[i-1])
        if(grassy&&i&&q>.2&&rand()<(lite?.46:.78)*green){
          fir(px,y-1.7,pz,rand(4,12)*(wild?1.5:clamp(r/10,.36,1)),wild)
        }
      }
      prev=row
    })
    collision.disc(x,z,-3,h+1,r*1.035,r*(wild?.13:.738))
    peaks.push({x,z,r,h})
  }
  // Distant mountain walls surround the lake.
  for(let i=0;i<58;i++){
    let a=tau*i/58,r=rand(670,885)
    crag(r*sin(a),r*cos(a),rand(135,274),rand(48,116),.72,true)
  }
  for(let i=0;i<35;i++){
    let a=tau*i/35,r=rand(387,540)
    crag(r*sin(a),r*cos(a),rand(76,157),rand(26,67),1,true)
  }
  for(const v of [
    [40,-15,87,44,.56],[6,8,48,36,.37],[83,8,55,29,.92],
    [115,-22,45,21],[39,52,27,24],[73,50,33,18],[10,40,17,24],
    [101,40,24,16],[116,23,25,18],[127,0,26,9],
    [-46,-37,44,33,.67],[-66,-39,28,14],[-80,-65,34,16],
    [-169,27,48,31],[-183,66,41,22],[-189,108,53,17],
    [-150,128,37,12],[150,116,49,22],[167,74,44,18],
    [126,142,34,16],[103,167,27,9],[145,178,36,24],
    [-118,185,49,20],[-95,165,27,14],[-91,120,27,7],
    [-205,-135,74,45],[-221,-83,49,23],[190,-140,68,28],
    [40,-241,91,47],[-4,-211,58,26],[0,318,64,26],
    [239,210,55,26],[-198,270,68,38]
  ])crag(...v)
  for(const {x,z,r,h} of peaks.slice(93)){
    for(let j=0;j<(r>30?13:5);j++){
      const a=rand(0,tau),f=r*rand(.87,1.12)
      crag(x+sin(a)*f,z+cos(a)*f,rand(3,11),rand(1,h*.46),.29)
    }
  }
  ground.finish(scene,true)
  trees.finish(scene,false,true)
}
