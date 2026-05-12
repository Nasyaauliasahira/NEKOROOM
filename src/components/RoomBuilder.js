import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const ROOM = { width: 8, height: 4, depth: 6 };

/* ─────────────────────────── HELPERS ─────────────────────────── */

function makeCanvasTexture(draw, width = 512, height = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addVertexWarmth(geometry, floorY = 0.2) {
  geometry.computeBoundingBox();
  const colors = [];
  const pos = geometry.attributes.position;
  const minY = geometry.boundingBox.min.y;
  const maxY = geometry.boundingBox.max.y;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const yN = (y - minY) / Math.max(maxY - minY, 0.001);
    const w = THREE.MathUtils.clamp(0.82 - yN * 0.25 + floorY * 0.04, 0.45, 1);
    colors.push(0.95 * w, 0.88 * w, 0.83 * w);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

/* ─────────────────────────── TEXTURES ─────────────────────────── */

function createWoodTexture() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#4a3020";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 48; i++) {
      const y = (h / 48) * i;
      ctx.fillStyle = i % 3 === 0 ? "#5a3a28" : i % 3 === 1 ? "#62412e" : "#583825";
      ctx.fillRect(0, y, w, h / 48 + 1);
      // grain lines
      ctx.strokeStyle = `rgba(20,10,5,${0.12 + Math.random() * 0.08})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, y + 1 + Math.random() * 2);
      ctx.bezierCurveTo(w * 0.3, y + Math.random() * 3, w * 0.7, y + Math.random() * 3, w, y + 1 + Math.random() * 2);
      ctx.stroke();
    }
    // subtle knots
    for (let k = 0; k < 3; k++) {
      const kx = 80 + Math.random() * (w - 160);
      const ky = 80 + Math.random() * (h - 160);
      const grd = ctx.createRadialGradient(kx, ky, 4, kx, ky, 28);
      grd.addColorStop(0, "rgba(30,15,8,0.35)");
      grd.addColorStop(1, "rgba(30,15,8,0)");
      ctx.fillStyle = grd;
      ctx.fillRect(kx - 30, ky - 30, 60, 60);
    }
  });
  tex.repeat.set(6, 4);
  return tex;
}

function createWallTexture() {
  const tex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#f7f4ef";
    ctx.fillRect(0, 0, w, h);
    // very subtle surface grain so the wall stays white without looking flat
    for (let i = 0; i < 1800; i++) {
      const c = 242 + Math.random() * 10;
      ctx.fillStyle = `rgba(${c},${c},${c - 2},0.028)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    // barely visible seams
    for (let y = 0; y < h; y += 96) {
      ctx.strokeStyle = "rgba(220,215,208,0.04)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(w, y);
      ctx.stroke();
    }
  });
  tex.repeat.set(4, 2.5);
  return tex;
}

function createCeilingTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#1e1430";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const c = 28 + Math.random() * 14;
      ctx.fillStyle = `rgba(${c},${c - 4},${c + 8},0.18)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

function createRugTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = "#6a3f72";
    ctx.fillRect(0, 0, w, h);
    // diamond pattern
    ctx.strokeStyle = "rgba(255,220,255,0.18)";
    ctx.lineWidth = 2;
    const step = 40;
    for (let x = -step; x < w + step; x += step) {
      for (let y = -step; y < h + step; y += step) {
        ctx.beginPath();
        ctx.moveTo(x, y - step / 2);
        ctx.lineTo(x + step / 2, y);
        ctx.lineTo(x, y + step / 2);
        ctx.lineTo(x - step / 2, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.strokeStyle = "rgba(255,190,230,0.25)";
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeRect(28, 28, w - 56, h - 56);
  }, 512, 256);
}

function createPosterTexture(seed = 0) {
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `hsl(${255 + seed * 30},58%,18%)`);
    g.addColorStop(0.5, `hsl(${290 + seed * 20},60%,28%)`);
    g.addColorStop(1, `hsl(${320 + seed * 18},65%,45%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // abstract shapes
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 3 === 0 ? "#f5c97a" : i % 3 === 1 ? "#c4a5f5" : "#ff7eb3";
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 50, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.14;
    // grid lines overlay
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 0; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // poster text
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = `bold ${seed === 0 ? 52 : 34}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(seed === 0 ? "DREAM" : "NASYA AULIA SAHIRA", w / 2, h * 0.44);
    ctx.font = "500 18px Quicksand, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText(seed === 0 ? "soft hours · vol.II" : "cozy room · personal corner", w / 2, h * 0.54);
  }, 512, 768);
}

function createMonitorTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const draw = (time = 0) => {
    const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    g.addColorStop(0, "#0d1028");
    g.addColorStop(1, "#1e0f38");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // city silhouette
    ctx.fillStyle = "#0a0718";
    for (let i = 0; i < 20; i++) {
      const bx = i * 52;
      const bh = 80 + Math.sin(i * 1.4) * 60 + Math.random() * 40;
      ctx.fillRect(bx, canvas.height - bh, 44, bh);
      // windows on buildings
      ctx.fillStyle = "rgba(255,220,100,0.45)";
      for (let wy = canvas.height - bh + 8; wy < canvas.height - 10; wy += 18) {
        for (let wx = bx + 6; wx < bx + 38; wx += 12) {
          if (Math.random() > 0.35) ctx.fillRect(wx, wy, 6, 8);
        }
      }
      ctx.fillStyle = "#0a0718";
    }

    // moon
    const moonX = 760 + Math.sin(time * 0.08) * 12;
    const moonGlow = ctx.createRadialGradient(moonX, 100, 10, moonX, 100, 90);
    moonGlow.addColorStop(0, "rgba(245,201,122,0.9)");
    moonGlow.addColorStop(0.4, "rgba(245,201,122,0.3)");
    moonGlow.addColorStop(1, "rgba(245,201,122,0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - 90, 10, 180, 180);
    ctx.fillStyle = "#f5dfa0";
    ctx.beginPath();
    ctx.arc(moonX, 100, 42, 0, Math.PI * 2);
    ctx.fill();
    // moon craters
    ctx.fillStyle = "rgba(200,160,60,0.25)";
    [[moonX - 12, 88, 8], [moonX + 14, 112, 5], [moonX - 4, 118, 4]].forEach(([cx, cy, r]) => {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    });

    // stars
    for (let i = 0; i < 60; i++) {
      const sx = (i * 137.5) % canvas.width;
      const sy = (i * 79.3) % 220;
      const alpha = 0.4 + Math.sin(time * 0.5 + i) * 0.3;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    // animated rain streaks on screen
    ctx.strokeStyle = "rgba(160,200,255,0.18)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 30; i++) {
      const rx = (i * 34 + time * 8) % canvas.width;
      const ry = ((i * 89 + time * 60) % (canvas.height * 0.65));
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 2, ry + 14); ctx.stroke();
    }

    // scanline bands
    for (let i = 0; i < 5; i++) {
      const y = 300 + i * 40 + Math.sin(time * 0.18 + i) * 6;
      ctx.fillStyle = i % 2 ? "rgba(255,126,179,0.12)" : "rgba(124,220,255,0.1)";
      ctx.fillRect(0, y, canvas.width, 22);
    }

    // text
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = "bold 48px Nunito, sans-serif";
    ctx.fillText("Neko Night Study", 52, 80);
    ctx.font = "500 22px Quicksand, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.48)";
    ctx.fillText("rain outside  ·  soft focus  ·  warm glow", 54, 116);

    // music bar
    ctx.fillStyle = "rgba(255,126,179,0.55)";
    ctx.fillRect(54, 148, 190, 2);
    const barW = 150 + Math.sin(time * 1.2) * 40;
    const barGrd = ctx.createLinearGradient(54, 0, 54 + barW, 0);
    barGrd.addColorStop(0, "#ff7eb3");
    barGrd.addColorStop(1, "#c4a5f5");
    ctx.fillStyle = barGrd;
    ctx.fillRect(54, 146, barW, 4);

    texture.needsUpdate = true;
  };
  draw();
  return { texture, draw };
}

function createNeonLabel(text, color = "#ff7eb3") {
  return makeCanvasTexture((ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.shadowColor = color;
    ctx.shadowBlur = 36;
    ctx.fillStyle = color;
    ctx.font = "bold 112px Nunito, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // double draw for stronger glow
    ctx.fillText(text, w / 2, h / 2);
    ctx.shadowBlur = 18;
    ctx.fillText(text, w / 2, h / 2);
  }, 1024, 256);
}

function createBookSpineTexture(hue, index) {
  return makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, `hsl(${hue},42%,42%)`);
    g.addColorStop(1, `hsl(${hue + 20},38%,32%)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w, h);
    // title lines
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(w * 0.18, h * 0.12, w * 0.64, 3);
    ctx.fillRect(w * 0.22, h * 0.20, w * 0.56, 2);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(w * 0.28, h * 0.82, w * 0.44, 2);
  }, 64, 256);
}

