import * as THREE from "three";
import { gsap } from "gsap";

export function createInteractionManager(camera, scene, domElement, refs, callbacks) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const clickables = [
    { name: "monitor", object: refs.monitor, hint: "Toggle monitor 💻" },
    { name: "vinyl", object: refs.vinyl, hint: "Play vinyl 🎵" },
    { name: "lamp", object: refs.lamp, hint: "Toggle lights 💡" },
    { name: "ledStrip", object: refs.ledStrip, hint: "Change LED color 🌈" },
    { name: "window", object: refs.window, hint: "Open curtains 🪟" },
    { name: "cat", object: refs.cat, hint: "Click to pet 🐱" },
    { name: "cup", object: refs.cup, hint: "Warm steam burst ☕" },
    { name: "bookshelf", object: refs.bookshelf, hint: "Peek a random book 📚" },
    { name: "chair", object: refs.chair, hint: "Sit at desk 🪑" }
  ];

  const state = {
    hovered: null,
    hoveredName: null
  };

  function getIntersections() {
    raycaster.setFromCamera(pointer, camera);
    const targets = clickables.map((x) => x.object);
    const hits = raycaster.intersectObjects(targets, true);
    return hits;
  }

  function setGlow(target, on) {
    target.traverse((obj) => {
      if (!obj.material || !obj.material.emissive) return;
      if (obj.scale) {
        gsap.to(obj.scale, {
          x: on ? 1.02 : 1,
          y: on ? 1.02 : 1,
          z: on ? 1.02 : 1,
          duration: 0.25,
          ease: "power2.out",
          overwrite: true
        });
      }
      gsap.to(obj.material, {
        emissiveIntensity: on ? 0.32 : 0,
        duration: 0.35,
        ease: "power2.out",
        overwrite: true
      });
    });
  }

  domElement.addEventListener("mousemove", (e) => {
    const rect = domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  });

  domElement.addEventListener("click", () => {
    const hits = getIntersections();
    if (!hits.length) return;

    let picked = null;
    const first = hits[0].object;
    for (const item of clickables) {
      if (item.object === first || item.object.children.includes(first) || item.object === first.parent) {
        picked = item;
        break;
      }
      let parent = first.parent;
      while (parent) {
        if (parent === item.object) {
          picked = item;
          break;
        }
        parent = parent.parent;
      }
      if (picked) break;
    }

    if (picked) callbacks.onClick(picked.name, picked.object);
  });

  return {
    update() {
      const hits = getIntersections();
      if (!hits.length) {
        if (state.hovered) setGlow(state.hovered, false);
        state.hovered = null;
        state.hoveredName = null;
        callbacks.onHover(null, "Look around to interact ✨");
        return;
      }

      const first = hits[0].object;
      let hitMeta = null;
      for (const item of clickables) {
        let current = first;
        while (current) {
          if (current === item.object) {
            hitMeta = item;
            break;
          }
          current = current.parent;
        }
        if (hitMeta) break;
      }

      if (!hitMeta) return;
      if (state.hovered !== hitMeta.object) {
        if (state.hovered) setGlow(state.hovered, false);
        state.hovered = hitMeta.object;
        state.hoveredName = hitMeta.name;
        setGlow(state.hovered, true);
      }
      callbacks.onHover(hitMeta.name, hitMeta.hint);
    }
  };
}
