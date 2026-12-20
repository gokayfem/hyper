uniform highp sampler2D tape, inverseBind;
out mat3 frameW;
out vec3 bindN;
in vec3 position;
out vec3 posW,normalW,grainP;
out vec2 stitch;
flat out float typeId;
vec3 axisSafe(vec3 a){return a*inversesqrt(max(1e-11,dot(a,a)));}
mat4 joint(float time,int bone){
    int frame=int(clamp(floor(time*120.+.5),0.,1200.));
    int row=bone*4;
    return mat4(texelFetch(tape,ivec2(frame,row+1),0),texelFetch(tape,ivec2(frame,row+2),0),
                texelFetch(tape,ivec2(frame,row+3),0),texelFetch(tape,ivec2(frame,row),0));
}
#ifdef CLOUD
out vec3 conicV;
out vec2 centerV;
out float alphaV,offsetV;
in float echo;
#endif
float capture(){
#ifdef CLOUD
 return clamp(elapsed+echo*.68,.0,10.);
#else
 return side<0.?other:elapsed;
#endif
}
void project(vec3 p,vec3 n,float t){
   posW=p;
   normalW=n;
   gl_Position=projectW(posW);
#ifdef CLOUD
   p.x+=echo*1.42*stack;
   p.z+=echo*echo*.14*stack;
   p.y+=.024*stack*echo*echo;
   posW=p; offsetV=echo;
   gl_Position=projectW(p);
   mat3 axes=transpose(mat3(viewMatrix));axes[2]*=-1.;
   float rad=typeId>=3.&&typeId<4.5?.009:.006;
   mat3 cov=splatCov3D(axisSafe(n),rad*.38,rad);
   float size,z;
   if(!splatProject2D(p,cov,cameraPosition,axes,projectionMatrix[1][1],res,.05,.05,.21,32.,centerV,conicV,size,z,alphaV)){
     gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;
   }
   centerV+=res*.5;
   gl_PointSize=ceil(2.*size+1.);
#endif
}