function createCityBackdropTexture() {
  return makeCanvasTexture((ctx, w, h) => {
    // deep night sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, "#080c1e");
    sky.addColorStop(1, "#0e1635");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.55);

    // ground glow
    const ground = ctx.createLinearGradient(0, h * 0.55, 0, h);
    ground.addColorStop(0, "#0f1228");
    ground.addColorStop(1, "#060810");
    ctx.fillStyle = ground;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    // stars
    for (let i = 0; i < 90; i++) {
      const sx = Math.random() * w;
      const sy = Math.random() * h * 0.42;
      const sr = 0.5 + Math.random() * 1.2;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }

    // buildings
    const buildingColors = ["#0d1025", "#0c1020", "#0f1228", "#090d1c"];
    for (let i = 0; i < 28; i++) {
      const bx = (w / 28) * i - 4;
      const bw = (w / 28) * 0.85 + Math.random() * 6;
      const bh = h * 0.28 + Math.sin(i * 2.3 + 1) * h * 0.18 + Math.random() * h * 0.08;
      const by = h * 0.55 - bh;
      ctx.fillStyle = buildingColors[i % buildingColors.length];
      ctx.fillRect(bx, by, bw, bh + h * 0.5);

      // windows
      for (let wy = by + 8; wy < h * 0.55 - 6; wy += 14) {
        for (let wx = bx + 4; wx < bx + bw - 4; wx += 10) {
          if (Math.random() > 0.38) {
            const warm = Math.random() > 0.5;
            ctx.fillStyle = warm ? `rgba(255,220,130,${0.3 + Math.random() * 0.45})` : `rgba(120,190,255,${0.25 + Math.random() * 0.35})`;
            ctx.fillRect(wx, wy, 5, 7);
          }
        }
      }
    }

    // distant neon signs on buildings
    const neonColors = ["#ff7eb3", "#7cdbff", "#c4a5f5", "#f5c97a"];
    for (let n = 0; n < 6; n++) {
      const nx = 40 + Math.random() * (w - 80);
      const ny = h * 0.2 + Math.random() * h * 0.28;
      ctx.fillStyle = neonColors[n % neonColors.length];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(nx, ny, 28 + Math.random() * 24, 5);
      ctx.globalAlpha = 1;
    }

    // fog/haze at base of buildings
    const fog = ctx.createLinearGradient(0, h * 0.45, 0, h * 0.62);
    fog.addColorStop(0, "rgba(60,50,100,0)");
    fog.addColorStop(0.5, "rgba(40,35,80,0.22)");
    fog.addColorStop(1, "rgba(20,18,40,0)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, h * 0.45, w, h * 0.2);

    // rain streaks on backdrop
    ctx.strokeStyle = "rgba(140,180,255,0.14)";
    ctx.lineWidth = 0.7;
    for (let r = 0; r < 80; r++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 1.5, ry + 18 + Math.random() * 20);
      ctx.stroke();
    }
  }, 1024, 1024);
}

/* ─────────────────────────── ROOM OBJECTS ─────────────────────────── */

function buildBed(root) {
  const group = new THREE.Group();
  // Repositioned to right side back corner for cozy nook, away from front view clutter
  group.position.set(2.82, 0, -1.72);

  const bedMat = new THREE.MeshStandardMaterial({ color: "#6e4e40", roughness: 0.82, metalness: 0.04 });
  // frame
  const frame = new THREE.Mesh(addVertexWarmth(new THREE.BoxGeometry(2.58, 0.46, 1.9)), new THREE.MeshStandardMaterial({ color: "#6e4e40", roughness: 0.8, vertexColors: true }));
  frame.position.y = 0.24; frame.castShadow = true; frame.receiveShadow = true;
  // headboard with detail
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.72, 0.1), bedMat);
  headboard.position.set(0, 0.68, -0.95);
  headboard.castShadow = true;
  // headboard panels (decorative inset)
  for (let p = 0; p < 3; p++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.5, 0.04), new THREE.MeshStandardMaterial({ color: "#7a5848", roughness: 0.78 }));
    panel.position.set(-0.8 + p * 0.8, 0.68, -0.89);
    group.add(panel);
  }
  // footboard
  const footboard = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.38, 0.08), bedMat);
  footboard.position.set(0, 0.5, 0.96);

  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.28, 1.74), new THREE.MeshStandardMaterial({ color: "#e8dff6", roughness: 0.93 }));
  mattress.position.y = 0.53; mattress.castShadow = true;

  // blanket with more wrinkle geometry
  const blanketGeo = new THREE.PlaneGeometry(2.34, 1.22, 28, 18);
  const bPos = blanketGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i), y = bPos.getY(i);
    bPos.setZ(i, Math.sin(x * 5.5) * 0.04 + Math.cos(y * 4.2) * 0.05 + Math.sin(x * 2 + y * 3) * 0.03 + (Math.random() - 0.5) * 0.02);
  }
  blanketGeo.computeVertexNormals();
  const blanket = new THREE.Mesh(blanketGeo, new THREE.MeshStandardMaterial({ color: "#b49acc", roughness: 0.97, side: THREE.DoubleSide }));
  blanket.rotation.x = -Math.PI / 2;
  blanket.position.set(0, 0.72, 0.18);

  // folded blanket edge
  const blanketFold = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 0.18), new THREE.MeshStandardMaterial({ color: "#c4afd8", roughness: 0.95 }));
  blanketFold.position.set(0, 0.76, -0.42);

  // pillows — varied shapes
  const pillowConfigs = [
    { pos: [-0.64, 0.78, -0.66], color: "#fff6ee", rx: 0, ry: 0 },
    { pos: [0.0, 0.78, -0.66], color: "#f7ebff", rx: 0, ry: 0.08 },
    { pos: [0.64, 0.78, -0.66], color: "#e8efff", rx: 0, ry: -0.06 },
    { pos: [-0.3, 0.84, -0.73], color: "#ffdcee", rx: 0.1, ry: 0.12 }, // small accent pillow
  ];
  pillowConfigs.forEach(({ pos, color, rx, ry }) => {
    const pGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.48, 18);
    const p = new THREE.Mesh(pGeo, new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
    p.rotation.z = Math.PI / 2;
    p.rotation.y = ry; p.rotation.x = rx;
    p.position.set(...pos);
    p.scale.set(1, 0.72, 1);
    p.castShadow = true;
    group.add(p);
  });

  // small stuffed animal on bed
  const stuffedBody = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), new THREE.MeshStandardMaterial({ color: "#f5dcc8", roughness: 0.95 }));
  stuffedBody.scale.set(1.1, 0.9, 1);
  stuffedBody.position.set(0.74, 0.83, -0.46);
  const stuffedHead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshStandardMaterial({ color: "#f5dcc8", roughness: 0.95 }));
  stuffedHead.position.set(0.74, 0.92, -0.4);
  for (let e = 0; e < 2; e++) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshStandardMaterial({ color: "#f5d0b8", roughness: 0.96 }));
    ear.position.set(0.74 + (e === 0 ? -0.048 : 0.048), 0.98, -0.4);
    group.add(ear);
  }
  group.add(stuffedBody, stuffedHead);

  group.add(frame, headboard, footboard, mattress, blanket, blanketFold);
  root.add(group);
  return group;
}

