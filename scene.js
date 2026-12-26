import {software} from './fallback.js'
import * as T from './three.module.min.js'
const pi=Math.PI, sin=Math.sin, cos=Math.cos, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), V=(...v)=>new T.Vector3(...v)
export const stops=[0,1500,3900,7000,12200,14900,18300], names=['Sagar Central','Velas Road','Khed Valley','Ratnagiri Bay','Sindhu Port','Palm Creek','Mandovi Jn']
export const fleet=[
['Astra','320','Bullet train','Electric',320,8,416,1.06,1.16,0xf4f7f9,0xc51e30,6],
['Vande','Coast','Intercity EMU','Electric',180,8,438,1.14,1.18,0xe9eceb,0x174baf,2.4],
['Deccan','Mail','Sleeper express','Electric',140,11,660,.65,.86,0xf2e6d3,0xb73124,0],
['Iron','Hauler','Container freight','Diesel',100,14,1680,.35,.57,0x174d62,0xf6af33,0],
['Harbour','Local','Suburban EMU','Electric',110,6,290,1.29,1.36,0xeae4dc,0xac2864,1],
['Night','Star','Overnight passenger','Diesel',130,10,615,.66,.81,0x24508c,0xf2be48,0],
['Coastal','Jet','High-speed rail','Electric',250,7,355,.99,1.12,0x126963,0xf6cc6a,4],
['Black','Rock','Coal freight','Electric',90,15,2100,.29,.53,0xab3d23,0xffcc54,0]
].map(([a,b,type,engine,max,n,m,acc,br,paint,trim,nose],id)=>({a,b,type,engine,max,n,m,acc,br,paint,trim,nose,id,freight:id===3||id===7}))
const scene=new T.Scene(), cam=new T.PerspectiveCamera(52,1,.085,2200), canvas=document.querySelector('#world')
const gpu=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
const renderer=gpu?new T.WebGLRenderer({canvas,context:gpu,antialias:true}):software(canvas)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xffe1bc,2.15),ambient=new T.HemisphereLight(0xe1efff,0xb4a79b,1.65)
scene.add(sun,sun.target,ambient);sun.castShadow=true
const phone=matchMedia('(pointer:coarse)').matches
sun.shadow.mapSize.setScalar(phone?1024:2048)
Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:.1,far:185})
sun.shadow.bias=-.00028;sun.shadow.normalBias=.035
let pixel=Math.min(devicePixelRatio,phone?1.25:1.65)
function resize(){cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(pixel);renderer.setSize(innerWidth,innerHeight,false);cam.updateProjectionMatrix()}
addEventListener('resize',()=>{menuDirty=true;resize()});resize()
export function lighter(){if(pixel>.8){pixel=Math.max(.75,pixel*.8);resize()}}
function rng(seed){let x=seed|0;return ()=>((x=Math.imul(1664525,x)+1013904223|0)>>>0)/4294967296}
function texture(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const env=texture(1024,512,(g,w,h)=>{
let grad=g.createLinearGradient(0,0,0,h);for(let [a,c] of [[0,'#4379ae'],[.42,'#bdd7ed'],[.495,'#ffe4ba'],[.51,'#4a504c'],[.6,'#857565'],[1,'#272d37']])grad.addColorStop(a,c)
g.fillStyle=grad;g.fillRect(0,0,w,h);let r=rng(2);for(let i=0;i<400;i++){g.fillStyle='rgba(24,34,37,.5)';g.fillRect(w*r(),258-r()*31,4+r()*24,38)}
g.fillStyle='white';g.fillRect(170,78,43,161);g.fillRect(690,170,111,27)})
env.mapping=T.EquirectangularReflectionMapping
const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const enamel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,envMap:env,combine:T.MixOperation,reflectivity:.16,shininess:72,specular:0x777777})
const glass=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,envMap:env,combine:T.MixOperation,reflectivity:.39,shininess:95,specular:0xabcddd})
const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,14),ball=new T.SphereGeometry(.5,9,7)
const temp=new T.Object3D(),p=V(),normal=V(),nm=new T.Matrix3(),col=new T.Color()
class Build{
 constructor(){this.parts=new Map();this.root=new T.Group()}
 add(geo,c,x,y,z,w,h,d,mat=solid,rx=0,ry=0,rz=0){
 let q=this.parts.get(mat);if(!q){q={pos:[],nor:[],colors:[],idx:[]};this.parts.set(mat,q)}
 temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(rx,ry,rz,'YXZ');temp.updateMatrix();nm.getNormalMatrix(temp.matrix);col.set(c)
 let n=q.pos.length/3,a=geo.attributes
 for(let i=0;i<a.position.count;i++){p.fromBufferAttribute(a.position,i).applyMatrix4(temp.matrix);normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm)
 q.pos.push(p.x,p.y,p.z);q.nor.push(normal.x,normal.y,normal.z);q.colors.push(col.r,col.g,col.b)}
 for(let k of geo.index.array)q.idx.push(n+k)
 }
 box(...a){this.add(cube,...a)}
 rod(c,x,y,z,X,Y,Z,w,mat=solid){const dx=X-x,dy=Y-y,dz=Z-z;this.box(c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,w,Math.hypot(dx,dy,dz),mat,-Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz))}
 finish(shadow=true){for(let [mat,q] of this.parts){
 let g=new T.BufferGeometry();for(let [name,key] of [['position','pos'],['normal','nor'],['color','colors']])g.setAttribute(name,new T.Float32BufferAttribute(q[key],3))
 g.setIndex(q.idx);let m=new T.Mesh(g,mat);m.castShadow=shadow&&mat!==bright;m.receiveShadow=true;this.root.add(m)
 }return this.root}
}
const labels=new Map()
function sign(parent,str,bg,fg,x,y,z,w,h,angle=0){
 let key=str+bg+fg;if(!labels.has(key)){let map=texture(512,128,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.font='900 74px Arial';g.fillText(str,256,91,480)})
 labels.set(key,new T.MeshBasicMaterial({map,transparent:true,alphaTest:.3}))}
 let m=new T.Mesh(plane,labels.get(key));m.position.set(x,y,z);m.scale.set(w,h,1);m.rotation.y=angle;parent.add(m);return m}
