import { gsap } from "gsap";

export function createUIManager() {
  const elements = {
    fade: document.getElementById("fade-overlay"),
    settingsToggle: document.getElementById("settings-toggle"),
    dayToggle: document.getElementById("day-toggle"),
    settingsPanel: document.getElementById("settings-panel"),
    bloomRange: document.getElementById("bloom-range"),
    fogRange: document.getElementById("fog-range"),
    musicRange: document.getElementById("music-range"),
    rainRange: document.getElementById("rain-range")
  };

  let musicOn = true;
  let settingsOpen = false;
  let dayMode = false;

  return {
    elements,
    updateDayModeButton(isDayMode) {
      dayMode = isDayMode;
      const btn = elements.dayToggle;
      if (btn) {
        btn.textContent = isDayMode ? "🌙" : "☀️";
        btn.classList.toggle("day-mode", isDayMode);
      }
    },
    introFade() {
      if (elements.fade) {
        gsap.fromTo(elements.fade, { opacity: 1 }, { opacity: 0, duration: 2.8, ease: "power2.out" });
      }
    },
    bindSettings(onChange) {
      if (!elements.settingsToggle || !elements.settingsPanel) return;
      elements.settingsToggle.addEventListener("click", () => {
        settingsOpen = !settingsOpen;
        elements.settingsPanel.classList.toggle("hidden", false);
        elements.settingsPanel.classList.toggle("settings-open", settingsOpen);
        elements.settingsToggle.classList.toggle("is-active", settingsOpen);
      });

      elements.bloomRange?.addEventListener("input", () => onChange("bloom", Number(elements.bloomRange.value)));
      elements.fogRange?.addEventListener("input", () => onChange("fog", Number(elements.fogRange.value)));
      elements.musicRange?.addEventListener("input", () => onChange("music", Number(elements.musicRange.value)));
      elements.rainRange?.addEventListener("input", () => onChange("rain", Number(elements.rainRange.value)));
    }
  };
}
