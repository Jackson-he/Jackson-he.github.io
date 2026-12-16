import * as T from 'three'
import {Water} from 'three/examples/jsm/objects/Water.js'
import {V,noise,mesh,rand,texture,clamp} from './utils.js'
import skyURL from '../assets/alpenglow.png'

function waveNormals(){
  const n=256,a=new Float32Array(n*n)
  for(let i=0;i<a.length;i++){
    const x=i%n,z=i>>8
    for(let f=4;f<=128;f*=2){
      const u=x*f/n,v=z*f/n
      a[i]+=(noise(u,v)*(n-x)*(n-z)+noise(u-f,v)*x*(n-z)+noise(u,v-f)*(n-x)*z+noise(u-f,v-f)*x*z)/(f*n*n)
    }
  }
  const m=texture(n,n,(c)=>{
    const b=c.createImageData(n,n)
    for(let i=0;i<a.length;i++){
      const dx=a[(i&65280)|((i+1)&255)]-a[i],dz=a[(i+n)&65535]-a[i]
      b.data.set([clamp(128+dx*10000,0,255),clamp(128+dz*12500,0,255),244,255],4*i)
    }
    c.putImageData(b,0,0)
  },true)
  m.colorSpace=T.NoColorSpace;return m
}

export async function atmosphere(scene,renderer,lite){
  const skyMap=await new T.TextureLoader().loadAsync(skyURL)
  skyMap.colorSpace=T.SRGBColorSpace
  const sky=mesh(scene,new T.SphereGeometry(1800,44,22),new T.ShaderMaterial({
    uniforms:{panorama:{value:skyMap}},side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix * vec4(mat3(viewMatrix)*position,1.0);}`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D panorama;
      float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n(vec2 p){
        vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(ray);
        float az=atan(d.x,-d.z),height=asin(d.y);
        vec2 uv=vec2(1.-abs(fract(.205+az/6.283185)*2.-1.),.202+height*1.74);
        vec3 rgb=texture2D(panorama,uv).rgb;
        rgb=mix(rgb,vec3(.008,.016,.058),smoothstep(.82,1.3,uv.y));
        rgb=mix(vec3(.128,.146,.268),rgb,smoothstep(-.16,.015,uv.y));
        vec2 point=vec2(az,height)*92.;
        vec2 id=floor(point);
        float star=length(fract(point)-vec2(hash(id+11.),hash(id+31.)));
        rgb+=vec3(.92,.81,.64)*smoothstep(.94,1.,hash(id))*(1.-smoothstep(.01,.104,star))*smoothstep(.045,.36,height);
        vec3 moon=normalize(vec3(-.484,.234,-1.));
        float r=length(d-moon)/.047;
        rgb+=vec3(1.,.68,.36)*(.2*exp(-r*.77)+.24*exp(-abs(r-1.)*5.));
        vec2 f=vec2(d.x,d.y)*94.;
        float a=.6*n(f)+.33*n(f*2.6)+.14*n(f*8.);
        vec3 disc=vec3(1.26,1.14,.95)*(.49+.74*a)*(.84+.16*smoothstep(-.04,.04,d.y-moon.y));
        rgb=mix(rgb,disc,1.-smoothstep(.985,1.012,r));
        gl_FragColor=vec4(rgb,1.);
      }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-500
  scene.fog=new T.FogExp2(0x777ca3,.00154)
  const ambient=new T.HemisphereLight(0xb6caff,0x82637e,1.68)
  const sun=new T.DirectionalLight(0xffbc82,3.6)
  sun.position.set(-200,108,-94);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-210,right:210,top:184,bottom:-140,near:.1,far:560})
  sun.shadow.mapSize.setScalar(lite?1024:3072)
  sun.shadow.bias=-.00027;sun.shadow.normalBias=.145
  const fill=new T.DirectionalLight(0xabbcff,.47)
  fill.position.set(70,100,110)
  scene.add(ambient,sun,fill)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true

  const water=new Water(new T.PlaneGeometry(3500,3500),{
    textureWidth:lite?384:896,textureHeight:lite?256:512,waterNormals:waveNormals(),
    sunDirection:new V(-.48,.23,-1).normalize(),sunColor:0xffba7b,waterColor:0x163253,distortionScale:2.3,fog:true
  })
  water.rotation.x=-Math.PI/2
  const wm=water.material
  wm.uniforms.size.value=6
  wm.fragmentShader=wm.fragmentShader
    .replace('vec3( 0.1 ) + reflectionSample * 0.9','vec3(0.012,0.022,0.047) + reflectionSample * vec3(.74,.85,1.)')
    .replace('float rf0 = 0.3','float rf0 = 0.45')
    .replace('0.001 + 1.0 / distance','0.003 + 0.82 / (distance + 20.0)')
  scene.add(water)
  return t=>{wm.uniforms.time.value=t*.34}
}

// HDR scene, two-scale bloom, photographic highlight roll-off and a soft lens vignette.
export function compositor(renderer,scene,camera,lite){
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  const target=(samples=0)=>new T.WebGLRenderTarget(1,1,{type,samples,depthBuffer:false})
  const hdr=target(lite?0:2);hdr.depthBuffer=true
  const half=target(),a=target(),b=target(),wide=target(),wideB=target()
  const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const quad=mesh(screen,new T.PlaneGeometry(2,2),null)
  const make=(body)=>new T.ShaderMaterial({
    uniforms:{img:{value:null},stepUV:{value:new T.Vector2()},sceneTex:{value:hdr.texture},halo:{value:wide.texture},dash:{value:0}},
    vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D img,sceneTex,halo;uniform vec2 stepUV;uniform float dash;varying vec2 p;
    void main(){`+body+`}`
  })
  const filter=make(`vec3 c=texture2D(img,p).rgb;
    c*=smoothstep(.46,1.48,max(max(c.r,c.g),c.b));
    gl_FragColor=vec4(min(vec3(5.),c),1.);`)
  const blur=make(`vec3 col=texture2D(img,p).rgb*.227027;
    col+=.316216*(texture2D(img,p+1.384615*stepUV).rgb+texture2D(img,p-1.384615*stepUV).rgb);
    col+=.07027*(texture2D(img,p+3.230769*stepUV).rgb+texture2D(img,p-3.230769*stepUV).rgb);
    gl_FragColor=vec4(col,1.);`)
  const grade=make(`
    vec2 v=p-.5;float lens=dot(v,v);
    vec3 col=texture2D(sceneTex,p).rgb;
    if(dash>.02){
      vec3 sum=col;
      for(int i=1;i<6;i++)sum+=texture2D(sceneTex,p-v*float(i)*.012*lens*dash).rgb;
      col=sum/6.;
    }
    col+=texture2D(img,p).rgb*.28+texture2D(halo,p).rgb*.32;
    col*=1.12-.72*lens;
    col=pow(max(vec3(.0),col),vec3(1.065));
    col=col*(1.+col*.36)/(1.+col*.78);
    col=pow(col,vec3(.454545));
    col+=vec3(.006,.009,.023);
    col+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.018;
    gl_FragColor=vec4(col,1.);`)
  function run(src,dest,mat,x=0,y=0){
    quad.material=mat;mat.uniforms.img.value=src.texture
    mat.uniforms.stepUV.value.set(x/src.width,y/src.height)
    renderer.setRenderTarget(dest);renderer.render(screen,ortho)
  }
  return {
    size(w,h){
      hdr.setSize(w,h)
      for(let [t,d] of [[half,2],[a,4],[b,4],[wide,10],[wideB,10]])t.setSize(Math.ceil(w/d),Math.ceil(h/d))
    },
    render(boost){
      renderer.setRenderTarget(hdr);renderer.render(scene,camera)
      run(hdr,half,filter);run(half,a,blur,1.6);run(a,b,blur,0,1)
      run(b,wideB,blur,3);run(wideB,wide,blur,0,1.35)
      grade.uniforms.dash.value=boost;run(b,null,grade)
    }
  }
}
