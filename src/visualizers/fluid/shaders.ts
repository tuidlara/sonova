const common = /* glsl */ `
uniform vec4 uAudio;
uniform vec4 uStyle; // deformation, reflection, iridescence, thread detail
uniform vec2 uClock;
varying vec3 vSurface;
varying vec3 vNormalFlow;
varying vec3 vInk;
varying vec4 vClip;
`

export const vertexShader = common + /* glsl */ `
uniform float uPressure[32];
uniform vec2 uExtras;

float pressure(float distanceFromSource) {
  // Leave one sample for interpolation at the origin across clock wraps.
  float sampleAt = clamp(1. + distanceFromSource * 4.3 - uClock.y, 0., 29.99);
  int i = int(sampleAt);
  // Quadratic B-spline keeps the slope continuous under specular light.
  float f = fract(sampleAt);
  float left = 0.5*(1.-f)*(1.-f), right = 0.5*f*f;
  return (left*uPressure[i] + (1.-left-right)*uPressure[i+1] + right*uPressure[i+2])
    * (1. - smoothstep(2., 6.6, distanceFromSource));
}

float bend(vec2 p, float t) {
  float swell = sin(.97*p.x + .76*sin(p.y*1.32 + t*.67) - t*.51);
  return .48*swell + .21*cos(p.x*1.65 + p.y - t*.73);
}

// Roll a cross section back over itself, then bend the entire current.
// Material coordinates remain attached to the folds as they turn.
vec3 surface(vec2 p, out vec3 ink) {
  float t = uClock.x;
  float bass = uAudio.x, mid = uAudio.y;
  float x = p.x, y = p.y;
  float a = y + bend(p,t);
  float b = x + 0.62*sin(a*1.43 - t*0.62) + 0.29*cos(y*2.4 + t*0.42);
  float fold = a*2.75 + 1.3*sin(b*0.85 + t*0.34) + t*0.58;
  float vein = a*5.1 + 1.24*sin(b + a*1.8 - t) + 0.43*cos(fold + b);
  float eddy = uExtras.x*(0.16 + mid*0.29)*sin(vein + 0.6*sin(b*2.3+t));
  // Round the source so a pressure front has a continuous normal at its center.
  vec2 offset = vec2(x + 0.8, a*1.25);
  float r = sqrt(dot(offset,offset)+.0225);
  float wave = pressure(r);
  float z = (0.8 + 0.36*bass)*sin(fold + eddy) + eddy
          + 0.47*cos(b*1.4 - a + 0.47*t) + 0.92*wave + 0.32*bass;
  z *= uStyle.x;
  y += 0.6*sin(x*1.15 + t*0.39) + z*(0.34 + 0.21*cos(x*1.5-t*0.3));
  x += 0.42*sin(y*1.44 + z*0.74 + t*0.5);
  ink = vec3(vein, b, wave);
  return vec3(vec2(x,y)*(1.+0.105*bass), z);
}

void main() {
  // Concentrate tessellation in the focal area, extending the edges out of view.
  vec2 p = position.xy * (vec2(5.1,3.9) + 12.*pow(abs(position.xy), vec2(14.,12.)));
  // Follow the folds with the grid rows to reduce interpolation error
  // across long triangles when a highlight grazes the surface.
  p.y -= .8*bend(p,uClock.x);
  vec3 unused;
  vSurface = surface(p, vInk);
  vec3 du = surface(p+vec2(0.003,0.), unused)-vSurface;
  vec3 dv = surface(p+vec2(0.,0.003), unused)-vSurface;
  vNormalFlow = cross(du,dv)/(0.003*0.003);
  vClip = projectionMatrix * modelViewMatrix * vec4(vSurface,1.);
  gl_Position = vClip;
}
`

