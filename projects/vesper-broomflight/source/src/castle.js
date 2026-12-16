import * as T from 'three'
import {Batch,texture,rand,pick,tau,sin,cos,mix,mesh,softSpot} from './utils.js'

function masonry(slate=false){
  return texture(512,512,(c,w,h)=>{
    c.fillStyle=slate?'#555867':'#797677';c.fillRect(0,0,w,h)
    const rows=slate?44:28,cols=slate?28:14
    for(let y=0;y<rows;y++)for(let x=-1;x<cols;x++){
      let a=(x+(y%2)*.5)*w/cols,b=h*y/rows
      const v=rand(140,222)
      c.fillStyle='rgb('+v+','+(v-3)+','+(v-5)+')'
      c.fillRect(a,b,w/cols-.85,h/rows-1)
      c.fillStyle='rgba(255,255,255,.22)';c.fillRect(a,b,w/cols,1.2)
      if(slate){c.fillStyle='rgba(13,15,23,.3)';c.fillRect(a,b,w/cols,3)}
    }
    for(let i=0;i<1200;i++){
      c.fillStyle='rgba(41,29,25,'+rand(.006,.085)+')'
      c.fillRect(rand(0,w),rand(0,h),rand(1,23),rand(4,120))
    }
    const data=c.getImageData(0,0,w,h)
    for(let k=0;k<data.data.length;k+=4){
      const q=rand(-27,27);for(let l=0;l<3;l++)data.data[k+l]+=q
    }
    c.putImageData(data,0,0)
  },true)
}
function lancet(){
  return texture(128,320,(c,w,h)=>{
    function arch(p){
      c.beginPath();c.moveTo(p,h-p);c.lineTo(p,104)
      c.quadraticCurveTo(p,50+p,64,p)
      c.quadraticCurveTo(w-p,50+p,w-p,104);c.lineTo(w-p,h-p);c.closePath()
    }
    for(const [p,col] of [[1,'#685445'],[6,'#2e2428'],[12,'#17141f'],[17,'#f9ac46']]){
      arch(p);c.fillStyle=col;c.fill()
    }
    arch(18);c.clip()
    let g=c.createLinearGradient(0,h,0,0)
    g.addColorStop(0,'#ea7527');g.addColorStop(.38,'#ffda81');g.addColorStop(1,'#f8892c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.strokeStyle='#55332b';c.lineWidth=2
    for(let i=-128;i<500;i+=31){
      c.beginPath();c.moveTo(0,i);c.lineTo(w,i-133);c.moveTo(0,i);c.lineTo(w,i+133);c.stroke()
    }
    c.lineWidth=7;c.strokeStyle='#372128';c.beginPath()
    c.moveTo(64,h);c.lineTo(64,138);c.quadraticCurveTo(64,111,14,82)
    c.moveTo(64,138);c.quadraticCurveTo(64,111,114,82)
    c.moveTo(0,215);c.lineTo(128,215);c.stroke()
    c.beginPath();c.arc(64,78,23,0,tau);c.stroke()
  })
}
function astrolabe(){
  return texture(512,512,c=>{
    c.translate(256,256)
    c.fillStyle='#130f23';c.beginPath();c.arc(0,0,255,0,tau);c.fill()
    for(let r of [252,235,208,154,144,102,49,20]){
      c.strokeStyle='#ffbc56';c.lineWidth=r===235?9:3;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    c.textAlign='center';c.font='bold 35px Georgia';c.fillStyle='#ffcf68'
    for(let i=0;i<60;i++){
      c.rotate(tau/60)
      c.fillRect(-2,-236,4,i%5===0?28:14)
      if(i%5===4)c.fillText(['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][Math.floor(i/5)],0,-164)
    }
    c.lineWidth=4
    for(let i=0;i<8;i++){
      c.rotate(tau/8);c.beginPath();c.moveTo(0,-143);c.lineTo(39,-42);c.lineTo(-39,-42);c.closePath();c.stroke()
    }
    c.rotate(.7);c.fillRect(-6,-196,12,240);c.rotate(-1.75);c.fillRect(-8,-135,16,178)
  })
}
export function citadel(scene,col){
  const stone=new Batch(new T.MeshLambertMaterial({map:masonry(),side:T.DoubleSide}))
  const tile=new Batch(new T.MeshLambertMaterial({map:masonry(true),side:T.DoubleSide}))
  const trim=new Batch(new T.MeshLambertMaterial({side:T.DoubleSide}))
  const glass=new Batch(new T.MeshBasicMaterial({map:lancet(),alphaTest:.45,side:T.DoubleSide}))
  const gold=new Batch(new T.MeshBasicMaterial({side:T.DoubleSide}))
  const halo=new Batch(new T.MeshBasicMaterial({map:softSpot(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
  const pale=0xa3978e,dark=0x4d4753,ledge=0x85787a,brass=0xba834b
  const walls=[0xcac2b8,0xd0bdb1,0xc1b4ac,0xb6aba9]
  const roofs=[0x344266,0x334166,0x393e5c,0x4f536f]
  function panel(batch,x,y,z,w,h,rot,c){
    const a=cos(rot)*w*.5,b=-sin(rot)*w*.5
    batch.quad([x-a,y,z-b],[x+a,y,z+b],[x+a,y+h,z+b],[x-a,y+h,z-b],c)
  }
  function win(x,y,z,h,rot,lit=rand()>.29,w=h*.39){
    const v=lit?rand(.63,1.92):.013
    panel(glass,x,y,z,w,h,rot,new T.Color(v*1.94,v*1.14,v*.74))
    if(lit){
      panel(halo,x+.16*sin(rot),y-h*.54,z+.16*cos(rot),h*1.68,h*2.08,rot,new T.Color(.34*v,.075*v,.009*v))
    }
  }
  const flags=[]
  function spire(x,y,z,r,h,flag=false){
    let c=pick(roofs)
    tile.round(x,y,z,r*1.2,r*.99,h*.117,c,20,7)
    tile.round(x,y+h*.117,z,r*.99,r*.04,h*.883,c,20,7)
    trim.round(x,y-.25,z,r*1.22,r*1.2,.3,dark)
    trim.round(x,y+h*.116,z,r*1.018,r*1.009,.12,ledge)
    if(r>2){
      for(const t of [.34,.69,.92]){
        const R=(1.116-1.076*t)*r+.072
        trim.round(x,y+t*h,z,R+.055,R,.18,t>.9?brass:dark,16)
      }
    }
    trim.round(x,y+h-.3,z,.13,.036,r*.56+1.1,brass,7)
    gold.round(x,y+h+.18,z,.18,.13,.39,new T.Color(1.12,.61,.22),8)
    if(flag){
      const f=mesh(scene,new T.PlaneGeometry(1,1,14,3),new T.MeshLambertMaterial({color:0xa72841,side:T.DoubleSide}),x,y+h+r*.56+.7,z)
      flags.push([f,r])
    }
  }
  function turret(x,y,z,r,h){
    stone.round(x,y,z,.14,r,r*1.65,pick(walls),12)
    stone.round(x,y+r*1.65,z,r,r,h,pick(walls),12)
    trim.round(x,y+h+r*1.65-.42,z,r,r*1.13,.44,pale,12)
    for(let i=0;i<5;i++){
      const a=tau*i/5
      win(x+r*sin(a),y+r*1.65+h*.34,z+r*cos(a),Math.min(h*.53,r*1.3),a)
    }
    spire(x,y+r*1.65+h,z,r,r*rand(2.2,3.7))
    col.disc(x,z,y,y+r*1.65+h+2*r,r)
  }
  function tower(x,z,base,top,r,H,type=0){
    const h=top-base,clr=pick(walls)
    col.disc(x,z,base,top,r*1.08)
    col.disc(x,z,top,top+H,r*1.17,.18)
    stone.round(x,base,z,r*1.1,r,h*.22,clr)
    stone.round(x,base+h*.22,z,r,r,h*.78,clr)
    for(const [y,b,B,k,c] of [[top-3,1,1.1,1,pale],[top-2,1.1,1.1,1.74,dark],[top-.26,1.14,1.12,.34,ledge],[top-9,1.04,1.02,.42,pale],[base+h*.22,1.04,1.04,.53,ledge]]){
      trim.round(x,y,z,r*b,r*B,k,c)
    }
    const n=Math.max(7,Math.floor(tau*r/3.2))
    for(let i=0;i<n;i++){
      let a=tau*i/n,s=sin(a),c=cos(a)
      trim.block(x+r*1.072*s,top-2,z+r*1.072*c,.54,1.75,.65,ledge,a)
      win(x+r*1.008*s,top-8.51,z+r*1.008*c,5.06,a,true,1.44)
      for(let y=top-14;y>base+h*.22+1;y-=6.4){
        if(type===2&&Math.abs(s)<.58&&y>top-28)continue
        if(i%2===0||type===1)win(x+(r+.024)*s,y,z+(r+.024)*c,3.26,a)
      }
      if(r>5&&i%2===1){
        trim.block(x+(r-.075)*s,base,z+(r-.075)*c,.48,h-9,.53,ledge,a)
      }
    }
    if(type===2){
      for(const sign of [-1,1]){
        let clock=mesh(scene,new T.PlaneGeometry(12.4,12.4),new T.MeshBasicMaterial({map:astrolabe(),alphaTest:.38,color:new T.Color(2.65,1.98,1.55)}),x,top-18,z+sign*(r+.42))
        if(sign<0)clock.rotation.y=Math.PI
      }
    }
    if(H>0){
      spire(x,top,z,r,H,type>0||rand()>.66)
      if(type>0){
        for(let i=0;i<4;i++){
          const a=tau*i/4+.7854
          turret(x+r*.97*sin(a),top-11,z+r*.97*cos(a),r*.242,rand(9,13))
        }
      }
    }else{
      trim.round(x,top,z,r*1.12,.001,.1,ledge)
      for(let i=0;i<n;i++)trim.block(x+r*sin(tau*i/n),top,z+r*cos(tau*i/n),1.44,1.55,1,ledge,tau*i/n)
    }
  }
  function hall(x,z,base,top,w,d,H,grand=false){
    const height=top-base
    stone.block(x,base,z,w,height,d,pick(walls))
    col.box(x,z,base,top,w+.56,d+.56)
    for(let i=0;i<4;i++)col.box(x,z,top+i*H/4,top+(i+1)*H/4,w*(1-.066*i),d*(1-.25*i))
    for(let i=0;i<4;i++){
      const a=tau*i/4,s=sin(a),c=cos(a),facade=i%2?d:w,R=(i%2?w:d)/2
      const n=Math.floor(facade/(grand?4:3.13)),gap=facade/n
      for(let j=0;j<n;j++){
        const u=(j+.5)*gap-facade/2,px=x+s*(R+.06)+u*c,pz=z+c*(R+.06)-u*s
        const h=grand?10.3:4.72
        win(px,top-h-1.55,pz,h,a,grand||rand()>.16,grand?2.65:1.57)
        for(let y=top-h-7;y>base+2;y-=5.8)win(px,y,pz,3.36,a)
        if(grand||j%2===1){
          let X=px+gap*.5*c,Z=pz-gap*.5*s
          trim.block(X,base,Z,.66,height+.8,1.27,ledge,a)
          if(grand)spire(X,top+.8,Z,.58,3.87)
        }
        if(i%2===0&&j%3===1&&H>5){
          let Z=pz-c*.48
          stone.block(px,top,Z,2.15,2.74,2.24,0xbcb2a3)
          win(px,top+.23,Z+c*1.15,2.2,a)
          spire(px,top+2.68,Z,1.28,3.6)
        }
      }
    }
    for(let [y,h,b] of [[top-1,.55,.65],[top-.34,.35,1.26],[top-(grand?12.8:7),.55,.77]]){
      trim.block(x,y,z,w+b,h,d+b,ledge)
    }
    const a=w*.5+1,b=d*.5+.9,r=w*.41,k=top+H,c=pick(roofs)
    tile.quad([x-a,top,z+b],[x+a,top,z+b],[x+r,k,z],[x-r,k,z],c,w/7,H/7)
    tile.quad([x+a,top,z-b],[x-a,top,z-b],[x-r,k,z],[x+r,k,z],c,w/7,H/7)
    for(let t of [-1,1])tile.quad([x+t*a,top,z+b],[x+t*a,top,z-b],[x+t*r,k,z],[x+t*r,k,z],c,d/7,H/7)
    trim.block(x,k,z,2*r+.25,.37,.42,brass)
    for(let j=-1;j<=1;j+=2){
      trim.round(x+j*r,k,z,.29,.04,grand?4:1.8,brass,8)
      if(H>6)stone.block(x+j*r*.7,k-5,z-1.5,1.76,7,1.85,pale)
    }
  }

  // Pointed viaducts. The arch is open all the way through.
  function bridge(x1,x2,z,y,n,depth){
    const span=(x2-x1)/n
    for(let i=0;i<n;i++){
      const x=x1+span*(i+.5),r=span*.41,spring=y-r*1.7-2
      col.arch(x,z,spring,y,span,depth)
      const pt=(t,b,k)=>[x-r*cos(t)*k,spring+r*1.7*sin(t)*k,z+b]
      for(let j=0;j<18;j++){
        const a=Math.PI*j/18,b=Math.PI*(j+1)/18
        for(let sign of [-1,1]){
          let d=sign*depth/2,p=pt(a,d,1),q=pt(b,d,1)
          stone.quad(p,q,[q[0],y,z+d],[p[0],y,z+d],0x988b88,(q[0]-p[0])/7,(y-p[1])/7)
          trim.quad(pt(a,d*1.025,1),pt(b,d*1.025,1),pt(b,d*1.025,1.079),pt(a,d*1.025,1.079),j%2?ledge:pale)
        }
        stone.quad(pt(a,depth/2,1),pt(b,depth/2,1),pt(b,-depth/2,1),pt(a,-depth/2,1),0x938583,.28,1)
      }
      for(let sign of [-1,1]){
        const X=x+sign*span/2
        if(sign<0&&i>0)continue
        stone.block(X,-2,z,span*.18,y+2,depth,0x978784)
        stone.block(X,-2,z,span*.24,spring+3,depth+1,0x998989)
        trim.block(X,spring,z,span*.28,.75,depth+1.65,pale)
        trim.block(X,y-3,z,span*.24,3.6,depth+.6,ledge)
        col.box(X,z,-1,y,span*.235,depth+1)
      }
      for(let s of [-1,1]){
        const Z=z+s*(depth/2-.15)
        trim.block(x,y,Z,span,1.05,.5,pale)
        for(let j=0;j<3;j++){
          const X=x+span*(j/3-.5)
          trim.block(X,y,Z,.65,2.6,.64,dark)
          gold.block(X,y+2.45,Z,.53,.92,.52,new T.Color(4,1.86,.42))
          trim.block(X,y+3.38,Z,.75,.19,.74,brass)
          panel(halo,X,y-.38,Z+s*.38,7,7,0,new T.Color(.76,.27,.047))
        }
      }
      trim.block(x,y-.46,z,span,.61,depth+.77,ledge)
    }
  }
  // Upper observatory and the gallery below.
  hall(38,-16,39,72,41,24,12)
  tower(33,-25,42,116,10.2,30,2)
  tower(52,-23,41,98,6.1,24,1)
  tower(16,-32,41,94,6.7,22)
  tower(62,-46,40,101,5.1,27,1)
  tower(10,-12,39,84,5,18,1)
  tower(48,-2,41,89,4.6,20)
  hall(45,-48,39,70,48,18,14,true)
  tower(18,-55,39,81,6,13)
  hall(20,11,35,65,46,19,16,true)
  tower(-4,13,32,76,6.36,22,1)
  tower(43,13,36,72,5,20)
  hall(63,13,31,60,38,17,12)
  tower(82,8,27,77,7.32,23,1)
  tower(94,-10,26,67,4.75,18)
  hall(81,-25,27,57,22,34,12,true)
  tower(104,-25,19,51,6.14,15)
  tower(77,-53,31,70,5.36,21)
  hall(-1,-16,32,55,21,40,10)
  tower(-13,-21,24,67,4.4,17)
  hall(26,32,28,49,57,13,10)
  tower(8,38,22,57,5.87,16)
  tower(34,39,23,53,5.8,0)
  tower(54,36,23,63,4.9,16,1)
  hall(76,36,15,39,37,12,8)
  tower(95,34,13,47,6,14)
  tower(117,14,10,37,3.65,12)
  // Western cloister and lake gate
  tower(-46,-42,32,78,6.7,23,1)
  tower(-59,-46,27,64,4.2,18)
  hall(-43,-28,28,51,32,14,11,true)
  tower(-27,-28,26,59,4.36,14)
  bridge(-53,-5,-13,43,2,5)
  bridge(-162,-5,23,36,7,6.5)
  tower(-8,23,26,56,4.5,15)
  tower(-160,23,25,55,5.6,17,1)
  tower(-178,15,25,49,4,15)
  hall(-171,30,28,43,20,17,9)
  for(const [x,z,h] of [[188,-144,28],[-198,-132,45],[38,-240,47],[-199,263,38],[243,205,26],[-7,306,26],[162,82,17],[-170,100,16]]){
    hall(x,z,h-5,h+10,21,12,9)
    tower(x+10,z,h-5,h+rand(21,34),4.1,16,1)
  }
  stone.finish(scene);trim.finish(scene);tile.finish(scene)
  glass.finish(scene,false);gold.finish(scene,false);halo.finish(scene,false)
  return time=>{
    for(const [f,r] of flags){
      const p=f.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const u=(i%15)/14,v=Math.floor(i/15)/3
        p.setXYZ(i,-u*r*.96,-v*r*.3+.16*sin(7*u-4*time)*u+.12*u,.58*sin(8*u-4*time)*u)
      }
      p.needsUpdate=true;f.geometry.computeVertexNormals()
    }
  }
}
