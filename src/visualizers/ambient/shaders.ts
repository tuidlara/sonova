// Evaluate one continuous 3D surface for both its grains and the scattering
// between them. u is distance along a ribbon; v crosses it in depth.
const surface = /* glsl */ `
uniform vec4 uClock; // flow, bass sample phase, aspect, buffer height
uniform vec4 uAudio;
uniform vec4 uShape; // movement, wave height, ripples, separation
uniform vec4 uDetail; // glints, air, particle brightness, adaptive compensation
uniform vec3 uPrimary, uSecondary, uAccent;
uniform float uTide[24];
#define t uClock.x
#define bass uAudio.x
#define mids uAudio.y
#define highs uAudio.z
#define energy uAudio.w

float tide(float delay) {
  float q = clamp(delay - uClock.y, 0., 21.99);
  int i = int(q);
  float f = fract(q);
  float left = .5*(1.-f)*(1.-f), right = .5*f*f;
  return left*uTide[i]+(1.-left-right)*uTide[i+1]+right*uTide[i+2];
}

vec3 wave(float u, float v, float layer, out vec3 tint) {
  float aspect = uClock.z;
  float x = u * mix(.72,1.07,smoothstep(.38,2.3,aspect));
  float delay = 1.+abs(u)*6.5+(1.-v)*3.+layer*4.;
  float delayed = tide(delay);
  // A signed change travels along the sheet. Sustained bass adds height
  // without leaving a permanent bright stripe behind the crest.
  float change = delayed-tide(delay+3.);
  float surge = change/(1.+2.5*abs(change));
  float bend = uShape.x*(.32+.65*mids+.14*energy);
  float drift = bend*sin(x*3.1 + v*1.3 - t*.48 + layer*1.9);
  float a = x*4.45+2.35 + .46*t + drift;
  float b = x*7.5+.15 - .31*t + .68*drift;
  float roll = x*4.8+.92 + t*.39 + layer*2.5 + .45*sin(v*1.9+x*2.3-t*.28);
  roll += uShape.x*(1.45*surge + .32*mids*sin(a));
  float crest = .99*cos(a) + .44*cos(b);
  float undertow = 1.18*sin(7.15*x+2.65-t*.37+drift) - .28*cos(3.2*x+t*.26);
  float center = mix(crest,undertow,layer);
  float twist = sin(roll)*v*(1.14-.36*layer) + .34*sin(v*3.4+roll+x*1.5);
  float detail = .13*sin(12.*x+v*3.6+t*.78) + .055*cos(19.*x-v*6.1-t*.53);
  float y = center + twist + uShape.z*(.58+bend)*detail;
  y *= uShape.y*(1.+.09*bass+.58*delayed*delayed);
  y += (.56*delayed+1.35*surge*uShape.x)*cos(roll+v) + .21*bend*cos(b-v*3.);
  float z = v*(1.44+.42*cos(roll)) + .52*sin(a+v*1.5) + .75 - layer*2.5;
  z = z*uShape.w + .31*bass + drift + .84*surge*uShape.x;
  float side = smoothstep(-.55,.68,u+.14*sin(roll));
  tint = mix(uPrimary,uSecondary,side);
  float blush = exp(-pow(abs((u+.25+.1*sin(t*.25)) * 3.2),2.));
  tint = mix(tint,uAccent,blush*(.4+.43*layer+.1*v));
  tint *= 1.-.48*sin(3.14159*side)*vec3(.5,.91,0.);
  tint = mix(tint,vec3(1.),.065*pow(.5+.5*cos(roll+v*2.),4.));
  tint *= (.96+.72*energy*energy+.24*bass+delayed*.78+1.9*surge) * (1.-.35*layer);
  tint *= 1.-smoothstep(1.27,1.65,abs(u));
  float width = (3.84-.28*z)*aspect;
  return vec3(width*(u + .042*v*cos(a) + .036*drift),y,z);
}
`

export const grainVertex = surface + /* glsl */ `
uniform vec2 uFlow;
attribute vec3 traits;
varying vec3 vLight;
varying float vSoft;
void main() {
  float seed = traits.x;
  float rare = pow(traits.y,10.);
  float flash = pow(.5+.5*sin(seed*218.+t*(1.1+2.7*traits.y)),7.);
  float glow = uDetail.x*flash*(.32+2.65*highs);
  bool air = position.z > 1.5;
  float offset = position.z < .5 ? uFlow.x : uFlow.y;
  float u = mod(position.x+offset+1.65,3.3)-1.65;
  u += .025*sin(t*.37+seed*7.)*float(air);
  float v = position.y;
  vec3 color;
  vec3 p = wave(u,v,min(1.,position.z),color);
  p.y += traits.z + highs*.027*sin(seed*72.+t*3.);
  if (air) {
    p.z += 7.*(seed-.44);
    p.y += .24*sin(t*.46+v*5.);
  }
  vec4 eye = modelViewMatrix*vec4(p,1.);
  float depth = max(1.,-eye.z);
  float size = (1.16+1.03*rare+.35*glow)*(air ? 1.55 : 1.);
  size *= pow(uClock.w/760.,.8)*clamp(10./depth,.54,2.1);
  vSoft = air ? .7+smoothstep(1.,4.,abs(p.z)) : .0;
  gl_PointSize = clamp(size*(1.+vSoft),1.55,13.);
  float edge = 1.-smoothstep(.72,1.,abs(v));
  float light = (.16+.75*rare+.17*seed+glow)*(.37+.63*edge);
  light *= min(1.,size/1.55)*uDetail.z*uDetail.w;
  if (air) light *= .26*uDetail.y*smoothstep(2.,6.,depth);
  vLight = light*color;
  gl_Position = projectionMatrix*eye;
}
`

export const grainFragment = /* glsl */ `
varying vec3 vLight;
varying float vSoft;
void main() {
  vec2 p = gl_PointCoord*2.-1.;
  float r = dot(p,p);
  gl_FragColor = vec4(vLight*(exp(-r*(3.+6.*vSoft))+.1*vSoft*exp(-r*3.)),1.);
}
`

export const veilVertex = surface + /* glsl */ `
varying vec3 vLight;
varying vec2 vSheet;
void main() {
  vSheet = vec2(position.x*3.3,position.y*2.);
  vec3 p = wave(vSheet.x,vSheet.y,float(gl_InstanceID),vLight);
  vLight *= uDetail.y;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`

export const veilFragment = /* glsl */ `
varying vec3 vLight;
varying vec2 vSheet;
void main() {
  float v = vSheet.y;
  float fade = 1.-smoothstep(.79,1.,abs(v));
  // Grazing sheets concentrate more suspended light along the folds.
  float slope = length(vec2(dFdx(v),dFdy(v)));
  float ridge = smoothstep(.012,.12,slope);
  float thread = v*137. + 2.*sin(v*15.+vSheet.x*2.);
  float filterWidth = fwidth(thread);
  float silk = pow(.5+.5*cos(thread),7.)*(1.-smoothstep(1.2,4.,filterWidth));
  float d = abs(v-.67-.08*sin(vSheet.x*4.));
  float filament = exp(-d*15.) + .34*exp(-abs(v+.61)*26.);
  float light = (.017+.135*ridge+.036*silk+filament*(.37+.21*silk))*fade;
  gl_FragColor = vec4(vLight*light,1.);
}
`
