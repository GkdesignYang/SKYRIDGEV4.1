import {deck} from './deck.js'
import {D,field,sub,clamp} from './world.js'
import {km,dist,clock} from './flight.js'
const {sin:S,cos:C,PI}=Math,amber='#ffba37',white='#f5fbff',dark='rgba(3,22,37,.62)',mint='#89ffd8'
const hd=a=>(Math.round(a/D)%360+360)%360
const pad=(x,n=2)=>String(x).padStart(n,'0')
const compass=['N','NE','E','SE','S','SW','W','NW']
let p,W,H,Sz
function line(ps,color=white,l=1,fill=false,dash=[]){
 p.beginPath();for(let [x,y] of ps)p.lineTo(x,y)
 if(fill){p.closePath();p.fillStyle=color;p.fill()}
 else{p.setLineDash(dash);p.strokeStyle=color;p.lineWidth=l;p.stroke();p.setLineDash([])}
}
function arc(x,y,r,c,l=1,a=0,b=2*PI,fill=false){
 p.beginPath();p.arc(x,y,r,a,b);if(fill){p.fillStyle=c;p.fill()}else{p.strokeStyle=c;p.lineWidth=l;p.stroke()}
}
function label(str,x,y,size=14,col=white,bold=600,align='center'){
 p.textAlign=align;p.textBaseline='middle';p.font=bold+' '+size+'px Arial,"Microsoft YaHei",sans-serif';p.fillStyle=col;p.fillText(str,x,y)
}
function rect(x,y,w,h,col){p.fillStyle=col;p.fillRect(x,y,w,h)}
function shadow(blur=4){p.shadowColor='#001324b0';p.shadowBlur=blur;p.shadowOffsetY=blur?.8:0}
function compassTape(s){
 let width=Math.min(W*.382,530),y=Math.max(H*.038,28)
 let scale=clamp(W/1250,.82,1.12)
 if(W<700){scale=.8;width=W*.56;y=H>520?137:75}
 else if(H<510)y=19
 p.save();p.translate(W/2,y);p.scale(scale,scale)
 let hdg=(s.yaw/D%360+360)%360,span=width/scale
 for(let d=Math.floor(hdg)-50;d<=hdg+50;d++){
  let x=(d-hdg)*5.6;if(Math.abs(x)>span/2||d%2!==0&&d%15!==0)continue
  p.globalAlpha=clamp((span/2-Math.abs(x))/46,0,1)
  let k=(d+360)%360,big=k%15===0
  if(big&&Math.abs(x)>48)label(k%45===0?compass[k/45]:pad(k,3),x,2,14)
  line([[x,14],[x,big?26:k%10===0?23:19]],white,big?1.8:1)
 }

 p.globalAlpha=1
 line([[-6,28],[6,28],[0,20]],amber,1,true)
 rect(-31,-10,62,24,'rgba(6,24,43,.65)');label(pad(hd(s.yaw),3)+'°',0,3,18,white,700)
 p.restore()
}
function tape(v,right,short){
 let a=right?-1:1,k=clamp(Math.min(W/1270,H/780),.72,1.13)
 if(W<570)k=.64
 let x=right?W-24:24;if(W<700)x=right?W-6:6
 const direction=right?'right':'left',step=right?100:50,unit=right?'ALT  M':'SPD  KM/H',y=H*(short?.4:.485)
 p.save();p.translate(x,y);p.scale(k,k)
 const half=Math.min(H*.158/k,143),px=47
 let value=Math.round(v)
 for(let i=Math.max(0,Math.floor((value/step-4)*5));i<=(value/step+4)*5;i++){
  let yy=(value/step-i/5)*px
  if(Math.abs(yy)>half||Math.abs(yy)<29)continue
  p.globalAlpha=clamp((half-Math.abs(yy))/29,0,1)*.92
  let major=i%5===0
  line([[a*7,yy],[a*(major?25:14),yy]],white,major?1.7:1.2)
  if(major)label(Math.round(i*step/5),a*33,yy,14,white,600,direction)
 }
 p.globalAlpha=1
 let ps=[[0,-22],[83*a,-22],[96*a,0],[83*a,22],[0,22],[0,-22]]
 line(ps,dark,0,true);line(ps,'#ffffffdf',1.25);line([[0,-21],[0,21]],amber,3.4)
 label(value,43*a,1,29,white,700)
 rect(0,-45,84*a,20,'#0c243959');label(unit,a*42,-34,13,white,700)
 p.restore()
}
function map(s,w,x,y,size,mini){
 p.save();p.translate(x,y)
 let r=size/2,k=r/8200
 if(mini){
  arc(0,0,r,dark,0,0,PI*2,true);arc(0,0,r-1,'#ffffffbe',1.25);p.save();arc(0,0,r*.9,'#ffffff66');p.clip()
  p.rotate(-s.yaw);p.scale(k,k);p.translate(-s.pos[0],-s.pos[2])
 }else{
  k=size/55705.6;p.scale(k,k);p.translate(-27852.8,-27852.8)
 }
 p.drawImage(w.map,0,0,55705.6,55705.6);rect(0,0,55706,55706,mini?'#00182798':'#00162d42')
 let gap=mini?2500:5000
 for(let d=0;d<55706;d+=gap){
  line([[0,d],[55705,d]],'#d2e6fc40',.7/k);line([[d,0],[d,55705]],'#d2e6fc40',.7/k)
 }
 p.save();p.translate(field[0],field[2]);p.rotate(-22.5*D);rect(-1.6/k,-1340,3.2/k,2680,white);p.restore()
 if(!mini)label('机场',field[0]+24/k,field[2],14/k,white)
 let points=[s.pos,...s.points.slice(s.index)].map(v=>[v[0],v[2]])
 if(points.length>1){
  line(points,'#112532ac',4/k);line(points,amber,2.2/k,false,[6/k,4/k])
  for(let i=1;i<points.length;i++){
   let [x,y]=points[i],rr=mini?4.7/k:10/k
   arc(x,y,rr,amber,1,0,PI*2,true);arc(x,y,rr,'#291904',1/k)
   if(!mini)label(i+s.index,x,y,13/k,'#142638',800)
  }
 }
 p.translate(s.pos[0],s.pos[2]);p.rotate(s.yaw);p.scale(1/k,1/k)
 if(mini){arc(0,0,r*.46,'#ffffff60');arc(0,0,r*.22,'#ffffff51')}
 line([[0,-13],[3,-3],[12,4],[12,6],[2.4,4],[2,10],[5,13],[-5,13],[-2,10],[-2.4,4],[-12,6],[-12,4],[-3,-3]],white,1,true)
 if(mini){
  p.restore();for(let i=0;i<72;i++){
   let a=i*PI/36-s.yaw,dx=S(a),dy=-C(a)
   line([[dx*(r-2),dy*(r-2)],[dx*(r-(i%3?5:8)),dy*(r-(i%3?5:8))]],i%3?'#fff9':'#fff',1)
   if(i%18===0)label(compass[i/9],dx*(r-17),dy*(r-17),clamp(r*.14,10,14),i===0?amber:white,700)
  }
  line([[-5,-r-4],[0,-r+3],[5,-r-4]],amber,1,true)
 }
 p.restore()
}
function gauge(s,x,y,r){
 p.save();p.translate(x,y);p.scale(r/95,r/95)
 arc(0,0,86,'rgba(7,23,39,.43)',1,0,PI*2,true)
 const start=PI*.755,end=PI*2.245
 let val=s.boost?1:s.throttle
 arc(0,0,91,'#ffffffb0',1.2,start-.07,end+.07)
 for(let i=0;i<60;i++){
  let a=start+(end-start)*i/60
  line([[C(a)*72,S(a)*72],[C(a)*84,S(a)*84]],(i+.5)/60<=val?amber:'#ffffff57',3.8)
  if(i%10===0)line([[C(a)*61,S(a)*61],[C(a)*68,S(a)*68]],white,1.4)
 }
 line([[C(end)*72,S(end)*72],[C(end)*84,S(end)*84]],'#fff9',3)
 label('THR',0,-34,14,'#ffffffde',700)
 label(Math.round(val*100),-6,1,44,white,700);label('%',val<1?32:41,7,18,white)
 label(s.boost?'BOOST':'油 门',0,38,15,s.boost?amber:white)
 label('M '+(s.speed/340).toFixed(2),0,78,15,white)
 p.restore()
}
export function chart(c,s,w){
 p=c.getContext('2d');let n=c.getBoundingClientRect().width;c.width=c.height=n*2;p.scale(2,2);map(s,w,n/2,n/2,n,false)
}
function guide(s,w,active){
 const pt=s.points[s.index];if(!pt||s.stage<3)return
 let [x,y,z]=w.project(pt),q=sub(pt,s.pos),r=dist(pt,s.pos),k=clamp(H/800,.76,1.09)
 if(!active&&s.id!==3)y-=H*.045
 let low=W<580?H*.24:85,high=H*(s.cam===1?.57:.8)
 let out=z<=0||x<W*.11||x>W*.89||y<low||y>high
 if(z<=0)x=Math.sin(Math.atan2(q[0],-q[2])-s.yaw)<0?0:W
 let a=Math.atan2(y-H/2,x-W/2)
 x=clamp(x,W*.14,W*.86);y=clamp(y,low,high)
 p.save();p.translate(x,y);p.scale(k,k)
 if(out){p.save();p.rotate(a);line([[31,0],[21,-7],[21,7]],amber,1,true);p.restore()}
 const d=Math.min(active?24:15,13+4200/Math.max(100,r))
 if(active&&z>0&&!out&&s.id!==3){let rr=clamp(300*H/z,32,H*.38)
 p.setLineDash([rr*.19,rr*.07]);arc(0,0,rr,'#ffc3449e',2.3);p.setLineDash([])}
 const shape=[[0,-d],[d,0],[0,d],[-d,0],[0,-d]]
 line(shape,'#34271184',5);line(shape,amber,2.7)
 arc(0,0,2.6,white,1,0,PI*2,true)
 let tag=(s.id===3?'跑道':('航点 '+pad(s.index+1)))+'  ·  '+km(r)
 let ty=out?d+18:-d-19;rect(-67,ty-12,134,24,'#0b213c80');label(tag,0,ty+1,14,white)
 p.restore()
}
export function hud(canvas,s,w,active,touch){
 W=innerWidth;H=innerHeight;let ratio=Math.min(2,window.devicePixelRatio||1)
 if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)}
 p=canvas.getContext('2d');p.setTransform(ratio,0,0,ratio,0,0);p.clearRect(0,0,W,H)
 if(s.cam===1)deck(p,s,w,W,H)
 if(s.photo)return
 if(s.stage<3&&active){shadow();label(['点击下方「电源」唤醒座舱','点击「仪表」接通航电','点击「启动」完成准备'][s.stage],W/2,H*.178,W<550?15:21);shadow(0);return}
 if(s.cam===1)return
 let simple=s.cam===2
 shadow();compassTape(s)
 tape(s.speed*3.6,false,simple);tape(s.pos[1],true,simple)
 if(!simple&&!(touch&&active)){
  const m=document.getElementById('mini').getBoundingClientRect(),r=m.width*.5
  if(r>2){shadow(0);map(s,w,m.x+r,m.y+r,m.width,true);shadow(3)
  gauge(s,W-m.x-r,m.y+r,r)}
 }
 if(s.cam!==1&&active){
  let x=W/2,y=H*.352;arc(x,y,5,white,1.4);line([[x-18,y],[x-5,y]]);line([[x+5,y],[x+18,y]]);line([[x,y-5],[x,y-12]])
 }
 guide(s,w,active)
 if(active&&W>680&&H>490){
  let text='G '+s.g.toFixed(1)+'    /    AGL '+Math.round(s.agl)+' M'
  label(text,W/2,H*(simple?.59:.88),13,'#fff')
 }
 if(active&&(s.auto||s.hover))label(s.hover?'HOVER':'AUTO',W/2,W<700&&H>520?172:Math.max(H*.038,28)+48,14,amber)
 shadow(0)
}
