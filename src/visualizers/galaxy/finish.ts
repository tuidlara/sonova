import {
  Color, Vector2, HalfFloatType, LinearMipmapLinearFilter, ShaderMaterial,
  UnsignedByteType, WebGLRenderTarget, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { galaxy } from './config.ts'

// Reuse the emission buffer's mip pyramid for a multi-scale glow. Unlike a
// full blur chain this needs only one extra draw and no depth attachments.
export function createFinish(gl: WebGLRenderer) {
  const hdr = gl.extensions.has('EXT_color_buffer_float')
  const target = new WebGLRenderTarget(1, 1, {
    type: hdr ? HalfFloatType : UnsignedByteType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  })
  const uniforms = {
    uLighting: { value: new Vector2() },
    emission: { value: target.texture },
    uBackground: { value: new Color(galaxy.palette.background) },
  }
  const material = new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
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
      uniform sampler2D emission;
      uniform vec3 uBackground;
      void main() {
        vec3 scene = textureLod(emission,vUv,0.).rgb;
        vec3 halo = 0.36*textureLod(emission,vUv,2.3).rgb
                  + 0.39*textureLod(emission,vUv,4.4).rgb
                  + 0.25*textureLod(emission,vUv,6.1).rgb;
        vec2 uv = vUv - 0.5;
        float vignette = 1.-smoothstep(0.13,0.75,length(uv))*0.64;
        vec3 color = (scene + uLighting.y*halo) * vignette * uLighting.x;
        // Compress all channels together to retain the hue of bright dust and stars.
        float peak = max(color.r,max(color.g,color.b));
        color /= 1.+.22*max(peak-1.,0.);
        color = 1.-exp(-color);
        color = pow(color, vec3(1.23)) + uBackground*(0.35+0.65*vignette);
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const quad = new FullScreenQuad(material)
  return {
    target, quad, uniforms,
    dispose() {
      material.dispose()
      target.dispose()
      quad.dispose()
    },
  }
}
