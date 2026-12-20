precision highp float;
precision highp int;
precision highp sampler2DArray;
precision highp usampler2DArray;
uniform sampler2DArray clips;
uniform highp usampler2DArray tags;
uniform vec2 res;
uniform mat3 basis;
uniform vec3 origin;
uniform float reveal,focal,clockT,worldW,lodMax,depthCut;
uniform int cutFace,rootID;
uniform vec4 rootFilm;
out vec4 result;
// LIBRARY
const vec3 axis[6]=vec3[](vec3(0,0,1),vec3(1,0,0),vec3(0,0,-1),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0));
const int order[24]=int[](0,2,4,5,1,7,6,3,16,20,13,10,21,14,8,15,17,9,12,18,23,22,19,11);
const vec2 filmGrid=vec2(8.,11.);
float sat(float x){return clamp(x,0.,1.);}
int faceNumber(vec3 d){
  vec3 a=abs(d);
  if(a.z>=a.x&&a.z>=a.y)return d.z>0.?0:2;
  if(a.x>=a.y)return d.x>0.?1:3;
  return d.y>0.?4:5;
}
vec2 uvFor(vec3 p,int f){
  if(f==0)return vec2(p.x,-p.y);
  if(f==1)return vec2(-p.z,-p.y);
  if(f==2)return vec2(-p.x,-p.y);
  if(f==3)return vec2(p.z,-p.y);
  return vec2(p.x,f==4?p.z:-p.z);
}
vec3 fromUV(vec2 q,int f){
  if(f==0)return vec3(q.x,-q.y,1.);
  if(f==1)return vec3(1.,-q.y,-q.x);
  if(f==2)return vec3(-q.x,-q.y,-1.);
  if(f==3)return vec3(-1.,-q.y,q.x);
  return vec3(q.x,f==4?1.:-1.,f==4?q.y:-q.y);
}
vec3 frameAt(int src,float frame,vec2 uv,float lod){
  if(src>=8){frame+=float(src%2)*44.;src=8+(src-8)/2;}
  vec2 off=vec2(mod(frame,8.),floor(frame*.125));
  float pad=exp2(ceil(lod)-lodMax-1.);
  vec2 q=clamp(uv,vec2(pad),vec2(1.-pad));
  return textureLod(clips,vec3((off+q)/filmGrid,float(src)),lod).rgb;
}
// A recipe stores subject and parity, phase, rate and framing. All clocks
// divide a common 29 s loop, including the ping-pong turnarounds.
vec3 film(vec4 tag,vec2 uv,float t,float lod,int shift){
  int src=(int(tag.x)+shift)%24;
  float rate=.75+.25*mod(tag.z,4.);
  float time=mod(t*24.*rate+tag.y*(174./256.),174.);
  float f=87.-abs(time-87.);
  if(src>=8)f*=43./87.;
  if(tag.x>=24.)uv.x=1.-uv.x;
  float crop=tag.w*(.245/255.);
  vec2 anchor=fract(vec2(tag.y,tag.z)*vec2(.3125,.21875));
  uv=(1.-crop)*uv+crop*mix(vec2(.19),vec2(.81),anchor);
  return mix(frameAt(src,floor(f),uv,lod),frameAt(src,min(floor(f)+1.,src>=8?43.:87.),uv,lod),fract(f));
}
vec4 master(int face){
  if(face==0&&rootID>=0)return rootFilm;
  int i=(face+max(0,rootID))%24;
  return vec4(float(order[i]),float((i*37+5)%256),1.,0.);
}
// The same field is evaluated on the six boundary planes and arbitrary internal slices.
// The moving W front is continuous across edges in object space.
vec3 field(vec3 xyz,float t,float w,int face,vec2 uv,vec4 tag){
  float phase=w+3.5*max(0.,1.-dot(xyz,axis[face]));
  float a=fract(phase);
  int key=int(floor(phase))*7%24;
  vec3 one=film(tag,uv,t,0.,key);
  if(a<.0001)return one;
  float dist=dot(xyz,vec3(.37,-.25,.23))+.07*sin(4.1*xyz.y+1.7*xyz.z-2.2*xyz.x+.4*t);
  float k=smoothstep(.28,.72,a+sin(a*3.14159265)*dist*.76);
  if(k<.0001)return one;
  vec3 two=film(tag,uv,t,0.,(key+7)%24);
  return mix(one,two,k);
}
// A mean-preserving gain makes each moving picture one color sample at long range.
vec3 mosaic(vec3 p,int face,vec2 uv,float pixels,float depth){
  vec2 addr=clamp(uv,vec2(.000001),vec2(.999999))*256.;
  vec2 cell=floor(addr);
  vec2 center=(cell+.5)/256.;
  vec3 xyz=fromUV(center*2.-1.,face)-axis[face]*depth;
  vec3 target=field(xyz,clockT,worldW,face,center,master(face));
  vec2 local=fract(addr);
  vec4 key=vec4(texelFetch(tags,ivec3(ivec2(cell),face),0));
  if(depth>.0){
     float layer=floor(depth*128.+.0001);
     key.yzw=mod(key.yzw+vec3(11.*cell.x+cell.y+3.,3.,cell.x+3.*cell.y+19.)*layer,256.);
     key.x=mod(key.x+layer,48.);
  }
  int subshift=max(rootID,0);
  float lod=clamp(lodMax-log2(max(1.,pixels)*1.18),0.,lodMax);
  vec3 a=film(key,local,clockT,lod,subshift);
  vec3 mean=film(key,vec2(.5),clockT,lodMax,subshift);
  vec3 gain=min((target+.075)/(mean+.075),(1.075-target)/(1.075-mean));
  vec3 delta=(a-mean)*gain;
  float screen=pixels*1080./res.y;
  float detail=mix(.68,1.,smoothstep(2.,16.,screen));
  vec3 col=target+delta*detail;
  // Restore the ungraded clip through the microscope, with a little local
  // contrast already visible at contact-sheet scale.
  col=mix(col,a,.13*smoothstep(3.,16.,screen)+.87*smoothstep(21.,121.,screen));
  float px=1./max(pixels,.01);
  vec2 nearEdge=min(local,1.-local);
  float border=mix(.026,.008,smoothstep(34.,122.,screen));
  vec2 line=(1.-smoothstep(vec2(border-.49*px),vec2(border+.49*px),nearEdge));
  float opacity=smoothstep(1.28,6.1,screen)*(1.-smoothstep(320.,800.,screen));
  col*=1.-max(line.x,line.y)*(.78+.18*smoothstep(16.,80.,pixels))*opacity;
  if(reveal<1.)col=mix(field(p,clockT,worldW,face,uv,master(face)),col,reveal);
  return max(col,vec3(0.));
}
void main(){
  vec2 st=(gl_FragCoord.xy*2.-res)/res.y;
  vec3 ray=basis*vec3(st/focal,1.);
  vec3 normal=axis[cutFace];
  vec3 ext=vec3(1.)-abs(normal)*depthCut;
  vec3 base=-normal*depthCut;
  vec2 nearFar=iBox(origin-base,ray,ext);
  vec3 p=origin+ray*nearFar.x;
  int face=faceNumber((p-base)/ext);
  vec2 uv=uvFor(p,face)*.5+.5;
  float depth=face==cutFace?depthCut*2.:0.;
  float incidence=abs(dot(axis[face],ray));
  float pixels=(res.y*focal)/(256.*max(.0001,nearFar.x))*sqrt(min(1.,incidence));
  if(nearFar.x<=0.){
    // Low, cool cyclorama. The resolve pass adds light reflected by the floating cube.
    vec2 shade=st-vec2(0.,-.12);
    float halo=exp(-1.53*dot(shade,shade));
    float floorL=exp(-pow(abs(st.y+.78)*5.8,2.)-.75*st.x*st.x);
    vec3 bg=vec3(.014,.022,.039)+halo*vec3(.050,.078,.117)+floorL*vec3(.017,.025,.047);
    // A faint elliptical contact shadow beneath the hovering display.
    bg*=1.-.76*exp(-8.*st.x*st.x-71.*(st.y+.815)*(st.y+.815));
    result=vec4(bg,0.);return;
  }
  vec3 c=mosaic(p,face,uv,pixels,depth);
  // The screen rims are measured in world units. They disappear as we enter a cell.

  vec2 edgeXY=abs(uvFor(p-base,face));
  vec2 ends=abs(uvFor(ext,face))-edgeXY;
  float edge=min(ends.x,ends.y)*pixels*128.;
  float amount=(1.-smoothstep(5.,18.,pixels*1080./res.y));
  float incidenceShade=1.-amount*.17*pow(1.-sat(incidence),.65);
  c*=incidenceShade;
  float spec=(.31+.45*pow(.5+.5*cos(p.y*4.+p.x*2.3+p.z),3.))*amount;
  c=mix(c,vec3(.026,.036,.054),amount*(1.-smoothstep(.80,2.24,edge)));
  c+=vec3(.72,.87,1.)*spec*exp(-edge*edge*1.9);
  result=vec4(c,1.);
}
