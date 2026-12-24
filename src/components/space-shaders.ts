export const spaceVertex = `
attribute vec2 a_position;
void main(){gl_Position=vec4(a_position,0.,1.);}
`;

export const spaceFragment = `
precision highp float;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_scroll;
uniform float u_intensity;
uniform vec3 u_accent;
uniform vec3 u_secondary;

mat2 rotate(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 k=i.xy+vec2(37.,17.)*i.z;
  float a=mix(hash(k),hash(k+vec2(1,0)),f.x);
  float b=mix(hash(k+vec2(0,1)),hash(k+vec2(1,1)),f.x);
  k+=vec2(37.,17.);
  float c=mix(hash(k),hash(k+vec2(1,0)),f.x);
  float d=mix(hash(k+vec2(0,1)),hash(k+vec2(1,1)),f.x);
  return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
float fbm(vec3 p){
  float v=0.,a=.52;
  for(int i=0;i<4;i++){v+=noise(p)*a;p=p*2.03+vec3(7.1,3.8,5.2);a*=.48;}
  return v;
}
vec3 stars(vec2 uv,float scale,float seed){
  vec2 p=uv*scale;vec2 cell=floor(p);vec2 f=fract(p)-.5;
  float h=hash(cell+seed);vec2 offset=vec2(hash(cell+seed+4.2),hash(cell+seed+8.3))*.62-.31;
  float d=length(f-offset);float size=mix(.02,.053,hash(cell+seed+1.));
  float star=exp(-d*d/(size*size))*step(.93,h);
  float flare=exp(-abs(f.x-offset.x)*130.)*exp(-abs(f.y-offset.y)*14.)+exp(-abs(f.y-offset.y)*130.)*exp(-abs(f.x-offset.x)*14.);
  star+=flare*step(.998,h)*.19;
  float twinkle=.66+.34*sin(u_time*(.55+h)+h*90.);
  vec3 tint=mix(vec3(1.,.94,.81),vec3(.64,.88,1.),.2+hash(cell+19.)*.25);
  return tint*star*twinkle*(.55+hash(cell+14.)*.8);
}
vec3 sky(vec2 uv){
  vec2 drifting=uv+vec2(u_time*.0012,0.);
  float cloud=fbm(vec3(drifting*2.2,u_time*.006));
  float filament=pow(fbm(vec3(drifting*5.2+3.4,u_time*.009)),3.);
  float band=uv.y*.95+sin(uv.x*1.4)*.27+.08;
  float lane=exp(-band*band*14.);
  vec3 col=vec3(.0004,.0006,.0006);
  col+=vec3(.06,.34,.43)*pow(cloud,3.)*lane*.3;
  col+=u_accent*filament*lane*.12;
  col+=stars(uv+u_pointer*.008,77.,2.1)*.65;
  col+=stars(uv+u_pointer*.014,139.,17.8)*.46;
  col+=stars(uv+u_pointer*.024,33.,43.1)*.7;
  return col;
}
vec3 meteor(vec2 uv,float seed){
  float cycle=floor((u_time+seed*7.)/7.8);
  float phase=mod(u_time+seed*7.,7.8);
  float meteorGate=step(phase,1.05)*smoothstep(0.,.12,phase)*(1.-smoothstep(.68,1.05,phase));
  vec2 begin=vec2((hash(vec2(cycle,seed))-.5)*1.8,.12+hash(vec2(seed,cycle+9.))*.45);
  vec2 direction=normalize(vec2(1.,-.51));
  vec2 head=begin+direction*phase*.96;
  vec2 p=uv-head;float along=dot(p,direction);float across=abs(p.x*direction.y-p.y*direction.x);
  float tail=exp(-across*900.)*exp(min(0.,along)*18.)*step(along,0.)*step(-.3,along);
  float glow=exp(-length(p)*500.);
  return (mix(u_secondary,vec3(1.),.55)*tail*.95+vec3(1.)*glow*1.8)*meteorGate;
}
vec3 blackHole(vec2 uv,vec2 skyUV,vec3 background){
  vec2 q=uv*2.7;
  vec3 ro=vec3(0.,1.65,6.7);
  vec3 forward=normalize(-ro);vec3 right=normalize(cross(forward,vec3(0,1,0)));vec3 up=cross(right,forward);
  vec3 rd=normalize(right*q.x+up*q.y+forward*1.8);
  float b=dot(ro,rd);float hit=b*b-dot(ro,ro)+16.;
  if(hit<0.)return background;
  vec3 p=ro+rd*max(0.,-b-sqrt(hit));
  vec3 light=vec3(0.);float transmission=1.;bool captured=false;
  for(int i=0;i<94;i++){
    float r=length(p);
    if(r<.79){captured=true;break;}
    float stepLength=clamp(r*.095,.032,.34);
    // Sample the closest approach to the disk within this segment. Thin disks
    // otherwise alias into bright concentric stripes at shallow angles.
    float reach=clamp(-p.y/(abs(rd.y)<.0001?.0001:rd.y),0.,stepLength);
    vec3 samplePos=p+rd*reach;
    float radius=length(samplePos.xz);
    float disk=smoothstep(1.03,1.28,radius)*(1.-smoothstep(3.25,3.9,radius));
    float y0=p.y*36.,y1=(p.y+stepLength*rd.y)*36.;
    float h0=sign(y0)*(1.-exp(-abs(y0)));
    float h1=sign(y1)*(1.-exp(-abs(y1)));
    float height=abs(y1-y0)<.001?exp(-abs(y0)):(h1-h0)/(y1-y0);
    if(height*disk>.002){
      float angle=atan(samplePos.z,samplePos.x);float time=u_time*.22;
      vec3 texturePoint=vec3(cos(angle+time)*radius*3.,sin(angle+time)*radius*3.,radius*1.4-time);
      float dust=fbm(texturePoint);
      float lanes=.55+.45*sin(radius*56.-angle*3.+dust*13.-time*8.);
      float density=height*disk*(.3+dust*.95)*(.47+lanes*.53);
      float alpha=1.-exp(-density*stepLength*7.2);
      float heat=pow(1.45/max(radius,1.03),1.5);
      float doppler=.75+.55*dot(normalize(vec3(-p.z,0.,p.x)),-rd);
      vec3 hue=mix(vec3(1.,.20,.035),u_accent,smoothstep(-.5,.8,sin(angle+.8)));
      hue=mix(hue,vec3(1.,.96,.78),smoothstep(.55,1.4,heat)*.7);
      light+=transmission*hue*alpha*heat*doppler*2.7;
      transmission*=1.-alpha*.95;
    }
    rd=normalize(rd-p*(.36*stepLength/(r*r*r)));
    p+=rd*stepLength;
    if(r>6.8&&i>6)break;
  }
  vec3 behind=captured?vec3(.0003,.0004,.001):sky(skyUV+(rd.xy-vec2(q.x,q.y)*.16)*.065);
  float photon=exp(-abs(length(vec2(uv.x,uv.y*1.08))-.083)*520.);
  vec3 result=light+behind*transmission;
  result+=mix(u_accent,vec3(1.,.97,.85),.45)*photon*.6;
  return mix(background,result,smoothstep(0.,4.,hit));
}

vec3 world(vec3 skyColor, vec2 uv, vec2 center, float radius, vec3 hue, float seed, bool debris){
  vec2 q=(uv-center)/radius;
  float d=length(q);
  if(d>(debris?2.12:1.32))return skyColor;
  vec2 plane=rotate(-.43)*q;
  float belt=length(plane*vec2(1.,4.4));
  vec3 light=normalize(vec3(center.x<0.? .85:-.85,.54,.36));
  vec3 col=skyColor;
  if(d>1.){
    float haze=exp(-(d-1.)*19.)*.37+exp(-(d-1.)*11.)*.06;
    col+=hue*haze*max(.075,dot(q,light.xy));
  }else{
    vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
    vec3 surface=n;
    surface.xy=rotate(seed*.4)*surface.xy;
    surface.xz=rotate(u_time*.033+seed)*surface.xz;
    float terrain=fbm(surface*4.8+seed);
    float mineral=fbm(surface*18.+terrain*2.6+seed);
    float chaos=terrain*1.5+mineral*.42;
    float seams=pow(1.-abs(sin(chaos*14.)),10.);
    float relief=smoothstep(.55,1.34,chaos);
    vec3 stone=mix(hue*.14,hue*1.42,relief);
    stone=mix(stone,vec3(1.,.96,.8),smoothstep(1.08,1.51,chaos)*.84);
    float diffuse=dot(n,light);
    col=stone*(.013+max(0.,diffuse)*1.23);
    col+=hue*seams*(.045+.4*mineral)*smoothstep(.5,1.1,chaos);
    float rim=pow(1.-n.z,3.);
    col+=(hue+vec3(.2))*rim*(.12+1.5*max(0.,diffuse));
    col+=hue*.14*exp(-abs(diffuse)*10.);
  }
  if(debris&&belt>1.28&&belt<2.03&&(d>1.||plane.y<0.)){
    float grit=hash(floor(vec2(belt*245.,atan(plane.y*4.4,plane.x)*150.+u_time*2.)));
    float rings=smoothstep(1.28,1.42,belt)*(1.-smoothstep(1.75,2.03,belt));
    rings*=.4+.6*pow(.5+.5*sin(belt*81.),3.);
    col+=mix(hue,vec3(.98,.91,.74),.42)*rings*(.13+grit*.9);
  }
  return col;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*u_resolution)/u_resolution.y;
  float aspect=u_resolution.x/u_resolution.y;
  float scale=min(1.,aspect*1.12);
  vec2 parallax=uv+u_pointer*.018+vec2(0.,u_scroll*.022);
  vec2 holeCenter=vec2(aspect*.085,.29-u_scroll*.078)+u_pointer*.016;
  vec3 col=blackHole(rotate(.16)*(uv-holeCenter)/max(.64,scale),parallax,sky(parallax));
  float drift=sin(u_time*.13)*.009;
  col=world(col,uv,vec2(-aspect*.445,-.245+u_scroll*.04)-u_pointer*.034,.154*scale,vec3(.025,.94,.76),7.1,true);
  col=world(col,uv,vec2(aspect*.468,.09-u_scroll*.065)-u_pointer*.037,.124*scale,vec3(1.,.245,.047),32.8,false);
  col=world(col,uv,vec2(aspect*.36,-.35+drift)-u_pointer*.021,.069*scale,vec3(.04,.46,1.),14.3,true);
  col=world(col,uv,vec2(-aspect*.346,.33+drift)-u_pointer*.013,.054*scale,vec3(1.,.64,.073),41.2,false);
  col=world(col,uv,vec2(-aspect*.165,-.39-drift)-u_pointer*.019,.036*scale,vec3(1.,.06,.13),22.5,false);
  col=world(col,uv,vec2(aspect*.39,.395-drift)-u_pointer*.012,.034*scale,vec3(.52,.97,.17),9.4,false);
  col=world(col,uv,vec2(aspect*.352,.23+drift)-u_pointer*.015,.015*scale,vec3(.8,.96,1.),5.4,false);
  col+=meteor(uv,1.7)+meteor(uv,4.1)+meteor(uv,2.45);
  col*=mix(.55,1.25,u_intensity);
  col=vec3(1.)-exp(-col*1.12);
  gl_FragColor=vec4(pow(max(col,vec3(0.)),vec3(.9)),1.);
}
`;
