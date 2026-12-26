import {fleet,stops,names,render,select,climate,views,underground,lighter} from './scene.js?v=3'
import {room} from './net.js?v=3'
import {create,step,doors,driving} from './physics.js?v=4'
import * as audio from './sound.js?v=3'
const $=id=>document.getElementById(id),click=(id,fn)=>$(id).onclick=fn,txt=(id,t)=>{if($(id).textContent!==String(t))$(id).textContent=t}
let through=false,route=stops,stations=names
let id=0,f=fleet[0],st,weather=0,mode=0,net,remote,partner,host=false,paused=false,finished=false,lastHorn=-10,lastAuto=false
const weatherNames=['Golden hour','Clear day','Monsoon','Blue hour'],modal=$('modal'),pad=x=>('0'+Math.floor(x)).slice(-2)
function icon(f){
 const hex=c=>'#'+c.toString(16).padStart(6,'0'),p=hex(f.paint),a=hex(f.trim),n=f.nose*4
 let svg='<svg viewBox="0 0 134 38"><g fill="#070e18"><rect x="8" y="27" width="122" height="6"/>'
 for(let x of [18,26,60,68,90,98,118,126])svg+='<circle fill="#637182" cx="'+x+'" cy="32" r="3.5"/>'
 svg+='</g><path fill="'+p+'" d="M2 29V24Q'+(n+2)+' 5 '+(n+9)+' 6H78V29Z"/><path fill="'+a+'" d="M3 21H78V25H3Z"/><path fill="#132133" d="M'+(5+n*.6)+' 15 L'+(9+n)+' 8h10v7Z"/>'
 for(let x=23+n;x<72;x+=f.nose?10:4)svg+='<rect x="'+x+'" y="10" width="'+(f.nose?8:2)+'" height="7" fill="#162336"/>'
 svg+='<path fill="'+(f.freight?f.id===3?'#bb503a':'#6e5551':p)+'" d="M80 8H132V29H80Z"/>'
 for(let x=83;x<130;x+=f.freight?5:10)svg+='<rect x="'+x+'" y="11" width="'+(f.freight?2:7)+'" height="'+(f.freight?16:7)+'" fill="#162436"/>'
 return svg+(f.freight?'':'<path fill="'+a+'" d="M80 21H132V25H80Z"/>')+'</svg>'
}
fleet.forEach((f,i)=>{let b=document.createElement('button');b.innerHTML=icon(f)+f.a+' '+f.b;b.onclick=()=>choose(i);$('fleet').append(b)})
function choose(n){
 id=(n+fleet.length)%fleet.length;f=fleet[id];select(id)
 $('title').innerHTML=f.a+' <br>'+f.b
 txt('desc',f.type+'  ·  '+f.engine+(through?'  ·  Nonstop to Mandovi':''));txt('max',f.max);txt('mass',f.m.toLocaleString());txt('cars',f.n);txt('index','0'+(id+1)+' / 08')
 Array.from($('fleet').children).forEach((b,i)=>b.classList.toggle('on',i===id))
 $('fleet').children[id].scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})
}
click('next',()=>choose(id+1));click('prev',()=>choose(id-1))
function setWeather(i){weather=i;climate(i);txt('weather',weatherNames[i]);$('rain').hidden=i!==2}
click('service',()=>{through=!through;txt('service',through?'Nonstop':'All stops');route=through?[0,stops.at(-1)]:stops;stations=through?[names[0],names.at(-1)]:names;choose(id)})
click('weather',()=>setWeather((weather+1)%4))
function dialog(title,body){$('content').innerHTML='<h2>'+title+'</h2>'+body;if(!modal.open)modal.showModal()}
function dismiss(){if(!st){net?.close();net=remote=partner=null;audio.silence()}if(finished){home();return}paused=false;modal.close()}
click('close',dismiss);modal.oncancel=e=>{e.preventDefault();dismiss()}
function how(){dialog('Driving the coast',`<p><b>Sagar Central → Mandovi Jn</b><br>18.3 km · Six stops · 13–24 minutes. Click All stops on the train selector to switch to a nonstop run.</p><p>Use <b>W / S</b> or the slider for power and brake. <b>X</b> coasts. <b>Space</b> applies full brake. Watch the speed limit and the braking distance.</p><p>Stop within <b>25 m</b> of each marker. Press <b>D</b> to open doors or handle freight. After the countdown press D again to depart. A perfect stop earns 1,000 points. Misses cost 250 and speeding costs 4 per second.</p><p><b>C</b> switches camera. Drag to look around, scroll to zoom and double-click to reset. <b>H</b> sounds the horn. <b>A</b> toggles automatic driving.</p><button id="ok" class="red">Got it</button>`);click('ok',dismiss)}
click('guide',how)
function begin(multiplayer=false){
 audio.startSound();modal.close();$('home').hidden=true;$('hud').hidden=false;st=create(multiplayer&&!host?4.45:-4.45)
 st.through=through;lastHorn=-10;mode=0;paused=false;finished=false;lastAuto=false;partner=null;txt('peer','');paint()
}
function home(){st=null;paused=false;finished=false;net?.close();net=partner=remote=null;modal.close();audio.silence();$('home').hidden=false;$('hud').hidden=true;history.replaceState(null,'',location.pathname)}
click('solo',()=>begin())
function multi(code=''){
 dialog('Multiplayer',`<p>Drive side by side on the same line. Choose your train before joining. The host sets the weather.</p><button class="red" id="create">Create room</button><hr><label>JOIN A DRIVER</label><div class="row"><input id="joincode" maxlength="6" autocomplete="off" placeholder="Code"><button id="join">Join room</button></div><p id="msg">Two drivers • Direct connection with public relay fallback. Only game data is shared.</p>`)
 $('joincode').value=code
 click('create',()=>connect(true,Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')))
 click('join',()=>{let v=$('joincode').value.trim().toUpperCase();if(/^[A-Z0-9]{6}$/.test(v))connect(false,v);else txt('msg','Enter a six-character code.')})
 $('joincode').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
click('multi',()=>multi())
function connect(isHost,code){
 audio.startSound();host=isHost;remote=null
 dialog(host?'Your room':'Joining room','<small>ROOM CODE</small><p id="code">'+code+'</p><button id="copy">Copy invite link</button><p id="status">Connecting…</p><div class="row"><button id="back">Back</button>'+(host?'<button class="red" disabled id="depart">Start together</button>':'')+'</div>')
 click('copy',async()=>{let url=location.origin+location.pathname+'?room='+code;try{await navigator.clipboard.writeText(url);txt('copy','Link copied')}catch{txt('copy','Share code '+code)}})
 click('back',()=>{net?.close();net=remote=null;multi()})
 if(host)click('depart',()=>{audio.startSound();net.begin()})
 let since=performance.now()
 net=room(code,host,id,weather,data=>{
 if(data.horn!==undefined){audio.honk(fleet[data.horn],true);return}
 remote=data.remote
 if(st)return
 if(!host&&data.weather!==weather)setWeather(data.weather)
 if(host)$('depart').disabled=!data.ok||data.wait!==null
 if(data.wait!==null){
 if(data.wait<=0){begin(true);return}
 txt('status','Departing in '+Math.ceil(data.wait/1000)+'…')
 }else if(data.ok){let r=fleet[remote.id];txt('status',r.a+' '+r.b+' connected · '+data.transport+(host?'':' · Waiting for host'))}
 else txt('status',(data.online?host?'Waiting for a second driver…':'Looking for host…':'Connecting…')+(performance.now()-since>15000?' Check the code or try another network.':''))
 })
}
function pause(){
 if(modal.open){dismiss();return}
 if(!st||finished)return
 paused=!net;if(paused)audio.silence()
 dialog(paused?'Service paused':'Service running','<p>'+stations[st.next-1]+' → '+stations[st.next]+'<br>'+Math.round(st.score)+' points · '+st.count+' stops</p><p>'+(net?'Both trains keep moving while this menu is open.':'W / S power and brake · X coast · Space full brake · D doors · H horn · A auto · C camera')+'</p><div class="row"><button class="red" id="resume">Resume</button><button id="exit">Leave service</button></div>')
 click('resume',dismiss);click('exit',home)
}
modal.addEventListener('close',()=>{if(st&&!finished&&!paused)audio.startSound()})
click('pause',pause)
function finish(){
 finished=true;audio.silence()
 const key='railborne.best.'+id+(through?'.nonstop':''),pts=Math.round(st.score);let best=pts
 try{best=Math.max(pts,Number(localStorage.getItem(key)||0));localStorage.setItem(key,best)}catch{}
 dialog('End of the line','<small>MANDOVI JN</small><h1>'+pts+'</h1><p>points · Best with this train '+best+'</p><p>'+st.count+' / '+(route.length-1)+' stops served · '+pad(st.time/60)+':'+pad(st.time%60)+'<br>Speeding penalty '+Math.round(st.penalty)+' points</p><button id="again" class="red">Return to depot</button>')
 click('again',home)
}
function change(n){if(st&&!st.door){st.auto=false;st.lever=Math.max(-8,Math.min(8,n))}}
function toggle(){st.auto=!st.auto;if(!st.auto)st.lever=0}
function horn(){if(st.time-lastHorn>1.75){lastHorn=st.time;st.horn++;audio.honk(f)}}
function camera(){mode=(mode+1)%views.length}
click('view',camera);click('sound',()=>txt('sound',audio.mute()?'Muted':'Sound on'))
click('assist',toggle);click('horn',horn);click('doors',()=>doors(st,f,route))
click('raise',()=>change(st.lever+1));click('lower',()=>change(st.lever-1));click('neutral',()=>change(0));click('go',()=>change(8));click('brake',()=>change(-8))
$('lever').oninput=e=>change(+e.target.value)
addEventListener('keydown',e=>{
 if(modal.open)return
 let k=e.key.toLowerCase()
 if(!st){if(k==='arrowleft'||k==='arrowright')choose(id+(k==='arrowleft'?-1:1));return}
 let cmd={w:()=>change(st.lever+1),s:()=>change(st.lever-1),x:()=>change(0),' ':()=>change(-8),a:toggle,h:horn,c:camera,d:()=>doors(st,f,route),escape:pause,p:pause}[k]
 if(cmd){e.preventDefault();if(!e.repeat||k==='w'||k==='s')cmd()}
})
function instruments(speed,limit,d){
 const g=$('instruments').getContext('2d'),p=Math.PI
 function circle(x,y,r,color){g.beginPath();g.arc(x,y,r,0,2*p);g.fillStyle=color;g.fill()}
 function line(x,y,X,Y,c,w){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function label(text,x,y,c,size){g.fillStyle=c;g.font='bold '+size+'px monospace';g.textAlign='center';g.fillText(text,x,y)}
 function gauge(x,val,max,steps,caption,reading){
 let y=195
 for(let [r,c] of [[184,'#11151a'],[180,'#65727a'],[174,'#313841'],[168,'#0b1115']])circle(x,y,r,c)
 let a=t=>(.75+t*1.5)*p
 for(let i=0;i<=steps*4;i++){
 let angle=a(i/steps/4),u=Math.cos(angle),v=Math.sin(angle),major=i%4===0,w=major?131:143
 line(x+u*154,y+v*154,x+u*w,y+v*w,i>steps*3.5?'#ff643e':'#d3e7e4',major?5:2)
 if(major)label(Math.round(max*i/(steps*4)),x+u*113,y+v*113+7,'#d4efeb',21)}
 label(caption,x,y+64,'#9badbc',19)
 label(reading,x,y+111,'#e6fcff',38)
 let angle=a(val/max)
 line(x-27*Math.cos(angle),y-27*Math.sin(angle),x+137*Math.cos(angle),y+137*Math.sin(angle),'#ff603d',7)
 circle(x,y,19,'#4b555d');circle(x,y,13,'#11171e')
 }
 g.clearRect(0,0,1200,390)
 for(let x of [25,1175])for(let y of [25,365]){circle(x,y,9,'#657079');line(x-6,y+5,x+6,y-5,'#171c24',3)}
 const scale=Math.ceil((f.max+20)/40)*40,bar=5+Math.min(0,st.thrust)*3.4
 gauge(203,speed,scale,scale/40,'km/h',Math.round(speed))
 gauge(997,bar,8,8,'BP  /  bar',bar.toFixed(1))
 g.fillStyle='#030a0e';g.fillRect(412,38,376,314)
 g.fillStyle='#112a38';g.fillRect(424,50,352,290)
 label(f.a.toUpperCase()+'  /  '+f.b.toUpperCase(),600,90,'#bcddea',23)
 label((st.auto?'ATO':'MAN')+'    '+(st.door?'OPEN':'LOCK')+'   '+limit+' km/h',600,134,'#7ee9ca',21)
 label(Math.round(d)+' m',600,210,'#ffe199',59)
 label('STOP DISTANCE',600,243,'#a3c5d6',19)
 for(let i=0;i<16;i++){g.fillStyle=i<8?(i>=8+st.lever?'#ff7a55':'#294451'):(i<8+st.lever?'#6ceccc':'#294451');g.fillRect(451+i*19,271,14,39)}
}
function paint(){
 let {distance:d,limit,brakeAt}=driving(st,f,route,weather===2),v=st.v*3.6
 if(mode===1&&innerWidth>910)instruments(v,limit,d)
 txt('speed',Math.round(v));$('speed').style.color=v>limit+3?'#ff625c':'white'
 txt('limit',limit);txt('stop',stations[st.next]);txt('dist',d>999?(d/1000).toFixed(2)+' km':Math.round(d)+' m')
 txt('route',(st.next)+' / '+(route.length-1)+'   •   '+(f.freight?'FREIGHT STOP':'NEXT STOP'))
 $('progress').style.width=Math.min(100,100-100*d/(route[st.next]-route[st.next-1]))+'%'
 txt('score',Math.round(st.score)+' PTS  ·  '+pad(st.time/60)+':'+pad(st.time%60))
 txt('power',st.lever===0?'COAST':(st.lever>0?'POWER ':'BRAKE ')+Math.abs(st.lever))
 $('lever').value=st.lever;txt('view',views[mode]+'  ›');$('cab').hidden=mode!==1
 $('assist').classList.toggle('active',st.auto);txt('assist',st.auto?'Auto on':'Auto drive')
 let action=f.freight?st.door?'Dispatch':'Unload':st.door?'Close doors':'Doors'
 txt('doors',action);$('doors').classList.toggle('active',st.door?!st.wait:Math.abs(d)<=25&&st.v<.18)
 if(st.door!==lastAuto){audio.doorsSound(!st.door);lastAuto=st.door}
 let hint=st.door?st.wait>0?(f.freight?'Handling cargo':'Boarding')+' · '+Math.ceil(st.wait)+' s':action+' to depart':st.until>st.time?st.flash:st.auto?'Automatic driving · '+(d<brakeAt+20?'Approach':'Cruising'):Math.abs(d)<=25&&st.v<.18?(f.freight?'Unload cargo':'Open doors')+'  [D]':v>limit+3?'Reduce speed · '+limit+' km/h limit':st.v<.15&&st.lever<=0?'Select Power [W] or Auto drive [A]':d<=brakeAt+18?'Brake now · '+Math.round(d)+' m to marker':d<brakeAt+320?'Brake in '+Math.round(d-brakeAt)+' m':''
 txt('hint',hint)
 if(net)txt('peer',remote?fleet[remote.id].a+'  ·  '+Math.round(Math.abs(remote.s-st.s))+' m '+(remote.s>=st.s?'ahead':'behind')+'  ·  '+remote.score+' pts':'Driver disconnected · Reconnecting')
}
let last=performance.now(),frames=0,slow=0
function frame(now){
 let elapsed=(now-last)*.001,dt=Math.min(1,elapsed);last=now
 if(!paused&&!finished){
 if(st){
 while(dt>0){let h=Math.min(dt,1/50);step(st,f,route,weather===2,h);dt-=h}
 if(net){net.sync(st)
 if(remote){
 let predicted=remote.s+remote.v*Math.max(0,Math.min(.48,(now-remote.at)/1000))
 if(!partner||partner.id!==remote.id||Math.abs(partner.s-predicted)>45)partner={...remote}
 partner.s=Math.max(partner.s,partner.s+remote.v*Math.min(.25,elapsed)+(predicted-partner.s-remote.v*Math.min(.25,elapsed))*(1-Math.exp(-elapsed*8)))
 partner.open=remote.open
 }else partner=null}
 paint()
 }
 let pass=render(st,partner,mode,now/1000)
 if(st){audio.mix(st,f,mode===1,weather===2,underground(st.s),pass);if(st.finished)finish()}
 if(++frames>45&&elapsed>.04&&++slow>36){lighter();slow=0}
 }
 requestAnimationFrame(frame)
}
choose(0);render(null,null,0,0);$('loading').hidden=true
let code=new URLSearchParams(location.search).get('room');if(code&&/^[A-Z0-9]{6}$/.test(code))multi(code)
requestAnimationFrame(frame)