function buildCat(bedGroup) {
  const catGroup = new THREE.Group();
  // Bed-local placement keeps the cat on the mattress instead of drifting off-room.
  catGroup.position.set(0.32, 0.92, 0.26);
  catGroup.rotation.y = -0.95;
  catGroup.scale.set(1.08, 1.03, 1.04);

  const furMat = new THREE.MeshStandardMaterial({ color: "#d9c0b2", roughness: 0.86, emissive: "#8a5b4a", emissiveIntensity: 0.03 });
  const innerMat = new THREE.MeshStandardMaterial({ color: "#f0d2c0", roughness: 0.9, emissive: "#a06a58", emissiveIntensity: 0.02 });

  // body — curled sleeping shape
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), furMat);
  body.scale.set(1.44, 0.74, 1.04);
  body.rotation.z = -0.24;

  // head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), furMat);
  head.position.set(0.24, 0.06, 0.02);
  head.scale.set(1, 0.9, 1);
  head.rotation.z = 0.12;

  // ears
  const earGeo = new THREE.ConeGeometry(0.055, 0.1, 6);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(0.18, 0.19, -0.02); earL.rotation.z = -0.22;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.29, 0.19, 0.04); earR.rotation.z = 0.18;
  const earInnerL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 6), innerMat);
  earInnerL.position.set(0.18, 0.19, -0.02); earInnerL.rotation.z = -0.22;
  const earInnerR = earInnerL.clone();
  earInnerR.position.set(0.29, 0.19, 0.04); earInnerR.rotation.z = 0.18;

  // snout bump
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshStandardMaterial({ color: "#e0c5b5", roughness: 0.95 }));
  snout.position.set(0.35, 0.03, 0.02); snout.scale.set(1.2, 0.7, 0.9);

  // nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshStandardMaterial({ color: "#e89abc", roughness: 0.8 }));
  nose.position.set(0.38, 0.05, 0.02);

  // eyes (closed — sleeping)
  for (let e = 0; e < 2; e++) {
    const eyeBase = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshStandardMaterial({ color: "#3a2a20", roughness: 0.5 }));
    eyeBase.position.set(0.34, 0.11, 0.0 + e * 0.08);
    eyeBase.scale.set(0.5, 0.2, 1);
    catGroup.add(eyeBase);
  }

  // tail curled around body
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, -0.03, 0.1),
    new THREE.Vector3(0.3, 0.0, 0.19),
    new THREE.Vector3(0.15, 0.04, 0.26),
    new THREE.Vector3(-0.03, 0.06, 0.24),
    new THREE.Vector3(-0.12, 0.04, 0.14),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.026, 8, false), furMat);

  // tail tip slightly lighter
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), innerMat);
  tailTip.position.set(-0.12, 0.04, 0.14);

  // paws tucked under
  for (let p = 0; p < 2; p++) {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), furMat);
    paw.scale.set(1.2, 0.55, 0.9);
    paw.position.set(0.24 + p * 0.1, -0.05, 0.05 + p * 0.08);
    catGroup.add(paw);
  }

  catGroup.add(body, head, earL, earR, earInnerL, earInnerR, snout, nose, tail, tailTip);
  bedGroup.add(catGroup);
  return { catGroup, catBody: body, catHead: head, catEarL: earL, catEarR: earR, catTail: tail, catTailTip: tailTip };
}

