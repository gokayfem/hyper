in vec3 posW,normalW;
in vec2 tex;
flat in float id;
uniform sampler2D stone,stoneN,breccia,leaf,leafN,iceN,wet,wetN;
out vec4 frag;
vec3 sky(vec3 d,float w){
 vec3 tint=worldTint(w);
 float y=max(0.,d.y);
 vec2 n=d.xz/(y+.116)*.022;
 float cloud=noise(n*1.5+vec2(0.,.11))+noise(n*2.1)*.37;
 float l=dot(d,normalize(vec3(.24,.32,-1.)));
 vec3 c=mix(tint*3.85,vec3(.32,.55,.88)*(.34+tint),pow(sat(y*1.38),.48));
 c+=smoothstep(.35,.83,cloud)*vec3(1.7,1.23,.8)*(.17+.83*sat(1.-y));
 c+=tint*(pow(sat(l),12.)*3.+pow(sat(l),375.)*18.);
 // Layered mountain profiles outside both apertures.
 vec2 h=(abs(d.z)>abs(d.x)?d.xz:d.zx);
 float x=h.x/max(.06,abs(h.y));
 float alt=d.y/max(.06,abs(h.y));
 for(int i=0;i<4;i++){
    float k=float(i);
    float x1=x*.32+.27*k;
    vec2 u=vec2(x1,.74*k+.117);
    float m=textureLod(noiseMap,u,0.).g;
    float hh=.115-.047*k+.178*(noise(u*1.45)-.34)+m*.042;
    hh+=.1*abs(x)+.046*sin(x*8.+k*2.88);
    vec3 rock=mix(tint*.91,vec3(.036,.055,.087),k*.296)+(.088*noise(u+vec2(0.,alt*.64))+.049*noise(u*3.+vec2(0.,alt)))*tint;
    rock+=.46*max(.0,1.-(hh-alt)*7.)*smoothstep(.62,.83,m)*tint;
    c=mix(c,rock,1.-smoothstep(hh-.002,hh+.002,alt));
 }
 c=mix(c,vec3(.007,.35,.62)*(1.1+y*4.),wt(w,4.));
 return c;
}
void main(){
 vec3 p=posW, v=normalize(eye()-p), n=normalize(normalW);
 float w=state(p),t=timeAt(p),m=wt(w,1.),g=wt(w,2.),j=wt(w,3.),o=wt(w,4.),a=wt(w,5.);
 if(id>8.5){
  frag=vec4(finishWorld(eye()-v*13.,sky(-v,w),w),1.);return;
 }
 if(dot(v,n)<0.)n=-n;
 vec3 tint=worldTint(w),l=sun();
 vec3 R=reflect(-v,n);
 float grazing=pow(1.-sat(dot(n,v)),4.);
 vec2 coord=abs(n.x)>.67?p.zy:p.xy;
 if(abs(n.y)>.6)coord=p.xz;
 bool col=id==3.;
 if(col)coord=vec2(tex.x*4.5,p.y);
 vec2 u=coord*.32;
 vec3 field=texture(noiseMap,u*.63).rgb;
 vec3 A=texture(stone,u).rgb;
 vec3 B=texture(breccia,u*.74+field.b*.08).rgb;
 vec3 moss=texture(leaf,u*1.25).rgb;
 vec3 gr=texture(wet,u).rgb;
 vec3 N=texture(stoneN,u).rgb*2.-1.;
 N=mix(N,(texture(iceN,u*vec2(2.,1.)).rgb*2.-1.)*1.8,g);
 N=mix(N,texture(leafN,u).rgb*2.-1.,j);
 N=mix(N,texture(wetN,u).rgb*2.-1.,o);
 n=normalize(n+vec3(N.xy,N.x)*.29);
 vec3 albedo=mix(A*A*.85,B*B*1.26,m);
 albedo=mix(albedo,vec3(.045,.155,.218),g);
 albedo=mix(albedo,mix(gr*gr,moss*moss*1.7,smoothstep(.13,.73,field.g+field.b*.3)),j);
 albedo=mix(albedo,gr*gr*2.2+vec3(.004,.048,.045),o);
 albedo=mix(albedo,vec3(.19,.123,.27),a);
 // Board-formed travertine, chamfered joints, recessed form ties.
 vec2 tile=coord/vec2(1.9,1.);
 vec2 dist=abs(fract(tile+.5)-.5)*vec2(1.9,1.);
 float wd=clamp(length(fwidth(coord)),.0001,.05);
 float seam=1.-smoothstep(.002,.004+wd,min(dist.x,dist.y));
 float tie=length(abs(fract(tile*vec2(2.,1.))-.5)*vec2(.95,1.)-.313);
 float pit=1.-smoothstep(.012,.019+wd,tie);
 float block=.95+.13*hash12(floor(tile));
 if(!col)albedo*=block*(1.-.49*seam)*(1.-.87*pit*(1.-m-g));
 float aperture=length(vec2(p.x,p.y-3.65));
 float rim=exp(-abs(aperture-3.54)*2.)*smoothstep(8.4,8.95,abs(p.z));
 float ao=(.34+.66*smoothstep(.0,.83,p.y))*(1.-.55*smoothstep(3.65,5.5,abs(p.x)));
 float bounce=.027+.093*max(0.,n.y)+.023*field.b;
 float shaft=abs(fract((p.x-p.y*.785+p.z*.13)/3.8+.5)-.5);
 float key=1.-smoothstep(.08,.21,shaft);
 float light=sat(.16+.93*dot(n,l))*(.12+key*1.67);
 vec3 tint2=vec3(1.,.82,.61)*.57+worldTint(w)*.59;
 vec3 color=albedo*(vec3(.39,.58,.83)*bounce+tint2*(.019+light+rim*.85))*ao;
 color+=tint*rim*.083;
 float reflection=.18+.82*smoothstep(.17,.96,abs(R.z));
 float reflEdge=.06+.94*smoothstep(.77,.97,cos(atan(R.x,R.z)*12.+.3));
 vec3 env=tint*(.12+2.3*reflection*max(0.,R.y+.43)+reflEdge*.89+key*.4);
 color+=env*(m*.094+o*.077+a*.084)*(.29+grazing);
 if(g>.001){
   vec3 rd=refract(-v,n,.67);
   vec3 pane=vec3(.025,.19,.24)*(.11+.084*noise(rd.xy*.79)+.38*abs(sin(20.*rd.x)))+env*(.048+.38*grazing)+tint*rim*3.;
   pane+=vec3(.58,.89,1.)*pow(sat(abs(dot(v,n))),8.)*.47;
   color=mix(color,pane*(.46+.62*key+.29*field.g),g);
 }
 if(id==1.)color=(.143*env+.043*key+rim*2.6)*vec3(1.,.48,.11)*(.7+.27*field.r)+.008;
 if(id==2.)color=tint*6.;
 if(id==6.){
   if(j<.003)discard;
   float alt=hash13(floor(p*6.));
   color=(vec3(.137,.33,.033)+vec3(.38,.35,.014)*alt)*(.045+.63*key+sat(dot(n,l))*.46)*(.37+.59*field.g);
   color+=tint*.6*grazing*key;
   color=mix(vec3(.11,.15,.047),color,j);
   if(j<.999 && j<hash13(floor(p*18.)))discard;
 }
 if(id==7.){
    if(a<.05)discard;
    float f=pow(sat(dot(R,l)),8.);
    vec3 radiance=mix(vec3(.09,.019,.246),vec3(.035,.38,.61),sat(n.x*.79+.45));
    color=(radiance*(.54+reflEdge*2.8+key*.73)+tint*(f*4.+grazing*.5+rim*.31))*(.37+p.y*.52);
    color+=vec3(1.,.33,.22)*.45*exp(-p.y*2.);
 }
 if(id==8.){
    if(o<.02)discard;
    color=vec3(.027,.109,.143)*(.22+max(0.,n.y)*1.62);
    if(o<.99 && o<hash13(floor(p*8.)))discard;
 }
 color+=tint*(.012+o*.36)*causticLace(coord*1.2,t,wd)*(.17+.83*exp(-p.y));
 frag=vec4(finishWorld(p,color,w),1.);
}
