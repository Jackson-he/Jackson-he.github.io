import * as T from 'three'
import {V,sin,cos,clamp,damp} from './utils.js'
import {atmosphere,compositor} from './sky.js'
import {space,landscape} from './land.js'
import {citadel} from './castle.js'
import {createRider} from './rider.js'
import {valley,motes} from './magic.js'
import {makeTrial,launch,course} from './trial.js'
import {soundscape} from './audio.js'
import {$,toast,formatTime,bindInput,instruments} from './ui.js'

const lite=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.12,2200)
const collision=space(),audio=soundscape(),home=new V(-.85,72,229)
let renderer,fx,sky,flags,rider,trial,weather,dust,controls
let worldTime=0,last=0,cameraDist=6.2,resolution=1,slow=0,lastImpact=0
const recordKey='vesper-keep.trial.v1'
function resize(){
  let w=innerWidth||1,h=innerHeight||1
  const scale=Math.min(devicePixelRatio,Math.sqrt((lite?1150000:2460000)/(w*h)))*resolution
  const W=Math.round(w*scale),H=Math.round(h*scale)
  renderer.setSize(W,H,false);fx.size(W,H)
  camera.aspect=w/h;camera.updateProjectionMatrix()
}
const game={
  paused:false,win:false,first:false,racing:false,pos:home.clone(),
  yaw:0,heading:0,look:0,bank:0,speed:0,vertical:0,boost:0,charge:1,
  reset(racing=false,initial=false){
    this.racing=racing;this.win=false;this.input=false;this.empty=false
    this.pos.copy(racing?launch:home)
    this.yaw=this.heading=this.look=this.bank=this.speed=this.vertical=this.boost=this.time=this.gate=0
    this.charge=1;this.pose=racing?0:1;this.steer=0
    trial.set(racing?0:-1)
    $('#trial span').textContent=racing?'退出试炼':'光环试炼'
    $('#progress').hidden=!racing
    $('#rings').textContent='0 / '+course.length
    $('#hud').classList.remove('hide')
    if(!initial){
      if(racing)toast('依次穿过 12 道光环，移动后开始计时',2900)
      else toast('自由飞行 · 湖畔起点')
    }
    cameraDist=10;this.resume()
  },
  pause(win=false){
    if(this.paused)return
    this.paused=true;this.win=win;controls.clear()
    if(!win)audio.pause()
    $('#hud').classList.remove('hide')
    $('#menuTitle').textContent=win?'试炼完成':'飞行暂停'
    $('#resume').textContent=win?'再飞一次':'继续飞行'
    $('#reset').textContent=win?'返回自由飞行':this.racing?'重新挑战':'返回起点'
    $('#switch').textContent=this.racing?'退出试炼':'光环试炼'
    $('#switch').hidden=win
    $('#result').hidden=!win;$('#manual').hidden=win
    const mobile=getComputedStyle($('#stick')).display!=='none'
    $('#advice').textContent=win?'十二道光环全部点亮':mobile?'左侧摇杆控制前进和转向，右侧羽毛加速，箭头升降。':'按住鼠标拖动可转向或俯瞰，松开前进键可悬停。'
    $('#guide').hidden=true
    $('#menu').showModal();$('#resume').focus()
  },
  resume(){
    if($('#menu').open)$('#menu').close()
    $('#guide').hidden=!this.racing
    this.paused=false;controls.clear();audio.resume();last=performance.now()
  }
}

