in float attachment;
vec3 surface(vec2 uv,float time){
    float a=uv.y*TAU;float u=uv.x;
    float s=sin(a),c=cos(a);
    if(attachment<3.){
       mat4 hip=joint(time,1);
       float spin=smoothstep(2.6,4.2,time)*(1.-smoothstep(7.1,8.8,time));
       if (attachment<.5) {
          float wave=sin(time*3.-u*5.+a*3.);
          float drape=.78*sin(26.*a+u*2.+wave*.38)+.22*sin(52.*a+u*4.);
          float r=.136+.154*smoothstep(0.,.56,u)+(.17+.32*spin)*u*u+(.003+u*.047)*drape;
          float ang=a+u*(.28+spin*.86)+.08*wave*u;
          float y=.17-1.01*u+u*u*(.037*wave+.17*spin+spin*.173*cos(a+time*2.2)+.035*drape);
          vec3 p=(hip*vec4(r*sin(ang),y,r*cos(ang)*.84-.115*u*u,1.)).xyz;
          p.x-=.14*u*u;return p;
       }
       float k=attachment-1.;
       // Two continuous bias-cut silk streamers anchored at the nape.
       float d=uv.y*2.-1., q=2.07*u+k*.39*u;
       vec3 neck=joint(time,5)[3].xyz;
       float f=3.8*q-3.35*time+k*1.42;
       vec3 start=neck+mat3(joint(time,4))*vec3(.067*d,-.04-.019*d*d,-.089);
       vec3 wind=vec3(-q, (.14+.097*k)*sin(f)-.33*u+.24*sin(time*2.-3.*u), (.22+.13*k)*cos(f*.67)+.38*sin(3.*u+time));
       float v=sin(13.*d+3.*u+1.1*sin(time+u*3.+d*2.));
       wind.y+=d*(.108+.138*u)*cos(.83*f+.55)+.015*v+.036*cos(3.*d+4.*q-3.*time);
       wind.z+=d*.17*sin(.83*f+.55)+.028*v;
       wind.x+=.09*d*d*u-.021*v*u;
       return start+mix(vec3(-q,.04*u,0.),wind,smoothstep(0.,.30,u));
    }
    float b=(u-.5)*3.14158;
    if(attachment==3.){
        float r=.050+.0016*sin(22.*a+5.*b);
        vec3 rel=vec3(r*s*cos(b),.144+r*sin(b),-.09+.054*c*cos(b));
        return (joint(time,6)*vec4(rel,1.)).xyz;
    }
    if(attachment==4.){
        float phi=mix(-.19+.55*c+.15*c*c,1.571,u);
        float r=1.+.014*sin(27.*a+6.*phi-8.*c)+.007*cos(39.*a-3.*phi-5.*c);
        vec3 rel=vec3(.091*r*s*cos(phi),.082+.121*sin(phi),.026+.121*r*c*cos(phi));
        return (joint(time,6)*vec4(rel,1.)).xyz;
    }
    if(attachment==5.){
        float h=u*.072;
        vec3 rel=vec3((.11+.015*u)*s,.101+h,(.086+.018*u)*c);
        return (joint(time,1)*vec4(rel,1.)).xyz;
    }
    int bone=attachment<7.?13:21;
    float f=u*3.14159265;
    vec3 sole=vec3(.006+.037*s*sin(f),-.044+.039*c*sin(f),.106+.092*cos(f));
    if(bone==21)sole.x=-sole.x;
    return (joint(time,bone)*vec4(sole,1.)).xyz;
}
void main(){
   float t=capture();
   vec2 uv=position.xy;
   vec3 p=surface(uv,t);
   vec3 a=surface(uv+vec2(.0004,0.),t)-surface(uv-vec2(.0004,0.),t);
   vec3 b=surface(uv+vec2(0.,.00017),t)-surface(uv-vec2(0.,.00017),t);
   stitch=vec2(uv.x,uv.y*TAU);
   typeId=attachment<3.?3.+min(attachment,1.):(attachment<5.?5.:6.);
   int id=(attachment<3. || attachment==5.)?1:attachment<5.?6:attachment==6.?13:21;
   mat4 jointM=joint(t,id);
   frameW=mat3(jointM);
   grainP=transpose(frameW)*(p-jointM[3].xyz);
   // Keep the filament grain fixed to each pleat as the skirt flexes.
   if(attachment<3.){
       mat4 k=joint(0.,1);
       grainP=transpose(mat3(k))*(surface(uv,0.)-k[3].xyz);
   }else if(id==6)grainP+=vec3(0.,.6487,.0053);
   else if(id==13||id==21)grainP+=vec3(id==13?.1794:-.1794,-.8253,.0067);
   bindN=transpose(frameW)*axisSafe(cross(a,b));
   project(p,axisSafe(cross(a,b)),t);
}
