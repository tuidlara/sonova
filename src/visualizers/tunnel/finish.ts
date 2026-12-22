import {
  Color, Vector2, HalfFloatType, LinearMipmapLinearFilter, ShaderMaterial, UnsignedByteType,
  WebGLRenderTarget, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { tunnel } from './config'

export function createFinish(gl: WebGLRenderer) {
  // Keep depth for the overlapping ribs and sparks. Use the color mip chain
  // as a broad scattering kernel without a separate blur target per radius.
  const target = new WebGLRenderTarget(1, 1, {
    type: gl.extensions.has('EXT_color_buffer_float') ? HalfFloatType : UnsignedByteType,
    generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  })
  const uniforms = {
    uLighting: { value: new Vector2() },
    uImage: { value: target.texture },
    uBackground: { value: new Color(tunnel.palette.background) },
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
      uniform sampler2D uImage;
      uniform vec3 uBackground;
      void main() {
        vec3 detail = textureLod(uImage,vUv,0.).rgb;
        vec3 mist = 0.42*textureLod(uImage,vUv,2.1).rgb
                  + 0.34*textureLod(uImage,vUv,4.3).rgb
                  + 0.24*textureLod(uImage,vUv,6.2).rgb;
        float shade = 1.-0.79*smoothstep(0.26,0.69,length((vUv-0.5)*vec2(0.84,1.15)));
        vec3 light = (detail+uLighting.y*mist)*shade*uLighting.x;
        gl_FragColor = vec4(uBackground + pow(1.-exp(-light),vec3(1.18)),1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const quad = new FullScreenQuad(material)
  return {
    target, quad, uniforms,
    dispose() {
      quad.dispose()
      material.dispose()
      target.dispose()
    },
  }
}
