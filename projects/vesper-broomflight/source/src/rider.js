import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {V,mesh,rand,pick,texture,PI,tau,cos,sin,mix,softSpot} from './utils.js'

// Woven sun and crescent motif, with an embroidered double hem.
function brocade(){
  return texture(768,1024,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#641028');g.addColorStop(.27,'#b4243b');g.addColorStop(.74,'#861637');g.addColorStop(1,'#430f25')
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    for(let i=0;i<60000;i++){
      ctx.fillStyle=rand()<.5?'#fff1':'#0001';ctx.fillRect(rand(0,w),rand(0,h),rand(1,4),1)
    }
    ctx.strokeStyle=ctx.fillStyle='#ffc86a'
    for(let [a,b] of [[9,10],[27,2],[33,2],[67,3]]){
      ctx.lineWidth=b;ctx.strokeRect(a,a,w-2*a,h-2*a)
    }
    const diamond=(x,y,r)=>{
      ctx.beginPath();ctx.moveTo(x,y-r*1.6);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*1.6);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill()
    }
    for(let i=50;i<h;i+=32)for(let j of [49,w-49])diamond(j,i,6)
    for(let i=92;i<w-70;i+=26)diamond(i,h-49,6)
    ctx.translate(w/2,416)
    for(const [r,l] of [[140,4],[157,2],[101,3]]){
      ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=l;ctx.stroke()
    }
    ctx.beginPath();ctx.arc(0,0,88,-1.09,3.82);ctx.arc(13,-29,74,3.42,-.69,true);ctx.fill()
    diamond(6,-26,19)
    for(let i=0;i<32;i++){
      ctx.rotate(tau/32);diamond(0,-119,4)
      if(i%4===0){
        ctx.beginPath();ctx.moveTo(-18,-159);ctx.lineTo(0,-(i%8===4?223:278));ctx.lineTo(18,-159);ctx.stroke()
        diamond(0,-177,9)
      }else diamond(0,-165,4)
    }
    for(let sign of [-1,1]){
      ctx.beginPath();ctx.moveTo(0,356);ctx.bezierCurveTo(170*sign,211,257*sign,294,278*sign,521)
      ctx.quadraticCurveTo(90*sign,504,0,356);ctx.stroke()
      for(let k=0;k<18;k++)diamond(sign*rand(20,250),rand(300,490),rand(1,6))
    }
  })
}
const sphere=new T.SphereGeometry(1,24,16)
function silk(color,shine=9,specular=0x342032,props={}){
  const mat=new T.MeshPhongMaterial({color,shininess:shine,specular,...props})
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.1);
      outgoingLight+=vec3(.78,.36,.16)*rim*(.08+max(0.,-normal.x)*.78+max(0.,normal.y)*.4);
      #include <opaque_fragment>`)
  }
  return mat
}
function oval(parent,m,x,y,z,w,h,d,tilt=0){
  const o=mesh(parent,sphere,m,x,y,z);o.scale.set(w,h,d);o.rotation.x=tilt;return o
}
function tube(parent,m,points,r,n=16,sides=9){
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
  const g=new T.TubeGeometry(path,n,1,sides,false)
  const p=g.attributes.position
  for(let i=0;i<=n;i++){
    const a=i/n,u=path.getPointAt(a),f=typeof r==='number'?r:r(a)
    for(let j=0;j<=sides;j++){
      const k=i*(sides+1)+j
      p.setXYZ(k,u.x+(p.getX(k)-u.x)*f,u.y+(p.getY(k)-u.y)*f,u.z+(p.getZ(k)-u.z)*f)
    }
  }
  g.computeVertexNormals();return mesh(parent,g,m)
}
function arc(parent,m,x,y,z,r,width,rot=0){
  const o=mesh(parent,new T.TorusGeometry(r,width,8,32),m,x,y,z);o.rotation.x=rot;return o
}
function body(parent,mat,rings){
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[],n=28
  rings.forEach(([y,z,w,d],j)=>{
    for(let l=0;l<=n;l++){
      const a=tau*l/n,k=p.length/3
      p.push(w*sin(a),y,z+d*cos(a));uv.push(l/n,j/(rings.length-1))
      if(j*l)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
  })
  g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  return mesh(parent,g,mat)
}

export function createRider(scene){
  const root=new T.Group(),person=new T.Group(),hands=new T.Group(),broom=new T.Group()
  scene.add(root);root.add(person,hands,broom)
  const boots=silk(0x271c26,48,0x7f5a46),leather=silk(0x52372d,25,0x513128),coat=silk(0x243051,21),belt=silk(0x432430)
  const red=silk(0xab2136,11),wine=silk(0x5d122b),gold=silk(0xe3a457,59,0xffcb77,{emissive:0x462107})
  const skin=silk(0xf5af8a,15),trousers=silk(0x242136),wood=silk(0x643624,38,0x9b5c3f)
  const locks=[0xead7b5,0xdfbd9a,0xb18a70,0xffe9c2,0xc99e79].map(c=>silk(c,26,0xb69377))
  const magic=new T.MeshBasicMaterial({color:new T.Color(2.4,1.33,.35)})
  // Riding posture, weight over the saddle.
  body(person,coat,[[-.03,.02,.025,.1],[.02,.023,.187,.16],[.16,.022,.195,.14],[.26,-.04,.136,.116],[.39,-.11,.165,.128],[.51,-.19,.209,.142],[.605,-.235,.21,.128],[.67,-.25,.09,.087]])
  body(person,leather,[[.212,-.008,.173,.142],[.3,-.061,.16,.128]])
  for(let j of [.22,.285])body(person,gold,[[j,-.006-(j-.22)*.63,.174,.145],[j+.012,-.014-(j-.22)*.63,.174,.145]])
  oval(person,skin,0,.691,-.279,.084,.154,.083,-.24)
  for(let s of [-1,1]){
    const p=(x,y,z)=>[x*s,y,z]
    tube(person,trousers,[p(.097,.077,.045),p(.155,.018,-.1),p(.174,-.128,-.308)],a=>.117-a*.04)
    oval(person,trousers,...p(.175,-.127,-.299),.082,.096,.091)
    tube(person,boots,[p(.174,-.15,-.299),p(.182,-.29,-.18),p(.173,-.42,-.036),p(.159,-.525,.069)],a=>.056+.026*sin(.83+a*3.1))
    for(let [y,z,r] of [[-.22,-.24,.09],[-.41,-.04,.069],[-.456,.01,.06]]){
      arc(person,leather,...p(.18,y,z),r,.016,.79)
      oval(person,gold,...p(.18+r,y,z),.014,.019,.021)
    }
    oval(person,boots,...p(.16,-.539,.047),.064,.095,.078,.42)
    oval(person,boots,...p(.158,-.584,-.003),.067,.059,.144,-.53)
    oval(person,belt,...p(.16,-.621,.007),.07,.026,.153,-.49)
    oval(person,leather,...p(.163,-.608,.105),.061,.056,.052)
    const hand=p(.035,.152-s*.014,-.84+s*.082)
    tube(person,coat,[p(.181,.564,-.206),p(.245,.391,-.264),p(.254,.276,-.416)],a=>.099-.025*a)
    oval(person,coat,...p(.18,.56,-.211),.109,.106,.119)
    tube(person,coat,[p(.254,.28,-.406),p(.198,.232,-.57),hand],a=>.078-.035*a)
    tube(hands,boots,[p(.204,.237,-.552),p(.145,.193,-.672),hand],a=>.066-.012*a)
    tube(hands,gold,[p(.19,.228,-.576),p(.18,.221,-.597)],.068)
    oval(hands,boots,...hand,.056,.059,.094,-.18)
    for(let i=0;i<4;i++)oval(hands,leather,...p(.016,.108- .012*s,hand[2]+.024*i-.045),.042,.021,.014)
    oval(person,gold,...p(.25,.506,-.27),.027,.036,.053)
  }

  // High collar, layered hood, wind-swept silver hair tied with a gold clasp.
  oval(person,wine,0,.601,-.186,.279,.107,.204,-.26)
  oval(person,red,0,.651,-.225,.22,.094,.179,-.16)
  const head=new T.Group();head.position.set(0,.808,-.32);head.rotation.y=-.17;person.add(head)
  oval(head,skin,0,-.003,-.012,.131,.165,.142)
  oval(head,skin,0,-.073,-.052,.107,.11,.109)
  oval(head,skin,0,-.035,-.148,.023,.038,.034,-.36)
  for(let s of [-1,1]){
    oval(head,skin,s*.126,-.031,-.002,.025,.046,.028)
    oval(head,gold,s*.148,-.083,-.001,.012,.027,.012)
    oval(head,belt,s*.056,-.013,-.146,.017,.012,.01)
    oval(head,locks[2],s*.058,.012,-.145,.033,.006,.008)
  }
  oval(head,locks[2],0,.033,.013,.146,.16,.154)
  for(let i=0;i<38;i++){
    let u=i/37*2-1,s=u<0?-1:1,a=Math.abs(u)*1.73
    const l=rand(.98,1.09)
    tube(head,pick(locks),[[.124*sin(a)*s,.135*cos(a)+.005,-.087],[.137*sin(a)*s,.161*cos(a)+.044,-.014],[.108*sin(a)*s,.112*cos(a)+.051,.118],[.025*u,.052,.174]],t=>l*(.016+.012*sin(PI*t)))
  }
  for(let s of [-1,1])for(let i=0;i<4;i++){
    const v=rand(.04,.17)
    tube(head,pick(locks),[[.109*s,.091,-.075],[.145*s,.029,-.074],[s*(.129+v*.39),-.055,.098],[s*.14,-.03-v,.257+v]],t=>.014*(1-t)+.003)
  }
  arc(head,gold,0,.056,.166,.057,.014)
  oval(head,red,0,.055,.19,.062,.068,.066)
  const hair=new T.Group();hair.position.set(0,.049,.196);head.add(hair)
  for(let i=0;i<22;i++){
    const x=rand(-.055,.055),z=rand(.4,.77),v=rand(-.055,.051)
    tube(hair,pick(locks),[[0,0,0],[x,.067+v,.118],[x-.052,.013+v,.261],[x-.09,-.061+v,z*.75+.045],[x*2-.19,-.022+v*2,z]],t=>.003+.024*(1-t**1.4))
  }
  const cape=mesh(person,new T.PlaneGeometry(1,1,34,42),silk(0xffffff,16,0x8b4832,{map:brocade(),side:T.DoubleSide}))
  cape.frustumCulled=false
  const cPos=cape.geometry.attributes.position

  // Ashwood broomstick with a leather grip, carved ferrule and individual willow twigs.
  tube(broom,wood,[[0,.282,-1.64],[0,.241,-1.39],[0,.159,-.87],[0,-.026,-.19],[0,-.042,.31],[0,.007,.91]],t=>.027+.012*t,38,14)
  oval(broom,gold,0,.279,-1.637,.048,.052,.082,.2)
  oval(broom,magic,0,.295,-1.699,.033,.031,.041)
  tube(broom,leather,[[0,.128,-.71],[0,.161,-.86],[0,.193,-1.09]],.038)
  for(let [z,y] of [[-1.44,.247],[-1.36,.235],[-1.11,.196],[-.712,.126],[.47,-.029],[.53,-.023]]){
    arc(broom,gold,0,y,z,.039,.009,.12)
  }
  oval(broom,belt,0,-.004,0,.125,.046,.197)
  const straw=[0x351a18,0x653722,0x965026,0x43241b,0x955b3f,0xd28b42].map(c=>silk(c,19,0x693721))
  for(let i=0;i<112;i++){
    const a=tau*i/112,s=sin(a),c=cos(a),r=Math.sqrt(rand(.05,1)),L=rand(1.54,2.055)
    tube(broom,pick(straw),[[s*.044*r,.002+c*.044*r,.654],[s*.064*r,c*.071*r,.88],[s*.145*r,-.021+c*.165*r,1.24],[sin(a+.23)*.16*r,-.057+cos(a+.23)*.164*r,1.48],[s*.09*r,-.08+c*.105*r+rand(-.055,.043),L]],t=>.002+.022*(1-t*t),9,5)
  }
  tube(broom,leather,[[0,-.014,.597],[0,0,.74],[0,0,.973]],a=>.051+.056*a)
  for(let [z,r] of [[.63,.057],[.677,.066],[.812,.083],[.934,.1],[.997,.108],[1.046,.115]])arc(broom,gold,0,0,z,r,.012)
  for(let s of [-1,1])oval(broom,magic,.1*s,.01,.895,.015,.035,.041)
  const glow=new T.Sprite(new T.SpriteMaterial({map:softSpot(),color:0xffa039,transparent:true,opacity:.47,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.set(0,-.066,1.72);glow.scale.setScalar(.68);broom.add(glow)
  // Combine rigid parts by material, retaining separate transforms for hair, cloth and hands.
  for(const group of [broom,hands,person,head,hair]){
    const sets=new Map()
    for(const part of group.children){
      if(!part.isMesh||part===cape)continue
      if(!sets.has(part.material))sets.set(part.material,[])
      sets.get(part.material).push(part)
    }
    for(const [material,parts] of sets){
      if(parts.length<2)continue
      const geometries=parts.map(part=>{
        part.updateMatrix()
        return part.geometry.clone().applyMatrix4(part.matrix)
      })
      group.remove(...parts)
      mesh(group,mergeGeometries(geometries),material)
    }
  }
  const tip=new V()
  function animate(t,speed,bank,first){
    person.visible=!first
    glow.material.opacity=.43+speed*.39
    hair.rotation.z=.14*sin(t*3)-.16*bank
    hair.rotation.y=.15*sin(t*3.9)+bank*.18
    hair.rotation.x=-.11*speed+.083*cos(t*3.7)
    for(let i=0;i<cPos.count;i++){
      const u=(i%35)/17-1,v=Math.floor(i/35)/42,w=v**.8
      const wave=sin(v*9-t*(3.5+speed*3)+u*.84)
      const x=u*(.22+.36*w)+w*(-.22+(bank*.52+sin(t*2-v*6)*.13)*w)
      const y=.64-.25*Math.pow(v,.47)-.14*v+.27*v*speed +.16*wave*w+.038*sin(u*14+v*6-t*3)*(.4+w)-u*u*(.12+.21*v)+.07*u*v
      const z=-.177+v*(1.87+.16*cos(u*2.7)+.035*sin(u*12))+.08*wave*v
      cPos.setXYZ(i,x,y,z)
    }
    cPos.needsUpdate=true;cape.geometry.computeVertexNormals()
    return root.localToWorld(tip.set(0,-.073,1.8))
  }
  return {root,animate}
}
