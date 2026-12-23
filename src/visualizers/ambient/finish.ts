import {
  Color, HalfFloatType, LinearMipmapLinearFilter, ShaderMaterial, UnsignedByteType,
  Vector2, WebGLRenderTarget, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

export function createFinish(gl: WebGLRenderer) {
  const target = new WebGLRenderTarget(1, 1, {
    type: gl.extensions.has('EXT_color_buffer_float') ? HalfFloatType : UnsignedByteType,
    depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  })
  const uniforms = {
    uImage: { value: target.texture }, uLighting: { value: new Vector2() },
    uBackground: { value: new Color() },
  }
  const material = new ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uImage;
      uniform vec2 uLighting;
      uniform vec3 uBackground;
      void main() {
        vec3 grains = textureLod(uImage,vUv,0.).rgb;
        vec3 mist = .4*textureLod(uImage,vUv,2.).rgb
                  + .35*textureLod(uImage,vUv,4.3).rgb
                  + .25*textureLod(uImage,vUv,6.4).rgb;
        float vignette = 1.-.89*smoothstep(.25,.56,abs(vUv.y-.53));
        vec3 light = (grains+uLighting.y*mist)*vignette*uLighting.x*1.28;
        gl_FragColor = vec4(uBackground+pow(1.-exp(-light),vec3(1.08)),1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const quad = new FullScreenQuad(material)
  return {
    target, uniforms, quad,
    dispose() {
      target.dispose()
      material.dispose()
      quad.dispose()
    },
  }
}
