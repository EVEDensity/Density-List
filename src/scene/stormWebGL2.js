/* Shared source for the self-contained WebGL 2 blocks in the two Storm Lighthouse submissions. */
const stormScreenVertex = `#version 300 es
out vec2 ndc;
void main() {
  ndc = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const stormAtmosphere = `
uniform vec3 eye, cameraForward, cameraRight, cameraUp, moon, horizon, zenith, flashPos;
uniform vec2 cameraTan, wind;
uniform float time, storm, flash, fog, dusk, profile;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 s = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), s.x), mix(hash(i + vec2(0,1)), hash(i + 1.0), s.x), s.y);
}
float clouds(vec2 p) {
  float n = 0.0;
  float amp = 0.53;
  for (int i = 0; i < 4; i++) {
    n += amp * noise2(p);
    p = mat2(1.8, 1.08, -1.08, 1.8) * p + 13.0;
    amp *= .49;
  }
  return n;
}
vec3 mist(vec3 ray) {
  float warm = .5+.5*dot(normalize(ray.xz + 0.00001), normalize(moon.xz));
  float glow = pow(max(dot(ray, normalize(flashPos - eye)), 0.0), 5.0);
  return horizon * mix(.73,1.22,warm) + vec3(.29,.124,.045) * pow(warm,4.0) * dusk
    + vec3(.11,.18,.29) * flash * (.20 + .8 * glow);
}
vec3 openSky(vec3 ray) {
  float elev = max(ray.y, 0.0);
  vec3 base = mix(mist(ray), zenith, pow(elev,.36));
  float alignment = max(dot(ray,moon),0.0);
  return base + mix(vec3(.23,.33,.51),vec3(.65,.38,.19),dusk)*pow(alignment,17.0);
}
vec3 skyColor(vec3 ray) {
  float elev = max(ray.y, 0.0);
  vec3 fogColor = mist(ray);
  vec3 base = openSky(ray);
  float moonAlignment = max(dot(ray, moon), 0.0);
  vec3 moonLight = vec3(.58,.68,.9) * smoothstep(.99931,.99965,moonAlignment) * 1.5;
  base += moonLight * (1.0 - storm * .74);
  vec2 p = ray.xz / (elev + .135) * mix(1.28,.97,profile) - time * wind * .012;
  float flow = noise2(p*.48);
  p += vec2(flow,-flow)*.94;
  float body = clouds(p)*.78 + .22*noise2(p*3.6+flow);
  float deck = clouds(ray.xz/(elev+.27)*1.55-time*wind*.004+23.0);
  float cover = smoothstep(mix(.55,.30,storm),mix(.67,.57,storm),body);
  float lit = clamp(.43+(body-clouds(p+normalize(moon.xz)*.33))*1.95,0.075,1.0);
  float facing = pow(moonAlignment,5.0);
  vec3 underside = zenith * vec3(.6,.78,1.06)*mix(.82,.59,storm);
  vec3 cloud = mix(underside,fogColor*1.24 + vec3(.18,.09,.042)*facing*dusk,lit);
  cloud += vec3(.13,.22,.39)*flash*(.2+.8*pow(max(dot(ray,normalize(flashPos-eye)),0.0),6.0));
  vec3 distant = mix(base,fogColor*.89,smoothstep(.41,.72,deck)*.47);
  return mix(fogColor,mix(distant,cloud,cover),smoothstep(-.018,.15,ray.y));
}
vec3 aerial(vec3 color, vec3 position) {
  vec3 ray = position - eye;
  float distance = max(length(ray)-14.0,0.0);
  float haze = 1.0 - exp(-distance * fog * (0.57 + 0.49 * exp(-max(position.y,0.0)*.072)));
  return mix(color, mist(normalize(ray)), min(haze,.99));
}
`;

const stormWave = `
const int MAX_WAVES = 24;
uniform vec4 waveA[MAX_WAVES], waveB[MAX_WAVES];
uniform int waveCount;
uniform float dampCove, waveGrouping, time;
vec3 waveSurface(vec2 p,float cell,out vec2 slope,out float crest) {
  vec3 d = vec3(0.0);
  slope = vec2(0.0);
  crest = 0.0;
  vec2 cove = max(abs(p - vec2(12.0,18.0)) - vec2(3.5,7.5),0.0);
  float scale = 1.0 - dampCove * (1.0-smoothstep(0.0,9.0,length(cove)));
  for (int i = 0; i < MAX_WAVES; i++) {
    if (i >= waveCount) break;
    vec4 w = waveA[i], v = waveB[i];
    float k=length(w.xy);
    vec2 groupGrad=mat2(.069,.053,-.053,.069)*w.xy;
    float group=dot(groupGrad,p)-w.z*time*.15+v.w*1.84;
    float theta=dot(w.xy,p)-w.z*time+v.w+.46*sin(group)*waveGrouping;
    float resolved=1.0-smoothstep(1.22,3.15,k*cell);
    float a=w.w*scale*resolved*(1.0+(.28*cos(group)-.06)*waveGrouping), c=cos(theta), s=sin(theta);
    d += vec3(v.x * v.z * c,s,v.y * v.z * c)*a;
    slope += (w.xy+.46*cos(group)*groupGrad*waveGrouping)*a*c;
    crest += k*a*s;
  }
  return d;
}
`;

const stormPrecision = '#version 300 es\nprecision highp float;\nprecision highp int;\n';

const stormMeshVertex = stormPrecision + `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texCoord;
layout(location=3) in vec4 meta;
uniform mat4 viewProjection, model[4], lightProjection;
uniform float time, storm;
uniform vec2 wind;
uniform int layoutMode, grass, renderPass;
out vec3 world, surfaceNormal, local;
out vec2 tex;
out float ambient;
flat out int material;
void main() {
  int objectId = layoutMode == 1 ? clamp(int(meta.z + .5),0,3) : 0;
  material = int((layoutMode == 1 ? meta.x : meta.w) + .5);
  ambient = layoutMode == 1 ? meta.y : meta.x;
  world = (model[objectId] * vec4(position,1.0)).xyz;
  if (grass == 1) world.xz += wind * sin(time*3.5 + position.x*1.6+position.z) * .22 * storm * texCoord.y;
  surfaceNormal = mat3(model[objectId]) * normal;
  tex = texCoord;
  local = position;
  if (renderPass == 1) {
    gl_Position = lightProjection * vec4(world,1.0);
    return;
  }
  vec3 projected = renderPass == 2 ? world*vec3(1,-1,1) : world;
  vec4 clip = viewProjection * vec4(projected,1.0);
  gl_Position = vec4(clip.xy, 2.0*clip.z-clip.w, clip.w);
}`;

const stormShadow = `
uniform mat4 lightProjection;
uniform highp sampler2DShadow shadowMap;
float shadowAt(vec3 p, vec3 n) {
  vec3 uv = (lightProjection*vec4(p+n*.052,1.0)).xyz*.5+.5;
  if (any(lessThan(uv,vec3(.0))) || any(greaterThan(uv,vec3(1.0)))) return 1.0;
  float texel = 1.0/float(textureSize(shadowMap,0).x);
  float z = uv.z-.00045;
  float center = texture(shadowMap,vec3(uv.xy,z));
  float sides = texture(shadowMap,vec3(uv.xy+vec2(-.79,.39)*texel,z))
    + texture(shadowMap,vec3(uv.xy+vec2(.39,.79)*texel,z))
    + texture(shadowMap,vec3(uv.xy+vec2(-.39,-.79)*texel,z))
    + texture(shadowMap,vec3(uv.xy+vec2(.79,-.39)*texel,z));
  return (2.0*center+sides)/6.0;
}
`;

const stormSpecular = `
float wetSpec(vec3 n, vec3 v, vec3 l, float roughness, float f0) {
  vec3 h = normalize(v+l+vec3(.00001));
  float nl = max(.001,dot(n,l)), nv = max(.013,dot(n,v));
  float nh = max(0.0,dot(n,h)), vh = max(.0,dot(v,h));
  float a2 = roughness*roughness;
  float denom = nh*nh*(a2-1.0)+1.0;
  float d = a2/(3.141593*denom*denom);
  float visibility = .5/(nl*sqrt(nv*nv*(1.0-a2)+a2)+nv*sqrt(nl*nl*(1.0-a2)+a2));
  return min(d*visibility*nl*(f0+(1.0-f0)*pow(1.0-vh,5.0)),3.0);
}
`;

const stormMeshFragment = stormPrecision + stormAtmosphere + stormShadow + stormSpecular + `
in vec3 world, surfaceNormal, local;
in vec2 tex;
in float ambient;
flat in int material;
uniform vec4 materials[24], lightPosition[12], lightColor[12];
uniform vec4 openings[24];
uniform vec2 towerAxis;
uniform int lightCount, openingCount, layoutMode, glass, grass, renderPass;
uniform float beamOn, blink;
out vec4 color;
float masonry(vec2 p, vec2 tile, out float variation) {
  vec2 grid=p/tile;
  grid.x+=mod(floor(grid.y),2.0)*.5;
  variation=hash(floor(grid));
  vec2 edge=min(fract(grid),1.0-fract(grid))*tile;
  float width=max(fwidth(p.x),fwidth(p.y));
  float gap=smoothstep(.012-width*.4,.031+width*.5,min(edge.x,edge.y));
  return mix(gap,1.0,smoothstep(.08,.30,width));
}
vec2 basaltColumns(vec3 p) {
  vec2 domain = (p.xz + vec2(.056,-.038)*p.y)*.71;
  vec2 cell=floor(domain), point=fract(domain);
  float nearest=10.0, second=10.0, tone=.5;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 offset=vec2(x,y), id=cell+offset;
    vec2 center=offset+.17+.66*vec2(hash(id),hash(id+vec2(2.3,9.7)));
    float distance=length(point-center);
    if(distance<nearest){ second=nearest; nearest=distance; tone=hash(id+4.17); }
    else second=min(second,distance);
  }
  float width=max(length(dFdx(domain)),length(dFdy(domain)));
  float seam=1.0-smoothstep(.018,.076+width*.5,second-nearest);
  return vec2(seam*(1.0-smoothstep(.06,.35,width)),tone);
}
void main(){
  if (renderPass == 2 && world.y < -.4) discard;
  vec4 surface = materials[clamp(material,0,23)];
  vec3 normal = normalize(surfaceNormal);
  vec3 viewDir = normalize(vec3(eye.x,renderPass==2 ? -eye.y : eye.y,eye.z)-world);
  vec3 base = pow(surface.rgb,vec3(1.85))*.90;
  bool tower = material == 1 || (layoutMode==0 && material==2);
  bool stone = material == (layoutMode==1 ? 2 : 3);
  float roughness=.44, relief=0.0, variation=.5;
  vec2 planar = vec2(abs(normal.x)>abs(normal.z) ? local.z : local.x,local.y);
  if (tower) {
    vec2 rel = world.xz-towerAxis;
    float angle = atan(rel.y,rel.x);
    for (int i=0;i<24;i++) {
      if (i>=openingCount) break;
      vec4 o = openings[i];
      float da = angle-o.x;
      da -= 6.2831853*round(da/6.2831853);
      float x = length(rel)*sin(da), y=world.y-o.y;
      if (abs(da)<.5 && ((abs(x)<o.z && y>=-.001 && y<o.w) ||
          (y>=o.w && x*x+(y-o.w)*(y-o.w)<o.z*o.z))) discard;
    }
    float bend = noise2(planar*vec2(.37,1.1));
    float band = step(21.0,world.y)*(1.0-mod(floor((world.y-21.0+(bend-.5)*.06)/4.6),2.0));
    if (layoutMode==1) base=mix(vec3(.57,.54,.47),vec3(.34,.045,.028),band);
    float joint = masonry(vec2(angle*3.2,world.y),vec2(1.15,.48),variation);
    float peel=smoothstep(.59,.86,.67*noise2(planar*1.57)+.33*noise2(planar*6.3));
    base *= mix(.53,1.05,joint)*mix(.83,1.17,variation);
    base=mix(base,vec3(.15,.129,.103)*(0.75+.5*bend),peel*.79);
    relief = joint*.007 + bend*.009;
  } else if (material == 0) {
    vec2 strata=planar*vec2(.71,1.6);
    float faces=noise2(strata*.45), chips=noise2(strata*2.8);
    float weathering=.5+.5*sin(world.y*1.44+faces*5.0+local.x*.19);
    float lichen=smoothstep(.56,.82,noise2(world.xz*.75))*smoothstep(.15,.8,normal.y)*smoothstep(4.0,9.0,world.y);
    float tide=1.0-smoothstep(.0,2.6,world.y+(chips-.5)*1.1);
    vec2 columns=basaltColumns(world+vec3(.16*chips,0.0,.11*faces));
    base=mix(vec3(.025,.037,.049),vec3(.109,.124,.135),faces*.66+chips*.22+weathering*.12);
    base=mix(base,vec3(.114,.125,.057),lichen*.58);
    base*=mix(1.0,.46,tide)*(1.0-columns.x*(.11+.18*weathering))*mix(.84,1.13,columns.y);
    relief=(.16*faces+.037*chips-.023*columns.x)*(1.0-.48*tide);
    roughness=mix(.49,.19,tide + (1.0-tide)*storm*.54);
  } else if (stone || (layoutMode==1 && material==13)) {
    vec2 blockPos = abs(normal.y)>.67 ? local.xz : planar;
    float joint=masonry(blockPos,vec2(.66,.34),variation);
    base*=mix(.48,1.06,joint)*mix(.71,1.21,variation);
    relief=joint*.012;
  } else if (material == (layoutMode==1 ? 10 : 7)) {
    vec2 roof=vec2(local.x+local.z*.41,local.y);
    float split=masonry(roof,vec2(.43,.26),variation);
    base*=mix(.45,.98,split)*mix(.77,1.26,variation);
    relief=split*.016;
    roughness=.21;
  } else if (material == (layoutMode==1 ? 5 : 4)) {
    base=mix(base,vec3(.025,.17,.114),smoothstep(.27,.76,noise2(planar*1.8))*.74);
    roughness=.26;
  } else {
    base*=.81+.28*noise2(planar*3.5);
  }
  if(grass == 1) base = mix(vec3(.025,.032,.010),vec3(.13,.16,.044),noise2(world.xz*.49));
  vec3 q1=dFdx(world), q2=dFdy(world);
  vec3 r1=cross(q2,normal), r2=cross(normal,q1);
  float det=dot(q1,r1);
  normal=normalize(normal-sign(det)*(r1*dFdx(relief)+r2*dFdy(relief))/max(abs(det),.00002));
  float nl=max(dot(normal,moon),0.0);
  float visibility=shadowAt(world,normal);
  vec3 key=mix(vec3(.83,.96,1.22),vec3(1.32,1.09,.79),dusk);
  vec3 lighting = mix(vec3(.096,.143,.203),vec3(.48,.585,.715),normal.y*.5+.5) *
    mix(.56,1.0,ambient) + key*(.64*nl*visibility+.16*flash);
  vec3 highlights = key*visibility*wetSpec(normal,viewDir,moon,roughness,.043)*.84;
  for(int i=0;i<12;i++){
    if(i>=lightCount)break;
    vec3 delta = lightPosition[i].xyz-world;
    float radius = lightPosition[i].w;
    float gain = max(1.0-length(delta)/radius,0.0);
    vec3 direction=normalize(delta+vec3(.001));
    lighting += lightColor[i].rgb*gain*gain*(.21+.98*max(dot(normal,direction),0.0));
    highlights += lightColor[i].rgb*wetSpec(normal,viewDir,direction,roughness,.05)*gain*gain;
  }
  float rim = pow(1.0-abs(dot(normal,viewDir)),3.0);
  float emission = surface.a;
  if (material == (layoutMode == 1 ? 17 : 16)) emission *= blink;
  if (material == (layoutMode == 1 ? 8 : 15)) emission *= .14+.86*beamOn;
  vec3 picture = base*lighting+highlights+base*emission*2.75;
  if(glass == 1) picture=mix(picture,openSky(reflect(-viewDir,normal)),.12+.65*rim);
  color = vec4(aerial(picture,world),glass == 1 ? .09 + .48*rim : 1.0);
}`;

const stormSeaVertex = stormPrecision + stormWave + `
layout(location=0) in vec3 position;
uniform mat4 viewProjection;
uniform vec2 oceanCenter;
out vec3 world;
out vec2 waveSlope, restPoint;
out float crest;
void main(){
  restPoint = position.xy + oceanCenter;
  world = vec3(restPoint.x,0.0,restPoint.y) + waveSurface(restPoint,position.z,waveSlope,crest);
  vec4 clip=viewProjection*vec4(world,1.0);
  gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);
}`;

const stormSeaFragment = stormPrecision + stormAtmosphere + stormShadow + stormSpecular + `
in vec3 world;
in vec2 waveSlope, restPoint;
in float crest;
uniform sampler2D reflection, coast;
uniform vec4 beamInfo;
uniform mat4 viewProjection;
uniform vec3 lamp;
uniform float beamOn, beamAngle;
out vec4 color;
vec2 ripples(vec2 p,float footprint,mat2 fromWind) {
  vec2 q=p*vec2(1.2,.76)-vec2(time*.58,time*.13);
  vec2 curl=vec2(noise2(q*.24+vec2(2.4,17.0)),noise2(q*.34+vec2(11.0,3.2)));
  q+=(curl-.5)*2.9;
  float n=noise2(q);
  vec2 near=vec2(noise2(q+vec2(.25,0))-n,noise2(q+vec2(0,.25))-n);
  vec2 fine=mat2(2.81,.96,-.96,2.81)*q+curl*1.22;
  float f=noise2(fine);
  vec2 grain=vec2(noise2(fine+vec2(.22,0))-f,noise2(fine+vec2(0,.22))-f);
  // Keep larger, wind-stretched ripples after the capillaries become subpixel.
  vec2 swell=p*vec2(.15,.26)-vec2(time*.21,time*.065);
  vec2 drift=vec2(noise2(swell*.39+13.1),noise2(swell*.55+7.4));
  swell+=(drift-.5)*1.36;
  float base=noise2(swell);
  vec2 bands=vec2(noise2(swell+vec2(.22,0))-base,noise2(swell+vec2(0,.22))-base);
  bands*=vec2(.34,.22)*smoothstep(.10,.8,footprint)*(1.0-smoothstep(3.3,14.0,footprint));
  return fromWind*(bands+near*vec2(.47,.30)*(1.0-smoothstep(.15,.86,footprint))
       +grain*.19*(1.0-smoothstep(.055,.34,footprint)))*mix(.47,1.34,storm);
}

