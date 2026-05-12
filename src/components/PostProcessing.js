import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

const CozyFilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    time: { value: 0 },
    vignetteStrength: { value: 0.38 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float vignetteStrength;
    varying vec2 vUv;

    float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered) * 1.65;
      vec2 shift = centered * 0.005;

      vec3 color;
      color.r = texture2D(tDiffuse, vUv + shift).r;
      color.g = texture2D(tDiffuse, vUv).g;
      color.b = texture2D(tDiffuse, vUv - shift).b;

      float grain = (random(vUv + time * 0.1) - 0.5) * 0.04;
      color += grain;
      color *= 1.0 - dist * vignetteStrength;

      gl_FragColor = vec4(color, 1.0);
    }
  `
};

export function createPostProcessing(renderer, scene, camera) {
  const size = new THREE.Vector2(window.innerWidth, window.innerHeight);

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(size.clone(), 0.42, 0.36, 0.92);
  composer.addPass(bloomPass);

  const ssaoPass = new SSAOPass(scene, camera, size.x, size.y);
  ssaoPass.kernelRadius = 8;
  ssaoPass.minDistance = 0.005;
  ssaoPass.maxDistance = 0.14;
  composer.addPass(ssaoPass);

  const filmPass = new ShaderPass(CozyFilmShader);
  composer.addPass(filmPass);

  const fxaaPass = new ShaderPass(FXAAShader);
  const pixelRatio = renderer.getPixelRatio();
  fxaaPass.material.uniforms.resolution.value.set(1 / (window.innerWidth * pixelRatio), 1 / (window.innerHeight * pixelRatio));
  composer.addPass(fxaaPass);

  return {
    composer,
    bloomPass,
    ssaoPass,
    filmPass,
    resize(width, height) {
      composer.setSize(width, height);
      ssaoPass.setSize(width, height);
      const pr = renderer.getPixelRatio();
      fxaaPass.material.uniforms.resolution.value.set(1 / (width * pr), 1 / (height * pr));
    },
    update(time) {
      filmPass.material.uniforms.time.value = time;
    },
    render() {
      composer.render();
    }
  };
}
