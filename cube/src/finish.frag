precision highp float;
precision highp int;
uniform sampler2D picture;
uniform vec2 res;
out vec4 result;
float stipple(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec4 c=textureLod(picture,uv,0.);
 float shift=clamp(log2(res.y/900.),-1.,1.5);
 vec4 a=textureLod(picture,uv,2.+shift);
 vec4 b=textureLod(picture,uv,4.+shift);
 vec4 d=textureLod(picture,uv,6.+shift);
 vec4 e=textureLod(picture,uv,8.+shift);
 vec3 surround=.25*d.rgb+.75*e.rgb;
 vec3 col=c.rgb;
 if(c.a<.5){
   col+=max(.0,e.a)*surround*.25+max(0.,d.a)*d.rgb*.19;
   col+=vec3(.031,.04,.055)*e.a;
 }else{
   col+=(b.rgb-col)*.019;
   col+=pow(a.rgb,vec3(3.))*.044;
   col=clamp((col-.30)*1.047+.306,0.,1.);
 }
 col+=.0075*(stipple(gl_FragCoord.xy)-.5);
 result=vec4(col,1.);
}
