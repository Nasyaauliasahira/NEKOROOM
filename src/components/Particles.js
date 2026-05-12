import * as THREE from "three";

function makeHeartTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "#ff7eb3";
  ctx.beginPath();
  ctx.moveTo(64, 98);
  ctx.bezierCurveTo(12, 64, 20, 24, 48, 32);
  ctx.bezierCurveTo(58, 34, 64, 42, 64, 48);
  ctx.bezierCurveTo(64, 42, 70, 34, 80, 32);
  ctx.bezierCurveTo(108, 24, 116, 64, 64, 98);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createParticles(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const dustCount = 160;
  const dustPos = new Float32Array(dustCount * 3);
  const dustVel = [];
  for (let i = 0; i < dustCount; i += 1) {
    dustPos[i * 3] = (Math.random() - 0.5) * 7.5;
    dustPos[i * 3 + 1] = 0.2 + Math.random() * 3.4;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5.5;
    dustVel.push(new THREE.Vector3((Math.random() - 0.5) * 0.0015, Math.random() * 0.0012, (Math.random() - 0.5) * 0.0015));
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: "#ffffff",
      size: 0.025,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  group.add(dust);

  const rainCount = 360;
  const rainPos = new Float32Array(rainCount * 3);
  const rainVel = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i += 1) {
    rainPos[i * 3] = (Math.random() - 0.5) * 2.4;
    rainPos[i * 3 + 1] = Math.random() * 2.0;
    rainPos[i * 3 + 2] = -3.35 - Math.random() * 0.7;
    rainVel[i] = 0.015 + Math.random() * 0.02;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({ color: "#8eb8ff", size: 0.04, transparent: true, opacity: 0.55 })
  );
  group.add(rain);

  const steamCount = 15;
  const steamPos = new Float32Array(steamCount * 3);
  const steamLife = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i += 1) {
    steamPos[i * 3] = 0;
    steamPos[i * 3 + 1] = 0;
    steamPos[i * 3 + 2] = 0;
    steamLife[i] = Math.random();
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPos, 3));
  const steam = new THREE.Points(
    steamGeo,
    new THREE.PointsMaterial({
      color: "#ffffff",
      size: 0.065,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    })
  );
  group.add(steam);

  const heartTex = makeHeartTexture();
  const heartMat = new THREE.SpriteMaterial({ map: heartTex, transparent: true, opacity: 0 });
  const hearts = [];
  for (let i = 0; i < 5; i += 1) {
    const s = new THREE.Sprite(heartMat.clone());
    s.scale.set(0.16, 0.16, 0.16);
    s.visible = false;
    group.add(s);
    hearts.push({ sprite: s, life: 0, velocity: new THREE.Vector3() });
  }

  const steamOrigin = new THREE.Vector3(0, 1, 0);

  return {
    setSteamOrigin(v3) {
      steamOrigin.copy(v3);
    },
    burstSteam() {
      for (let i = 0; i < steamCount; i += 1) {
        steamLife[i] = Math.random() * 0.2;
      }
    },
    spawnHearts(at) {
      hearts.forEach((h, i) => {
        h.life = 1;
        h.sprite.visible = true;
        h.sprite.material.opacity = 0.95;
        h.sprite.position.copy(at);
        h.sprite.position.x += (i - 2) * 0.06;
        h.velocity.set((Math.random() - 0.5) * 0.005, 0.01 + Math.random() * 0.005, (Math.random() - 0.5) * 0.005);
      });
    },
    update(delta) {
      const dustAttr = dust.geometry.attributes.position;
      for (let i = 0; i < dustCount; i += 1) {
        dustPos[i * 3] += dustVel[i].x;
        dustPos[i * 3 + 1] += dustVel[i].y;
        dustPos[i * 3 + 2] += dustVel[i].z;
        if (dustPos[i * 3 + 1] > 3.8) dustPos[i * 3 + 1] = 0.2;
      }
      dustAttr.needsUpdate = true;

      const rainAttr = rain.geometry.attributes.position;
      for (let i = 0; i < rainCount; i += 1) {
        rainPos[i * 3 + 1] -= rainVel[i];
        if (rainPos[i * 3 + 1] < -0.7) {
          rainPos[i * 3 + 1] = 1.9;
          rainPos[i * 3] = (Math.random() - 0.5) * 2.2;
        }
      }
      rainAttr.needsUpdate = true;

      const steamAttr = steam.geometry.attributes.position;
      for (let i = 0; i < steamCount; i += 1) {
        steamLife[i] += delta * 0.18;
        if (steamLife[i] > 1) steamLife[i] = 0;
        const t = steamLife[i];
        steamPos[i * 3] = steamOrigin.x + Math.sin((i + t * 8) * 1.1) * 0.03;
        steamPos[i * 3 + 1] = steamOrigin.y + t * 0.35;
        steamPos[i * 3 + 2] = steamOrigin.z + Math.cos((i + t * 4) * 0.9) * 0.02;
      }
      steamAttr.needsUpdate = true;

      hearts.forEach((h) => {
        if (h.life <= 0) {
          h.sprite.visible = false;
          return;
        }
        h.life -= delta * 1.5;
        h.sprite.position.add(h.velocity);
        h.sprite.material.opacity = Math.max(0, h.life);
        h.sprite.scale.multiplyScalar(1 + delta * 0.35);
        if (h.life <= 0) {
          h.sprite.visible = false;
          h.sprite.scale.set(0.16, 0.16, 0.16);
        }
      });
    }
  };
}