function checkGate(){
  if(!trial.passed(game.pos))return
  game.gate++
  const win=game.gate===course.length
  audio.chime(win);dust.burst(game.pos);trial.set(game.gate)
  $('#rings').textContent=game.gate+' / '+course.length
  game.charge=1;game.empty=false
  if(win){
    let best=Infinity
    try{
      best=Number(localStorage.getItem(recordKey))||Infinity
      if(game.time<best)localStorage.setItem(recordKey,String(game.time))
    }catch{}
    $('#result').textContent='用时 '+formatTime(game.time)+'\n'+(game.time<best?'个人新纪录':'最佳 '+formatTime(best))
    game.pause(true)
  }
}
const probe=new V()
function move(dt,elapsed=dt){
  const g=game,keys=controls.sample()
  const {turn,lift,dash,dragging}=keys
  let thrust=keys.thrust
  if(lift||turn||thrust||dash)g.input=true
  if(g.racing&&g.input)g.time+=elapsed
  g.pose=damp(g.pose,g.input||g.racing?0:1,3.4,dt)
  g.steer=damp(g.steer,turn,7.7,dt)
  if(!dragging)g.look=damp(g.look,0,3.4,dt)
  const fast=dash&&!g.empty&&thrust>=0
  if(fast)thrust=1
  g.charge=clamp(g.charge+dt*(fast?-.23:.147),0,1)
  if(g.charge<=0)g.empty=true
  if(g.charge>.25)g.empty=false
  g.boost=damp(g.boost,fast?1:0,4.7,dt)
  g.speed=damp(g.speed,thrust*(thrust<0?13:27+g.boost*24),thrust?2.45:3.35,dt)
  g.vertical=damp(g.vertical,lift*(18+g.boost*5),5.35,dt)
  g.yaw+=g.steer*dt*(1.39-g.boost*.25)
  g.heading=damp(g.heading,g.yaw,8.1,dt)
  g.bank=damp(g.bank,clamp((g.yaw-g.heading)*3,-.62,.62),5.5,dt)
  const p=g.pos
  // Substeps prevent tunnelling. Resolve components independently to glide along walls.
  const parts=Math.ceil(dt*75),step=dt/parts
  let impact=false
  for(let j=0;j<parts;j++){
    for(const [axis,amount] of [['y',g.vertical],['x',sin(g.yaw)*g.speed],['z',-cos(g.yaw)*g.speed]]){
      if(Math.abs(amount)<.003)continue
      probe.copy(p);probe[axis]+=amount*step
      if(!collision.solid(probe,1.12)){p.copy(probe);continue}
      impact=true
      if(axis==='y')g.vertical=0
    }
    if(g.racing&&g.input){
      checkGate()
      if(g.win)break
    }
  }
  if(impact){
    g.speed*=Math.exp(-dt*4.2)
    if(worldTime-lastImpact>3.8){
      lastImpact=worldTime
      if(p.y>=205||Math.hypot(p.x,p.z)>508)toast('已到达飞行边界，请转向')
      else if(p.y>1.1)toast('前方受阻 · 升高或转向',1300)
    }
  }
}
const focal=new V(),back=new V(),offset=new V(),right=new V()
function frameCamera(t,dt){
  const g=game,root=rider.root,portrait=Math.max(0,1-camera.aspect)
  const wave=.047*sin(t*1.65)+.014*sin(t*3.9)
  const pitch=g.vertical*.0115
  root.position.copy(g.pos);root.position.y+=wave
  root.rotation.set(pitch+.018*cos(t*1.7),-g.yaw-(g.first?0:g.pose*(.89-portrait*.46)),-g.bank*.9+.022*sin(1.83*t),'YXZ')
  const tip=rider.animate(t,Math.abs(g.speed)/51,g.bank,g.first)
  dust.step(t,dt,tip,g.boost,g.first)
  const a=g.first?g.yaw:g.heading
  back.set(-sin(a),0,cos(a));right.set(cos(a),0,sin(a))
  let tilt,dist
  if(g.first){
    camera.position.copy(g.pos).addScaledVector(back,.035).addScaledVector(right,-.081)
    camera.position.y+=.785+wave
    tilt=-.102+g.look+pitch*.93;dist=0
  }else{
    // Swing the camera around the rider while looking up or down.
    const aim=g.look+pitch*.82
    const length=(6.15+g.boost*.83+portrait*4.55)
    const orbit=.266-.031*g.pose-aim
    focal.copy(g.pos);focal.y+=.11+wave*.35
    offset.copy(back).multiplyScalar(cos(orbit)).addScaledVector(right,(.044+g.pose*.096)*(1-portrait*1.85))
    offset.y=sin(orbit);offset.normalize()
    dist=length
    for(let d=.32;d<=length;d+=.27){
      if(collision.solid(probe.copy(focal).addScaledVector(offset,d),.2,true)){
        dist=Math.max(.45,d-.33);break
      }
    }
    cameraDist=Math.min(dist,damp(cameraDist,dist,5,dt))
    camera.position.copy(focal).addScaledVector(offset,cameraDist)
    tilt=-.097+.031*g.pose+aim
  }
  root.visible=g.first||cameraDist>2.05
  camera.rotation.set(tilt,-a,-g.bank*(g.first?.23:.125),'YXZ')
  camera.fov=(g.first?68:52)+g.boost*10.5+portrait*16
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(g.racing&&!g.win)trial.update(t,g.pos,camera)
}
function tick(now){
  requestAnimationFrame(tick)
  if(game.paused)return
  const raw=(now-last)*.001,dt=clamp(raw,.001,.08)
  last=now
  if(worldTime>2&&raw<.25){
    slow=clamp(slow+(raw>.033?1:-.6),0,100)
    if(slow>70&&resolution>.65){resolution*=.86;resize();slow=0}
  }
  worldTime+=dt
  move(dt,Math.max(0,raw));frameCamera(worldTime,dt)
  sky(worldTime);flags(worldTime);weather(worldTime)
  instruments(game);audio.step(Math.hypot(game.speed,game.vertical)*.019)
  fx.render(game.boost)
}
async function start(){
  const canvas=$('#world')
  renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false})
  sky=await atmosphere(scene,renderer,lite)
  landscape(scene,collision,lite)
  flags=citadel(scene,collision);rider=createRider(scene);weather=valley(scene,lite)
  dust=motes(scene,lite);trial=makeTrial(scene)
  fx=compositor(renderer,scene,camera,lite);controls=bindInput(game,audio)
  resize();window.addEventListener('resize',resize)
  game.reset(false,true)
  tick(performance.now())
  $('#load').style.opacity='0'
  setTimeout(()=>$('#load').remove(),620)
}
start().catch(e=>{
  console.error(e)
  $('#load small').textContent='无法启动 3D 场景，请用支持 WebGL 2 的浏览器并开启硬件加速。'
})