vec3 reflectedScene(vec3 normal,vec3 ray,float distance) {
  vec3 sky = openSky(ray);
  if (distance>300.0) return sky;
  float height = max(0.0,ray.y);
  vec2 cloudRay=ray.xz/(height+.18)*1.21-time*wind*.010;
  float lid=smoothstep(.39,.66,clouds(cloudRay))*smoothstep(.03,.29,height);
  sky=mix(sky,sky*.51+zenith*.21,lid);
  vec4 point=viewProjection*vec4(world.x,0.0,world.z,1.0);
  vec2 uv=(point.xy/max(point.w,.01))*.5+.5;
  uv+=vec2(dot(normal,cameraRight),dot(normal,cameraForward)*.59)*vec2(.23,.11)*smoothstep(.01,.7,1.0-height);
  float edge=min(min(uv.x,uv.y),min(1.0-uv.x,1.0-uv.y));
  if (edge<=0.0) return sky;
  vec4 mirrored=texture(reflection,uv);
  float mask=mirrored.a*smoothstep(.0,.055,edge)*(1.0-smoothstep(125.0,300.0,distance));
  return mix(sky,mirrored.rgb*.69,mask*.94);
}

void main(){
  vec2 p=world.xz;
  vec2 windNormal=normalize(wind), across=vec2(-windNormal.y,windNormal.x);
  mat2 axes=mat2(windNormal,across);
  vec2 windP=transpose(axes)*restPoint;
  float footprint=max(length(dFdx(restPoint)),length(dFdy(restPoint)));
  vec2 rip=ripples(windP,footprint,axes);
  vec3 view=eye-world;
  float distance=max(length(view),.01);
  vec3 viewDir=view/distance;
  vec3 face=normalize(vec3(-waveSlope.x,1.0,-waveSlope.y));
  vec3 geometric=normalize(cross(dFdx(world),dFdy(world)));
  geometric *= sign(geometric.y);
  vec3 normal=normalize(mix(face,geometric,.07+.20*clamp(crest,0.0,.75))+vec3(-rip.x,0,-rip.y));
  vec3 reflected = reflect(-viewDir,normal);
  float fresnel=.0204+.90*pow(1.0-clamp(dot(normal,viewDir),.0,1.0),4.6);
  float nv=clamp(dot(normal,viewDir),0.0,1.0), nl=max(0.0,dot(normal,moon));
  float breakNoise=noise2(windP*vec2(.13,.39)-vec2(time*.39,time*.035));
  float packet=noise2(windP*vec2(.042,.072)-vec2(time*.18,0.0));
  float broken=smoothstep(.26,.73,.58*packet+.42*breakNoise);
  float energy=crest*.78+max(world.y,0.0)*.098+.19*(breakNoise-.52);
  float edge=mix(.41,.28,storm)+.14*(1.0-broken);
  float whitecaps=smoothstep(edge,edge+.31,energy)*smoothstep(.16,.86,storm)*mix(.29,.87,broken);
  float wash=0.0;
  if (all(lessThan(abs(p),vec2(62.0)))) {
    float signedDistance=(texture(coast,p/128.0+.5).r-.5)*36.0;
    float outside=max(signedDistance,0.0);
    float sweep=.5+.5*cos(time*1.18-outside*.79+4.7*(breakNoise-.5)+dot(p,across)*.16);
    float collar=exp(-abs(signedDistance-.38)*.52);
    float surf=exp(-abs(signedDistance-1.7)*.23)*pow(sweep,3.6);
    wash=clamp(collar*mix(.39,.97,storm)+surf*mix(.14,.57,storm),.0,1.0);
  }
  float foamStrength=max(wash,whitecaps);
  float foam=foamStrength*.64;
  if (foamStrength>.012 && footprint<1.7) {
    vec2 drift=windP-vec2(time*.61,time*.092);
    vec2 bend=vec2(noise2(drift*.26+vec2(3.0,11.4)),noise2(drift*.37+vec2(17.0,-6.1)));
    vec2 lace=drift+(bend-.5)*vec2(2.4,1.7);
    float structure=noise2(lace*vec2(.60,1.98));
    float grit=noise2(lace*vec2(1.97,4.1)+structure*1.62);
    float ribbon=1.0-smoothstep(.022,.146,abs(noise2(lace*vec2(1.8,3.4)+bend)-.52));
    float sheet=smoothstep(.29,.79,.65*structure+.35*grit+.24*(foamStrength-.34));
    float perforated=clamp(.06+.68*sheet+.30*ribbon*smoothstep(.29,.67,grit),.0,1.0);
    foam=foamStrength*mix(perforated,.64,smoothstep(.20,1.7,footprint));
  }
  float shadow=1.0;
  if (all(lessThan(abs(p),vec2(70.0)))) shadow=shadowAt(world,normal);
  vec3 deep=mix(vec3(.005,.044,.070),vec3(.004,.024,.049),storm);
  float thin=smoothstep(.08,1.05,energy+.15*wash);
  vec3 water=deep*(.71+.37*nl)+vec3(.011,.119,.150)*thin*(.37+.77*nl+.23*(1.0-nv));
  vec3 picture=mix(water,reflectedScene(normal,reflected,distance),fresnel);
  vec3 key=mix(vec3(.49,.70,1.0),vec3(1.3,.79,.43),dusk);
  picture+=key*shadow*wetSpec(normal,viewDir,moon,mix(.071,.152,storm)+foam*.106,.0204)*.53;
  if (beamOn>.5 && distance<220.0) {
    vec3 delta=lamp-world;
    vec3 l=normalize(delta);
    vec2 axis=vec2(cos(beamAngle),sin(beamAngle))*beamInfo.w;
    float pulse=pow(abs(dot(normalize(delta.xz),axis)),10.0);
    picture+=vec3(1.5,.66,.22)*wetSpec(normal,viewDir,l,.105,.022)*(.19+2.4*pulse)/(1.0+dot(delta,delta)*.0014);
  }
  vec3 foamColor=mix(vec3(.45,.56,.60),vec3(.24,.38,.45),storm) *
    (.65+.35*nl+.12*breakNoise)*mix(.68,1.0,shadow);
  picture=mix(picture,foamColor,clamp(foam,0.0,.91))+(vec3(.10,.17,.27)*flash*(.18+fresnel+.49*foam));
  color=vec4(aerial(picture,world),1.0);
}`;

const stormSkyFragment = stormPrecision + stormAtmosphere + `
in vec2 ndc;
out vec4 color;
void main(){
  vec3 ray=normalize(cameraForward+cameraRight*ndc.x*cameraTan.x+cameraUp*ndc.y*cameraTan.y);
  color=vec4(skyColor(ray),1.0);
}`;

const stormPresentFragment = stormPrecision + stormAtmosphere + `
in vec2 ndc;
out vec4 color;
uniform sampler2D sceneColor;
uniform highp sampler2D sceneDepth;
uniform mat4 viewProjection;
uniform vec4 beamInfo;
uniform vec3 lamp;
uniform float beamAngle, beamOn, exposure;