function buildDesk(root) {
  const deskGroup = new THREE.Group();
  // Repositioned directly under window for functional study area with natural light narrative
  deskGroup.position.set(-0.1, 0, -2.2);

  const deskMat = new THREE.MeshStandardMaterial({ color: "#5a3a28", roughness: 0.72, metalness: 0.06 });
  const metalMat = new THREE.MeshStandardMaterial({ color: "#2a2538", roughness: 0.42, metalness: 0.65 });

  // desk surface A (main)
  const deskTopA = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.9), deskMat);
  deskTopA.position.set(0, 0.82, 0); deskTopA.castShadow = true; deskTopA.receiveShadow = true;

  // desk surface B (L-wing)
  const deskTopB = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.45), deskMat);
  deskTopB.position.set(-0.66, 0.82, 0.28); deskTopB.castShadow = true;

  // desk edge bevel strips (add definition)
  const edgeGeo = new THREE.BoxGeometry(2.4, 0.025, 0.025);
  const edgeFront = new THREE.Mesh(edgeGeo, new THREE.MeshStandardMaterial({ color: "#7a5035", roughness: 0.6 }));
  edgeFront.position.set(0, 0.875, 0.45);
  deskGroup.add(edgeFront);

  // under-desk cable tray
  const cableTray = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.12), metalMat);
  cableTray.position.set(0.1, 0.62, -0.28);
  deskGroup.add(cableTray);

  // legs
  const legGeo = new THREE.BoxGeometry(0.12, 0.78, 0.12);
  [
    [1.08, 0.39, -0.35], [-1.08, 0.39, -0.35],
    [1.08, 0.39, 0.35], [-0.08, 0.39, 0.92]
  ].forEach(p => {
    const leg = new THREE.Mesh(legGeo, deskMat);
    leg.position.set(p[0], p[1], p[2]); leg.castShadow = true;
    deskGroup.add(leg);
  });
  // cross brace
  const brace = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.06), deskMat);
  brace.position.set(0, 0.38, -0.33);
  deskGroup.add(brace);

  deskGroup.add(deskTopA, deskTopB);

  // ── MONITOR ──
  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.62, 0.08), metalMat);
  monitorFrame.position.set(0.1, 1.24, -0.25); monitorFrame.castShadow = true;
  // monitor bezel detail — thin inner frame
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.56, 0.04), new THREE.MeshStandardMaterial({ color: "#181622", roughness: 0.5 }));
  bezel.position.set(0.1, 1.24, -0.22);
  deskGroup.add(monitorFrame, bezel);

  const screenAnim = createMonitorTexture();
  const monitorScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.5),
    new THREE.MeshStandardMaterial({ map: screenAnim.texture, emissive: "#8ad8ff", emissiveIntensity: 1.4 })
  );
  monitorScreen.position.set(0.1, 1.24, -0.2);
  deskGroup.add(monitorScreen);

  const monitorStand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.38, 0.07), metalMat);
  monitorStand.position.set(0.1, 0.99, -0.26);
  const monitorBase = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.24), metalMat);
  monitorBase.position.set(0.1, 0.83, -0.24);
  deskGroup.add(monitorStand, monitorBase);

  // ── KEYBOARD ──
  const keyboardBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.2), new THREE.MeshStandardMaterial({ color: "#1e1b2e", roughness: 0.7 }));
  keyboardBase.position.set(0.1, 0.851, 0.065);
  keyboardBase.castShadow = true;
  deskGroup.add(keyboardBase);

  const keyboardRows = [];
  const keyMats = [];
  for (let row = 0; row < 4; row++) {
    const rowGeos = [];
    const keysInRow = row === 0 ? 14 : row === 3 ? 8 : 13;
    for (let col = 0; col < keysInRow; col++) {
      const kw = row === 3 && col > 1 ? 0.065 + (col === 3 ? 0.1 : 0) : 0.048;
      const g = new THREE.BoxGeometry(kw, 0.018, 0.044);
      const kx = row === 3 ? (-0.2 + col * 0.056 + (col > 3 ? 0.1 : 0)) : (-0.24 + col * 0.038);
      g.translate(kx, 0, -0.018 + row * 0.046);
      rowGeos.push(g);
    }
    const merged = mergeGeometries(rowGeos);
    const mat = new THREE.MeshStandardMaterial({
      color: "#23213a",
      emissive: new THREE.Color().setHSL(0.72 - row * 0.09, 0.85, 0.45),
      emissiveIntensity: 0.42,
      roughness: 0.65,
    });
    const rowMesh = new THREE.Mesh(merged, mat);
    rowMesh.position.set(0.1, 0.863, 0.07);
    keyboardRows.push(rowMesh);
    keyMats.push(mat);
    deskGroup.add(rowMesh);
  }

  // ── MOUSEPAD + MOUSE ──
  const mousePad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.3), new THREE.MeshStandardMaterial({ color: "#1c1929", roughness: 0.92 }));
  mousePad.position.set(0.64, 0.837, 0.04);
  const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.11), new THREE.MeshStandardMaterial({ color: "#141224", roughness: 0.55, metalness: 0.25 }));
  mouse.position.set(0.64, 0.853, 0.04); mouse.castShadow = true;
  // mouse scroll wheel
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.025, 8), new THREE.MeshStandardMaterial({ color: "#4a4060", roughness: 0.4 }));
  scroll.position.set(0.64, 0.87, -0.01); scroll.rotation.x = Math.PI / 2;
  deskGroup.add(mousePad, mouse, scroll);

  // ── DESK LAMP ──
  const lampMat = new THREE.MeshStandardMaterial({ color: "#3a2e40", roughness: 0.5, metalness: 0.1 });
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 18), lampMat);
  lampBase.position.set(1.02, 0.86, -0.22);
  // arm joint
  const lampJoint1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), lampMat);
  lampJoint1.position.set(1.02, 0.92, -0.22);
  const lampArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.03), lampMat);
  lampArm1.position.set(0.99, 1.06, -0.22); lampArm1.rotation.z = -0.28;
  const lampJoint2 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), lampMat);
  lampJoint2.position.set(0.9, 1.22, -0.22);
  const lampArm2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.03), lampMat);
  lampArm2.position.set(0.88, 1.34, -0.22); lampArm2.rotation.z = 0.2;
  const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 16, 1, true), lampMat);
  lampHead.position.set(0.86, 1.48, -0.22); lampHead.rotation.x = Math.PI * 0.55;
  // lamp interior emissive
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: "#f5c97a", emissive: "#f5c97a", emissiveIntensity: 2.5 }));
  lampBulb.position.set(0.86, 1.45, -0.22);
  deskGroup.add(lampBase, lampJoint1, lampArm1, lampJoint2, lampArm2, lampHead, lampBulb);

  // ── LED STRIP UNDER DESK ──
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.018, 0.035),
    new THREE.MeshStandardMaterial({ color: "#ff7eb3", emissive: "#ff7eb3", emissiveIntensity: 0.6, roughness: 0.28 })
  );
  ledStrip.position.set(0.05, 0.52, -0.41);
  deskGroup.add(ledStrip);

  // ── COFFEE CUP ──
  const cup = new THREE.Group();
  cup.position.set(0.44, 0.84, -0.2);
  const cupMat = new THREE.MeshStandardMaterial({ color: "#f0e6da", roughness: 0.38 });
  const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.1, 18, 1, true), cupMat);
  const cupBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 16), cupMat);
  cupBottom.position.y = -0.052;
  const cupTop = new THREE.Mesh(new THREE.RingGeometry(0.035, 0.065, 18), new THREE.MeshStandardMaterial({ color: "#6b3f2a", roughness: 0.4 }));
  cupTop.rotation.x = -Math.PI / 2; cupTop.position.y = 0.05;
  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 7, 16, Math.PI * 1.4), cupMat);
  cupHandle.position.set(0.068, 0.01, 0); cupHandle.rotation.z = Math.PI / 2;
  // saucer
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.015, 16), new THREE.MeshStandardMaterial({ color: "#ede0d4", roughness: 0.4 }));
  saucer.position.y = -0.058;
  // spoon
  const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.012, 0.18, 8), new THREE.MeshStandardMaterial({ color: "#c0b0a0", roughness: 0.35, metalness: 0.55 }));
  spoon.position.set(0.09, 0.06, 0.02); spoon.rotation.z = 0.4; spoon.rotation.x = 0.12;
  cup.add(cupOuter, cupBottom, cupTop, cupHandle, saucer, spoon);
  cup.castShadow = true;
  deskGroup.add(cup);

  // coffee stain ring
  const stain = new THREE.Mesh(new THREE.RingGeometry(0.076, 0.1, 20), new THREE.MeshStandardMaterial({ color: "#7a4e3a", transparent: true, opacity: 0.14, roughness: 1, side: THREE.DoubleSide }));
  stain.rotation.x = -Math.PI / 2; stain.position.set(0.44, 0.836, -0.2);
  deskGroup.add(stain);

  // ── VINYL PLAYER ──
  const vinyl = new THREE.Group();
  vinyl.position.set(-0.56, 0.84, -0.24);
  const vinylBaseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.36), new THREE.MeshStandardMaterial({ color: "#28202e", roughness: 0.78 }));
  // base feet
  for (let f = 0; f < 4; f++) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.02, 8), new THREE.MeshStandardMaterial({ color: "#1a1520", roughness: 0.5 }));
    foot.position.set(-0.16 + (f % 2) * 0.32, -0.04, -0.12 + Math.floor(f / 2) * 0.24);
    vinyl.add(foot);
  }
  const vinylDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 36), new THREE.MeshStandardMaterial({ color: "#0d0d10", roughness: 0.35, metalness: 0.55 }));
  vinylDisc.position.set(-0.06, 0.042, 0);
  // vinyl grooves
  for (let g = 1; g <= 5; g++) {
    const groove = new THREE.Mesh(new THREE.RingGeometry(0.03 + g * 0.016, 0.032 + g * 0.016, 32), new THREE.MeshStandardMaterial({ color: "#1a1a1f", roughness: 0.6, side: THREE.DoubleSide }));
    groove.rotation.x = -Math.PI / 2; groove.position.set(-0.06, 0.05, 0);
    vinyl.add(groove);
  }
  const vinylCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 16), new THREE.MeshStandardMaterial({ color: "#ff7eb3", emissive: "#ff7eb3", emissiveIntensity: 0.32 }));
  vinylCenter.position.set(-0.06, 0.05, 0);
  const tonearm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 8), new THREE.MeshStandardMaterial({ color: "#c0b4c8", roughness: 0.32, metalness: 0.7 }));
  tonearm.position.set(0.1, 0.06, -0.04); tonearm.rotation.z = -0.5;
  const tonearmHead = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.04), new THREE.MeshStandardMaterial({ color: "#a0a0b0", roughness: 0.4, metalness: 0.6 }));
  tonearmHead.position.set(0.0, 0.055, -0.04);
  const tonearmPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10), new THREE.MeshStandardMaterial({ color: "#3a3048", roughness: 0.5 }));
  tonearmPivot.position.set(0.16, 0.052, 0.04);
  vinyl.add(vinylBaseMesh, vinylDisc, vinylCenter, tonearm, tonearmHead, tonearmPivot);
  deskGroup.add(vinyl);

  // ── HEADPHONES ──
  const headphones = new THREE.Group();
  const hpMat = new THREE.MeshStandardMaterial({ color: "#1e1928", roughness: 0.45, metalness: 0.35 });
  const hpCushMat = new THREE.MeshStandardMaterial({ color: "#2c2640", roughness: 0.75 });
  const headBand = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 22, Math.PI), hpMat);
  headBand.rotation.y = Math.PI / 2;
  for (let side = 0; side < 2; side++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.028, 14), hpCushMat);
    cup.rotation.z = Math.PI / 2; cup.position.set(side === 0 ? -0.11 : 0.11, 0, 0);
    const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.022, 14), hpMat);
    cupOuter.rotation.z = Math.PI / 2; cupOuter.position.set(side === 0 ? -0.118 : 0.118, 0, 0);
    headphones.add(cup, cupOuter);
  }
  headphones.add(headBand);
  headphones.position.set(-0.1, 0.91, 0.26); headphones.rotation.z = -0.18;
  deskGroup.add(headphones);

  // ── SODA CANS ──
  const cans = new THREE.Group();
  const canColors = [["#ff93bc", "#ff7eb3"], ["#7bc7ff", "#6ab0ef"]];
  for (let i = 0; i < 2; i++) {
    const canMat = new THREE.MeshStandardMaterial({ color: canColors[i][0], emissive: canColors[i][1], emissiveIntensity: 0.14, roughness: 0.3 });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.036, 0.115, 16), canMat);
    // can top
    const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.01, 14), new THREE.MeshStandardMaterial({ color: "#c8c0d8", roughness: 0.3, metalness: 0.6 }));
    canTop.position.y = 0.062;
    canBody.add(canTop);
    canBody.position.set(0.22 + i * 0.09, 0.88, 0.16 + i * 0.02);
    canBody.castShadow = true;
    cans.add(canBody);
  }
  deskGroup.add(cans);

  // ── CABLE from mouse ──
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.68, 0.84, 0.08),
    new THREE.Vector3(0.58, 0.79, 0.18),
    new THREE.Vector3(0.44, 0.76, 0.14),
    new THREE.Vector3(0.3, 0.75, 0.0),
    new THREE.Vector3(0.18, 0.77, -0.12),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 28, 0.007, 7, false), new THREE.MeshStandardMaterial({ color: "#201830", roughness: 0.88 }));
  deskGroup.add(cable);

  // ── SCATTERED PAPERS ──
  const papers = new THREE.Group();
  const paperGeo = new THREE.PlaneGeometry(0.22, 0.28);
  for (let p = 0; p < 3; p++) {
    const paper = new THREE.Mesh(paperGeo, new THREE.MeshStandardMaterial({ color: p === 0 ? "#f8f4ef" : "#fff8f2", roughness: 0.95, side: THREE.DoubleSide }));
    paper.rotation.x = -Math.PI / 2;
    paper.rotation.z = (-0.18 + p * 0.08);
    paper.position.set(-0.34 + p * 0.16, 0.837, 0.04 + p * 0.05);
    papers.add(paper);
  }
  deskGroup.add(papers);

  // ── ERASER ──
  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.022, 0.025), new THREE.MeshStandardMaterial({ color: "#ffb5c5", roughness: 0.85 }));
  eraser.position.set(-0.16, 0.85, 0.1);
  eraser.rotation.y = 0.3;
  deskGroup.add(eraser);

  // ── PENCIL ──
  const pencilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.06, 0.845, 0.08),
    new THREE.Vector3(0.08, 0.845, 0.08),
  ]);
  const pencil = new THREE.Mesh(new THREE.TubeGeometry(pencilCurve, 2, 0.005, 6, false), new THREE.MeshStandardMaterial({ color: "#f5d47a", roughness: 0.7 }));
  deskGroup.add(pencil);

  // ── SMALL FIGURINE / TOY ──
  const figureGroup = new THREE.Group();
  figureGroup.position.set(-0.94, 0.838, -0.3);
  const figBody = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.08, 10), new THREE.MeshStandardMaterial({ color: "#c4a5f5", roughness: 0.75 }));
  const figHead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), new THREE.MeshStandardMaterial({ color: "#f5dcc0", roughness: 0.85 }));
  figHead.position.y = 0.06;
  figureGroup.add(figBody, figHead);
  deskGroup.add(figureGroup);

  // ── CHAIR with more detail ──
  const chairGroup = new THREE.Group();
  // Repositioned to work with new desk location under window
  chairGroup.position.set(0.46, 0, 1.02);
  chairGroup.rotation.y = Math.PI;
  const seatMat = new THREE.MeshStandardMaterial({ color: "#7a5585", roughness: 0.84 });
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), seatMat);
  chairSeat.position.y = 0.55;
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.58, 0.08), seatMat);
  chairBack.position.set(0, 0.91, -0.27);
  // back cushion
  const backCushion = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.05), new THREE.MeshStandardMaterial({ color: "#8d6096", roughness: 0.86 }));
  backCushion.position.set(0, 0.91, -0.24);
  // arm rests
  for (let a = 0; a < 2; a++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.5), seatMat);
    arm.position.set(a === 0 ? -0.27 : 0.27, 0.72, -0.04);
    chairGroup.add(arm);
  }
  // base cylinder + wheels
  const chairPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 10), new THREE.MeshStandardMaterial({ color: "#3a3045", roughness: 0.45, metalness: 0.6 }));
  chairPole.position.y = 0.26;
  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 5), new THREE.MeshStandardMaterial({ color: "#2e2840", roughness: 0.5, metalness: 0.5 }));
  chairBase.position.y = 0.04;
  for (let w = 0; w < 5; w++) {
    const angle = (w / 5) * Math.PI * 2;
    const wheel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshStandardMaterial({ color: "#201a2c", roughness: 0.7 }));
    wheel.position.set(Math.cos(angle) * 0.29, 0.03, Math.sin(angle) * 0.29);
    chairGroup.add(wheel);
  }
  chairGroup.add(chairSeat, chairBack, backCushion, chairPole, chairBase);
  deskGroup.add(chairGroup);

  root.add(deskGroup);

  return {
    deskGroup, monitorScreen, vinyl, vinylDisc, lamp: lampHead, lampBulb,
    ledStrip, cup, headphones, cans, cable, stain,
    keyboardRows, keyMats, screenAnim, chairGroup,
    steamOrigin: new THREE.Vector3(0.44 + (-0.1), 1.05, -0.2 + (-2.2))
  };
}

