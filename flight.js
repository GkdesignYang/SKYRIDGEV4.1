import {fleet} from './fleet.js'
import {axes,E,D,dot,strip,add,mul,sub,clamp,localPos,runPos} from './world.js'
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const km=n=>(n/1000).toFixed(1)+' km'
export const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
export const route=(x,z,h)=>[x*E,h,z*E]
export const missions=[
 {name:'峡湾穿越',blurb:'沿米尔福德峡湾飞过 6 个航点，在雪岭上空冲线。',sky:0,start:route(374,1064,1620),heading:121,points:[route(495,1132,1640),route(610,1200,1670),route(697,1338,1700),route(843,1388,1980),route(950,1450,2360),route(1080,1540,2550)]},
 {name:'风暴巡航',blurb:'穿越降雨与风切变。留意积冰，使用除冰开关保持升力。',sky:2,start:route(1190,1620,2930),heading:308,points:[route(1040,1510,2940),route(912,1380,2670),route(760,1340,2300),route(618,1260,1870),route(504,1130,1430)]},
 {name:'冷舱起飞',blurb:'在互动座舱中唤醒飞机，离开跑道后穿过两个爬升航点。',sky:0,start:runPos(1120),heading:-22.5,points:[runPos(-1690,230),route(467,1104,1280)]},
 {name:'黄昏着陆',blurb:'沿跑道中心线进场，轻柔接地并在跑道末端前刹停。',sky:1,start:runPos(-2770,134),heading:157.5,points:[runPos(-760,2)]},
 {name:'自由飞行',blurb:'探索约 56 × 56 公里的山海地图。点击小地图，自行编排航线。',sky:0,start:route(446,1080,2370),heading:112,points:[]}
]
export const skies=['晴空','黄昏','风暴','流云']
export const landscapes=[
 {name:'河谷低飞',start:route(675,1358,106),heading:341,sunAngle:-143,sky:0},
 {name:'镜湖巡游',start:route(1054,480,193),heading:172,sunAngle:7,sky:3},
 {name:'海岸落日',start:route(235,836,152),heading:30,sunAngle:-93,sky:1},
 {name:'雪岭航拍',start:route(830,1160,2550),heading:141,sunAngle:-44,sky:0}
]
export function create(id,mode,craft=0,spot=-1){
 let m=missions[id],cold=id===2,landing=id===3
 if(id!==4)spot=-1
 if(spot>=0)m={...m,...landscapes[spot]}
 return {id,m,mode,craft,spin:.31,hover:false,spot,sunAngle:m.sunAngle||0,pos:[...m.start],yaw:m.heading*D,bank:id===0?-.29:0,pitch:landing?-3.6*D:0,path:landing?-4*D:0,
 spools:Array(fleet[craft].engines).fill(cold?0:landing?.245:.74),speed:cold?0:landing?(craft===1?53:83):fleet[craft].cruise,ail:0,elev:0,power:cold?0:landing?.245:.74,throttle:cold?0:landing?.245:.74,
 engine:!cold,stage:cold?0:3,gear:cold||landing||craft===1,onGround:cold,brake:cold,auto:false,deice:false,ice:0,g:1,boost:false,
 elapsed:0,index:0,cam:cold?1:0,orbit:0,tilt:0,intro:id===0?1:0,sky:m.sky,weather:{wet:m.sky===2?1:0,sunset:m.sky===1?1:0,mist:0},
 points:m.points.map(p=>[...p]),groundSpeed:0,sink:0,travel:0,agl:0,done:false,alpha:0,stalled:false,gust:0,warning:'',lastLog:-1,fail:'',iceWarn:false}
}
export const dist=(p,q)=>Math.hypot(...sub(p,q))
const approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
// Integrate rotations about the moving airframe axes. Euler readouts are outputs only.
const rotatePair=(a,b,k)=>add(mul(a,Math.cos(k)),mul(b,Math.sin(k)))
const unit=v=>mul(v,1/Math.max(1e-9,Math.hypot(...v)))
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const yawWorld=([x,y,z],a)=>[x*Math.cos(a)-z*Math.sin(a),y,z*Math.cos(a)+x*Math.sin(a)]
export function attitude(s,dt,a,b,yaw,sim,landing,flow,turbulence,vStall){
 let [right,up,fwd]=s.frame||axes(s.yaw,s.pitch,s.bank)
 let velocity=s.track||axes(s.yaw,s.path)[2]
 const f=fleet[s.craft]
 let rollRate=s.ail*(sim?1.58:2.34)*(s.auto?Math.sqrt(f.roll):f.roll)*flow+turbulence*.031*f.wind
 if(!s.auto){
   let recover=(1-Math.min(1,Math.abs(a)*2))*(1-Math.min(1,Math.abs(b)*2))
   rollRate-=clamp(s.bank,-1.4,1.4)*Math.cos(s.pitch)*(sim?.11:1.57)*recover*f.trim
 }
 right=rotatePair(right,up,-rollRate*dt)
 up=unit(cross(right,fwd))
 const input=s.elev*(sim?.55:.78)*(s.auto?Math.sqrt(f.rate):f.rate)*flow
 const trim=-(s.auto||landing?0:sim?.058:.545)*f.trim*s.pitch*(1-Math.min(1,Math.abs(b)*2))*Math.sign(up[1])
 const pitchStep=(input+trim+turbulence*.009*f.wind)*dt
 // In the local frame a sustained pull continues through the zenith and nadir.
 fwd=rotatePair(fwd,up,pitchStep)
 up=unit(cross(right,fwd))
 fwd=rotatePair(fwd,right,yaw*.265*f.turn*dt)
 right=unit(cross(fwd,up))
 let bankYaw=-(s.auto||!sim?.595:.40)*right[1]*(s.auto?1:f.turn)*flow*(1-Math.min(1,Math.abs(b)*1.4))*dt
 fwd=unit(yawWorld(fwd,bankYaw));right=unit(yawWorld(right,bankYaw));up=unit(cross(right,fwd))
 const alpha=Math.asin(clamp(-dot(velocity,up),-1,1))
 let critical=(sim?.33:.41)-s.ice*.098
 const loss=clamp((Math.abs(alpha)-critical)*2.35,0,.85)
 const lift=flow*(1-.45*s.ice)*(1-loss)
 const rate=(s.auto?6.6:sim?3.35*f.follow:5.65*f.follow)*lift+.38
 const old=velocity
 velocity=unit(add(mul(velocity,Math.exp(-dt*rate)),mul(fwd,1-Math.exp(-dt*rate))))
 s.stalled=s.speed<vStall*.93||alpha>critical+.09
 velocity[1]-=dt*((s.stalled?.33:0)+(1-lift)*9.81/Math.max(45,s.speed))
 if(s.stalled){
   fwd[1]-=dt*.28;fwd=unit(fwd);right=unit(cross(fwd,up));up=unit(cross(right,fwd))
 }
 s.track=unit(velocity)
 s.frame=[right,up,fwd]
 s.alpha=alpha
 s.path=Math.asin(clamp(s.track[1],-1,1))
 s.pitch=Math.asin(clamp(fwd[1],-1,1))
 if(Math.hypot(fwd[0],fwd[2])>.0001){
   s.yaw+=wrap(Math.atan2(fwd[0],-fwd[2])-s.yaw)
   s.bank=Math.atan2(-right[1],up[1])
 }
 s.camLean=approach(s.camLean??0,clamp(s.bank,-1.2,1.2)*.73*clamp(up[1]*2.8,0,1),5,dt)
 if(dt>0){
  const load=up[1]+s.speed*dot(sub(s.track,old),up)/(dt*9.81)
  if(Number.isFinite(load))s.g=approach(Number.isFinite(s.g)?s.g:1,load,4,dt)
 }
 s.rotation=(s.rotation||0)+pitchStep
}
export function air(s,dt,keys,ground,notify){
 // A queued RAF can predate the start/resume click. A zero-length step
 // would poison the load factor (change in velocity divided by dt).
 if(s.done||s.fail||!(dt>0)||!Number.isFinite(dt))return
 const {pos:p,points}=s,sim=s.mode===1,landing=s.id===3
 const profile=fleet[s.craft],heli=s.craft===1
 if(profile.rotors&&s.engine)s.spin=(s.spin+dt*(heli?12.7:23.8)*(.74+.28*s.power))%(Math.PI*200)
 let t=s.elapsed+=dt
 s.intro*=Math.exp(-1.35*dt)
 const trg=points[s.index],wx=s.weather
 wx.wet=approach(wx.wet,s.sky===2?.81+.19*Math.cos(t*.12):0,1.3,dt)
 wx.sunset=approach(wx.sunset,+(s.sky===1),1.2,dt)
 const oldMist=wx.mist
 wx.mist=approach(wx.mist,s.sky===3?Math.max(0,Math.sin(.225*t-.9))**2*.9:s.sky===2?.35*Math.max(0,Math.sin(.25*t))**2:0,1.8,dt)
 if(oldMist<.39&&wx.mist>=.39)notify('cloud')
 s.ice=clamp(s.ice+dt*(s.deice?-.13:(wx.wet>.4&&p[1]>1750)?.016:-.008),0,1)
 if(s.ice>.25&&!s.iceWarn){s.iceWarn=true;notify('ice')}
 let a=keys.x,b=keys.y,yaw=keys.yaw
 if(s.auto&&(Math.abs(a)+Math.abs(b)+Math.abs(yaw)>.08)){s.auto=false;notify('manual')}
 const local=localPos(p)
 if(s.auto){
  if(heli){
   const delta=trg?sub(trg,p):[0,0,0],range=Math.hypot(delta[0],delta[2])
   const error=trg?wrap(Math.atan2(delta[0],-delta[2])-s.yaw):0
   a=clamp(error*1.35,-.72,.72);yaw=clamp(error*.65,-.59,.59)
   b=clamp(delta[1]*2.8/Math.max(210,range),-.88,.96)
   s.throttle=trg?.84:.58;s.brake=false
   if(landing){
    a=0;yaw=wrap(157.5*D-s.yaw)*1.6
    s.throttle=s.onGround?0:.51;s.brake=s.onGround
    b=clamp(((local[2]-760)*.058+18.55-p[1])*.028-.108,-.3,.15)
   }
  }else if(landing&&trg){
   let rem=local[2]-760
   let h=clamp(rem*.0665,2,300)+18.6
   let course=157.5*D+clamp(local[0]*.005,-.28,.28)
   let path=clamp((h-p[1])*.007-(rem<100?.028:.065),-.11,.04)
   a=clamp((wrap(course-s.yaw)*4-s.bank)*1.1,-1,1)
   b=(path-s.pitch)*1.33
   s.throttle=rem<205?0:clamp(.15+(76-s.speed)*.04,0,.6);s.gear=true
   if(s.onGround){s.brake=true;s.throttle=0}
  }else if(trg){
   let q=sub(trg,p),dh=Math.hypot(q[0],q[2])
   let da=wrap(Math.atan2(q[0],-q[2])-s.yaw)
   let offset=clamp(Math.atan2(q[1],Math.max(350,dh)),-.35,.44)
   a=clamp((clamp(da*2.8,-1.06,1.06)-s.bank)*1.2,-1,1)
   b=s.onGround?(s.speed>Math.max(68,profile.stall*1.46)?.55:0):clamp((offset-s.pitch)*1.46,-1,1)
   s.throttle=s.onGround||s.speed<136?1:clamp(.61+(Math.min(185,profile.cruise)-s.speed)*.009,.12,.93)
   s.brake=false
  }else{a=-s.bank;b=-s.pitch;s.throttle=.65}
 }
 if(!s.auto)s.throttle=clamp(s.throttle+keys.thr*dt*.47,0,1)
 s.boost=keys.boost&&s.engine
 const demand=s.engine?(s.boost?1:s.throttle):0
 let total=0
 for(let i=0;i<s.spools.length;i++){
   const k=profile.lag*(1+(i-(s.spools.length-1)*.5)*.085)
   total+=s.spools[i]=approach(s.spools[i],demand,k,dt)
 }
 s.power=total/s.spools.length
 const response=profile.stick
 s.elev=approach(s.elev,b,(sim?3.76:6.2)*response,dt);s.ail=approach(s.ail,a,(sim?4.2:7.8)*response,dt)
 let turbulence=profile.wind*wx.wet*(Math.sin(t*2.84)+Math.sin(t*1.51)*.5+Math.sin(t*.7)*1.7)
 const manualRotor=heli
 if(manualRotor){
  // Arcade rotor handling has separate horizontal and vertical velocity.
  // Position hold smoothly brakes horizontal travel without a wing stall.
  const liftOff=s.onGround&&!s.brake&&s.power>.4
  if(liftOff){s.onGround=false;s.hop=2.5;s.climb=5;notify('airborne')}
  s.hop=Math.max(0,(s.hop||0)-dt)
  s.stalled=false;s.alpha=0
  const hover=s.hover||s.hop>0
  s.speed=approach(s.speed,s.onGround||hover||keys.brake?0:s.power*profile.max,hover?2.35:1.02,dt)
  if(s.speed<.002)s.speed=0
  s.climb=approach(s.climb??-s.sink,s.onGround?0:(s.hop>0?9:0)+s.elev*27,3.8,dt)
  s.bank=approach(s.bank,s.onGround?0:s.ail*.64,3.6,dt)
  s.pitch=approach(s.pitch,s.onGround?0:s.elev*.29-.0012*s.speed,3.6,dt)
  s.yaw+=dt*(yaw*.93+s.bank*1.08)*(s.onGround?0:1)
  s.frame=axes(s.yaw,s.pitch,s.bank);s.track=axes(s.yaw)[2]
  s.camLean=s.bank*.62;s.path=0;s.g=1+s.elev*.36
 }else{
 s.climb=null
 const rho=Math.exp(-p[1]/9250),q=s.speed*s.speed*rho
 const vStall=profile.stall*(sim?1.173:1)*(1+s.ice*.43)/Math.sqrt(rho)
 s.vStall=vStall
 let flow=clamp((s.speed/vStall-.53)*1.85,.1,1)
 const drag=(.79+q*.000134*profile.drag+s.ice*1.96+(s.gear?1.04:0)+(Math.abs(Math.sin(s.bank))*1.13+Math.abs(s.alpha)*8)*profile.bleed+(keys.brake?7*profile.brake:0))
 // Power builds progressively through the upper throttle range.
 const extra=clamp((s.power-.83)/.17,0,1)
 const drive=s.power*(9.05+extra*extra*(3-2*extra)*(s.craft===3?5.7:10.95))
 const accel=(s.engine?drive:0)*(s.onGround?.85:1)*profile.thrust-drag-Math.sin(s.path)*9.81
 const old=s.speed
 s.speed=clamp(old+dt*(accel-(s.onGround&&(s.brake||keys.brake)?24:0)),s.onGround?0:27,profile.max)
 if(old<340&&s.speed>=340)notify('boom')
 if(s.onGround){
  s.bank=0;s.yaw+=yaw*dt*.3*clamp(s.speed/10,0,1)
  s.pitch=approach(s.pitch,Math.max(0,s.elev)*.24,4,dt)
  if(s.speed>vStall*1.13&&s.pitch>.036){s.onGround=false;s.path=.035;notify('airborne')}
  else if(!landing&&s.speed>vStall*1.25&&s.lastLog<0){notify('rotate');s.lastLog=t}
 }
 if(!s.onGround)attitude(s,dt,a,b,yaw,sim,landing,flow,turbulence,vStall)
 else {s.frame=s.track=null;s.alpha=0}
 }
 let dir=s.track||axes(s.yaw,s.path)[2]
 s.sink=s.onGround?0:manualRotor?-s.climb-(s.hover?0:turbulence): -s.speed*dir[1]-turbulence*1.86
 let wind=s.onGround||s.hover?0:wx.wet*(11+7*Math.tanh((p[1]-2450)/115)+4*Math.sin(t*.35))
 p[0]+=dt*(dir[0]*s.speed+wind);p[2]+=dt*(dir[2]*s.speed-wind*.44);p[1]-=dt*s.sink
 s.groundSpeed=Math.hypot(dir[0]*s.speed+wind,dir[2]*s.speed-wind*.44)
 s.travel+=dt*s.groundSpeed
 let [across,,along]=localPos(p),inside=Math.abs(across)<38&&Math.abs(along)<1350
 const floor=inside?18.55:ground(p[0],p[2])+2.07
 s.agl=Math.max(0,p[1]-floor)
 if(s.onGround||p[1]<=floor){
  if(!inside)s.fail=ground(p[0],p[2])<=3.2?'触及水面':'偏离跑道或触及地形'
  else if(!s.onGround&&(!s.gear||s.sink>10||s.speed>127||Math.abs(s.bank)>.32))s.fail=!s.gear?'起落架未放下':'接地姿态或速度超出范围'
  else{
   if(!s.onGround){notify('touch');s.hover=false;s.brake=true;s.throttle=0;s.touch=s.sink}
   s.onGround=true;s.path=0;s.frame=s.track=null;p[1]=18.55
   if(landing&&s.speed<1){s.done=true;notify('finish')}
  }
 }
 if(p[0]<60||p[0]>55580||p[2]<60||p[2]>55580)s.fail='飞出本次开放空域'
 // The play area ceiling must never overwrite the attitude basis.
 if(p[1]>13000){p[1]=13000;s.sink=Math.max(0,s.sink)}
 if(!s.fail&&trg&&!landing&&dist(trg,p)<(s.id===2&&s.index===0?485:630)){
  s.index++;notify('gate')
  if(s.index===points.length){if(s.id===4){s.auto=false;notify('planned')}else{s.done=true;notify('finish')}}
 }
 let ahead=ground(p[0]+Math.sin(s.yaw)*s.speed*3,p[2]-Math.cos(s.yaw)*s.speed*3)
 let edge=Math.min(p[0],p[2],55680-p[0],55680-p[2])
 let alert=s.onGround?'':s.stalled?'失速 · STALL':edge<2600?'接近空域边界':s.ice>.48&&!s.deice?'机翼结冰 · 按 I 除冰':(!landing&&t>3&&p[1]-ahead-3*s.sink<87)?'拉起 · PULL UP':''
 if(alert&&alert!==s.warning&&t-(s.lastWarn||-5)>3){notify('warn',alert);s.lastWarn=t}s.warning=alert
 if(s.fail)notify('crash')
}