vec2 shaftInterval(vec3 origin, vec3 ray, vec3 axis, float limit) {
  float along=dot(origin,axis), rate=dot(ray,axis);
  float first=.0, last=limit;
  if(abs(rate)<.00001){
    if(along<0.0 || along>260.0) return vec2(1,0);
  }else{
    float a=-along/rate, b=(260.0-along)/rate;
    first=max(first,min(a,b)); last=min(last,max(a,b));
  }
  vec3 radial=origin-axis*along, travel=ray-axis*rate;
  float spread=beamInfo.y*2.6, start=beamInfo.z*2.6;
  float width=start+spread*along;
  float a=dot(travel,travel)-spread*spread*rate*rate;
  float b=dot(radial,travel)-width*spread*rate;
  float c=dot(radial,radial)-width*width;
  if(abs(a)<.000013){
    if(abs(b)<.000014){ if(c>0.0) return vec2(1,0); }
    else if(b>0.0) last=min(last,-c/(2.0*b));
    else first=max(first,-c/(2.0*b));
  }else{
    float discriminant=b*b-a*c;
    if(discriminant<0.0){ if(a>0.0) return vec2(1,0); }
    else{
      float root=sqrt(discriminant);
      float s=(-b-root)/a, t=(-b+root)/a;
      if(a>0.0){ first=max(first,s); last=min(last,t); }
      else if(rate>0.0) first=max(first,s);
      else last=min(last,t);
    }
  }
  return vec2(first,last);
}

