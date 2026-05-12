import { Howl, Howler } from "howler";

const AUDIO_PATHS = {
  lofi: "/src/assets/audio/lofi.mp3",
  rain: "/src/assets/audio/rain.mp3",
  typing: "/src/assets/audio/typing.mp3",
  vinyl: "/src/assets/audio/vinyl.mp3",
  ambient: "/src/assets/audio/ambient.mp3"
};

function safeHowl(src, options) {
  return new Howl({
    src: [src],
    html5: true,
    preload: true,
    onloaderror() {
      console.warn(`Audio missing: ${src}. Add file in src/assets/audio.`);
    },
    ...options
  });
}

export function createAudioManager() {
  const sounds = {
    lofi: safeHowl(AUDIO_PATHS.lofi, { loop: true, volume: 0.4 }),
    rain: safeHowl(AUDIO_PATHS.rain, { loop: true, volume: 0.3 }),
    typing: safeHowl(AUDIO_PATHS.typing, { loop: false, volume: 0.25 }),
    vinyl: safeHowl(AUDIO_PATHS.vinyl, { loop: true, volume: 0.35 }),
    ambient: safeHowl(AUDIO_PATHS.ambient, { loop: true, volume: 0.12 })
  };

  const objectPans = new Map();
  let typingTimer = 0;
  let typingTargetInterval = 3;
  let currentMusicVolume = 0.4;
  let currentRainVolume = 0.3;

  function randomTypingInterval() {
    return 2 + Math.random() * 3;
  }

  return {
    sounds,
    initAutoPlay() {
      Object.values(sounds).forEach((s) => s.stop());
      sounds.lofi.play();
      sounds.rain.play();
      sounds.ambient.play();
      sounds.lofi.fade(0.01, currentMusicVolume, 1800);
      sounds.rain.fade(0.01, currentRainVolume, 1800);
      sounds.ambient.fade(0.01, sounds.ambient.volume(), 1800);
    },
    setMasterVolume(v) {
      Howler.volume(v);
    },
    setMusicVolume(v) {
      currentMusicVolume = v;
      sounds.lofi.volume(v);
      sounds.vinyl.volume(Math.min(v * 0.85, 0.32));
      sounds.ambient.volume(Math.min(0.16 + v * 0.08, 0.22));
    },
    setRainVolume(v) {
      currentRainVolume = v;
      sounds.rain.volume(v);
    },
    playVinyl(on) {
      if (on) {
        if (!sounds.vinyl.playing()) {
          sounds.vinyl.volume(0);
          sounds.vinyl.play();
          sounds.vinyl.fade(0, Math.min(currentMusicVolume * 0.85, 0.32), 700);
        } else {
          sounds.vinyl.fade(sounds.vinyl.volume(), Math.min(currentMusicVolume * 0.85, 0.32), 450);
        }
      } else {
        sounds.vinyl.fade(sounds.vinyl.volume(), 0, 450);
        setTimeout(() => sounds.vinyl.stop(), 480);
      }
    },
    updateTyping(delta, isSitting) {
      if (!isSitting) {
        typingTimer = 0;
        return;
      }
      typingTimer += delta;
      if (typingTimer >= typingTargetInterval) {
        sounds.typing.play();
        typingTimer = 0;
        typingTargetInterval = randomTypingInterval();
      }
    },
    setPan(name, pan) {
      const sound = sounds[name];
      if (!sound) return;
      const clamped = Math.max(-1, Math.min(1, pan));
      objectPans.set(name, clamped);
      if (sound.playing()) sound.stereo(clamped);
    },
    updateSpatial(cameraPosition) {
      const roomHalfWidth = 4;
      const camPan = Math.max(-1, Math.min(1, cameraPosition.x / roomHalfWidth));
      this.setPan("lofi", camPan * 0.18);
      this.setPan("rain", -camPan * 0.35);
      this.setPan("ambient", camPan * 0.08);
      this.setPan("vinyl", camPan * 0.28);
    }
  };
}