function buildBookshelf(root) {
  const shelf = new THREE.Group();
  // Repositioned to left-back corner as visual balance anchor, creates room division
  shelf.position.set(-3.2, 0, -1.8);
  shelf.rotation.y = Math.PI / 2;

  const shelfMat = new THREE.MeshStandardMaterial({ color: "#4e3628", roughness: 0.82 });
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.7, 0.26), shelfMat);
  shelfFrame.position.set(0, 1.35, 0);
  shelf.add(shelfFrame);

  // back panel slightly different
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.58, 0.04), new THREE.MeshStandardMaterial({ color: "#3e2b1e", roughness: 0.9 }));
  backPanel.position.set(0, 1.35, -0.11);
  shelf.add(backPanel);

  const books = [];
  const decorItems = [];
  const spineHues = [260, 195, 340, 25, 145, 50, 210, 300, 160, 80];

  for (let row = 0; row < 3; row++) {
    const plankY = 0.52 + row * 0.75;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.065, 0.28), shelfMat);
    plank.position.set(0, plankY, 0.02);
    shelf.add(plank);

    // divider
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.22), shelfMat);
    divider.position.set(0.62, plankY + 0.35, 0.02);
    shelf.add(divider);

    // books with individual textures
    let xOff = -0.96;
    for (let b = 0; b < 12 + row; b++) {
      const bookH = 0.24 + Math.random() * 0.2;
      const bookW = 0.085 + Math.random() * 0.04;
      const hue = spineHues[(b + row * 4) % spineHues.length];
      const bookMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(hue / 360, 0.44, 0.46), roughness: 0.87 });
      const book = new THREE.Mesh(new THREE.BoxGeometry(bookW, bookH, 0.2), bookMat);
      book.position.set(xOff + bookW / 2, plankY + 0.035 + bookH / 2, 0.02);
      book.rotation.y = (Math.random() - 0.5) * 0.06;
      book.castShadow = true;
      shelf.add(book);
      books.push(book);
      xOff += bookW + 0.005;
      if (xOff > 0.54 && row === 0) break;
    }

    // small decor items on shelf
    if (row === 0) {
      // small potted succulent
      const pot2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.07, 10), new THREE.MeshStandardMaterial({ color: "#7a5550", roughness: 0.8 }));
      pot2.position.set(0.82, plankY + 0.069, 0.02);
      const succulent = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), new THREE.MeshStandardMaterial({ color: "#5a9a6a", roughness: 0.75 }));
      succulent.scale.set(1, 0.65, 1); succulent.position.set(0.82, plankY + 0.12, 0.02);
      shelf.add(pot2, succulent);
    }
    if (row === 1) {
      // small bobblehead/figure
      const figB = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.06, 10), new THREE.MeshStandardMaterial({ color: "#c4a5f5", roughness: 0.75 }));
      figB.position.set(0.82, plankY + 0.065, 0.02);
      const figH = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), new THREE.MeshStandardMaterial({ color: "#f5dcc0", roughness: 0.88 }));
      figH.position.set(0.82, plankY + 0.12, 0.02);
      shelf.add(figB, figH);
      decorItems.push(figH);
    }
    if (row === 2) {
      // snow globe
      const globeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 14), new THREE.MeshStandardMaterial({ color: "#4a3848", roughness: 0.6 }));
      globeBase.position.set(0.82, plankY + 0.054, 0.02);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), new THREE.MeshPhysicalMaterial({ color: "#b8d8f0", roughness: 0.08, transmission: 0.82, thickness: 0.1, transparent: true, opacity: 0.55 }));
      globe.position.set(0.82, plankY + 0.12, 0.02);
      shelf.add(globeBase, globe);
    }
  }

  // top of shelf — small items
  const topPot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.1, 12), new THREE.MeshStandardMaterial({ color: "#905050", roughness: 0.8 }));
  topPot.position.set(-0.5, 2.77, 0.02);
  const topPlant = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: "#4e8c5e", roughness: 0.75 }));
  topPlant.scale.set(1.1, 0.75, 1); topPlant.position.set(-0.5, 2.88, 0.02);
  shelf.add(topPot, topPlant);

  root.add(shelf);
  return { shelf, books, decorItems };
}

