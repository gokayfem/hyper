in vec3 position,normal;
in vec2 uv;
in float kind;
out vec3 posW,normalW;
out vec2 tex;
flat out float id;
void main(){
 vec3 p=position;
 float w=state(p),t=timeAt(p);
 if(kind==6.){
   p.x+=.085*sin(p.y*2.3+p.z*.75+t*1.85)+.055*sin(t*1.2+p.z);
   p.y+=.036*cos(p.x*3.+t*2.);
 }
 if(kind==7.)p.y*=smoothstep(.0,.9,wt(w,5.));
 if(kind==8.){p.z+=.067*sin(5.*t+p.x*12.);p.x+=(t-5.)*.62;}
 posW=p;normalW=normal;tex=uv;id=kind;
 gl_Position=projectW(p);
}
