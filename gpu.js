// WebGL 2 path; it consumes the same mesh, texture atlas, terrain and camera as the CPU path.
const common=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 eye,origin;
uniform mat3 axes,model,sunFrame;
uniform vec3 centre;
uniform float strength;
uniform highp sampler2D shadowMap;
uniform vec2 proj;
uniform vec4 weather;
uniform sampler2D heights,alps,stone,sky,paint;
uniform sampler2D relief,wave,cliffs,leaves,earth,plants;
uniform int kind,variant;
float heightMetres(ivec2 ij){
 return max(3.,dot(floor(texelFetch(heights,ij,0).rg*255.+.5),vec2(32.,.125))-10.);
}
`
const vertex=common+`
layout(location=0) in vec3 p;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 normal;
layout(location=3) in vec4 mat;
layout(location=4) in vec4 root;
layout(location=5) in vec4 info;
out vec3 delta;
out vec2 st;
out vec3 norm;
flat out vec4 surface;
void main(){
  norm=normal;surface=mat;st=uv;
  if(kind==0){
   vec2 top=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
   delta=axes*vec3(top/proj,1.);gl_Position=vec4(top,1.,1.);return;
  }
  if(kind==3){
   vec3 base=root.xyz-eye;
   float v=float(gl_VertexID>>1),u=float(gl_VertexID&1);
   float dx=(u-.5+v*info.w)*root.w;
   float inv=inversesqrt(dot(base.xz,base.xz)+.002);
   float lean=clamp(-base.y*inv*.72,0.,1.)*info.x*v*.74;
   vec2 side=vec2(-base.z,base.x);
   delta=base;delta.xz+=(side*dx+base.xz*lean)*inv;delta.y+=v*info.x;
   st=(vec2(mod(info.y,4.),floor(info.y*.25))*256.+vec2(u,1.-v)*254.+1.)/1024.;
   norm.x=info.z*(.58+.52*v);
  }else if(kind==1){
   ivec2 coord=ivec2(gl_VertexID&2047,gl_VertexID>>11);
   vec2 h=texelFetch(heights,coord,0).rg;
   float elev=max(3.,dot(floor(h*255.+.5),vec2(32.,.125))-10.);
   vec2 xz=vec2(coord)*27.2;
   delta=vec3(xz.x,elev,xz.y)-eye;
   st=(vec2(coord)*2.+1.)/4096.;
   norm=vec3(1.);
   float m=72.;
   for(int i=0;i<7;i++){
    ivec2 pt=ivec2(vec2(coord)+sunFrame[2].xz*m/27.2+.5);
    if(min(pt.x,pt.y)<0||max(pt.x,pt.y)>2047)break;
    float occ=heightMetres(pt)-elev-sunFrame[2].y*m;
    norm.x=min(norm.x,clamp(.85-(occ-11.)/(32.+m*.095),0.,1.));
    m*=1.92;
   }
  }else{
   delta=model*p+(origin-eye);norm=model*normal;st=(uv+.5)/2048.;
  }
  vec3 q=delta*axes;
  gl_Position=vec4(q.xy*proj,q.z-.7,q.z);
}`
const fragment=common+`
in vec3 delta,norm;
in vec2 st;
flat in vec4 surface;
out vec4 frag;
#define sun sunFrame[2]
float depthAt(ivec2 uv){
 vec2 packedZ=texelFetch(shadowMap,uv,0).rg;
 return dot(packedZ,vec2(255.,65280.));
}
float visibility(vec3 pos,float cosine){
 vec3 q=(pos*sunFrame)*vec3(32.,32.,2048.)+vec3(255.5,255.5,32768.);
 if(min(q.x,q.y)<.5||max(q.x,q.y)>509.5)return 1.;
 float z=q.z+75.+min(1260.,125.*(1.-cosine)/(cosine+.016));
 ivec2 c=ivec2(q.xy);
 vec2 a=fract(q.xy);
 vec4 tap=step(vec4(z),vec4(depthAt(c),depthAt(c+ivec2(1,0)),depthAt(c+ivec2(0,1)),depthAt(c+ivec2(1,1))));
 return 1.-.95*min(1.,cosine*12.)*mix(mix(tap.x,tap.y,a.x),mix(tap.z,tap.w,a.x),a.y);
}
vec2 skyuv(vec3 v){
 return vec2(atan(v.x,-v.z)*.15915494+.26123+weather.x*.000146,clamp(1.-asin(clamp(v.y,-1.,1.))*.63662,.002,.998));
}
vec3 fetchSky(vec3 ray){
 vec2 uv=skyuv(ray);
 return textureLod(sky,uv,0.).rgb;
}
float cloud(vec3 ray,float d){
 float dens=0.;
 float coverage=weather.y+weather.w;
 if(coverage<.03)return 0.;
 float top=3000.,bottom=1650.;
 float A=(bottom-eye.y)/(ray.y+.00001),B=(top-eye.y)/(ray.y+.00001);
 float near=max(0.,min(A,B)),far=min(min(10000.,d),max(A,B));
 if(far<=near)return 0.;
 float stepSize=(far-near)/12.;
 for(int i=0;i<12;i++){
  vec3 pos=eye+ray*(near+(float(i)+.5)*stepSize);
  vec2 uv=pos.xz*.000145+vec2(weather.x*.0021,pos.y*.0002);
  float n=textureLod(wave,uv*.42,2.).b*.62+textureLod(wave,uv*1.4+pos.y*.00043,1.).b*.26;
  n+=.12*textureLod(wave,uv*4.68+weather.x*.001,0.).b;
  float profile=smoothstep(bottom,bottom+350.,pos.y)*(1.-smoothstep(top-800.,top,pos.y));
  dens+=clamp((n-.48)*4.2+.18,0.,1.)*profile;
 }
 return (1.-exp(-stepSize*dens*.0013))*min(1.,coverage);
}
void main(){
 float tm=weather.x,storm=weather.y,dusk=weather.z,mist=weather.w;
 vec3 fog=vec3(.733,.843,.933)+vec3(.208,-.227,-.51)*dusk-vec3(.169,.2,.204)*storm;
 vec3 ray=normalize(delta);
 vec3 c;
 float z=dot(delta,axes[2]);
 float d=length(delta);
 if(kind==3){
  vec4 leaf=texture(plants,st);
  if(leaf.a<.32)discard;
  c=leaf.rgb*norm.x*vec3(1.,1.-.28*dusk,1.-.39*dusk);
  c=mix(c,fog,clamp(d*(1.+storm*1.9+mist*6.)/14000.,0.,1.));
 }else if(kind==0){
  c=fetchSky(ray);
  float density=clamp((c.r-.4235)*2.448,0.,1.);
  float back=pow(max(dot(ray,sun),0.),4.);
  float aura=(back*.063+pow(back,4.)*.082)*strength*(3.7*density*(1.-density)+.14);
  float shade=density*(1.-back)*.039+(1.-density)*density*.188;
  float clear=(1.-density)*clamp(ray.y*3.85,0.,1.);
  vec2 breeze=skyuv(ray)*vec2(4.,.82)+vec2(-1.1,.41)*tm/512.;
  float wisp=clamp((textureLod(wave,breeze,0.).b-.565)*3.,0.,1.)*clear*.063;
  c=c*vec3(.989,1.011,1.029)+aura*vec3(1.,.81,.57)-shade;
  c+=wisp*vec3(1.,.8,.4)-clear*vec3(.125,.051,0.);
  float warmth=dusk*(.26+.74*clamp(1.-ray.y*1.8,0.,1.));
  c+=vec3(warmth*(.235+density*.114),-dusk*(.094-density*.047),-warmth*(.314+density*.094));
  c=mix(fog,c*(1.-storm*.48),clamp((ray.y+.04)*4.8,0.,1.)*(1.-mist*.85));d=40000.;
 }else{
  if(kind==1){
   vec3 world=delta+eye;
   c=texture(alps,st).rgb;
   vec2 q=world.xz;
   vec2 mUV=q/55705.6;
   vec3 terrain=texture(relief,mUV).rgb;
   float cover=terrain.b;
   float light=strength*norm.x;
   if(world.y<5.2){
    bool river=q.x>16075.&&q.y>34000.,lake=q.x>24752.&&q.y<21760.;
    bool sea=!river&&!lake&&(q.x<8980.||q.y<22032.);
    float t=tm*(river?5.7:sea?2.1:lake?.39:.83),scale=river?13.:sea?2.3:lake?6.45:4.27;
    float warp=(texture(wave,(vec2(.21*q.x+.144*q.y,.33*q.y-.116*q.x)+vec2(.2,.4)*t)/512.).b-.502)*224.;
    vec3 p=texture(wave,(q*scale+vec2(.75,1.)*t+warp*vec2(1.,.45))/512.).rgb;
    vec3 k=texture(wave,(vec2(q.y+.5*q.x,.8*q.x-q.y)*scale*vec2(3.7143,4.6173)+vec2(3.6,-2.3)*t+vec2(2.38,-1.)*warp)/512.).rgb;
    float rough=(river?.087:sea?.123:lake?.025:.054)*(1.+storm*.92)*(.5+.5*clamp(1.-d/5000.,0.,1.));
    vec2 dn=(p.rg-.498+(k.gr-.498)*.64)*6.12*rough;
    vec3 n=normalize(vec3(dn.x,1.,dn.y));
    vec3 ref=reflect(ray,n);
    float fres=.14+.74*pow(1.-clamp(dot(-ray,n),0.,1.),4.);
    vec3 sc=fetchSky(ref);
    if(ref.y<.86&&!sea){
     float r=54.;
     for(int j=0;j<8;j++){
      vec2 uv=(q+ref.xz*r)/55705.6;
      if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)break;
      if(heightMetres(ivec2(uv*2048.))>max(7.,world.y+ref.y*r+3.)){
       sc=textureLod(alps,uv,2.).rgb*vec3(.74,.77,.84)+vec3(.047,.063,.106);
       fres=max(fres,lake?.56:.40);break;
      }
      r*=1.89;
     }
    }
    float spec=pow(max(0.,dot(ref,sun)),32.);
    float flash=(spec*.074+pow(spec,4.)*.408+pow(spec,16.)*1.55)*light;
    float crest=clamp((k.b-.592)*3.36,0.,1.)*(.38+.62*clamp(.45+warp*.012,0.,1.));
    float foam=(1.-cover)*crest*(sea?.57:river?.216:lake?.059:.176)+crest*crest*(sea?.125:river?.047:.012);
    c=mix(c*(.54+.49*light),sc,fres)+vec3(1.,.896-.31*dusk,.719-.46*dusk)*flash+foam;
    c*=vec3(1.+.12*dusk,1.-.17*dusk,1.-.33*dusk);
   }else{
    vec2 n0=(terrain.rg*255.-127.)/126.;
    float ny=sqrt(max(0.,1.-dot(n0,n0)));
    float direct=max(0.,dot(vec3(n0.x,ny,n0.y),sun));
    float cliff=clamp((.82-ny)*5.,0.,1.);
    float h=world.y;
    vec2 xy=vec2(mix(q.x,.93*q.y+.127*h,min(1.,abs(n0.x))),q.y*ny+h*(1.5-ny));
    vec2 uv=vec2(2.8*xy.x+.16*xy.y,3.3*xy.y-.41*xy.x)/1024.;
    vec2 micro=vec2(xy.x,xy.y+xy.x*.153)*(d<90.?91.:16.)/1024.;
    bool wall=ny<.83||h>1400., turf=c.g>c.r*1.04||cover>.44;
    vec3 a=wall?texture(cliffs,uv).rgb:turf?texture(leaves,uv).rgb:texture(earth,uv).rgb;
    vec3 b=wall?texture(cliffs,micro).rgb:turf?texture(leaves,micro).rgb:texture(earth,micro).rgb;
    float avg=wall?.361:turf?.46:.361;
    float tex=(a.g-avg)*1.35+(b.g-avg)*1.25*clamp(1.-d*.0003,0.,1.);
    float detail=max(.56,1.+tex*(.96+cliff*.62)*clamp(1.-d*.000107,0.,1.)*clamp((1.086-c.r)*3.06,0.,1.));
    float ambient=(.685-((1.-ny)*.32+cover*.06)*.39)*(1.-storm*.16);
    c=c*detail*(ambient*vec3(.821,.959,1.19)+light*(direct*.81+.195)*vec3(1.12+.15*dusk,1.02-.32*dusk,.84-.47*dusk));
    c.b+=.024;
   }
  }else{
   vec3 n=norm;
   vec2 uv=clamp(st,vec2(.001),vec2(.999));
   bool panel=st.x< -1.274 && surface.r>=0.;
   if(panel)uv=(vec2(1472.5)+mod(vec2(-st.x*2048.-4095.5,st.y*2048.-.5),512.))/2048.;
   vec4 coat=textureLod(paint,uv,0.);
   // Relief is sampled in object space so every sun position and orbit
   // produces different micro-shadows and glints around the rivet rings.
   if(panel||surface.r<0.){
    vec2 dx=vec2(1./2048.,0.),dy=dx.yx;
    vec2 duv=vec2(texture(paint,uv-dx).a-texture(paint,uv+dx).a,
                   texture(paint,uv-dy).a-texture(paint,uv+dy).a);
    n+=(panel?.42:.67)*((!panel&&uv.x>.703?model[2]:model[0])*duv.x+(!panel&&uv.x>.703?model[1]:model[2])*duv.y);
   }
   n=normalize(n);
   if(dot(n,ray)>0.)n=-n;
   float nv=clamp(-dot(n,ray),0.,1.),cosine=max(0.,dot(n,sun));
   float lit=cosine>0.?strength*visibility(delta-centre,cosine):0.;
   float fres=pow(1.-nv,4.),metal=clamp((surface.w-.29)*1.39,0.,1.);
   float spec=pow(max(0.,dot(n,normalize(sun-ray))),16.);
   float sharp=pow(spec,4.);
   // Satin enamel, olive paint, matte graphite, pearl and polished alloy.
   float finish=variant==1?.41:variant==2?.62:variant==3?.94:variant==4?1.13:.91;
   float textureWear=panel||surface.r<0.?clamp(abs(coat.a-.5)*1.45,0.,.52):0.;
   float polish=surface.w>=.86?1.19:finish*(1.-textureWear);
   float shine=(sqrt(spec)*.119+sharp*.49*polish+sharp*sharp*sharp*1.46*polish*polish)
              *(surface.w*.86+fres*.68)*lit;
   float rim=pow(1.-nv,2.0);
   float ambient=(.365+.169*n.y)*(1.-storm*.18);
   vec3 direct=vec3(1.+dusk*.23,.924-dusk*.26,.793-dusk*.41);
   vec3 refl=reflect(ray,n);
   vec3 groundColor=vec3(.16,.20,.216);
   if(refl.y<.08){
    vec3 aircraft=eye+centre;
    vec2 uvR=clamp((aircraft.xz+refl.xz*max(120.,aircraft.y)/max(.16,-refl.y))/55705.,.001,.999);
    groundColor=textureLod(alps,uvR,1.).rgb*vec3(.68,.75,.79)+vec3(.046,.064,.094);
   }
   vec3 h=mix(groundColor,fetchSky(refl),clamp(refl.y*5.+.56,0.,1.));
   c=surface.r<0.?coat.rgb:surface.rgb;
   if(panel)c*=1.+1.237*(coat.r-.663);
   if(surface.w>2.){
    float g=pow(max(0.,dot(refl,sun)),16.);
    vec3 tint=variant==2?vec3(1.32,1.02,.62):variant==0?vec3(1.14,1.,.84):vec3(.81,1.07,1.13);
    c=vec3(.033,.068,.087)+h*tint*(.34+.51*rim+.21*fres)*(1.-storm*.4);
    c+=vec3(.095,.056,.035)*lit+.09*rim*vec3(.62,.87,1.);
    float flatPane=(variant==1||variant==3)?.43:1.;
    c+=direct*(pow(g,12.)*1.03+g*.14)*lit*flatPane;
   }else if(surface.w>=0.){
    c=c*(vec3(.84,.96,1.136)*ambient+direct*lit*(.924*cosine+.117));
    c+=h*(rim*(.073+metal*.29)+.086*metal)*polish+direct*shine;
   }else c*=-surface.w;
  }
  float f=z*(1.+storm*1.9+mist*6.)/14000.;
  c=mix(fog,c,1./(1.+f*(1.03+f*1.36)));
 }
 if(kind!=2){
  float depth=cloud(ray,d),edge=pow(max(dot(ray,sun),0.),9.);
  vec3 grey=mix(vec3(.92,.94,.96),vec3(.46,.55,.64),depth*.68+storm*.32);
  grey+=strength*(1.-depth)*edge*vec3(.58,.48,.29);
  c=mix(c,grey,depth);
 }
 frag=vec4(c,1.);
}`
export function accelerate(main,engine,groups){
 let canvas=document.createElement('canvas')
 const g=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
 if(!g||g.getParameter(g.MAX_TEXTURE_SIZE)<4096)return
 let program=g.createProgram()
 for(let [ty,src] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
  let sh=g.createShader(ty);g.shaderSource(sh,src);g.compileShader(sh)
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
  g.attachShader(program,sh)
 }
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 g.useProgram(program)
 const loc=k=>g.getUniformLocation(program,k)
 const L=Object.fromEntries(['variant','kind','eye','origin','axes','model','proj','weather','strength','centre','sunFrame'].map(k=>[k,loc(k)]))
 const buffer=engine.memory.buffer
 const bytes=(i,n)=>new Uint8Array(buffer,engine.buf(i),n)
 const texture=(i,key,b,w,h,mip=true)=>{
  const tx=g.createTexture();g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,tx)
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,b)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR)
  if(mip)g.generateMipmap(g.TEXTURE_2D);g.uniform1i(loc(key),i)
 }
 texture(0,'sky',bytes(3,4096*1024*4),4096,1024,false)
 texture(1,'alps',bytes(1,4096*4096*4),4096,4096)
 texture(2,'stone',bytes(8,1024*1024*4),1024,1024)
 texture(3,'paint',bytes(4,2048*2048*4),2048,2048)
 const dem=new Uint16Array(buffer,engine.buf(2),2048**2),heights=new Uint8Array(dem.length*4)
 for(let i=0;i<dem.length;i++){heights[i*4]=dem[i]>>8;heights[i*4+1]=dem[i]&255}
 texture(4,'heights',heights,2048,2048,false)
 const shadow=bytes(9,512*512*4)
 texture(5,'shadowMap',shadow,512,512,false)
 texture(6,'relief',bytes(10,2048**2*4),2048,2048)
 texture(7,'wave',bytes(11,512**2*4),512,512)
 for(let [k,v] of ['cliffs','leaves','earth','plants'].entries())texture(8+k,v,bytes(12+k,1024**2*4),1024,1024)
 const n=groups.field[1],src=new Float32Array(buffer,engine.buf(5),n),v=new Float32Array(n/26*36)
 let j=0
 for(let i=0;i<n;i+=26){
  let c=src[i]
  for(let l=0;l<3;l++){
   for(let q=0;q<8;q++)v[j++]=src[i+2+l*8+q]
   v[j++]=c?(c&255)/255:-1;v[j++]=((c>>8)&255)/255;v[j++]=((c>>16)&255)/255;v[j++]=src[i+1]
  }
 }
 const vao=g.createVertexArray();g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW)
 ;[3,2,3,4].forEach((size,i)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,g.FLOAT,false,48,[0,12,20,32][i])})
 g.bindVertexArray(null)
 const foliageVA=g.createVertexArray(),instances=g.createBuffer()
 g.bindVertexArray(foliageVA);g.bindBuffer(g.ARRAY_BUFFER,instances)
 g.bufferData(g.ARRAY_BUFFER,12288*32,g.STREAM_DRAW)
 for(const k of [4,5]){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,4,g.FLOAT,false,32,(k-4)*16);g.vertexAttribDivisor(k,1)}
 g.bindVertexArray(null)
 let ebo=g.createBuffer(),gx=-1,gz=-1,count=0
 function grid(v){
  const r=[];for(let i=0;i<2047;){r.push(i);let d=Math.abs(v-i),k=d<85?1:d<260?2:d<498?4:d<780?8:16;i=(Math.floor(i/k)+1)*k}r.push(2047);return r
 }
 function patch(x,z){
  x=Math.round(x/(27.2*32))*32;z=Math.round(z/(27.2*32))*32
  if(x===gx&&z===gz)return;gx=x;gz=z
  let u=grid(x),v=grid(z)
  const idx=new Uint32Array((u.length*2+1)*(v.length-1))
  let k=0
  for(let i=1;i<v.length;i++){
   for(let j=0;j<u.length;j++){idx[k++]=u[j]+v[i-1]*2048;idx[k++]=u[j]+v[i]*2048}
   idx[k++]=4294967295
  }
  count=k;g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ebo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,idx,g.DYNAMIC_DRAW)
 }
 if(g.getError()!==g.NO_ERROR)return
 canvas.id='graphics';main.before(canvas)
 return {begin(w,h,focus,eye,ca,tm,wet,sunset,mist,sunlight,strength,centre,trees,variant){
  if(g.isContextLost())return false
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.viewport(0,0,w,h);g.useProgram(program);g.bindVertexArray(null)
  g.activeTexture(g.TEXTURE5)
  g.texSubImage2D(g.TEXTURE_2D,0,0,0,512,512,g.RGBA,g.UNSIGNED_BYTE,shadow)
  g.uniform1i(L.variant,variant)
  g.uniformMatrix3fv(L.sunFrame,false,sunlight);g.uniform1f(L.strength,strength);g.uniform3fv(L.centre,centre)
  g.uniform3fv(L.eye,eye);g.uniformMatrix3fv(L.axes,false,ca.flat())
  g.uniform2f(L.proj,2*focus/w,2*focus/h);g.uniform4f(L.weather,tm,wet,sunset,mist)
  g.clear(g.DEPTH_BUFFER_BIT);g.disable(g.DEPTH_TEST)
  g.uniform1i(L.kind,0);g.drawArrays(g.TRIANGLES,0,3)
  g.enable(g.DEPTH_TEST);g.uniform1i(L.kind,1);patch(eye[0],eye[2])
  g.drawElements(g.TRIANGLE_STRIP,count,g.UNSIGNED_INT,0)
  if(trees){
   g.uniform1i(L.kind,3);g.bindVertexArray(foliageVA)
   g.bindBuffer(g.ARRAY_BUFFER,instances)
   g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(buffer,engine.buf(16),trees*8))
   g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,trees)
  }
  g.uniform1i(L.kind,2);g.bindVertexArray(vao)
  return true
 },draw(key,origin,mat){
  let [a,b]=groups[key]
  g.uniform3fv(L.origin,origin);g.uniformMatrix3fv(L.model,false,mat)
  g.drawArrays(g.TRIANGLES,a/26*3,(b-a)/26*3)
 },ok(){return !g.isContextLost()&&g.getError()===g.NO_ERROR},remove(){canvas.remove()}}
}
