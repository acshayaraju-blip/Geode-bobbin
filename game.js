(() => {
  "use strict";

  // ===== Audio Synthesizer (No External Assets Needed) =====
  class CrystalAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone(freq, duration = 0.14, type = "sine", gainVal = 0.08, endFreq = null) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    wind() {
      this.playTone(520, 0.14, "triangle", 0.07, 740);
    }

    rotate() {
      this.playTone(390, 0.09, "sine", 0.06, 460);
    }

    match() {
      this.playTone(523, 0.18, "sine", 0.08, 659);
      setTimeout(() => this.playTone(784, 0.24, "triangle", 0.08, 1046), 90);
    }

    collision() {
      this.playTone(170, 0.25, "sawtooth", 0.09, 75);
    }

    win() {
      [523, 659, 784, 1046].forEach((n, i) => {
        setTimeout(() => this.playTone(n, 0.28, "triangle", 0.08), i * 110);
      });
    }

    lose() {
      [330, 277, 220].forEach((n, i) => {
        setTimeout(() => this.playTone(n, 0.26, "sawtooth", 0.06), i * 130);
      });
    }
  }

  // ===== Level Definitions (Balanced Level 1 & Level 2) =====
  const LEVELS = [
    {
      id: 0,
      name: "Quartz Nursery",
      moves: 14,
      spoolCapacity: 1150,
      wind: { x: 0, y: 0, label: "Calm" },
      bobbins: [
        { id: 0, x: 260, y: 310, nodes: 2, color: "#7ef9ff", rotation: 0 },
        { id: 1, x: 470, y: 200, nodes: 2, color: "#b78aff", rotation: 1 },
        { id: 2, x: 680, y: 310, nodes: 2, color: "#ff8fe1", rotation: 0 },
        { id: 3, x: 470, y: 420, nodes: 2, color: "#ffd97d", rotation: 1 },
        { id: 4, x: 860, y: 310, nodes: 2, color: "#7ef9ff", rotation: 0 },
      ],
      patterns: [
        { name: "Prism Diamond", sequence: [0, 1, 2], refund: 3 },
        { name: "Crystal Spire", sequence: [2, 3, 4], refund: 3 },
      ],
      shards: [],
    },
    {
      id: 1,
      name: "Resonant Rift",
      moves: 14,
      spoolCapacity: 1200,
      wind: { x: 1, y: -0.15, label: "East Drift" },
      bobbins: [
        { id: 0, x: 200, y: 210, nodes: 3, color: "#7ef9ff", rotation: 0 },
        { id: 1, x: 410, y: 155, nodes: 3, color: "#b78aff", rotation: 2 },
        { id: 2, x: 640, y: 205, nodes: 3, color: "#ff8fe1", rotation: 1 },
        { id: 3, x: 870, y: 185, nodes: 3, color: "#ffd97d", rotation: 0 },
        { id: 4, x: 305, y: 430, nodes: 3, color: "#7ef9ff", rotation: 1 },
        { id: 5, x: 555, y: 455, nodes: 3, color: "#b78aff", rotation: 0 },
        { id: 6, x: 790, y: 410, nodes: 3, color: "#ff8fe1", rotation: 2 },
      ],
      patterns: [
        { name: "Crown Arc", sequence: [0, 1, 2, 3], refund: 4 },
        { name: "Hollow Vein", sequence: [0, 4, 5, 6], refund: 4 },
        { name: "Rift Cross", sequence: [4, 2, 6], refund: 3 },
      ],
      shards: [
        { x: 520, y: 295, vx: 0, vy: 115, minY: 225, maxY: 385, r: 24, angle: 0 },
        { x: 715, y: 310, vx: 85, vy: 0, minX: 615, maxX: 830, r: 20, angle: 0.7 },
      ],
    },
  ];

  // ===== DOM References =====
  const screens = {
    title: document.getElementById("title-screen"),
    levels: document.getElementById("level-screen"),
    instructions: document.getElementById("instructions-screen"),
    game: document.getElementById("game-screen"),
  };

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudLevel = document.getElementById("hud-level");
  const hudMoves = document.getElementById("hud-moves");
  const hudSpoolFill = document.getElementById("hud-spool-fill");
  const hudSpoolText = document.getElementById("hud-spool-text");
  const hudPatterns = document.getElementById("hud-patterns");
  const hudWind = document.getElementById("hud-wind");
  const hudStatus = document.getElementById("hud-status");
  const toastEl = document.getElementById("toast");

  const overlay = document.getElementById("overlay-modal");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-message");
  const overlayStats = document.getElementById("overlay-stats");
  const btnOverlayPrimary = document.getElementById("btn-overlay-primary");
  const btnOverlaySecondary = document.getElementById("btn-overlay-secondary");
  const btnOverlayMenu = document.getElementById("btn-overlay-menu");

  const btnSound = document.getElementById("btn-sound");
  const quitMsg = document.getElementById("quit-message");

  // ===== State =====
  const audio = new CrystalAudio();
  let currentLevelIdx = 0;
  let state = "menu"; // menu | playing | paused | win | lose
  let bobbins = [];
  let shards = [];
  let patterns = [];
  let completedPatterns = new Set();
  let thread = []; // bobbin ids in order
  let selectedIdx = 0;
  let movesLeft = 0;
  let spoolLeft = 0;
  let spoolCapacity = 1000;
  let wind = { x: 0, y: 0, label: "Calm" };
  let time = 0;
  let shake = 0;
  let particles = [];
  let sparks = [];
  let toastTimer = null;
  let lastFrame = performance.now();

  // Ambient crystal formations for background
  const crystals = Array.from({ length: 18 }, (_, i) => ({
    x: (i / 17) * canvas.width,
    y: i % 2 === 0 ? 18 + (i % 3) * 10 : canvas.height - 18 - (i % 3) * 10,
    w: 22 + (i * 13) % 30,
    h: 55 + (i * 23) % 70,
    dir: i % 2 === 0 ? 1 : -1,
    hue: 255 + ((i * 19) % 70),
  }));

  function initParticles() {
    particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 + Math.random() * 2.4,
      speed: 8 + Math.random() * 20,
      alpha: 0.25 + Math.random() * 0.55,
      color: Math.random() > 0.5 ? "#7ef9ff" : "#b78aff",
    }));
  }

  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function showToast(text, duration = 1700) {
    toastEl.textContent = text;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
  }

  function spawnSparks(x, y, color = "#7ef9ff", count = 16) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 190;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.5 + Math.random() * 0.4,
        color,
        r: 2 + Math.random() * 3,
      });
    }
  }

  function loadLevel(idx) {
    currentLevelIdx = idx;
    const def = LEVELS[idx];
    bobbins = def.bobbins.map((b) => ({ ...b, angle: b.rotation * (Math.PI / 3) }));
    shards = def.shards.map((s) => ({ ...s }));
    patterns = def.patterns.map((p) => ({ ...p, sequence: [...p.sequence] }));
    completedPatterns = new Set();
    thread = [];
    selectedIdx = 0;
    movesLeft = def.moves;
    spoolCapacity = def.spoolCapacity;
    spoolLeft = def.spoolCapacity;
    wind = { ...def.wind };
    sparks = [];
    shake = 0;
    state = "playing";
    overlay.classList.add("hidden");
    showScreen("game");
    updateHUD();
    showToast(`Level ${idx + 1}: ${def.name}`);
  }

  function updateHUD() {
    const def = LEVELS[currentLevelIdx];
    hudLevel.textContent = `${currentLevelIdx + 1} - ${def.name}`;
    hudMoves.textContent = movesLeft;
    const pct = Math.max(0, Math.round((spoolLeft / spoolCapacity) * 100));
    hudSpoolFill.style.width = `${pct}%`;
    hudSpoolText.textContent = `${pct}%`;
    hudPatterns.textContent = `${completedPatterns.size} / ${patterns.length}`;
    hudWind.textContent = wind.label;

    if (state === "playing") hudStatus.textContent = "Weaving";
    else if (state === "paused") hudStatus.textContent = "Paused";
    else if (state === "win") hudStatus.textContent = "Victory!";
    else if (state === "lose") hudStatus.textContent = "Depleted";
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function segmentPointDistance(ax, ay, bx, by, px, py) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function sequencesMatch(a, b) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => v === b[i]);
  }

  function consumeMove() {
    movesLeft = Math.max(0, movesLeft - 1);
  }

  function rotateBobbin(idx) {
    if (state !== "playing") return;
    const b = bobbins[idx];
    if (!b) return;
    b.rotation = (b.rotation + 1) % 6;
    b.angle = b.rotation * (Math.PI / 3);
    consumeMove();
    audio.rotate();
    spawnSparks(b.x, b.y, b.color, 8);
    updateHUD();
    checkEndConditions();
  }

  function windBobbin(idx) {
    if (state !== "playing") return;
    const b = bobbins[idx];
    if (!b) return;
    selectedIdx = idx;

    if (thread.length > 0 && thread[thread.length - 1] === idx) {
      showToast("Pick a different bobbin to wind!");
      return;
    }

    if (thread.length > 0) {
      const prev = bobbins[thread[thread.length - 1]];
      const needed = Math.round(dist(prev, b) * 0.68);
      spoolLeft -= needed;
    }

    thread.push(idx);
    consumeMove();
    audio.wind();
    spawnSparks(b.x, b.y, b.color, 10);

    // Check pattern matching against exact target sequences
    let matchedAny = false;
    patterns.forEach((p, pIdx) => {
      if (completedPatterns.has(pIdx)) return;
      if (sequencesMatch(thread, p.sequence) || sequencesMatch(thread, [...p.sequence].reverse())) {
        completedPatterns.add(pIdx);
        movesLeft += p.refund;
        audio.match();
        showToast(`Matched "${p.name}"! +${p.refund} moves refunded ✨`, 2200);
        p.sequence.forEach((bid) => spawnSparks(bobbins[bid].x, bobbins[bid].y, "#5cf2b8", 14));
        thread = [];
        matchedAny = true;
      }
    });

    if (!matchedAny && thread.length >= 4) {
      // Keep thread manageable if user didn't hit a pattern
      showToast("No exact pattern match yet. Try Clear Thread if needed.");
    }

    updateHUD();
    checkEndConditions();
  }

  function clearThread() {
    if (state !== "playing") return;
    thread = [];
    showToast("Thread cleared from bobbins");
    updateHUD();
  }

  function checkEndConditions() {
    if (completedPatterns.size === patterns.length) {
      state = "win";
      audio.win();
      updateHUD();
      const hasNext = currentLevelIdx < LEVELS.length - 1;
      showOverlay(
        hasNext ? "Level 1 Cleared!" : "Geode Mastered!",
        hasNext
          ? "All quartz seam patterns are complete. Ready for the Resonant Rift?"
          : "You completed both chambers of G1728: Geode Bobbin!",
        [`Moves Left: ${movesLeft}`, `Spool Left: ${Math.max(0, Math.round((spoolLeft / spoolCapacity) * 100))}%`],
        hasNext ? "Proceed to Level 2" : "Play Again",
        () => loadLevel(hasNext ? currentLevelIdx + 1 : 0),
        "Restart Level",
        () => loadLevel(currentLevelIdx)
      );
      return;
    }

    if (movesLeft <= 0 || spoolLeft <= 0) {
      state = "lose";
      audio.lose();
      updateHUD();
      showOverlay(
        movesLeft <= 0 ? "Move Budget Depleted" : "Thread Spool Empty",
        "The crystalline hollow fades to silence. Try winding tighter seam patterns!",
        [`Patterns: ${completedPatterns.size} / ${patterns.length}`, `Spool: ${Math.max(0, Math.round((spoolLeft / spoolCapacity) * 100))}%`],
        "Retry Level",
        () => loadLevel(currentLevelIdx),
        "Level Select",
        () => {
          overlay.classList.add("hidden");
          showScreen("levels");
        }
      );
    }
  }

  function showOverlay(title, message, stats, primaryLabel, primaryFn, secondaryLabel, secondaryFn) {
    overlayTitle.textContent = title;
    overlayMsg.textContent = message;
    overlayStats.innerHTML = stats.map((s) => `<span>${s}</span>`).join("");
    btnOverlayPrimary.textContent = primaryLabel;
    btnOverlayPrimary.onclick = primaryFn;
    btnOverlaySecondary.textContent = secondaryLabel;
    btnOverlaySecondary.onclick = secondaryFn;
    overlay.classList.remove("hidden");
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      updateHUD();
      showOverlay(
        "Paused",
        "Take a breath inside the geode hollow.",
        [`Level: ${currentLevelIdx + 1}`, `Moves Left: ${movesLeft}`],
        "Resume",
        () => {
          state = "playing";
          overlay.classList.add("hidden");
          updateHUD();
        },
        "Restart",
        () => loadLevel(currentLevelIdx)
      );
    } else if (state === "paused") {
      state = "playing";
      overlay.classList.add("hidden");
      updateHUD();
    }
  }

  // ===== Simulation Update =====
  function update(dt) {
    time += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 28);

    // Ambient particles drifted by wind
    particles.forEach((p) => {
      p.y -= p.speed * dt * 0.4;
      p.x += wind.x * 38 * dt;
      if (p.y < -10) p.y = canvas.height + 10;
      if (p.x > canvas.width + 10) p.x = -10;
      if (p.x < -10) p.x = canvas.width + 10;
    });

    // Sparks
    sparks = sparks.filter((s) => {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      s.life -= dt;
      return s.life > 0;
    });

    if (state !== "playing") return;

    // Moving crystal shards (Level 2)
    shards.forEach((sh) => {
      sh.angle += dt * 1.4;
      if (sh.vx) {
        sh.x += sh.vx * dt;
        if (sh.x < sh.minX || sh.x > sh.maxX) sh.vx *= -1;
      }
      if (sh.vy) {
        sh.y += sh.vy * dt;
        if (sh.y < sh.minY || sh.y > sh.maxY) sh.vy *= -1;
      }

      // Check collision with active thread segments
      for (let i = 0; i < thread.length - 1; i++) {
        const a = bobbins[thread[i]];
        const b = bobbins[thread[i + 1]];
        const d = segmentPointDistance(a.x, a.y, b.x, b.y, sh.x, sh.y);
        if (d < sh.r + 6) {
          audio.collision();
          shake = 12;
          spawnSparks(sh.x, sh.y, "#ff5c8a", 24);
          thread = [];
          spoolLeft -= 120;
          showToast("Crystal shard snapped your thread! -Spool", 2000);
          updateHUD();
          checkEndConditions();
          break;
        }
      }
    });
  }

  // ===== Rendering =====
  function drawBackground() {
    const grad = ctx.createRadialGradient(
      canvas.width * 0.5,
      canvas.height * 0.48,
      80,
      canvas.width * 0.5,
      canvas.height * 0.5,
      canvas.width * 0.65
    );
    grad.addColorStop(0, "#241342");
    grad.addColorStop(0.55, "#120922");
    grad.addColorStop(1, "#07040e");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Geode cave wall crystal formations
    crystals.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.fillStyle = `hsla(${c.hue}, 70%, 58%, 0.14)`;
      ctx.strokeStyle = `hsla(${c.hue}, 90%, 75%, 0.25)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-c.w / 2, 0);
      ctx.lineTo(0, c.h * c.dir);
      ctx.lineTo(c.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Ambient quartz dust
    particles.forEach((p) => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawTargetPatterns() {
    patterns.forEach((p, idx) => {
      const done = completedPatterns.has(idx);
      ctx.save();
      ctx.beginPath();
      p.sequence.forEach((bid, i) => {
        const b = bobbins[bid];
        if (i === 0) ctx.moveTo(b.x, b.y);
        else ctx.lineTo(b.x, b.y);
      });
      ctx.lineWidth = done ? 5 : 3;
      ctx.setLineDash(done ? [] : [9, 8]);
      ctx.strokeStyle = done ? "rgba(92, 242, 184, 0.75)" : "rgba(183, 138, 255, 0.35)";
      ctx.stroke();
      ctx.restore();
    });

    // Mini legend on canvas
    ctx.save();
    ctx.font = "bold 13px Segoe UI, sans-serif";
    patterns.forEach((p, i) => {
      const done = completedPatterns.has(i);
      const y = 32 + i * 22;
      ctx.fillStyle = done ? "#5cf2b8" : "#d8ccff";
      ctx.fillText(
        `${done ? "✓" : "○"} ${p.name}: [${p.sequence.map((n) => n + 1).join(" → ")}] (+${p.refund} refund)`,
        22,
        y
      );
    });
    ctx.restore();
  }

  function drawWindIndicator() {
    if (wind.x === 0 && wind.y === 0) return;
    ctx.save();
    const x = canvas.width - 150;
    const y = 36;
    ctx.fillStyle = "rgba(18, 10, 36, 0.72)";
    ctx.strokeStyle = "rgba(126, 249, 255, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 16, y - 20, 140, 38, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#7ef9ff";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText(`WIND: ${wind.label}`, x - 4, y + 3);

    const arrowOffset = (time * 40) % 24;
    ctx.strokeStyle = "#7ef9ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 86 + arrowOffset * 0.4, y - 2);
    ctx.lineTo(x + 106 + arrowOffset * 0.4, y - 2);
    ctx.lineTo(x + 100 + arrowOffset * 0.4, y - 7);
    ctx.stroke();
    ctx.restore();
  }

  function drawThread() {
    if (thread.length < 2) return;
    ctx.save();
    ctx.strokeStyle = "#7ef9ff";
    ctx.shadowColor = "#7ef9ff";
    ctx.shadowBlur = 16;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    for (let i = 0; i < thread.length - 1; i++) {
      const a = bobbins[thread[i]];
      const b = bobbins[thread[i + 1]];
      const midX = (a.x + b.x) / 2 + wind.x * Math.sin(time * 4 + i) * 14;
      const midY = (a.y + b.y) / 2 + wind.y * Math.cos(time * 3 + i) * 10;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBobbins() {
    bobbins.forEach((b, idx) => {
      const isSelected = idx === selectedIdx;
      const inThread = thread.includes(idx);

      ctx.save();
      ctx.translate(b.x, b.y);

      if (isSelected) {
        ctx.strokeStyle = "#7ef9ff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 38 + Math.sin(time * 5) * 2.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Quartz hexagon body
      ctx.rotate(b.angle);
      ctx.fillStyle = inThread ? "rgba(126, 249, 255, 0.28)" : "rgba(42, 24, 78, 0.88)";
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.6;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = isSelected || inThread ? 20 : 10;

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * 28;
        const py = Math.sin(a) * 28;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Facet lines
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i += 2) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28);
        ctx.stroke();
      }

      // Node label
      ctx.rotate(-b.angle);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(idx + 1), 0, 1);

      ctx.restore();
    });
  }

  function drawShards() {
    shards.forEach((sh) => {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.angle);
      ctx.fillStyle = "rgba(255, 92, 138, 0.72)";
      ctx.strokeStyle = "#ffd1df";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#ff5c8a";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(0, -sh.r);
      ctx.lineTo(sh.r * 0.7, 0);
      ctx.lineTo(0, sh.r);
      ctx.lineTo(-sh.r * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawSparks() {
    sparks.forEach((s) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life * 1.4);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  function render() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    drawBackground();
    drawTargetPatterns();
    drawWindIndicator();
    drawThread();
    drawBobbins();
    drawShards();
    drawSparks();
    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    if (state !== "menu") render();
    requestAnimationFrame(loop);
  }

  // ===== Input Handling =====
  function getCanvasPos(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (state !== "playing") return;
    const pos = getCanvasPos(e);
    const hit = bobbins.findIndex((b) => Math.hypot(pos.x - b.x, pos.y - b.y) <= 36);
    if (hit !== -1) {
      selectedIdx = hit;
      if (e.button === 2) rotateBobbin(hit);
      else windBobbin(hit);
    }
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  window.addEventListener("keydown", (e) => {
    if (state === "menu") return;
    const key = e.key.toLowerCase();
    if (key === "p") {
      togglePause();
      return;
    }
    if (key === "z") {
      loadLevel(currentLevelIdx);
      return;
    }
    if (state !== "playing") return;
    if (key === "arrowright" || key === "d") {
      selectedIdx = (selectedIdx + 1) % bobbins.length;
    } else if (key === "arrowleft" || key === "a") {
      selectedIdx = (selectedIdx - 1 + bobbins.length) % bobbins.length;
    } else if (key === "arrowdown" || key === "s") {
      selectedIdx = (selectedIdx + 1) % bobbins.length;
    } else if (key === "arrowup" || key === "w") {
      selectedIdx = (selectedIdx - 1 + bobbins.length) % bobbins.length;
    } else if (key === "r" || key === "e" || key === "q") {
      rotateBobbin(selectedIdx);
    } else if (key === " " || key === "enter") {
      e.preventDefault();
      windBobbin(selectedIdx);
    }
  });

  // ===== Button Wiring =====
  document.getElementById("btn-play").addEventListener("click", () => loadLevel(0));
  document.getElementById("btn-levels").addEventListener("click", () => showScreen("levels"));
  document.getElementById("btn-instructions").addEventListener("click", () => showScreen("instructions"));
  document.getElementById("btn-quit").addEventListener("click", () => quitMsg.classList.remove("hidden"));
  document.getElementById("btn-level-back").addEventListener("click", () => showScreen("title"));
  document.getElementById("btn-inst-back").addEventListener("click", () => showScreen("title"));

  document.querySelectorAll(".level-tile").forEach((tile) => {
    tile.addEventListener("click", () => loadLevel(Number(tile.dataset.level)));
  });

  document.getElementById("btn-rotate").addEventListener("click", () => rotateBobbin(selectedIdx));
  document.getElementById("btn-wind").addEventListener("click", () => windBobbin(selectedIdx));
  document.getElementById("btn-undo").addEventListener("click", clearThread);
  document.getElementById("btn-pause").addEventListener("click", togglePause);
  document.getElementById("btn-restart").addEventListener("click", () => loadLevel(currentLevelIdx));
  document.getElementById("btn-exit-game").addEventListener("click", () => {
    state = "menu";
    overlay.classList.add("hidden");
    showScreen("title");
  });
  btnOverlayMenu.addEventListener("click", () => {
    state = "menu";
    overlay.classList.add("hidden");
    showScreen("title");
  });

  btnSound.addEventListener("click", () => {
    audio.enabled = !audio.enabled;
    btnSound.textContent = `Sound: ${audio.enabled ? "On" : "Off"}`;
  });

  initParticles();
  requestAnimationFrame(loop);
})();
