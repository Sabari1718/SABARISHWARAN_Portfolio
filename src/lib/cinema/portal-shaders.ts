// The same light field is sampled by the chamber and by the two glass interfaces.
const optics = `
uniform float t, aspect, roll;
uniform vec3 orb;
const vec3 red = vec3(.784,.0027,.007);
const vec3 hot = vec3(1.,.018,.04);
const vec3 core = vec3(1.,.479,.479);
const vec3 wine = vec3(.227,.0052,.0052);
float ramp(float a,float b){return smoothstep(a,b,t);}
float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 lights(float u){
  float strip=abs(fract(u)-.5);
  float strength=.45+.55*hash(vec2(floor(u),1.));
  return strength*(red*.19*exp(-strip*9.)+hot*.8*exp(-strip*64.)+core*1.85*exp(-strip*220.));
}
`;

export const chamberVertex = `
varying vec2 st;
void main(){st=position.xy*.5;gl_Position=vec4(position.xy,1.,1.);}
`;

export const chamber = optics + `
varying vec2 st;
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec2 p=st*vec2(aspect,1.);
  vec2 q=rot(-roll)*p;
  vec2 d=p-orb.xy;
  float r=length(d);
  float tunnel=ramp(2.48,3.85)*(1.-ramp(4.25,4.91));
  float lift=ramp(.88,1.7)*(1.-ramp(2.42,3.08));
  float drift=t*.28+ramp(2.,4.)*2.3;
  vec2 uv=q*4.+vec2(drift,t*.33);
  float mist=noise(uv+noise(uv*2.3))*.7+noise(uv*5.)*.3;
  vec3 col=vec3(.00243)+wine*(.009+.086*mist*mist);
  // Parallel banks of light swallow the edges first, then rotate with the camera.
  float lane=q.x/min(.18,aspect*.18)+.12*sin(t*2.)+drift*.26;
  float bank=smoothstep(.02,.32,abs(q.x)+ramp(2.45,3.3)*.22);
  float flicker=.7+.3*sin(q.y*4.+floor(lane)*11.+t*3.);
  col+=lights(lane)*bank*flicker*ramp(.02,.76)*(1.-ramp(3.4,4.38));
  // Angular rails and moving bands on a perspective cylinder.
  vec2 v=q-orb.xy*.42;
  float rho=max(.001,length(v));
  float theta=atan(v.y,v.x)/6.2831853;
  float z=.33/rho+t*2.;
  float streak=pow(max(0.,sin(z+floor(theta*30.)*43.)),5.);
  col+=tunnel*smoothstep(.045,.37,rho)*lights(theta*30.+roll*.4)*(.26+1.6*streak);
  col+=wine*tunnel*mist*.32*exp(-rho*2.);
  // Converging filaments beneath the rising sphere.
  float h=max(0.,-d.y),w=.009+h*h*.53;
  float falloff=lift*smoothstep(.0,.065,h)*exp(-h*2.3);
  col+=falloff*(hot*.56*exp(-abs(d.x)/w)+red*.58*mist*exp(-abs(d.x)/(.05+h*.56)));
  for(int i=0;i<3;i++){
    float id=float(i)-1.;
    float line=d.x-h*h*(id*1.42+.24*sin(4.*t+id))-.015*sin(13.*h+t*4.);
    col+=falloff*(core*.9*exp(-abs(line)*710.)+hot*.74*exp(-abs(line)*130.));
  }
  // The wake bends in the opposite direction during the banking pass.
  float tail=max(0.,-d.x);
  float arc=d.y+.15*sin(tail*5.+t*3.)*tail+.19*tail;
  col+=ramp(2.6,3.1)*(1.-ramp(4.1,4.67))*smoothstep(0.,.05,tail)*exp(-tail*4.)*
    (hot*.89*exp(-abs(arc)*85.)+core*1.3*exp(-abs(arc)*540.));
  // Parallax motes, sampled in cells instead of transparent sprite overdraw.
  for(int i=0;i<3;i++){
    float layer=float(i)+1.;
    vec2 g=(p-orb.xy*.22)*vec2(8.,7.)/layer+vec2(t*layer*.58,t*layer*1.4);
    float seed=hash(floor(g));
    vec2 cell=fract(g)-.16-.68*vec2(seed,fract(seed*18.));
    float point=length(cell);
    col+=mix(hot,core,seed)*step(.52,seed)*(.2+.8*pow(abs(sin(seed*41.+t*2.)),2.))*
      (exp(-point*110.)*2.+.13*exp(-point*23.))*exp(-r*3.)*ramp(.5,1.);
  }
  col+=red*.82*exp(-r*13.)*ramp(.52,1.1)*(1.-ramp(4.42,5.));
  float flash=.58*exp(-pow(abs(t-2.68)*6.,2.))+1.5*ramp(4.18,4.86)*(1.-ramp(4.96,5.52));
  float y=abs(p.y-.12*p.x*(1.-ramp(4.45,4.94)));
  col+=flash*(hot*.93*exp(-y*44.-abs(p.x)*2.)+core*2.*exp(-y*580.-abs(p.x)*1.9)
      +red*.58*exp(-length(p)*8.)+core*2.5*exp(-length(p)*25.));
  col*=1.-.65*smoothstep(.25,.78,length(st));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}
`;

export const glassVertex = `
varying vec3 normalW, pos;
void main(){
  pos=(modelMatrix*vec4(position,1.)).xyz;
  normalW=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`;

export const glass = optics + `
varying vec3 normalW, pos;
vec3 studio(vec3 dir){
  vec3 ray=dir;
  ray.xy=rot(-roll)*ray.xy;
  float u=atan(ray.x,ray.z)*1.65+t*.5;
  float ribbon=abs(ray.y+.28*sin(ray.x*2.+t*1.8));
  float key=max(0.,dot(dir,normalize(vec3(-.6,.7,.37))));
  return lights(u)*(.17+.6*abs(ray.y))+red*.12+hot*.7*exp(-ribbon*17.)+
    core*(3.6*pow(key,18.)+1.6*pow(max(0.,-ray.y),20.));
}
void main(){
  vec3 n=normalize(normalW),eye=normalize(pos-cameraPosition);
  float facing=clamp(dot(-eye,n),0.,1.);
  float fresnel=.04+.96*pow(1.-facing,3.);
  vec3 ray=refract(eye,n,1./1.48);
  vec3 rear=normalize(n-2.*dot(n,ray)*ray);
  vec3 through=refract(ray,-rear,1.48);
  vec3 col=studio(through)*vec3(.46,.15,.15)*exp(-1.9*facing);
  col+=studio(reflect(eye,n))*(.18+fresnel*2.2);
  col+=hot*.48*pow(1.-facing,1.5)+core*1.8*exp(-abs(facing-.24)*16.);
  col+=core*pow(max(0.,dot(n,normalize(vec3(.37,.66,.66)))),80.)*2.;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}
`;
