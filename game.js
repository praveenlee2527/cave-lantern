(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const GAME_WIDTH = canvas.width;
  const GAME_HEIGHT = canvas.height;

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
      speed: 220,
      vx: 0,
      vy: 0,
      facing: 1,
      lanternRadius: 190,
    },
    motes: [],
    ceilingPoints: [],
    floorPoints: [],
    farPillars: [],
  };

  // --- Input Setup ---
  function setupInput() {
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) {
        event.preventDefault();
      }
      game.keys.add(key);
    });

    window.addEventListener("keyup", (event) => {
      game.keys.delete(event.key.toLowerCase());
    });

    window.addEventListener("blur", () => {
      game.keys.clear();
    });
  }

  // --- Procedural Cave Geometry ---
  function buildCave() {
    const step = 40;
    const count = Math.ceil(GAME_WIDTH / step) + 1;

    // Jagged ceiling profile with stalactites
    game.ceilingPoints = [];
    for (let i = 0; i < count; i++) {
      const x = i * step;
      const base = 68 + Math.sin(i * 0.6) * 18 + Math.cos(i * 1.7) * 14;
      const stalactite = i % 3 === 1 ? 26 + ((i * 19) % 28) : 0;
      game.ceilingPoints.push({ x, y: base + stalactite });
    }

    // Uneven cave floor with gentle dips
    game.floorPoints = [];
    for (let i = 0; i < count; i++) {
      const x = i * step;
      const base = GAME_HEIGHT - 74 + Math.cos(i * 0.5) * 14 + Math.sin(i * 1.4) * 10;
      const stalagmite = i % 5 === 2 ? -18 - ((i * 13) % 16) : 0;
      game.floorPoints.push({ x, y: base + stalagmite });
    }

    // Background stone pillars for depth
    game.farPillars = [
      { x: 140, width: 68, sway: 8 },
      { x: 350, width: 52, sway: -6 },
      { x: 610, width: 76, sway: 10 },
      { x: 830, width: 58, sway: -8 },
    ];

    // Floating dust motes
    game.motes = [];
    for (let i = 0; i < 42; i++) {
      game.motes.push({
        x: Math.random() * GAME_WIDTH,
        y: 80 + Math.random() * (GAME_HEIGHT - 160),
        radius: 1 + Math.random() * 1.8,
        speedX: -6 + Math.random() * 12,
        speedY: -8 - Math.random() * 10,
        alpha: 0.18 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  // --- Update ---
  function update(dt) {
    game.time += dt;

    updatePlayer(dt);
    updateMotes(dt);
  }

  function updatePlayer(dt) {
    const p = game.player;
    let dx = 0;
    let dy = 0;

    if (game.keys.has("w") || game.keys.has("arrowup")) dy -= 1;
    if (game.keys.has("s") || game.keys.has("arrowdown")) dy += 1;
    if (game.keys.has("a") || game.keys.has("arrowleft")) dx -= 1;
    if (game.keys.has("d") || game.keys.has("arrowright")) dx += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    if (dx !== 0) {
      p.facing = dx > 0 ? 1 : -1;
    }

    p.vx = dx * p.speed;
    p.vy = dy * p.speed;

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player inside the playable cavern bounds
    const padX = p.radius + 14;
    const minY = 128;
    const maxY = GAME_HEIGHT - 106;

    p.x = Math.max(padX, Math.min(GAME_WIDTH - padX, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));
  }

  function updateMotes(dt) {
    for (const mote of game.motes) {
      mote.x += mote.speedX * dt + Math.sin(game.time * 0.8 + mote.phase) * 4 * dt;
      mote.y += mote.speedY * dt;

      if (mote.y < 70) {
        mote.y = GAME_HEIGHT - 85;
        mote.x = Math.random() * GAME_WIDTH;
      }
      if (mote.x < 0) mote.x = GAME_WIDTH;
      if (mote.x > GAME_WIDTH) mote.x = 0;
    }
  }

  // --- Render ---
  function render() {
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    drawCaveBackground();
    drawFarPillars();
    drawCaveShell();
    drawPlayer();
    drawMotes();
    drawDarknessOverlay();
  }

  function drawCaveBackground() {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    bgGrad.addColorStop(0, "#090b12");
    bgGrad.addColorStop(0.5, "#111521");
    bgGrad.addColorStop(1, "#0a0c13");

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle deep cavern arch glow
    const archGrad = ctx.createRadialGradient(
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.48,
      60,
      GAME_WIDTH * 0.5,
      GAME_HEIGHT * 0.48,
      GAME_WIDTH * 0.62
    );
    archGrad.addColorStop(0, "rgba(42, 52, 78, 0.28)");
    archGrad.addColorStop(1, "rgba(8, 10, 16, 0)");
    ctx.fillStyle = archGrad;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  function drawFarPillars() {
    ctx.fillStyle = "#161b29";
    for (const pillar of game.farPillars) {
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

  function drawCaveShell() {
    // Ceiling rock mass
    ctx.fillStyle = "#0b0d14";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const pt of game.ceilingPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle ceiling rim highlight
    ctx.strokeStyle = "#22293b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.ceilingPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    // Floor rock mass
    ctx.fillStyle = "#0b0d14";
    ctx.beginPath();
    ctx.moveTo(0, GAME_HEIGHT);
    for (const pt of game.floorPoints) {
      ctx.lineTo(pt.x, pt.y);
    }
    ctx.lineTo(GAME_WIDTH, GAME_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Subtle floor rim highlight
    ctx.strokeStyle = "#2b344a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.floorPoints.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
  }

  function drawPlayer() {
    const p = game.player;
    const bob = Math.sin(game.time * 4) * 2;
    const lanternX = p.x + p.facing * 18;
    const lanternY = p.y - 2 + bob;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.radius + 4, p.radius * 0.9, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Player body placeholder (cloaked explorer silhouette)
    ctx.fillStyle = "#2f3a52";
    ctx.beginPath();
    ctx.roundRect(p.x - 11, p.y - 12 + bob, 22, 28, 9);
    ctx.fill();

    // Hood / head placeholder
    ctx.fillStyle = "#3f4d6b";
    ctx.beginPath();
    ctx.arc(p.x, p.y - 18 + bob, 10, 0, Math.PI * 2);
    ctx.fill();

    // Lantern handle arm
    ctx.strokeStyle = "#6c7a99";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.facing * 8, p.y - 4 + bob);
    ctx.lineTo(lanternX, lanternY - 5);
    ctx.stroke();

    // Lantern core
    const flicker = 1 + Math.sin(game.time * 13) * 0.08 + Math.cos(game.time * 23) * 0.05;
    ctx.fillStyle = "#ffd98a";
    ctx.beginPath();
    ctx.arc(lanternX, lanternY, 4.5 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMotes() {
    for (const mote of game.motes) {
      ctx.fillStyle = `rgba(245, 200, 115, ${mote.alpha})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDarknessOverlay() {
    const p = game.player;
    const flicker = Math.sin(game.time * 11) * 6 + Math.cos(game.time * 19) * 4;
    const lightX = p.x + p.facing * 18;
    const lightY = p.y - 2;
    const outerRadius = p.lanternRadius + flicker;

    // Warm ambient lantern tint inside the lit area
    const warmGlow = ctx.createRadialGradient(lightX, lightY, 12, lightX, lightY, outerRadius);
    warmGlow.addColorStop(0, "rgba(255, 198, 92, 0.28)");
    warmGlow.addColorStop(0.45, "rgba(245, 165, 66, 0.10)");
    warmGlow.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = warmGlow;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Vignette darkness framing the cave around the lantern
    const darkness = ctx.createRadialGradient(
      lightX,
      lightY,
      outerRadius * 0.35,
      lightX,
      lightY,
      Math.max(GAME_WIDTH, GAME_HEIGHT) * 0.62
    );
    darkness.addColorStop(0, "rgba(5, 6, 10, 0)");
    darkness.addColorStop(0.48, "rgba(5, 6, 10, 0.42)");
    darkness.addColorStop(1, "rgba(4, 5, 8, 0.92)");

    ctx.fillStyle = darkness;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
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
    window.requestAnimationFrame(gameLoop);
  }

  init();
})();
