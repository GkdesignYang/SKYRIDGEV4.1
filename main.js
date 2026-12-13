import {fleet} from './fleet.js'
import {world,clamp,D} from './world.js'
import {missions,air,create,clock,km,skies,landscapes} from './flight.js'
import {deck,displayAt} from './deck.js'
import {hud,chart} from './hud.js'
import * as audio from './audio.js'
const el=id=>document.getElementById(id),game=el('game'),scene=el('scene'),overlay=el('overlay'),body=el('body')
const paths={
view:'<path d="m7 6 2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
config:'<path d="M10 2h4l.7 2.4 2 .9 2.2-1.2 2.8 3-1.2 2.1.8 1.6 2 .4V14l-2.4.8-.9 1.9 1 2.1-2.6 2.6-2.3-1.1-1.9.7-.4 2H10l-.7-2-2-.9-2.1 1.1-2.8-2.8 1-2.1-.7-2L.6 14v-3.8L3 9.4l.7-1.8-1-2L5.5 3l2 1.3 1.9-.7Z" transform="translate(1.2 .6) scale(.9)"/><circle cx="12" cy="12" r="3.5"/>',
full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
help:'<rect x="1.5" y="5" width="21" height="14" rx="2"/><path d="M5 9h.1M8.5 9h.1M12 9h.1M15.5 9h.1M19 9h.1M5 12h.1M8.5 12h.1M12 12h.1M15.5 12h.1M19 12h.1M8 15.3h8"/>',
map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>'
for(let k of ['view','sound','config','full','pause','close'])el(k).innerHTML=icon(k)
el('help').innerHTML=icon('help')+'操作指南'
let w,s=create(0,0),active=false,panel='',previous='',av=true,quality=0,menuMap=[],chapter=-1,movie=0
let last=0,dirty=true,scale=.78,frames=0,total=0,toastTime,stick=[0,0],drag=null,held={},lastStart=0
const touch=()=>matchMedia('(pointer:coarse),(max-width:720px)').matches
const names=['机尾跟随','互动座舱','抬头显示','侧后跟拍']
const hints=['方向键控制姿态 · H 自动驾驶','I 开启除冰 · 注意风切变','依次点击亮起的座舱开关','保持航向，轻柔接地 · H 辅助进场','点击小地图规划航线']
const inHangar=()=>!active&&!s.photo&&s.cam===0
el('types').innerHTML=fleet.map((f,i)=>'<button data-a="pick'+i+'" class="aircard" aria-label="'+f.id+' '+f.name+'"><img alt="" src="card'+i+'.webp" draggable="false"><div><b>'+f.id+'</b><span>'+f.name+'</span></div><i><svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg></i></button>').join('')
function pick(i){
 const sky=s.sky,weather=s.weather,route=s.points
 reset(s.id,i,s.spot);Object.assign(s,{sky,weather,points:route})
 refresh()
}
const running=()=>active&&!s.photo&&!panel&&!s.done&&!s.fail
const setText=(k,v)=>{let e=el(k);if(e.textContent!==v)e.textContent=v}
function toast(str,ms=2250){clearTimeout(toastTime);setText('toast',str);toastTime=setTimeout(()=>setText('toast',''),ms)}
function flag(k,t){
 audio.sound(k)
 if(k==='gate'){toast('通过航点 '+s.index+' / '+s.points.length);if(s.index===2)audio.say('Ridge one, good track. Continue through the valley.')}
 if(k==='warn')audio.say(t.includes('STALL')?'Stall.':t.includes('PULL')?'Pull up! Pull up!':'Caution.')
 if(k==='rotate')toast(touch()?'上推摇杆，抬头起飞':'按 ↑ 抬头起飞')
 if(k==='airborne'){toast(s.craft===1?'已离地 · 可开启悬停':'已离地 · 收起起落架');audio.say('Airborne. Enjoy the view.')}
 if(k==='touch'){toast('已接地 · 自动刹车');audio.say('Welcome back.')}
 if(k==='ice')toast('机翼积冰 · 开启除冰')
 if(k==='manual')toast('手动驾驶')
 if(k==='planned')toast('计划航线已完成')
 if(k==='boom')toast('突破音速')
}
function refresh(){
 const hangar=inHangar(),f=fleet[s.craft]
 game.classList.toggle('hangar',hangar)
 game.classList.toggle('rotor',s.craft===1)
 if(!active)el('view').title=hangar?'预览座舱 (C)':'切换视角 (C)'
 else if(el('view').title!=='切换视角 (C)')el('view').title='切换视角 (C)'
 setText('craftName',hangar?'飞行模拟':f.id)
 if(hangar){
  setText('nickname',f.en);setText('type',f.id);setText('fname',f.name)
  setText('airClass',f.role);setText('trait',f.style)
  const compare=el('compare')
  if(compare.dataset.plane!==f.id){
   compare.dataset.plane=f.id
   compare.innerHTML=f.sample.map((n,i)=>'<div><span>'+['加速','倾侧','转向'][i]+'</span><i><em style="width:'+100*n/[250,65,45][i]+'%"></em></i><b>'+n+(i?'°':' <small>km/h</small>')+'</b></div>').join('')
  }
  setText('from',s.m.name);setText('skyName',skies[s.sky])
  setText('counter','0'+(s.craft+1)+' / 05')
  for(let [i,n] of [...el('types').children].entries())n.setAttribute('aria-pressed',String(i===s.craft))
 }
 game.classList.toggle('playing',active)
 game.classList.toggle('cockpit',s.cam===1)
 game.classList.toggle('clean',s.cam===2)
 game.classList.toggle('ready',s.stage===3)
 setText('missionName',s.m.name)
 setText('place',active?((s.points.length?'航点 '+Math.min(s.index+1,s.points.length)+' / '+s.points.length:'自由探索')+'　'+clock(s.elapsed)):'新西兰 · 米尔福德峡湾')
 setText('warn',s.warning)
 el('power').firstElementChild.style.top='calc('+(1-s.throttle)*100+'% - 7px)'
 el('power').lastElementChild.textContent=Math.round(s.throttle*100)+'%'
 for(let n of game.querySelectorAll('#bar button,#console button')){
 let k=n.dataset.a
 n.classList.toggle('on',!!({hover:s.hover,a:s.auto,g:s.gear,i:s.deice,b:s.brake,elec:s.stage>0,nav:s.stage>1,eng:s.stage>2})[k])
 n.classList.toggle('next',k===['elec','nav','eng'][s.stage])
 }
}
el('console').innerHTML=[['elec','电源'],['nav','仪表'],['eng','启动'],['b','刹车'],['g','起落架'],['hover','悬停'],['a','自动'],['i','除冰']].map(([a,b])=>'<button data-a="'+a+'">'+b+'</button>').join('')
function controlsClear(){held={};stick=[0,0];drag=null;el('pad').firstElementChild.style.transform=''}
function close(){
 overlay.hidden=true;panel='';previous='';last=performance.now();dirty=true;controlsClear();refresh()
}
const chapters=[
 [0,'飞越山口','峡湾深处的气象站中断了通信。沿山谷飞行，接收最后一组观测数据。','Ridge One, follow the valley to the weather station.'],
 [1,'穿过风暴','数据接收成功。风暴已封住来路，带着观测记录穿过云层。','Storm front approaching. Bring those readings home.'],
 [3,'最后的跑道','云层散开，跑道灯已点亮。在天黑前把观测记录送回机场。','Ridge One, runway lights on. Welcome home.']
]
function story(i){
 reset(chapters[i][0]);chapter=i;go()
 movie=.001;game.classList.add('cinema');s.auto=true;s.cam=3
 setText('chapter','STORM COURIER   /   0'+(i+1));setText('chTitle',chapters[i][1]);setText('caption',chapters[i][2])
 audio.say(chapters[i][3]);setText('toast','')
}
function skip(){
 movie=0;game.classList.remove('cinema');s.auto=false;s.cam=0;s.orbit=s.tilt=0;s.zoom=1;s.intro=.42;refresh();dirty=true
 toast(touch()?'已交接 · 使用摇杆控制飞行':'已交接 · 方向键操控，H 自动驾驶',3000)
}
function reset(id=s.id,craft=s.craft,spot=id===s.id?s.spot:-1){
 movie=0;chapter=-1;game.classList.remove('cinema')
 w.prepare(craft,()=>{dirty=true}).then(()=>{dirty=true}).catch(()=>{
  if(s.craft===craft){dirty=true;toast(craft===4?'座舱贴图未载入，保留 IDF 仪表':'机型仪表载入失败，使用通用仪表')}
 })
 let mode=s.mode;s=create(id,mode,craft,spot);s.cam=0;s.agl=Math.max(0,s.pos[1]-w.ground(s.pos[0],s.pos[2])-2);active=false
 setText('toast','');close();audio.mix(s,false);scale=w.fast()?1.14:Math.min(.72,Math.sqrt(403000/(innerWidth*innerHeight)));frames=total=0
}
function go(){
 if(!w||running())return
 if(s.done||s.fail)reset()
 const start=!active
 if(start)s.focusDisplay=null
 active=true;close();lastStart=performance.now()
 audio.awake();audio.mix(s,true)
 if(start&&chapter<0){
  if(s.stage===3){toast(s.craft===1?(touch()?'点击悬停 · 摇杆上下控制高度':'X 悬停 · ↑ ↓ 调节高度 · Q E 转向'):touch()?'左侧调油门 · 右侧摇杆控制姿态':hints[s.id],4200)
  audio.say(['Ridge One, valley route clear.','Ridge One, cloud ahead.','Ridge One, ready.','Ridge One, cleared to land.','Ridge One, sky is yours.'][s.id])}
  else s.cam=1
 }
 refresh()
}
function show(id,back=''){
 if(!w)return
 previous=back;panel=id;controlsClear();audio.mix(s,false);overlay.hidden=false;el('panel').scrollTop=0;el('close').hidden=id==='result'
 const t={
 mission:['FLIGHT LOG','选择飞行任务'],pause:['FLIGHT PAUSED','飞行暂停'],settings:['PREFERENCES','飞行设置'],help:['CONTROLS','操作指南'],map:['NAVIGATION','航线地图'],result:[s.done?'MISSION COMPLETE':'FLIGHT ENDED',s.done?'任务完成':'飞行中断']
 }[id]
 if(id==='result'&&chapter>=0&&s.done)t[1]=chapter===2?'观测记录已送达':'第'+['一','二'][chapter]+'幕完成'
 setText('eyebrow',t[0]);setText('title',t[1])
 const btn=(k,cap,cls='',ic='')=>'<button class="'+cls+'" data-a="'+k+'">'+(ic?icon(ic):'')+cap+'</button>'
 const row=(l,v)=>'<div class="row"><span>'+l+'</span><div>'+v+'</div></div>'
 const seg=(title,k,arr,v)=>'<div class="settings"><span>'+title+'</span><div>'+arr.map((x,i)=>btn(k+i,x,v===i?'on':'')).join('')+'</div></div>'
 let html=''
 if(id==='mission'){
  html=btn('story','<b>风暴信使</b><span>三幕剧情 · 飞越南岛</span>','campaign')+missions.map((m,i)=>btn('mission'+i,'<em>0'+(i+1)+'</em><div><b>'+m.name+'</b><span>'+m.blurb+'</span></div>','mrow '+(i===s.id&&s.spot<0?'on':''))).join('')
  html+='<p>自由飞行 · 观景起点</p><div class="points">'+landscapes.map((m,i)=>btn('spot'+i,m.name,s.spot===i?'on':'')).join('')+'</div>'
  if(active)html+='<p>选择任务将从该任务的初始位置重新开始。</p>'
 }
 if(id==='pause'){
  html=row(s.m.name,clock(s.elapsed))+row('航程 · 离地高度',km(s.travel)+'　'+Math.round(s.agl)+' m')+row('天气 · 操控',skies[s.sky]+'　'+['辅助','进阶'][s.mode])+
  '<div class="toolrow">'+btn('mission','任务')+btn('map','地图','','map')+btn('config','设置','','config')+btn('help','按键','','help')+'</div><div class="toolrow">'+btn('restart','更换飞机')+btn('photo','摄影模式')+btn('full','切换全屏','','full')+'</div>'+btn('go','继续飞行','primary')
 }
 if(id==='help'){
  html='<p>沿金色标记飞行，进入航点 630 米范围即可通过。偏离航线时可打开地图，也可用自动驾驶返回航线。</p>'
  if(s.craft===1)html+='<p>直升机模式下，X 切换悬停，摇杆上下改变高度，左右倾斜转弯。解除驻车后将油门推过一半可离地。</p>'
  for(let [name,key] of [[s.craft===1?'上升 / 下降':'抬头 / 低头','↑ ↓'],[s.craft===1?'向左 / 向右转弯':'向左 / 向右滚转','A D ← →'],['左 / 右偏航','Q E'],['加 / 减油门','W S'],['临时加力 / 减速','Shift B'],['切换视角 / 地图','C N'],s.craft===1?['自动驾驶 / 悬停 / 除冰','H X I']:['自动驾驶 / 起落架 / 除冰','H G I'],['暂停 / 继续','P Space'],['摄影模式','V'],['静音 / 全屏','M F']])html+=row(name,key.split(' ').map(q=>'<kbd>'+q+'</kbd>').join(''))
  html+='<p>选机页展示街机模式下的游戏实测值。加速为 5 秒全推力增加的时速，倾侧为满杆半秒后的角度，转向为三成横向输入 2 秒后的航向变化。初始速度为固定翼 504 km/h，直升机 194 km/h。</p>'
  html+='<p>'+(s.craft===1?'':'选择喷气机进入「自由飞行」，持续按 ↑ 或向上推住摇杆可完成筋斗。')+'按 V 进入摄影模式，拖动日照滑杆可改变光线角度。按住画面拖动可向四周观察，松手回正。鼠标滚轮调节追尾距离。触屏用左侧滑杆调整油门，右侧摇杆上推抬头，建议横屏。</p><p>座舱使用虚构游戏开关。点击导航屏规划航线，点击姿态或动力屏实时放大，再点收起。点击顶部状态屏切换自动驾驶。选「冷舱起飞」，按亮灯顺序启动，解除刹车后加油门，看到提示时抬头。黄昏着陆时，控制下沉速度、保持机翼平稳，接地后自动刹车。</p>'+btn('back','返回','primary')
 }
 if(id==='settings'){
  html=seg('操控模式','mode',['辅助','进阶'],s.mode)+'<p>'+(s.mode?'保留姿态惯性，松手后需要主动回正。':'松手后机翼自动回正，适合初次体验。')+'</p>'+
   seg('天气','sky',skies,s.sky)+seg('画质','quality',['自适应','流畅','高清'],quality)+seg('视角','cam',['追尾','座舱','平视','侧后'],s.cam)+
   '<div class="toolrow">'+btn('photo','摄影模式')+btn('help','操作指南','','help')+btn('map','航线地图','','map')+'</div>'+
   '<details><summary>关于云脊与素材来源</summary><p>SKYRIDGE · 原创单人飞行游戏。简化飞行模型、任务、仪表与跑道仅为娱乐设计，不可用于真实飞行。地貌高度与机场附近地形经游戏化调整，天气在本机模拟。</p><p>地形数据来自 <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen / AWS Terrain Tiles</a>，源数据含 NASA / USGS SRTM、GMTED2010 等，详见 <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">数据署名</a>。天空来自 <a href="https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky" target="_blank" rel="noopener">Poly Haven · Kloofendal 48d Partly Cloudy</a>。地表材质来自 Poly Haven 的 <a target="_blank" rel="noopener" href="https://polyhaven.com/a/aerial_rocks_02">Aerial Rocks 02</a>、<a target="_blank" rel="noopener" href="https://polyhaven.com/a/leafy_grass">Leafy Grass</a> 和 <a target="_blank" rel="noopener" href="https://polyhaven.com/a/aerial_ground_rock">Aerial Ground Rock</a>，以上纹理均为 CC0。</p></details>'+btn('back','完成','primary')
 }
 if(id==='map'){
  menuMap=s.points.slice(s.index)
  html='<canvas id="chart" aria-label="北向上航线地图"></canvas><p id="mapmsg"></p>'
  if(s.id===4)html+='<div class="toolrow">'+btn('undo','撤销航点')+btn('clear','清空航线')+'</div>'+btn('apply','应用航线','primary')
  else html+='<p>在「自由飞行」中可点击地图规划自己的航线。</p>'+btn('back','返回','primary')
 }
 if(id==='result'){
  let rec='';try{rec=localStorage.getItem('sky'+s.id+'_'+s.mode+(s.craft?'_'+s.craft:''))||''}catch{}
  html='<p>'+(s.fail?s.fail+'。可以使用辅助模式或开启自动驾驶练习航线。':s.m.name+' · '+(chapter>=0?'航段完成':s.autoUsed?'辅助飞行完成':'手动飞行完成'))+'</p>'+row('飞行时间',clock(s.elapsed))+row('航程',km(s.travel))+row(s.id===3?'接地下沉率':'通过航点',s.id===3?(s.touch??0).toFixed(1)+' m/s':s.index+' / '+s.points.length)+(rec?row('手动最佳时间',clock(+rec)):'')+(s.done&&chapter>=0&&chapter<2?btn('next','继续 · '+chapters[chapter+1][1],'primary'):btn('again',chapter===2&&s.done?'重新开始剧情':'再飞一次','primary'))+'<div class="toolrow">'+btn('mission','选择其他任务')+btn('restart','返回选机')+'</div>'
 }
 body.innerHTML=html
 if(id==='map'){
  paintChart()
  el('chart').onclick=e=>{
   if(s.id!==4||menuMap.length>=12)return
   let r=e.currentTarget.getBoundingClientRect(),x=clamp((e.clientX-r.x)/r.width*55705,500,55100),z=clamp((e.clientY-r.y)/r.height*55705,500,55100)
   menuMap.push([x,Math.max(2800,w.ground(x,z)+520),z]);paintChart()
  }
 }
}
function paintChart(){
 chart(el('chart'),{...s,points:menuMap,index:0},w)
 setText('mapmsg','北向上 · 约 56 km 见方　'+(s.id===4?'点击地图添加航点（'+menuMap.length+'/12），保存后可开启自动驾驶。':'白色飞机为当前位置，金色虚线为剩余航线。'))
}
function back(){if(previous)show(previous);else close()}
function togglePause(){if(panel==='result')return;if(panel){back();return}if(active)show('pause');else go()}
function full(){
 try{if(document.fullscreenElement)document.exitFullscreen();else if(game.requestFullscreen)game.requestFullscreen().catch(()=>toast('请使用浏览器全屏模式'));else toast('请用浏览器菜单切换全屏')}catch{toast('当前浏览器无法切换全屏')}
}
let photoRestore=null
function photo(toggle){
 if(!w||movie)return
 if(s.photo){
  const prior=photoRestore
  Object.assign(s,prior.state)
  game.classList.remove('photograph')
  last=performance.now();dirty=true;controlsClear();refresh()
  if(prior.paused)show('pause')
  else audio.mix(s,running())
  return
 }
 photoRestore={paused:!!panel&&active,state:{photo:false,cam:s.cam,zoom:s.zoom||1,tilt:s.tilt,orbit:s.orbit,sunAngle:s.sunAngle||0,lensZoom:1}}
 close()
 game.classList.add('photograph');s.photo=true;refresh();audio.mix(s,false)
 el('sundial').value=s.sunAngle||0
 frameSubject(toggle??(s.cam===1?1:0))
}
function frameSubject(cam){
 s.cam=cam;s.zoom=.84;s.lensZoom=1;s.orbit=cam?0:-.42;s.tilt=cam?0:-.1
 el('subject').textContent=cam?'查看机身':'查看座舱'
 dirty=true
}
function magnify(sign){
 if(s.cam===1&&s.photo)s.lensZoom=clamp(s.lensZoom-sign*.19,1,2.52)
 else s.zoom=clamp((s.zoom||1)+sign*.07,s.photo?.56:.67,1.68)
 dirty=true
}
el('sundial').oninput=event=>{s.sunAngle=+event.target.value;dirty=true}
function capturePhoto(){
 w.frame(s,s.elapsed,Math.min(3,Math.sqrt(3280000/(innerWidth*innerHeight))))
 let p=w.copyFrame()
 if(s.cam===1)deck(p,s,w,innerWidth,innerHeight)
 const name=s.cam===1?'Cockpit':'Airframe'
 p.canvas.toBlob(blob=>{
  if(!blob)return
  const a=document.createElement('a')
  a.download='SKYRIDGE-'+name+'.png'
  a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 },'image/png')
 dirty=true
}

function action(k){
 if(k==='photo'||k==='leave')return photo()
 if(s.photo){
  if(k==='subject')frameSubject(1-s.cam)
  if(k==='snapshot')capturePhoto()
  if(k==='closer'||k==='farther')magnify(k==='closer'?-1:1)
  return
 }
 if(!w)return
 if(k.startsWith('pick')&&inHangar())return pick(+k.slice(4))
 if(k.startsWith('spot'))return reset(4,s.craft,+k.slice(4))
 if(k==='hangar'){s.focusDisplay=null;s.tilt=s.orbit=0;s.cam=0;refresh();dirty=true;return}
 if(k==='story')return story(0)
 if(k==='next')return story(chapter+1)
 if(k==='skip')return skip()
 if(k==='go')return go()
 if(k==='close'||k==='back')return back()
 if(k==='full')return full()
 if(k==='pause')return togglePause()
 if(k==='restart')return reset()
 if(k==='again'){if(chapter>=0)return story(chapter===2&&s.done?0:chapter);reset();return go()}
 if(k==='mission'||k==='help'||k==='config'||k==='map'||k==='mini')return show(k==='config'?'settings':k==='mini'?'map':k,panel==='result'?'result':panel)
 if(k==='undo'||k==='clear'){if(k==='undo')menuMap.pop();else menuMap=[];return paintChart()}
 if(k==='apply'){s.points=menuMap.slice();s.index=0;toast('航线已更新');return close()}
 if(k.startsWith('mission'))return reset(+k.slice(7),s.craft,-1)
 for(let pre of ['sky','cam','mode','quality'])if(k.startsWith(pre)){
   let v=+k.slice(pre.length)
   if(pre==='quality')quality=v;else s[pre]=v
   if(pre==='cam'){s.orbit=s.tilt=0;s.focusDisplay=null}
   if(s.stage<3&&active)s.cam=1;
   if(pre==='sky'){s.weather.wet=+(v===2);s.weather.sunset=+(v===1);s.weather.mist=v===3?.22:0}
   refresh();dirty=true;return show('settings',previous)
 }
 if(k==='sound'){av=audio.toggle();el('sound').innerHTML=icon(av?'sound':'mute');toast(av?'已开启声音':'已静音');audio.mix(s,running());return}
 if(k==='view'){s.focusDisplay=null;s.cam=(s.cam+1)%4;if(s.stage<3&&active)s.cam=1;toast(names[s.cam]);s.tilt=s.orbit=0;refresh();dirty=true;return}
 if(!running())return
 if(k==='hover'&&s.craft!==1)return
 if(s.stage<3){
  if(k!==['elec','nav','eng'][s.stage])return toast('请先点击亮起的开关')
  s.stage++;audio.beep(470+175*s.stage)
  if(s.stage===3){s.engine=true;s.throttle=.08;toast('点击刹车解除驻车，再增加油门',4500);audio.say('Ridge One, ready for departure.')}
 }else if(k==='hover'&&s.craft===1){
   if(s.onGround)return toast('离地后可开启悬停')
   s.hover=!s.hover;s.auto=false;toast(s.hover?'悬停 · 方向键上下调节高度':'前进飞行')
 }else if(k==='a'){s.hover=false;s.auto=!s.auto;s.autoUsed||=s.auto;toast(s.auto?(s.points[s.index]?'自动驾驶已接管':'自动保持平飞'):'手动驾驶')}
 else if(k==='g'){if(s.craft===1)return toast('此机型使用固定起落架');if(s.onGround)return toast('地面无法收起起落架');s.gear=!s.gear;toast('起落架已'+(s.gear?'放下':'收起'))}
 else if(k==='i'){s.deice=!s.deice;toast('除冰已'+(s.deice?'开启':'关闭'))}
 else if(k==='b'){if(!s.onGround)return toast('空中按住 B 减速');s.brake=!s.brake;toast(s.brake?'已驻车':'已解除刹车')}
 else toast('系统已启动')
 refresh()
}
game.addEventListener('click',e=>{
 if(e.target===overlay&&panel!=='result')return back()
 const n=e.target.closest('button');if(!n)return
 n.blur();action(n.dataset.a||n.id)
})
const keymap={KeyX:'hover',KeyC:'view',KeyH:'a',KeyG:'g',KeyI:'i',KeyN:'map',KeyF:'full',KeyM:'sound',Slash:'help',Escape:'pause',KeyP:'pause',Space:'pause'}
addEventListener('keydown',e=>{
 if(!w||e.ctrlKey||e.metaKey||e.altKey)return
 let k=e.code
 if(s.photo){
  if(['KeyV','Escape','KeyC','Equal','Minus','Space'].includes(k)){
   e.preventDefault()
   if(!e.repeat)action(k==='KeyC'?'subject':k==='Equal'?'closer':k==='Minus'?'farther':'leave')
  }
  return
 }
 if(k==='KeyV'&&!panel&&!movie&&!e.repeat){e.preventDefault();photo();return}
 if(movie&&!panel){e.preventDefault();if(k==='Space'||k==='Escape')skip();else if(k==='KeyP')show('pause');return}
 if(panel){if((k==='Escape'||k==='KeyP'||k==='Space')&&!e.repeat){e.preventDefault();if(panel==='result')return;if(k==='Space'&&panel==='pause')go();else back()}return}
 if(inHangar()&&['ArrowLeft','ArrowRight'].includes(k)){
  e.preventDefault();if(!e.repeat)pick((s.craft+(k==='ArrowLeft'?4:1))%5);return
 }
 if(inHangar()&&k==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)go();return}
 if(k==='Space'&&e.target.tagName==='BUTTON')return
 if(k in keymap){e.preventDefault();if(!e.repeat)action(keymap[k]);return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','KeyB','ShiftLeft','ShiftRight'].includes(k)){
  e.preventDefault();if(!active)go();held[k]=true
  if(k==='KeyB'&&s.onGround&&!e.repeat)action('b')
 }
})
addEventListener('keyup',e=>held[e.code]=false)
addEventListener('blur',()=>{controlsClear();if(running())show('pause')})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running())show('pause')})
const axis=(a,b)=>+!!a- +!!b
function input(){
 let k=held
 return {x:clamp(axis(k.KeyD||k.ArrowRight,k.KeyA||k.ArrowLeft)+stick[0],-1,1),y:clamp(axis(k.ArrowUp,k.ArrowDown)+stick[1],-1,1),yaw:axis(k.KeyE,k.KeyQ),thr:axis(k.KeyW,k.KeyS),boost:k.ShiftLeft||k.ShiftRight,brake:k.KeyB&&!s.onGround}
}
const pad=el('pad')
function capture(node,start,move,end=()=>{}){
 node.onpointerdown=e=>{if(panel||!w)return;e.preventDefault();node.setPointerCapture(e.pointerId);start(e)}
 node.onpointermove=e=>{if(node.hasPointerCapture(e.pointerId))move(e)}
 node.onlostpointercapture=end
}
function joy(e){
 let r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,d=Math.max(1,Math.hypot(x,y))
 stick=[x/d,-y/d];pad.firstElementChild.style.transform='translate('+x/d*80+'%,'+y/d*80+'%)'
}
capture(pad,joy,joy,()=>{stick=[0,0];pad.firstElementChild.style.transform=''})
for(let id of ['power','thrust']){
 let n=el(id)
 const c=e=>{let r=n.getBoundingClientRect();s.throttle=clamp(1-(e.clientY-r.y)/r.height,0,1);s.auto=false;refresh();dirty=true}
 capture(n,c,c)
}
let movedView=false
capture(scene,e=>{
 movedView=false
 drag=movie?null:[e.clientX,e.clientY,s.orbit,s.tilt]
},e=>{
 if(!drag)return
 if(!movedView&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6)return
 movedView=true
 const dx=(e.clientX-drag[0])/innerWidth,dy=(e.clientY-drag[1])/innerHeight
 if(s.photo){
  s.orbit=drag[2]+dx*(s.cam===1?-1.5:5)
  s.tilt=clamp(drag[3]+dy*(s.cam===1?1.45:2),-1.52,1.52)
  if(s.cam===1){s.orbit=clamp(s.orbit,-1.34,1.34);s.tilt=clamp(s.tilt,-1.05,.67)}
 }else{
  s.orbit=clamp(dx*5,s.cam===1?-.6:-3.15,s.cam===1?.6:3.15)
  s.tilt=clamp(dy*1.75,s.cam===1?-.43:-1,s.cam===1?.32:1)
 }
 dirty=true
},()=>{if(!s.photo)s.orbit=s.tilt=0;drag=null;dirty=true})
scene.onwheel=e=>{if(!panel){e.preventDefault();magnify(Math.sign(e.deltaY))}}
scene.addEventListener('click',e=>{
 if(movedView||s.cam!==1||s.photo||panel||(active&&!running())||!s.deckBox||s.stage!==3)return
 const [cx,cy,scale]=s.deckBox,x=(e.clientX-cx)/scale,y=(e.clientY-cy)/scale
 if(s.focusDisplay!=null){s.focusDisplay=null;dirty=true;return}
 const i=displayAt(s,e.clientX,e.clientY)
 if(i===1)return action('map')
 if(i===0||i===2){s.focusDisplay=i;dirty=true;return}
 if(!active)return
 if(i===3)return action('a')
 if(s.craft===0){
  if(Math.abs(x-54)<25&&Math.abs(y-196)<20)return action('map')
  if(Math.abs(x-110)<24&&Math.abs(y-196)<20)return action('a')
  if(Math.abs(x-109)<24&&Math.abs(y-326)<20)return action('config')
 }
})
addEventListener('resize',()=>{dirty=true;if(panel==='map')paintChart()})
function tick(now){
 let dt=Math.min(.32,Math.max(0,(now-last)*.001));last=now
 const live=running()
 if(live){
   if(movie){
    movie+=dt
    s.orbit=movie<3.65?-1.73+movie*.36:1.55-(movie-3.65)*.23
    s.tilt=movie<3.65?-.14:.035
    s.zoom=movie<3.65?1.12-.045*movie:1.32-.11*(movie-3.65)
    if(movie>=7.5)skip()
   }
   const controls=input();if(s.stage===3&&dt>0){
    let n=Math.max(1,Math.ceil(dt*80));for(let i=0;i<n;i++)air(s,dt/n,controls,w.ground,flag)
   }
   if(!movie&&!drag){s.orbit*=Math.exp(-5*dt);s.tilt*=Math.exp(-5*dt)}
   refresh();audio.mix(s,true)
 }
 if((live||dirty)&&!panel){
  let t=performance.now(),base=quality===1?.56:quality===2?Math.min(1.55,Math.max(1.25,devicePixelRatio)):scale
  if(inHangar()){
   const demo={...s,preview:true,gear:false,engine:false,frame:null,pos:[374*27.2,1970,1064*27.2],bank:-.19,pitch:0,yaw:-D,intro:0,
    orbit:2.384+s.orbit,tilt:-.36+s.tilt,sunAngle:145,zoom:1}
   w.frame(demo,0,drag?.88:1.33)
  }else{
   w.frame(s,s.elapsed,live?base:drag?.95:s.photo?1.7:1.32)
   if(!movie)hud(el('hud'),s,w,active,touch())
  }
  let cost=performance.now()-t
  if(live&&quality===0){frames++;total+=cost;if(frames>=9){let ms=total/frames;scale=clamp(scale*(ms>31?.91:ms<19?1.05:1),Math.min(.51,680/innerWidth),1.23);frames=total=0}}
  dirty=false
 }
 if(!panel&&(s.fail||s.done)){
  if(s.done&&!s.autoUsed&&chapter<0){try{let key='sky'+s.id+'_'+s.mode+(s.craft?'_'+s.craft:'');localStorage.setItem(key,Math.min(s.elapsed,+localStorage.getItem(key)||1e8))}catch{}}
  show('result')
 }
 requestAnimationFrame(tick)
}
async function boot(){
 try{
  w=await world(scene,v=>setText('loading',v));reset(0);tick(performance.now());el('load').hidden=true
 }catch(error){console.error(error);setText('loading','加载失败，请检查网络并刷新页面');el('load').onclick=()=>location.reload()}
}
boot()