export const fragmentShader = common + /* glsl */ `
uniform vec3 uBackground, uDeep, uCyan, uViolet, uPearl;
uniform vec2 uLighting;

// Filter the reflected light source over its projected pixel footprint.
// Preserve integrated intensity as the reflection narrows towards a fold.
float strip(float x, float width, float footprint) {
  float w = sqrt(width*width + 0.32*footprint*footprint);
  return width*w/(w*w + x*x);
}

void main() {
  float high = uAudio.z, energy = uAudio.w;
  vec3 V = normalize(cameraPosition - vSurface);
  vec3 N = normalize(vNormalFlow);
  float a = vInk.x, b = vInk.y, t = uClock.x;
  float silk = a + 0.43*sin(1.8*a + b - t) + 0.13*sin(a*3.7 - b*1.4 + t);
  float fine = silk*8. + 2.*sin(a*1.9 + b*2. + t);
  float detail = 1.-smoothstep(0.4, 2.8, fwidth(fine));
  float facing = min(1.,abs(dot(N,V)));
  float rim = pow(1.-facing, 3.);
  vec3 R = reflect(-V,N);

  // A dark studio with long softboxes and narrow offset spectral reflections.
  float key = R.y + R.x*0.32 - 0.38;
  float fill = R.x - 0.46*R.z + 0.53;
  // Derivatives must come from the smooth normal. The fine weave already
  // uses fwidth and differentiating it again is undefined in GLSL.
  float keyWidth = fwidth(key), fillWidth = fwidth(fill);
  float grain = detail*sin(fine - 4.*t)*smoothstep(.12,.6,facing);
  key += high*.012*grain;
  fill += high*.006*grain;
  float gate = smoothstep(-0.62,0.78,R.z);
  float film = 0.5 + 0.5*sin(silk*0.64 + 2.3*rim + 0.48*b + t*0.7);
  vec3 tint = mix(uCyan,uViolet,clamp(uStyle.z*smoothstep(0.24,0.93,film),0.,1.));
  vec3 color = uDeep*(0.02 + 0.18*gate);
  color += tint*(0.42*strip(key,0.14,keyWidth) + 0.29*strip(fill,0.14,fillWidth) + rim*0.38);
  color += (uCyan*strip(key+0.048,0.044,keyWidth) + uViolet*strip(key-0.059,0.062,keyWidth))*gate;
  float softbox = 2.9*strip(key,0.042,keyWidth)*gate + 1.4*strip(fill,0.028,fillWidth)*(1.-gate);
  color += uStyle.y*uPearl*(softbox*(1.-.75*rim) + .16*rim);
  color += tint*uLighting.y*(strip(key,0.41,keyWidth)+strip(fill,0.36,fillWidth));
  float threads = uStyle.w*pow(0.5+0.5*cos(fine), 12.)*detail;
  color += mix(tint,uPearl,0.34)*threads*(0.09+0.65*high)*(rim+strip(key,0.28,keyWidth));
  float pool = smoothstep(-0.3,0.86,sin(0.83*silk+0.72*b+t*0.63));
  float veins = silk*3.5 + 1.35*sin(1.38*silk-b+t*0.84);
  float veinWidth = fwidth(veins);
  float filament = strip(sin(veins),0.085,veinWidth);
  color += tint*(uStyle.w*(0.52*filament + 0.25*strip(sin(veins*0.5),0.38,.5*veinWidth)) + 0.18*threads)*pool*detail;
  // Pigment gathers in fine, irregular bands parallel to the current.
  float lace = silk*11. + 2.8*sin(veins*0.71 + b) + 1.4*sin(fine*0.47);
  float strand = pow(0.5 + 0.5*cos(lace), 5.)*(1.-smoothstep(0.55,2.2,fwidth(lace)));
  color += uStyle.w*mix(tint,uPearl,0.26)*strand*pool*strip(sin(veins*0.46),0.39,.46*veinWidth)*(0.32+high);
  color += mix(uViolet,uCyan,pool)*strip(R.z+0.44,0.056,fwidth(R.z))*0.55;
  color *= (1.05+energy*0.6+vInk.z*0.85) * pow(smoothstep(-1.35,1.15,vSurface.z),1.6);
  vec2 uv = vClip.xy/vClip.w;
  color *= 1.-0.91*smoothstep(0.36,1.21,length(uv*vec2(0.79,1.1)));
  gl_FragColor = vec4(uBackground + 1.-exp(-color*uLighting.x),1.);
  #include <colorspace_fragment>
}
`
