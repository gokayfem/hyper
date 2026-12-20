in vec3 posW;
out vec4 frag;
uniform sampler2D reflection,wet;
uniform vec4 contacts[14];
void main(){
 vec3 p=posW,v=normalize(cameraPosition-p);
 float w=state(p),t=timeAt(p);
 vec3 tint=worldTint(w);
 vec2 uv=gl_FragCoord.xy/res;
 float footprint=min(.5,length(fwidth(p.xz))*.53);
 vec4 wave=vec4(0.);
 for(int i=0;i<7;i++){
   float fi=float(i),ang=fi*2.399+.76;
   wave+=waterWaveD(p.xz+vec2(3.19*fi,fi),t*.56,vec2(sin(ang),cos(ang)),.79*pow(.63,fi),.00142*pow(.604,fi),.12,footprint);
 }
 vec2 slope=wave.yz;
 float contact=0.;
 for(int i=0;i<14;i++){
    vec4 e=contacts[i];
    float age=t-e.z;
    vec2 off=p.xz-e.xy;
    float r=length(off);
    contact+=exp(-r*r*7.-age*age*3.);
    float x=r-1.16*age;
    float k=smoothstep(0.,.09,age)*(1.-smoothstep(1.1,2.9,age));
    float ring=exp(-x*x*17.)*cos(x*38.);
    slope+=.121*k*ring*off/(r+.1)*exp(-r*.6)*e.w*(1.-smoothstep(.035,.12,footprint));
 }
 vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
 vec2 shift=vec2(dot(viewMatrix[0].xy,n.xy-vec2(0.,1.)),0.);
 vec3 nr=mat3(viewMatrix)*vec3(-slope.x,0.,-slope.y);
 shift=vec2(nr.x*.116,nr.z*.65)*(1.-smoothstep(.08,.46,footprint));
 vec2 reflUV=clamp(uv+shift,.001,.999);
 vec3 light=texture(reflection,reflUV).rgb;
 vec3 stone=texture(wet,p.xz*.69+slope*.012).rgb;
 float fr=fresnelDielectric(dot(v,n),1.,1.333);
 vec3 base=stone*stone*mix(vec3(.65,1.,1.34),tint,.34);
 float line=abs(fract(length(p.xz)*.44+.3)-.5);
 base+=vec3(.38,.19,.058)*(1.-smoothstep(.0006,.0019+footprint*.5,line))*(1.-smoothstep(.01,.1,footprint));
 base+=tint*(.003+.018*causticLace(p.xz*2.2,t,footprint));
 vec3 c=mix(base,light,.29+.67*fr);
 c+=tint*16.*pow(sat(dot(reflect(-v,n),sun())),410.);
 c*=1.-.48*sat(contact);
 c*=.55+.45*visibility(p,.001);
 c*=.87+.13*smoothstep(.11,1.3,length(p.xz));
 c+=edge(p)*vec3(.39,1.2,1.45);
 frag=vec4(mix(c,vec3(.001,.003,.006)+.003*c,volume),1.);
}