function buildWindow(root) {
  const windowGroup = new THREE.Group();
  windowGroup.position.set(0, 1.85, -2.85);

  const frameMat = new THREE.MeshStandardMaterial({ color: "#2e2440", roughness: 0.65 });
  const outerFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 0.1), frameMat);
  windowGroup.add(outerFrame);

  // inner frame molding
  const innerFrameH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.08), frameMat);
  innerFrameH.position.y = 0; windowGroup.add(innerFrameH);
  const innerFrameV = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.6, 0.08), frameMat);
  innerFrameV.position.x = 0; windowGroup.add(innerFrameV);

  // window sill
  const sill = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.24), new THREE.MeshStandardMaterial({ color: "#3a2e48", roughness: 0.6 }));
  sill.position.set(0, -0.84, 0.08);
  windowGroup.add(sill);

  // sill decorations
  const sillPot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.08, 12), new THREE.MeshStandardMaterial({ color: "#885050", roughness: 0.8 }));
  sillPot.position.set(0.75, -0.78, 0.1);
  const sillPlant = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: "#5aa070", roughness: 0.75 }));
  sillPlant.scale.set(1, 0.8, 1); sillPlant.position.set(0.75, -0.68, 0.1);
  const sillCandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.1, 10), new THREE.MeshStandardMaterial({ color: "#f0e2d0", roughness: 0.88 }));
  sillCandle.position.set(-0.72, -0.77, 0.1);
  const sillFlame = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.028, 6), new THREE.MeshStandardMaterial({ color: "#f5c97a", emissive: "#f5c97a", emissiveIntensity: 2.5 }));
  sillFlame.position.set(-0.72, -0.66, 0.1);
  windowGroup.add(sillPot, sillPlant, sillCandle, sillFlame);

  // glass panes (4 quadrants for realism)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#8ab8e8", roughness: 0.04, transmission: 0.92, thickness: 0.015,
    transparent: true, opacity: 0.45,
  });
  const glassOffsets = [[-0.49, 0.34], [0.49, 0.34], [-0.49, -0.34], [0.49, -0.34]];
  const glasses = glassOffsets.map(([gx, gy]) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.62), glassMat);
    g.position.set(gx, gy, 0.04); windowGroup.add(g); return g;
  });

  // rain streaks on glass
  const rainGlassTex = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, w, h);
    for (let r = 0; r < 60; r++) {
      const rx = Math.random() * w;
      const ry = Math.random() * h;
      const rl = 18 + Math.random() * 40;
      const alpha = 0.08 + Math.random() * 0.18;
      const grd = ctx.createLinearGradient(rx, ry, rx - 1, ry + rl);
      grd.addColorStop(0, `rgba(180,210,255,${alpha})`);
      grd.addColorStop(0.6, `rgba(160,200,240,${alpha * 0.5})`);
      grd.addColorStop(1, "rgba(140,190,230,0)");
      ctx.strokeStyle = grd;
      ctx.lineWidth = 0.8 + Math.random() * 1.2;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 1.2, ry + rl); ctx.stroke();
    }
  }, 512, 512);
  const rainGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.32), new THREE.MeshStandardMaterial({ map: rainGlassTex, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  rainGlass.position.z = 0.06;
  windowGroup.add(rainGlass);

  // city backdrop
  const cityGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.9),
    new THREE.MeshStandardMaterial({ map: createCityBackdropTexture(), emissive: "#4060a0", emissiveIntensity: 0.18, side: THREE.DoubleSide })
  );
  cityGlow.position.set(0, 0, -0.5);
  windowGroup.add(cityGlow);

  // curtains
  const curtainMat = new THREE.MeshStandardMaterial({ color: "#c8a8e0", roughness: 0.96, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
  const curtainGeo = new THREE.PlaneGeometry(0.9, 1.55, 12, 24);
  const cPos = curtainGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    cPos.setZ(i, Math.sin(x * 14) * 0.04 + Math.sin(x * 6) * 0.015);
  }
  curtainGeo.computeVertexNormals();
  const curtainLeft = new THREE.Mesh(curtainGeo, curtainMat);
  curtainLeft.position.set(-0.48, 0.02, 0.06);
  const curtainRight = new THREE.Mesh(curtainGeo, curtainMat);
  curtainRight.position.set(0.48, 0.02, 0.06);
  curtainRight.rotation.y = Math.PI;
  // curtain rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.24, 8), new THREE.MeshStandardMaterial({ color: "#5a4870", roughness: 0.4, metalness: 0.5 }));
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 0.82, 0.1);
  // rod finials
  for (let f = 0; f < 2; f++) {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshStandardMaterial({ color: "#8870a8", roughness: 0.35, metalness: 0.6 }));
    finial.position.set(f === 0 ? -1.12 : 1.12, 0.82, 0.1);
    windowGroup.add(finial);
  }
  // curtain ties
  for (let t = 0; t < 2; t++) {
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14), new THREE.MeshStandardMaterial({ color: "#d4b8e8", roughness: 0.8 }));
    tie.position.set(t === 0 ? -0.34 : 0.34, -0.22, 0.09);
    tie.rotation.y = Math.PI / 2;
    windowGroup.add(tie);
  }
  windowGroup.add(curtainLeft, curtainRight, rod);

  root.add(windowGroup);
  return { windowGroup, glass: glasses[0], curtainLeft, curtainRight, sillFlame };
}

function buildPlants(root) {
  const plants = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: "#7a5450", roughness: 0.82 });

  // floor plant (tall) - repositioned to right-front corner for visual balance
  const tallPlant = new THREE.Group();
  tallPlant.position.set(3.0, 0, 1.0);
  const tallPot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.22, 14), potMat);
  tallPot.position.y = 0.11;
  // saucer
  const tallSaucer = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 14), new THREE.MeshStandardMaterial({ color: "#6a4440", roughness: 0.85 }));
  tallSaucer.position.y = 0.012;
  // stem + leaves cluster
  const stemMat = new THREE.MeshStandardMaterial({ color: "#3d7048", roughness: 0.75 });
  const leafMat = new THREE.MeshStandardMaterial({ color: "#4e9058", roughness: 0.72 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.58, 8), stemMat);
  stem.position.y = 0.51;
  for (let l = 0; l < 6; l++) {
    const leafShape = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), leafMat);
    leafShape.scale.set(0.5, 1.4, 0.5);
    const angle = (l / 6) * Math.PI * 2;
    leafShape.position.set(Math.cos(angle) * 0.14, 0.7 + l * 0.08, Math.sin(angle) * 0.14);
    leafShape.rotation.z = Math.cos(angle) * 0.4;
    tallPlant.add(leafShape);
  }
  tallPlant.add(tallPot, tallSaucer, stem);
  plants.add(tallPlant);

  // desk corner plant (small succulent) - repositioned to left-front for composition balance
  const deskPlant = new THREE.Group();
  deskPlant.position.set(-2.8, 0.08, 0.25);
  const dp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.14, 12), potMat);
  dp.position.y = 0.07;
  const dp2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: "#5a8870", roughness: 0.7 }));
  dp2.scale.set(1, 0.65, 1); dp2.position.y = 0.18;
  // succulent rosette
  for (let p = 0; p < 7; p++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 5), new THREE.MeshStandardMaterial({ color: "#6aa880", roughness: 0.7 }));
    petal.scale.set(0.8, 0.5, 1.5);
    const a = (p / 7) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.075, 0.22, Math.sin(a) * 0.075);
    petal.rotation.z = Math.cos(a) * 0.5;
    deskPlant.add(petal);
  }
  deskPlant.add(dp, dp2);
  plants.add(deskPlant);

  // hanging plant (more detailed) - repositioned to right side, creates visual depth and framing
  const hangingPlant = new THREE.Group();
  hangingPlant.position.set(3.45, 3.5, -0.8);
  const hPot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.1, 12, 1, true), potMat);
  hPot.position.y = -0.42;
  const hPotBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 12), potMat);
  hPotBottom.position.y = -0.47;
  const macrame = new THREE.Mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.42, 0)]),
    10, 0.006, 5, false),
    new THREE.MeshStandardMaterial({ color: "#d4c4a4", roughness: 0.95 })
  );
  // hanging tendrils
  for (let v = 0; v < 8; v++) {
    const angle = (v / 8) * Math.PI * 2;
    const tendril = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 0.06, -0.48, Math.sin(angle) * 0.06),
        new THREE.Vector3(Math.cos(angle) * 0.14, -0.62 - v * 0.03, Math.sin(angle) * 0.14),
        new THREE.Vector3(Math.cos(angle) * 0.1, -0.82, Math.sin(angle) * 0.1),
      ]), 8, 0.006, 6, false),
      new THREE.MeshStandardMaterial({ color: "#5a9060", roughness: 0.8 })
    );
    hangingPlant.add(tendril);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshStandardMaterial({ color: "#4a8055", roughness: 0.75 }));
    leaf.scale.set(1, 0.4, 1.6);
    leaf.position.set(Math.cos(angle) * 0.11, -0.84, Math.sin(angle) * 0.11);
    hangingPlant.add(leaf);
  }
  hangingPlant.add(hPot, hPotBottom, macrame);
  plants.add(hangingPlant);

  root.add(plants);
  return plants;
}

