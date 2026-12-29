// Procedural Web Audio API sound engine for Cave Lantern
window.CaveAudio = (() => {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let ambienceStarted = false;
  let musicTimer = null;
  let muted = false;
  let volume = 0.6;
  let noteStep = 0;

  // Mysterious D-minor pentatonic notes (Hz)
  const melody = [146.83, 174.61, 220.0, 196.0, 146.83, 261.63, 220.0, 174.61];

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.28;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.75;
      sfxGain.connect(masterGain);
    }

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    if (!ambienceStarted) {
      ambienceStarted = true;
      startAmbience();
      startMusic();
    }

    return ctx;
  }

  function startAmbience() {
    if (!ctx) return;
    // Soft low-frequency cavern rumble
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = 54;

    filter.type = "lowpass";
    filter.frequency.value = 110;

    gain.gain.value = 0.14;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(musicGain);
    osc.start();
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (!ctx || ctx.state !== "running" || muted) return;
      const now = ctx.currentTime;
      const freq = melody[noteStep % melody.length];
      noteStep += 1;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(now);
      osc.stop(now + 1.5);
    }, 1100);
  }

  function playFootstep() {
    const audio = ensureContext();
    if (!audio || muted) return;
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(95 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  function playLanternToggle(isOn) {
    const audio = ensureContext();
    if (!audio || muted) return;
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isOn ? 240 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(isOn ? 520 : 120, now + 0.14);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playCrystal() {
    const audio = ensureContext();
    if (!audio || muted) return;
    const now = audio.currentTime;

    [587.33, 880.0].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.06);

      gain.gain.setValueAtTime(0.001, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.24, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.32);

      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.35);
    });
  }

  function playFuel() {
    const audio = ensureContext();
    if (!audio || muted) return;
    const now = audio.currentTime;

    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.18);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, val));
    if (masterGain && !muted) {
      masterGain.gain.value = volume;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (masterGain) {
      masterGain.gain.value = muted ? 0 : volume;
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock: ensureContext,
    playFootstep,
    playLanternToggle,
    playCrystal,
    playFuel,
    setVolume,
    toggleMute,
    isMuted,
  };
})();
