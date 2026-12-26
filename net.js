// Two drivers on fixed parallel tracks. Each driver owns their own simulation.
// The same sequenced updates may arrive on several transports during failover.
export function room(code,host,id,weather,update){
 const key='rbwc4'+code,own=crypto.randomUUID().slice(0,12),topic='railborne/v4/'+code+'/'
 let other='',seen=-1,seq=0,last=0,lastSend=0,peer,con,closed=false,startAt=0,ready=false,remote=null,packet=null,transport='',bc
 const brokers=[],connected=new Set()
 function send(kind='tick'){
 if(closed)return
 const msg={kind,own,host,id,weather,seq:++seq,target:other,wait:startAt?Math.max(0,startAt-performance.now()):null,st:packet}
 try{bc?.postMessage(msg)}catch{}
 if(con?.open)try{con.send(msg)}catch{}
 if(!con?.open||seq%8===0||kind!=='tick')for(let b of connected)try{b.publish(topic+(host?'h':'g'),JSON.stringify(msg))}catch{}
 }
 function status(){
 let now=performance.now(),ok=!!remote&&now-last<5500
 update({ok,remote:ok?remote:null,online:connected.size>0||ready,transport,wait:startAt?startAt-now:null,weather})
 }
 function receive(m,how){
 if(closed||!m||m.own===own||m.host!==!host||typeof m.own!=='string'||(m.target&&m.target!==own)||!Number.isSafeInteger(m.seq)||!Number.isInteger(m.id)||m.id<0||m.id>7)return
 if(other&&m.own!==other&&performance.now()-last<7000)return
 if(other!==m.own){seen=-1;other=m.own}
 if(m.seq<=seen)return
 seen=m.seq
 if(m.kind==='leave'){remote=null;last=-9000;status();return}
 let now=performance.now();last=now;transport=how
 if(!host&&Number.isInteger(m.weather)&&m.weather>=0&&m.weather<=3)weather=m.weather
 if(!host&&!startAt&&Number.isFinite(m.wait)&&m.wait>=0&&m.wait<=4000)startAt=now+m.wait
 const s=m.st
 if(s&&[s.s,s.v,s.open,s.score,s.time,s.horn].every(Number.isFinite)&&s.s>=0&&s.s<19000&&s.v>=0&&s.v<100){
 if(remote?.horn!==s.horn&&remote&&s.horn>0&&packet&&Math.abs(packet.s-s.s)<300)update({horn:m.id})
 remote={id:m.id,s:s.s,v:s.v,open:s.open,score:s.score,time:s.time,horn:s.horn,at:now}
 }else if(!remote)remote={id:m.id,s:0,v:0,open:0,score:0,time:0,horn:0,at:now}
 status()
 }
 if(!new URLSearchParams(location.search).has("online"))try{bc=new BroadcastChannel(key);bc.onmessage=e=>receive(e.data,'Local')}catch{}
 function bind(c){
 c.on('error',()=>{});c.on('open',()=>{if(closed||con?.open){c.close();return}con=c;send('hello')})
 c.on('data',m=>{if(c===con)receive(m,'Direct')});c.on('close',()=>{if(c===con)con=null})
 }
 function dial(){if(!host&&ready&&!con?.open&&!closed)try{bind(peer.connect(key,{reliable:true}))}catch{}}
 try{
 peer=new Peer(host?key:undefined,{debug:0,config:{iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]}})
 peer.on('open',()=>{ready=true;dial();status()});peer.on('connection',bind);peer.on('error',()=>{});peer.on('disconnected',()=>{ready=false;if(!closed&&!peer.destroyed)try{peer.reconnect()}catch{}})
 }catch{}
 function relay(url){
 if(closed||con?.open&&connected.size>0)return
 try{const b=mqtt.connect(url,{reconnectPeriod:4200,connectTimeout:8000,keepalive:24,clean:true});brokers.push(b)
 b.on('error',()=>{});b.on('connect',()=>b.subscribe(topic+(host?'g':'h'),err=>{if(!err&&!closed){connected.add(b);send('hello');status()}}))
 b.on('message',(_,v)=>{if(v.length<1024)try{receive(JSON.parse(v.toString()),'Relay')}catch{}})
 b.on('close',()=>connected.delete(b))}catch{}
 }
 relay('wss://broker.emqx.io:8084/mqtt')
 let fallback=setTimeout(()=>relay('wss://broker.hivemq.com:8884/mqtt'),2500)
 let retry=setInterval(dial,8500),ticker=setInterval(()=>{if(performance.now()-lastSend>(packet?130:480)){send();lastSend=performance.now()}status()},100)
 send('hello')
 return {begin(){if(host&&remote&&performance.now()-last<5500&&!startAt){startAt=performance.now()+3200;send('go');status()}},
 sync(st){packet={s:st.s,v:st.v,score:Math.round(st.score),open:st.open,time:st.time,horn:st.horn};if(performance.now()-lastSend>97){send();lastSend=performance.now()}},
 close(){send('leave');closed=true;clearInterval(ticker);clearInterval(retry);clearTimeout(fallback);bc?.close();peer?.destroy();for(let b of brokers)b.end(true)}}
}