const plane=new T.PlaneGeometry(), dark=0x12181f,steel=0x505963,metal=0x90969b,black=0x090c10,win=0x071a28
const glow=new T.SpriteMaterial({map:texture(128,128,g=>{let f=g.createRadialGradient(64,64,0,64,64,63);f.addColorStop(0,'white');f.addColorStop(.15,'#ffe5bbaa');f.addColorStop(.4,'#ffc57533');f.addColorStop(1,'#ffa35000');g.fillStyle=f;g.fillRect(0,0,128,128)}),depthWrite:false,blending:T.AdditiveBlending})
function lamp(root,x,y,z,size){let s=new T.Sprite(glow);s.position.set(x,y,z);s.scale.setScalar(size);root.add(s)}
// Rounded cross sections lofted from the coupler up to the saloon.
function shell(B,f,head,body,trim){
 let l=head?f.nose:0, rows=l?[[0,.23,1.15,1.48],[.035,.5,.95,1.7],[.12,.74,.67,1.94],[.28,.9,.55,2.21],[.46,.96,.54,2.51],[.63,.985,.54,3.04],[.8,1,.54,3.61],[.91,1,.54,3.88],[1,1,.54,4.02]]:[[0,.96,1,3.88],[.22,1,1,4.02]]
 let rings=rows.map(([t,w,b,y])=>[-9.88+t*(l||1),w,b,y]);rings.push([9.85,1,l?.54:1,4.02])
 
 // A rounded rectangular perimeter, with a narrow waist stripe and a wraparound windshield.
 let side=[[-1,0],[-1,.12],[-1,.21],[-1,.27],[-1,.29],[-1,.48],[-1,.86],[-.975,.92],[-.9,.97],[-.76,.995],[-.53,1],[0,1]]
 side[0]=[-.81,0];let shape=[...side,...side.slice(0,-1).reverse().map(([x,y])=>[-x,y])];shape.push(side[0])
 let points=rings.map(([z,w,b,y])=>shape.map(([i,j])=>[1.58*w*i,b+j*(y-b),z]))
 function sheet(from,to,start,end,c,m){
 let pos=[],idx=[],stride=end-start+1
 for(let i=from;i<=to;i++)for(let j=start;j<=end;j++){pos.push(...points[i][j]);if(i>from&&j>start){let k=pos.length/3-1;idx.push(k-stride-1,k-1,k,k-stride-1,k,k-stride)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();B.add(g,c,0,0,0,1,1,1,m)
 }
 for(let i=0;i<rings.length-1;i++){
 let windshield=l&&i>=4&&i<=6,roof=i===rings.length-2
 for(let [u,v,color] of [[0,1,dark],[1,2,l?trim:body],[2,3,trim],[3,4,body],[4,5,body],[5,6,roof&&f.nose?dark:body],[6,7,body],[7,8,body],[8,9,body],[9,11,body]]){
 let window=windshield&&u>=(i===4?9:8),c=window?win:color
 for(let k of [0,1])sheet(i,i+1,k?22-v:u,k?22-u:v,c,window?glass:enamel)
 }
 sheet(i,i+1,22,23,dark,solid)
 }
 for(let j of [0,rings.length-1]){let pos=points[j].flat(),idx=[];for(let k=1;k<22;k++)idx.push(0,k,k+1);let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();B.add(g,body,0,0,0,1,1,1,enamel)}
}
let templates=new Map()
function vehicle(f,k){
 let head=k===0,tail=k===f.n-1&&!!f.nose, cab=head||tail,goods=!head&&f.freight
 let kind=f.id+'-'+(head?'lead':tail?'tail':goods?k%4:k%2)
 if(templates.has(kind))return templates.get(kind).clone()
 let b=new Build(),box=b.box.bind(b),body=!cab&&f.id===2?0xcb2827:f.paint,accent=f.trim
 let taper=cab&&f.nose?Math.max(1.25,f.nose*.65):0;box(dark,0,.91,taper/2,2.8,.38,19.65-taper);box(steel,0,.98,taper/2,.42,.34,20.3-taper)
 for(let j of [-1,1]){
 let z=j*6.65;box(black,0,.63,z,2.18,.49,3.65)
 for(let s of [-1,1]){
 for(let d of [-1.15,1.15]){
 b.add(cyl,steel,s*.86,.47,z+d,.93,.19,.93,solid,0,0,pi/2)
 b.add(cyl,black,s*1.04,.47,z+d,.76,.2,.76,solid,0,0,pi/2)
 box(metal,s*1.25,.48,z+d,.21,.3,.32)}
 box(0x32383d,s*1.19,.56,z,.21,.26,3.35);box(steel,s*1.23,.81,z,.18,.14,3.6)
 for(let t=-1;t<=1;t+=2)for(let v=0;v<4;v++)box(steel,s*1.27,.51+v*.085,z+t*.58,.18,.052,.3)
 }}
 for(let i=-3;i<=3;i+=2)box(0x222831,0,.63,i*1.04,2.47,.57,1.97)
 if(goods){
 if(f.id===3)for(let t of [-1,1]){
 let c=[0xa6412f,0x22647f,0x33745c,0xc98531][(k+(t+1)/2)%4]
 box(c,0,2.48,t*4.88,2.86,2.64,9.6)
 for(let s of [-1,1]){for(let i=-4.6;i<4.7;i+=.34)box(c,s*1.45,2.48,t*4.88+i,.075,2.57,.14)
 sign(b.root,['WEST PORT','OCEAN','INDUS','CARGO'][k%4],'#0000','white',s*1.5,2.6,t*4.88,4,1,s*pi/2)}}
 else {box(0x6b4132,0,2.08,0,3.06,2.05,19.5);for(let i=-9.6;i<=9.7;i+=1.2){box(0x51332a,0,2.04,i,3.2,2.14,.12);b.add(ball,0x212227,0,3.07,i,2.9,.88,2.25)}}
 }else{
 shell(b,f,cab,body,accent)
 if(!f.nose&&cab){
 for(let s of [-1,1]){
 box(black,s*.719,2.98,-9.906,1.35,1.08,.08)
 box(win,s*.719,2.99,-9.959,1.23,.96,.04,glass)
 b.rod(dark,s*1.26,2.53,-10,s*.49,3,-10,.04)
 box(dark,s*.981,1.55,-9.93,.69,.43,.12)
 for(let i of [-1,1])b.add(cyl,tail?0xff3333:0xffedbf,s*.98+i*.146,1.55,-10.01,.21,.06,.21,bright,pi/2)
 lamp(b.root,s*.98,1.55,-10.13,1.15)
 b.add(cyl,black,s*.94,.95,-10.02,.4,.31,.4,solid,pi/2)
 box(steel,s*1.39,1.8,-10,.044,1.19,.05)
 box(win,s*1.6,2.97,-8.7,.06,.96,1.45,glass)
 for(let j=0;j<31;j++)box(dark,s*1.593,2.79,-5+j*.33,.045,.98,.185)
 for(let j=0;j<5;j++)box(metal,s*1.61,2.36+j*.2,.04,.036,.038,10.53)
 sign(b.root,'WESTERN COAST','#0000','#ffffff',s*1.625,1.6,0,6.4,.75,s*pi/2)}
 box(accent,0,2.03,-9.956,3.04,.36,.08)
 box(dark,0,.48,-9.83,2.96,.61,.24)
 for(let i=-6;i<=6;i++)box(steel,i*.21,.5,-9.99,.075,.58,.08)
 box(black,0,.96,-10.23,.54,.4,.56)
 sign(b.root,'WC  '+(30241+f.id*673),'#171c22','#ffd482',0,2.055,-10.03,1.22,.33,pi)
 box(steel,0,4.1,0,2.33,.24,12)
 }else{
 let start=cab?-9.86+f.nose+1.15:-8.72
 for(let s of [-1,1]){
 if(cab){
 if(f.nose>2){
 b.rod(dark,s*.69,2.64,-9.9+f.nose*.49,s*.27,3.25,-9.9+f.nose*.69,.045)
 b.rod(dark,s*.19,3.13,-9.92+f.nose*.66,s*.88,3.13,-9.92+f.nose*.66,.026)
 }
 let z=-9.88+f.nose*.155
 b.add(ball,dark,s*1.022,1.65,z,.585,.32,.76,enamel)
 b.add(ball,tail?0xff1616:0xfff4d6,s*1.043,1.675,z-.14,.5,.15,.62,bright)
 if(!tail)lamp(b.root,s*1.08,1.69,z-.43,1.13)
 box(win,s*1.585,3.04,-9.76+f.nose,.05,.91,1.04,glass)
 for(let i=0;i<3;i++)box(accent,s*1.595,1.92,-9.71+f.nose+i*.26,.032,.56,.13,enamel,-.4)
 }
 for(let z of [start,8.41]){
 box(dark,s*1.592,2.27,z,.042,2.42,1.28)
 let door=sign(b.root,'','#0000','#fff',s*1.623,2.275,z,1.22,2.35,s*pi/2)
 if(!labels.has('door'+f.id)){let map=texture(128,256,g=>{g.fillStyle='#'+accent.toString(16).padStart(6,'0');g.fillRect(0,0,128,256);g.fillStyle='#101c2b';g.beginPath();g.roundRect(17,23,94,99,11);g.fill();g.fillStyle='#ced9e2';g.fillRect(102,136,7,29);g.fillRect(0,245,128,4)})
 labels.set('door'+f.id,new T.MeshPhongMaterial({map,side:T.DoubleSide}))}
 door.material=labels.get('door'+f.id);door.name='door';door.userData.base=z
 }
 let n=Math.max(4,Math.round((7.4-start)/1.86)),w=(8.41-start-1.94)/n
 for(let i=0;i<n;i++){let z=start+.97+w*(i+.5)
 box(black,1.596*s,2.807,z,.055,1.015,w-.12);box(win,1.632*s,2.81,z,.024,.89,w-.21,glass)
 box(0x6c8898,1.648*s,3.19,z,.012,.039,w-.24)}
 sign(b.root,f.a.toUpperCase()+'   /   '+f.b.toUpperCase(),'#0000',f.paint>0xdddddd?'#173454':'#fff',s*1.603,1.94,start+3.4,3.5,.46,s*pi/2)
 }
 box(steel,0,4.06,2,1.86,.14,6.8);for(let z of [0,3.8]){box(0xa7adb0,0,4.18,z,1.63,.17,2.4);for(let i=-5;i<=5;i++)box(steel,0,4.274,z+i*.17,1.31,.03,.085)}
 }
 if(f.engine==='Electric'&&(!f.nose&&head||f.nose&&k%2===1&&!tail)){
 for(let s of [-1,1]){b.rod(dark,s*.5,4.22,5.82,s*.36,5.18,7.47,.09);b.rod(0xa45134,s*.36,5.18,7.47,s*.41,5.93,5.72,.065)}
 box(dark,0,5.94,5.72,2.07,.07,.14)}
 if(!cab||f.nose)box(dark,0,2.27,9.95,2.44,2.83,.29)
 }
 let root=b.finish();templates.set(kind,root);return root.clone()
}
const curve=s=>52*sin(s/418)+31*cos(s/285)+13*sin(s/201),yaw=s=>-Math.atan((curve(s+1)-curve(s-1))/2)
function at(s,lane,y){let a=yaw(s);return V(curve(s)+lane*cos(a),y,-s-lane*sin(a))}
class Train{
 constructor(f){this.f=f;this.root=new T.Group();scene.add(this.root);this.doors=[]
 for(let i=0;i<f.n;i++){let obj=vehicle(f,i);obj.traverse(m=>{if(m.name==='door')this.doors.push(m)});this.root.add(obj)}}
 move(s,lane,dir=1,open=0){this.root.visible=true;this.root.children.forEach((m,i)=>{let k=s-dir*(i*20.17+9.88);m.position.copy(at(k,lane,0));m.rotation.y=yaw(k)+(dir<0?pi:0)+(i===this.f.n-1&&this.f.nose?pi:0)})
 for(let door of this.doors)door.position.z=door.userData.base+open*1.15}
 remove(){scene.remove(this.root)}
}

const skies=[['#477eaf','#ffdeb3',0xffdeaf,2.32,1.58,.00155],['#246eb7','#cce6f3',0xfff7e6,2.13,1.85,.00133],['#4c6274','#a4b8bf',0xb8cbd6,.66,1.41,.00385],['#121739','#926679',0xfab584,.87,.85,.0023]]
const sky=new T.Mesh(new T.SphereGeometry(1760,36,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zen:{value:new T.Color()},hor:{value:new T.Color()},mist:{value:0}},
vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 ray;uniform vec3 zen,hor;uniform float mist;
float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);}
void main(){vec3 a=normalize(ray);float y=max(a.y,0.);vec2 uv=a.xz/(y+.04)*1.9;
float n=0.,w=.5;for(int i=0;i<6;i++){n+=noise(uv)*w;uv=uv*2.13+7.;w*=.5;}
vec3 rgb=mix(hor,zen,1.-exp(-y*4.));
float d=length(a-normalize(vec3(-.7,.19,-.75)));
rgb=mix(rgb,hor*(.77+n*.36),smoothstep(.43,.71,n)*smoothstep(0.,.1,y)*.74);
rgb+=vec3(1.,.68,.34)*(.025/(d+.015)+1.-smoothstep(.023,.025,d))*(1.-mist);
gl_FragColor=vec4(rgb,1.);
#include <colorspace_fragment>
}`}))
scene.add(sky)
let menuDirty=true,weather=0
export function climate(i){menuDirty=true;weather=i;let [z,h,c,si,ai,den]=skies[i];sky.material.uniforms.zen.value.set(z);sky.material.uniforms.hor.value.set(h);sky.material.uniforms.mist.value=i===2?1:0;sun.color.set(c);sun.intensity=si;ambient.intensity=ai;scene.fog=new T.FogExp2(h,den);canvas.style.filter=i===2?'saturate(.72)':'contrast(1.035)'}
climate(0)
function grain(color,diff,stones){
 const map=texture(512,512,(g,w,h)=>{let r=rng(63);g.fillStyle=color;g.fillRect(0,0,w,h)
 for(let i=0;i<66000;i++){g.fillStyle=r()<.5?'rgba(0,0,0,'+r()*diff+')':'rgba(254,244,217,'+r()*diff+')';let x=r()*512,y=r()*512;g.fillRect(x,y,r()*5,r()*4);if(stones&&i%5===0){g.fillStyle='#20140570';g.fillRect(x,y+4,5,2)}}})
 map.wrapS=map.wrapT=T.RepeatWrapping;return new T.MeshLambertMaterial({map,side:T.DoubleSide})}
const gravel=grain('#756b5e',.64,true),grass=grain('#7a863c',.29,false),water=grain('#3c879a',.13,false),cement=grain('#afa593',.16,false)
const forest=[0,1,2].map(j=>{
let map=texture(384,512,(g,w,h)=>{let r=rng(81+j),stem=(x,y,l,a,t,d)=>{
 let X=x+l*sin(a),Y=y-l*cos(a)
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle='#47372c';g.lineWidth=t;g.stroke()
 if(d>0)for(let k=-1;k<=1;k++)stem(X,Y,l*(.59+r()*.18),a+k*.64+(r()-.5)*.5,t*.62,d-1)
 else {for(let k=0;k<170;k++){let x1=X+(r()-.5)*48,y1=Y+(r()-.5)*44;let v=clamp(18+24*(1-y1/512)+r()*12-(y1-Y)*.36-j*4,12,57)
 g.fillStyle='hsl('+(74+j*10+r()*20)+',36%,'+v+'%)';g.fillRect(x1,y1,r()*7+1,r()*8+2)}}}
 stem(192,512,145,0,13,5)})
 return new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.52})
})
const lanes=[-10,-4.45,4.45,10],bridges=[[600,900],[4700,5300],[8700,9600],[16300,16900]],tunnels=[[2400,2800],[6100,6500],[10200,10800],[13600,14000]]
const within=(intervals,s)=>intervals.some(([a,b])=>s>=a&&s<b)
export const underground=s=>within(tunnels,s)
function strip(root,a,b,x,w,y,mat,tiling=5){
 let verts=[],uv=[],idx=[],N=Math.ceil((b-a)/5)
 for(let i=0;i<=N;i++){let s=a+(b-a)*i/N;for(let d of [-1,1]){verts.push(...at(s,x+w*d/2,y).toArray());uv.push(w*(d+1)/2/tiling,(s-a)/tiling)}
 if(i){let k=i*2;idx.push(k-2,k-1,k,k,k-1,k+1)}}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 let m=new T.Mesh(g,mat);m.receiveShadow=true;root.add(m)}
function segment(id){
 let B=new Build(),r=rng(903+id),a=id*100,end=a+100,river=within(bridges,a),tunnel=underground(a),bay=a>=4000&&a<5800||a>=7300&&a<9800||a>=15900&&a<17400
 function block(c,s,x,y,w,h,d,m=solid,rx=0,rz=0){let v=at(s,x,y);B.box(c,v.x,v.y,v.z,w,h,d,m,rx,yaw(s),rz)}
 function beam(c,s,x,y,S,X,Y,w,mat){B.rod(c,...at(s,x,y).toArray(),...at(S,X,Y).toArray(),w,mat)}
 strip(B.root,a,end,0,26,-.32,gravel,4)
 if(!river){strip(B.root,a,end,bay?121:0,bay?286:560,-.43,grass,11)}
 strip(B.root,a,end,0,940,-8,water,26)
 if(!river){if(bay)for(let k=a;k<end;k+=10)block(0x74654e,k+5,-21.35,-4.53,1.42,8.52,10.65)
 for(let k of [a,end])if(bridges.some(([l,h])=>k===l||k===h))block(0x686247,k,bay?121:0,-4.37,bay?286:560,7.99,1.32)}
 let station=stops.findIndex(s=>a>=s-300&&a<=s)
 for(let x of lanes){
 for(let q of [-.84,.84]){
 for(let i=a;i<end;i+=5){
 beam(0x674736,i,x+q,-.126,i+5,x+q,-.126,.137)
 beam(0xb4b6b3,i,x+q,-.033,i+5,x+q,-.033,.082,enamel)}
 }
 for(let i=a;i<end;i+=10)beam(0x383331,i,x,6,i+10,x,6,.025)
 for(let i=a;i<end;i+=25){
 beam(steel,i,x,7.28,i+12.5,x,6.6,.022);beam(steel,i+12.5,x,6.6,i+25,x,7.28,.022)
 for(let k=0;k<25;k+=5)beam(steel,i+k,x,6,i+k,x,6.64+Math.abs(12.5-k)*.05,.019)
 }
 }
 // Instanced sleepers keep draw cost independent of track count.
 let ties=new T.InstancedMesh(cube,concrete,4*150)
 let idx=0
 for(let j=0;j<150;j++){let s=a+j*2/3;for(let x of lanes){temp.position.copy(at(s,x,-.245));temp.rotation.set(0,yaw(s),0);temp.scale.set(2.79,.149,.241);temp.updateMatrix();ties.setMatrixAt(idx++,temp.matrix)}}
 ties.receiveShadow=true;B.root.add(ties)
 for(let s=a+12;s<end;s+=50){
 for(let t of [-1,1]){
 block(steel,s,12.65*t,3.59,.19,8.08,.25);block(metal,s,t*12.65,.5,.44,1.71,.48)
 beam(steel,s,t*12.65,5.57,s,t*10.65,7.73,.092)}
 for(let y of [7.58,8.03])block(steel,s,0,y,25.54,.104,.15)
 for(let j=-12;j<13;j++)beam(metal,s,j,7.6,s,j+1,8.05,.062)
 for(let x of lanes){block(dark,s,x+.53,6.87,.056,1.47,.076);beam(steel,s,x+.53,6.13,s,x,6,.045);block(0x995739,s,x+.53,7.27,.17,.49,.18)}
 }
 if(id%3===0)for(let t of [-1,1]){
 let x=t*2.04,s=a+36
 block(steel,s,x,1.83,.115,4.24,.115);block(black,s,x,3.7,.48,1.5,.29)
 for(let k=0;k<3;k++){let green=station<0||a===stops[station];let v=at(s-.17,x,3.28+.42*k);B.add(cyl,k===(green?0:1)?green?0x3aff86:0xffa518:0x321c19,...v.toArray(),.295,.088,.295,bright,pi/2,yaw(s))
 block(black,s-.19,x,3.46+.42*k,.41,.055,.44)}
 }
 if(river){for(let s=a;s<end;s+=10){
 block(0x716e69,s+5,0,-.99,27.45,1.25,10.7)
 if(s%30===0)for(let t of [-1,1])block(0x958f83,s,t*8,-5,3.3,8,4.2)
 for(let t of [-1,1]){
 let x=t*13.18;beam(0x8e3728,s,x,.25,s+10,x,.25,.38);beam(0x9f4934,s,x,8.8,s+10,x,8.8,.32)
 beam(0x8d402c,s,x,.22,s+5,x,8.81,.27);beam(0x8d402c,s+5,x,8.81,s+10,x,.22,.27)}
 block(0x793c2d,s+5,0,8.85,26.64,.34,.28)}}
 if(tunnel)for(let s=a;s<end;s+=5){
 block(0x383b3d,s+2.5,0,10.1,33,2.9,5.4)
 for(let t of [-1,1]){block(0x363738,s+2.5,t*14.5,4,2,10,5.5);block(0x262729,s,t*13.58,4,.48,10,.33)
 block(0xffdf98,s,t*13.29,4.2,.17,.27,1.35,bright);beam(black,s,t*13.45,1,s+5,t*13.45,1,.16)}
 block(0x48453d,s+2,0,16,40,9.5,5.7)}
 if(station>=0){
 let roof=a!==stops[station]&&a!==stops[station]-300
 for(let x of [-14.74,0,14.74]){
 strip(B.root,a,end,x,4.84,1.12,cement,4)
 for(let s=a;s<end;s+=5){
 block(0x807774,s+2.5,x,.32,4.8,1.5,5.11)
 for(let t of [-1,1]){block(0xffce5b,s+2.5,x+2.09*t,1.13,.15,.021,5.1);block(s%10?0xeee3d3:0xaa4431,s+2.5,x+t*2.385,.91,.105,.35,5.06)}
 if(roof){
 block(0x325373,s+2.5,x,5.28,5.05,.19,5.13)
 block(0xfff5c9,s+2.5,x,5.15,.18,.047,2.9,bright)
 if(s%10===0){block(steel,s,x,3.11,.18,4.12,.2);block(metal,s,x,4.94,4.73,.18,.18)
 for(let t of [-1,1])beam(steel,s,x,3.96,s,x+t*1.63,5,.11)
 block(0x82533a,s+2,x,1.62,.88,.19,2.76);block(steel,s+2,x,1.41,.55,.52,2.19)}
 }
 if(s%50===0){let v=at(s+1,x,3.02)
 block(dark,s+1,x,2.03,.11,1.85,.11)
 for(let t of [-1,1])sign(B.root,names[station].toUpperCase(),'#ffbd27','#161616',v.x,v.y,v.z,3.82,.94,yaw(s)+(t<0?pi:0))}
 if(roof&&r()<.82){
 let X=x+(r()<.5?-1:1)*(1+r()*.51),S=s+r()*5
 for(let t of [-1,1])block(0x253544,S,X+t*.097,1.53,.14,.84,.18)
 let shirt=[0x9d4027,0x4d6771,0xe7dac8,0x215582,0xd8923a][Math.floor(r()*5)]
 B.add(ball,shirt,...at(S,X,2.22).toArray(),.47,.81,.32)
 for(let t of [-1,1]){beam(shirt,S,X+.172*t,2.45,S+.033,X+t*.267,2.18,.117)
 beam(0x99614a,S+.033,X+t*.267,2.18,S+.061,X+t*.239,1.94,.097)
 block(0x141821,S+.045,X+.097*t,1.185,.152,.105,.268)}
 block(0x975f40,S,X,2.579,.149,.135,.14)
 B.add(ball,0x89553e,...at(S,X,2.727).toArray(),.29,.36,.32);B.add(ball,0x272021,...at(S,X,2.827).toArray(),.32,.216,.35)}
 }}
 if(a===stops[station]-200){block(0x688097,a+70,0,9.15,36,.6,4);for(let i=-17;i<=17;i++)block(steel,a+70,i,10.42,.11,2.1,3.9)
 block(0x35506a,a+70,0,11.6,36,.41,4.6)}
 }
 if(!river&&!tunnel){
 for(let t of [-1,1]){
 if(t<0&&bay)continue
 let city=station>=0||a<400&&a>-400||a>11300&&a<12800
 if(city)for(let i=0;i<6;i++){
 let s=a+9+i*16,x=t*(24+r()*18),h=4+Math.floor(r()*(station===0||station===6?9:4))*3
 block([0xe1c6a2,0xc6c6bb,0xafa799,0xc98a63,0xe6dabb][i%5],s,x,h/2-.4,10,h,13)
 block(0x837970,s,x,h-.37,10.5,.29,13.6);block(0x505052,s,x,h+.33,2.14,1.4,1.8)
 for(let j=2;j<h-1;j+=3){block(r()<.16?0xffdb95:0x35454d,s,x-t*5.01,j,.11,1.34,10.7,r()<.1?bright:glass)
 for(let k=-4;k<5;k+=2)block(0xd3caba,s+k,x-t*5.13,j,.21,1.45,.29)}
 }
 for(let j=0;j<3;j++){
 let grove=new T.InstancedMesh(plane,forest[j],city?6:32)
 for(let i=0;i<grove.count;i++){let s=a+r()*100,x=t*(city?18+r()*15:15+r()**2*80),h=4+r()*13
 temp.position.copy(at(s,x,h/2-.55));temp.rotation.set(0,r()*pi,0);temp.scale.set(h*.81,h,1);temp.updateMatrix();grove.setMatrixAt(i,temp.matrix)}
 grove.castShadow=true;B.root.add(grove)}
 }}
 // Continuous ridgelines outside the right of way.
 for(let t of [-1,1]){
 let verts=[],idx=[],colors=[],n=13
 for(let i=0;i<=10;i++){
 let s=a+i*10
 for(let j=0;j<n;j++){
 let x=62+j*34,y=-2+Math.min(1,j*.39)*(25+j*4+17*sin(s/81+j*.58)+14*cos(s/139-j*.59)+3*sin(s/15+j)+6*sin(s/31-j))
 let offshore=(t<0&&((s>=4000&&s<=5800)||(s>=7300&&s<=9800)||(s>=15900&&s<=17400)))||bridges.some(([a,b])=>s>=a&&s<=b)
 if(offshore){x+=115;y-=9}
 if(!j)y=-14
 let v=at(s,t*x,y);verts.push(v.x,v.y,v.z)
 let c=new T.Color(0x526546).multiplyScalar(.75+.18*sin(s*.021+j)+r()*.15)
 colors.push(c.r,c.g,c.b)
 if(i*j){let k=i*n+j;if(t<0)idx.push(k-n-1,k-1,k,k-n-1,k,k-n);else idx.push(k-n-1,k,k-1,k-n-1,k-n,k)}
 }}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals()
 let m=new T.Mesh(geo,solid);B.root.add(m)
 }
 let root=B.finish();scene.add(root);return root
}
const concrete=new T.MeshLambertMaterial({color:0xa79d90}),chunks=new Map()
function stream(s){let k=Math.floor(s/100)
 for(let i=k-(gpu?8:5);i<=k+(gpu?9:5);i++)if(!chunks.has(i))chunks.set(i,segment(i))
 for(let [i,obj] of chunks)if(i<k-(gpu?8:5)||i>k+(gpu?9:5)){scene.remove(obj);obj.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry&&m.geometry!==plane&&m.geometry!==cube)m.geometry.dispose()});chunks.delete(i)}
}

let player,friend,traffic=new Map(),trackPoint=null,lastView=-1
export function select(id){menuDirty=true;player?.remove();player=new Train(fleet[id]);trackPoint=null}
export function schedule(dir){
 const points=dir===1?[-2100,...stops,21100]:[21100,...stops.slice().reverse().map(x=>x-190),-2100]
 let legs=[],time=0
 for(let i=1;i<points.length;i++){
 let a=points[i-1],b=points[i],D=Math.abs(b-a),v=Math.min(36,Math.sqrt(.88*D)),ramp=v/.88,duration=D/v+ramp
 legs.push({a,b,D,v,ramp,duration,time});time+=duration+16}
 return t=>{let leg=legs.find(l=>t>=l.time&&t<l.time+l.duration+16);if(!leg)return null
 let {a,D,v,ramp,duration,time}=leg,u=t-time,w=duration-u,ds=u<ramp?.44*u*u:w<ramp?D-.44*Math.max(w,0)**2:v*(u-ramp/2)
 return {s:a+dir*ds,v:clamp(Math.min(u,w)*.88,0,v),open:w< -1&&w> -14?1:0}}
}
const sched=[schedule(1),schedule(-1)]
let look=0,tilt=0,zoom=1,drag
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;look+=.006*(e.clientX-drag[0]);tilt=clamp(tilt+.004*(e.clientY-drag[1]),-.4,1.08);drag=[e.clientX,e.clientY]}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.0009,.55,1.8)
canvas.ondblclick=()=>{look=tilt=0;zoom=1}
export const views=['Chase','Cab','Trackside','Drone','Front']
export function render(state,other,mode,t){
 let home=!state,s=home?-530:state.s,lane=state?.lane??-4.45
 if(!gpu&&home&&!menuDirty)return 0
 menuDirty=!home
 stream(s);player.move(s,lane,1,state?.open||0)
 if(other&&Math.abs(other.s-s)<1020){if(friend?.f.id!==other.id){friend?.remove();friend=new Train(fleet[other.id])}
 friend.move(other.s,-lane,1,other.open)}else if(friend)friend.root.visible=false
 let nearby=0,active=new Set()
 if(!home)for(let i=0;i<2;i++)for(let j=-18;j<25;j++){
 let dir=i?-1:1,k=i*100+j,train=sched[i]((state.time%1644)+(i?768:102)+j*137)
 if(!train||Math.abs(train.s-s)>1050)continue
 let f=fleet[[1,4,2,6,5,0][(j+18+i)%6]]
 if(!traffic.has(k))traffic.set(k,new Train(f))
 active.add(k);traffic.get(k).move(train.s,i?-10:10,dir,train.open)
 let delta=(train.s-s)*dir;nearby=Math.max(nearby,clamp(1-Math.max(-delta,delta-f.n*20)/106,0,1)*Math.min(1,Math.abs(state.v-dir*train.v)/34))}
 for(let [k,obj] of traffic)if(!active.has(k)){obj.remove();traffic.delete(k)}
 if(mode!==lastView){trackPoint=null;look=tilt=0;zoom=1;lastView=mode}
 let eye,focus,fov=55,portrait=cam.aspect<1
 let v=state?.v||0,bob=.012*sin(t*19)*Math.min(1,v*.065)
 if(home){
 let d=portrait?1.07/cam.aspect:1
 eye=at(s+10.35*d,lane-(6.7+.32*sin(t*.24))*d,2.24+.36*sin(t*.19))
 focus=at(s-(portrait?3.8:1.5),lane+(portrait?0:1.45),portrait?2-2.58*d:1.5)
 fov=portrait?45:36
 }else if(mode===1){
 eye=at(s+.31,lane-.33,3.21+bob);focus=at(s+60,lane-60*Math.sin(clamp(look,-1.43,1.43)),2.45-tilt*28);fov=67*clamp(zoom,.7,1.22)
 }else if(mode===2){
 if(trackPoint===null||s>trackPoint+112||trackPoint-s>135)trackPoint=s+clamp(v*2.4,14,115)
 eye=at(trackPoint,lane-Math.sign(lane)*3.34,2.64)
 focus=at(s-7,lane,2.36);fov=clamp(70-Math.abs(trackPoint-s)*.48,20,69)*zoom
 }else{
 let front=mode===4,drone=mode===3&&!underground(s),angle=(front?2.57:drone?1.14:-.18)+look
 let length=(drone?49:front?16:23)*zoom,base=s-(drone?38:front?4:0)
 eye=at(base-length*cos(angle),lane-Math.sign(lane)*length*sin(angle),clamp((drone?18:front?4.9:6.3)+tilt*length,1.6,underground(s)?7.52:75)+bob)
 focus=at(base+(front?-2:drone?0:16),lane,front?2:1.58)
 }
 cam.position.copy(eye);cam.lookAt(focus);cam.fov=clamp(fov,21,101);cam.updateProjectionMatrix()
 sky.position.copy(cam.position);sun.target.position.copy(at(s-4,0,0));sun.position.copy(sun.target.position).add(V(-55,weather===1?82:39,-45))
 renderer.render(scene,cam);return nearby
}

