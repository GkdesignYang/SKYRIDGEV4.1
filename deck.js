import {fleet} from './fleet.js'
// Three physically rendered lighting passes surround independently refreshed displays.
// The pilot's projection and instrument artwork share Blender's camera coordinates.
const {round,sin,cos,PI}=Math, teal='#68ffbd',aqua='#85e7ff',gold='#ffc353',ink='#020e12',white='#f3fff8'
const sat=x=>Math.max(0,Math.min(1,x)),num=(x,n=3)=>String(Math.round(x)).padStart(n,'0')
const heading=s=>(round(s.yaw*180/PI)%360+360)%360
const drawText=(p,t,x,y,h=15,c=white,align='center')=>{
 p.fillStyle=c;p.textBaseline='middle';p.textAlign=align;p.font='bold '+h+'px "Consolas","Liberation Mono",monospace';p.fillText(t,x,y)
}
function seg(p,x,y,x1,y1,c=teal,n=1.5){p.strokeStyle=c;p.lineWidth=n;p.beginPath();p.moveTo(x,y);p.lineTo(x1,y1);p.stroke()}
function ring(p,x,y,r,c,n=2,a=0,b=2*PI){p.strokeStyle=c;p.lineWidth=n;p.beginPath();p.arc(x,y,r,a,b);p.stroke()}
function box(p,x,y,w,h,c){p.fillStyle=c;p.fillRect(x,y,w,h)}
function gradient(p,a,b,c,d,colors){
 const g=p.createLinearGradient(a,b,c,d)
 colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g
}
function panel(p,x,y,w,h,light,fn){
 p.save();p.translate(x,y);p.beginPath();p.roundRect(-w/2,-h/2,w,h,4);p.clip()
 box(p,-w/2,-h/2,w,h,ink);fn()
 // Broad reflection shaped by the canopy and a fine horizontal scan pattern.
 p.globalAlpha=.05;for(let i=-h/2;i<h/2;i+=3)box(p,-w/2,i,w,1,'#000')
 p.globalAlpha=1
 let offset=light.sx*w*.74
 box(p,-w/2,-h/2,w,h,gradient(p,offset-w*.52,-h*.5,offset+w*.4,h*.45,['#c5d7ff14','#edffff2c','#c6e8ff05','#0a253006']))
 p.restore()
}
function primary(p,s){
 let speed=round(s.speed*3.6),alt=round(s.pos[1])
 p.save();p.rotate(-s.bank);p.translate(0,s.pitch*108.862)
 box(p,-360,-400,720,400,gradient(p,0,-163,0,0,['#072763','#095dae','#5599d2']))
 box(p,-360,0,720,400,gradient(p,0,0,0,194,['#9e572e','#472514']))
 seg(p,-290,0,290,0,white,2)
 for(let i=-9;i<=9;i++)if(i){
  let y=i*19,g=i%2===0?31:16;seg(p,-g,y,g,y,white,1.5)
  if(g===31)for(const x of [-46,46]){
   const X=x*cos(s.bank)+(y+s.pitch*108.862)*sin(s.bank)
   const Y=(y+s.pitch*108.862)*cos(s.bank)-x*sin(s.bank)
   if(Math.abs(X)<60&&Math.abs(Y)<90&&Math.abs(Y)>12)drawText(p,Math.abs(i)*10,x,y,13)
  }
 }
 p.restore()
 const angle=-s.bank;seg(p,sin(angle)*79,-12-cos(angle)*79,sin(angle)*90,-12-cos(angle)*90,gold,5)
 if(s.stalled){box(p,-44,48,88,28,'#a22216');drawText(p,'STALL',0,62,20)}
 ring(p,0,-12,91,white,1.5,3.82,5.6)
 for(let i=-5;i<=5;i++){let a=i*.158;seg(p,92*sin(a),-12-92*cos(a),100*sin(a),-12-100*cos(a),white,2)}
 for(let j of [-1,1]){
  let x=j*101
  box(p,x-30,-90,60,181,'#04101ed6')
  for(let a=-4;a<=4;a++){let step=j<0?10:50,val=j<0?s.speed*3.6:s.pos[1],v=Math.floor(val/step)*step-a*step,y=(val-v)*26/step;if(v<0||Math.abs(y)>84)continue;seg(p,x-j*31,y,x-j*24,y,white,1)
   if(Math.abs(y)>18)drawText(p,v,x,y,14)}
  box(p,x-31,-14,62,28,ink);p.strokeStyle=teal;p.lineWidth=1.8;p.strokeRect(x-31,-14,62,28)
  drawText(p,j<0?speed:alt,x,1,j>0&&alt>=10000?18:22,teal)
  seg(p,j*60,0,j*20,0,gold,5);seg(p,j*20,0,j*20,9,gold,5)
  seg(p,0,-7,12*j,5,gold,3.5)
 }
 box(p,-143,105,286,30,'#04101eef')
 drawText(p,s.craft===1?(s.hover?'HOLD':'FWD'):'M '+(s.speed/340).toFixed(2),-87,120,16,aqua)
 drawText(p,num(heading(s))+'°',0,120,18,white)
 drawText(p,s.craft===1?'AGL '+round(s.agl):'G '+s.g.toFixed(1),87,120,15,teal)
 drawText(p,'KM/H',-104,-117,16,teal);drawText(p,'ALT M',102,-117,15,teal)
}
function nav(p,s,w,width,height){
 const x=width/2,y=height/2,r=Math.min(x-8,y-44),radius=s.craft===1?4000:s.craft===3?16000:12000
 const k=r/radius
 p.save();p.rotate(-s.yaw)
 p.scale(k,k);p.translate(-s.pos[0],-s.pos[2]);p.drawImage(w.map,0,0,55705,55705);box(p,0,0,55705,55705,'#00121d65')
 for(let x=0;x<56000;x+=radius/4){seg(p,x,0,x,55705,'#70c9d339',1/k);seg(p,0,x,55705,x,'#70c9d339',1/k)}
 let a=s.pos
 const next=s.points[s.index]
 for(let q of s.points.slice(s.index)){
  seg(p,a[0],a[2],q[0],q[2],'#21120a',6/k)
  seg(p,a[0],a[2],q[0],q[2],q===next?gold:'#f6faff',3/k)
  ring(p,q[0],q[2],6/k,white,2/k);a=q
 }
 p.restore()
 for(let i=1;i<=2;i++)ring(p,0,0,r*i/2,'#e7fff78a',1.3)
 for(let j of [-1,1]){seg(p,0,-13,j*12,11,white,3);seg(p,j*12,11,0,6,white,3)}
 const sm=r<90
 for(let i=0;i<72;i++){
  let a=i*PI/36-s.yaw,t=r-(i%6?5:11)
  seg(p,t*sin(a),-t*cos(a),r*sin(a),-r*cos(a),teal,1.55)
  if(!(i%(sm?18:6)))drawText(p,['N','03','06','E','12','15','S','21','24','W','30','33'][i/6],(r-23)*sin(a),-(r-23)*cos(a),sm?14:17,white)
 }
 for(let i of [-1,1])box(p,-x,i*(y-17)-17,width,34,'#051722e8')
 drawText(p,'NAV',-x+11,-y+18,18,teal,'left');drawText(p,num(heading(s))+'°',0,-y+18,24,gold)
 drawText(p,radius/1000+' KM',x-11,-y+18,17,white,'right')
 drawText(p,'AGL '+round(s.agl),-x+11,y-15,18,white,'left')
 drawText(p,next?'W'+num(s.index+1,2)+' '+(Math.hypot(...next.map((v,i)=>v-s.pos[i]))/1000).toFixed(1)+' KM':'FREE',x-11,y-15,17,teal,'right')
}
function engines(p,s){
 const twin=s.craft===4,cmd=s.boost?1:s.throttle
 const count=s.spools.length,split=count===4,loads=count===1?[s.power,s.speed/340]:s.spools
 drawText(p,twin?'PWR %':'ENGINE',-84,-116,17,teal);drawText(p,'CMD '+round(cmd*100)+'%',70,-116,17,aqua)
 loads.forEach((v,i)=>{
  let x=split?-96+i*64:i?63:-63,y=-48,r=split?26:46,spd=count===1&&i===1
  ring(p,x,y,r,'#1a4645',split?6:8,2.34,7.09)
  ring(p,x,y,r,spd?aqua:teal,split?4:6,2.34,2.34+4.75*sat(v))
  for(let j=0;j<=10;j++){let t=2.34+.475*j;seg(p,x+(r-5)*cos(t),y+(r-5)*sin(t),x+(r+4)*cos(t),y+(r+4)*sin(t),white,1.25)}
  if(!spd){const t=2.34+4.75*(s.boost?1:s.throttle);seg(p,x+(r-8)*cos(t),y+(r-8)*sin(t),x+(r+6)*cos(t),y+(r+6)*sin(t),gold,3)}
  drawText(p,spd?v.toFixed(2):round(v*100),x,y,split?18:twin?27:24)
  drawText(p,spd?'MACH':count===1?'PWR %':twin?(i?'R':'L'):'E'+(i+1),x,split?-5:-19,twin?17:14,aqua)
 })
 const stats=[['V/S',round(-s.sink)+' M/S'],['ICE',round(s.ice*100)+' %'],['GEAR',s.gear?'DOWN':'UP'],['TIME',num(Math.floor(s.elapsed/60),2)+':'+num(s.elapsed%60|0,2)]]
 stats.forEach(([name,v],i)=>{
  let y=30+27*i;seg(p,-124,y-13,124,y-13,'#1d5053')
  drawText(p,name,-116,y,17,aqua,'left');drawText(p,v,113,y,19,i===1&&s.ice>.35?gold:teal,'right')
 })
}
function instrument(p,s,x,y,r,key,l){
 const [name,v,val]={
  power:['PWR',s.power,round(100*s.power)],
  lift:['V/S',.5-s.sink/(s.craft===1?60:220),round(-s.sink)],
  height:['ALT',s.pos[1]/5000,round(s.pos[1])],
  g:['G',.25+s.g/16,s.g.toFixed(1)],
  ground:['AGL',s.agl/3000,round(s.agl)],
  spd:['KM/H',s.speed/fleet[s.craft].max,round(s.speed*3.6)],
  rotor:['NR %',s.engine?.74+.26*s.power:0,round(s.engine?74+26*s.power:0)]
 }[key]
 p.save();p.translate(x,y);p.scale(r/60,r/60)
 p.beginPath();p.arc(0,0,59,0,PI*2);p.clip()
 box(p,-60,-60,120,120,gradient(p,0,-60,0,60,['#060a0f','#19222b','#080c10']))
 ring(p,0,0,48,'#9dc2bb',1.2,2.32,7.1)
 for(let i=0;i<=30;i++){
  const a=2.32+i*.159,b=i%5?44:38
  seg(p,49*cos(a),49*sin(a),b*cos(a),b*sin(a),white,i%5?1.3:2.9)
 }
 if(key==='power'||key==='rotor'||key==='g')ring(p,0,0,52,'#dc592b',3.5,6.51,7.09)
 drawText(p,name,0,-19,13,'#ccd6d6')
 const a=2.32+sat(v)*4.77
 p.save();p.rotate(a);seg(p,-13,0,44,0,'#181817',6);seg(p,-11,-1,44,-1,'#fff8d7',3);p.restore()
 ring(p,0,0,5,'#818078',4)
 box(p,-24,17,48,20,'#0d1117');drawText(p,val,0,28,String(val).length>=5?14:17,white)
 const o=l.sx*50
 box(p,-60,-60,120,120,gradient(p,o-15,-58,o+15,56,['#bce8ff45','#bfefff11','#ffffff03','#06102137']))
 p.restore()
}
const layouts=[
 [[-414,615,267,263],[0,691,381,442],[414,615,267,263],[393,352,226,78]],
 [[-351,552,375,358],[351,552,375,358],null,[0,300,164,82]],
 [[-403,594,339,340],[0,591,438,416],[403,594,339,340],[0,236,332,92]],
 [[-392,609,298,304],[0,720,364,230],[392,609,298,304],[0,325,356,84]],
 [[-411,566,328,312],[0,668,271,303],[411,566,328,312],[0,391,311,104]]
]
const dials=[
 [[-387,354,69,'g'],...[-656,656].flatMap((x,i)=> (i?['power','lift','height']:['spd','ground','lift']).map((k,j)=>[x,523+j*144,48,k]))],
 [[0,468,78,'rotor'],[0,673,78,'lift']],
 [[-421,294,38,'g'],[421,294,38,'lift']],
 [[-137,478,48,'spd'],[0,478,48,'lift'],[137,478,48,'height']],
 [[-133,243,48,'g'],[0,243,48,'lift'],[133,243,48,'spd']]
]
function glazing(p,s,l,sky){
 const dx=l.sx*470,dy=l.up*290
 p.save()
 p.globalCompositeOperation='screen'
 p.globalAlpha=l.strength*.35
 let color=s.craft===2?'#f7b54d6b':'#bae8ff5b'
 box(p,-2000,-1000,4000,1600,gradient(p,dx-770,-220-dy,dx-210,415-dy,[color,'#fafaff08','#dcf4ff00','#d8fafb18','#f6ffff00']))
 const glint=p.createRadialGradient(dx*1.9,-dy,1,dx*1.9,-dy,216)
 glint.addColorStop(0,'#ffeaa392');glint.addColorStop(.48,'#ffeeaa26');glint.addColorStop(1,'#fff5c900')
 p.globalAlpha=.31*l.strength*sat(l.front+.34)
 box(p,-1700,-880,3400,1550,glint)
 // Light catches fine hairlines only in a small region around the highlight.
 p.globalAlpha=.22*l.strength
 for(let j=0;j<55;j++){
  const x=sin(j*381.066)*1113,y=cos(j*913.29)*448-150
  if(Math.abs(x-dx*1.9)<236)seg(p,x,y,x+11+7*cos(j),y-3+7*sin(j),'#ffffff8b',1.15)
 }
 p.restore()
}
function windscreen(p,s,l){
 if(s.craft!==3&&s.craft!==1)return
 const wide=s.craft===3
 for(let q of [-1,1]){
  p.save();p.scale(q,1)
  p.translate(wide?639:552,0)
  p.rotate(wide?.26:-.22)
  box(p,23,-1400,1900,2060,wide?'#033d5827':'#053a392e')
  const rim=q*l.sx<0?'#a8b2b8':'#636d74'
  const brushed=gradient(p,-46,0,46,0,['#050c14','#0c171f',rim,'#4d5d65','#202b33','#16222a','#212b2e','#090f14','#41515a','#03080d'])
  box(p,-46,-1400,92,2090,brushed)
  box(p,-29,-1400,3,2090,'#fffde031')
  box(p,19,-1400,4,2090,'#03080d')
  for(let y=-910;y<=500;y+=77){
   ring(p,-6,y,6,'#829599',1.4);ring(p,-6,y,3,'#0b151e',5)
   seg(p,-9,y-2,-3,y+2,'#6c767f',1.8)
  }
  for(let y of [-311,167]){
   box(p,-31,y,54,40,gradient(p,0,y,0,y+40,['#090c10','#667581','#313942','#080e10']))
   box(p,-27,y+5,46,29,'#202830');seg(p,-24,y+11,14,y+11,'#56626b',1)
  }
  p.restore()
 }
}
function combiner(p,s,l,live,sky){
 p.save();p.beginPath()
 p.moveTo(-169,92);p.lineTo(-138,-161);p.quadraticCurveTo(-135,-198,-89,-200);p.lineTo(89,-200);p.quadraticCurveTo(135,-198,138,-161);p.lineTo(169,92);p.closePath()
 p.fillStyle=gradient(p,-150,-180,156,100,['#a1fcc05a','#376f713b','#1a373c66','#0d504d4c']);p.fill()
 p.strokeStyle='#15292898';p.lineWidth=6;p.stroke();p.lineWidth=2.5;p.strokeStyle='#b7ffdfbb';p.stroke();p.clip()
 p.save()
 p.scale(-1,1);p.globalAlpha=(.073+.063*sat(l.front))*l.strength
 p.globalCompositeOperation='screen'
 if(sky)p.drawImage(sky,1335+621*sin(s.yaw+s.orbit),308+95*sin(s.pitch),698,508,-172,-203,346,306)
 p.restore()
 let dx=l.sx*116
 box(p,-178,-208,356,320,gradient(p,-120+dx,-180,100+dx,50,['#fff5bb00','#fffac928','#fffac900','#fffac900']))
 if(live){
  let c='#a3ff96'
  p.shadowColor='#023407';p.shadowBlur=2.4;p.shadowOffsetY=1
  p.save();p.rotate(-s.bank)
  let step=52,angle=s.pitch*180/PI
  let low=Math.floor(angle/10)
  for(let j=low-5;j<=low+5;j++){
   let y=(angle/10-j)*step
   if(y< -122||y>73)continue
   for(let k of [-1,1]){
    if(j<0)p.setLineDash([5,4])
    seg(p,20*k,y,(j?49:80)*k,y,c,1.8);p.setLineDash([])
    if(j){seg(p,49*k,y,49*k,y+Math.sign(j)*5,c,1.5);drawText(p,j*10,66*k,y,13,c)}
   }
  }p.restore()
  for(let k of [-1,1]){
   let x=k*105;box(p,x-28,-45,56,27,'#072e2155')
   p.strokeStyle=c;p.lineWidth=1.8;p.strokeRect(x-28,-45,56,27)
   drawText(p,k<0?round(s.speed*3.6):round(s.pos[1]),x,-31,k>0&&round(s.pos[1])>=10000?16:19,c)
   for(let i=-3;i<=3;i++)if(i)seg(p,k*89,-31+21*i,k*(i%2?96:101),-31+21*i,c,1.6)
   seg(p,k*7,0,k*26,0,c,2.2)
  }
  ring(p,0,0,7,c,2);seg(p,0,-7,0,-15,c,1.8)
  for(let i=-7;i<=7;i++)seg(p,i*14,-141,i*14,i%2?-147:-152,c,1.5)
  drawText(p,num(heading(s))+'°',0,-165,20,c)
  drawText(p,s.g.toFixed(1)+' G',-97,60,15,c)
  drawText(p,s.hover?'HOLD':s.auto?'AUTO':'NAV',98,60,15,c)
  let tg=s.points[s.index];if(tg){let d=Math.hypot(...tg.map((v,i)=>v-s.pos[i]));drawText(p,'W'+num(s.index+1,2)+' '+(d/1000).toFixed(1),0,72,16,c)}
 }
 p.restore()
}
// Find the display under a CSS-pixel pointer using the most recent painted frame.
export function displayAt(s,clientX,clientY){
 if(!s.deckBox||!s.displays)return -1
 const [cx,cy,k]=s.deckBox
 const x=(clientX-cx)/k,y=(clientY-cy)/k
 return s.displays.findIndex(q=>q&&Math.abs(x-q[0])<=q[2]/2&&Math.abs(y-q[1])<=q[3]/2)
}
export function deck(p,s,w,W,H){
 const portraits=W/H<.84
 const l=s.light
 const size=portraits?Math.min(H/1640,W/1170):Math.min(H/1450,W/1370),zoom=s.photo?s.lensZoom:1,k=size*zoom
 const cx0=W/2-s.orbit*k*(s.photo?525:224),x=cx0
 const y0=portraits?H-size*924-Math.max(H*.157,108):H*.31
 const load=Number.isFinite(s.g)?s.g:1
 const y=Math.max(portraits?H-988*k-Math.max(H*.18,115):H-988*k,y0+(y0-H*.5)*(zoom-1)+s.tilt*k*(s.photo?477:183)+Math.max(-12,Math.min(12,(load-1)*1.5))*k)
 s.deckBox=[x,y,k]
 // Retain IDF geometry while its light passes load. Never substitute F-16 screens.
 const variant=s.craft===4||w.decks?.has(s.craft)?s.craft:0,on=s.stage>=2
 const images=w.decks?.get(variant)||(variant===4?null:w.plates)
 p.save()
 // Subtle canopy caustics, then a separate projected glass combiner.
 p.translate(x,y);p.scale(k,k)
 const bloom=p.createRadialGradient(0,-380,470,0,-320,1370)
 bloom.addColorStop(0,'#ffffff00');bloom.addColorStop(.74,'#f0d2a10c');bloom.addColorStop(.9,'#e6f6ff2b');bloom.addColorStop(.92,'#92eaff0e');bloom.addColorStop(1,'#25374258')
 box(p,-2300,-1500,4600,2800,bloom)
 glazing(p,s,l,w.sky);windscreen(p,s,l)
 if(variant!==1&&variant!==3)combiner(p,s,l,on,w.sky)
 box(p,-3000,985,6000,2500,'#10151b')
 for(let j of [-1,1]){
   p.save();p.scale(j,1)
   p.beginPath();p.moveTo(1575,823);p.lineTo(3000,1300);p.lineTo(3000,1340);p.lineTo(1575,1240);p.closePath()
   p.fillStyle='#11171e';p.fill();p.restore()
 }
 const layout=layouts[variant]
 if(!images){
  // Lightweight independent backup if a lighting texture has not decoded.
  const fill=gradient(p,-695,130,695,883,['#425666','#172531','#394957'])
  p.beginPath();p.moveTo(-2000,1100)
  for(const [a,b] of [[-700,440],[-200,96],[200,96],[700,440],[2000,1100]])p.lineTo(a,b)
  p.fillStyle=fill;p.fill()
  for(const [a,b,c,d] of layout){
   box(p,a-c/2-12,b-d/2-12,c+24,d+24,'#10171d')
   box(p,a-c/2,b-d/2,c,d,ink)
  }
 }
 const pass=i=>{if(images)p.drawImage(images[i],-1600,-450,3200,1440)}
 pass(0)
 let dir=sat((l.sx+.28)/.56),intensity=sat(l.up*2.8+.49)*l.strength
 p.globalAlpha=intensity*(1-dir);if(p.globalAlpha>.005)pass(1)
 p.globalAlpha=intensity*dir;if(p.globalAlpha>.005)pass(2);p.globalAlpha=1
 s.displays=layout
 function display(i,x,y,a,b){
  panel(p,x,y,a,b,l,()=>{
   if(i===1)return nav(p,s,w,a,b)
   p.scale(a/266,b/264)
   if(i===0)primary(p,s);else engines(p,s)
  })
 }
 for(const args of dials[variant])instrument(p,s,...args,l)
 if(on){
  if(variant===2){
   box(p,-592,370,1184,442,ink)
   for(const j of [-1,1]){
    seg(p,225*j,378,225*j,801,'#385666',2)
    drawText(p,j<0?'01   /   FLIGHT':'03   /   SYSTEMS',403*j,398,20,aqua)
    drawText(p,j<0?'V/S   '+round(-s.sink)+' M/S':'TRIP   '+(s.travel/1000).toFixed(1)+' KM',403*j,786,20,teal)
   }
  }
  layout.slice(0,3).forEach((q,i)=>{if(q)display(i,...q)})
 }
 if(s.stage>0)panel(p,...layout[3],l,()=>{
  const w=layout[3][2]/2-10,h=layout[3][3]/3.5,font=variant===1?15:Math.min(21,h*.78)
  const states=variant===1?[['AH-64',s.hover?'HOLD':s.auto?'AUTO':'MAN'],['ENG 1',round(s.spools[0]*100)+'%'],['ENG 2',round(s.spools[1]*100)+'%']]:
   [[fleet[s.craft].id,num(heading(s))+' DEG'],['NAV',s.auto?'AP ON':'MANUAL'],['SYS',s.engine?'ONLINE':'STANDBY']]
  states.forEach(([a,b],i)=>{drawText(p,a,-w,(i-1)*h,font,teal,'left');drawText(p,b,w,(i-1)*h,font,teal,'right')})
 })
 p.restore()
 if(on&&s.focusDisplay!=null&&!s.photo){
  const i=s.focusDisplay,d=Math.min(W*.88,H*.53,535)
  p.save();p.translate(W/2,H*.494)
  box(p,-d/2-6,-d/2-6,d+12,d+12,'#0b1827')
  p.strokeStyle='#799093';p.lineWidth=1.4;p.strokeRect(-d/2-6,-d/2-6,d+12,d+12)
  p.scale(d/350,d/350)
  display(i,0,0,350,350)
  box(p,-112,182,224,30,'#0c192bea')
  drawText(p,'轻触收起    ×',0,197,14,white)
  p.restore()
 }
}
