import * as THREE from "three";
import { gsap } from "gsap";

export function createCameraController(camera, domElement, roomBounds) {
  const state = {
    keys: { w: false, a: false, s: false, d: false },
    yaw: 0,
    pitch: 0,
    dragging: false,
    pointerLocked: false,
    sitting: false
  };

  const speed = 2.25;
  const euler = new THREE.Euler(0, 0, 0, "YXZ");

  const clampPosition = () => {
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, roomBounds.minX, roomBounds.maxX);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, roomBounds.minZ, roomBounds.maxZ);
  };

  const rotateBy = (dx, dy) => {
    state.yaw -= dx * 0.0022;
    state.pitch -= dy * 0.002;
    state.pitch = THREE.MathUtils.clamp(state.pitch, -Math.PI / 2.1, Math.PI / 2.1);
  };

  domElement.addEventListener("click", () => {
    domElement.requestPointerLock?.();
  });

  document.addEventListener("pointerlockchange", () => {
    state.pointerLocked = document.pointerLockElement === domElement;
  });

  domElement.addEventListener("mousedown", () => {
    state.dragging = true;
  });
  window.addEventListener("mouseup", () => {
    state.dragging = false;
  });
  window.addEventListener("mousemove", (e) => {
    if (state.pointerLocked || state.dragging) {
      rotateBy(e.movementX, e.movementY);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() in state.keys) state.keys[e.key.toLowerCase()] = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.key.toLowerCase() in state.keys) state.keys[e.key.toLowerCase()] = false;
  });

  return {
    sitTo(position, lookAt) {
      state.sitting = true;
      gsap.to(camera.position, {
        x: position.x,
        y: position.y,
        z: position.z,
        duration: 1.1,
        ease: "power2.inOut"
      });
      const dir = new THREE.Vector3().subVectors(lookAt, position).normalize();
      state.yaw = Math.atan2(-dir.x, -dir.z);
      state.pitch = Math.asin(dir.y);
    },
    standUp(targetPos) {
      state.sitting = false;
      gsap.to(camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 1,
        ease: "power2.out"
      });
    },
    update(delta, time, mouseNorm = { x: 0, y: 0 }) {
      if (!state.sitting) {
        const forward = new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));
        const right = new THREE.Vector3(forward.z, 0, -forward.x);

        if (state.keys.w) camera.position.addScaledVector(forward, -speed * delta);
        if (state.keys.s) camera.position.addScaledVector(forward, speed * delta);
        if (state.keys.a) camera.position.addScaledVector(right, -speed * delta);
        if (state.keys.d) camera.position.addScaledVector(right, speed * delta);

        const idleSwayX = Math.sin(time * Math.PI * 2 * 0.8) * 0.02;
        const idleSwayY = Math.cos(time * Math.PI * 2 * 0.8) * 0.02;
        camera.position.y = 1.7 + idleSwayY;

        state.yaw += mouseNorm.x * 0.0006;
        state.pitch += mouseNorm.y * 0.0004;
        state.pitch = THREE.MathUtils.clamp(state.pitch, -Math.PI / 2.1, Math.PI / 2.1);
        camera.position.x += idleSwayX * 0.05;
      }

      clampPosition();
      euler.set(state.pitch, state.yaw, 0);
      camera.quaternion.setFromEuler(euler);
    },
    get isSitting() {
      return state.sitting;
    }
  };
}
