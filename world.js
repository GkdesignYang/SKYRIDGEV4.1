import {fleet} from './fleet.js'
import {accelerate} from './gpu.js'
import {build} from './model.js'
export const D=Math.PI/180, E=27.2, field=[615*E,16.24,1258*E],strip=-22.5*D
export const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mul=(a,k)=>a.map(x=>x*k),clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const {cos:C,sin:S,PI}=Math
export function axes(a,p=0,b=0){
 let r=[C(a),0,S(a)],u=[-S(a)*S(p),C(p),C(a)*S(p)],f=[S(a)*C(p),S(p),-C(a)*C(p)]
 return [add(mul(r,C(b)),mul(u,-S(b))),add(mul(u,C(b)),mul(r,S(b))),f]
}
const place=(org,ax,x,y,z)=>add(org,add(mul(ax[0],x),add(mul(ax[1],y),mul(ax[2],-z))))
export const fieldAxes=axes(strip)
export const runPos=(d,y=2.3,x=0)=>place(field,fieldAxes,x,y,d)
export const localPos=pos=>fieldAxes.map(v=>dot(sub(pos,field),v))
export async function world(canvas,progress){
 const ctx=canvas.getContext('2d',{alpha:true}),off=document.createElement('canvas'),oc=off.getContext('2d',{willReadFrequently:true})
 let count=0
 const get=async src=>{
   let o=new Image;o.src=src;await o.decode()
   progress('正在载入飞行场景　'+(++count)+' / 13')
   return o
 }
 const [bin,land,heights,sky,stone,relief,waves,cliffs,foliage,soil,plants,...plates]=await Promise.all([fetch('./engine.wasm').then(r=>r.arrayBuffer()),get('alps.jpg'),get('height.png'),get('sky.jpg'),get('stone.jpg'),get('relief.jpg'),get('waves.png'),get('cliff.jpg'),get('grass.jpg'),get('soil.jpg'),get('plants.webp'),...['shade','port','starboard'].map(n=>get(n+'.webp'))])
 progress('装载地形与机体')
 const e=(await WebAssembly.instantiate(bin)).instance.exports,b=e.memory.buffer
 function read(img,n,h=img.height){
  off.width=img.width;off.height=h;oc.drawImage(img,0,0)
  const a=oc.getImageData(0,0,off.width,h).data
  if(n===3){
   // Defuse the photographed solar hotspot. The moving light is drawn once,
   // using the same direction as the terrain, water and airframe lighting.
   for(let y=198;y<=752;y++)for(let x=2050;x<=2818;x++){
    let t=clamp((1-Math.hypot((x-2434)/384,(y-475)/277))*1.65,0,1)
    t*=t*(3-2*t)
    let i=(y*4096+x)*4
    for(let j=i;j<i+3;j++)a[j]+=(a[j-4*1652]-a[j])*t
   }
  }
  if(n!==2)new Uint8Array(b,e.buf(n),a.length).set(a)
  else {let o=new Uint16Array(b,e.buf(2),2048**2);for(let i=0;i<o.length;i++)o[i]=a[4*i]*256+a[4*i+1]}
 }
 read(land,1);read(heights,2);read(sky,3,1024);read(stone,8);read(relief,10);read(waves,11);read(cliffs,12);read(foliage,13);read(soil,14);read(plants,15);e.swells()
 off.width=off.height=1024;oc.drawImage(land,0,0,1024,1024)
 const groups=build(e),matrix=new Float32Array(b,e.buf(6),16)
 let img,eye,ca,focus,W,H,gpu
 try{gpu=accelerate(canvas,e,groups)}catch(err){console.warn('Software graphics',err)}
 function project(pos){
  let d=sub(pos,eye),z=dot(d,ca[2]),k=focus/Math.max(.05,z)
  return [W/2+k*dot(d,ca[0]),H/2-k*dot(d,ca[1]),z]
 }
 function draw(key,o,[r,u,f]){
  if(gpu)return gpu.draw(key,o,[...r,...u,...mul(f,-1)])
  matrix.set([...o,...r,...u,...mul(f,-1)])
  e.draw(...groups[key])
 }
 const glow=(x,y,r,c,outer)=>{if(r<.2||r>H*2)return;let a=ctx.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(.44,outer);a.addColorStop(1,'rgba(255,129,22,0)');ctx.fillStyle=a;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function frame(s,tm,sc=1){
  W=innerWidth;H=innerHeight
  const k=Math.min(sc,Math.sqrt(3300000/(W*H))),w=Math.round(W*k),h=Math.round(H*k)
  if(canvas.width!==w||canvas.height!==h||!img){
   canvas.width=w;canvas.height=h;img=new ImageData(new Uint8ClampedArray(b,e.buf(0),w*h*4),w,h)
  }
  let {pos,yaw,pitch,bank,cam,orbit=0,tilt=0,weather}=s
  const {wet,sunset,mist}=weather
  const plane=s.craft||0,profile=fleet[plane],body=plane?plane+'body':'fuselage',gear=plane?plane+'gear':'gear'
  e.scheme(plane)
  const display=s.preview&&cam===0
  let ax=s.frame||axes(yaw,pitch,bank)
  const shift=s.sunAngle||0
  const az=(133-6*sunset+tm*.018+shift)*D,el=.186-.073*sunset+.251*wet+.015*S(tm*.03)+.44*Math.abs(S(shift*D))*(1-.94*sunset)
  const sun=[S(az)*C(el),S(el),-C(az)*C(el)]
  const bands=S(pos[0]*.0012+pos[2]*.00069+tm*.033)+.47*C(pos[2]*.002-tm*.07)
  const broken=clamp((bands-.44)*1.65,0,1)
  const strength=(1-wet*.89)*(1-mist*.69)*(1-broken*(s.sky===3?.82:.39))
  s.light={sun,sx:dot(ax[0],sun),up:dot(ax[1],sun),front:dot(ax[2],sun),strength}
  const sunlight=[C(az),0,S(az),-S(az)*S(el),C(el),C(az)*S(el),...sun]
  let ratio=W/H;focus=H*(ratio<.94?.85:.997)
  if(cam===1&&s.photo)focus*=s.lensZoom
  const localAxes=(y,p,r)=>axes(y,p,r).map(([x,y,z])=>place([0,0,0],ax,x,y,z))
  if(cam===1||cam===2){
   eye=place(pos,ax,0,...profile.seat)
   ca=localAxes(orbit,tilt-(cam===1?.163:0),0)
  }else{
   let t=cam===3?1.99:s.intro
   let d=Math.max(1,(ratio<.8?1.05:1.45)/ratio)*(cam===3?24:19.1)*profile.cam*(s.zoom||1)
   if(display)d=(plane===3?20.7:plane===1?17.45:15.1)*Math.max(.79,(ratio<1.02?1.12:1.58)/ratio)*(s.zoom||1)
   const lean=s.camLean??bank*.73
   ca=localAxes(orbit-t*.169,tilt-(cam===3?.08:.126)-t*.02,-lean)
   eye=place(pos,ca,0,d*(s.photo?.018:cam===3?.023:.096),d)
   if(display){
    ca=localAxes(orbit,tilt,0)
    eye=place(pos,ca,-d*(ratio<1.02?0:.123)*W/focus,-d*(ratio<1.02?-.012:.074)*H/focus,d)
   }
   let low=e.height(eye[0],eye[2])+1.25
   if(eye[1]<low){let delta=low-eye[1];eye[1]=low;ca=localAxes(orbit-t*.169,tilt-.126-t*.02-Math.atan2(delta,d),-lean)}
  }
  let moving=[]
  matrix.set([...pos,...ax[0],...ax[1],...mul(ax[2],-1)])
  e.sunlight(...sunlight,strength)
  if(cam===0||cam===3){
   e.shadow(...groups[body])
   if(s.gear&&groups[gear])e.shadow(...groups[gear])
   function hinge(key,pivot,rotation){
    const o=sub(place(pos,ax,...pivot),place([0,0,0],rotation,...pivot))
    moving.push([key,o,rotation])
   }
   for(let side of [-1,1])for(let tail of [false,true]){
    const key=(plane?String(plane):'')+(tail?'tail':'wing')+side
    if(!groups[key])continue
    let a=(tail?.19:.105)*(s.elev||0)+side*(tail?.08:.19)*(s.ail||0)
    hinge(key,[0,tail?-.18:.12,tail?5.07:2.83],localAxes(0,a,0))
   }
   for(let [key,pivot,axis] of profile.rotors||[]){
    let spin=s.spin??.31
    const rot=axis===0?localAxes(0,0,spin):axis===1?localAxes(spin,0,0):localAxes(0,spin*2.13,0)
    moving.push([plane+key,place(pos,ax,...pivot),rot])
   }
   for(let [key,o,basis] of moving){
    matrix.set([...o,...basis[0],...basis[1],...mul(basis[2],-1)])
    e.shadow(...groups[key])
   }
  }
  matrix.set([...eye,...ca.flat()]);let trees=e.scatter(ratio)
  if(gpu&&!gpu.begin(w,h,focus*k,eye,ca,tm,wet,sunset,mist,sunlight,strength,sub(pos,eye),trees,plane)){gpu.remove();gpu=null}
  if(!gpu){matrix.set([...eye,...ca.flat()]);e.start(w,h,focus*k,tm,wet,sunset,mist);e.terrain(sc<.75?1:0);e.drawGrove()}
  if(Math.hypot(...sub(pos,field))<24000)draw('field',field,fieldAxes)
  if(cam===0||cam===3){
   draw(body,pos,ax)
   if(s.gear&&groups[gear])draw(gear,pos,ax)
   for(let surface of moving)draw(...surface)
  }
  if(gpu&&!gpu.ok()){gpu.remove();gpu=null;return frame(s,tm,sc)}
  ctx.setTransform(1,0,0,1,0,0)
  if(gpu)ctx.clearRect(0,0,w,h);else ctx.putImageData(img,0,0)
  ctx.setTransform(k,0,0,k,0,0)
  if(cam===0||cam===3) {
   const pt=(x,y,z)=>project(place(pos,ax,x,y,z))
   for(let [x0,y0,z0,size] of profile.jet||[]){
   let [x,y,z]=pt(x0,y0,z0),r=focus*size/z,t=s.power,dir=dot(sub(eye,pos),ax[2])
   if(dir< -z0-.06&&s.engine&&z>1){
    const thrust=clamp((t-.78)/.21,0,1),flicker=(.97+.019*S(tm*93)+.011*C(tm*61))*clamp((-dir-z0-.06)/2.2,0,1)
    const [xx,xy]=pt(x0+size,y0,z0),[yx,yy]=pt(x0,y0+size,z0)
    // Project the exhaust into the actual nozzle plane, then add rings
    // and a translucent heat plume behind it. All sizes are in scene units.
    ctx.save()
    ctx.transform(xx-x,xy-y,yx-x,yy-y,x,y)
    const g=ctx.createRadialGradient(.025,0,.01,0,0,1)
    for(let [k,c] of [[0,'#1c181a'],[.22,'#3b251e'],[.31,'#ed7338'],[.36,'#702614'],[.56,'#ac3b16'],[.69,'#f18838'],[.735,'#a74620'],[.83,'#422323'],[1,'#1d161b']])g.addColorStop(k,c)
    ctx.globalAlpha=clamp(t*1.23,0,1)*flicker;ctx.beginPath();ctx.arc(0,0,1,0,PI*2);ctx.fillStyle=g;ctx.fill()
    for(let i=0;i<48;i++){
     let a=i*PI/24
     ctx.beginPath();ctx.arc(0,0,.7,a,a+.033);ctx.arc(0,0,.31,a+.016,a,true);ctx.closePath()
     ctx.fillStyle=i%2?'#190d0c94':'#ffcd6a50';ctx.fill()
     ctx.beginPath();ctx.arc(0,0,.904,a,a+.083);ctx.strokeStyle='#c0592d78';ctx.lineWidth=.11;ctx.stroke()
    }
    ctx.restore()
    ctx.save();ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=t*t*flicker
    glow(x,y,r*1.85,'#ff740578','#ff410028')
    if(thrust>0){
     ctx.globalAlpha=thrust
     glow(x,y,r*1.31,'#f5f2e6','#ffa866bc')
     for(let i=0;i<36;i++){
      let a=i/36,[u,v]=pt(x0,y0,z0+.02+a*thrust*size*10.7)
      ctx.globalAlpha=thrust*(1-a)*.082*flicker
      glow(u,v,r*(1.05-.39*a+.12*S(a*26)),i<12?'#a6c8ff':'#f7d4bb',i<13?'#5548e6bb':'#b4635785')
     }
    }
    ctx.restore()
   }
   }
   for(let side of [-1,1]){
    let [x,y,z]=pt(side*profile.tip[0],profile.tip[1],profile.tip[2]);if(z<.1)continue
    glow(x,y,focus*.19/z,side>0?'#92fff5':'#ff5444',side>0?'#35fff369':'#ff090969')
   }
  }
  // Atmospheric veiling and the solar disk follow the actual projection.
  const lightZ=dot(ca[2],sun)
  if(lightZ>.28&&strength>.14){
   const x=W/2+focus*dot(ca[0],sun)/lightZ,y=H/2-focus*dot(ca[1],sun)/lightZ
   let visible=true
   for(let d=45;d<18500;d=d*1.083+32)if(e.height(eye[0]+d*sun[0],eye[2]+d*sun[2])>eye[1]+d*sun[1]){visible=false;break}
   if(visible&&x>-H&&x<W+H&&y>-H&&y<H*1.5){
    ctx.save();ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=strength*(1-.66*wet)*.68
    glow(x,y,H*.46,sunset>.5?'#ff903c6c':'#ffe1a13d','#ffbf7710')
    glow(x,y,H*.125,'#fff1ae5b','#ffbe6814')
    glow(x,y,H*.048,'#fff5d7bf','#ffca6822')
    // Very small anisotropic light streaks soften the transition around the disc.
    const alpha=ctx.globalAlpha
    ctx.translate(x,y)
    for(let j=0;j<8;j++){
     ctx.save();ctx.rotate(j*PI/8+.11);ctx.scale(1,.063)
     ctx.globalAlpha=alpha*(.62+.28*C(j*2));glow(0,0,H*(.061+.022*S(4.5*j)),'#fffcd598','#ffb94516');ctx.restore()
    }
    ctx.translate(-x,-y);ctx.globalAlpha=clamp(strength*1.35,0,1)
    ctx.fillStyle='#ffffee';ctx.beginPath();ctx.arc(x,y,H*(.012+.005*sunset),0,PI*2);ctx.fill()
    ctx.globalAlpha=alpha*.68
    for(let [a,r,b] of [[1.15,.021,'#fff6a511'],[1.36,.052,'#81f7f316'],[1.92,.11,'#fdb7650e']])glow(x+(W/2-x)*a,y+(H/2-y)*a,H*r,b,b)
    ctx.restore()
   }
  }
  if(wet>.1){
   ctx.save();ctx.globalAlpha=.39*wet;ctx.strokeStyle='#d7e6ef';ctx.lineWidth=1;ctx.beginPath()
   for(let i=1;i<136;i++){
    let a=(i*31.726)%6.283,r=(i*537+tm*920)%(W*.77),x=Math.cos(a),y=Math.sin(a)
    ctx.moveTo(W*.5+x*r,H*.4+y*r);ctx.lineTo(W*.5+x*(r+15)+2,H*.4+y*(r+15)+5)
   }ctx.stroke();ctx.restore()
  }
  if(mist>.02){ctx.fillStyle='rgba(215,227,240,'+mist*.49+')';ctx.fillRect(0,0,W,H)}
 }
 function copyFrame(){
  const copy=document.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height
  const p=copy.getContext('2d')
  if(gpu)p.drawImage(document.getElementById('graphics'),0,0)
  p.drawImage(canvas,0,0)
  p.setTransform(copy.width/W,0,0,copy.height/H,0,0)
  return p
 }
 // Keep only the base and the selected deck decoded, including on mobile.
 const decks=new Map([[0,plates]])
 let requested=0,loading=null
 function prepare(i,redraw=()=>{}){
  if(requested===i&&loading)return loading
  requested=i
  for(const key of decks.keys())if(key&&key!==i)decks.delete(key)
  if(decks.has(i))return loading=Promise.resolve()
  if(i===4){
   // A partially decoded IDF still has the correct bezel, status and gauge locations.
   const frames=[]
   const work=['shade','port','starboard'].map(async (side,index)=>{
    const img=new Image
    img.src='idf-'+side+'.webp'
    await img.decode()
    if(requested!==i||loading!==job)return
    frames[index]=img
    const base=frames[0]||img
    decks.set(i,[base,frames[1]||base,frames[2]||base])
    redraw()
   })
   const job=Promise.allSettled(work).then(()=>{
    if(requested!==i||loading!==job)return
    if(!frames.some(Boolean)){loading=null;throw new Error('IDF texture unavailable')}
   })
   return loading=job
  }
  return loading=Promise.all(['shade','port','starboard'].map(async side=>{
   const img=new Image;img.src='p'+i+'-'+side+'.webp';await img.decode();return img
  })).then(frames=>{if(requested===i)decks.set(i,frames)}).catch(e=>{if(requested===i)loading=null;throw e})
 }
 return {decks,prepare,plates,sky,frame,project,copyFrame,ground:e.height,map:off,ctx,fast:()=>!!gpu}
}
