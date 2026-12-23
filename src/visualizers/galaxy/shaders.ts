// All layers share one deformation field so the dust lanes follow their stars.
const common = /* glsl */ `
uniform vec4 uAudio;
uniform vec4 uStyle; // motion amplitude, radial extent, core, nebula
uniform vec2 uExtras;
uniform vec4 uClock; // time, rotation, drawing buffer height, population fraction
uniform vec2 uWaves[3];
uniform vec3 uInner, uOuter, uGas, uCore;
uniform float uRadius;
#define bass uAudio.x
#define midBand uAudio.y
#define highBand uAudio.z
#define energy uAudio.w
#define time uClock.x

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c,s,-s,c);
}
float ripple(float r) {
  float wave = 0.;
  for(int i=0; i<3; i++){
    float d = (r - uWaves[i].x) / (0.24 + 0.055*r);
    wave += uWaves[i].y * exp(-d*d);
  }
  return wave;
}
vec3 flow(vec3 p, float r, float wave) {
  float eddy = sin(1.8*r - time*0.83 + p.z*0.4) * cos(p.x*1.3 + time*0.5);
  float twist = uClock.y + 0.22*sin(time*0.27-r*0.55)/(1.+r*0.25);
  twist += midBand * (0.19*sin(r*1.55-time) + 0.06*eddy);
  p.xz = turn(mix(uClock.y,twist,uStyle.x)) * p.xz;
  p.xz *= uStyle.y * (1. + uStyle.x * (bass * (0.067 + 0.16*exp(-r)) + wave * 0.062));
  p.y += uStyle.x*(eddy * (0.038 + midBand*0.31) + wave*0.28);
  return p;
}
`

export const starVertex = common + /* glsl */ `
attribute vec3 traits;
varying vec3 vLight;
varying float vFlare;
void main() {
  float seed = traits.x;
  float rarity = pow(traits.y, 8.);
  float flash = pow(0.5+0.5*sin(time*(0.9+seed*2.7)+traits.z*107.), 8.);
  float sparks = highBand * flash;
  vec3 p = position;
  float r = length(p.xz);
  float wave = ripple(r);
  #ifdef FIELD
    vec3 tint = mix(uOuter, vec3(1.,0.93,1.), seed);
    float power = (0.26 + 1.45*rarity) * (0.75+0.42*flash+5.*sparks);
    float size = 1.8 + 3.7*rarity;
    vFlare = smoothstep(0.979,1.,traits.y);
  #else
    p = flow(p,r,wave);
    p.y *= 1. + 0.45*bass;
    p.y += uStyle.x * (0.36*midBand + 0.15*sparks) * (seed-0.5)*sin(time*2. + traits.z*31.);
    vec3 tint = mix(uInner,uOuter,smoothstep(1.2,6.9,r));
    tint = mix(tint,uGas,0.7*smoothstep(0.76,1.,seed));
    tint = mix(tint,uCore,0.74*rarity + 0.2*exp(-r*r));
    float fade = 1.-smoothstep(5.6,uRadius+0.4,r);
    float power = (0.048+0.32*seed*seed + 1.1*rarity) * fade;
    power *= (0.86 + 0.25*flash + sparks*6. + highBand*0.32 + energy*0.48 + wave*2.3);
    power *= 1. - 0.74*exp(-r*r*1.5);
    float size = 1.35 + 1.95*rarity + 0.43*seed;
    vFlare = smoothstep(0.998,1.,traits.y);
  #endif
  vec4 view = modelViewMatrix * vec4(p,1.);
  float depth = max(0.1,-view.z);
  #ifdef FIELD
    float scale = clamp(35./depth,0.6,2.4);
    power *= smoothstep(1.8,8.,depth);
  #else
    float scale = clamp(13./depth,0.56,2.8);
  #endif
  float diameter = size * scale * (1.+0.36*sparks) * pow(uClock.z/850.,0.75);
  float pixel = max(1.35,diameter);
  gl_PointSize = pixel * (1.+vFlare*3.);
  gl_Position = projectionMatrix * view;
  vLight = uExtras.x * tint * power * min(1.,diameter/pixel) / pow(uClock.w,0.68);
}
`

export const starFragment = /* glsl */ `
varying vec3 vLight;
varying float vFlare;
void main() {
  vec2 uv = gl_PointCoord*2.-1.;
  float d = dot(uv,uv);
  float light = exp(-d * (4. + 42.*vFlare));
  if(vFlare>0.) {
    vec2 axes = abs(uv);
    light += vFlare * (0.28*exp(-d*4.) + 0.48*exp(-min(axes.x,axes.y)*55.-d*3.));
  }
  gl_FragColor = vec4(vLight * light,1.);
}
`

