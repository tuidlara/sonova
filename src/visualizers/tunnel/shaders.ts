import { period, span, tunnel } from './config'

const common = /* glsl */ `
const float tau = 6.28318530718;
const float span = ${span}.;
const float scale = tau / ${period}.;
uniform vec4 uFlight; // distance, filament drift, buffer height, speed
uniform vec4 uAudio;
uniform vec4 uStyle; // movement amplitude, waves, arches, trails
uniform vec2 uExtras;
uniform vec3 uBlue, uViolet, uPink, uAmber, uIce;
#define bass uAudio.x
#define mids uAudio.y
#define highs uAudio.z
#define energy uAudio.w
`

const path = common + /* glsl */ `
uniform vec2 uShape;
uniform vec2 uFronts[${tunnel.fronts}];

vec2 track(float s) {
  return vec2(1.68*sin(4.*s) + 0.53*sin(7.*s + 0.8),
              1.12*sin(3.*s + 0.6) + 0.48*sin(6.*s));
}
vec2 center(float s) {
  return (track(s) - track(scale*uFlight.x))*uShape.x*(0.81 + 0.68*mids);
}
float pressure(float d) {
  float power = 0.;
  for (int i = 0; i < ${tunnel.fronts}; ++i) {
    if (uFronts[i].y <= 0.) continue;
    float x = (d-uFronts[i].x)/(0.67 + 0.026*max(d,0.));
    power = max(power,uFronts[i].y*exp(-x*x)*smoothstep(0.,1.,21.25-uFronts[i].x));
  }
  return min(power,1.)*uStyle.y;
}
`

const surface = /* glsl */ `
varying vec4 vPath; // angle, world phase, depth, pressure
varying float vRidge;
varying float vSection;
`

export const shellVertex = path + surface + /* glsl */ `

void main() {
  float a = uv.x*tau;
  float d = uv.y*(span+4.) - 4.;
  #ifdef ARCH
    // Recycle only behind the eye, beyond both ends of the visible interval.
    d = mod((float(gl_InstanceID)+0.34)*span/${tunnel.geometry.arches}. - uFlight.x + 4.,span)-4.;
    float anchor = (uFlight.x+d)*scale;
    d += 0.62*sin(3.*a + 7.*anchor) + 0.42*cos(6.*a - 4.*anchor) - 0.59*uv.y;
  #endif
  float s = (uFlight.x+d)*scale;
  float wave = pressure(d);
  float turn = uShape.y*(0.85*sin(3.*s) + 0.35*sin(5.*s+1.) + 0.16*mids*sin(7.*s));
  float ridge = abs(sin(3.*a + 0.32*sin(5.*s)));
  // Alternate between rounded vaults and angular folded sections.
  float bevel = abs(sin(4.*a - 0.5*sin(6.*s)));
  float vault = 0.5 + 0.5*sin(5.*s + 0.8);
  ridge = mix(ridge,bevel,vault);
  float flute = cos(12.*a + 1.6*sin(4.*s));
  float shape = uStyle.x*(0.23*sin(3.*a+5.*s) + (0.16+0.15*mids)*sin(5.*a-8.*s));
  float radius = 3.38 + shape + 0.46*ridge + (0.14-0.11*vault)*flute + 0.23*sin(8.*s);
  radius += uStyle.x*(0.38*bass + 0.37*wave + highs*0.032*sin(36.*a+40.*s));
  #ifdef ARCH
    float lip = 0.37 + 0.34*ridge + 0.17*cos(4.*anchor+3.*a) + 0.1*cos(12.*a-5.*anchor);
    lip *= 0.83 + 0.32*cos(15.*anchor);
    radius -= lip*(1.-uv.y) + 0.06*sin(uv.y*3.14159) - 0.035;
  #endif
  vec2 xy = center(s) + vec2(cos(a+turn), sin(a+turn))*radius;
  vPath = vec4(a,s,d,wave);
  vRidge = ridge;
  vSection = uv.y;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(xy,-d,1.);
}
`

