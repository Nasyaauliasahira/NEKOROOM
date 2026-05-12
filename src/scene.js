import * as THREE from "three";

export function createSceneSystem(canvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#160f20");
  scene.fog = new THREE.FogExp2("#1a1126", 0.019);

  const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 50);
  camera.position.set(0, 1.7, 1.4);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });

  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const clock = new THREE.Clock();

  return {
    scene,
    camera,
    renderer,
    clock
  };
}
