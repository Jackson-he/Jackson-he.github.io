import {clamp,PI} from './utils.js'
export const $=s=>document.querySelector(s)
export function formatTime(t){
  const ticks=Math.round(t*100)
  return String(Math.floor(ticks/6000)).padStart(2,'0')+':'+(ticks%6000/100).toFixed(2).padStart(5,'0')
}
const ctx=$('#heading').getContext('2d')
function compass(yaw){
  const a=yaw*180/PI
  ctx.clearRect(0,0,760,100)
  ctx.save();ctx.scale(2,2)
  const grad=ctx.createLinearGradient(0,0,380,0)
  for(const [k,v] of [[0,0],[.22,.53],[.5,.91],[.78,.53],[1,0]])grad.addColorStop(k,'rgba(246,214,151,'+v+')')
  ctx.fillStyle=grad;ctx.fillRect(0,32,380,.85)
  ctx.fillStyle='#f6ddaf';ctx.textAlign='center'
  for(let deg=Math.ceil((a-65)/5)*5;deg<a+65;deg+=5){
    const x=190+(deg-a)*2.92
    ctx.globalAlpha=clamp(1.35-Math.abs(deg-a)/47,0,1)
    const main=deg%45===0
    if(main){
      const card=deg%90===0
      ctx.fillStyle=card?'#fff2c8':'#f3ddbc';ctx.font=card?'bold 16px Georgia':'11px Georgia'
      ctx.fillText(['N','NE','E','SE','S','SW','W','NW'][(deg/45%8+8)%8],x,19)
    }
    const h=main?9:deg%15===0?6:3.6
    ctx.fillRect(x-.5,32-h,1,h)
  }
  ctx.globalAlpha=1;ctx.translate(190,38);ctx.rotate(PI/4)
  ctx.fillStyle='#f5d284';ctx.fillRect(-3.8,-3.8,7.6,7.6)
  ctx.fillStyle='#6d4927';ctx.fillRect(-1.8,-1.8,3.6,3.6);ctx.restore()
}
let timeout
export function toast(text,ms=1800){
  clearTimeout(timeout);$('#toast').textContent=text;$('#toast').classList.add('on')
  timeout=setTimeout(()=>$('#toast').classList.remove('on'),ms)
}
export function bindInput(game,audio){
  const keys=new Set(),joystick={x:0,y:0},stick=$('#stick'),canvas=$('#world')
  let drag=null,id=null
  function clear(){
    keys.clear();drag=null;id=null;joystick.x=joystick.y=0
    stick.firstElementChild.style.transform=''
    document.querySelectorAll('#touch button').forEach(o=>o.classList.remove('active'))
  }
  const full=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{toast('当前浏览器不支持全屏')}
  }
  const mute=()=>{
    try{audio.toggle()}catch{toast('此浏览器未启用音频');return}
    const enabled=audio.enabled()
    $('#mute use').setAttribute('href',enabled?'#sound-on':'#sound-off')
    $('#mute').ariaLabel=enabled?'关闭声音':'开启声音'
  }
  document.addEventListener('fullscreenchange',()=>{
    const enabled=!!document.fullscreenElement
    $('#full use').setAttribute('href',enabled?'#collapse':'#expand')
    $('#full').ariaLabel=enabled?'退出全屏':'全屏'
  })
  const view=()=>{game.first=!game.first;toast(game.first?'第一人称':'第三人称',1200)}
  const action={
    KeyM:mute,KeyF:full,KeyV:view,KeyR:()=>game.reset(game.racing),KeyP:()=>game.pause(),
    KeyH:()=>{$('#hud').classList.toggle('hide');if($('#hud').classList.contains('hide'))toast('按 H 恢复界面',1200)}
  }
  $('#pause').onclick=action.KeyP;$('#mute').onclick=mute;$('#full').onclick=full;$('#viewBtn').onclick=view
  $('#trial').onclick=()=>game.reset(!game.racing)
  $('#resume').onclick=()=>game.win?game.reset(true):game.resume()
  $('#switch').onclick=()=>game.reset(!game.racing)
  $('#reset').onclick=()=>game.reset(game.win?false:game.racing)
  $('#menu').oncancel=e=>{e.preventDefault();if(!game.win)game.resume()}
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(e.code==='Escape'){
      e.preventDefault()
      if(!e.repeat&&!game.win){if(game.paused)game.resume();else game.pause()}
      return
    }
    if(game.paused){
      if(e.code==='KeyP'&&!game.win&&!e.repeat)game.resume()
      return
    }
    if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault()
    keys.add(e.code)
    if(!e.repeat)action[e.code]?.()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  document.querySelectorAll('button').forEach(b=>b.addEventListener('click',e=>{if(e.detail)b.blur()}))
  window.addEventListener('blur',clear)
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!game.paused)game.pause()})
  canvas.onpointerdown=e=>{
    if(game.paused||e.button!==0)return
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  }
  canvas.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id||game.paused)return
    game.yaw+=(e.clientX-drag.x)*.0052
    game.look=clamp(game.look-(e.clientY-drag.y)*.004,-.82,.7)
    drag.x=e.clientX;drag.y=e.clientY
    game.input=true
  }
  canvas.onlostpointercapture=()=>drag=null
  stick.onpointerdown=e=>{id=e.pointerId;stick.setPointerCapture(id);stick.onpointermove(e)}
  stick.onpointermove=e=>{
    if(e.pointerId!==id)return
    const rect=stick.getBoundingClientRect()
    let x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const mag=Math.max(39,Math.hypot(x,y))
    joystick.x=x/mag;joystick.y=-y/mag
    stick.firstElementChild.style.transform='translate('+joystick.x*39+'px,'+-joystick.y*39+'px)'
  }
  stick.onlostpointercapture=()=>{id=null;joystick.x=joystick.y=0;stick.firstElementChild.style.transform=''}
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('active')}
    b.onlostpointercapture=()=>{keys.delete(b.dataset.key);b.classList.remove('active')}
  })
  const has=(...k)=>Number(k.some(v=>keys.has(v)))
  return {clear,
    sample(){
      const turn=clamp(has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')+joystick.x,-1,1)
      const thrust=clamp(has('KeyW','ArrowUp')-has('KeyS','ArrowDown')+joystick.y,-1,1)
      const lift=has('Space','KeyE')-has('KeyQ','KeyC')
      const dash=has('ShiftLeft','ShiftRight')
      return {turn,thrust,lift,dash,dragging:!!drag}
    }}
}
export function instruments(game){
  const km=Math.round(3.6*Math.hypot(game.speed,game.vertical))
  $('#speed').textContent=km;$('#arc').setAttribute('stroke-dasharray',Math.min(km/2,100)+' 100')
  $('#power').style.transform='scaleX('+game.charge+')';$('#alt').textContent=Math.round(game.pos.y)
  $('#keys').classList.toggle('quiet',km>15)
  if(game.racing)$('time').textContent=formatTime(game.time)
  compass(game.yaw)
}
