// Reduced-distance software rasterizer for browsers without WebGL 2.
// Reuses the scene meshes, camera, procedural textures and per-vertex paint.
import * as T from './three.module.min.js'
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),rgb=c=>c.clone().convertLinearToSRGB()
const texCache=new WeakMap(),colorCache=new WeakMap()
function sample(m){
 let map=m.map
 if(!map||!map.image?.getContext)return null
 if(texCache.has(map))return texCache.get(map)
 let {width:w,height:h}=map.image,data=map.image.getContext('2d').getImageData(0,0,w,h).data
 let out={w,h,data};texCache.set(map,out);return out
}
function paint(a){
 if(!a)return null
 if(!colorCache.has(a)){
 let c=new Uint8ClampedArray(a.length)
 for(let i=0;i<c.length;i++)c[i]=Math.pow(a[i],.45)*255
 colorCache.set(a,c)}
 return colorCache.get(a)
}
export function software(canvas){
 let g=canvas.getContext('2d',{alpha:false}),W,H,buf,depth,px,xScale,yScale,fog,far,view=new T.Matrix4(),fr=new T.Frustum(),sun=new T.Vector3(),shade,light,coords=new Float32Array(98304)
 const mat=new T.Matrix4(),local=new T.Matrix4(),mv=new T.Matrix4(),sph=new T.Sphere(),localLight=new T.Vector3(),ndc=new T.Matrix4()
 function clip(points,R,G,B,tex){
 let list=[]
 for(let i=0;i<3;i++){
 let a=points[i],b=points[(i+1)%3]
 if(a[2]>=.2)list.push(a)
 if((a[2]>=.2)!==(b[2]>=.2)){
 let t=(.2-a[2])/(b[2]-a[2])
 list.push(a.map((v,k)=>v+t*(b[k]-v)))}
 }
 let pr=a=>[a[0]/a[2]+W/2,H/2-a[1]/a[2],1/a[2]]
 for(let i=2;i<list.length;i++){let a=list[0],b=list[i-1],c=list[i];triangle(...pr(a),...pr(b),...pr(c),R,G,B,tex,a[3],a[4],b[3],b[4],c[3],c[4])}
 }
 let triangle=(ax,ay,az,bx,by,bz,cx,cy,cz,R,G,B,tex,ua,va,ub,vb,uc,vc)=>{
 let left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))),top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
 if(left>right||top>bottom)return
 let X=bx-ax,Y=by-ay,U=cx-ax,V=cy-ay,det=X*V-Y*U
 if(Math.abs(det)<.17)return
 let dx=V/det,dy=-U/det,ex=-Y/det,ey=X/det
 let d0=(left-ax)*dx+(top-ay)*dy,e0=(left-ax)*ex+(top-ay)*ey
 let dz=bz-az,ez=cz-az
 let du=0,dv=0,eu=0,ev=0
 if(tex){ua*=az;va*=az;du=ub*bz-ua;dv=vb*bz-va;eu=uc*cz-ua;ev=vc*cz-va}
 let packed=0xff000000|(Math.min(255,B)<<16)|(Math.min(255,G)<<8)|Math.min(255,R)
 for(let y=top;y<=bottom;y++,d0+=dy,e0+=ey){
 let lo=0,hi=right-left
 if(dx>0)lo=Math.max(lo,-d0/dx);else if(dx<0)hi=Math.min(hi,-d0/dx)
 if(ex>0)lo=Math.max(lo,-e0/ex);else if(ex<0)hi=Math.min(hi,-e0/ex)
 let h=dx+ex;if(h<0)lo=Math.max(lo,(1-e0-d0)/h);else if(h>0)hi=Math.min(hi,(1-e0-d0)/h)
 lo=Math.ceil(lo-.000001);hi=Math.floor(hi+.000001)
 let d=d0+dx*lo,e=e0+ex*lo,i=y*W+left+lo
 for(let x=lo;x<=hi;x++,d+=dx,e+=ex,i++){
 if(d<-.00001||e<-.00001||d+e>1.00001)continue
 let iz=az+d*dz+e*ez
 if(iz<=depth[i])continue
 if(tex){
 let u=(ua+d*du+e*eu)/iz,v=(va+d*dv+e*ev)/iz
 let k=4*(Math.floor((u-Math.floor(u))*tex.w)+Math.floor((1-v-Math.floor(1-v))*tex.h)*tex.w)
 let a=tex.data
 if(a[k+3]<100)continue
 packed=0xff000000|(Math.min(255,a[k+2]*B/255)<<16)|(Math.min(255,a[k+1]*G/255)<<8)|Math.min(255,a[k]*R/255)
 }
 depth[i]=iz;px[i]=packed
 }}}
 function draw(m,matrix,dist){
 let geo=m.geometry,mat=m.material,a=geo.attributes,xyz=a.position.array,n=a.normal.array,colors=paint(a.color?.array),uv=a.uv?.array,idx=geo.index.array
 mv.multiplyMatrices(view,matrix)
 let M=mv.elements,L=localLight.copy(sun).transformDirection(local.copy(matrix).invert())
 let tex=dist<145||m.isInstancedMesh||mat.transparent?sample(mat):null
 let base=mat.color,red=base.r*255,green=base.g*255,blue=base.b*255
 if(!tex&&mat.map){red=113;green=111;blue=91}
 if(coords.length<xyz.length)coords=new Float32Array(xyz.length)
 let out=coords
 for(let i=0;i<xyz.length;i+=3){
 let x=xyz[i],y=xyz[i+1],z=xyz[i+2],D=-M[2]*x-M[6]*y-M[10]*z-M[14],iz=1/Math.max(.2,D)
 out[i]=(M[0]*x+M[4]*y+M[8]*z+M[12])*xScale*iz+W*.5
 out[i+1]=H*.5-(M[1]*x+M[5]*y+M[9]*z+M[13])*yScale*iz
 out[i+2]=D<.2?-iz:iz
 }
 for(let i=0;i<idx.length;i+=3){
 let a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
 let ax=out[a],bx=out[b],cx=out[c],ay=out[a+1],by=out[b+1],cy=out[c+1]
 if(ax<0&&bx<0&&cx<0||ay<0&&by<0&&cy<0||ax>W&&bx>W&&cx>W||ay>H&&by>H&&cy>H)continue
 if(mat.side===T.FrontSide&&(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>=0)continue
 let az=out[a+2],bz=out[b+2],cz=out[c+2]
 if(az<0&&bz<0&&cz<0)continue
 let len=1/Math.max(az,bz,cz)
 if(len>far)continue
 if(len>45&&Math.abs((bx-ax)*(cy-ay)-(by-ay)*(cx-ax))<.45)continue
 let dot=L.x*n[a]+L.y*n[a+1]+L.z*n[a+2],v=mat.isMeshBasicMaterial?1:shade+Math.max(0,dot)*light
 let f=Math.min(1,len*len/(far*far)),k=(1-f)*v
 let R=k*(colors?colors[a]:red)+fog.r*f,G=k*(colors?colors[a+1]:green)+fog.g*f,B=k*(colors?colors[a+2]:blue)+fog.b*f
 if(mat.envMap){let glint=mat.reflectivity*(.24+.76*Math.max(0,n[a+1]))*(1-f);R+=96*glint;G+=126*glint;B+=144*glint}
 if(az<0||bz<0||cz<0){
 clip([a,b,c].map(k=>{let x=xyz[k],y=xyz[k+1],z=xyz[k+2],u=k/3*2;return [(M[0]*x+M[4]*y+M[8]*z+M[12])*xScale,(M[1]*x+M[5]*y+M[9]*z+M[13])*yScale,-M[2]*x-M[6]*y-M[10]*z-M[14],uv?uv[u]:0,uv?uv[u+1]:0]}),R,G,B,tex);continue}
 if(tex){let p=a/3*2,q=b/3*2,r=c/3*2
 triangle(ax,ay,Math.abs(az),bx,by,Math.abs(bz),cx,cy,Math.abs(cz),R,G,B,tex,uv[p],uv[p+1],uv[q],uv[q+1],uv[r],uv[r+1])}
 else triangle(ax,ay,Math.abs(az),bx,by,Math.abs(bz),cx,cy,Math.abs(cz),R,G,B,null,0,0,0,0,0,0)
 }}
 return {shadowMap:{},setPixelRatio(){},setSize(w,h){
 let k=Math.min(1,Math.sqrt(460800/(w*h)));W=canvas.width=Math.round(w*k);H=canvas.height=Math.round(h*k)
 buf=g.createImageData(W,H);depth=new Float32Array(W*H);px=new Uint32Array(buf.data.buffer)
 },render(scene,cam){
 scene.updateMatrixWorld();cam.updateMatrixWorld();view.copy(cam.matrixWorldInverse)
 fr.setFromProjectionMatrix(ndc.multiplyMatrices(cam.projectionMatrix,view))
 xScale=W*.5*cam.projectionMatrix.elements[0];yScale=H*.5*cam.projectionMatrix.elements[5]
 let sky=scene.children.find(o=>o.material?.uniforms?.zen),dir=scene.children.find(o=>o.isDirectionalLight)
 sun.copy(dir.position).sub(dir.target.position).normalize()
 light=.185*dir.intensity;shade=.48+dir.intensity*.072;far=scene.fog.density>.003?205:395
 fog=rgb(scene.fog.color).multiplyScalar(255)
 let zen=rgb(sky.material.uniforms.zen.value).multiplyScalar(255)
 for(let y=0;y<H;y++){let t=clamp(y/H*1.95+cam.matrixWorld.elements[9],0,1)
 let r=zen.r+(fog.r-zen.r)*t,b=zen.b+(fog.b-zen.b)*t,j=zen.g+(fog.g-zen.g)*t
 px.fill(0xff000000|(b<<16)|(j<<8)|r,y*W,(y+1)*W)}
 depth.fill(0)
 scene.traverseVisible(m=>{
 if(!m.isMesh||m===sky)return
 let geo=m.geometry;if(!geo.boundingSphere)geo.computeBoundingSphere()
 if(m.isInstancedMesh){
 for(let i=0;i<m.count;i++){
 m.getMatrixAt(i,mat);mat.premultiply(m.matrixWorld);sph.copy(geo.boundingSphere).applyMatrix4(mat)
 let d=sph.center.distanceTo(cam.position)
 if(d>(m.material.map?275:100)||!fr.intersectsSphere(sph))continue
 draw(m,mat,d)}
 }else{
 sph.copy(geo.boundingSphere).applyMatrix4(m.matrixWorld)
 let d=Math.max(0,sph.center.distanceTo(cam.position)-sph.radius)
 if(d>far||!fr.intersectsSphere(sph)||d>95&&m.material.transparent)return
 draw(m,m.matrixWorld,d)
 }})
 g.putImageData(buf,0,0)
 }}
}

