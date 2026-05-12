import * as THREE from "three";

export function createLighting(scene) {
  const lightGroup = new THREE.Group();
  scene.add(lightGroup);

  const ambient = new THREE.AmbientLight("#d8cfe8", 0.25);
  lightGroup.add(ambient);

  const hemi = new THREE.HemisphereLight("#96bfff", "#2c1837", 0.16);
  lightGroup.add(hemi);

  const deskLamp = new THREE.PointLight("#f5c97a", 1.7, 3.5, 2);
  deskLamp.position.set(2.3, 1.5, -1.1);
  deskLamp.castShadow = true;
  deskLamp.shadow.mapSize.set(1024, 1024);
  deskLamp.shadow.bias = -0.00015;
  deskLamp.shadow.radius = 2;
  lightGroup.add(deskLamp);

  const monitorLight = new THREE.RectAreaLight("#78dfff", 1.05, 1.1, 0.62);
  monitorLight.position.set(2.35, 1.26, -1.2);
  monitorLight.lookAt(1.7, 1.15, -1.2);
  lightGroup.add(monitorLight);

  const moonlight = new THREE.DirectionalLight("#7ab9ff", 0.58);
  moonlight.position.set(0, 2.8, -2.9);
  moonlight.target.position.set(0, 1.2, 0.8);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(1024, 1024);
  moonlight.shadow.camera.near = 0.5;
  moonlight.shadow.camera.far = 10;
  moonlight.shadow.camera.left = -4;
  moonlight.shadow.camera.right = 4;
  moonlight.shadow.camera.top = 4;
  moonlight.shadow.camera.bottom = -4;
  lightGroup.add(moonlight);
  lightGroup.add(moonlight.target);

  const neonPink = new THREE.PointLight("#ff7eb3", 0.82, 3.1, 2);
  neonPink.position.set(-2.6, 2.0, 0.2);
  lightGroup.add(neonPink);

  const neonBlue = new THREE.PointLight("#6ca8ff", 0.78, 3.1, 2);
  neonBlue.position.set(-2.1, 1.5, -0.1);
  lightGroup.add(neonBlue);

  const ledLight = new THREE.PointLight("#ff7eb3", 0.82, 3.2, 2);
  ledLight.position.set(2.15, 0.48, -1.2);
  lightGroup.add(ledLight);

  const stringLights = [];
  for (let i = 0; i < 20; i += 1) {
    const bulbLight = new THREE.PointLight("#f5c97a", 0.13, 1.25, 2);
    const x = -3.6 + (7.2 / 19) * i;
    const z = -2.65 + Math.sin(i * 0.6) * 0.45;
    bulbLight.position.set(x, 3.58, z);
    bulbLight.userData.flickerFreq = 1.2 + Math.random() * 1.1;
    bulbLight.userData.flickerPhase = Math.random() * Math.PI * 2;
    stringLights.push(bulbLight);
    lightGroup.add(bulbLight);
  }

  const nightConfig = {
    ambient: { color: "#d8cfe8", intensity: 0.25 },
    hemi: { skyColor: "#96bfff", groundColor: "#2c1837", intensity: 0.16 },
    deskLamp: 1.7,
    monitorLight: 1.05,
    moonlight: 0.58,
    neonPink: 0.82,
    neonBlue: 0.78,
    ledLight: 0.82,
    stringLights: 0.13
  };

  const dayConfig = {
    ambient: { color: "#ffffff", intensity: 0.95 },
    hemi: { skyColor: "#87ceeb", groundColor: "#b8a88c", intensity: 0.55 },
    deskLamp: 0.2,
    monitorLight: 0,
    moonlight: 1.2,
    neonPink: 0,
    neonBlue: 0,
    ledLight: 0,
    stringLights: 0
  };

  return {
    hemi,
    deskLamp,
    monitorLight,
    moonlight,
    ledLight,
    neonPink,
    neonBlue,
    stringLights,
    ambient,
    setLedColor(color) {
      ledLight.color.set(color);
    },
    setDayMode(isDayMode) {
      const config = isDayMode ? dayConfig : nightConfig;
      ambient.color.set(config.ambient.color);
      ambient.intensity = config.ambient.intensity;
      hemi.skyColor.set(config.hemi.skyColor);
      hemi.groundColor.set(config.hemi.groundColor);
      hemi.intensity = config.hemi.intensity;
      deskLamp.intensity = config.deskLamp;
      monitorLight.intensity = config.monitorLight;
      moonlight.intensity = config.moonlight;
      neonPink.intensity = config.neonPink;
      neonBlue.intensity = config.neonBlue;
      ledLight.intensity = config.ledLight;
      stringLights.forEach(light => light.intensity = config.stringLights);
    },
    update(time) {
      stringLights.forEach((light) => {
        const wave = Math.sin(time * light.userData.flickerFreq + light.userData.flickerPhase);
          light.intensity = 0.1 + (wave * 0.5 + 0.5) * 0.12;
      });
    }
  };
}
