import * as THREE from "three";
import { gsap } from "gsap";
import { createSceneSystem } from "./scene.js";
import { buildRoom } from "./components/RoomBuilder.js";
import { createLighting } from "./components/Lighting.js";
import { createParticles } from "./components/Particles.js";
import { createPostProcessing } from "./components/PostProcessing.js";
import { createAudioManager } from "./components/AudioManager.js";
import { createUIManager } from "./components/UIManager.js";
import { createCameraController } from "./components/CameraController.js";
import { createInteractionManager } from "./components/InteractionManager.js";

const canvas = document.getElementById("scene-canvas");
const { scene, camera, renderer, clock } = createSceneSystem(canvas);

const room = buildRoom(scene);
const lighting = createLighting(scene);
const particles = createParticles(scene);
const post = createPostProcessing(renderer, scene, camera);
const audio = createAudioManager();
const ui = createUIManager();
const cameraController = createCameraController(camera, canvas, room.roomBounds);

particles.setSteamOrigin(room.refs.steamOrigin);

const ledPalette = ["#ff7eb3", "#6ca8ff", "#66d98f", "#b989ff", "#ffb266", "#ffffff"];
const state = {
  monitorOn: true,
  vinylOn: false,
  lampOn: true,
  curtainsOpen: false,
  ledIndex: 0,
  mouseNorm: { x: 0, y: 0 },
  dayMode: false
};

window.addEventListener("mousemove", (e) => {
  state.mouseNorm.x = (e.clientX / window.innerWidth - 0.5) * 2;
  state.mouseNorm.y = -(e.clientY / window.innerHeight - 0.5) * 2;
});

function setLedColor(index) {
  state.ledIndex = index % ledPalette.length;
  const color = ledPalette[state.ledIndex];
  room.refs.ledStrip.material.color.set(color);
  room.refs.ledStrip.material.emissive.set(color);
  lighting.setLedColor(color);
}

function toggleMonitor() {
  state.monitorOn = !state.monitorOn;
  room.refs.monitorScreen.material.emissiveIntensity = state.monitorOn ? 0.9 : 0;
  lighting.monitorLight.intensity = state.monitorOn ? 1.05 : 0;
}

function toggleVinyl() {
  state.vinylOn = !state.vinylOn;
  audio.playVinyl(state.vinylOn);
}

function toggleLamp() {
  state.lampOn = !state.lampOn;
  lighting.deskLamp.intensity = state.lampOn ? 1.7 : 0;
}

function toggleCurtains() {
  state.curtainsOpen = !state.curtainsOpen;
  gsap.to(room.refs.curtainLeft.rotation, {
    y: state.curtainsOpen ? 0.92 : 0,
    duration: 1.15,
    ease: "power3.out"
  });
  gsap.to(room.refs.curtainRight.rotation, {
    y: state.curtainsOpen ? -0.92 : Math.PI,
    duration: 1.15,
    ease: "power3.out"
  });
  audio.setRainVolume(state.curtainsOpen ? 0.22 : Number(ui.elements.rainRange.value));
}

function petCat() {
  gsap.fromTo(
    room.refs.cat.scale,
    { x: 1, y: 1, z: 1 },
    { x: 1.05, y: 0.97, z: 1.05, yoyo: true, repeat: 3, duration: 0.18, ease: "sine.inOut" }
  );
  particles.spawnHearts(room.refs.cat.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.12, 0)));
}

function coffeeBurst() {
  particles.burstSteam();
}

function randomBookSlide() {
  const row = room.refs.books[Math.floor(Math.random() * room.refs.books.length)];
  gsap.fromTo(row.position, { z: row.position.z }, { z: row.position.z + 0.05, duration: 0.24, yoyo: true, repeat: 1, ease: "sine.out" });
}

function sitOnChair() {
  cameraController.sitTo(new THREE.Vector3(0.36, 1.45, -0.82), new THREE.Vector3(0.08, 1.2, -2.0));
}

function toggleDayMode() {
  state.dayMode = !state.dayMode;
  lighting.setDayMode(state.dayMode);
  scene.fog.density = state.dayMode ? 0.0 : 0.019;
  if (state.dayMode) {
    gsap.to(renderer, { toneMappingExposure: 1.2, duration: 0.6 });
  } else {
    gsap.to(renderer, { toneMappingExposure: 0.92, duration: 0.6 });
  }
  ui.updateDayModeButton(state.dayMode);
}

const interaction = createInteractionManager(camera, scene, canvas, room.refs, {
  onHover(name, hint) {
  },
  onClick(name) {
    if (name === "monitor") toggleMonitor();
    if (name === "vinyl") toggleVinyl();
    if (name === "lamp") toggleLamp();
    if (name === "ledStrip") setLedColor((state.ledIndex + 1) % ledPalette.length);
    if (name === "window") toggleCurtains();
    if (name === "cat") petCat();
    if (name === "cup") coffeeBurst();
    if (name === "bookshelf") randomBookSlide();
    if (name === "chair") sitOnChair();
  }
});
ui.elements.dayToggle?.addEventListener("click", toggleDayMode);
ui.bindSettings((type, value) => {
  if (type === "bloom") post.bloomPass.strength = value;
  if (type === "fog") scene.fog.density = value;
  if (type === "music") audio.setMusicVolume(value);
  if (type === "rain") audio.setRainVolume(value);
});

ui.introFade();

window.addEventListener("click", () => {
  if (!audio.sounds.lofi.playing()) {
    audio.initAutoPlay();
    gsap.fromTo(audio.sounds.lofi, { _volume: 0.01 }, { _volume: 0.4, duration: 2.5 });
  }
}, { once: true });

const resize = () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  post.resize(window.innerWidth, window.innerHeight);
};
window.addEventListener("resize", resize);

setLedColor(0);

function animate() {
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  room.update(elapsed);
  lighting.update(elapsed);
  if (state.vinylOn) room.refs.vinylDisc.rotation.y += delta * 1.3;
  room.refs.monitorScreen.material.emissiveIntensity = state.monitorOn ? 0.82 + Math.sin(elapsed * 1.1) * 0.05 : 0;

  cameraController.update(delta, elapsed, state.mouseNorm);
  interaction.update();
  particles.update(delta * 60);

  audio.updateTyping(delta, cameraController.isSitting);
  audio.updateSpatial(camera.position);
  post.update(elapsed);
  post.render();

  requestAnimationFrame(animate);
}

animate();
