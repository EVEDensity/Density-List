/* Shared source for the self-contained WebGL 2 blocks in the two Storm Lighthouse submissions. */
const stormScreenVertex = `#version 300 es
out vec2 ndc;
void main() {
  ndc = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`;

const stormAtmosphere = `
uniform vec3 eye, cameraForward, cameraRight, cameraUp, moon, horizon, zenith, flashPos, shore;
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
  float warm = pow(max(dot(normalize(ray.xz + 0.00001), normalize(moon.xz)), 0.0), 3.0);
  float glow = pow(max(dot(ray, normalize(flashPos - eye)), 0.0), 5.0);
  return horizon + vec3(.17,.075,.032) * warm * dusk + vec3(.15,.22,.33) * flash * (.18 + .82 * glow);
}
vec3 skyColor(vec3 ray) {
  float elev = max(ray.y, 0.0);
  vec3 fogColor = mist(ray);
  vec3 base = mix(fogColor, zenith, pow(elev, .48));
  float moonAlignment = max(dot(ray, moon), 0.0);
  vec3 moonLight = vec3(.58,.68,.9) *
    (pow(moonAlignment, 22.0) * .3 + smoothstep(.99931,.99965,moonAlignment) * .72);
  base += moonLight * (1.0 - storm * .74);
  vec2 p = ray.xz / (elev + .16) * mix(.93, .62, profile) - time * wind * .008;
  float shape = clouds(p);
  float detail = clouds(p * 1.9 + vec2(shape * .7, -shape * .8));
  float cover = smoothstep(mix(.57,.28,storm), mix(.79,.58,storm), shape * .65 + detail * .35);
  float silver = max(clouds(p + moon.xz * .24) - shape, 0.0);
  float billow = .21 + silver * 1.8 + detail * .24;
  vec3 cloud = mix(zenith * .66, fogColor * 1.45, billow);
  cloud += vec3(.23,.31,.47) * flash * (.15 + .85 * pow(max(dot(ray,normalize(flashPos-eye)),0.0),6.0));
  return mix(fogColor, mix(base, cloud, cover), smoothstep(-.035,.13,ray.y));
}
vec3 aerial(vec3 color, vec3 position) {
  vec3 ray = position - eye;
  float haze = 1.0 - exp(-length(ray) * fog * (0.68 + 0.6 * exp(-max(position.y,0.0)*.07)));
  return mix(color, mist(normalize(ray)), min(haze,.99));
}
`;

const stormWave = `
const int MAX_WAVES = 24;
uniform vec4 waveA[MAX_WAVES], waveB[MAX_WAVES];
uniform int waveCount;
uniform float dampCove, time;
vec3 waveSurface(vec2 p, out vec2 slope) {
  vec3 d = vec3(0.0);
  slope = vec2(0.0);
  vec2 cove = max(abs(p - vec2(12.0,18.0)) - vec2(3.5,7.5),0.0);
  float scale = 1.0 - dampCove * (1.0-smoothstep(0.0,9.0,length(cove)));
  for (int i = 0; i < MAX_WAVES; i++) {
    if (i >= waveCount) break;
    vec4 w = waveA[i], v = waveB[i];
    float theta = dot(w.xy,p) - w.z * time + v.w;
    float a = w.w * scale, c = cos(theta);
    d += vec3(v.x * v.z * c, sin(theta), v.y * v.z * c) * a;
    slope += w.xy * a * c;
  }
  return d;
}
`;

const stormMeshVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texCoord;
layout(location=3) in vec4 meta;
uniform mat4 viewProjection, model[4];
uniform float time, storm;
uniform vec2 wind;
uniform int layoutMode, grass;
out vec3 world, surfaceNormal;
out vec2 tex;
out float ambient;
flat out int material, part;
void main() {
  int objectId = layoutMode == 1 ? clamp(int(meta.z + .5),0,3) : 0;
  material = int((layoutMode == 1 ? meta.x : meta.w) + .5);
  part = layoutMode == 1 ? int(meta.w + .5) : 0;
  ambient = layoutMode == 1 ? meta.y : meta.x;
  world = (model[objectId] * vec4(position,1.0)).xyz;
  if (grass == 1) world.xz += wind * sin(time*3.5 + position.x*1.6+position.z) * .22 * storm * texCoord.y;
  surfaceNormal = mat3(model[objectId]) * normal;
  tex = texCoord;
  vec4 clip = viewProjection * vec4(world,1.0);
  gl_Position = vec4(clip.xy, 2.0*clip.z-clip.w, clip.w);
}`;

const stormPrecision = '#version 300 es\nprecision highp float;\nprecision highp int;\n';

const stormMeshFragment = stormPrecision + stormAtmosphere + `
in vec3 world, surfaceNormal;
in vec2 tex;
in float ambient;
flat in int material, part;
uniform vec4 materials[24], lightPosition[12], lightColor[12];
uniform vec4 openings[24];
uniform vec2 towerAxis;
uniform int lightCount, openingCount, layoutMode, glass, grass;
uniform float beamOn, blink;
out vec4 color;
void main(){
  vec4 surface = materials[clamp(material,0,23)];
  vec3 normal = normalize(surfaceNormal);
  vec3 viewDir = normalize(eye-world);
  vec3 base = surface.rgb;
  if (layoutMode == 1 && material == 1) {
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
    float band = step(21.0,world.y)*(1.0-mod(floor((world.y-21.0)/4.6),2.0));
    base = mix(base,vec3(.57,.14,.11),band);
  }
  if(grass == 1) base = vec3(.19,.23,.11);
  float chips = hash(floor(world.xz * 8.0) + floor(world.y * 8.0));
  float flecks = noise2(vec2(world.x+.76*world.z,world.y) * 2.4);
  base *= .77 + .2*flecks + .11*chips;
  float diffuse = .47 + .48*max(dot(normal,moon),0.0) + .15*max(normal.y,0.0);
  vec3 lighting = vec3(.91, .95, 1.10) * (diffuse + .17*flash) * mix(.64,1.0,ambient);
  for(int i=0;i<12;i++){
    if(i>=lightCount)break;
    vec3 delta = lightPosition[i].xyz-world;
    float radius = lightPosition[i].w;
    float gain = max(1.0-length(delta)/radius,0.0);
    lighting += lightColor[i].rgb * gain * gain *
      (.12+.88*max(dot(normal,normalize(delta+vec3(.001))),0.0));
  }
  float rim = pow(1.0-abs(dot(normal,viewDir)),3.0);
  float emission = surface.a;
  if (material == (layoutMode == 1 ? 17 : 16)) emission *= blink;
  if (material == (layoutMode == 1 ? 8 : 15)) emission *= .14+.86*beamOn;
  vec3 picture = base * lighting + base * emission;
  if(glass == 1) picture = mix(picture,skyColor(reflect(-viewDir,normal)),.16+.52*rim);
  color = vec4(aerial(picture,world),glass == 1 ? .12 + .4*rim : 1.0);
}`;

const stormSeaVertex = stormPrecision + stormWave + `
layout(location=0) in vec2 position;
uniform mat4 viewProjection;
uniform vec2 oceanCenter;
out vec3 world;
out vec2 waveSlope;
void main(){
  vec2 point = position + oceanCenter;
  world = vec3(point.x,0.0,point.y) + waveSurface(point,waveSlope);
  vec4 clip=viewProjection*vec4(world,1.0);
  gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);
}`;

const stormSeaFragment = stormPrecision + stormAtmosphere + `
in vec3 world;
in vec2 waveSlope;
out vec4 color;
void main(){
  vec2 p = world.xz;
  float ripples = mix(.028,.085,storm);
  vec2 rip = vec2(cos(dot(p,vec2(1.8,3.1))-time*2.7),sin(dot(p,vec2(3.2,-1.7))+time*2.9))*ripples;
  vec3 normal = normalize(vec3(-waveSlope.x+rip.x,1.0,-waveSlope.y+rip.y));
  vec3 viewDir = normalize(eye-world);
  vec3 reflected = reflect(-viewDir,normal);
  float fresnel = .06 + .82*pow(1.0-max(dot(normal,viewDir),0.0),3.0);
  vec3 deep = mix(vec3(.045,.16,.19),vec3(.055,.108,.135),storm) * mix(1.0,.85,profile);
  vec3 picture = mix(deep, skyColor(reflected), fresnel);
  picture += vec3(.25,.31,.4) * pow(max(dot(reflected,moon),0.0),18.0) * (.23+.48*dusk);
  float shoreDistance = abs(length(p-shore.xy) - (shore.z + 5.5*(noise2(p*.083)-.5)));
  float foamNoise = noise2(p*.73+wind*time*.24);
  float breaking = smoothstep(.08,1.4,world.y)*smoothstep(.26,.52,length(waveSlope));
  float wash = 1.0-smoothstep(.8,5.5,shoreDistance);
  float foam = smoothstep(.47,.82,foamNoise + wash*.32 + breaking*.28) * (.38 + .48*storm);
  foam *= 1.0-smoothstep(95.0,750.0,length(eye.xz-p));
  picture = mix(picture,vec3(.54,.64,.66),foam);
  color = vec4(aerial(picture,world),1.0);
}`;

const stormSkyFragment = stormPrecision + stormAtmosphere + `
in vec2 ndc;
out vec4 color;
void main(){
  vec3 ray=normalize(cameraForward+cameraRight*ndc.x*cameraTan.x+cameraUp*ndc.y*cameraTan.y);
  color=vec4(skyColor(ray),1.0);
}`;

const stormEffectsVertex = stormPrecision + `
layout(location=0) in vec3 position;
uniform mat4 viewProjection;
uniform vec3 eye, lamp;
uniform vec2 wind;
uniform float time, storm, beamAngle;
uniform int effect;
out float fade;
out float beamCross;
out float beamTravel;
float hash(float n) { return fract(sin(n*91.788)*43758.5453); }
void main(){
  vec3 world = position;
  fade = 1.0;
  beamCross = 0.0;
  beamTravel = 0.0;
  if(effect == 1){
    int i = gl_VertexID;
    int j = i % 3;
    vec3 ray = normalize(vec3(cos(beamAngle),-.025,sin(beamAngle))) * (i < 6 ? 1.0 : -1.0);
    vec3 across=cross(ray,eye-lamp);
    across=normalize(length(across) < .01 ? cross(ray,vec3(0,1,0)) : across);
    world=lamp+ray*.65;
    if(j!=0){
      beamCross=j==1 ? 0.0 : (i % 6 < 3 ? -1.0 : 1.0);
      beamTravel=1.0;
      world+=ray*225.0+across*beamCross*17.0;
    }
  }
  if(effect == 2){
    float id=float(gl_VertexID);
    vec3 seed = vec3(hash(id+8.0),hash(id+37.0),hash(id+82.0));
    vec2 man = floor(eye.xz / 38.0) * 38.0;
    float fall = fract(seed.y - time * (.72 + seed.x*.18));
    vec2 pos = fract(seed.xz+wind*time*.068+fall*wind*.095);
    world = vec3(man.x+(pos.x-.5)*114.0,eye.y+(fall-.5)*62.0,man.y+(pos.y-.5)*114.0);
    fade = smoothstep(.06,.49,storm) * seed.z;
    gl_PointSize=clamp(16.0/max(length(eye-world)*.2,1.0),3.0,12.0);
  }
  vec4 clip=viewProjection*vec4(world,1.0);
  gl_Position=vec4(clip.xy,2.0*clip.z-clip.w,clip.w);
}`;

const stormEffectsFragment = stormPrecision + `
in float fade;
in float beamCross;
in float beamTravel;
uniform int effect;
uniform float flash, storm;
out vec4 color;
void main(){
  if(effect==0) color=vec4(.75,.88,1.0,min(flash,1.0)*.98);
  if(effect==1){
    float radial=abs(beamCross)/max(beamTravel,.0001);
    float edge=1.0-smoothstep(.23,.98,radial);
    float reach=(1.0-smoothstep(.62,1.0,beamTravel))/(1.0+beamTravel*3.5);
    color=vec4(.98,.81,.49,edge*reach*(.046+.052*storm));
  }
  if(effect==2) {
    vec2 s=gl_PointCoord-vec2(.5);
    float a=(1.0-smoothstep(.07,.27,abs(s.x-s.y*.28)))*(1.0-smoothstep(.28,.5,abs(s.y)));
    color=vec4(.61,.74,.85,a * fade * .40);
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
    this.sky = this.program(stormScreenVertex, stormSkyFragment);
    this.world = this.program(stormMeshVertex, stormMeshFragment);
    this.sea = this.program(stormSeaVertex, stormSeaFragment);
    this.effects = this.program(stormEffectsVertex, stormEffectsFragment);
    const vertices = [], indices = [], size = 96;
    function distance(i) {
      const u = (i / size) * 2 - 1;
      return Math.sign(u) * (Math.abs(u) * 120 + Math.abs(u) ** 4 * 3500);
    }
    for (let y = 0; y <= size; y++) {
      for (let x = 0; x <= size; x++) {
        vertices.push(distance(x), distance(y));
        if (x < size && y < size) {
          const i = y * (size + 1) + x, below = i + size + 1;
          indices.push(i, below, i + 1, i + 1, below, below + 1);
        }
      }
    }
    this.ocean = this.geometry(new Float32Array(vertices), new Uint32Array(indices), [2]);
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

  draw(state, meshes) {
    const gl = this.gl;
    const common = (program) => {
      gl.useProgram(program.handle);
      for (const key of ['eye','cameraForward','cameraRight','cameraUp','moon','horizon','zenith','flashPos','shore','lamp']) {
        this.uniform(program, key, 'uniform3fv', state[key]);
      }
      for (const key of ['cameraTan','wind','oceanCenter']) {
        this.uniform(program, key, 'uniform2fv', state[key]);
      }
      for (const key of ['time','storm','flash','fog','dusk','profile','beamAngle']) {
        this.uniform(program, key, 'uniform1f', state[key]);
      }
      this.uniform(program, 'viewProjection', 'uniformMatrix4fv', false, state.viewProjection);
    };
    const drawGeometry = ({ vao, count, type }) => {
      gl.bindVertexArray(vao);
      gl.drawElements(gl.TRIANGLES, count, type, 0);
    };
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearDepth(state.reversed ? 0 : 1);
    gl.depthFunc(state.reversed ? gl.GEQUAL : gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    common(this.sky);
    gl.bindVertexArray(this.screen);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    common(this.sea);
    this.uniform(this.sea, 'waveA[0]', 'uniform4fv', state.waveA);
    this.uniform(this.sea, 'waveB[0]', 'uniform4fv', state.waveB);
    this.uniform(this.sea, 'waveCount', 'uniform1i', state.waveCount);
    this.uniform(this.sea, 'dampCove', 'uniform1f', state.dampCove);
    drawGeometry(this.ocean);

    common(this.world);
    this.uniform(this.world, 'materials[0]', 'uniform4fv', state.materials);
    this.uniform(this.world, 'lightPosition[0]', 'uniform4fv', state.lightPosition);
    this.uniform(this.world, 'lightColor[0]', 'uniform4fv', state.lightColor);
    this.uniform(this.world, 'lightCount', 'uniform1i', state.lightCount);
    this.uniform(this.world, 'openingCount', 'uniform1i', state.openingCount || 0);
    if (state.openings) {
      this.uniform(this.world, 'openings[0]', 'uniform4fv', state.openings);
      this.uniform(this.world, 'towerAxis', 'uniform2fv', state.towerAxis);
    }
    this.uniform(this.world, 'layoutMode', 'uniform1i', state.layoutMode);
    this.uniform(this.world, 'beamOn', 'uniform1f', Number(state.beamOn));
    this.uniform(this.world, 'blink', 'uniform1f', state.blink);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const mesh of meshes) {
      if (mesh.glass) {
        gl.depthMask(false);
        gl.enable(gl.BLEND);
      }
      this.uniform(this.world, 'model[0]', 'uniformMatrix4fv', false, mesh.model);
      this.uniform(this.world, 'grass', 'uniform1i', mesh.grass ? 1 : 0);
      this.uniform(this.world, 'glass', 'uniform1i', mesh.glass ? 1 : 0);
      drawGeometry(mesh.geometry);
    }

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
    if (state.beamOn) {
      this.uniform(this.effects, 'effect', 'uniform1i', 1);
      gl.drawArrays(gl.TRIANGLES, 0, 12);
    }
    if (state.storm > .08) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.uniform(this.effects, 'effect', 'uniform1i', 2);
      gl.drawArrays(gl.POINTS, 0, state.rainCount);
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
  }

  dispose() {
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
    y += waveA[i + 3] * Math.sin(waveA[i] * point[0] + waveA[i + 1] * point[1] - waveA[i + 2] * time + waveB[i + 3]);
  }
  return y;
}
