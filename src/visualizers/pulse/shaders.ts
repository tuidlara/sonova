import { pulse } from './config'

const common = /* glsl */ `
uniform vec4 uAudio;
uniform vec4 uStyle; // movement amplitude, reach, waves, filaments
uniform vec3 uExtras; // particle light, core light, integrated rotation
uniform vec3 uClock; // time, impulse, drawing buffer height
uniform vec3 uPink, uViolet, uPearl, uCoral;
#define bass uAudio.x
#define mids uAudio.y
#define highs uAudio.z
#define energy uAudio.w
#define t uClock.x
#define hit uClock.y
const float tau = 6.2831853;
const float sectors = ${pulse.geometry.sectors}.;
const float threads = ${pulse.geometry.threads}.;
vec3 radial(float a) { return vec3(cos(a),0.,sin(a)); }
float glint(float phase) {
  return pow(0.5 + 0.5*cos(phase + t*2.4), 12.);
}
`

// Both the rigid facets and the flexible string fans use the same anchors.
const lattice = common + /* glsl */ `
vec3 anchor(float i, float side, float layer, vec3 p) {
  float a = tau*i/sectors;
  if (layer > .5) a = 2.*a + .23;
  float fold = sin(3.*a + t*.34) * (.16 + .46*mids)
             + cos(5.*a - t*.53) * (.08 + .23*mids);
  fold *= uStyle.x;
  float twist = side*(.28 + uStyle.x*(.18*sin(t*.27) + .64*mids));
  a += twist * (1.-2.*layer) + uExtras.z*.043;
  float reach = uStyle.y*(1. + uStyle.x*(.23*bass + .31*hit));
  vec3 root = radial(a-.28*side)*(.49+.34*hit) + vec3(0.,side*.23,0.);
  vec3 tip = radial(a + side*fold*.24) * mix(2.55+fold, .95+fold*.65, layer);
  tip.y = side*mix(.88-fold+.26*sin(t*.37), 2.26+fold, layer);
  tip *= reach + .025*highs*sin(i*13.+t*5.);
  vec3 hinge = mix(root,tip,.42) + radial(a-side*.86)*(.52+.21*mids);
  hinge.y += side*(.42-.8*layer);
  return mix(hinge, p.y>0. ? tip : root, abs(p.y))
       + radial(a+1.57)*p.x*mix(.36,.23,layer)
       + (radial(a)*.16 + vec3(0.,-.21*side,0.))*p.z;
}
`

export const facetVertex = lattice + /* glsl */ `
varying vec3 vView, vBary, vLocal;
varying float vIndex;
void main() {
  float id = float(gl_InstanceID);
  float side = id < sectors*2. ? floor(id/sectors)*2.-1. : step(sectors*2.5,id)*2.-1.;
  vec3 p = anchor(mod(id,sectors), side, floor(id/(2.*sectors)), position);
  if (id == sectors*3.) {
    p = position*vec3(.42,1.05,.42)*(1.+.33*bass+.38*hit);
    float a = t*.29;
    p.xz = mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  }
  vIndex = id;
  vBary = abs(position);
  vLocal = position;
  vec4 view = modelViewMatrix*vec4(p,1.);
  vView = view.xyz;
  gl_Position = projectionMatrix*view;
}
`

export const facetFragment = common + /* glsl */ `
varying vec3 vView, vBary, vLocal;
varying float vIndex;
void main() {
  vec3 n = normalize(cross(dFdx(vView),dFdy(vView)));
  vec3 eye = normalize(-vView);
  vec3 r = reflect(-eye,n);
  vec3 dist = vBary / max(fwidth(vBary),vec3(.00001));
  float edge = min(dist.x,min(dist.y,dist.z));
  float tip = max(vLocal.y,0.);
  float gleam = glint(vIndex*4. + vLocal.y*2.);
  float strip = abs(r.y + .38*r.x - .14);
  vec3 dye = mix(uViolet,uPink,smoothstep(-.6,.9,r.x+.42*vLocal.y));
  vec3 light = dye*(.012+.26*pow(max(0.,1.-abs(dot(n,eye))),3.)+.23*exp(-strip*9.));
  light += (.28*uPearl+.42*dye)*exp(-strip*34.);
  light += uPink*pow(max(-vLocal.y,0.),3.)*(1.8+bass);
  // Inset etching on the long faces.
  float trace = abs(vBary.x-.09);
  float stripe = abs(fract(vBary.y*18.)-.5);
  float tick = (1.-smoothstep(.03,.14,stripe))*smoothstep(.12,.28,tip);
  light += (dye*.26+uCoral*tick)*(1.-smoothstep(.0,max(.001,fwidth(trace)*1.55),trace));
  light += uCoral*(.28+.85*hit)*pow(tip,6.);
  vec3 rim = mix(dye,uCoral,.95*tip);
  light += (rim+.14*uPearl)*(.46+tip+gleam*(.72+highs*3.))
         * (exp(-edge*1.4)+.12*exp(-edge*.25));
  if (vIndex > sectors*3.-.5) {
    light = mix(uPearl*1.24,uPink*1.32,smoothstep(.0,.6,abs(vLocal.y)))*(.66+.55*bass+.52*r.x);
    light += uPearl*exp(-edge);
    light *= uExtras.y;
  }
  gl_FragColor = vec4(light*(.84+.58*energy),1.);
}
`

