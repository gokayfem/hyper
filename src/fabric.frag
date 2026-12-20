in vec3 posW,normalW,grainP;
in vec2 stitch;
flat in float typeId;
out vec4 frag;
#ifdef CLOUD
in vec3 conicV;
in vec2 centerV;
in float alphaV,offsetV;
#endif
void main(){
 vec3 p=posW;
 if(p.y<-.001)discard;
 float w=state(p);
 vec3 tint=worldTint(w);
 vec3 n=normalize(normalW),v=normalize(eye()-p);
 if(dot(n,v)<0.)n=-n;
 float rim=pow(1.-sat(dot(n,v)),2.);
 float face=dot(n,normalize(vec3(.56,.6,.46)));
 float key=sat(dot(n,sun()));
 float spec=pow(sat(dot(reflect(-v,n),sun())),28.);
 float id=typeId;
 // Use the same bodice fabric under the armhole, where the sleeve and torso deform separately.
 float edgeU=abs(grainP.x)+max(.0,.43-grainP.y)*.27;
 if(id==0.&&grainP.y>-.14&&grainP.y<.553&&(abs(grainP.x)<.159||edgeU<.219))id=1.;
#ifdef CLOUD
 float z=splatEval2D(gl_FragCoord.xy-centerV,conicV);
 float k=(abs(offsetV)<.1?1.:.46*smoothstep(.02,.62,stack));
 vec3 hue=mix(vec3(1.,.233,.039),vec3(.067,.72,1.),sat(.5+.15*offsetV));
 if(abs(offsetV)<.1)hue=vec3(1.,.66,.26);
 // In volume mode W also controls the light on the Gaussian samples.
 if(spread==0.)hue=mix(hue,hue*worldTint(phaseW)*1.3+worldTint(phaseW)*.13,.80*smoothstep(.0,1.,abs(phaseW-2.38)));
 float gain=id>=3.&&id<4.5?.128:.24;
 if(id==4.)gain=.038;
 frag=vec4(hue*(.24+key+rim*2.7)*gain*(id>=5.?.29:1.),k*volume*alphaV*z);
#else
 if(side*plane(p)<0.)discard;
 vec3 silk=vec3(.36,.003,.003);
 silk=mix(silk,vec3(.68,.184,.016),wt(w,1.)*.83);
 silk=mix(silk,vec3(.009,.035,.072),wt(w,2.));
 silk=mix(silk,vec3(.57,.052,.003),wt(w,3.));
 silk=mix(silk,vec3(.79,.079,.015),wt(w,4.));
 silk=mix(silk,vec3(.43,.104,.49),wt(w,5.));
 vec3 gold=vec3(1.,.54,.121);
 vec3 base=vec3(.31,.117,.046);
 float rough=.65;
 bool textile=(id==1.||id==3.||id==4.);
 if(textile){
    base=silk;
    if(id==4.)base*=1.15;
    float trim=(1.-smoothstep(.003,.008,abs(stitch.x-.977)))*step(2.9,id);
    if(id==4.)trim+=1.-smoothstep(.012,.042,min(stitch.y,6.28318-stitch.y));
    if(id==1.)trim=max(1.-smoothstep(.004,.012,abs(grainP.y-.169)),smoothstep(.212,.218,edgeU)*step(.32,grainP.y));
    base=mix(base,gold,sat(trim));
    rough=.24;
 }
 if(id==5.||id==2.){base=vec3(.014,.008,.004);rough=.24;}
 float sheen=sat(dot(normalize(vec3(.56,.67,-.72)+v),n));
 vec3 c=base*(vec3(.18,.21,.39)*.32+(.084+.26*face+.23*face*face)*vec3(1.,.76,.53)+tint*(.21*sat(face)+key*2.4));
 c+=tint*(rim*(.044+key*1.44)+spec*(1.-rough)*.76+pow(sheen,48.)*.32*(1.-rough));
 if(textile){
    float thread=texture(noiseMap,stitch*vec2(.21,.08)).r;
    c+=silk*(.43*rim+.024+.138*key);
    c*=.69+.46*thread;
    if(id==3.) {
      float pleat=.57+.43*sin(stitch.y*26.+stitch.x*2.);
      c*=.58+.42*pleat;
      float brocade=abs(stitch.x-.944-.011*sin(52.*stitch.y));
      c+=gold*.34*(1.-smoothstep(.0004,.003,brocade))*(.6+key);
    }
 }
 if(id==4.)c+=silk*(.006+.17*abs(dot(n,sun())));
 if(id==5.)c*=.23;
 float lit=visibility(p,.00052+.00069*(1.-key));
 c*=.39+.61*lit;
 c*=1.-.41*smoothstep(.17,.68,-dot(n,sun()));
 if(id==0.)c*=vec3(.81,.67,.53);
 if(id==0.&&grainP.y>.42&&grainP.y<.56&&abs(grainP.x)<.18)c*=.74;
 c*=.54+.46*smoothstep(.03,.43,p.y);
 frag=vec4(mix(atmosphere(p,c,w),vec3(.002,.004,.008),volume)+edge(p)*vec3(.6,1.8,2.6),1.);
#endif
}
