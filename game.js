(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const fuelBarFill = document.getElementById("fuelBarFill");
  const fuelText = document.getElementById("fuelText");
  const statusText = document.getElementById("statusText");
  const lanternBadge = document.getElementById("lanternBadge");
  const scoreText = document.getElementById("scoreText");
  const timerText = document.getElementById("timerText");
  const levelText = document.getElementById("levelText");
  const levelOverlay = document.getElementById("levelOverlay");
  const overlayCard = document.getElementById("overlayCard");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlaySubtitle = document.getElementById("overlaySubtitle");
  const finalScore = document.getElementById("finalScore");
  const finalTime = document.getElementById("finalTime");
  const finalCrystals = document.getElementById("finalCrystals");
  const restartBtn = document.getElementById("restartBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const endMenuBtn = document.getElementById("endMenuBtn");
  const muteBtn = document.getElementById("muteBtn");
  const volumeSlider = document.getElementById("volumeSlider");
  const pauseBtn = document.getElementById("pauseBtn");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const pauseMenuBtn = document.getElementById("pauseMenuBtn");
  const mainMenuOverlay = document.getElementById("mainMenuOverlay");
  const menuHomePanel = document.getElementById("menuHomePanel");
  const menuLevelsPanel = document.getElementById("menuLevelsPanel");
  const menuInstructionsPanel = document.getElementById("menuInstructionsPanel");
  const menuSettingsPanel = document.getElementById("menuSettingsPanel");
  const startGameBtn = document.getElementById("startGameBtn");
  const openLevelsBtn = document.getElementById("openLevelsBtn");
  const openInstructionsBtn = document.getElementById("openInstructionsBtn");
  const openSettingsBtn = document.getElementById("openSettingsBtn");
  const selectLevel1Btn = document.getElementById("selectLevel1Btn");
  const selectLevel2Btn = document.getElementById("selectLevel2Btn");
  const menuVolumeSlider = document.getElementById("menuVolumeSlider");
  const menuMuteBtn = document.getElementById("menuMuteBtn");
  const sfx = window.CaveAudio;

  const GAME_WIDTH = canvas.width;
  const GAME_HEIGHT = canvas.height;

  // Offscreen canvas used for realistic darkness & cutout lighting
  const lightCanvas = document.createElement("canvas");
  lightCanvas.width = GAME_WIDTH;
  lightCanvas.height = GAME_HEIGHT;
  const lightCtx = lightCanvas.getContext("2d");

  // --- Game State ---
  const game = {
    running: true,
    time: 0,
    lastTimestamp: 0,
    keys: new Set(),
    player: {
      x: GAME_WIDTH * 0.5,
      y: GAME_HEIGHT * 0.62,
      radius: 16,
      maxSpeed: 240,
      accel: 1400,
      friction: 1100,
      vx: 0,
      vy: 0,
      facing: 1,
      walkCycle: 0,
      stepTimer: 0,
      animBlend: 0,
      blinkTimer: 2.8,
      isBlinking: false,
      lanternSwing: 0,
      isMoving: false,
      lanternRadius: 195,
      baseLanternRadius: 195,
      emptyLanternRadius: 52,
      lanternActive: true,
      fuel: 100,
      maxFuel: 100,
      fuelDrainRate: 3.2,
    },
    motes: [],
    ceilingPoints: [],
    ceilingInnerPoints: [],
    floorPoints: [],
    floorInnerPoints: [],
    leftWallPoints: [],
    rightWallPoints: [],
    farPillars: [],
    stalactites: [],
    stalagmites: [],
    crystals: [],
    stones: [],
    mushrooms: [],
    vines: [],
    waterDrops: [],
    ripples: [],
    obstacles: [],
    score: 0,
    level: 1,
    maxLevel: 2,
    gameState: "menu", // "menu" | "playing" | "paused" | "won" | "lost"
    paused: false,
    levelComplete: false,
    elapsedTime: 0,
    pickups: [],
    collectPopups: [],
    particles: [],
    screenShake: 0,
    movingRocks: [],
    darknessZones: [],
    creatures: [],
    hazardZones: [],
    hazardCooldown: 0,
    exit: { x: 830, y: 295, radius: 28 },
    tutorial: {
      moved: false,
      toggledLantern: false,
      collectedCrystal: false,
      collectedFuel: false,
    },
  };

  // --- Input Setup ---
  function setupInput() {
    window.addEventListener("keydown", (event) => {
      if (sfx) sfx.unlock();
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
      }
      if (key === "l" && !event.repeat && game.gameState === "playing") {
        if (game.player.fuel > 0) {
          game.player.lanternActive = !game.player.lanternActive;
          game.tutorial.toggledLantern = true;
          if (sfx) sfx.playLanternToggle(game.player.lanternActive);
        }
      }
      if ((key === "p" || key === "escape") && !event.repeat) {
        if (game.gameState === "playing") {
          pauseGame();
        } else if (game.gameState === "paused") {
          resumeGame();
        }
      }
      if (key === "r" && (game.gameState === "won" || game.gameState === "lost")) {
        resetLevel();
      }
      game.keys.add(key);
    });

    window.addEventListener("keyup", (event) => {
      game.keys.delete(event.key.toLowerCase());
    });

    window.addEventListener("blur", () => {
      game.keys.clear();
    });

    if (restartBtn) {
      restartBtn.addEventListener("click", resetLevel);
    }
    if (nextLevelBtn) {
      nextLevelBtn.addEventListener("click", goToNextLevel);
    }
    if (endMenuBtn) {
      endMenuBtn.addEventListener("click", showMainMenu);
    }
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        if (game.gameState === "playing") pauseGame();
        else if (game.gameState === "paused") resumeGame();
      });
    }
    if (resumeBtn) {
      resumeBtn.addEventListener("click", resumeGame);
    }
    if (pauseRestartBtn) {
      pauseRestartBtn.addEventListener("click", () => {
        resumeGame();
        resetLevel();
      });
    }
    if (pauseMenuBtn) {
      pauseMenuBtn.addEventListener("click", showMainMenu);
    }

    // Main menu navigation
    if (startGameBtn) {
      startGameBtn.addEventListener("click", () => {
        if (sfx) sfx.unlock();
        startFromLevel(1);
      });
    }
    if (openLevelsBtn) {
      openLevelsBtn.addEventListener("click", () => showMenuPanel(menuLevelsPanel));
    }
    if (openInstructionsBtn) {
      openInstructionsBtn.addEventListener("click", () => showMenuPanel(menuInstructionsPanel));
    }
    if (openSettingsBtn) {
      openSettingsBtn.addEventListener("click", () => showMenuPanel(menuSettingsPanel));
    }
    if (selectLevel1Btn) {
      selectLevel1Btn.addEventListener("click", () => {
        if (sfx) sfx.unlock();
        startFromLevel(1);
      });
    }
    if (selectLevel2Btn) {
      selectLevel2Btn.addEventListener("click", () => {
        if (sfx) sfx.unlock();
        startFromLevel(2);
      });
    }
    document.querySelectorAll(".menu-back-btn").forEach((btn) => {
      btn.addEventListener("click", () => showMenuPanel(menuHomePanel));
    });

    function syncMuteUi(isMuted) {
      [muteBtn, menuMuteBtn].forEach((b) => {
        if (!b) return;
        b.textContent = isMuted ? "Muted" : "Audio On";
        b.classList.toggle("muted", isMuted);
        b.setAttribute("aria-pressed", String(isMuted));
      });
    }

    function syncVolumeUi(val) {
      if (volumeSlider) volumeSlider.value = String(val);
      if (menuVolumeSlider) menuVolumeSlider.value = String(val);
    }

    if (muteBtn && sfx) {
      muteBtn.addEventListener("click", () => {
        sfx.unlock();
        syncMuteUi(sfx.toggleMute());
      });
    }
    if (menuMuteBtn && sfx) {
      menuMuteBtn.addEventListener("click", () => {
        sfx.unlock();
        syncMuteUi(sfx.toggleMute());
      });
    }
    if (volumeSlider && sfx) {
      volumeSlider.addEventListener("input", () => {
        sfx.unlock();
        const val = Number(volumeSlider.value);
        syncVolumeUi(val);
        sfx.setVolume(val / 100);
      });
    }
    if (menuVolumeSlider && sfx) {
      menuVolumeSlider.addEventListener("input", () => {
        sfx.unlock();
        const val = Number(menuVolumeSlider.value);
        syncVolumeUi(val);
        sfx.setVolume(val / 100);
      });
    }
  }

  function showMenuPanel(activePanel) {
    [menuHomePanel, menuLevelsPanel, menuInstructionsPanel, menuSettingsPanel].forEach((panel) => {
      if (!panel) return;
      panel.classList.toggle("hidden", panel !== activePanel);
    });
  }

  function showMainMenu() {
    game.gameState = "menu";
    game.paused = false;
    game.levelComplete = false;
    game.keys.clear();
    if (pauseOverlay) pauseOverlay.classList.add("hidden");
    if (levelOverlay) levelOverlay.classList.add("hidden");
    if (mainMenuOverlay) mainMenuOverlay.classList.remove("hidden");
    showMenuPanel(menuHomePanel);
  }

  function startFromLevel(levelNum) {
    game.score = 0;
    if (scoreText) scoreText.textContent = "0";
    game.tutorial = {
      moved: levelNum > 1,
      toggledLantern: levelNum > 1,
      collectedCrystal: levelNum > 1,
      collectedFuel: levelNum > 1,
    };
    if (mainMenuOverlay) mainMenuOverlay.classList.add("hidden");
    if (pauseOverlay) pauseOverlay.classList.add("hidden");
    loadLevel(levelNum);
  }

  function pauseGame() {
    if (game.gameState !== "playing") return;
    game.gameState = "paused";
    game.paused = true;
    game.keys.clear();
    if (pauseOverlay) pauseOverlay.classList.remove("hidden");
  }

  function resumeGame() {
    if (game.gameState !== "paused") return;
    game.gameState = "playing";
    game.paused = false;
    if (pauseOverlay) pauseOverlay.classList.add("hidden");
  }

  function showEndOverlay(mode) {
    game.gameState = mode;
    game.levelComplete = true;
    game.player.vx = 0;
    game.player.vy = 0;

    const totalCrystals = game.pickups.filter((i) => i.type === "crystal").length;
    const gotCrystals = game.pickups.filter((i) => i.type === "crystal" && i.collected).length;
    const totalSeconds = Math.floor(game.elapsedTime);
    const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const secs = String(totalSeconds % 60).padStart(2, "0");

    if (finalScore) finalScore.textContent = String(game.score);
    if (finalTime) finalTime.textContent = `${mins}:${secs}`;
    if (finalCrystals) finalCrystals.textContent = `${gotCrystals}/${totalCrystals}`;

    if (mode === "won") {
      if (overlayCard) overlayCard.classList.remove("lose");
      const hasNext = game.level < game.maxLevel;
      if (overlayTitle) {
        overlayTitle.textContent = hasNext
          ? `Level ${game.level} Complete!`
          : "Cave Escaped!";
      }
      if (overlaySubtitle) {
        overlaySubtitle.textContent = hasNext
          ? "You reached the exit! Ready for a deeper cavern?"
          : "Congratulations! You conquered every cavern level.";
      }
      if (nextLevelBtn) {
        nextLevelBtn.classList.toggle("hidden", !hasNext);
      }
    } else {
      if (overlayCard) overlayCard.classList.add("lose");
      if (overlayTitle) overlayTitle.textContent = "Out of Fuel!";
      if (overlaySubtitle) {
        overlaySubtitle.textContent = "Darkness swallowed the cavern. Try conserving fuel with L.";
      }
      if (nextLevelBtn) {
        nextLevelBtn.classList.add("hidden");
      }
    }

    if (levelOverlay) levelOverlay.classList.remove("hidden");
  }

  function goToNextLevel() {
    if (game.level < game.maxLevel) {
      game.level += 1;
    } else {
      game.level = 1;
    }
    loadLevel(game.level);
  }

  function loadLevel(levelNum) {
    game.level = levelNum;
    game.gameState = "playing";
    game.levelComplete = false;
    game.elapsedTime = 0;

    if (levelNum === 1) {
      game.player.fuelDrainRate = 3.2;
      game.player.baseLanternRadius = 195;
      game.movingRocks = [];
      game.darknessZones = [];
      game.creatures = [];
      game.hazardZones = [];
      game.obstacles = [
        { type: "pillar", x: 290, y: 270, radius: 28, height: 64 },
        { type: "pillar", x: 675, y: 262, radius: 30, height: 68 },
        { type: "rock", x: 215, y: 365, radius: 24 },
        { type: "rock", x: 485, y: 215, radius: 22 },
        { type: "rock", x: 745, y: 360, radius: 26 },
        { type: "boulder", x: 580, y: 382, radius: 20 },
      ];
      game.pickups = [
        { type: "crystal", x: 165, y: 215, radius: 13, value: 100, collected: false, phase: 0.2, color: "#4de2e6" },
        { type: "crystal", x: 385, y: 185, radius: 13, value: 100, collected: false, phase: 1.4, color: "#9a7cff" },
        { type: "crystal", x: 590, y: 205, radius: 13, value: 100, collected: false, phase: 2.6, color: "#4de2e6" },
        { type: "crystal", x: 805, y: 225, radius: 13, value: 100, collected: false, phase: 3.1, color: "#9a7cff" },
        { type: "crystal", x: 365, y: 392, radius: 13, value: 100, collected: false, phase: 0.9, color: "#4de2e6" },
        { type: "crystal", x: 655, y: 398, radius: 13, value: 100, collected: false, phase: 2.1, color: "#9a7cff" },
        { type: "fuel", x: 245, y: 300, radius: 13, value: 35, collected: false, phase: 0.5 },
        { type: "fuel", x: 730, y: 295, radius: 13, value: 35, collected: false, phase: 1.8 },
        { type: "fuel", x: 485, y: 396, radius: 13, value: 35, collected: false, phase: 3.0 },
      ];
    } else {
      // Level 2: Narrow Winding Cavern — heavy fuel management, moving hazards & darkness zones
      game.player.fuelDrainRate = 6.2;
      game.player.baseLanternRadius = 165;
      game.obstacles = [
        // Upper-left choke pillar & lower-left boulder wall
        { type: "pillar", x: 250, y: 202, radius: 34, height: 74 },
        { type: "pillar", x: 250, y: 382, radius: 34, height: 68 },
        // Center divider wall forcing an S-curve exploration path
        { type: "pillar", x: 420, y: 285, radius: 36, height: 78 },
        { type: "rock", x: 420, y: 192, radius: 28 },
        // Mid-right narrow gate
        { type: "pillar", x: 595, y: 358, radius: 36, height: 74 },
        { type: "rock", x: 595, y: 245, radius: 28 },
        // Final gauntlet near the exit
        { type: "pillar", x: 740, y: 205, radius: 32, height: 70 },
        { type: "boulder", x: 725, y: 376, radius: 30 },
      ];
      game.pickups = [
        // 8 high-value crystals tucked into corners & narrow paths
        { type: "crystal", x: 165, y: 192, radius: 13, value: 150, collected: false, phase: 0.2, color: "#9a7cff" },
        { type: "crystal", x: 175, y: 405, radius: 13, value: 150, collected: false, phase: 1.0, color: "#4de2e6" },
        { type: "crystal", x: 335, y: 208, radius: 13, value: 150, collected: false, phase: 1.8, color: "#9a7cff" },
        { type: "crystal", x: 335, y: 392, radius: 13, value: 150, collected: false, phase: 2.5, color: "#4de2e6" },
        { type: "crystal", x: 510, y: 190, radius: 13, value: 150, collected: false, phase: 0.6, color: "#9a7cff" },
        { type: "crystal", x: 510, y: 396, radius: 13, value: 150, collected: false, phase: 1.4, color: "#4de2e6" },
        { type: "crystal", x: 670, y: 200, radius: 13, value: 150, collected: false, phase: 2.2, color: "#9a7cff" },
        { type: "crystal", x: 805, y: 382, radius: 13, value: 150, collected: false, phase: 3.0, color: "#4de2e6" },
        // 3 balanced fuel canisters — enough to escape if you toggle L strategically
        { type: "fuel", x: 332, y: 302, radius: 13, value: 28, collected: false, phase: 0.4 },
        { type: "fuel", x: 508, y: 295, radius: 13, value: 26, collected: false, phase: 1.7 },
        { type: "fuel", x: 668, y: 305, radius: 13, value: 26, collected: false, phase: 2.6 },
      ];
      // Predictable moving boulder hazards on visible stone tracks
      game.movingRocks = [
        {
          x: 332,
          y: 250,
          baseX: 332,
          baseY: 250,
          ampX: 0,
          ampY: 110,
          speed: 1.55,
          phase: 0,
          radius: 19,
        },
        {
          x: 508,
          y: 295,
          baseX: 508,
          baseY: 295,
          ampX: 0,
          ampY: 118,
          speed: 1.85,
          phase: Math.PI * 0.65,
          radius: 20,
        },
        {
          x: 668,
          y: 305,
          baseX: 668,
          baseY: 305,
          ampX: 0,
          ampY: 108,
          speed: 2.1,
          phase: Math.PI * 1.2,
          radius: 19,
        },
      ];
      // Heavy shadow zones that suppress lantern light radius
      game.darknessZones = [
        { x: 332, y: 205, radius: 68 },
        { x: 595, y: 300, radius: 74 },
      ];
      // Simple patrolling cave creatures (glowing-eyed cave bats)
      game.creatures = [
        {
          x: 205,
          y: 265,
          baseX: 205,
          baseY: 265,
          ampX: 38,
          ampY: 22,
          speed: 2.0,
          phase: 0,
          radius: 13,
        },
        {
          x: 508,
          y: 195,
          baseX: 508,
          baseY: 195,
          ampX: 48,
          ampY: 16,
          speed: 2.3,
          phase: 1.5,
          radius: 13,
        },
        {
          x: 760,
          y: 295,
          baseX: 760,
          baseY: 295,
          ampX: 28,
          ampY: 42,
          speed: 2.5,
          phase: 2.8,
          radius: 13,
        },
      ];
      // Dangerous environmental zones (pulsing toxic spore pools)
      game.hazardZones = [
        { x: 365, y: 392, radius: 34, phase: 0.3 },
        { x: 642, y: 210, radius: 36, phase: 1.8 },
      ];
    }

    game.player.x = 148;
    game.player.y = 300;
    game.player.vx = 0;
    game.player.vy = 0;
    game.player.facing = 1;
    game.player.fuel = game.player.maxFuel;
    game.player.lanternActive = true;
    game.player.lanternRadius = game.player.baseLanternRadius;
    game.hazardCooldown = 0;
    game.collectPopups = [];
    if (levelText) levelText.textContent = String(game.level);
    if (levelOverlay) levelOverlay.classList.add("hidden");
  }

  function resetLevel() {
    if (game.gameState === "lost" || game.level === 1) {
      game.score = 0;
      if (scoreText) scoreText.textContent = "0";
    }
    game.tutorial = {
      moved: game.level > 1,
      toggledLantern: game.level > 1,
      collectedCrystal: game.level > 1,
      collectedFuel: game.level > 1,
    };
    loadLevel(game.level);
  }

  // --- Procedural Cave Geometry ---
  function buildCave() {
    const step = 32;
    const count = Math.ceil(GAME_WIDTH / step) + 1;

    // Jagged ceiling profile (outer & inner strata for rocky depth)
    game.ceilingPoints = [];
    game.ceilingInnerPoints = [];
    for (let i = 0; i < count; i++) {
      const x = i * step;
      const arch = Math.sin((x / GAME_WIDTH) * Math.PI) * 26;
      const wave = Math.sin(i * 0.7) * 16 + Math.cos(i * 1.9) * 12;
      const y = 78 - arch + wave;
      game.ceilingPoints.push({ x, y });
      game.ceilingInnerPoints.push({ x, y: y - 16 - ((i * 7) % 10) });
    }

    // Uneven rocky floor profile
    game.floorPoints = [];
    game.floorInnerPoints = [];
    for (let i = 0; i < count; i++) {
      const x = i * step;
      const dip = Math.sin((x / GAME_WIDTH) * Math.PI) * 18;
      const wave = Math.cos(i * 0.6) * 10 + Math.sin(i * 1.5) * 8;
      const y = GAME_HEIGHT - 88 + dip + wave;
      game.floorPoints.push({ x, y });
      game.floorInnerPoints.push({ x, y: y + 18 + ((i * 5) % 10) });
    }

    // Side rocky walls framing the single-screen cavern
    game.leftWallPoints = [
      { x: 0, y: 0 },
      { x: 74, y: 70 },
      { x: 52, y: 150 },
      { x: 82, y: 235 },
      { x: 48, y: 318 },
      { x: 76, y: 400 },
      { x: 58, y: 470 },
      { x: 96, y: GAME_HEIGHT },
      { x: 0, y: GAME_HEIGHT },
    ];

    game.rightWallPoints = [
      { x: GAME_WIDTH, y: 0 },
      { x: GAME_WIDTH - 80, y: 65 },
      { x: GAME_WIDTH - 50, y: 145 },
      { x: GAME_WIDTH - 86, y: 225 },
      { x: GAME_WIDTH - 54, y: 315 },
      { x: GAME_WIDTH - 82, y: 405 },
      { x: GAME_WIDTH - 62, y: 475 },
      { x: GAME_WIDTH - 102, y: GAME_HEIGHT },
      { x: GAME_WIDTH, y: GAME_HEIGHT },
    ];

    // Background stone pillars for depth
    game.farPillars = [
      { x: 165, width: 72, sway: 10 },
      { x: 335, width: 48, sway: -6 },
      { x: 635, width: 56, sway: 8 },
      { x: 805, width: 78, sway: -10 },
    ];

    // Hanging stalactites
    game.stalactites = [
      { x: 120, y: 64, width: 22, length: 68 },
      { x: 196, y: 58, width: 16, length: 48 },
      { x: 280, y: 50, width: 26, length: 82 },
      { x: 392, y: 46, width: 18, length: 56 },
      { x: 488, y: 44, width: 24, length: 62, drips: true },
      { x: 590, y: 48, width: 20, length: 74, drips: true },
      { x: 695, y: 54, width: 28, length: 86 },
      { x: 780, y: 60, width: 18, length: 54 },
      { x: 848, y: 68, width: 24, length: 66 },
    ];

    // Rising stalagmites
    game.stalagmites = [
      { x: 112, y: GAME_HEIGHT - 74, width: 28, height: 64 },
      { x: 152, y: GAME_HEIGHT - 76, width: 18, height: 38 },
      { x: 782, y: GAME_HEIGHT - 76, width: 22, height: 48 },
      { x: 842, y: GAME_HEIGHT - 72, width: 30, height: 72 },
    ];

    // Glowing crystal clusters (cyan & violet)
    game.crystals = [
      {
        x: 195,
        y: GAME_HEIGHT - 76,
        color: "#4de2e6",
        glow: "rgba(77, 226, 230, 0.28)",
        shards: [
          { angle: -0.35, len: 38, w: 9 },
          { angle: 0.05, len: 52, w: 11 },
          { angle: 0.42, len: 30, w: 8 },
        ],
      },
      {
        x: 736,
        y: GAME_HEIGHT - 74,
        color: "#9a7cff",
        glow: "rgba(154, 124, 255, 0.26)",
        shards: [
          { angle: -0.4, len: 32, w: 8 },
          { angle: -0.05, len: 50, w: 11 },
          { angle: 0.35, len: 36, w: 9 },
        ],
      },
      {
        x: 92,
        y: 256,
        color: "#4de2e6",
        glow: "rgba(77, 226, 230, 0.22)",
        shards: [
          { angle: 0.85, len: 30, w: 7 },
          { angle: 1.25, len: 42, w: 9 },
        ],
      },
      {
        x: GAME_WIDTH - 96,
        y: 214,
        color: "#9a7cff",
        glow: "rgba(154, 124, 255, 0.22)",
        shards: [
          { angle: -1.1, len: 38, w: 9 },
          { angle: -0.7, len: 26, w: 7 },
        ],
      },
    ];

    // Scattered cave stones & boulders
    game.stones = [
      { x: 250, y: GAME_HEIGHT - 70, rx: 22, ry: 12 },
      { x: 282, y: GAME_HEIGHT - 64, rx: 14, ry: 8 },
      { x: 356, y: GAME_HEIGHT - 66, rx: 18, ry: 10 },
      { x: 642, y: GAME_HEIGHT - 68, rx: 24, ry: 13 },
      { x: 676, y: GAME_HEIGHT - 62, rx: 15, ry: 9 },
      { x: 420, y: GAME_HEIGHT - 62, rx: 12, ry: 7 },
    ];

    // Bioluminescent mushrooms
    game.mushrooms = [
      { x: 236, y: GAME_HEIGHT - 74, h: 16, r: 7, color: "#5ef2d6" },
      { x: 246, y: GAME_HEIGHT - 72, h: 11, r: 5, color: "#5ef2d6" },
      { x: 694, y: GAME_HEIGHT - 73, h: 15, r: 6.5, color: "#c29bff" },
      { x: 706, y: GAME_HEIGHT - 70, h: 10, r: 4.5, color: "#c29bff" },
    ];

    // Hanging cave vines / roots
    game.vines = [
      { x: 148, y: 66, len: 92, phase: 0.4 },
      { x: 318, y: 52, len: 74, phase: 1.7 },
      { x: 664, y: 54, len: 88, phase: 2.5 },
      { x: 820, y: 66, len: 68, phase: 0.9 },
    ];

    // Solid underground obstacles (rocks & pillars) with collision radii
    game.obstacles = [
      { type: "pillar", x: 290, y: 270, radius: 28, height: 64 },
      { type: "pillar", x: 675, y: 262, radius: 30, height: 68 },
      { type: "rock", x: 215, y: 365, radius: 24 },
      { type: "rock", x: 485, y: 215, radius: 22 },
      { type: "rock", x: 745, y: 360, radius: 26 },
      { type: "boulder", x: 580, y: 382, radius: 20 },
    ];

    // Collectible glowing crystals (+score) & fuel containers (+lantern fuel)
    game.pickups = [
      { type: "crystal", x: 165, y: 215, radius: 13, value: 100, collected: false, phase: 0.2, color: "#4de2e6" },
      { type: "crystal", x: 385, y: 185, radius: 13, value: 100, collected: false, phase: 1.4, color: "#9a7cff" },
      { type: "crystal", x: 590, y: 205, radius: 13, value: 100, collected: false, phase: 2.6, color: "#4de2e6" },
      { type: "crystal", x: 805, y: 225, radius: 13, value: 100, collected: false, phase: 3.1, color: "#9a7cff" },
      { type: "crystal", x: 365, y: 392, radius: 13, value: 100, collected: false, phase: 0.9, color: "#4de2e6" },
      { type: "crystal", x: 655, y: 398, radius: 13, value: 100, collected: false, phase: 2.1, color: "#9a7cff" },
      { type: "fuel", x: 245, y: 300, radius: 13, value: 35, collected: false, phase: 0.5 },
      { type: "fuel", x: 730, y: 295, radius: 13, value: 35, collected: false, phase: 1.8 },
      { type: "fuel", x: 485, y: 396, radius: 13, value: 35, collected: false, phase: 3.0 },
    ];
    game.collectPopups = [];

    // Animated water drops from dripping stalactites
    game.waterDrops = [
      { x: 488, startY: 106, y: 140, vy: 40, targetY: GAME_HEIGHT - 74, delay: 0.4 },
      { x: 590, startY: 122, y: 210, vy: 40, targetY: GAME_HEIGHT - 74, delay: 1.8 },
    ];
    game.ripples = [];

    // Floating dust motes & bioluminescent spores
    game.motes = [];
    for (let i = 0; i < 56; i++) {
      const isSpore = i % 3 === 0;
      game.motes.push({
        x: 70 + Math.random() * (GAME_WIDTH - 140),
        y: 85 + Math.random() * (GAME_HEIGHT - 170),
        radius: isSpore ? 1.4 + Math.random() * 1.8 : 0.9 + Math.random() * 1.4,
        speedX: -7 + Math.random() * 14,
        speedY: -7 - Math.random() * 10,
        alpha: 0.22 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        color: isSpore
          ? i % 2 === 0
            ? "102, 236, 232"
            : "176, 146, 255"
          : "245, 200, 115",
      });
    }
  }

  // --- Update ---
  function update(dt) {
    game.time += dt;
    if (game.gameState === "playing") {
      game.elapsedTime += dt;
      updateHudTimer();
      updatePlayer(dt);
      updateLanternFuel(dt);
      updatePickups(dt);
      updateHazards(dt);
      updateParticles(dt);
      checkExit();
    }
    if (game.screenShake > 0) {
      game.screenShake = Math.max(0, game.screenShake - dt * 28);
    }
    updateMotes(dt);
    updateWater(dt);
  }

  function spawnBurst(x, y, color, count = 12, speed = 95) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        radius: 1.8 + Math.random() * 2.2,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }

  function updateParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) {
        game.particles.splice(i, 1);
      }
    }
  }

  function drawParticles() {
    ctx.save();
    for (const pt of game.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function isInDarknessZone(x, y) {
    for (const z of game.darknessZones) {
      if (Math.hypot(x - z.x, y - z.y) < z.radius) return true;
    }
    return false;
  }

  function updateHazards(dt) {
    const p = game.player;
    if (game.hazardCooldown > 0) {
      game.hazardCooldown = Math.max(0, game.hazardCooldown - dt);
    }

    for (const rock of game.movingRocks) {
      rock.x = rock.baseX + Math.sin(game.time * rock.speed + rock.phase) * rock.ampX;
      rock.y = rock.baseY + Math.sin(game.time * rock.speed + rock.phase) * rock.ampY;

      const dx = p.x - rock.x;
      const dy = p.y - rock.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.radius + rock.radius;

      if (dist < minDist) {
        const nx = dist === 0 ? 1 : dx / dist;
        const ny = dist === 0 ? 0 : dy / dist;
        const overlap = minDist - dist;
        p.x += nx * overlap;
        p.y += ny * overlap;

        if (game.hazardCooldown <= 0) {
          game.hazardCooldown = 0.85;
          // Knock player away and drain a chunk of lantern fuel
          p.vx = nx * 240;
          p.vy = ny * 240;
          game.screenShake = 6;
          spawnBurst(p.x, p.y, "#ff7a6b", 12, 115);
          const fuelLoss = 14;
          p.fuel = Math.max(0, p.fuel - fuelLoss);
          game.collectPopups.push({
            x: p.x,
            y: p.y - 24,
            text: `-${fuelLoss}% FUEL`,
            color: "#ff7a6b",
            life: 0.9,
          });
          if (p.fuel <= 0) {
            p.lanternActive = false;
            showEndOverlay("lost");
          }
        }
      }
    }

    // Update & collide with patrolling cave creatures
    for (const c of game.creatures) {
      c.x = c.baseX + Math.sin(game.time * c.speed + c.phase) * c.ampX;
      c.y = c.baseY + Math.cos(game.time * c.speed * 1.4 + c.phase) * c.ampY;

      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist < p.radius + c.radius && game.hazardCooldown <= 0) {
        game.hazardCooldown = 0.85;
        const nx = dist === 0 ? 1 : dx / dist;
        const ny = dist === 0 ? 0 : dy / dist;
        p.vx = nx * 220;
        p.vy = ny * 220;
        const fuelLoss = 10;
        p.fuel = Math.max(0, p.fuel - fuelLoss);
        game.collectPopups.push({
          x: p.x,
          y: p.y - 24,
          text: `-${fuelLoss}% FUEL`,
          color: "#ff9070",
          life: 0.85,
        });
        if (p.fuel <= 0) {
          p.lanternActive = false;
          showEndOverlay("lost");
        }
      }
    }

    // Dangerous toxic spore zones: slow fuel drain & warning feedback
    for (const hz of game.hazardZones) {
      const dist = Math.hypot(p.x - hz.x, p.y - hz.y);
      if (dist < hz.radius + p.radius * 0.4) {
        p.fuel = Math.max(0, p.fuel - 9 * dt);
        if (game.hazardCooldown <= 0) {
          game.hazardCooldown = 0.6;
          game.collectPopups.push({
            x: p.x,
            y: p.y - 26,
            text: "HAZARD!",
            color: "#b7ff5e",
            life: 0.65,
          });
        }
        if (p.fuel <= 0) {
          p.lanternActive = false;
          showEndOverlay("lost");
        }
      }
    }
  }

  function checkExit() {
    const p = game.player;
    const dist = Math.hypot(p.x - game.exit.x, p.y - game.exit.y);
    if (dist < p.radius + game.exit.radius) {
      showEndOverlay("won");
    }
  }

  function updateHudTimer() {
    if (timerText) {
      const totalSeconds = Math.floor(game.elapsedTime);
      const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
      const secs = String(totalSeconds % 60).padStart(2, "0");
      timerText.textContent = `${mins}:${secs}`;
    }
    if (levelText) {
      levelText.textContent = String(game.level);
    }
  }

  function updatePickups(dt) {
    const p = game.player;

    for (const item of game.pickups) {
      if (item.collected) continue;
      const dist = Math.hypot(p.x - item.x, p.y - item.y);
      if (dist < p.radius + item.radius + 6) {
        item.collected = true;
        if (item.type === "crystal") {
          game.score += item.value;
          game.tutorial.collectedCrystal = true;
          if (sfx) sfx.playCrystal();
          spawnBurst(item.x, item.y, item.color, 14, 110);
          if (scoreText) scoreText.textContent = String(game.score);
          game.collectPopups.push({
            x: item.x,
            y: item.y - 10,
            text: `+${item.value}`,
            color: "#7ff7f5",
            life: 0.9,
          });
        } else {
          p.fuel = Math.min(p.maxFuel, p.fuel + item.value);
          game.tutorial.collectedFuel = true;
          if (sfx) sfx.playFuel();
          spawnBurst(item.x, item.y, "#ffd074", 12, 95);
          if (!p.lanternActive && p.fuel > 0) {
            p.lanternActive = true;
          }
          game.collectPopups.push({
            x: item.x,
            y: item.y - 10,
            text: `+${item.value}% FUEL`,
            color: "#ffd074",
            life: 1.0,
          });
        }
      }
    }

    for (let i = game.collectPopups.length - 1; i >= 0; i--) {
      const pop = game.collectPopups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) {
        game.collectPopups.splice(i, 1);
      }
    }
  }

  function updateLanternFuel(dt) {
    const p = game.player;

    if (p.lanternActive && p.fuel > 0) {
      p.fuel = Math.max(0, p.fuel - p.fuelDrainRate * dt);
      if (p.fuel <= 0) {
        p.lanternActive = false;
        showEndOverlay("lost");
      }
    }

    const ratio = p.fuel / p.maxFuel;
    const isLit = p.lanternActive && ratio > 0;
    const inDarkZone = isInDarknessZone(p.x, p.y);
    let targetRadius = p.baseLanternRadius;

    if (!isLit) {
      targetRadius = p.emptyLanternRadius;
    } else if (ratio < 0.3) {
      // Gradually dim the lantern as fuel gets low
      const t = ratio / 0.3;
      targetRadius = p.emptyLanternRadius + (p.baseLanternRadius - p.emptyLanternRadius) * (0.35 + 0.65 * t);
    }

    if (isLit && inDarkZone) {
      // Darkness zones suppress visibility AND accelerate fuel burn — turn lantern OFF (L) to save fuel
      targetRadius = Math.min(targetRadius, 92);
      p.fuel = Math.max(0, p.fuel - p.fuelDrainRate * 0.45 * dt);
      if (p.fuel <= 0) {
        p.lanternActive = false;
        showEndOverlay("lost");
      }
    }

    p.lanternRadius += (targetRadius - p.lanternRadius) * Math.min(1, dt * 6);

    // Update HUD progress bar, lantern status badge & status text
    const pct = Math.ceil(ratio * 100);
    if (fuelBarFill) {
      fuelBarFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      fuelBarFill.classList.toggle("low", ratio > 0 && ratio < 0.3);
      fuelBarFill.classList.toggle("empty", ratio <= 0);
    }
    if (fuelText) {
      fuelText.textContent = `${pct}%`;
    }
    if (lanternBadge) {
      lanternBadge.classList.toggle("on", isLit);
      lanternBadge.classList.toggle("off", !isLit && ratio > 0);
      lanternBadge.classList.toggle("empty", ratio <= 0);
      lanternBadge.textContent =
        ratio <= 0 ? "Lantern: EMPTY" : isLit ? "Lantern: ON" : "Lantern: OFF";
    }
    if (statusText) {
      if (ratio <= 0) {
        statusText.textContent = "Lantern fuel empty! Press R to refuel.";
      } else if (inDarkZone) {
        statusText.textContent = "Darkness zone — visibility reduced!";
      } else if (!p.lanternActive) {
        statusText.textContent = "Lantern off — conserving fuel.";
      } else if (ratio < 0.3) {
        statusText.textContent = "Lantern fuel is running low...";
      } else {
        statusText.textContent = "Exploring the caverns...";
      }
    }
  }

  function samplePolylineY(points, x) {
    if (x <= points[0].x) return points[0].y;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x || 1);
        return a.y + (b.y - a.y) * t;
      }
    }
    return points[points.length - 1].y;
  }

  function sampleWallX(points, y) {
    // Skip top/bottom corner anchors (index 0 and last) so we sample the inner jagged rock edge
    const inner = points.slice(1, -1);
    if (y <= inner[0].y) return inner[0].x;
    for (let i = 0; i < inner.length - 1; i++) {
      const a = inner[i];
      const b = inner[i + 1];
      if (y >= a.y && y <= b.y) {
        const t = (y - a.y) / (b.y - a.y || 1);
        return a.x + (b.x - a.x) * t;
      }
    }
    return inner[inner.length - 1].x;
  }

  function updatePlayer(dt) {
    const p = game.player;
    let inputX = 0;
    let inputY = 0;

    if (game.keys.has("w") || game.keys.has("arrowup")) inputY -= 1;
    if (game.keys.has("s") || game.keys.has("arrowdown")) inputY += 1;
    if (game.keys.has("a") || game.keys.has("arrowleft")) inputX -= 1;
    if (game.keys.has("d") || game.keys.has("arrowright")) inputX += 1;

    if (inputX !== 0 && inputY !== 0) {
      const inv = 1 / Math.SQRT2;
      inputX *= inv;
      inputY *= inv;
    }

    if (inputX !== 0) {
      p.facing = inputX > 0 ? 1 : -1;
    }

    // Smooth acceleration & deceleration
    if (inputX !== 0 || inputY !== 0) {
      game.tutorial.moved = true;
      p.vx += inputX * p.accel * dt;
      p.vy += inputY * p.accel * dt;

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > p.maxSpeed) {
        const scale = p.maxSpeed / speed;
        p.vx *= scale;
        p.vy *= scale;
      }
    } else {
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 0) {
        const drop = p.friction * dt;
        const nextSpeed = Math.max(0, speed - drop);
        const scale = nextSpeed / speed;
        p.vx *= scale;
        p.vy *= scale;
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Collide against the actual jagged cave walls, ceiling, and floor
    const minX = sampleWallX(game.leftWallPoints, p.y) + p.radius + 8;
    const maxX = sampleWallX(game.rightWallPoints, p.y) - p.radius - 8;
    if (p.x < minX) {
      p.x = minX;
      if (p.vx < 0) p.vx = 0;
    } else if (p.x > maxX) {
      p.x = maxX;
      if (p.vx > 0) p.vx = 0;
    }

    const minY = samplePolylineY(game.ceilingPoints, p.x) + p.radius + 24;
    const maxY = samplePolylineY(game.floorPoints, p.x) - p.radius - 4;
    if (p.y < minY) {
      p.y = minY;
      if (p.vy < 0) p.vy = 0;
    } else if (p.y > maxY) {
      p.y = maxY;
      if (p.vy > 0) p.vy = 0;
    }

    // Resolve collisions against solid rocks and pillars, then re-clamp to cave walls
    resolveObstacleCollisions(p);
    const reMinX = sampleWallX(game.leftWallPoints, p.y) + p.radius + 8;
    const reMaxX = sampleWallX(game.rightWallPoints, p.y) - p.radius - 8;
    p.x = Math.max(reMinX, Math.min(reMaxX, p.x));
    const reMinY = samplePolylineY(game.ceilingPoints, p.x) + p.radius + 24;
    const reMaxY = samplePolylineY(game.floorPoints, p.x) - p.radius - 4;
    p.y = Math.max(reMinY, Math.min(reMaxY, p.y));

    // Smooth idle <-> walk animation state
    const currentSpeed = Math.hypot(p.vx, p.vy);
    const speedRatio = Math.min(1, currentSpeed / p.maxSpeed);
    p.isMoving = currentSpeed > 10;

    const targetBlend = p.isMoving ? speedRatio : 0;
    p.animBlend += (targetBlend - p.animBlend) * Math.min(1, dt * 10);

    if (p.isMoving) {
      p.walkCycle += dt * (5 + speedRatio * 7.5);
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.28 + (1 - speedRatio) * 0.12;
        if (sfx) sfx.playFootstep();
      }
    } else {
      p.stepTimer = 0;
    }

    // Lantern pendulum swing responsive to movement
    const targetSwing = Math.max(-7, Math.min(7, -p.vx * 0.028));
    p.lanternSwing += (targetSwing - p.lanternSwing) * Math.min(1, dt * 8);

    // Subtle idle eye blink timer
    p.blinkTimer -= dt;
    if (p.isBlinking && p.blinkTimer <= 0) {
      p.isBlinking = false;
      p.blinkTimer = 2.4 + Math.random() * 2.6;
    } else if (!p.isBlinking && p.blinkTimer <= 0) {
      p.isBlinking = true;
      p.blinkTimer = 0.13;
    }
  }

  function resolveObstacleCollisions(p) {
    for (const obs of game.obstacles) {
      const dx = p.x - obs.x;
      const dy = p.y - obs.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.radius + obs.radius * 0.85;

      if (dist < minDist) {
        const nx = dist === 0 ? 1 : dx / dist;
        const ny = dist === 0 ? 0 : dy / dist;
        const overlap = minDist - dist;

        // Push player cleanly outside the solid obstacle
        p.x += nx * overlap;
        p.y += ny * overlap;

        // Remove velocity component moving into the obstacle so player slides smoothly
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) {
          p.vx -= vn * nx;
          p.vy -= vn * ny;
        }
      }
    }
  }

  function updateMotes(dt) {
    for (const mote of game.motes) {
      mote.x += mote.speedX * dt + Math.sin(game.time * 0.8 + mote.phase) * 4 * dt;
      mote.y += mote.speedY * dt;

      if (mote.y < 70) {
        mote.y = GAME_HEIGHT - 85;
        mote.x = Math.random() * GAME_WIDTH;
      }
      if (mote.x < 60) mote.x = GAME_WIDTH - 60;
      if (mote.x > GAME_WIDTH - 60) mote.x = 60;
    }
  }

  function updateWater(dt) {
    for (const drop of game.waterDrops) {
      if (drop.delay > 0) {
        drop.delay -= dt;
        continue;
      }
      drop.vy += 420 * dt;
      drop.y += drop.vy * dt;

      if (drop.y >= drop.targetY) {
        game.ripples.push({
          x: drop.x,
          y: drop.targetY,
          radius: 4,
          alpha: 0.75,
        });
        drop.y = drop.startY;
        drop.vy = 20;
        drop.delay = 1.6 + Math.random() * 1.8;
      }
    }

    for (let i = game.ripples.length - 1; i >= 0; i--) {
      const r = game.ripples[i];
      r.radius += 28 * dt;
      r.alpha -= 0.75 * dt;
      if (r.alpha <= 0) {
        game.ripples.splice(i, 1);
      }
    }
  }

  // --- Render ---
  function render() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    ctx.save();
    if (game.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * game.screenShake * 1.4;
      const sy = (Math.random() - 0.5) * game.screenShake * 1.4;
      ctx.translate(sx, sy);
    }

    drawCaveBackground();
    drawFarPillars();
    drawAncientArch();
    drawVines();
    drawStalactites();
    drawWaterPool();
    drawStalagmites();
    drawCaveShell();
    drawSideWalls();
    drawCrystals();
    drawStones();
    drawMushrooms();
    drawWaterDrops();
    drawCaveExit();
    drawEntitiesSorted();
    drawMotes();
    drawParticles();
    drawDarknessOverlay();
    drawCollectPopups();
    drawTutorialHint();
    ctx.restore();
  }

  function drawCaveExit() {
    const ex = game.exit.x;
    const ey = game.exit.y;
    const pulse = 0.85 + Math.sin(game.time * 3) * 0.15;

    ctx.save();
    // Outer soft portal glow
    const glow = ctx.createRadialGradient(ex, ey, 8, ex, ey, 58 * pulse);
    glow.addColorStop(0, "rgba(110, 255, 200, 0.55)");
    glow.addColorStop(0.55, "rgba(65, 210, 175, 0.2)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ex, ey, 58 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Carved stone exit arch
    ctx.fillStyle = "#1b2436";
    ctx.strokeStyle = "#5ee6b8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex - 26, ey + 28);
    ctx.lineTo(ex - 26, ey - 8);
    ctx.arc(ex, ey - 8, 26, Math.PI, 0, false);
    ctx.lineTo(ex + 26, ey + 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing doorway interior
    const innerGrad = ctx.createLinearGradient(ex, ey - 32, ex, ey + 28);
    innerGrad.addColorStop(0, "#b8ffe4");
    innerGrad.addColorStop(1, "#2ba885");
    ctx.fillStyle = innerGrad;
    ctx.beginPath();
    ctx.moveTo(ex - 16, ey + 26);
    ctx.lineTo(ex - 16, ey - 6);
    ctx.arc(ex, ey - 6, 16, Math.PI, 0, false);
    ctx.lineTo(ex + 16, ey + 26);
    ctx.closePath();
    ctx.fill();

    // Label
    ctx.fillStyle = "#d9fff0";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", ex, ey - 42);
    ctx.restore();
  }

  function drawTutorialHint() {
    if (game.gameState !== "playing") return;
    let hint = "Reach the glowing EXIT on the right!";
    if (game.level === 2) {
      if (isInDarknessZone(game.player.x, game.player.y) && game.player.lanternActive) {
        hint = "Darkness drains extra fuel! Press L to turn lantern OFF";
      } else if (game.player.fuel < 40 && game.player.lanternActive) {
        hint = "Fuel is tight! Switch lantern OFF (L) while waiting for rocks";
      } else {
        hint = "Level 2: Toggle L strategically & dodge moving boulders to reach EXIT";
      }
    } else if (!game.tutorial.moved) {
      hint = "Use WASD or Arrow Keys to explore the cave";
    } else if (!game.tutorial.collectedCrystal) {
      hint = "Collect glowing crystals to increase your score";
    } else if (!game.tutorial.toggledLantern) {
      hint = "Press L to turn your lantern OFF and conserve fuel";
    } else if (!game.tutorial.collectedFuel) {
      hint = "Pick up amber flasks to restore lantern fuel";
    }

    ctx.save();
    ctx.font = "600 13px system-ui, sans-serif";
    const textWidth = ctx.measureText(hint).width;
    const bx = GAME_WIDTH * 0.5;
    const by = 34;

    ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
    ctx.strokeStyle = "rgba(245, 185, 81, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx - textWidth * 0.5 - 14, by - 16, textWidth + 28, 28, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f2f4fa";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hint, bx, by - 2);
    ctx.restore();
  }

  function drawEntitiesSorted() {
    // Draw pulsing dangerous spore zones on the cave floor
    for (const hz of game.hazardZones) {
      const pulse = 0.9 + Math.sin(game.time * 3.5 + hz.phase) * 0.1;
      const grad = ctx.createRadialGradient(hz.x, hz.y, 4, hz.x, hz.y, hz.radius * pulse);
      grad.addColorStop(0, "rgba(165, 245, 78, 0.38)");
      grad.addColorStop(0.65, "rgba(92, 168, 42, 0.22)");
      grad.addColorStop(1, "rgba(40, 80, 20, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = "rgba(185, 255, 100, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw patrol tracks behind moving rocks
    for (const rock of game.movingRocks) {
      ctx.save();
      ctx.strokeStyle = "rgba(180, 110, 95, 0.28)";
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(rock.baseX - rock.ampX, rock.baseY - rock.ampY);
      ctx.lineTo(rock.baseX + rock.ampX, rock.baseY + rock.ampY);
      ctx.stroke();
      ctx.restore();
    }

    const items = game.obstacles.map((obs) => ({
      sortY: obs.y,
      draw: () => drawObstacle(obs),
    }));
    for (const rock of game.movingRocks) {
      items.push({
        sortY: rock.y,
        draw: () => drawMovingRock(rock),
      });
    }
    for (const c of game.creatures) {
      items.push({
        sortY: c.y,
        draw: () => drawCreature(c),
      });
    }
    for (const pickup of game.pickups) {
      if (pickup.collected) continue;
      items.push({
        sortY: pickup.y,
        draw: () => drawPickup(pickup),
      });
    }
    items.push({
      sortY: game.player.y,
      draw: drawPlayer,
    });
    items.sort((a, b) => a.sortY - b.sortY);
    for (const item of items) {
      item.draw();
    }
  }

  function drawMovingRock(rock) {
    const r = rock.radius;
    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.52)";
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y + r * 0.65, r * 1.05, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rolling/pulsing boulder body with subtle danger rim
    const grad = ctx.createRadialGradient(rock.x - r * 0.3, rock.y - r * 0.3, 2, rock.x, rock.y, r);
    grad.addColorStop(0, "#755250");
    grad.addColorStop(0.65, "#3b2c36");
    grad.addColorStop(1, "#1e1620");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 118, 92, 0.7)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating crack lines to convey motion
    const spin = Math.sin(game.time * rock.speed + rock.phase) * 1.8;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(spin);
    ctx.strokeStyle = "rgba(255, 175, 145, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.2);
    ctx.lineTo(r * 0.1, r * 0.1);
    ctx.lineTo(r * 0.5, -r * 0.35);
    ctx.stroke();
    ctx.restore();
  }

  function drawCreature(c) {
    const flap = Math.sin(game.time * 12 + c.phase) * 6;
    const x = c.x;
    const y = c.y;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + 18, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = "#2b1d36";
    ctx.strokeStyle = "rgba(255, 95, 105, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 4, y);
    ctx.quadraticCurveTo(x - 16, y - 10 + flap, x - 20, y + 4 + flap * 0.5);
    ctx.lineTo(x - 4, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 4, y);
    ctx.quadraticCurveTo(x + 16, y - 10 + flap, x + 20, y + 4 + flap * 0.5);
    ctx.lineTo(x + 4, y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Body
    ctx.fillStyle = "#1c1324";
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Glowing warning eyes
    ctx.fillStyle = "#ff5c6c";
    ctx.beginPath();
    ctx.arc(x - 2.6, y - 1.5, 1.7, 0, Math.PI * 2);
    ctx.arc(x + 2.6, y - 1.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPickup(item) {
    const hover = Math.sin(game.time * 3.2 + item.phase) * 3.5;
    const x = item.x;
    const y = item.y + hover;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(item.x, item.y + 12, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (item.type === "crystal") {
      // Glow halo
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 24);
      glow.addColorStop(0, item.color === "#4de2e6" ? "rgba(77, 226, 230, 0.45)" : "rgba(154, 124, 255, 0.45)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();

      // Faceted diamond crystal
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x + 8.5, y - 2);
      ctx.lineTo(x, y + 12);
      ctx.lineTo(x - 8.5, y - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
      ctx.beginPath();
      ctx.moveTo(x, y - 13);
      ctx.lineTo(x - 3, y - 2);
      ctx.lineTo(x, y + 12);
      ctx.lineTo(x - 8.5, y - 2);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // Fuel container (lantern oil flask)
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 22);
    glow.addColorStop(0, "rgba(245, 185, 81, 0.42)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    // Flask neck
    ctx.fillStyle = "#8c6d3b";
    ctx.fillRect(x - 3.5, y - 11, 7, 4);

    // Canister body
    ctx.fillStyle = "#d97b29";
    ctx.beginPath();
    ctx.roundRect(x - 8.5, y - 7, 17, 16, 4);
    ctx.fill();

    // Amber fuel window stripe
    ctx.fillStyle = "#ffe29a";
    ctx.fillRect(x - 5.5, y - 1, 11, 5);
  }

  function drawCollectPopups() {
    ctx.save();
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const pop of game.collectPopups) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  function drawObstacle(obs) {
    if (obs.type === "pillar") {
      const r = obs.radius;
      const h = obs.height;

      // Ground shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y + r * 0.45, r * 1.15, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pillar shaft
      const grad = ctx.createLinearGradient(obs.x - r, obs.y, obs.x + r, obs.y);
      grad.addColorStop(0, "#1c2335");
      grad.addColorStop(0.45, "#3a4766");
      grad.addColorStop(1, "#141926");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(obs.x - r * 0.82, obs.y - h, r * 1.64, h + r * 0.35, 8);
      ctx.fill();

      // Broken top cap
      ctx.fillStyle = "#465578";
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y - h, r * 0.82, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rim cracks
      ctx.strokeStyle = "rgba(18, 22, 34, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(obs.x - r * 0.35, obs.y - h * 0.65);
      ctx.lineTo(obs.x - r * 0.1, obs.y - h * 0.45);
      ctx.lineTo(obs.x - r * 0.25, obs.y - h * 0.22);
      ctx.stroke();
      return;
    }

    // Solid cave rock / boulder
    const r = obs.radius;
    ctx.fillStyle = "rgba(0, 0, 0, 0.46)";
    ctx.beginPath();
    ctx.ellipse(obs.x, obs.y + r * 0.48, r * 1.08, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(obs.x - r * 0.5, obs.y - r, obs.x + r * 0.5, obs.y + r * 0.6);
    grad.addColorStop(0, obs.type === "boulder" ? "#54627e" : "#44516e");
    grad.addColorStop(1, "#1b2233");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(obs.x - r, obs.y + r * 0.18);
    ctx.lineTo(obs.x - r * 0.68, obs.y - r * 0.66);
    ctx.lineTo(obs.x + r * 0.08, obs.y - r * 0.88);
    ctx.lineTo(obs.x + r * 0.78, obs.y - r * 0.5);
    ctx.lineTo(obs.x + r, obs.y + r * 0.24);
    ctx.lineTo(obs.x + r * 0.48, obs.y + r * 0.52);
    ctx.lineTo(obs.x - r * 0.56, obs.y + r * 0.5);
    ctx.closePath();
    ctx.fill();

    // Subtle top highlight edge
    ctx.strokeStyle = "rgba(145, 172, 215, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(obs.x - r * 0.64, obs.y - r * 0.6);
    ctx.lineTo(obs.x + r * 0.08, obs.y - r * 0.82);
    ctx.lineTo(obs.x + r * 0.7, obs.y - r * 0.46);
    ctx.stroke();
  }

  function drawCaveBackground() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    bgGrad.addColorStop(0, "#090d16");
    bgGrad.addColorStop(0.5, "#121a2a");
    bgGrad.addColorStop(1, "#090d15");

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Soft bioluminescent cavern haze
    const hazeGrad = ctx.createRadialGradient(
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.5,
      50,
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.5,
      GAME_WIDTH * 0.58
    );
    hazeGrad.addColorStop(0, "rgba(56, 98, 128, 0.24)");
    hazeGrad.addColorStop(0.6, "rgba(38, 42, 76, 0.16)");
    hazeGrad.addColorStop(1, "rgba(8, 10, 16, 0)");
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  function drawFarPillars() {
    for (const pillar of game.farPillars) {
      const grad = ctx.createLinearGradient(pillar.x - pillar.width, 0, pillar.x + pillar.width, 0);
      grad.addColorStop(0, "#101624");
      grad.addColorStop(0.5, "#1b2438");
      grad.addColorStop(1, "#0f1421");
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(pillar.x - pillar.width * 0.55, 0);
      ctx.lineTo(pillar.x + pillar.width * 0.55, 0);
      ctx.lineTo(pillar.x + pillar.width * 0.4 + pillar.sway, GAME_HEIGHT * 0.5);
      ctx.lineTo(pillar.x + pillar.width * 0.65, GAME_HEIGHT);
      ctx.lineTo(pillar.x - pillar.width * 0.65, GAME_HEIGHT);
      ctx.lineTo(pillar.x - pillar.width * 0.4 + pillar.sway, GAME_HEIGHT * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawAncientArch() {
    const cx = GAME_WIDTH * 0.5;
    const baseY = GAME_HEIGHT - 74;

    ctx.save();
    // Outer stone archway
    ctx.fillStyle = "#161d2e";
    ctx.beginPath();
    ctx.moveTo(cx - 110, baseY);
    ctx.lineTo(cx - 110, baseY - 110);
    ctx.arc(cx, baseY - 110, 110, Math.PI, 0, false);
    ctx.lineTo(cx + 110, baseY);
    ctx.lineTo(cx + 76, baseY);
    ctx.lineTo(cx + 76, baseY - 110);
    ctx.arc(cx, baseY - 110, 76, 0, Math.PI, true);
    ctx.lineTo(cx - 76, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(110, 145, 190, 0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Faint glowing rune dots along the arch
    const runePulse = 0.45 + Math.sin(game.time * 2.1) * 0.25;
    ctx.fillStyle = `rgba(94, 232, 224, ${runePulse})`;
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (Math.PI / 6) * (i + 1);
      const rx = cx + Math.cos(a) * 93;
      const ry = baseY - 110 + Math.sin(a) * 93;
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVines() {
    ctx.save();
    ctx.strokeStyle = "#1e3a38";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";

    for (const v of game.vines) {
      const sway = Math.sin(game.time * 1.1 + v.phase) * 7;
      ctx.beginPath();
      ctx.moveTo(v.x, v.y);
      ctx.quadraticCurveTo(v.x + sway, v.y + v.len * 0.5, v.x + sway * 1.4, v.y + v.len);
      ctx.stroke();

      // Tiny leaves
      ctx.fillStyle = "#2b5b52";
      for (let i = 1; i <= 3; i++) {
        const t = i * 0.28;
        const lx = v.x + sway * t * 1.2;
        const ly = v.y + v.len * t;
        ctx.beginPath();
        ctx.ellipse(lx + (i % 2 === 0 ? 5 : -5), ly, 5, 2.2, i % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawStalactites() {
    for (const s of game.stalactites) {
      const grad = ctx.createLinearGradient(s.x - s.width * 0.5, s.y, s.x + s.width * 0.5, s.y);
      grad.addColorStop(0, "#121724");
      grad.addColorStop(0.45, "#252f46");
      grad.addColorStop(1, "#0d111b");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.x - s.width * 0.5, s.y);
      ctx.lineTo(s.x + s.width * 0.5, s.y);
      ctx.lineTo(s.x + s.width * 0.14, s.y + s.length * 0.65);
      ctx.lineTo(s.x, s.y + s.length);
      ctx.lineTo(s.x - s.width * 0.18, s.y + s.length * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawStalagmites() {
    for (const s of game.stalagmites) {
      const grad = ctx.createLinearGradient(s.x - s.width * 0.5, s.y, s.x + s.width * 0.5, s.y);
      grad.addColorStop(0, "#121724");
      grad.addColorStop(0.5, "#27324a");
      grad.addColorStop(1, "#0c1019");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(s.x - s.width * 0.5, s.y + 10);
      ctx.lineTo(s.x - s.width * 0.18, s.y - s.height * 0.55);
      ctx.lineTo(s.x, s.y - s.height);
      ctx.lineTo(s.x + s.width * 0.2, s.y - s.height * 0.5);
      ctx.lineTo(s.x + s.width * 0.5, s.y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWaterPool() {
    const px = 536;
    const py = GAME_HEIGHT - 74;

    const poolGrad = ctx.createRadialGradient(px, py, 10, px, py, 118);
    poolGrad.addColorStop(0, "rgba(76, 178, 198, 0.35)");
    poolGrad.addColorStop(0.65, "rgba(28, 72, 98, 0.45)");
    poolGrad.addColorStop(1, "rgba(12, 22, 34, 0)");

    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(px, py, 116, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expanding water ripples
    ctx.strokeStyle = "rgba(120, 225, 240, 0.55)";
    ctx.lineWidth = 1.5;
    for (const r of game.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCaveShell() {
    // Ceiling rock mass
    ctx.fillStyle = "#0b0f18";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of game.ceilingPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, 0);
    ctx.closePath();
    ctx.fill();

    // Outer ceiling strata shadow
    ctx.fillStyle = "#07090f";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of game.ceilingInnerPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle ceiling rim highlight
    ctx.strokeStyle = "#26314a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.ceilingPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Floor rock mass
    ctx.fillStyle = "#0f1420";
    ctx.beginPath();
    ctx.moveTo(0, GAME_HEIGHT);
    for (const pt of game.floorPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Lower floor strata shadow
    ctx.fillStyle = "#07090f";
    ctx.beginPath();
    ctx.moveTo(0, GAME_HEIGHT);
    for (const pt of game.floorInnerPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Subtle floor rim highlight
    ctx.strokeStyle = "#31405e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.floorPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
  }

  function drawSideWalls() {
    ctx.fillStyle = "#0a0d16";
    ctx.strokeStyle = "#28334b";
    ctx.lineWidth = 2;

    // Left wall
    ctx.beginPath();
    game.leftWallPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right wall
    ctx.beginPath();
    game.rightWallPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawCrystals() {
    const pulse = 0.88 + Math.sin(game.time * 2.4) * 0.12;

    for (const cluster of game.crystals) {
      // Soft radial glow halo
      const glow = ctx.createRadialGradient(cluster.x, cluster.y - 12, 4, cluster.x, cluster.y - 12, 74 * pulse);
      glow.addColorStop(0, cluster.glow);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cluster.x, cluster.y - 12, 74 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Faceted crystal shards
      for (const shard of cluster.shards) {
        ctx.save();
        ctx.translate(cluster.x, cluster.y);
        ctx.rotate(shard.angle);

        ctx.fillStyle = cluster.color;
        ctx.beginPath();
        ctx.moveTo(-shard.w * 0.5, 0);
        ctx.lineTo(-shard.w * 0.35, -shard.len * 0.72);
        ctx.lineTo(0, -shard.len);
        ctx.lineTo(shard.w * 0.35, -shard.len * 0.72);
        ctx.lineTo(shard.w * 0.5, 0);
        ctx.closePath();
        ctx.fill();

        // Bright inner facet highlight
        ctx.fillStyle = "rgba(255, 255, 255, 0.38)";
        ctx.beginPath();
        ctx.moveTo(-shard.w * 0.1, -2);
        ctx.lineTo(-shard.w * 0.2, -shard.len * 0.7);
        ctx.lineTo(0, -shard.len);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    }
  }

  function drawStones() {
    for (const st of game.stones) {
      // Base shadow
      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.beginPath();
      ctx.ellipse(st.x, st.y + st.ry * 0.65, st.rx * 1.05, st.ry * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone body
      const grad = ctx.createLinearGradient(st.x, st.y - st.ry, st.x, st.y + st.ry);
      grad.addColorStop(0, "#3a4663");
      grad.addColorStop(1, "#181f30");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(st.x, st.y, st.rx, st.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rim highlight
      ctx.strokeStyle = "rgba(130, 155, 200, 0.25)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(st.x, st.y - 1, st.rx * 0.9, st.ry * 0.8, 0, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }

  function drawMushrooms() {
    for (const m of game.mushrooms) {
      // Stem
      ctx.strokeStyle = "#8a99b5";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x, m.y - m.h);
      ctx.stroke();

      // Glowing cap
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y - m.h, m.r, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWaterDrops() {
    ctx.fillStyle = "rgba(155, 232, 245, 0.8)";
    for (const drop of game.waterDrops) {
      if (drop.delay > 0) continue;
      ctx.beginPath();
      ctx.ellipse(drop.x, drop.y, 2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPlayer() {
    const p = game.player;
    const blend = p.animBlend;

    // Blended idle breathing and walking bob
    const idleBreath = Math.sin(game.time * 2.6) * 1.6;
    const walkBob = Math.abs(Math.sin(p.walkCycle)) * -3.8;
    const bob = idleBreath * (1 - blend) + walkBob * blend;

    const stride = Math.sin(p.walkCycle) * 6.5 * blend;
    const footLiftA = Math.max(0, Math.cos(p.walkCycle)) * 2.5 * blend;
    const footLiftB = Math.max(0, -Math.cos(p.walkCycle)) * 2.5 * blend;

    const lean = (p.vx / p.maxSpeed) * 0.12;
    const scarfSway =
      Math.sin(game.time * 3.1) * 2.2 * (1 - blend) +
      Math.sin(p.walkCycle * 2) * 2.5 * blend -
      p.vx * 0.028;

    const lanternX = p.x + p.facing * 20 + p.lanternSwing * 0.55;
    const lanternY = p.y - 2 + bob + Math.sin(game.time * 2.4) * 1.1 * (1 - blend);

    // Ground shadow scales subtly with bob height
    const shadowScale = 1 - Math.abs(bob) * 0.025;
    ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.radius + 5, p.radius * 0.95 * shadowScale, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Explorer boots / legs
    ctx.strokeStyle = "#1c2333";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y + 8 + bob);
    ctx.lineTo(p.x - 4 + stride, p.y + 18 - footLiftA);
    ctx.moveTo(p.x + 4, p.y + 8 + bob);
    ctx.lineTo(p.x + 4 - stride, p.y + 18 - footLiftB);
    ctx.stroke();

    // Upper body with subtle lean in movement direction
    ctx.save();
    ctx.translate(p.x, p.y + 8 + bob);
    ctx.rotate(lean);
    ctx.translate(-p.x, -(p.y + 8 + bob));

    // Backpack behind player
    ctx.fillStyle = "#5c4030";
    ctx.beginPath();
    ctx.roundRect(p.x - p.facing * 14 - 5, p.y - 10 + bob, 10, 18, 4);
    ctx.fill();

    // Flowing scarf trailing smoothly
    ctx.strokeStyle = "#c8553d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x - p.facing * 4, p.y - 10 + bob);
    ctx.quadraticCurveTo(
      p.x - p.facing * 12 + scarfSway,
      p.y - 6 + bob,
      p.x - p.facing * 19 + scarfSway * 1.5,
      p.y + 1 + bob
    );
    ctx.stroke();

    // Coat / cloak body
    ctx.fillStyle = "#2d3b54";
    ctx.beginPath();
    ctx.roundRect(p.x - 11, p.y - 12 + bob, 22, 24, 8);
    ctx.fill();

    // Warm rim highlight facing the lantern
    ctx.strokeStyle = "rgba(255, 204, 112, 0.38)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 10, p.y - 9 + bob);
    ctx.lineTo(p.x + p.facing * 10, p.y + 8 + bob);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#e0c2a8";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 18 + bob, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye facing movement direction (with natural idle blink)
    ctx.fillStyle = "#182030";
    if (p.isBlinking) {
      ctx.fillRect(p.x + p.facing * 2.2, p.y - 18.8 + bob, 3, 1.2);
    } else {
      ctx.beginPath();
      ctx.arc(p.x + p.facing * 3.5, p.y - 18.5 + bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Explorer hat / hood
    ctx.fillStyle = "#3f4f6e";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 20 + bob, 9.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2b364d";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x - 12, p.y - 20 + bob);
    ctx.lineTo(p.x + 12, p.y - 20 + bob);
    ctx.stroke();

    ctx.restore();

    // Lantern arm
    ctx.strokeStyle = "#4b5d7e";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 6, p.y - 4 + bob);
    ctx.lineTo(lanternX, lanternY - 7);
    ctx.stroke();

    // Lantern casing
    ctx.fillStyle = "#8c6d3b";
    ctx.fillRect(lanternX - 4.5, lanternY - 7, 9, 2.5);
    ctx.fillRect(lanternX - 4.5, lanternY + 4.5, 9, 2.5);

    // Lantern flame core (dims when off or empty)
    const isLit = p.lanternActive && p.fuel > 0;
    const flicker = 1 + Math.sin(game.time * 13) * 0.08 + Math.cos(game.time * 23) * 0.05;
    if (isLit) {
      ctx.fillStyle = "#ffdfa0";
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, 4.4 * flicker, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(120, 105, 95, 0.45)";
      ctx.beginPath();
      ctx.arc(lanternX, lanternY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMotes() {
    for (const mote of game.motes) {
      ctx.fillStyle = `rgba(${mote.color}, ${mote.alpha})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDarknessOverlay() {
    const p = game.player;
    const blend = p.animBlend;
    const idleBreath = Math.sin(game.time * 2.6) * 1.6;
    const walkBob = Math.abs(Math.sin(p.walkCycle)) * -3.8;
    const bob = idleBreath * (1 - blend) + walkBob * blend;

    const isLit = p.lanternActive && p.fuel > 0;
    const flicker = isLit
      ? Math.sin(game.time * 11) * 5 + Math.cos(game.time * 19) * 3.5
      : Math.sin(game.time * 5) * 1.5;
    const lightX = p.x + p.facing * 20 + p.lanternSwing * 0.55;
    const lightY = p.y - 2 + bob;
    const outerRadius = Math.max(24, p.lanternRadius + flicker);

    // 1. Fill offscreen lighting buffer with deep cave darkness
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    lightCtx.fillStyle = "rgba(3, 4, 8, 0.96)";
    lightCtx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 2. Carve out circular light around the lantern using destination-out
    lightCtx.globalCompositeOperation = "destination-out";

    const lanternCutout = lightCtx.createRadialGradient(
      lightX,
      lightY,
      10,
      lightX,
      lightY,
      outerRadius
    );
    lanternCutout.addColorStop(0, "rgba(0, 0, 0, 1)");
    lanternCutout.addColorStop(0.55, "rgba(0, 0, 0, 0.92)");
    lanternCutout.addColorStop(0.8, "rgba(0, 0, 0, 0.45)");
    lanternCutout.addColorStop(1, "rgba(0, 0, 0, 0)");

    lightCtx.fillStyle = lanternCutout;
    lightCtx.beginPath();
    lightCtx.arc(lightX, lightY, outerRadius, 0, Math.PI * 2);
    lightCtx.fill();

    // Soft faint cutouts for glowing crystal clusters so they glimmer in the dark
    for (const cluster of game.crystals) {
      const crystalRadius = 56 + Math.sin(game.time * 2.4 + cluster.x) * 6;
      const cGrad = lightCtx.createRadialGradient(
        cluster.x,
        cluster.y - 14,
        2,
        cluster.x,
        cluster.y - 14,
        crystalRadius
      );
      cGrad.addColorStop(0, "rgba(0, 0, 0, 0.62)");
      cGrad.addColorStop(0.6, "rgba(0, 0, 0, 0.2)");
      cGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      lightCtx.fillStyle = cGrad;
      lightCtx.beginPath();
      lightCtx.arc(cluster.x, cluster.y - 14, crystalRadius, 0, Math.PI * 2);
      lightCtx.fill();
    }

    // Subtle shimmer cutouts for collectible crystals & fuel canisters
    for (const item of game.pickups) {
      if (item.collected) continue;
      const r = item.type === "crystal" ? 38 : 34;
      const pGrad = lightCtx.createRadialGradient(item.x, item.y, 2, item.x, item.y, r);
      pGrad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      pGrad.addColorStop(0.6, "rgba(0, 0, 0, 0.22)");
      pGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      lightCtx.fillStyle = pGrad;
      lightCtx.beginPath();
      lightCtx.arc(item.x, item.y, r, 0, Math.PI * 2);
      lightCtx.fill();
    }

    // Soft beacon cutout for the cave exit so players always see their goal
    const exitRadius = 68 + Math.sin(game.time * 3) * 6;
    const exGrad = lightCtx.createRadialGradient(
      game.exit.x,
      game.exit.y,
      6,
      game.exit.x,
      game.exit.y,
      exitRadius
    );
    exGrad.addColorStop(0, "rgba(0, 0, 0, 0.92)");
    exGrad.addColorStop(0.55, "rgba(0, 0, 0, 0.45)");
    exGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    lightCtx.fillStyle = exGrad;
    lightCtx.beginPath();
    lightCtx.arc(game.exit.x, game.exit.y, exitRadius, 0, Math.PI * 2);
    lightCtx.fill();

    // 3. Draw warm additive lantern glow directly onto the scene before applying darkness
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const glowStrength = isLit ? 0.42 : 0.05;
    const warmGlow = ctx.createRadialGradient(lightX, lightY, 6, lightX, lightY, outerRadius * 0.95);
    warmGlow.addColorStop(0, `rgba(255, 206, 108, ${glowStrength})`);
    warmGlow.addColorStop(0.35, `rgba(245, 168, 66, ${glowStrength * 0.42})`);
    warmGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = warmGlow;
    ctx.beginPath();
    ctx.arc(lightX, lightY, outerRadius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Composite darkness layer on top of the cave
    ctx.drawImage(lightCanvas, 0, 0);

    // 4b. Heavy swirling darkness zones in Level 2
    for (const z of game.darknessZones) {
      const pulse = 1 + Math.sin(game.time * 2 + z.x * 0.02) * 0.05;
      const zGrad = ctx.createRadialGradient(z.x, z.y, z.radius * 0.2, z.x, z.y, z.radius * pulse);
      zGrad.addColorStop(0, "rgba(2, 3, 8, 0.88)");
      zGrad.addColorStop(0.7, "rgba(6, 5, 18, 0.55)");
      zGrad.addColorStop(1, "rgba(6, 5, 18, 0)");
      ctx.fillStyle = zGrad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Crisp glowing flame bloom on top of everything
    ctx.save();
    const bloomRadius = isLit ? 22 : 8;
    const bloomAlpha = isLit ? 0.85 : 0.2;
    const bloom = ctx.createRadialGradient(lightX, lightY, 1, lightX, lightY, bloomRadius);
    bloom.addColorStop(0, `rgba(255, 240, 190, ${bloomAlpha})`);
    bloom.addColorStop(0.45, `rgba(255, 190, 82, ${bloomAlpha * 0.35})`);
    bloom.addColorStop(1, "rgba(255, 160, 40, 0)");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(lightX, lightY, bloomRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- Main Game Loop ---
  function gameLoop(timestamp) {
    if (!game.running) return;

    if (!game.lastTimestamp) {
      game.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - game.lastTimestamp) / 1000;
    const dt = Math.min(rawDt, 0.05); // clamp delta time to avoid huge jumps
    game.lastTimestamp = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  // --- Initialize ---
  function init() {
    setupInput();
    buildCave();
    game.player.x = 148;
    game.player.y = 300;
    window.requestAnimationFrame(gameLoop);
  }

  init();
})();
