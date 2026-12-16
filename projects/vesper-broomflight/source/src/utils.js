import * as T from 'three'
export const V=T.Vector3, PI=Math.PI, tau=2*PI, sin=Math.sin, cos=Math.cos
export const clamp=T.MathUtils.clamp, damp=T.MathUtils.damp, mix=T.MathUtils.lerp
let state=731990
export const rand=(lo=0,hi=1)=>{state=(1664525*state+1013904223)>>>0;return lo+(hi-lo)*state/4294967296}
export const pick=list=>list[Math.floor(rand()*list.length)]
export function texture(w,h,draw,repeat=false){
  let c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}
export function hash(x,z){
  let h=Math.imul(x,374761393)+Math.imul(z,668265263)
  h=Math.imul(h^(h>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/4294967296
}
export function noise(x,z){
  let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
  u*=u*(3-2*u);v*=v*(3-2*v)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
export function fbm(x,z){
  return .55*noise(x,z)+.26*noise(x*2.15,z*2.15)+.12*noise(x*4.6,z*4.6)+.07*noise(x*9.8,z*9.8)
}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
}
export function softSpot(){
  return texture(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [r,a] of [[0,1],[.08,.78],[.22,.39],[.5,.11],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,w,h)
  })
}
// Batch indexed geometry into a single static draw per surface material.
export class Batch {
  constructor(mat){this.mat=mat;this.pos=[];this.uv=[];this.idx=[];this.rgb=[]}
  vert(x,y,z,u,v,col){
    this.pos.push(x,y,z);this.uv.push(u,v)
    const c=col?.isColor?col:new T.Color(col)
    this.rgb.push(c.r,c.g,c.b)
    return this.pos.length/3-1
  }
  quad(a,b,c,d,col=0xffffff,w=1,h=1,u=0,v=0){
    let n=this.vert(...a,u,v,col)
    this.vert(...b,u+w,v,col);this.vert(...c,u+w,v+h,col);this.vert(...d,u,v+h,col)
    this.idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  // Cylindrical course, y marks the lower rim.
  round(x,y,z,r,R,h,col,segments=24,scale=9,start=0){
    const u=Math.max(1,Math.round(tau*r/scale))
    for(let i=0;i<=segments;i++){
      const a=start+i*tau/segments,s=sin(a),c=cos(a)
      const n=this.vert(x+s*r,y,z+c*r,u*i/segments,0,col)
      this.vert(x+s*R,y+h,z+c*R,u*i/segments,Math.hypot(h,R-r)/scale,col)
      if(i)this.idx.push(n-2,n,n+1,n-2,n+1,n-1)
    }
  }
  block(x,y,z,w,h,d,col,rot=0,scale=9){
    const s=sin(rot),c=cos(rot)
    const pt=(a,b,k)=>[x+a*c+k*s,y+b,z+k*c-a*s]
    const X=w*.5,Z=d*.5
    let b=[pt(-X,0,Z),pt(X,0,Z),pt(X,0,-Z),pt(-X,0,-Z)]
    let t=b.map(([a,l,k])=>[a,l+h,k])
    for(let i=0;i<4;i++)this.quad(b[i],b[(i+1)%4],t[(i+1)%4],t[i],col,(i%2?d:w)/scale,h/scale)
    this.quad(...t,col,w/scale,d/scale)
    this.quad(...b.reverse(),col,w/scale,d/scale)
  }
  finish(parent,cast=true,receive=cast){
    const g=new T.BufferGeometry()
    for(const [key,arr,size] of [['position',this.pos,3],['uv',this.uv,2],['color',this.rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
    g.setIndex(this.idx);g.computeVertexNormals()
    this.mat.vertexColors=true
    const m=mesh(parent,g,this.mat)
    m.castShadow=cast;m.receiveShadow=receive
    this.pos=this.uv=this.rgb=this.idx=null
    return m
  }
}
