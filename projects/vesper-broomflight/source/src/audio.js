// Ambient fifths, filtered wind and a short celesta phrase. No media requests.
export function soundscape(){
  let ctx,volume,wind,filter,muted=true,beat=0,then=0
  const enabled=()=>!!ctx&&!muted
  function tone(freq,delay,duration,level,type='sine',attack=.035){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+delay
    osc.type=type;osc.frequency.value=freq;osc.connect(gain).connect(volume)
    gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(level,t+attack)
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration)
    osc.start(t);osc.stop(t+duration+.1)
  }
  function toggle(){
    if(!ctx){
      ctx=new AudioContext();volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination)
      const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),arr=buf.getChannelData(0)
      for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
      wind=ctx.createGain();wind.gain.value=.04
      const src=ctx.createBufferSource();src.buffer=buf;src.loop=true
      filter=ctx.createBiquadFilter();filter.frequency.value=300
      src.connect(filter).connect(wind).connect(volume);src.start()
    }
    muted=!muted;ctx.resume();volume.gain.setTargetAtTime(muted?0:.69,ctx.currentTime,.13)
    if(!muted)chime()
  }
  function chime(finish=false){
    if(enabled())(finish?[523.25,659.3,784,1046.5,1568]:[659.3,987.77]).forEach((f,i)=>{
      tone(f,.12*i,2,.106);tone(f*2.003,.12*i,1.5,.028)
    })
  }
  function step(speed){
    if(!enabled())return
    wind.gain.setTargetAtTime(.058+.42*speed,ctx.currentTime,.17)
    filter.frequency.setTargetAtTime(270+speed*1740,ctx.currentTime,.21)
    if(ctx.currentTime>=then){
      then=ctx.currentTime+3.8
      const hz=[146.83,130.81,98,110,146.83,174.61,130.81,110][beat++%8]
      for(const f of [hz*.5,hz,hz*1.5,hz*2.01])tone(f,0,11,.061,'sine',2.2)
      tone(hz*4,.55,5,.039);tone(hz*3,1.75,4,.03)
    }
  }
  return {enabled,toggle,step,chime,pause(){if(ctx)ctx.suspend()},resume(){if(ctx)ctx.resume()}}
}
