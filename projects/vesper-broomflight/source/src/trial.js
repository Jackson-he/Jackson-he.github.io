import * as T from 'three'
import {mesh,V,sin,cos,tau,clamp} from './utils.js'
export const launch=new V(-83.5,43,220)
export const course=[
  [-83.5,43,159],[-83.5,31,91],[-83.5,20,23,6.8],[-106,43,-43],
  [-93,79,-111],[-40,111,-149],[30,141,-126],[34,161,-27],
  [66,110,56],[76,71,147],[23,57,207],[-53,43,205]
]
export function makeTrial(scene){
  const path=new T.Group()
  scene.add(path);path.visible=false
  const guide=document.querySelector('#guide'),dist=guide.querySelector('span'),arrow=guide.querySelector('svg')
  const ringMat=new T.MeshBasicMaterial({color:new T.Color(4,1.73,.28)})
  const accent=new T.MeshBasicMaterial({color:new T.Color(1.47,.69,.14)})
  const faded=new T.MeshBasicMaterial({color:0xf9c980,transparent:true,opacity:.29})
  const jewel=new T.OctahedronGeometry(.041)
  let from=launch
  const gates=course.map(([x,y,z,r=9.6])=>{
    const o=new T.Group();o.position.set(x,y,z);o.scale.setScalar(r);path.add(o)
    o.lookAt(from);from=o.position
    const core=mesh(o,new T.TorusGeometry(1,.021,8,96),ringMat)
    mesh(o,new T.TorusGeometry(1.089,.006,5,96),accent)
    for(let i=0;i<24;i++){
      let a=tau*i/24
      let g=mesh(o,jewel,ringMat,1.09*sin(a),1.09*cos(a))
      g.rotation.z=-a;g.scale.set(.55,i%6===0?4:1,.55)
    }
    return {o,core,normal:new V(0,0,1).applyQuaternion(o.quaternion),radius:r}
  })
  let index=0
  function set(i){
    index=i
    path.visible=i>=0&&i<gates.length
    guide.hidden=!path.visible
    gates.forEach(({o,core},j)=>{
      o.visible=j>=i&&j<i+2
      core.material=j===i?ringMat:faded
      o.children.forEach(child=>child.visible=j===i||child===core)
    })
  }
  const delta=new V(),project=new V()
  function passed(p){
    const {o,radius,normal}=gates[index]
    delta.subVectors(p,o.position)
    const d=delta.dot(normal)
    return Math.abs(d)<1.9&&delta.lengthSq()-d*d<radius*radius
  }
  function update(t,p,camera){
    const {o,radius}=gates[index]
    o.rotateZ(.29*sin(t*.83)-(o.userData.angle||0))
    o.userData.angle=.29*sin(t*.83)
    const d=p.distanceTo(o.position)
    project.copy(o.position).applyMatrix4(camera.matrixWorldInverse)
    const behind=project.z>0
    if(behind)project.z=-project.z
    project.z=Math.min(-1,project.z)
    const height=radius*innerHeight/(-2*project.z*Math.tan(camera.fov*Math.PI/360))
    project.applyMatrix4(camera.projectionMatrix)
    let x=project.x,y=-project.y
    const out=behind||Math.abs(x)>.81||Math.abs(y)>.76
    if(out){
      if(behind){x=Math.sign(x||1)*1.6;y*=.4}
      const factor=Math.max(Math.abs(x)/.8,Math.abs(y)/.65)
      x/=factor;y/=factor
    }
    arrow.style.visibility=out?'visible':'hidden'
    if(out)arrow.style.transform='rotate('+(Math.atan2(y,x)+Math.PI/2)+'rad)'
    guide.style.left=(.5+x*.5)*innerWidth+'px'
    guide.style.top=clamp((.5+y*.5)*innerHeight-(out?0:height+30),70,innerHeight-70)+'px'
    dist.textContent=Math.round(d)+' m'
  }
  return {set,passed,update}
}