const paths = lattice + /* glsl */ `
uniform vec2 uWaves[${pulse.waves.count}];
varying vec3 vLight;
varying float vAcross, vMark;
vec3 path(float u, float id, out vec3 light, out float width) {
  width = 1.;
  #ifdef FAN
    float k = mod(id,threads)/max(1.,threads-1.);
    float i = floor(id/threads);
    vec3 a = anchor(i,1.,0.,vec3(0.,1.,0.));
    vec3 b = anchor(mod(i+2.,sectors),-1.,0.,vec3(0.,1.,0.));
    vec3 bow = radial(i*tau/sectors + .52 + uExtras.z*.043 + (k-.5)*(.55+mids));
    float arc = 4.*u*(1.-u);
    light = mix(uViolet,uPink,k)*(.065+.18*energy+.35*glint(u*7.-i+k));
    if (k == 0. || k == 1.) light += .32*uCoral;
    light *= uStyle.w;
    return mix(a,b,u)+arc*bow*(.72+.5*k+.5*mids+.24*sin(t*.42+i));
  #elif defined(WAVE)
    vec2 wave = uWaves[int(id)/3];
    float band = mod(id,3.)-1.;
    float angle = tau*u;
    float age = wave.x;
    float radius = .48+age*7.8;
    float amp = uStyle.z*wave.y*smoothstep(0.,.06,age+.012)*(1.-smoothstep(.28,1.,age));
    light = mix(uCoral,uPink,age)*amp*(1.3-.91*abs(band));
    width = 1.45+age*1.5;
    return radius*(radial(angle)+vec3(0.,.26*band+.085*sin(angle*6.+age*4.),0.));
  #else
    float angle = tau*u;
    float ring = floor(id/3.);
    float offset = mod(id,3.);
    float side = ring - 1.;
    float a = angle+t*.08*side;
    float radius = mix(3.48,1.34,abs(side))+.048*offset;
    float height = side*(1.92+.18*sin(.38*t)+.44*hit);
    height += (.14+.24*mids)*sin(3.*a+t*.26)*(.4+.6*abs(side));
    vec3 p = radial(a)*radius*(1.+.07*bass+.18*hit);
    p.y = height + .19*side*p.x;
    float beam = .5+.5*sin(5.*angle+t*.41);
    light = mix(uViolet,uPink,beam)*(.36+.8*beam)+.09*uPearl;
    if (offset == 1.) light = uCoral*(.7+energy);
    if (offset == 2.) light *= .23;
    light *= .65+glint(3.*angle)*(1.+highs*2.);
    width = offset == 0. ? 1.7 : 1.;
    return p;
  #endif
}
`

export const lineVertex = paths + /* glsl */ `
void main() {
  float id = float(gl_InstanceID);
  vMark = -1.;
  #ifdef RING
    if (mod(id,3.) == 1.) vMark = uv.x*96.;
  #endif
  #ifdef WAVE
    if (uWaves[int(id)/3].y <= 0.) { gl_Position = vec4(2.,2.,2.,1.); return; }
  #endif
  vec3 light;
  float width;
  vec3 next = path(uv.x+.001,id,light,width);
  vec3 p = path(uv.x,id,light,width);
  vec4 view = modelViewMatrix*vec4(p,1.);
  vec3 tangent = mat3(modelViewMatrix)*(next-p);
  vec2 dir = tangent.xy*view.z-view.xy*tangent.z;
  vAcross = uv.y*2.-1.;
  view.xy += normalize(vec2(dir.y,-dir.x)+1.e-9)*vAcross*width*
             max(.0035,-view.z*1.1/uClock.z);
  vLight = light*(.76+.42*energy)*(1.-smoothstep(10.,18.,-view.z)*.52);
  gl_Position = projectionMatrix*view;
}
`

export const lineFragment = /* glsl */ `
varying vec3 vLight;
varying float vAcross, vMark;
void main() {
  float aa = min(.4,fwidth(vMark)*.5);
  float mark = vMark < 0. ? 1. : 1.-smoothstep(.075-aa,.095+aa,abs(fract(vMark)-.5));
  gl_FragColor = vec4(mark*vLight*(1.-smoothstep(.06,1.,abs(vAcross))),1.);
}
`

export const dustVertex = common + /* glsl */ `
varying vec3 vLight;
varying float vBlur;
void main() {
  // A thin orbital belt and a slower outer volume share one draw range.
  float seed = fract(position.x*73.+position.z*21.);
  float outer = step(.68,seed);
  float a = position.x*tau + t*(.02+.09*position.z)*(1.-.67*outer);
  float r = mix(1.+position.y*8.5, 4.+position.y*11., outer);
  float spark = glint(position.z*245.);
  vec3 p = radial(a)*r*(1.+hit*.08);
  p.y = (position.z-.5)*mix(2.+.52*r, 1.65*r, outer)
      + .48*sin(a*3.+t*.32)+highs*spark*.18;
  vec4 view = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*view;
  float depth = max(1.,-view.z);
  vBlur = 1.-smoothstep(2.,7.,depth);
  float size = (.021+.038*spark+.018*outer)*uClock.z/depth;
  gl_PointSize = clamp(size*(1.+1.6*vBlur),1.65,15.);
  vec3 tint = mix(uViolet,uCoral,seed);
  vLight = uExtras.x*tint*(.28+spark*(.95+highs*2.)+.18*energy)
         * smoothstep(1.8,4.,depth)*(1.-.9*vBlur)*min(1.,size/1.65);
}
`

export const dustFragment = /* glsl */ `
varying vec3 vLight;
varying float vBlur;
void main() {
  vec2 q = gl_PointCoord-.5;
  gl_FragColor = vec4(vLight*exp(-dot(q,q)*(17.-6.*vBlur)),1.);
}
`
