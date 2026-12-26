export function create(lane){return {s:0,v:0,time:0,thrust:0,lever:0,next:1,score:0,open:0,door:false,wait:0,count:0,auto:false,lane,horn:0,finished:false,penalty:0,flash:'',until:0,served:false}}
export function tell(st,text){st.flash=text;st.until=st.time+3}
export function limitAt(s,f,through=false){return Math.min(f.max,through?(s<480?100:s<1800?170:s<16200?320:190):s<480?100:s<4100?155:s<6400?200:s<7260?140:s<11600?320:s<12700?160:s<16050?180:250)}
export function driving(st,f,stops,wet){
 let distance=stops[st.next]-st.s,limit=limitAt(st.s,f,st.through),br=f.br*(wet?.84:1)
 let safe=Math.min(f.max,limit)/3.6
 for(let point of st.through?[16200]:[6400,11600])if(point>st.s)safe=Math.min(safe,Math.sqrt((limitAt(point,f,st.through)/3.6)**2+1.12*br*(point-st.s)))
 let stop=Math.sqrt(Math.max(0,1.19*br*distance))
 return {distance,limit,br,safe,stop,brakeAt:st.v**2/(1.19*br)+st.v*1.55}
}
export function doors(st,f,stops){
 if(st.finished)return
 let d=stops[st.next]-st.s
 if(st.door){
 if(st.wait>0)return
 st.door=false;st.count++;st.served=true;st.lever=0;st.thrust=0
 let pts=Math.round(1000-15*Math.abs(d));st.score+=pts
 tell(st,'Stop complete  +'+pts+'   •   Clear to depart')
 if(st.next===stops.length-1){st.finished=true;return}
 st.next++
 }else if(st.v<.18&&Math.abs(d)<=25){
 st.v=0;st.door=true;st.wait=f.freight?10:7;st.lever=0;st.thrust=0
 }else tell(st,'Stop within 25 m of the marker first')
}
export function step(st,f,stops,wet,dt){
 if(st.finished)return
 st.time+=dt
 let {distance:d,limit,br,safe,stop}=driving(st,f,stops,wet)
 st.open=Math.max(0,Math.min(1,st.open+dt*(st.door?1.18:-1.18)))
 if(st.door){st.wait=Math.max(0,st.wait-dt);if(st.auto&&st.wait===0)doors(st,f,stops);return}
 if(st.open>0)return
 let v=st.v,tau=f.freight?1.17:.52,traction=f.acc*(wet?.91:1)*Math.min(1,Math.max(.4,1.27-.89*v*3.6/f.max))
 let drag=.012+.000017*v*v
 let target=st.lever/8
 if(st.auto){
 if(d<1.25&&v<.18){doors(st,f,stops);return}
 let aim=Math.min(safe-(safe>=f.max/3.6?0:.38),stop)
 let desired=(aim-v)*1.52+drag
 if(stop<=safe&&v>1)desired-=.59*br
 target=Math.min(1,Math.max(-1,desired/(desired>0?traction:br)))
 st.lever=Math.round(target*8)
 }
 st.thrust+=(target-st.thrust)*(1-Math.exp(-dt/tau))
 let accel=st.thrust>=0?st.thrust*traction:-br*Math.abs(st.thrust)*(target===-1?1.14:1)
 st.v=Math.max(0,Math.min(f.max/3.6,v+(accel-drag)*dt))
 if(st.v<.15&&target<=0)st.v=0
 st.s+=dt*(v+st.v)*.5
 if(st.v*3.6>limit+3){st.penalty+=dt*4;st.score-=dt*4}
 if(st.s>stops[st.next]+25){
 tell(st,'Missed stop  −250');st.score-=250
 if(st.next===stops.length-1){st.finished=true;st.v=0}
 else st.next++
 }}

