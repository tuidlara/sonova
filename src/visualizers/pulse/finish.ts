import {
  Color, Vector2, HalfFloatType, LinearMipmapLinearFilter, ShaderMaterial, UnsignedByteType,
  WebGLRenderTarget, type Vector3, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { pulse } from './config'

export function createFinish(gl: WebGLRenderer, clock: Vector3) {
  const target = new WebGLRenderTarget(1, 1, {
    type: gl.extensions.has('EXT_color_buffer_float') ? HalfFloatType : UnsignedByteType,
    minFilter: LinearMipmapLinearFilter, generateMipmaps: true,
  })
  const uniforms = {
    uLighting: { value: new Vector2() },
    uImage: { value: target.texture },
    uClock: { value: clock },
    uBackground: { value: new Color(pulse.palette.background) },
    uViolet: { value: new Color(pulse.palette.violet) },
    uPink: { value: new Color(pulse.palette.pink) },
  }
  const material = new ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform vec2 uLighting;
      uniform vec3 uClock;
      uniform sampler2D uImage;
      uniform vec3 uBackground, uViolet, uPink;
      void main() {
        vec2 size = vec2(textureSize(uImage,0));
        vec2 p = (vUv-.5)*size/min(size.x,size.y);
        float shade = 1.-smoothstep(.28,.75,length(vUv-.5));
        vec3 haze = mix(uViolet,uPink,smoothstep(-.32,.44,p.x-p.y));
        vec3 detail = textureLod(uImage,vUv,.19).rgb;
        vec3 mist = .46*textureLod(uImage,vUv,1.8).rgb
                  + .31*textureLod(uImage,vUv,3.8).rgb
                  + .23*textureLod(uImage,vUv,5.9).rgb;
        vec3 light = (detail + mist*uLighting.y)*(.22+.78*shade)*uLighting.x;
        // Grazing light follows the equatorial plane out to the frame edges.
        float drift = uClock.x*.09;
        float y = p.y-.13*p.x+.045*sin(5.*p.x+drift);
        float belt = exp(-14.*y*y)*(.68+.32*cos(18.*y+3.*p.x-drift));
        vec3 color = uBackground + haze*(.046*exp(-6.*dot(p,p))
                   + .037*belt*shade*uLighting.x);
        color += pow(1.-exp(-light),vec3(1.16));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const quad = new FullScreenQuad(material)
  return {
    target, quad, uniforms,
    dispose() {
      target.dispose()
      quad.dispose()
      material.dispose()
    },
  }
}