export const shellFragment = common + surface + /* glsl */ `
uniform vec3 uHorizon;
// Screen-space filtering preserves subpixel fibers in the distance.
float line(float x, float width) {
  float w = max(width,0.52*fwidth(x));
  float r = x/w;
  return (width/w)/(1.+r*r);
}

void main() {
  float a = vPath.x, s = vPath.y, d = vPath.z, wave = vPath.w;
  float flow = tau*uFlight.y/span;
  float hue = sin(2.*a - 5.*s) + 0.55*cos(3.*a + 3.*s);
  vec3 hueColor = mix(uBlue,uViolet,smoothstep(-1.,0.6,hue));
  hueColor = mix(hueColor,uPink,smoothstep(0.38,1.43,hue));
  float lantern = 0.5 + 0.5*sin(3.*a+8.*s+0.6*sin(7.*s));
  float falloff = 0.14 + 0.86*pow(lantern,2.);
  vec3 col;
  #ifdef ARCH
    float v = vSection;
    float facet = 0.5+0.5*cos(12.*a+2.*sin(4.*s));
    float slat = sin(48.*a + 2.*v);
    float notches = smoothstep(0.12,0.25,abs(sin(9.*a+2.*s)));
    float rim = line(v-0.045,0.022);
    float band = line(v-0.17,0.016) + 0.52*line(v-0.25,0.012);
    float light = falloff*(0.25+0.75*facet);
    col = hueColor*(0.006+0.065*light + 0.038*facet*facet)*(1.-smoothstep(0.26,0.98,v));
    col += hueColor*(2.6*rim + 0.82*band*notches + 0.18*line(v-0.09,0.12))*(0.12+light);
    // Let the bevel catch the same light as the illuminated edge.
    col += uIce*light*(1.1*rim + .32*band*facet);
    col += uAmber*line(v-0.63,0.027)*smoothstep(0.56,0.79,slat)*pow(1.-lantern,5.)*1.8;
    float cut = abs(sin(6.*a+0.53*sin(7.*s)+0.22*v));
    float etch = line(cut-0.36,0.019) + 0.41*line(cut-0.43,0.01);
    col += hueColor*etch*0.46*smoothstep(0.2,0.37,v);
    col += hueColor*line(v-0.81,0.018)*notches*0.62;
    col += uIce*line(v-0.42,0.012)*smoothstep(0.83,0.92,cut)*light;
    col += hueColor*0.17*line(v-0.52-0.16*cut,0.018);
  #else
    float lane = a*6. + 0.63*sin(6.*s + 2.*a) + (0.41+mids*0.42)*sin(9.*s-3.*a+flow);
    float braid = lane + 0.19*sin(4.*lane+12.*s) + 0.12*sin(a*9.-flow*2.);
    float core = line(sin(braid),0.036);
    float fiber = line(sin(4.*braid+0.35*cos(5.*a+8.*s)),0.055);
    float trace = line(sin(11.*braid),0.043);
    float current = pow(0.5+0.5*cos(31.*s+6.*flow+7.*a),6.);
    float edge = line(sin(18.*a+1.4*sin(7.*s)),0.054);
    float bevel = pow(vRidge,6.);
    col = hueColor*(0.008+0.06*bevel + 0.065*edge);
    col += hueColor*(core*1.8 + fiber*0.48 + trace*(0.18+0.46*mids) + 0.21*line(sin(braid),0.31))
      *(falloff + current*(0.46+energy));
    col += uIce*core*current*0.74;
    col += uAmber*edge*pow(1.-lantern,5.)*current*(1.3+highs);
    float ripple = line(sin(24.*s + 0.47*sin(6.*a-4.*s)),0.044);
    col += hueColor*ripple*0.32*(0.25+bevel);
  #endif
  col *= (0.89+0.36*energy+(0.32*bass+0.48*highs)*lantern)*(1.+1.18*wave);
  col += wave*(0.29*hueColor + 0.11*uAmber*lantern);
  #ifdef ARCH
    col *= uStyle.z;
  #endif
  float haze = smoothstep(8.,59.,d);
  col += hueColor*haze*(1.-haze)*(0.15+energy*0.26);
  gl_FragColor = vec4(mix(col,uHorizon,haze*haze),1.);
}
`

export const dustVertex = path + /* glsl */ `
varying vec3 vLight;
varying vec2 vAxis;
varying float vStretch;
void main() {
  float seed = fract(position.x*19.47);
  float d = mod(position.z-uFlight.x-uFlight.y*step(0.48,seed),span);
  float s = (uFlight.x+d)*scale;
  vec2 xy = center(s) + position.y*vec2(cos(position.x),sin(position.x));
  vec4 view = modelViewMatrix*vec4(xy,-d,1.);
  gl_Position = projectionMatrix*view;
  vAxis = normalize(view.xy+0.0001);
  float rare = pow(seed,6.);
  float blink = pow(0.5+0.5*sin(tau*uFlight.y/span*31.+position.z),5.);
  float intensity = (0.24+rare*2.45+highs*blink*3.)*(0.48+energy);
  // A reserve of sparks only emits on high-frequency transients.
  if (seed < 0.34) intensity = highs*blink*(1.6+energy);
  float fade = smoothstep(0.8,3.,d)*(1.-smoothstep(13.,32.,d));
  vLight = mix(uBlue,uIce,seed)*intensity*fade;
  if (seed>0.94) vLight = uAmber*intensity*fade;
  vLight *= uExtras.x;
  vStretch = 1.+min(6.,uStyle.w*uFlight.w*2.8/max(1.,d));
  gl_PointSize = clamp((0.019+0.032*rare)*uFlight.z/max(1.,d)*vStretch,1.5,52.);
}
`

export const dustFragment = /* glsl */ `
varying vec3 vLight;
varying vec2 vAxis;
varying float vStretch;
void main() {
  vec2 p = gl_PointCoord*2.-1.;
  p.y *= -1.;
  vec2 q = vec2(dot(p,vAxis), dot(p,vec2(-vAxis.y,vAxis.x))*vStretch);
  gl_FragColor = vec4(vLight*exp(-dot(q,q)*6.),1.);
}
`
