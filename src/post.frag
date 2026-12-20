in vec2 vuv;
out vec4 frag;
uniform sampler2D hdr,early,late;
uniform float expose;
void main(){
 vec2 q=vuv-.5;
 vec3 orig=textureLod(hdr,vuv,0.).rgb;
 if(expose>.5)orig=orig*.42+.29*(textureLod(early,vuv,0.).rgb+textureLod(late,vuv,0.).rgb);
 float dist=length(q*vec2(1.,.8));
 vec3 bloom=vec3(0.);
 for(int i=0;i<5;i++){
   float k=float(i)+2.;
   vec2 du=exp2(k)*.52/res;
   vec3 c=textureLod(hdr,vuv+du,k).rgb+textureLod(hdr,vuv-du,k).rgb+textureLod(hdr,vuv+du*vec2(1,-1),k).rgb+textureLod(hdr,vuv-du*vec2(1,-1),k).rgb;
   bloom+=min(c*.25,vec3(3.))*.2;
 }
 vec3 col=mix(orig,bloom,.043)+bloom*bloom*.065;
 col*=1.08*(1.-1.03*dist*dist);
 col=mix(col,col*1.44,volume);
 vec3 tone=tonemapAgX(col);
 tone=mix(vec3(dot(tone,vec3(.2126,.7152,.0722))),tone,1.23);
 vec3 outcol=linearToSrgb(max(tone,0.));
 outcol=(outcol-.32)*1.138+.284;
 outcol+=vec3(.013,.024,.039)*(1.-smoothstep(.0,.36,outcol.g));
 outcol+=ditherTPDF(gl_FragCoord.xy,int(filmTime*24.))*.83;
 outcol+=(hash13(vec3(gl_FragCoord.xy,filmTime*24.))-.5)*.026;
 frag=vec4(outcol,1.);
}