export const nebulaVertex = common + /* glsl */ `
uniform float uLayer;
uniform vec3 uSpiral;
varying vec2 vDisk;
varying vec4 vFlow;
void main() {
  vDisk = position.xy;
  float r = length(vDisk);
  // The slow spiral warp and wave envelope are smooth across each grid cell.
  // Interpolate them, leaving the high-frequency gas detail per fragment.
  float spiral = uSpiral.z-uSpiral.x*log((r+uSpiral.y)/(uRadius*0.75+uSpiral.y));
  float wave = ripple(r);
  vFlow = vec4(turn(-spiral*0.32)*vDisk,spiral,wave);
  float fold = 0.062*sin(1.7*position.x+position.y*1.2)+0.045*sin(2.7*position.y);
  vec3 p = vec3(position.x, fold + uLayer*(0.15+0.041*r), position.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(flow(p,r,wave),1.);
}
`

export const nebulaFragment = common + /* glsl */ `
uniform sampler2D uNoise;
uniform float uLayer;
varying vec2 vDisk;
varying vec4 vFlow;
vec2 noise(vec2 p) { return texture2D(uNoise,p).rg-0.5; }
float clouds(vec2 p) {
  mat2 m = mat2(1.64,1.24,-1.24,1.64);
  float f = 0.;
  float weight = 1.;
  for (int i=0; i<OCTAVES; i++) {
    f += weight * noise(p).x;
    p = m*p + 0.174;
    weight *= 0.61;
  }
  return f;
}
void main() {
  float r = length(vDisk);
  if (r > uRadius*1.15) discard;
  float edge = 1.-smoothstep(uRadius*0.57,uRadius*1.15,r);
  float theta = atan(vDisk.y,vDisk.x);
  vec2 p = vFlow.xy;
  vec2 q = p*0.016 + 0.13*uLayer;
  q += 0.005*noise(q*0.62+time*0.00014) + 0.0032*noise(q*2.3);
  float f = clouds(q);
  float veins = clouds(vDisk*0.018+q*0.24+0.0045*f+0.19);
  float a = theta-vFlow.z + 0.39*f + 0.12*veins;
  float mainArm = exp(-6.5*pow(abs(sin(a)),2.));
  float fork = exp(-11.*pow(abs(sin(a-0.74-0.25*sin(r+theta))),2.));
  float arms = (0.046+mainArm+0.52*fork) * edge;
  float gas = pow(max(0.,0.55+f*0.98+0.26*veins),2.);
  float dust = smoothstep(-0.37,0.27,veins+0.08*f);
  float ring = vFlow.w;
  vec3 color = mix(uInner,uOuter,smoothstep(1.,6.8,r+1.2*f));
  color = mix(color,uGas,smoothstep(0.09,0.69,noise(p*0.004).y + 0.28*veins + 0.25*sin(a+0.5*r)));
  color = mix(color,uCore,0.44*exp(-r*r*0.58));
  float light = arms * gas * (0.09+0.91*dust) * (1.+energy*0.6+ring*2.);
  light *= (0.28+0.72*smoothstep(0.,1.7,r));
  light += edge * (0.002 + 0.038*gas);
  float weight = uLayer==0. ? 0.93 : 0.28;
  gl_FragColor = vec4(color * light * weight * uStyle.w,1.);
}
`

export const coreVertex = common + /* glsl */ `
varying vec2 vCoord;
varying vec3 vBulge;
void main() {
  vCoord = position.xy;
  // Project a flattened Gaussian stellar bulge onto the camera plane.
  // The integrated path length increases as the disk turns edge-on.
  vec3 axis = modelViewMatrix[1].xyz;
  vec2 normal = normalize(axis.xy);
  float thickness = 0.32;
  float width = sqrt(mix(thickness*thickness,1.,axis.z*axis.z));
  vBulge = vec3(dot(position.xy,vec2(normal.y,-normal.x)),
                dot(position.xy,normal)/width,thickness/width);
  vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
  center.xy += vCoord * (1.+0.49*bass*bass);
  gl_Position = projectionMatrix * center;
}
`

export const coreFragment = common + /* glsl */ `
varying vec2 vCoord;
varying vec3 vBulge;
void main() {
  vec2 p = vCoord;
  float d = length(p);
  float shell = exp(-d*2.15) * (1.-smoothstep(2.2,3.6,d));
  float light = exp(-d*d*14.) * 2.2 + 3.*exp(-d*14.);
  float streak = exp(-abs(p.y)*124.-abs(p.x)*1.14);
  vec3 col = uCore * light + mix(uGas,uInner,0.56)*shell*0.94;
  col += uCore*streak*(1.12+1.9*bass);
  float bulge = exp(-dot(vBulge.xy,vBulge.xy)*3.4) * vBulge.z;
  col += mix(uInner,uCore,0.68)*bulge;
  col += uOuter*exp(-abs(p.y)*19.-abs(p.x)*1.08)*0.33;
  gl_FragColor = vec4(col*uStyle.z*(1.+1.05*bass+0.24*energy),1.);
}
`