function buildNeonSigns(root) {
  const neonGroup = new THREE.Group();

  // Primary "no sleep" sign repositioned to right wall to frame bed area
  const sign1 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.25), new THREE.MeshStandardMaterial({ map: createNeonLabel("no sleep ✦", "#ff7eb3"), emissive: "#ff7eb3", emissiveIntensity: 1.2, transparent: true }));
  sign1.position.set(3.85, 2.2, -0.8);
  sign1.rotation.y = -Math.PI / 2;

  // sign backing board
  const backing1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 1.28), new THREE.MeshStandardMaterial({ color: "#1a1228", roughness: 0.8 }));
  backing1.position.set(3.92, 2.2, -0.8);

  // star neon - repositioned to right wall upper corner
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.045 : 0.11;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    i === 0 ? starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const star = new THREE.Mesh(new THREE.ShapeGeometry(starShape), new THREE.MeshStandardMaterial({ color: "#6ca8ff", emissive: "#6ca8ff", emissiveIntensity: 0.85 }));
  star.position.set(3.85, 3.2, -1.5);
  star.rotation.y = -Math.PI / 2;

  // second neon sign - repositioned to back wall above desk area
  const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshStandardMaterial({ map: createNeonLabel("study mode", "#c4a5f5"), emissive: "#c4a5f5", emissiveIntensity: 1.0, transparent: true }));
  sign2.position.set(0, 2.8, -2.75);
  sign2.rotation.y = 0;

  neonGroup.add(sign1, backing1, star, sign2);
  root.add(neonGroup);
  return { neonSign: sign1, sign2, star };
}

function buildStringLights(root) {
  const bulbMat = new THREE.MeshStandardMaterial({ color: "#f5d898", emissive: "#f5c97a", emissiveIntensity: 0.5 });
  const wireMat = new THREE.MeshStandardMaterial({ color: "#2a2035", roughness: 0.9 });
  const stringBulbs = [];

  // main string across ceiling
  const wirePts = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    wirePts.push(new THREE.Vector3(-3.5 + t * 7, 3.6 - Math.sin(t * Math.PI) * 0.12, -2.5 + Math.sin(t * Math.PI * 2) * 0.4));
  }
  const wireCurve = new THREE.CatmullRomCurve3(wirePts);
  const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 60, 0.005, 5, false), wireMat);
  root.add(wireMesh);

  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    const pt = wireCurve.getPoint(t);
    const bMat = bulbMat.clone();
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 7), bMat);
    b.position.copy(pt);
    root.add(b);
    stringBulbs.push(b);

    // small cord from wire to bulb
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4), wireMat);
    cord.position.set(pt.x, pt.y - 0.03, pt.z);
    root.add(cord);
  }

  // second shorter string along side wall
  for (let i = 0; i < 8; i++) {
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 7, 6), bulbMat.clone());
    b2.position.set(-3.7, 3.5 - Math.sin(i * 0.4) * 0.08, -2.0 + i * 0.62);
    root.add(b2);
    stringBulbs.push(b2);
  }

  return stringBulbs;
}

function buildPosters(root) {
  // poster frames
  const frameMat = new THREE.MeshStandardMaterial({ color: "#2a2035", roughness: 0.7 });

  [
    { pos: [3.84, 1.72, 0.6], ry: -Math.PI / 2, w: 0.74, h: 1.04, seed: 1 },
  ].forEach(({ pos, ry, w, h, seed }) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(ry === 0 ? w + 0.02 : 0.02, h + 0.02, ry === 0 ? 0.02 : w + 0.02), frameMat);
    frame.position.set(...pos);
    frame.position.y += 0;
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: createPosterTexture(seed), roughness: 0.94 }));
    poster.rotation.y = ry;
    const pPos = [...pos];
    if (ry === Math.PI / 2) pPos[0] += 0.02;
    else if (ry === -Math.PI / 2) pPos[0] -= 0.02;
    else pPos[2] += 0.02;
    poster.position.set(...pPos);
    root.add(frame, poster);
  });
}

/* ─────────────────────────── STRING LIGHTS WIRE ─────────────────────────── */

function buildFloorDetails(root) {
  // extra rug texture
  const rugMat = new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.95 });
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.022, 1.9), rugMat);
  rug.position.set(0.3, 0.022, 0.85);
  root.add(rug);

  // small floor cushion near bed
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 14), new THREE.MeshStandardMaterial({ color: "#9878b0", roughness: 0.92 }));
  cushion.position.set(1.7, 0.05, 1.05);
  // tufts on cushion
  for (let t = 0; t < 5; t++) {
    const a = (t / 5) * Math.PI * 2;
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), new THREE.MeshStandardMaterial({ color: "#7a5898", roughness: 0.95 }));
    tuft.position.set(1.7 + Math.cos(a) * 0.1, 0.108, 1.05 + Math.sin(a) * 0.1);
    root.add(tuft);
  }
  root.add(cushion);

  // scattered small items: headphone stand on floor near desk? no — small trash bin
  const bin = new THREE.Group();
  bin.position.set(3.15, 0, 0.35);
  const binBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.28, 12, 1, true), new THREE.MeshStandardMaterial({ color: "#2a2538", roughness: 0.7 }));
  const binBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 12), new THREE.MeshStandardMaterial({ color: "#222038", roughness: 0.7 }));
  binBottom.position.y = -0.135;
  bin.add(binBody, binBottom); bin.position.y = 0.14;
  root.add(bin);

  // door on right wall
  const doorGroup = new THREE.Group();
  doorGroup.position.set(3.84, 1.05, 1.8);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 1.0), new THREE.MeshStandardMaterial({ color: "#4a3428", roughness: 0.78 }));
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshStandardMaterial({ color: "#c8b898", roughness: 0.3, metalness: 0.7 }));
  doorKnob.position.set(-0.05, 0, -0.26);
  doorGroup.add(doorPanel, doorKnob);
  root.add(doorGroup);

  // door frame
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: "#382820", roughness: 0.82 });
  const doorFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 1.1), doorFrameMat);
  doorFrameTop.position.set(3.88, 2.1, 1.8);
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 0.08), doorFrameMat);
  doorFrameL.position.set(3.88, 1.06, 1.26);
  const doorFrameR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 0.08), doorFrameMat);
  doorFrameR.position.set(3.88, 1.06, 2.34);
  root.add(doorFrameTop, doorFrameL, doorFrameR);
}

