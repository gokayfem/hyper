precision highp float;
precision highp int;
precision highp sampler2D;
const float PI=3.14159265359,TAU=6.28318530718;
uniform mat4 projectionMatrix,viewMatrix;
uniform vec3 cameraPosition;
uniform vec2 res;
uniform float elapsed,other,phaseW,spread,mirror,side,cut,volume,stack,filmTime;
uniform sampler2D noiseMap;
float sat(float x){return clamp(x,0.,1.);}
float plane(vec3 p){return p.x+.22*p.z-.14*p.y-cut;}
float timeAt(vec3 p){return plane(p)<0.?other:elapsed;}
vec3 eye(){return cameraPosition*vec3(1.,mirror,1.);}
vec4 projectW(vec3 p){return projectionMatrix*viewMatrix*vec4(p.x,p.y*mirror,p.z,1.);}
float state(vec3 p){
 float f=fract(phaseW),b=floor(phaseW);
 float d=dot(p,vec3(.68,-.18,.17));
 return mix(b+smoothstep(.17,.83,f-.33*sin(f*PI)*tanh(d*.36)),clamp(phaseW+spread*d,0.,5.),smoothstep(.0,.18,spread));
}
float wt(float x,float i){return max(0.,1.-abs(x-i));}
vec3 sun(){return normalize(vec3(.51,.65,-.78));}
vec3 worldTint(float w){
 return vec3(1.,.635,.302)*wt(w,0.)+vec3(1.24,.47,.24)*wt(w,1.)+vec3(.35,.85,1.)*wt(w,2.)+vec3(.84,1.,.46)*wt(w,3.)+vec3(.07,.59,1.)*wt(w,4.)+vec3(.84,.51,1.25)*wt(w,5.);
}
float noise(vec2 p){return textureLod(noiseMap,p,0.).b;}
vec3 atmosphere(vec3 p,vec3 rgb,float w){
 vec3 v=p-eye(); float d=length(v);
 vec3 rd=v/max(.0001,d);
 float ocean=wt(w,4.),ruin=wt(w,3.);
 vec3 t=worldTint(w);
 float depth=d*(.011+ocean*.054+ruin*.015);
 float ss=pow(max(0.,dot(rd,sun())),5.);
 vec3 fog=mix(vec3(.055,.069,.099),t,.062+ss*.37)+t*ocean*.101;
 // Integrate the tilted shafts between the roof fins, anchored in world coordinates.
 vec3 L=sun();
 vec2 start=eye().xz-eye().y*L.xz/L.y;
 vec2 stepD=(rd.xz-rd.y*L.xz/L.y)*min(d,21.)/12.;
 float rays=0.;
 for(int i=0;i<12;i++){
   vec2 q=start+(float(i)+.5)*stepD;
   float band=abs(fract((q.x+.13*q.y)/3.8+.5)-.5);
   rays+=(1.-smoothstep(.065,.112+min(.065,length(stepD)*.1),band))*(1.-smoothstep(5.,10.,abs(q.y)));
 }
 float r=rays/12.*(1.-exp(-d*.12))*(.139+ss*.98+.27*ocean);
 return mix(rgb,fog,1.-exp(-depth))+t*r*smoothstep(1.8,12.,d);
}
float edge(vec3 p){
 float q=abs(plane(p));
 return (exp(-q*35.)*.65+exp(-q*2.)*.045)*step(-15.,cut)*step(cut,15.);
}
vec3 finishWorld(vec3 p,vec3 col,float w){
 col=atmosphere(p,col,w)+edge(p)*vec3(.64,1.6,2.);
 return mix(col,vec3(.0018,.003,.01)+col*.003,volume);
}
uniform mat4 lightVP;
uniform sampler2D lightDepth;
float visibility(vec3 p,float bias){
 vec4 l=lightVP*vec4(p,1.);
 vec3 q=.5*l.xyz/l.w+.5;
 float d=.0;
 for(int i=0;i<12;i++){
    float a=float(i)*2.4;
    vec2 du=vec2(cos(a),sin(a))*sqrt(float(i))*.00044;
    d+=smoothstep(-.00024,.00024,textureLod(lightDepth,q.xy+du,0.).r+bias-q.z);
 }
 return d/12.;
}
