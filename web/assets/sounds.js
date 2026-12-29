// Short local UI effects. No audio device is opened until a user gesture.
(() => {
  const button=document.getElementById('sound');
  const key='ecnu.sound';
  let ctx, output, noise, muted=false;
  try { muted=localStorage.getItem(key)==='off'; } catch {}
  function sync() {
    button.textContent=muted?'音效 关':'音效 开';
    button.setAttribute('aria-pressed',String(!muted));
    if(output) output.gain.value=muted?0:1;
  }
  sync();
  function unlock() {
    if(muted) return;
    try {
      if(!ctx) {
        ctx=new AudioContext();
        output=ctx.createGain();
        output.connect(ctx.destination);
        noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.16),ctx.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      }
      if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    } catch { button.hidden=true; }
  }
  // A fast pitch sweep gives the buttons a little mechanical snap. Filtered
  // noise makes a paper shuffle; each sound fades out before its source stops.
  function pulse(f0,f1,length,volume,delay=0) {
    const t=ctx.currentTime+delay;
    const envelope=ctx.createGain();
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.linearRampToValueAtTime(volume,t+.006);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+length);
    envelope.connect(output);
    const src=f0?ctx.createOscillator():ctx.createBufferSource();
    if(f0) {
      src.type='square';
      src.frequency.setValueAtTime(f0,t);
      src.frequency.exponentialRampToValueAtTime(f1,t+length);
      src.connect(envelope);
    } else {
      src.buffer=noise;
      const filter=ctx.createBiquadFilter();
      filter.type='bandpass';
      filter.frequency.value=f1;
      src.connect(filter).connect(envelope);
    }
    src.start(t);
    src.stop(t+length);
  }
  function play(cue) {
    if(muted || !output || document.hidden) return;
    switch(cue) {
      case 'click': pulse(720,330,.055,.04); break;
      case 'paper': pulse(0,1800,.15,.16); pulse(0,3200,.1,.11,.058); break;
      case 'meet': pulse(400,1260,.14,.041); pulse(820,1580,.1,.025,.1); break;
      case 'bonus': pulse(0,1100,.1,.24); pulse(560,1900,.24,.05); pulse(1220,2600,.16,.026,.13); break;
    }
  }
  button.onclick=()=>{
    muted=!muted;
    try { localStorage.setItem(key,muted?'off':'on'); } catch {}
    sync();
    unlock();
    play('click');
  };
  document.addEventListener('click',event=>{
    if(button.contains(event.target) || !event.isTrusted) return;
    unlock();
    if(event.target.closest('summary')) play('paper');
    else if(event.target.closest('button:enabled')) play('click');
  },true);
  window.campusSound=play;
})();
