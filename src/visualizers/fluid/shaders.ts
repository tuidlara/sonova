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
  float sampleAt = clamp(distanceFromSource * 4.5 - uClock.y, 0., 29.99);
  int i = int(sampleAt);
  // Quadratic B-spline keeps the slope continuous under specular light.
  float f = fract(sampleAt);
  float left = 0.5*(1.-f)*(1.-f), right = 0.5*f*f;
  return (left*uPressure[i] + (1.-left-right)*uPressure[i+1] + right*uPressure[i+2])
    * (1. - smoothstep(2., 6.6, distanceFromSource));
}

// Roll a cross section back over itself, then bend the entire current.
// Material coordinates remain attached to the folds as they turn.
vec3 surface(vec2 p, out vec3 ink) {
  float t = uClock.x;
  float bass = uAudio.x, mid = uAudio.y;
  float x = p.x, y = p.y;
  float swell = sin(0.97*x + 0.76*sin(y*1.32 + t*0.67) - t*0.51);
  float a = y + 0.48*swell + 0.21*cos(x*1.65 + y - t*0.73);
  float b = x + 0.62*sin(a*1.43 - t*0.62) + 0.29*cos(y*2.4 + t*0.42);
  float fold = a*2.75 + 1.3*sin(b*0.85 + t*0.34) + t*0.58;
  float vein = a*5.1 + 1.24*sin(b + a*1.8 - t) + 0.43*cos(fold + b);
  float eddy = uExtras.x*(0.16 + mid*0.29)*sin(vein + 0.6*sin(b*2.3+t));
  float r = length(vec2(x + 0.8, a*1.25));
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
  vec2 p = position.xy * (4.7 + 12.*pow(abs(position.xy), vec2(10.)));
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

float strip(float x, float width) {
  float w = max(width, 0.48*fwidth(x));
  float d = x / w;
  return (width/w)/(1.+d*d);
}

void main() {
  float high = uAudio.z, energy = uAudio.w;
  vec3 V = normalize(cameraPosition - vSurface);
  vec3 N = normalize(vNormalFlow);
  float a = vInk.x, b = vInk.y, t = uClock.x;
  float silk = a + 0.43*sin(1.8*a + b - t) + 0.13*sin(a*3.7 - b*1.4 + t);
  float fine = silk*8. + 2.*sin(a*1.9 + b*2. + t);
  float detail = 1.-smoothstep(0.4, 2.8, fwidth(fine));
  N = normalize(N + vec3(0.42,1.,0.2) * (0.001 + high*0.026)
    * detail * sin(fine - 4.*t));
  float rim = pow(1.-min(1.,abs(dot(N,V))), 3.);
  vec3 R = reflect(-V,N);

  // A dark studio with long softboxes and narrow offset spectral reflections.
  float key = R.y + R.x*0.32 - 0.38;
  float fill = R.x - 0.46*R.z + 0.53;
  float gate = smoothstep(-0.62,0.78,R.z);
  float film = 0.5 + 0.5*sin(silk*0.64 + 2.3*rim + 0.48*b + t*0.7);
  vec3 tint = mix(uCyan,uViolet,clamp(uStyle.z*smoothstep(0.24,0.93,film),0.,1.));
  vec3 color = uDeep*(0.02 + 0.18*gate);
  color += tint*(0.42*strip(key,0.14) + 0.29*strip(fill,0.14) + rim*0.38);
  color += (uCyan*strip(key+0.048,0.044) + uViolet*strip(key-0.059,0.062))*gate;
  color += uStyle.y*uPearl*(2.9*strip(key,0.042)*gate + 1.4*strip(fill,0.023)*(1.-gate));
  color += tint*uLighting.y*(strip(key,0.41)+strip(fill,0.36));
  float threads = uStyle.w*pow(0.5+0.5*cos(fine), 12.)*detail;
  color += mix(tint,uPearl,0.34)*threads*(0.09+0.65*high)*(rim+strip(key,0.28));
  float pool = smoothstep(-0.3,0.86,sin(0.83*silk+0.72*b+t*0.63));
  float veins = silk*3.5 + 1.35*sin(1.38*silk-b+t*0.84);
  float filament = strip(sin(veins),0.085);
  color += tint*(uStyle.w*(0.52*filament + 0.25*strip(sin(veins*0.5),0.38)) + 0.18*threads)*pool*detail;
  // Pigment gathers in fine, irregular bands parallel to the current.
  float lace = silk*11. + 2.8*sin(veins*0.71 + b) + 1.4*sin(fine*0.47);
  float strand = pow(0.5 + 0.5*cos(lace), 5.)*(1.-smoothstep(0.55,2.2,fwidth(lace)));
  color += uStyle.w*mix(tint,uPearl,0.26)*strand*pool*strip(sin(veins*0.46),0.39)*(0.32+high);
  color += mix(uViolet,uCyan,pool)*strip(R.z+0.44,0.056)*0.55;
  color *= (1.05+energy*0.6+vInk.z*0.85) * pow(smoothstep(-1.35,1.15,vSurface.z),1.6);
  vec2 uv = vClip.xy/vClip.w;
  color *= 1.-0.91*smoothstep(0.36,1.21,length(uv*vec2(0.79,1.1)));
  gl_FragColor = vec4(uBackground + 1.-exp(-color*uLighting.x),1.);
  #include <colorspace_fragment>
}
`