function buildWallDetails(root) {
  // clock on back wall
  const clockGroup = new THREE.Group();
  clockGroup.position.set(1.5, 2.6, -2.82);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 24), new THREE.MeshStandardMaterial({ color: "#f2eee8", roughness: 0.85 }));
  clockFace.rotation.x = Math.PI / 2;
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 24), new THREE.MeshStandardMaterial({ color: "#3a2e40", roughness: 0.55 }));
  clockRim.rotation.x = Math.PI / 2;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.08, 0.012), new THREE.MeshStandardMaterial({ color: "#2a2038" }));
  hourHand.position.set(0, 0, 0.03); hourHand.position.y += 0.04;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.1, 0.012), new THREE.MeshStandardMaterial({ color: "#2a2038" }));
  minHand.position.set(0, 0, 0.03); minHand.position.y += 0.05;
  minHand.rotation.z = 0.8;
  clockGroup.add(clockFace, clockRim, hourHand, minHand);
  root.add(clockGroup);

  // light switch on wall
  const switchPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 0.07), new THREE.MeshStandardMaterial({ color: "#e8e0f0", roughness: 0.75 }));
  switchPlate.position.set(-3.88, 1.6, 1.2);
  const switchToggle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.03), new THREE.MeshStandardMaterial({ color: "#c8c0d8", roughness: 0.6 }));
  switchToggle.position.set(-3.86, 1.6, 1.2);
  root.add(switchPlate, switchToggle);

  // baseboard trim
  const baseboardMat = new THREE.MeshStandardMaterial({ color: "#f0ecf8", roughness: 0.9 });
  [
    { geo: [8.1, 0.12, 0.04], pos: [0, 0.06, -2.88] },
    { geo: [8.1, 0.12, 0.04], pos: [0, 0.06, 2.88] },
    { geo: [0.04, 0.12, 6.0], pos: [-3.88, 0.06, 0] },
    { geo: [0.04, 0.12, 6.0], pos: [3.88, 0.06, 0] },
  ].forEach(({ geo, pos }) => {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(...geo), baseboardMat);
    bb.position.set(...pos);
    root.add(bb);
  });

  // crown molding at ceiling
  const crownMat = new THREE.MeshStandardMaterial({ color: "#e8e0f4", roughness: 0.88 });
  [
    { geo: [8.1, 0.06, 0.04], pos: [0, 3.85, -2.88] },
    { geo: [8.1, 0.06, 0.04], pos: [0, 3.85, 2.88] },
    { geo: [0.04, 0.06, 6.0], pos: [-3.88, 3.85, 0] },
    { geo: [0.04, 0.06, 6.0], pos: [3.88, 3.85, 0] },
  ].forEach(({ geo, pos }) => {
    const cm = new THREE.Mesh(new THREE.BoxGeometry(...geo), crownMat);
    cm.position.set(...pos);
    root.add(cm);
  });
}

/* ─────────────────────────── MAIN EXPORT ─────────────────────────── */

export function buildRoom(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // ── ROOM SHELL ──
  const woodTex = createWoodTexture();
  const wallTex = createWallTexture();
  const ceilTex = createCeilingTexture();

  const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 6), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.1 }));
  floor.position.y = -0.1; floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 6), new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.92 }));
  ceiling.position.y = 3.93; ceiling.receiveShadow = true;
  root.add(ceiling);

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: "#ffffff", roughness: 0.92, metalness: 0.01 });
  [
    { geo: [8, 4, 0.14], pos: [0, 2, -2.93] },
    { geo: [0.14, 4, 6], pos: [-3.93, 2, 0] },
    { geo: [0.14, 4, 6], pos: [3.93, 2, 0] },
  ].forEach(({ geo, pos }) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(...geo), wallMat);
    w.position.set(...pos); w.receiveShadow = true; root.add(w);
  });

  // ── BUILD OBJECTS ──
  const bedGroup = buildBed(root);
  const { catGroup, catBody, catHead, catEarL, catEarR, catTail, catTailTip } = buildCat(bedGroup);
  const deskRefs = buildDesk(root);
  const { shelf, books } = buildBookshelf(root);
  const { windowGroup, glass, curtainLeft, curtainRight, sillFlame } = buildWindow(root);
  const plants = buildPlants(root);
  const { neonSign, sign2, star } = buildNeonSigns(root);
  const stringBulbs = buildStringLights(root);
  buildPosters(root);
  buildFloorDetails(root);
  buildWallDetails(root);

  const bounds = {
    minX: -ROOM.width / 2 + 0.42,
    maxX: ROOM.width / 2 - 0.42,
    minZ: -ROOM.depth / 2 + 0.42,
    maxZ: ROOM.depth / 2 - 0.42,
  };

  return {
    group: root,
    roomBounds: bounds,
    refs: {
      monitor: deskRefs.monitorScreen,
      monitorScreen: deskRefs.monitorScreen,
      vinyl: deskRefs.vinyl,
      vinylDisc: deskRefs.vinylDisc,
      lamp: deskRefs.lamp,
      lampBulb: deskRefs.lampBulb,
      ledStrip: deskRefs.ledStrip,
      window: glass,
      curtainLeft,
      curtainRight,
      sillFlame,
      cat: catGroup,
      catBody,
      cup: deskRefs.cup,
      bookshelf: shelf,
      books,
      chair: deskRefs.chairGroup,
      keyboardRows: deskRefs.keyboardRows,
      keyboardMaterials: deskRefs.keyMats,
      screenAnim: deskRefs.screenAnim,
      neonSign,
      sign2,
      star,
      stringBulbs,
      headphones: deskRefs.headphones,
      sodaCans: deskRefs.cans,
      cable: deskRefs.cable,
      steamOrigin: deskRefs.steamOrigin,
    },

    update(time) {
      // RGB keyboard hue cycle
      deskRefs.keyMats.forEach((mat, row) => {
        mat.emissive.setHSL((time * 0.028 + row * 0.14) % 1, 0.78, 0.35 + Math.sin(time * 1.2 + row) * 0.04);
      });

      // monitor screen animation
      deskRefs.screenAnim.draw(time);
      deskRefs.monitorScreen.material.emissiveIntensity = 0.7 + Math.sin(time * 0.9) * 0.08;

      // LED strip breathe
      deskRefs.ledStrip.material.emissiveIntensity = 0.42 + Math.sin(time * 1.7) * 0.08;

      // neon flicker
      neonSign.material.emissiveIntensity = 0.85 + Math.sin(time * 0.85) * 0.06 + Math.sin(time * 7.3) * 0.02;
      sign2.material.emissiveIntensity = 0.72 + Math.sin(time * 0.68) * 0.06;
      star.material.emissiveIntensity = 0.68 + Math.sin(time * 1.25) * 0.06 + Math.sin(time * 5.1) * 0.018;

      // string light flicker (each bulb unique)
      stringBulbs.forEach((bulb, i) => {
        bulb.material.emissiveIntensity = 0.38 + Math.sin(time * 1.55 + i * 0.5) * 0.08 + Math.sin(time * 3.8 + i * 1.1) * 0.02;
      });

      // sill candle flicker
      sillFlame.material.emissiveIntensity = 1.8 + Math.sin(time * 6.5) * 0.5 + Math.sin(time * 11.2) * 0.3;

      // curtain sway
      curtainLeft.rotation.z = Math.sin(time * 0.26) * 0.042 + Math.sin(time * 0.11) * 0.012;
      curtainRight.rotation.z = -Math.sin(time * 0.26 + 0.9) * 0.042;

      // cat breathing
      catBody.scale.y = 1 + Math.sin(time * 0.8) * 0.024;
      catGroup.position.y = 0.82 + Math.sin(time * 0.75) * 0.009;
      catHead.position.y = 0.05 + Math.sin(time * 0.8 + 0.8) * 0.006;
      catEarL.rotation.z = -0.22 + Math.sin(time * 2.2) * 0.04;
      catEarR.rotation.z = 0.18 + Math.sin(time * 2.2 + 1.4) * 0.035;
      catTail.rotation.y = Math.sin(time * 1.6) * 0.04;
      catTailTip.position.y = 0.04 + Math.sin(time * 1.6 + 0.5) * 0.006;
      catGroup.rotation.z = Math.sin(time * 0.55) * 0.02;

      // headphones gentle sway
      deskRefs.headphones.rotation.y = Math.sin(time * 0.5) * 0.055;
      deskRefs.headphones.position.y = 0.91 + Math.sin(time * 0.7) * 0.006;

      // soda can wobble
      deskRefs.cans.children.forEach((can, i) => {
        can.position.y = 0.88 + Math.sin(time * 0.85 + i * 1.4) * 0.007;
      });

      // vinyl disc rotation (when playing — driven by InteractionManager)
      // deskRefs.vinylDisc.rotation.y += speed (controlled externally)

      // lamp bulb pulse (subtle)
      if (deskRefs.lampBulb) {
        deskRefs.lampBulb.material.emissiveIntensity = 2.2 + Math.sin(time * 0.4) * 0.3;
      }
    },
  };
}