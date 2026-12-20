in vec3 position;
uniform vec4 contacts[14];
out vec4 paint;
void main(){
 vec3 rnd=position;
 int id=gl_VertexID%14;
 vec4 e=contacts[id];
 vec3 p=vec3(e.x,0.,e.y);
 float t=timeAt(p);
 float w=state(p);
 float dt=t-e.z-.18*rnd.z;
 float ang=TAU*rnd.y;
 bool floating=gl_VertexID>=8960;
 float size=.0044*(.42+rnd.y*1.31);
 float intensity=1.;
 if(floating){
   p=(rnd-.5)*vec3(10.,6.,11.);
   p.y+=2.85;
   t=timeAt(p);
   p.x+=.19*sin(t*.66+p.z*4.);
   p.y+=.22*cos(t*.4+p.x*2.)+.45*t*wt(w,4.);
   p.z+=.17*sin(t*.5+p.y);
   intensity=.33+.29*sin(p.x*4.+t*.76);
   intensity+=.25*wt(w,4.);
   size*=.44;
 }else{
   float h=1.27+1.13*rnd.x;
   h+=2.13*exp(-pow(abs(e.z-4.68)*1.6,2.));
   p.xz+=vec2(sin(ang),cos(ang))*(.05+(.36+2.98*rnd.z)*dt);
   p.y=h*dt-4.905*dt*dt;
   intensity=smoothstep(.001,.06,p.y)*1.2;
 }
 gl_Position=projectW(p);
 if(p.y<.0||intensity<.005||gl_Position.w<.05){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
 gl_PointSize=clamp(size*res.y*projectionMatrix[1][1]/gl_Position.w,.91,15.);
 vec3 c=mix(vec3(.34,.67,1.),worldTint(w),.53+.42*rnd.x);
 paint=vec4(c*(.7+3.*rnd.z),intensity*(1.-volume));
}
