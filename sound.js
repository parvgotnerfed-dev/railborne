let ctx,master,lp,noise,echo,muted=false,railTime=0,braking=false
const bank={},loops={},notes=[]
const samples=['rail0','diesel1','horn2']
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
function gain(to,val=0){let n=ctx.createGain();n.gain.value=val;n.connect(to);return n}
function filter(type,hz,to){let n=ctx.createBiquadFilter();n.type=type;n.frequency.value=hz;n.connect(to);return n}
function play(buffer,volume,rate=1,repeat=false,to=lp,offset=0){
 let n=ctx.createBufferSource(),g=gain(to,volume);n.buffer=buffer;n.loop=repeat;n.playbackRate.value=rate;n.connect(g);n.start(0,offset);return {n,g}}
function oscillator(f,type='sine'){let n=ctx.createOscillator(),g=gain(lp);n.type=type;n.frequency.value=f;n.connect(g);n.start();return {n,g}}
function fade(param,v,t=.068){param.setTargetAtTime(v,ctx.currentTime,t)}
export function startSound(){
 if(ctx){ctx.resume();return}
 ctx=new AudioContext()
 let comp=ctx.createDynamicsCompressor();comp.connect(ctx.destination)
 master=gain(comp,muted?0:.83);lp=filter('lowpass',14000,master)
 let delay=ctx.createDelay();delay.delayTime.value=.182;echo=gain(delay,0);lp.connect(echo);delay.connect(master);delay.connect(gain(delay,.33))
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 for(let [name,hz] of [['wind',750],['rush',290],['rain',3700],['brake',2200]])loops[name]=play(noise,0,1,true,filter('bandpass',hz,lp),Math.random())
 for(let f of [55,110,220,470,1550,2030])notes.push(oscillator(f))
 samples.forEach(async (s,i)=>{try{
 let b=await ctx.decodeAudioData(await (await fetch('./'+s+'.mp3')).arrayBuffer());bank[i]=b
 if(i<2){
 let n=Math.floor(b.sampleRate*.42)
 for(let j=0;j<b.numberOfChannels;j++){let a=b.getChannelData(j);for(let k=0;k<n;k++)a[b.length-n+k]=a[b.length-n+k]*(1-k/n)+a[k]*k/n}
 let sound=play(b,0,1,true);sound.n.loopStart=n/b.sampleRate;loops[i]=sound}
 }catch(e){console.warn('Sample unavailable',s)}})
}
export function mute(){muted=!muted;if(master)fade(master.gain,muted?0:.83);return muted}
export function silence(){if(ctx)ctx.suspend()}
function burst(hz,vol,duration,delay=0){
 let f=filter('bandpass',hz,lp),g=gain(f,0),n=ctx.createBufferSource();n.buffer=noise;n.connect(g)
 let t=ctx.currentTime+delay;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);n.start(t);n.stop(t+duration+.02)}
function ping(hz,vol,duration,delay=0){
 let n=oscillator(hz),t=ctx.currentTime+delay;n.g.gain.setValueAtTime(vol,t);n.g.gain.exponentialRampToValueAtTime(.0001,t+duration);n.n.stop(t+duration+.01)}
export function doorsSound(close){if(!ctx)return;burst(3100,.33,1.6);burst(240,.57,.3,.68);if(close)for(let i=0;i<3;i++)ping(892,.082,.28,.28*i)}
export function honk(f,far=false){if(!ctx)return
 let rate=[1.32,1.14,.98,.77,1.22,.84,1.26,.72][f.id]
 if(bank[2])play(bank[2],far?.39:1.22,rate,false,lp,.23)
 else for(let hz of [273,353,441])ping(hz*rate,.18,2)
}
export function mix(st,f,cab,rain,tunnel,passing){
 if(!ctx)return
 let v=st.v,p=clamp(st.thrust),b=clamp(-st.thrust),d=f.engine==='Diesel',x=clamp(v/28)
 fade(lp.frequency,cab?3450:14500);fade(echo.gain,tunnel?.56:.07)
 for(let [k,vol] of Object.entries({0:2.52*Math.sqrt(x),1:d?1.23+p*1.12:0,wind:.008+clamp(v/80)*.19,rain:rain?.069:0,rush:passing*.82,brake:b*clamp(v/6)*.12})){
 let l=loops[k];if(!l)continue;fade(l.g.gain,vol);if(k==='0'||k==='1')fade(l.n.playbackRate,k==='0'?clamp(.34+v/36,.34,1.87):.73+.41*p,.18)}
 let motor=(.007+.031*p)*(d?.24:1),squeal=clamp(1-v/16)*clamp(v/2)*b
 notes.forEach(({n,g},i)=>{fade(g.gain,[.027,motor,motor*.47,motor*.26,squeal*.032,squeal*.021][i]);fade(n.frequency,[48+9*p,74+v*4.8,148+v*9.6,303+v*11.2,1490+v*12,2110-v*14][i])})
 if(st.s<railTime-28)railTime=st.s
 if(st.s>=railTime&&v>1){railTime=st.s+18;for(let t of [0,2.28/v]){burst(208,.47*x,.21,t);burst(1740,.19*x,.088,t);ping(79,.098*x,.18,t)}}
 if(braking&&b<.15)burst(2370,.23,.92)
 if(b>.45)braking=true;else if(b<.15)braking=false
}
