import {createFleet} from './fleet.js'
// Original single-seat sport livery. Local -Z points to nose. Model-space units are metres.
const {cos:C,sin:S,PI}=Math;
const sum=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(x=>x*k);
const unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const col=x=>((x&255)<<16)+(x&65280)+(x>>16)
function skins(){
 const el=document.createElement('canvas');el.width=el.height=2048;let p=el.getContext('2d',{willReadFrequently:true}),s=247;
 let rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const rect=(x,y,w,h,c)=>{p.fillStyle=c;p.fillRect(x,y,w,h)}
 function path(ps,c,l=0,d=[]){p.beginPath();ps.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));if(l){p.strokeStyle=c;p.lineWidth=l;p.setLineDash(d);p.stroke()}else{p.fillStyle=c;p.fill()}}
 function mark(x,y,sz,txt,c='#253445'){p.fillStyle=c;p.font='900 '+sz+'px Arial';p.save();if(p.getTransform().a<0){p.translate(x*2+p.measureText(txt).width,0);p.scale(-1,1)}p.fillText(txt,x,y);p.restore()}
 // Use the unused alpha channel for relief. The centre of a flush head is
 // gently raised and bordered by a recessed ring. Its glint follows the sun.
 const relief=document.createElement('canvas');relief.width=relief.height=2048
 const q=relief.getContext('2d',{willReadFrequently:true})
 q.fillStyle='#808080';q.fillRect(0,0,2048,2048)
 function dot(ctx,x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=c;ctx.fill()}
 function rivet(x,y,r=1.88){
  dot(p,x,y,r+.39,'#26313dc4');dot(p,x-.24,y-.26,r-.3,'#c3cbd0');dot(p,x,y,r-.69,'#78828b')
  dot(q,x,y,r+.27,'#282828');dot(q,x,y,r-.39,'#b9b9b9')
  if(r>2.12){dot(p,x,y,.82,'#303439');dot(q,x,y,.87,'#464646')}
 }
 const seam=(...ps)=>{
  q.setTransform(p.getTransform())
  path(ps,'#0a13211c',6);path(ps.map(([x,y])=>[x+1,y+1]),'#f2faff8c',1.6);path(ps,'#17222dc4',1.55)
  q.beginPath();ps.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y))
  q.strokeStyle='#3e3e3e';q.lineWidth=1.6;q.stroke()
  for(let i=1;i<ps.length;i++){
   let [x,y]=ps[i-1],dx=ps[i][0]-x,dy=ps[i][1]-y,len=Math.hypot(dx,dy)
   dx/=len;dy/=len
   for(let d=7;d<len-4;d+=12)rivet(x+d*dx-5*dy,y+d*dy+5*dx,1.65)
  }
 }
 function hatch(x,y,w,h,r=5){
   q.setTransform(p.getTransform())
   p.beginPath();p.roundRect(x,y,w,h,r);p.fillStyle='#ffffff12';p.fill()
   p.lineWidth=2;p.strokeStyle='#192633a6';p.stroke()
   q.beginPath();q.roundRect(x,y,w,h,r);q.lineWidth=2;q.strokeStyle='#242424';q.stroke()
   for(let m of [x+5,x+w-5])for(let b of [y+5,y+h-5])rivet(m,b,2.42)
 }
 rect(0,0,2048,2048,'#939fac')
 for(let i=0;i<480;i++){let x=rand()*1450,y=rand()*2048,r=rand()*90+20,g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rand()>.5?'#111e3315':'#ffffff1c');g.addColorStop(1,'#ffffff00');rect(x-r,y-r,r*2,r*2,g)}
 for(let side=0;side<2;side++){
 p.save();if(side){p.translate(1440,0);p.scale(-1,1)}
 // graphite spine, panel fasteners, weathering, emergency stencils
 path([[721,580],[665,488],[618,730],[575,864],[330,1182],[510,1112],[460,1440],[650,1397],[570,1777],[722,1788]],'#4151664d')
 path([[720,740],[597,916],[628,994],[559,1106],[639,1104],[592,1567],[720,1630]],'#34465866')
 for(let yy of [207,281,357,512,627,665,725,813,911,925,1040,1145,1290,1330,1377,1450,1515,1606,1620,1675,1700,1720,1750])seam([721,yy],[631,yy],[595,yy+36])
 for(let x of [610,627,650,677,684])seam([x,741],[x,1448],[x-15,1525],[x-15,1677])
 for(let x of [632,669]){
 for(let y of [730,950,1043,1169,1402,1555]){rect(x,y,24,35,'#2336476e');rect(x+2,y+2,20,31,'#9da9b4');rect(x+4,y+4,3,3,'#27303c')}
 }
 for(let y=948;y<980;y+=5)rect(617,y,40,3,'#283136')
 seam([585,857],[84,1288]);seam([606,893],[90,1319]);seam([564,1002],[254,1279],[163,1279],[163,1432]);seam([578,1140],[404,1277],[400,1440])
 seam([101,1338],[582,1338],[625,1284]);seam([110,1351],[572,1351]);seam([210,1223],[210,1430]);seam([532,978],[532,1420]);seam([449,1034],[449,1426])
 seam([594,1439],[280,1634],[277,1930]);seam([590,1477],[319,1651],[319,1924]);seam([579,1631],[331,1754])
 for(let x=165;x<525;x+=79){rect(x,1351,9,13,'#414956');rect(x+2,1362,5,33,'#dbdfde')}
 for(let i=0;i<310;i++){let x=585+rand()*120,y=590+rand()*1010;rect(x,y,rand()*3,25+rand()*56,'#24252517')}
 // tapered rescue-orange wing bands
 path([[63,1038],[246,1038],[141,1470],[60,1470]],'#263644')
 path([[181,1080],[215,1080],[117,1460],[82,1460]],'#ffac1a')
 path([[233,1080],[240,1080],[144,1460],[138,1460]],'#e6eced')
 path([[235,1512],[377,1512],[321,1964],[224,1950]],'#2b3a4e')
 path([[342,1520],[361,1520],[302,1964],[284,1964]],'#ffb21d')
 path([[547,1425],[542,1691],[517,1818],[399,1812]],'#58677970')
 for(let [x,y,w,h] of [[210,1300,53,30],[339,1260,51,39],[468,1155,45,62],[231,1390,90,33],[417,1391,77,32],[368,1685,58,27],[370,1799,112,30],[558,1526,29,61],[471,1631,45,37]])hatch(x,y,w,h)
 for(let k=0;k<7;k++){
   let x=219+50*k
   seam([x,1430],[x+39,1430])
   for(let y of [1363,1416])rivet(x,y,2.35)
 }
 for(let [x,y,r] of [[365,1320,11],[486,1265,14],[496,1548,16],[490,1761,10]]){
  dot(p,x,y,r+2,'#1d2c39ca');dot(p,x,y,r,'#8a99a7')
  for(let i=0;i<6;i++)rivet(x+(r-3)*C(i*PI/3),y+(r-3)*S(i*PI/3),1.55)
 }
 for(let i=0;i<143;i++){
  let x=155+rand()*414,y=1126+rand()*720
  rect(x,y,.5+rand()*1.8,rand()*67+11,rand()>.3?'#17253518':'#e0e4ef26')
 }
 for(let i=0;i<58;i++){let x=216+rand()*367,y=1070+rand()*320;rect(x,y,9,2,'#33485788');rect(x,y+4,6,1,'#33485799')}
 mark(452,1311,16,'NO STEP');mark(299,1311,16,'NO STEP');mark(420,1719,13,'CAUTION')
 // stylized bird roundel
 p.save();p.translate(320,1206);p.scale(.79,.79);for(let [r,c] of [[48,'#324355'],[43,'#b8c0c5'],[38,'#3a4a5a']]){p.fillStyle=c;p.beginPath();p.arc(0,0,r,0,PI*2);p.fill()}path([[-65,-13],[-14,-13],[0,-25],[14,-13],[65,-13],[24,3],[0,25],[-24,3]],'#e1e5e7');path([[-31,-6],[0,5],[31,-6],[0,17]],'#415364');p.restore()
 p.restore()}
 // tail panel
 rect(1440,0,608,690,'#263340');path([[1440,0],[2048,0],[2048,83],[1440,135]],'#ffaf19');path([[1440,146],[2048,96],[2048,102],[1440,154]],'#fff')
 path([[1440,381],[1742,181],[1679,281],[1867,212],[1620,384],[1697,291]],'#d9e0e3')
 path([[1440,545],[2048,346],[2048,466],[1440,609]],'#435363')
 for(let y of [30,69,116,333,447,538])seam([1441,y],[2038,y])
 seam([1907,103],[1850,550])
 mark(1653,418,76,'016','#e6ebeb');mark(1658,450,18,'SKYRIDGE   /  NZ','#e6ebeb')
 // Four individually painted tail panels in the second atlas strip.
 const colors=[
  ['#55604b','#353f33','#cfba78','064','#ece9d5'],
  ['#505c67','#3a4350','#929da9','035','#bdc6cc'],
  ['#d1d3cd','#b23222','#e5542e','130','#303f48'],
  ['#284561','#355e8b','#ff7941','101','#f1f5f6']]
 colors.forEach(([base,tone,band,id,text],i)=>{
  p.save();q.save();p.translate(1440+(i%2)*304,700+Math.floor(i/2)*348)
  rect(0,0,304,348,base)
  path([[0,12],[304,12],[304,55],[0,132]],tone)
  path([[0,124],[304,46],[304,60],[0,139]],band)
  path([[26,244],[300,209],[300,219],[26,249]],band)
  path([[0,267],[304,234],[304,334],[167,281],[0,325]],tone)
  seam([4,22],[300,22]);seam([7,235],[300,201]);seam([20,8],[20,339]);seam([261,4],[261,344])
  hatch(191,245,52,31)
  mark(60,183,77,id,text);mark(65,204,15,'SKYRIDGE   /   NZ',text)
  for(let j=0;j<85;j++)rect(rand()*254,rand()*340,5+rand()*39,rand()*2,'#18203119')
  q.restore();p.restore()
 })
 // A repeating neutral panel texture occupies the unused bottom corner.
 p.save();q.save();p.translate(1472,1472);q.translate(1472,1472)
 rect(-12,-12,540,540,'#a9a9a9')
 for(let y of [0,125,310,435])for(let x of [0,124,202,400]){
  rect(x,y,rand()*71+50,rand()*132+60,rand()>.55?'#ffffff12':'#13182015')
 }
 for(let y of [0,125,310,435,512])seam([-4,y],[516,y])
 for(let x of [18,124,232,302,400,473])seam([x,-3],[x,127],[x-10,154],[x-10,285],[x,310],[x,514])
 for(let [x,y,w,h] of [[44,44,57,31],[146,33,66,73],[151,181,53,85],[246,46,36,55],[311,213,57,44],[74,345,32,30],[243,346,39,50],[24,455,67,34],[429,342,24,70]])hatch(x,y,w,h)
 for(let x of [37,334]){
  for(let y=146;y<185;y+=6){rect(x,y,28,2,'#292929');rect(x+1,y+2,28,1,'#d9d9d9')}
  rect(x,397,46,2,'#474747aa');rect(x,401,36,2,'#474747aa')
  mark(x,394,9,'SR  03','#454547')
 }
 for(let j=0;j<290;j++)rect(512*rand(),512*rand(),rand()*3,48*rand(),rand()>.5?'#0c172215':'#faf0e814')
 // Vary the roughness across stamped sheets and polish around access covers.
 for(let i=0;i<1100;i++){
   const x=rand()*505,y=rand()*498
   rect(x,y,.3+rand()*1.3,rand()*14,rand()>.5?'#22272c22':'#ffffff19')
 }
 q.restore();p.restore()
 const im=p.getImageData(0,0,2048,2048),a=im.data,H=q.getImageData(0,0,2048,2048).data;for(let i=0;i<a.length;i+=4){let k=(rand()-.5)*15;a[i+3]=H[i]+k*.56;a[i]+=k;a[i+1]+=k;a[i+2]+=k}
 return a
}
export function build(engine){
 let data=new Float32Array(engine.memory.buffer,engine.buf(5),1900000),idx=0,groups={}
 new Uint8Array(engine.memory.buffer,engine.buf(4),2048**2*4).set(skins())
 let textured=false
 function group(key,fn){let start=idx;fn();groups[key]=[start,idx]}
 const uv=([x,y,z])=>[720+x*126,1000+z*123],sideuv=([x,y,z])=>[x>0?2043-(z-2.65)*146:1443+(z-2.65)*146,568-(y-.5)*169];
 function tri(a,b,c,m=0,g=.55,uvs=uv,normals=null){
  let n=unit(cross(sub(b,a),sub(c,a)));data[idx++]=col(m);data[idx++]=g;
  const panel=textured&&m&&g>.3&&g<1.09
  const vertical=Math.abs(n[0])>Math.abs(n[1])
  ;[a,b,c].forEach((v,j)=>{let u=panel?[-4096-(vertical?v[1]:v[0])*137,v[2]*141]:uvs(v);data.set([...v,...u,...(normals?normals[j]:n)],idx);idx+=8})
 }
 function quad(a,b,c,d,m,g,uvs=uv){tri(a,b,c,m,g,uvs);tri(a,c,d,m,g,uvs)}
 function loaf(st,m=0,g=.7,count=32,off=0,uvs=uv){
  // section: z, lateral radius, vertical radius, centre height, lateral offset
  const pt=([z,r,h,y,x=off],i)=>[x+r*C(2*PI*i/count),y+h*S(2*PI*i/count),z]
  let rings=st.map((v,j)=>Array.from({length:count+1},(_,i)=>{
   let dx=sub(pt(v,i+1),pt(v,i-1)),dz=sub(pt(st[Math.min(st.length-1,j+1)],i),pt(st[Math.max(0,j-1)],i));
   return [pt(v,i),unit(cross(dx,dz))]
  }))
  for(let j=1;j<st.length;j++)for(let i=0;i<count;i++){
   let a=rings[j-1][i],b=rings[j-1][i+1],c=rings[j][i+1],d=rings[j][i];
   tri(a[0],b[0],c[0],m,g,uvs,[a[1],b[1],c[1]]);tri(a[0],c[0],d[0],m,g,uvs,[a[1],c[1],d[1]])
  }
 }
 function box(x,y,z,w,h,d,m,g=.2){const v=i=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2];for(let [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])quad(v(a),v(b),v(c),v(d),m,g)}
 function foil(rows,m=0,g=.4,tail=false){
  let last;for(let [x,z1,z2,y,t] of rows){
   const arr=[[0,0],[.054,.69],[.27,1],[.73,.63],[1,.12],[1,-.12],[.65,-.7],[.19,-.86],[.035,-.47],[0,0]].map(([u,v])=>tail?[y+t*v,x,z1+(z2-z1)*u]:[x,y+t*v,z1+(z2-z1)*u])
   if(last)for(let i=1;i<arr.length;i++)quad(last[i-1],last[i],arr[i],arr[i-1],m,g,tail?sideuv:uv)
   last=arr
  }
 }
 group('fuselage',()=>{
 loaf([[-7.91,.018,.018,-.12],[-7.63,.108,.105,-.115],[-7.31,.21,.19,-.10],[-6.68,.365,.32,-.055],[-6.06,.46,.408,-.015],[-5.67,.51,.459,.02]],0x626d7a,.6)
 loaf([[-5.68,.515,.46,.02],[-5.62,.52,.46,.02]],0x354452)
 loaf([[-5.63,.52,.46,.02],[-5.33,.545,.49,.041],[-4.8,.566,.52,.056],[-4.15,.602,.565,.078],[-3.2,.657,.606,.09],[-2.2,.68,.645,.094],[-1.68,.75,.668,.098],[-1,.796,.714,.049],[0,.84,.757,.003],[1.1,.87,.77,-.041],[2.8,.88,.781,-.064],[4,.831,.75,-.079],[5,.787,.72,-.092],[5.72,.713,.678,-.109],[5.98,.706,.666,-.11]])
 // canopy gasket and bubble
 const bubble=[[-5.21,.04,.04,.476],[-4.91,.295,.31,.514],[-4.5,.41,.50,.541],[-4.02,.462,.6,.568],[-3.67,.469,.615,.586],[-3.24,.465,.59,.61],[-2.68,.449,.494,.64],[-2.23,.403,.364,.656],[-1.82,.298,.25,.691],[-1.54,.192,.17,.706],[-1.22,.02,.012,.769]]
 loaf(bubble.map(([z,w,h,y])=>[z,w+.035,h*.43,y-.006]),0x252d32)
 loaf(bubble,0x19344a,2.32,64)
 for(let s of [-1,1]){
   const side=bubble.map(([z,w,h,y])=>[z,.018,.021,y+.048,s*(w+.007)])
   loaf(side,0xc5a573,1.31,10)
   for(let i=2;i<8;i++){
    let [z,w,h,y]=bubble[i]
    for(let f of [0,.5]){
     let [z1,w1,h1,y1]=bubble[i+1]
     box(s*(w+f*(w1-w)+.019),y+f*(y1-y)+.036,z+f*(z1-z),.026,.038,.042,0x9ba2a5,1.27)
    }
   }
 }
 loaf([[-2.86,.468,.534,.644],[-2.794,.463,.522,.648]],0x1f2930,.77,48)
 loaf([[-2.802,.467,.53,.648],[-2.782,.466,.525,.649]],0xab9076,1.26,48)
 loaf([[-1.95,.28,.281,.65],[-1.1,.35,.185,.712],[-.46,.327,.141,.73],[1.23,.27,.096,.719],[2.84,.166,.067,.715]],0,.6)
 // lower intake lip, dark duct
 loaf([[-3.04,.64,.43,-.56],[-2.95,.696,.462,-.579],[-2.12,.734,.504,-.599],[-1.21,.765,.58,-.548],[.08,.816,.601,-.46],[2.32,.797,.56,-.369],[4.6,.665,.48,-.309]])
 loaf([[-3.061,.014,.014,-.56],[-3.05,.625,.396,-.562]],0x141c23,.04)
 box(0,-.131,-2.94,1.06,.083,.31,0x636e78)
 for(let s of [-1,1]){
  foil([[s*.4,-4.85,5.53,.016,.346],[s*.68,-3.84,5.7,.049,.281],[s*.92,-2.69,5.77,.071,.16],[s*1.22,-1.67,5.85,.044,.078],[s*1.46,-.94,3.2,.042,.019]])
  foil([[s*.82,-2.01,2.817,.126,.166],[s*1.48,-1.435,2.83,.142,.122],[s*3.3,.125,2.84,.128,.085],[s*4.89,1.49,2.86,.096,.046],[s*4.97,1.558,2.86,.096,.01]])
  // wing tip fences and running lamps
  loaf([[1.24,.012,.012,.089],[1.41,.066,.065,.084],[2.95,.066,.056,.084],[3.07,.023,.032,.083]],0x4b565f,.55,10,s*4.98)
  box(s*4.989,.123,2.94,.104,.055,.156,s>0?0x30ffb6:0xff2116,-2.1)
  box(s*1.074,.076,4.973,.32,.23,1.45,0x6e7981)
  quad([s*.55,-.52,3.51],[s*.65,-1.05,4.72],[s*.69,-1.12,5.44],[s*.51,-.533,5.18],0x67727d)
  for(let k=0;k<5;k++)box(s*.719,.376,-.957+k*.071,.114,.032,.042,0x202b39)
 }
 // single swept fin, spine and striped rudder
 loaf([[.48,.027,.02,.767],[1.78,.194,.177,.738],[2.83,.275,.224,.764],[4.65,.254,.242,.709],[5.69,.19,.184,.545],[6.21,.14,.138,.492],[6.38,.02,.023,.493]],0,.64)
 foil([[.61,1.65,5.991,0,.152],[.934,2.508,6.043,0,.138],[1.162,2.923,6.10,0,.122],[3.037,4.874,6.39,0,.059],[3.29,5.115,6.38,0,.044],[3.31,5.13,6.38,0,.006]],0,.38,true)
 loaf([[4.954,.01,.012,3.207],[5.129,.08,.083,3.208],[6.375,.064,.072,3.208],[6.49,.01,.01,3.21]],0x485259,.42,12)
 box(0,3.208,6.406,.122,.071,.067,0xf8f9d3,-1.3)
 // engine casing, nozzle petals
 for(let [z,r,c] of [[5.93,.713,0x30343b],[6.035,.715,0x7b7871],[6.13,.704,0x24272a],[6.226,.713,0x838582],[6.314,.698,0x333336]])loaf([[z,r,r,-.117],[z+.099,r,r,-.117]],c,1.28,48)
 for(let i=0;i<24;i++){
  function pt(k,r,z){let t=(i+k)*PI/12;return [C(t)*r,S(t)*r-.117,z]}
  quad(pt(0,.694,6.319),pt(1,.694,6.319),pt(1,.582,7.173),pt(0,.582,7.173),0x25242a,.82)
  quad(pt(.06,.707,6.353),pt(.946,.707,6.353),pt(.85,.6,7.115),pt(.16,.6,7.115),[0x655f5c,0x8a817b,0x595657,0x776a61][i%4],1.1)
  quad(pt(.2,.706,6.384),pt(.82,.706,6.384),pt(.78,.701,6.435),pt(.2,.701,6.435),0xb2a693,1.3)
  quad(pt(.17,.629,6.93),pt(.853,.629,6.93),pt(.85,.619,7.003),pt(.17,.619,7.003),0x524d50,1.22)
  quad(pt(.15,.617,7.009),pt(.85,.617,7.009),pt(.844,.611,7.052),pt(.16,.611,7.052),0x998d81,1.26)
  quad(pt(0,.582,7.173),pt(1,.582,7.173),pt(1,.541,7.172),pt(0,.541,7.172),0xaba397)
  quad(pt(0,.541,7.172),pt(1,.541,7.172),pt(1,.514,6.734),pt(0,.514,6.734),i%2?0x402519:0x251b19)
  tri(pt(0,.515,6.735),pt(1,.515,6.735),[0,-.117,6.735],0x291f1b)
 }
 })
 for(let s of [-1,1]){
 group('wing'+s,()=>foil([[s*1.46,2.83,3.565,.12,.061],[s*4.89,2.857,3.423,.095,.039],[s*4.95,2.858,3.405,.096,.009]]))
 group('tail'+s,()=>foil([[s*.882,3.58,6.3,-.127,.089],[s*1.28,3.939,6.584,-.167,.087],[s*2.824,5.41,7.043,-.28,.063],[s*2.938,5.526,6.901,-.284,.006]]))
 }
 group('gear',()=>{for(let s of [1,-1,0]){
 let z=s?.83:-3.05,x=s*1.27;box(x*.77,-1.31,z,.14,.94,.142,0x9ba3a6);box(x*.88,-1.64,z,.51,.13,.13,0x867f75)
 for(let i=0;i<16;i++){
 let pt=(k,d,r=.343)=>[x+d,-1.727+C(k*PI/8)*r,z+S(k*PI/8)*r]
 quad(pt(i,-.118),pt(i,.118),pt(i+1,.118),pt(i+1,-.118),0x202225)
 for(let d of [-.118,.118]){tri(pt(i,d),pt(i+1,d),pt(i,d,0),0x191c21);tri(pt(i,d*1.03,.196),pt(i+1,d*1.03,.196),pt(i,d*1.03,0),0x8c9196)}
 }
 }})
 textured=true
 createFleet({group,tri,quad,loaf,foil,box,uv})
 textured=false
 group('field',()=>{
 box(0,.02,0,76,.4,2700,0x454952);box(0,0,0,138,.29,2790,0x8a887b)
 for(let s of [-1,1]){
 box(s*35,.25,0,1.6,.05,2695,0xefeee7)
 for(let i=-1330;i<1350;i+=48){box(s*37,.36,i,1.46,.21,1.5,0xffcb6d,-1.6);if(s==1)box(0,.24,i,1.9,.045,25,0xefeee7)}
 for(let e of [-1,1]){
 for(let k=0;k<6;k++)box(s*(5+4.7*k),.265,e*1291,2.6,.06,47,0xf3efe4)
 box(s*17,.269,e*1011,7,.05,57,0xf1efe6)
 }
 }
 for(let j=-2;j<=2;j++){box(101,7,j*108,59,14,80,0x788b95);box(101,14,j*108,64,2,87,0xccd2d8);box(71,5.5,j*108,1,10,63,0x283746)}
 box(102,19,-361,14,38,14,0xdfdbd4);box(102,39,-361,22,6,22,0x35546a);box(102,43,-361,23,2,23,0xddd6c8)
 })
 if(idx>data.length)throw Error('Mesh size')
 return groups
}
