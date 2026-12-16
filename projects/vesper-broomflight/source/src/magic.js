import * as T from 'three'
import {V,rand,noise,texture,softSpot,tau,cos,sin,mesh,clamp,mix} from './utils.js'

// Thin clouds layered through the valley, glowing paper lanterns, and distant swifts.
export function valley(scene,lite){
  const clouds=texture(256,128,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h)
    for(let i=0;i<w*h;i++){
      let x=i%w,y=i>>8
      const n=noise(x/27,y/29)*.57+noise(x/12,y/11)*.24+noise(x/5,y/4)*.13+rand(0,.06)
      const a=Math.max(0,1-((x-128)/128)**2-((y-64)/64)**2)
      data.data.set([255,255,255,Math.pow(a,2)*Math.max(0,n-.24)*270],4*i)
    }
    ctx.putImageData(data,0,0)
  })
  const wisps=[]
  for(let i=0;i<(lite?34:68);i++){
    let a=rand(0,tau),r=i<27?rand(88,162):rand(244,488)
    const mat=new T.SpriteMaterial({map:clouds,depthWrite:false,opacity:r<200?.39:.68,color:r<200?0x9a9bcf:0xd9b8cf,fog:false})
    const o=new T.Sprite(mat);o.position.set(sin(a)*r,r<200?rand(2,17):rand(5,69),cos(a)*r)
    if(o.position.z>100&&r<200)o.position.y*=.48
    o.scale.set(rand(96,192),rand(10,28),1)
    scene.add(o);wisps.push([o,o.position.x,a])
  }

  const lampGeo=new T.CylinderGeometry(.72,.53,1.51,8),light=softSpot()
  const lanterns=[],shade=new T.MeshBasicMaterial({color:new T.Color(4.7,1.58,.29)})
  const dark=new T.MeshBasicMaterial({color:0x64261d})
  const glowing=new T.SpriteMaterial({map:light,transparent:true,opacity:.65,blending:T.AdditiveBlending,depthWrite:false,color:new T.Color(1.9,.43,.03)})
  for(let i=0;i<(lite?23:45);i++){
    const paper=new T.Group();scene.add(paper)
    let x=rand(-160,175),y=rand(8,79),z=rand(-80,164)
    if(i<8)[x,y,z]=[[-57,57,132],[54,54,143],[82,80,92],[-53,46,151],[45,70,169],[-36,76,108],[64,39,106],[99,68,94]][i]
    paper.position.set(x,y,z)
    paper.scale.setScalar(rand(.46,.95))
    mesh(paper,lampGeo,shade)
    for(let h of [-.75,.76])mesh(paper,lampGeo,dark,0,h,0).scale.set(1.02,.09,1.02)
    const halo=new T.Sprite(glowing);halo.scale.setScalar(11);paper.add(halo)
    lanterns.push([paper,x,y])
  }

  const birds=[]
  const wing=new T.BufferGeometry()
  wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.61,.04,-.18,1.22,0,.19,.68,0,.07,.21,0,.21],3))
  wing.setIndex([0,1,4,1,3,4,1,2,3])
  const feather=new T.MeshBasicMaterial({color:0x201b2b,side:T.DoubleSide})
  for(let i=0;i<16;i++){
    const body=new T.Group(),l=mesh(body,wing,feather),r=mesh(body,wing,feather)
    scene.add(body);l.scale.x=-1
    body.rotation.y=-1.05;body.scale.setScalar(rand(.53,.96))
    birds.push([body,l,r,rand(-23,27),rand(-6,10),rand(-26,31)])
  }
  return t=>{
    for(const [o,x,s] of wisps)o.position.x=x+sin(t*.068+s)*14
    lanterns.forEach(([o,x,y],i)=>{
      o.position.setX(x+sin(t*.16+i)*3.8);o.position.y=y+sin(t*.27+i)*3.2
      o.rotation.z=sin(2*i+t*.9)*.13;o.rotation.y=cos(i+t*.27)
    })
    birds.forEach(([o,l,r,x,y,z],i)=>{
      const a=t*.087+i*.007-.56
      o.position.set(-46+sin(a)*96+x,85+y+sin(a*3)*4,cos(a)*89-19+z)
      o.rotation.y=a-Math.PI/2
      l.rotation.z=-(r.rotation.z=.19+.45*sin(t*5+i*.32)*Math.max(.1,sin(t*.9+i)))
    })
  }
}
function dust(scene,count,size){
  const geo=new T.BufferGeometry()
  const attr=(name,n)=>{const b=new T.BufferAttribute(new Float32Array(count*n),n);geo.setAttribute(name,b);return b}
  const pos=attr('position',3),data=attr('particle',2)
  const mat=new T.ShaderMaterial({
    uniforms:{scale:{value:size}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float scale;attribute vec2 particle;varying float brightness;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(scale*particle.x/(-mv.z),1.,64.);brightness=particle.y;}`,
    fragmentShader:`varying float brightness;void main(){
      vec2 p=gl_PointCoord-.5;float d=length(p)*2.;
      float light=exp(-6.*d)+.55*(1.-smoothstep(.0,.185,d));
      gl_FragColor=vec4(vec3(2.65,1.13,.21)*light,brightness);
    }`
  })
  const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;scene.add(cloud)
  return {pos,data,flush(){pos.needsUpdate=data.needsUpdate=true}}
}
export function motes(scene,lite){
  const count=lite?150:380,drift=dust(scene,count,150)
  const air=Array.from({length:count},()=>[rand(-42,42),rand(-31,31),rand(-42,42),rand(.33,1.25)])
  const tail=dust(scene,190,102)
  const sparks=Array.from({length:190},()=>({life:-1,p:new V(),v:new V()}))
  let last=new V()
  function burst(pos){
    for(const s of sparks){
      s.life=rand(.25,1.1);s.p.copy(pos).add(new V(rand(-5,5),rand(-5,5),rand(-5,5)))
      s.v.set(rand(-9,9),rand(-9,9),rand(-9,9))
    }
  }
  function step(t,dt,tip,move,first){
    air.forEach(([x,y,z,r],i)=>{
      // Wrap motes only when they leave the local volume so speed creates parallax.
      const a=x+1.2*sin(i+t*.42),b=y+cos(t*.5+i*3)
      drift.pos.setXYZ(i,a+84*Math.round((tip.x-a)/84),b+62*Math.round((tip.y-b)/62),z+84*Math.round((tip.z-z)/84))
      drift.data.setXY(i,r,Math.max(0,.43+.42*sin(i*4+t*2.5)))
    })
    if(tip.distanceToSquared(last)>24)last.copy(tip)
    sparks.forEach((s,i)=>{
      s.life-=dt
      if(s.life<0){
        s.p.copy(last).lerp(tip,rand());s.p.x+=rand(-.08,.08);s.p.y+=rand(-.06,.06)
        s.v.set(rand(-.44,.44),rand(-.49,.34),rand(-.37,.28));s.life=rand(.22,.92)
      }
      s.p.addScaledVector(s.v,dt)
      tail.pos.setXYZ(i,s.p.x,s.p.y,s.p.z)
      tail.data.setXY(i,.5+move*.6+.22*sin(i*4),first&&s.p.distanceToSquared(tip)<6?0:s.life*(.87+sin(t*10+i)*.3))
    })
    last.copy(tip);drift.flush();tail.flush()
  }
  return {step,burst}
}