float shaft(vec3 ray,vec3 axis,float limit) {
  vec3 origin=eye-lamp;
  vec2 interval=shaftInterval(origin,ray,axis,limit);
  float span=interval.y-interval.x;
  if(span<=0.0) return 0.0;
  float light=0.0;
  for(int i=0;i<12;i++){
    float n=(float(i)+.5)/12.0;
    float t=interval.x+span*n;
    vec3 p=origin+t*ray;
    float along=max(0.0,dot(p,axis));
    vec3 side=p-axis*along;
    float width=beamInfo.z+along*beamInfo.y;
    float r2=dot(side,side)/(width*width);
    float veil=noise2((p.xz+lamp.xz)*.14-time*wind*.085+p.y*.086);
    float intensity=exp(-r2*1.64)*(.52+.74*veil)*(1.0-smoothstep(139.0,260.0,along));
    light+=intensity*exp(-along*.010-t*.0024)/(1.0+along*.066);
  }
  return light*span*.013*(.52+.60*storm);
}

void main() {
  vec2 uv=ndc*.5+.5;
  vec3 hdr=texture(sceneColor,uv).rgb;
  // The scene's WebGPU-style projection is remapped to GL clip space at the vertex.
  // Its window depth is therefore already in the projection's original 0..1 convention.
  if (beamOn>.5) {
    vec3 ray=normalize(cameraForward+cameraRight*ndc.x*cameraTan.x+cameraUp*ndc.y*cameraTan.y);
    float z=texture(sceneDepth,uv).r;
    vec4 origin=viewProjection*vec4(eye,1.0), direction=viewProjection*vec4(ray,0.0);
    float denom=z*direction.w-direction.z;
    float farT=abs(denom)>.000002 ? (origin.z-z*origin.w)/denom : 1400.0;
    if(farT<=0.0) farT=1400.0;
    vec2 directionXZ=vec2(cos(beamAngle),sin(beamAngle))*beamInfo.w;
    vec3 left=normalize(vec3(directionXZ.x,beamInfo.x,directionXZ.y));
    vec3 right=normalize(vec3(-directionXZ.x,beamInfo.x,-directionXZ.y));
    float glow=shaft(ray,left,farT)+shaft(ray,right,farT);
    hdr+=vec3(1.00,.64,.32)*min(glow,2.6);
  }
  vec3 x=max(hdr*exposure,vec3(0.0));
  vec3 mapped=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.0,1.0);
  vec3 screen=pow(mapped,vec3(.45455));
  color=vec4(clamp(screen+(hash(gl_FragCoord.xy)-.5)/255.0,0.0,1.0),1.0);
}`;

const stormEffectsVertex = stormPrecision + `
layout(location=0) in vec3 position;
uniform mat4 viewProjection;
uniform vec3 eye;
uniform vec2 wind;
uniform float time, storm;
uniform int effect, sprayCount;
uniform vec4 sprayEmitters[32];
out float fade;
out vec2 streakUV;
float hash(float n) { return fract(sin(n*91.788)*43758.5453); }
void main(){
  vec3 world = position;
  fade = 1.0;
  streakUV = vec2(0.0);
  if (effect == 1) {
    float id=float(gl_VertexID);
    vec4 emitter=sprayEmitters[gl_VertexID%sprayCount];
    vec3 seed=vec3(hash(id+4.0),hash(id+13.0),hash(id+61.0));
    float packet=fract(time*.62+seed.x+emitter.x*.074+emitter.y*.021);
    float surge=.38+.62*smoothstep(.30,.66,.5+.5*sin(time*.80+emitter.x*.43+emitter.y*.64));
    float life=mix(.29,.76,seed.y);
    vec2 travel=emitter.zw*(.7+seed.y*3.4)+wind*(.29+seed.z*2.28);
    travel+=vec2(-emitter.w,emitter.z)*(seed.x-.5)*2.7;
    float height=.16+packet*((3.7+6.2*seed.y)*surge-packet*4.4)*storm;
    world=vec3(emitter.x+packet*travel.x,height,emitter.y+packet*travel.y);
    float plume=(1.0-smoothstep(.1,life,packet))*smoothstep(.10,.73,storm);
    float distance=length(eye-world);
    fade=plume*surge*(.16+.84*seed.y)*(1.0-smoothstep(85.0,236.0,distance));
    gl_PointSize=clamp((260.0+420.0*seed.z)/max(distance,9.0),1.0,15.0);
  }
  if(effect == 2){
    float id=float(gl_VertexID / 6);
    int vertex=gl_VertexID % 6;
    float u=(vertex==1 || vertex==2 || vertex==4) ? 1.0 : 0.0;
    float v=(vertex==2 || vertex==4 || vertex==5) ? 1.0 : 0.0;
    streakUV=vec2(u,v);
    vec3 seed = vec3(hash(id+8.0),hash(id+37.0),hash(id+82.0));
    float fall = fract(seed.y-time*(.54+seed.x*.23)-eye.y/53.0);
    vec2 pos = fract(seed.xz+wind*time*.048-(fall+eye.y/53.0)*wind*.13-eye.xz/97.0);
    world = vec3(eye.x+(pos.x-.5)*97.0,eye.y+(fall-.5)*53.0,eye.z+(pos.y-.5)*97.0);
    vec3 flight=normalize(vec3(wind.x*.55,-1.0,wind.y*.55));
    float distance=length(eye-world);
    vec3 width=normalize(cross(eye-world+vec3(.001),flight))*min(.035+.019*distance,.072);
    world+=flight*(v-.5)*(.42+1.03*seed.z)*(.65+storm*.54)+width*(u-.5);
    fade=smoothstep(.06,.61,storm)*seed.z*smoothstep(.48,3.0,distance)*(1.0-smoothstep(23.0,59.0,distance));
  }
  vec4 clip=viewProjection*vec4(world,1.0);
  gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);
}`;

const stormEffectsFragment = stormPrecision + `
in float fade;
in vec2 streakUV;
uniform int effect;
uniform float flash;
out vec4 color;
void main(){
  if(effect==0) color=vec4(.75,.88,1.0,min(flash,1.0)*.98);
  if(effect==1){
    vec2 spot=gl_PointCoord-.5;
    float edge=1.0-smoothstep(.10,.50,length(spot));
    color=vec4(.33,.47,.55,edge*fade*.26);
  }
  if(effect==2) {
    float a=(1.0-smoothstep(.06,.50,abs(streakUV.x-.5)))*sin(streakUV.y*3.141593);
    color=vec4(.36,.51,.67,a*fade*.48);
  }
}`;

function stormGLProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      gl.deleteProgram(program);
      throw new Error(message || 'WebGL 2 shader compilation failed.');
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message || 'WebGL 2 program linking failed.');
  }
  return program;
}

class StormWebGL2 {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {alpha: false, antialias: true});
    if (!gl) throw new Error('Could not open a WebGL 2 graphics context.');
    this.gl = gl;
    this.canvas = canvas;
    this.resources = [];
    this.screen = this.keep('VertexArray', gl.createVertexArray());
    this.lineVao = this.keep('VertexArray', gl.createVertexArray());
    this.lines = this.keep('Buffer', gl.createBuffer());
    gl.bindVertexArray(this.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lines);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  }

  keep(type, object) {
    this.resources.push([type, object]);
    return object;
  }

  init() {
    const gl = this.gl;
    this.floatColor = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.sky = this.program(stormScreenVertex, stormSkyFragment);
    this.world = this.program(stormMeshVertex, stormMeshFragment);
    this.sea = this.program(stormSeaVertex, stormSeaFragment);
    this.effects = this.program(stormEffectsVertex, stormEffectsFragment);
    this.present = this.program(stormScreenVertex, stormPresentFragment);
    this.shadow = this.program(stormMeshVertex, stormPrecision + 'void main() {}');
    this.lightProjection = new Float32Array(16);
    this.shadowDepth = this.keep('Texture', this.depthTexture(1024, 1024, true));
    this.shadowBuffer = this.keep('Framebuffer', gl.createFramebuffer());
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadowDepth,0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('Could not create the WebGL 2 shadow map.');
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const vertices = [], indices = [], size = 156;
    function distance(i) {
      const u = (i / size) * 2 - 1;
      return Math.sign(u) * (Math.abs(u) * 79 + Math.abs(u) ** 5 * 3580);
    }
    const span = i => (distance(i+1)-distance(i-1))*.5;
    for (let y = 0; y <= size; y++) {
      for (let x = 0; x <= size; x++) {
        vertices.push(distance(x),distance(y),Math.max(span(x),span(y)));
        if (x < size && y < size) {
          const i = y * (size + 1) + x, below = i + size + 1;
          indices.push(i, below, i + 1, i + 1, below, below + 1);
        }
      }
    }
    this.ocean = this.geometry(new Float32Array(vertices), new Uint32Array(indices), [3]);
    gl.disable(gl.CULL_FACE);
  }

  program(vertex, fragment) {
    return { handle: this.keep('Program', stormGLProgram(this.gl, vertex, fragment)), uniforms: new Map() };
  }

  geometry(vertices, indices, attributes = [3, 3, 2, 4]) {
    const gl = this.gl;
    const vao = this.keep('VertexArray', gl.createVertexArray());
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.keep('Buffer', gl.createBuffer()));
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.keep('Buffer', gl.createBuffer()));
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    const stride = attributes.reduce((sum, n) => sum + n, 0) * 4;
    let offset = 0;
    attributes.forEach((components, index) => {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, components, gl.FLOAT, false, stride, offset);
      offset += components * 4;
    });
    return { vao, count: indices.length, type: indices instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT };
  }

  uniform(program, name, method, ...value) {
    if (!program.uniforms.has(name)) program.uniforms.set(name, this.gl.getUniformLocation(program.handle, name));
    this.gl[method](program.uniforms.get(name), ...value);
  }

  texture(internal, width, height, format, type, data, filter) {
    const gl=this.gl, texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,internal,width,height,0,format,type,data);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  }

  depthTexture(width,height,compare = false) {
    const gl=this.gl;
    const texture=this.texture(gl.DEPTH_COMPONENT24,width,height,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,compare ? gl.LINEAR : gl.NEAREST);
    if (compare) {
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
    }
    return texture;
  }

  setCoast(size, distanceAt) {
    const gl=this.gl;
    const distance=new Uint8Array(size*size);
    for(let i=0;i<distance.length;i++) distance[i]=Math.round(255*Math.min(1,Math.max(0,.5+distanceAt(i)/36)));
    this.coast=this.keep('Texture',this.texture(gl.R8,size,size,gl.RED,gl.UNSIGNED_BYTE,distance,gl.LINEAR));
  }

  makeTarget(width,height,hasFloat) {
    const gl=this.gl;
    const color=this.texture(hasFloat ? gl.RGBA16F : gl.RGBA8,width,height,gl.RGBA,
      hasFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,null,gl.LINEAR);
    const depth=this.depthTexture(width,height);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    const target={fbo,color,depth,width,height};
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE){
      this.dropTarget(target);
      if(hasFloat){
        this.floatColor=false;
        return this.makeTarget(width,height,false);
      }
      throw new Error('Could not create the WebGL 2 scene framebuffer.');
    }
    return target;
  }

  dropTarget(target) {
    if(!target) return;
    this.gl.deleteFramebuffer(target.fbo);
    this.gl.deleteTexture(target.color);
    this.gl.deleteTexture(target.depth);
  }

  targetSize(width,height) {
    if(this.scene?.width===width && this.scene.height===height) return;
    this.dropTarget(this.scene);
    this.dropTarget(this.reflection);
    this.scene=this.makeTarget(width,height,this.floatColor);
    this.reflection=this.makeTarget(Math.max(1,Math.ceil(width*.45)),Math.max(1,Math.ceil(height*.45)),false);
  }

  bindTexture(program,name,unit,texture) {
    this.gl.activeTexture(this.gl.TEXTURE0+unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D,texture);
    this.uniform(program,name,'uniform1i',unit);
  }

  draw(state, meshes) {
    const gl = this.gl;
    const common = (program) => {
      gl.useProgram(program.handle);
      for (const key of ['eye','cameraForward','cameraRight','cameraUp','moon','horizon','zenith','flashPos','lamp']) {
        this.uniform(program, key, 'uniform3fv', state[key]);
      }
      for (const key of ['cameraTan','wind','oceanCenter']) {
        this.uniform(program, key, 'uniform2fv', state[key]);
      }
      for (const key of ['time','storm','flash','fog','dusk','profile','beamAngle']) {
        this.uniform(program, key, 'uniform1f', state[key]);
      }
      this.uniform(program, 'viewProjection', 'uniformMatrix4fv', false, state.viewProjection);
      this.uniform(program, 'lightProjection', 'uniformMatrix4fv', false, this.lightProjection);
      this.uniform(program, 'beamInfo', 'uniform4fv', state.beamInfo);
      this.uniform(program, 'beamOn', 'uniform1f', Number(state.beamOn));
    };
    const drawGeometry = ({ vao, count, type }) => {
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, count, type, 0);
    };
    this.targetSize(this.canvas.width,this.canvas.height);
    if (!this.shadowReady) {
      // A stationary key light shades each submission's actual mesh.
      this.reflectionMeshes=meshes.filter(item=>!item.grass&&!item.glass);
      const [x,y,z]=state.moon;
      const flat=Math.hypot(x,z);
      const side=[z/flat,0,-x/flat], up=[-x*y/flat,flat,-y*z/flat];
      const [cx,cz]=state.towerAxis, cy=22;
      this.lightProjection.set([
        side[0]/57,up[0]/55,-x/106,0, 0,up[1]/55,-y/106,0, side[2]/57,up[2]/55,-z/106,0,
        -(side[0]*cx+side[2]*cz)/57,-(up[0]*cx+up[1]*cy+up[2]*cz)/55,(x*cx+y*cy+z*cz)/106,1,
      ]);
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadowBuffer);
      gl.viewport(0,0,1024,1024);
      gl.clearDepth(1);
      gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.shadow.handle);
      this.uniform(this.shadow,'lightProjection','uniformMatrix4fv',false,this.lightProjection);
      this.uniform(this.shadow,'layoutMode','uniform1i',state.layoutMode);
      this.uniform(this.shadow,'renderPass','uniform1i',1);
      for (const mesh of meshes.filter(item=>item.shadow)) {
        this.uniform(this.shadow,'model[0]','uniformMatrix4fv',false,mesh.model);
        drawGeometry(mesh.geometry);
      }
      this.shadowReady=true;
    }
    const drawWorld = (pass, selection) => {
      common(this.world);
      this.bindTexture(this.world,'shadowMap',0,this.shadowDepth);
      this.uniform(this.world, 'materials[0]', 'uniform4fv', state.materials);
      this.uniform(this.world, 'lightPosition[0]', 'uniform4fv', state.lightPosition);
      this.uniform(this.world, 'lightColor[0]', 'uniform4fv', state.lightColor);
      this.uniform(this.world, 'lightCount', 'uniform1i', state.lightCount);
      this.uniform(this.world, 'openingCount', 'uniform1i', state.openingCount || 0);
      if (state.openings) this.uniform(this.world, 'openings[0]', 'uniform4fv', state.openings);
      this.uniform(this.world, 'towerAxis', 'uniform2fv', state.towerAxis);
      this.uniform(this.world, 'layoutMode', 'uniform1i', state.layoutMode);
      this.uniform(this.world, 'renderPass', 'uniform1i', pass);
      this.uniform(this.world, 'blink', 'uniform1f', state.blink);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      for (const mesh of selection) {
        if(mesh.glass){
          gl.depthMask(false);
          gl.enable(gl.BLEND);
        }
        this.uniform(this.world,'model[0]','uniformMatrix4fv',false,mesh.model);
        this.uniform(this.world,'grass','uniform1i',mesh.grass ? 1 : 0);
        this.uniform(this.world,'glass','uniform1i',mesh.glass ? 1 : 0);
        drawGeometry(mesh.geometry);
      }
    };

    gl.clearDepth(state.reversed ? 0 : 1);
    gl.depthFunc(state.reversed ? gl.GEQUAL : gl.LEQUAL);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.reflection.fbo);
    gl.viewport(0,0,this.reflection.width,this.reflection.height);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    drawWorld(2,this.reflectionMeshes);

    gl.bindFramebuffer(gl.FRAMEBUFFER,this.scene.fbo);
    gl.viewport(0,0,this.scene.width,this.scene.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    common(this.sky);
    gl.bindVertexArray(this.screen);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    common(this.sea);
    this.bindTexture(this.sea,'shadowMap',0,this.shadowDepth);
    this.bindTexture(this.sea,'reflection',1,this.reflection.color);
    this.bindTexture(this.sea,'coast',2,this.coast);
    this.uniform(this.sea, 'waveA[0]', 'uniform4fv', state.waveA);
    this.uniform(this.sea, 'waveB[0]', 'uniform4fv', state.waveB);
    this.uniform(this.sea, 'waveCount', 'uniform1i', state.waveCount);
    this.uniform(this.sea, 'dampCove', 'uniform1f', state.dampCove);
    this.uniform(this.sea, 'waveGrouping', 'uniform1f', state.layoutMode);
    drawGeometry(this.ocean);

    drawWorld(0,meshes);

    gl.depthMask(false);
    gl.enable(gl.BLEND);
    common(this.effects);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    if (state.flash > .01 && state.bolt?.length) {
      this.uniform(this.effects, 'effect', 'uniform1i', 0);
      gl.bindVertexArray(this.lineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lines);
      if (this.lastBolt !== state.bolt) {
        gl.bufferData(gl.ARRAY_BUFFER, state.bolt, gl.DYNAMIC_DRAW);
        this.lastBolt = state.bolt;
      }
      gl.drawArrays(state.ribbon ? gl.TRIANGLES : gl.LINES, 0, state.bolt.length / 3);
    }
    gl.bindVertexArray(this.screen);
    if (state.storm > .12 && state.sprayCount) {
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      this.uniform(this.effects, 'effect', 'uniform1i', 1);
      this.uniform(this.effects, 'sprayCount', 'uniform1i', state.sprayCount);
      this.uniform(this.effects, 'sprayEmitters[0]', 'uniform4fv', state.sprayEmitters);
      gl.drawArrays(gl.POINTS, 0, 384 + (state.rainCount >> 2));
    }
    if (state.storm > .08) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.uniform(this.effects, 'effect', 'uniform1i', 2);
      gl.drawArrays(gl.TRIANGLES, 0, state.rainCount*6);
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    common(this.present);
    this.bindTexture(this.present,'sceneColor',3,this.scene.color);
    this.bindTexture(this.present,'sceneDepth',4,this.scene.depth);
    this.uniform(this.present,'exposure','uniform1f',state.exposure);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  dispose() {
    this.dropTarget(this.scene);
    this.dropTarget(this.reflection);
    for (const [type, object] of this.resources) this.gl['delete' + type](object);
    this.resources.length = 0;
  }
}

function stormLightArrays(lights, positions, colors) {
  const n = Math.min(lights.length, 12);
  for (let i = 0; i < n; i++) {
    const { p, r, c, power } = lights[i], at = i * 4;
    positions.set(p, at);
    positions[at + 3] = r;
    colors[at] = c[0] * power;
    colors[at + 1] = c[1] * power;
    colors[at + 2] = c[2] * power;
  }
  return n;
}

function stormModelArray() {
  const matrices = new Float32Array(64);
  for (let offset = 0; offset < 64; offset += 16) {
    for (let i = 0; i < 16; i += 5) matrices[offset + i] = 1;
  }
  return matrices;
}

function stormWaveHeight(point, time, waveA, waveB, count) {
  let y = 0;
  for (let i = 0; i < 4 * count; i += 4) {
    const kx=waveA[i], kz=waveA[i+1], omega=waveA[i+2], amp=waveA[i+3];
    const phase=waveB[i+3];
    const group=(kx*.069-kz*.053)*point[0]+(kx*.053+kz*.069)*point[1]-omega*time*.15+phase*1.84;
    y+=amp*(.94+.28*Math.cos(group))*Math.sin(kx*point[0]+kz*point[1]-omega*time+phase+.46*Math.sin(group));
  }
  return y;
}
