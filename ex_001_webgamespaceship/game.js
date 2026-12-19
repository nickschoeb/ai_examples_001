/* ============================================================================
   GALACTIC 2048 — Offline 2D Retro Arcade Space Shooter
   Core Game Engine: Spaceships, Alien Squadrons & 2 -> 2048 Explosion Chain
   ============================================================================ */
(function (global) {
  "use strict";

  const GSprites = global.GalacticSprites;
  const GAudio = global.GalacticAudio;
  const POWER_SEQUENCE = GSprites.POWER_SEQUENCE;
  const POWER_TIERS = GSprites.POWER_TIERS;
  const SPRITES = GSprites.SPRITES;
  const drawPixelText = GSprites.drawPixelText;
  const measurePixelText = GSprites.measurePixelText;

  // Logical Arcade Resolution (Classic 3:4 Vertical Shooter)
  const WIDTH = 480;
  const HEIGHT = 640;
  const HUD_TOP = 64;
  const HUD_BOTTOM = 606;

  // Safe localStorage wrapper (works offline even on restricted file:// origins)
  const STORAGE_KEY = "galactic_2048_arcade_save_v1";
  function loadSave() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { highScore: 0, best2048Count: 0 };
      const parsed = JSON.parse(raw);
      return {
        highScore: Number(parsed.highScore) || 0,
        best2048Count: Number(parsed.best2048Count) || 0
      };
    } catch (e) {
      return { highScore: 0, best2048Count: 0 };
    }
  }

  function writeSave(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // Ignore storage restrictions in private / strict offline browsers
    }
  }

  // Utility helpers
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function aabbHit(ax, ay, aw, ah, bx, by, bw, bh) {
    return (
      Math.abs(ax - bx) * 2 < aw + bw &&
      Math.abs(ay - by) * 2 < ah + bh
    );
  }

  // --------------------------------------------------------------------------
  // Canvas & DOM Setup
  // --------------------------------------------------------------------------
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const btnSound = document.getElementById("btn-sound");
  const btnMusic = document.getElementById("btn-music");
  const btnCrt = document.getElementById("btn-crt");
  const btnPause = document.getElementById("btn-pause");
  const crtViewport = document.getElementById("crt-viewport");

  // --------------------------------------------------------------------------
  // Input State
  // --------------------------------------------------------------------------
  const keys = Object.create(null);
  const pointer = {
    active: false,
    x: WIDTH / 2,
    y: HEIGHT - 84
  };

  // --------------------------------------------------------------------------
  // Starfield Background (3 Parallax Layers)
  // --------------------------------------------------------------------------
  const stars = [];
  for (let i = 0; i < 95; i++) {
    const layer = i < 48 ? 0 : i < 78 ? 1 : 2;
    const colors = [
      ["#32426e", "#4b5d8f"],
      ["#7ea8ff", "#99d6ff", "#c4b5ff"],
      ["#ffffff", "#ffe8a3", "#7df9ff"]
    ][layer];
    stars.push({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      size: layer === 2 ? 2 : 1,
      speed: layer === 0 ? 22 : layer === 1 ? 52 : 95,
      color: colors[Math.floor(Math.random() * colors.length)],
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: rand(2, 6)
    });
  }

  // --------------------------------------------------------------------------
  // Core Game State
  // --------------------------------------------------------------------------
  const saveData = loadSave();

  const game = {
    mode: "TITLE", // TITLE | WAVE_INTRO | PLAYING | PAUSED | GAME_OVER
    time: 0,
    stateTimer: 0,
    hitStop: 0,
    shakeTime: 0,
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: "#ffd447",

    score: 0,
    highScore: saveData.highScore,
    best2048Count: saveData.best2048Count,
    newHighScore: false,
    nextExtraLifeScore: 25000,

    wave: 1,
    formationTime: 0,
    diveCooldown: 2.2,
    waveClearDelay: 0,

    // Signature 2 -> 2048 Explosion Multiplier State
    chainValue: 2,
    lastExplodedValue: 0,
    reached2048ThisStreak: false,
    maxChainReached: 0,
    count2048: 0,
    totalKills: 0,

    // Entities
    player: null,
    wingmen: [],
    enemies: [],
    playerBullets: [],
    enemyBullets: [],
    powerups: [],
    particles: [],
    shockwaves: [],
    popups: [],
    banners: [],

    // Title screen showcase aliens
    demoAliens: []
  };

  function createPlayer() {
    return {
      x: WIDTH / 2,
      y: HEIGHT - 84,
      w: 24,
      h: 24,
      speed: 255,
      bank: 0, // -1 left, 0 idle, 1 right
      fireCooldown: 0,
      lives: 3,
      invulnTimer: 0,
      shield: 0,
      spreadTimer: 0,
      alive: true,
      respawnTimer: 0
    };
  }

  function initDemoAliens() {
    game.demoAliens = [];
    const types = ["drone", "viper", "cruiser"];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        game.demoAliens.push({
          type: types[row],
          baseX: 115 + col * 50,
          baseY: 222 + row * 34,
          phase: col * 0.45 + row * 0.9
        });
      }
    }
  }
  initDemoAliens();

  // --------------------------------------------------------------------------
  // Game Lifecycle
  // --------------------------------------------------------------------------
  function startNewGame() {
    GAudio.unlock();
    game.mode = "WAVE_INTRO";
    game.stateTimer = 1.6;
    game.hitStop = 0;
    game.shakeTime = 0;
    game.flashAlpha = 0;

    game.score = 0;
    game.newHighScore = false;
    game.nextExtraLifeScore = 25000;
    game.wave = 1;
    game.formationTime = 0;
    game.waveClearDelay = 0;

    // Start explosion number chain at 2
    game.chainValue = 2;
    game.lastExplodedValue = 0;
    game.reached2048ThisStreak = false;
    game.maxChainReached = 0;
    game.count2048 = 0;
    game.totalKills = 0;

    game.player = createPlayer();
    game.wingmen = [];
    game.enemies = [];
    game.playerBullets = [];
    game.enemyBullets = [];
    game.powerups = [];
    game.particles = [];
    game.shockwaves = [];
    game.popups = [];
    game.banners = [];

    spawnWave(1);
    GAudio.startBGM();
  }

  function togglePause() {
    if (game.mode === "PLAYING" || game.mode === "WAVE_INTRO") {
      game._prevMode = game.mode;
      game.mode = "PAUSED";
      btnPause.textContent = "RESUME";
    } else if (game.mode === "PAUSED") {
      game.mode = game._prevMode || "PLAYING";
      btnPause.textContent = "PAUSE";
    }
  }

  function triggerGameOver() {
    game.mode = "GAME_OVER";
    game.stateTimer = 0;
    GAudio.stopBGM();
    GAudio.playGameOver();
    if (game.score > game.highScore) {
      game.highScore = game.score;
      game.newHighScore = true;
    }
    if (game.count2048 > game.best2048Count) {
      game.best2048Count = game.count2048;
    }
    writeSave({
      highScore: game.highScore,
      best2048Count: game.best2048Count
    });
  }

  // --------------------------------------------------------------------------
  // Wave & Alien Squadron Spawning
  // --------------------------------------------------------------------------
  function getEnemySpec(type, wave) {
    const tierBoost = Math.floor((wave - 1) / 3);
    if (type === "drone") {
      return {
        w: 22,
        h: 18,
        hp: 1,
        fireRate: Math.max(1.8, 3.8 - wave * 0.14),
        dropChance: 0.08,
        colors: ["#39ff9e", "#75ffff", "#ffe84d"]
      };
    }
    if (type === "viper") {
      return {
        w: 26,
        h: 20,
        hp: 2 + Math.floor(tierBoost / 2),
        fireRate: Math.max(1.4, 3.0 - wave * 0.14),
        dropChance: 0.14,
        colors: ["#ff4db8", "#a83bff", "#fff266"]
      };
    }
    if (type === "cruiser") {
      return {
        w: 30,
        h: 20,
        hp: 3 + tierBoost,
        fireRate: Math.max(1.25, 2.6 - wave * 0.12),
        dropChance: 0.24,
        colors: ["#ffd447", "#ff8c24", "#4ef3ff"]
      };
    }
    // Dreadnought Boss
    return {
      w: 50,
      h: 30,
      hp: 16 + wave * 4,
      fireRate: Math.max(0.8, 1.55 - wave * 0.06),
      dropChance: 1.0,
      colors: ["#ff2e58", "#ffd447", "#4ef3ff", "#ffffff"]
    };
  }

  function createEnemy(type, homeX, homeY, entryDelay, side, wave) {
    const spec = getEnemySpec(type, wave);
    const startX = side < 0 ? -36 : side > 0 ? WIDTH + 36 : WIDTH / 2;
    const startY = side === 0 ? -42 : rand(70, 210);
    return {
      type: type,
      x: startX,
      y: startY,
      startX: startX,
      startY: startY,
      homeX: homeX,
      homeY: homeY,
      w: spec.w,
      h: spec.h,
      hp: spec.hp,
      maxHp: spec.hp,
      colors: spec.colors,
      dropChance: spec.dropChance,
      state: "ENTERING", // ENTERING | FORMATION | DIVING | RETURNING
      entryDelay: entryDelay,
      entryProgress: 0,
      entrySide: side,
      fireTimer: rand(0.9, spec.fireRate + 1.4),
      fireRate: spec.fireRate,
      flashTimer: 0,
      diveTime: 0,
      diveDuration: 0,
      diveOriginX: homeX,
      diveOriginY: homeY,
      diveTargetX: WIDTH / 2,
      diveSign: 1
    };
  }

  function spawnWave(waveNum) {
    game.enemies = [];
    game.enemyBullets = [];
    game.formationTime = 0;
    game.diveCooldown = Math.max(0.95, 2.4 - waveNum * 0.14);

    const isBossWave = waveNum % 3 === 0;

    if (isBossWave) {
      // Dreadnought Boss + Escort Squadron (15 total enemies so 2->2048 chain thrives!)
      game.enemies.push(createEnemy("boss", WIDTH / 2, 122, 0.15, 0, waveNum));

      // Flanking Cruisers
      const cruiserCols = [110, 172, 308, 370];
      for (let i = 0; i < cruiserCols.length; i++) {
        game.enemies.push(
          createEnemy("cruiser", cruiserCols[i], 172, 0.35 + i * 0.11, i < 2 ? -1 : 1, waveNum)
        );
      }

      // Viper + Drone Vanguard
      for (let c = 0; c < 6; c++) {
        const hx = 90 + c * 60;
        game.enemies.push(createEnemy("viper", hx, 218, 0.65 + c * 0.08, c % 2 === 0 ? -1 : 1, waveNum));
      }
      for (let c = 0; c < 6; c++) {
        const hx = 90 + c * 60;
        game.enemies.push(createEnemy("drone", hx, 260, 0.95 + c * 0.07, c % 2 === 0 ? 1 : -1, waveNum));
      }

      pushBanner("STAGE " + waveNum + " - DREADNOUGHT!", "#ff4d6d", 1.9);
      return;
    }

    // Standard Classic Galaga-Style Formation (18 to 24 aliens)
    const cols = waveNum === 1 ? 6 : 7;
    const spacingX = cols === 6 ? 58 : 52;
    const leftX = WIDTH / 2 - ((cols - 1) * spacingX) / 2;

    let rowsSpec;
    if (waveNum === 1) {
      rowsSpec = ["viper", "drone", "drone"];
    } else if (waveNum === 2) {
      rowsSpec = ["cruiser", "viper", "drone", "drone"];
    } else {
      rowsSpec = ["cruiser", "viper", "viper", "drone"];
    }

    for (let r = 0; r < rowsSpec.length; r++) {
      const type = rowsSpec[r];
      const hy = 114 + r * 42;
      for (let c = 0; c < cols; c++) {
        const hx = leftX + c * spacingX;
        const side = (r + c) % 2 === 0 ? -1 : 1;
        const delay = 0.12 + r * 0.24 + c * 0.07;
        game.enemies.push(createEnemy(type, hx, hy, delay, side, waveNum));
      }
    }

    pushBanner("STAGE " + waveNum + " - READY!", "#3bf4ff", 1.5);
  }

  // --------------------------------------------------------------------------
  // Effects: Explosions, 2 -> 2048 Number Popups, Shockwaves, Banners
  // --------------------------------------------------------------------------
  function pushBanner(text, color, duration) {
    game.banners.push({
      text: text,
      color: color || "#3bf4ff",
      life: duration || 1.4,
      maxLife: duration || 1.4
    });
  }

  function addShake(magnitude, duration) {
    game.shakeMag = Math.max(game.shakeMag, magnitude);
    game.shakeTime = Math.max(game.shakeTime, duration);
  }

  function spawnParticles(x, y, colors, count, speedMin, speedMax, sizeMin, sizeMax) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = rand(speedMin, speedMax);
      const life = rand(0.28, 0.72);
      game.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: Math.round(rand(sizeMin, sizeMax)),
        color: colors[Math.floor(Math.random() * colors.length)],
        life: life,
        maxLife: life,
        drag: 0.96
      });
    }
  }

  function spawnShockwave(x, y, maxRadius, color, lineWidth, duration) {
    game.shockwaves.push({
      x: x,
      y: y,
      radius: 4,
      maxRadius: maxRadius,
      color: color,
      lineWidth: lineWidth || 3,
      life: duration || 0.45,
      maxLife: duration || 0.45
    });
  }

  function spawnExplosionNumber(x, y, value, isFirst2048) {
    const tier = POWER_TIERS[value] || POWER_TIERS[2048];
    const text = String(value);
    const scale = isFirst2048 ? tier.scale + 0.8 : tier.scale;
    const metrics = measurePixelText(text, scale, 1);
    const padX = metrics.width / 2 + 12;
    let clampedX = clamp(x, padX, WIDTH - padX);
    let clampedY = clamp(y - metrics.height / 2, HUD_TOP + 12, HUD_BOTTOM - 44);

    // Avoid overlapping another recent popup so rapid multi-kills stay crystal clear
    for (let i = 0; i < game.popups.length; i++) {
      const other = game.popups[i];
      if (Math.abs(other.x - clampedX) < 42 && Math.abs(other.y - clampedY) < 26) {
        clampedY = clamp(clampedY - 24, HUD_TOP + 14, HUD_BOTTOM - 44);
      }
    }

    game.popups.push({
      text: text,
      value: value,
      x: clampedX,
      y: clampedY,
      vy: value >= 2048 ? -30 : -40,
      scale: scale,
      color: tier.color,
      glow: tier.glow,
      outline: tier.outline,
      is2048: value >= 2048,
      isMilestone: !!isFirst2048,
      life: value >= 2048 ? 1.65 : 1.15,
      maxLife: value >= 2048 ? 1.65 : 1.15
    });
  }

  function spawnStatusPopup(x, y, text, color) {
    const scale = 2.0;
    const metrics = measurePixelText(text, scale, 1);
    const padX = metrics.width / 2 + 10;
    game.popups.push({
      text: text,
      value: 0,
      x: clamp(x, padX, WIDTH - padX),
      y: clamp(y, HUD_TOP + 18, HUD_BOTTOM - 36),
      vy: -34,
      scale: scale,
      color: color || "#ffffff",
      glow: color || "#3bf4ff",
      outline: "#070a14",
      is2048: false,
      isMilestone: false,
      life: 1.05,
      maxLife: 1.05
    });
  }

  // --------------------------------------------------------------------------
  // Power-Ups & Wingmen
  // --------------------------------------------------------------------------
  function maybeDropPowerup(enemy) {
    if (Math.random() > enemy.dropChance) return;
    const roll = Math.random();
    let kind = "spread";
    if (enemy.type === "boss") {
      kind = game.wingmen.length < 2 ? "wingman" : "shield";
    } else if (roll < 0.36) {
      kind = game.wingmen.length < 2 ? "wingman" : "spread";
    } else if (roll < 0.72) {
      kind = "spread";
    } else {
      kind = "shield";
    }
    game.powerups.push({
      kind: kind,
      x: enemy.x,
      y: enemy.y,
      vy: 96,
      w: 22,
      h: 22,
      phase: Math.random() * Math.PI * 2
    });
  }

  function addWingman() {
    if (game.wingmen.length >= 2) {
      // Bonus shield if squadron already full
      game.player.shield = Math.min(2, game.player.shield + 1);
      spawnStatusPopup(game.player.x, game.player.y - 24, "MAX SQUAD! +SHIELD", "#4dff9e");
      return;
    }
    const slot = game.wingmen.length === 0 ? -1 : 1;
    game.wingmen.push({
      slot: slot,
      x: game.player.x + slot * 42,
      y: game.player.y + 30
    });
    spawnStatusPopup(game.player.x, game.player.y - 24, "WINGMAN JOINED!", "#3bf4ff");
  }

  function collectPowerup(p) {
    GAudio.playPowerup();
    spawnParticles(p.x, p.y, ["#ffffff", "#3bf4ff", "#ffd447"], 14, 40, 140, 2, 3);
    if (p.kind === "wingman") {
      addWingman();
    } else if (p.kind === "spread") {
      game.player.spreadTimer = Math.min(24, game.player.spreadTimer + 14);
      spawnStatusPopup(game.player.x, game.player.y - 24, "SPREAD LASER!", "#ffd447");
    } else if (p.kind === "shield") {
      game.player.shield = Math.min(2, game.player.shield + 1);
      spawnStatusPopup(game.player.x, game.player.y - 24, "BARRIER SHIELD!", "#4dff9e");
    }
  }

  // --------------------------------------------------------------------------
  // Weapons & Combat
  // --------------------------------------------------------------------------
  function firePlayerWeapons() {
    const pl = game.player;
    const isSpread = pl.spreadTimer > 0;
    pl.fireCooldown = isSpread ? 0.145 : 0.165;

    // Main starfighter twin laser tips
    if (isSpread) {
      game.playerBullets.push(
        { x: pl.x, y: pl.y - 16, vx: 0, vy: -560, w: 4, h: 14, color: "#ffd447", dmg: 1 },
        { x: pl.x - 10, y: pl.y - 10, vx: -115, vy: -535, w: 4, h: 12, color: "#ff9d3b", dmg: 1 },
        { x: pl.x + 10, y: pl.y - 10, vx: 115, vy: -535, w: 4, h: 12, color: "#ff9d3b", dmg: 1 }
      );
    } else {
      game.playerBullets.push(
        { x: pl.x - 9, y: pl.y - 12, vx: 0, vy: -560, w: 3, h: 13, color: "#4ef3ff", dmg: 1 },
        { x: pl.x + 9, y: pl.y - 12, vx: 0, vy: -560, w: 3, h: 13, color: "#4ef3ff", dmg: 1 }
      );
    }

    // Wingman starfighters fire synchronized mini bolts
    for (let i = 0; i < game.wingmen.length; i++) {
      const wm = game.wingmen[i];
      game.playerBullets.push({
        x: wm.x,
        y: wm.y - 10,
        vx: 0,
        vy: -540,
        w: 3,
        h: 10,
        color: "#75ffff",
        dmg: 1
      });
    }

    GAudio.playLaser(isSpread);
  }

  function fireEnemyWeapon(enemy) {
    if (!game.player || !game.player.alive) return;
    const dx = game.player.x - enemy.x;
    const dy = game.player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const baseSpeed = Math.min(275, 165 + game.wave * 11);

    if (enemy.type === "boss") {
      // Dreadnought fires 3-way aimed spread + flanking twin bolts
      const baseAngle = Math.atan2(dy, dx);
      const offsets = [-0.32, 0, 0.32];
      for (let i = 0; i < offsets.length; i++) {
        const a = baseAngle + offsets[i];
        game.enemyBullets.push({
          x: enemy.x,
          y: enemy.y + 14,
          vx: Math.cos(a) * (baseSpeed + 25),
          vy: Math.sin(a) * (baseSpeed + 25),
          r: 4,
          color: "#ff4d6d"
        });
      }
      return;
    }

    if (enemy.type === "cruiser") {
      // Dual vertical/angled amber plasma
      game.enemyBullets.push(
        { x: enemy.x - 9, y: enemy.y + 10, vx: -28, vy: baseSpeed, r: 3.5, color: "#ffae3b" },
        { x: enemy.x + 9, y: enemy.y + 10, vx: 28, vy: baseSpeed, r: 3.5, color: "#ffae3b" }
      );
      return;
    }

    if (enemy.type === "viper") {
      // Aimed magenta bolt
      game.enemyBullets.push({
        x: enemy.x,
        y: enemy.y + 10,
        vx: (dx / dist) * (baseSpeed + 18),
        vy: Math.max(120, (dy / dist) * (baseSpeed + 18)),
        r: 3.5,
        color: "#ff57d6"
      });
      return;
    }

    // Grunt drone straight plasma
    game.enemyBullets.push({
      x: enemy.x,
      y: enemy.y + 8,
      vx: rand(-18, 18),
      vy: baseSpeed - 10,
      r: 3,
      color: "#5effb8"
    });
  }

  function awardScore(points) {
    game.score += points;
    if (game.score > game.highScore) {
      game.highScore = game.score;
      game.newHighScore = true;
    }
    if (game.score >= game.nextExtraLifeScore) {
      game.player.lives = Math.min(5, game.player.lives + 1);
      game.nextExtraLifeScore += 50000;
      GAudio.playPowerup();
      pushBanner("1UP! EXTRA STARFIGHTER!", "#4dff9e", 1.6);
    }
  }

  function destroyEnemy(enemy) {
    const val = game.chainValue;
    const tier = POWER_TIERS[val] || POWER_TIERS[2048];
    const isBoss = enemy.type === "boss";
    const isFirst2048 = val === 2048 && !game.reached2048ThisStreak;

    // Update score and power-of-2 chain statistics
    awardScore(val);
    game.totalKills += 1;
    game.lastExplodedValue = val;
    if (val > game.maxChainReached) {
      game.maxChainReached = val;
    }

    // Explosion visuals scaled with the power-of-2 magnitude!
    const powerIndex = POWER_SEQUENCE.indexOf(val);
    const sparkCount = (isBoss ? 40 : 14) + Math.max(0, powerIndex) * 2;
    const burstColors = enemy.colors.concat([tier.color, tier.glow, "#ffffff"]);
    spawnParticles(
      enemy.x,
      enemy.y,
      burstColors,
      sparkCount,
      isBoss ? 50 : 35,
      isBoss ? 240 : 155 + powerIndex * 10,
      2,
      val >= 512 || isBoss ? 5 : 4
    );

    spawnShockwave(
      enemy.x,
      enemy.y,
      isFirst2048 ? 280 : val >= 2048 ? 82 : isBoss ? 95 : 32 + powerIndex * 3.5,
      tier.glow,
      isFirst2048 ? 5 : val >= 1024 ? 3.5 : 2.5,
      isFirst2048 ? 0.72 : 0.36
    );

    // Show the floating power-of-2 explosion number (2, 4, 8 ... 2048)
    spawnExplosionNumber(enemy.x, enemy.y, val, isFirst2048);

    if (val === 2048) {
      game.count2048 += 1;
      if (isFirst2048) {
        game.reached2048ThisStreak = true;
        game.hitStop = 0.065;
        game.flashAlpha = 0.42;
        game.flashColor = "#ffd447";
        addShake(9, 0.42);
        GAudio.playNova2048();
        pushBanner("2048 MAX REACHED!", "#ffd447", 1.9);

        // 2048 Nova vaporizes active enemy bullets into golden sparkles!
        for (let b = 0; b < game.enemyBullets.length; b++) {
          const eb = game.enemyBullets[b];
          spawnParticles(eb.x, eb.y, ["#ffd447", "#ffffff", "#3bf4ff"], 6, 30, 110, 2, 3);
        }
        game.enemyBullets = [];
      } else {
        addShake(isBoss ? 8 : 3.5, isBoss ? 0.3 : 0.14);
        GAudio.playExplosion(val, isBoss);
      }
      // Cap at 2048 (multiplies by 2 until it reaches 2048)
      game.chainValue = 2048;
    } else {
      addShake(isBoss ? 7 : 2 + powerIndex * 0.2, isBoss ? 0.28 : 0.1);
      GAudio.playExplosion(val, isBoss);
      // Multiply by 2 for the next alien explosion, capped at 2048
      game.chainValue = Math.min(2048, val * 2);
    }

    maybeDropPowerup(enemy);
  }

  function damagePlayer() {
    const pl = game.player;
    if (!pl || !pl.alive || pl.invulnTimer > 0) return;

    // Barrier shield absorbs the hit AND protects the 2 -> 2048 streak!
    if (pl.shield > 0) {
      pl.shield -= 1;
      pl.invulnTimer = 1.2;
      addShake(5, 0.22);
      GAudio.playShieldAbsorb();
      spawnShockwave(pl.x, pl.y, 58, "#4dff9e", 3.5, 0.35);
      spawnParticles(pl.x, pl.y, ["#4dff9e", "#75ffff", "#ffffff"], 18, 50, 170, 2, 4);
      spawnStatusPopup(pl.x, pl.y - 26, "SHIELD SAVED CHAIN!", "#4dff9e");
      return;
    }

    // Hull hit: lose a life & reset the 2 -> 2048 multiplier back to 2
    GAudio.playPlayerHit();
    addShake(9, 0.38);
    game.flashAlpha = 0.35;
    game.flashColor = "#ff2e58";
    spawnParticles(pl.x, pl.y, ["#ff3864", "#ffd447", "#ffffff", "#3bf4ff"], 32, 50, 220, 2, 5);
    spawnShockwave(pl.x, pl.y, 70, "#ff3864", 4, 0.42);

    const hadChain = game.chainValue > 2 || game.reached2048ThisStreak;
    game.chainValue = 2;
    game.reached2048ThisStreak = false;
    pl.spreadTimer = Math.max(0, pl.spreadTimer * 0.4);
    if (game.wingmen.length > 0) {
      const lost = game.wingmen.pop();
      spawnParticles(lost.x, lost.y, ["#3bf4ff", "#ffd447", "#ffffff"], 12, 40, 140, 2, 3);
    }

    pl.lives -= 1;
    if (hadChain) {
      spawnStatusPopup(pl.x, pl.y - 30, "CHAIN RESET -> 2", "#ff6b6b");
    }

    if (pl.lives <= 0) {
      pl.alive = false;
      triggerGameOver();
    } else {
      pl.invulnTimer = 2.5;
      // Clear immediate bullets around player for fair recovery
      game.enemyBullets = game.enemyBullets.filter(function (eb) {
        return Math.hypot(eb.x - pl.x, eb.y - pl.y) > 95;
      });
    }
  }

  // --------------------------------------------------------------------------
  // Update Simulation (Fixed-Safe Delta Step)
  // --------------------------------------------------------------------------
  function updateStars(dt) {
    const boost = game.mode === "WAVE_INTRO" ? 2.2 : 1.0;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += s.speed * boost * dt;
      s.twinklePhase += s.twinkleSpeed * dt;
      if (s.y > HEIGHT) {
        s.y = -2;
        s.x = Math.random() * WIDTH;
      }
    }
  }

  function updateEffects(dt) {
    if (game.shakeTime > 0) {
      game.shakeTime = Math.max(0, game.shakeTime - dt);
      if (game.shakeTime === 0) game.shakeMag = 0;
    }
    if (game.flashAlpha > 0) {
      game.flashAlpha = Math.max(0, game.flashAlpha - dt * 1.4);
    }

    // Particles
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const p = game.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        game.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
    }

    // Shockwaves
    for (let i = game.shockwaves.length - 1; i >= 0; i--) {
      const sw = game.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        game.shockwaves.splice(i, 1);
        continue;
      }
      const prog = 1 - sw.life / sw.maxLife;
      sw.radius = 4 + (sw.maxRadius - 4) * (1 - Math.pow(1 - prog, 2.2));
    }

    // Floating Explosion Number Popups
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const pop = game.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        game.popups.splice(i, 1);
        continue;
      }
      pop.y += pop.vy * dt;
      pop.vy *= Math.pow(0.95, dt * 60);
    }

    // Center Banners
    for (let i = game.banners.length - 1; i >= 0; i--) {
      const b = game.banners[i];
      b.life -= dt;
      if (b.life <= 0) {
        game.banners.splice(i, 1);
      }
    }
  }

  function updatePlayer(dt) {
    const pl = game.player;
    if (!pl || !pl.alive) return;

    if (pl.invulnTimer > 0) pl.invulnTimer = Math.max(0, pl.invulnTimer - dt);
    if (pl.spreadTimer > 0) pl.spreadTimer = Math.max(0, pl.spreadTimer - dt);
    if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);

    let mx = 0;
    let my = 0;
    if (keys.ArrowLeft || keys.KeyA) mx -= 1;
    if (keys.ArrowRight || keys.KeyD) mx += 1;
    if (keys.ArrowUp || keys.KeyW) my -= 1;
    if (keys.ArrowDown || keys.KeyS) my += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      pl.x += (mx / len) * pl.speed * dt;
      pl.y += (my / len) * pl.speed * dt;
      pl.bank = mx < 0 ? -1 : mx > 0 ? 1 : 0;
    } else if (pointer.active) {
      const dx = pointer.x - pl.x;
      const dy = clamp(pointer.y, 370, HUD_BOTTOM - 22) - pl.y;
      const maxStep = pl.speed * 1.4 * dt;
      pl.x += clamp(dx, -maxStep, maxStep);
      pl.y += clamp(dy, -maxStep, maxStep);
      pl.bank = dx < -4 ? -1 : dx > 4 ? 1 : 0;
    } else {
      pl.bank = 0;
    }

    pl.x = clamp(pl.x, 24, WIDTH - 24);
    pl.y = clamp(pl.y, 370, HUD_BOTTOM - 22);

    // Wingman smooth escort formation
    for (let i = 0; i < game.wingmen.length; i++) {
      const wm = game.wingmen[i];
      const tx = clamp(pl.x + wm.slot * 32, 16, WIDTH - 16);
      const ty = pl.y + 10 + Math.sin(game.time * 6 + i * 2) * 2.5;
      wm.x += (tx - wm.x) * Math.min(1, dt * 14);
      wm.y += (ty - wm.y) * Math.min(1, dt * 14);
    }

    // Firing
    const wantFire = keys.Space || keys.KeyZ || keys.KeyJ || keys.KeyK || pointer.active;
    if (wantFire && pl.fireCooldown <= 0) {
      firePlayerWeapons();
    }
  }

  function updateEnemies(dt) {
    game.formationTime += dt;
    const swayX = Math.sin(game.formationTime * 1.35) * 34;
    const swayY = Math.cos(game.formationTime * 2.1) * 5;

    // Pick a formation alien to launch a diving attack run
    if (game.mode === "PLAYING") {
      game.diveCooldown -= dt;
      if (game.diveCooldown <= 0) {
        const candidates = game.enemies.filter(function (e) {
          return e.state === "FORMATION" && e.type !== "boss";
        });
        if (candidates.length > 0) {
          const maxDivers = Math.min(3, 1 + Math.floor(game.wave / 2));
          const activeDivers = game.enemies.filter(function (e) {
            return e.state === "DIVING";
          }).length;
          if (activeDivers < maxDivers) {
            const diver = candidates[Math.floor(Math.random() * candidates.length)];
            diver.state = "DIVING";
            diver.diveTime = 0;
            diver.diveDuration = Math.max(2.1, 3.1 - game.wave * 0.08);
            diver.diveOriginX = diver.x;
            diver.diveOriginY = diver.y;
            diver.diveTargetX = game.player ? game.player.x : WIDTH / 2;
            diver.diveSign = diver.x < WIDTH / 2 ? 1 : -1;
          }
        }
        game.diveCooldown = Math.max(0.85, 2.35 - game.wave * 0.14);
      }
    }

    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);

      const formX = e.homeX + (e.type === "boss" ? swayX * 1.45 : swayX);
      const formY = e.homeY + (e.type === "boss" ? Math.sin(game.formationTime * 1.6) * 14 : swayY);

      if (e.state === "ENTERING") {
        if (e.entryDelay > 0) {
          e.entryDelay -= dt;
          continue;
        }
        e.entryProgress = Math.min(1, e.entryProgress + dt * 1.25);
        const t = e.entryProgress;
        const ease = 1 - Math.pow(1 - t, 3);
        const arc = Math.sin(t * Math.PI) * 75 * (e.entrySide || 0);
        e.x = e.startX + (formX - e.startX) * ease;
        e.y = e.startY + (formY - e.startY) * ease + Math.abs(arc) * 0.45;
        if (e.entryProgress >= 1) {
          e.state = "FORMATION";
        }
      } else if (e.state === "FORMATION") {
        e.x += (formX - e.x) * Math.min(1, dt * 8);
        e.y += (formY - e.y) * Math.min(1, dt * 8);
      } else if (e.state === "DIVING") {
        e.diveTime += dt;
        const p = e.diveTime / e.diveDuration;
        // Swooping sine-dive toward player and off the bottom edge
        const sweepX =
          e.diveOriginX +
          (e.diveTargetX - e.diveOriginX) * Math.min(1, p * 1.25) +
          Math.sin(p * Math.PI * 2.5) * 65 * e.diveSign;
        const sweepY = e.diveOriginY + p * (HEIGHT - e.diveOriginY + 60);
        e.x = clamp(sweepX, 20, WIDTH - 20);
        e.y = sweepY;

        if (e.y > HEIGHT + 24) {
          e.y = -26;
          e.x = formX;
          e.state = "RETURNING";
        }
      } else if (e.state === "RETURNING") {
        e.x += (formX - e.x) * Math.min(1, dt * 4.5);
        e.y += (formY - e.y) * Math.min(1, dt * 4.5);
        if (Math.hypot(e.x - formX, e.y - formY) < 6) {
          e.state = "FORMATION";
        }
      }

      // Enemy firing logic (only once visible inside playfield)
      if (game.mode === "PLAYING" && e.y > HUD_TOP + 6 && e.y < HEIGHT - 150) {
        e.fireTimer -= dt * (e.state === "DIVING" ? 2.1 : 1.0);
        if (e.fireTimer <= 0) {
          if (e.type === "boss" || game.enemyBullets.length < 14 + game.wave * 2) {
            fireEnemyWeapon(e);
          }
          e.fireTimer = rand(e.fireRate * 0.75, e.fireRate * 1.45);
        }
      }

      // Check ship collision with alien body
      if (
        game.player &&
        game.player.alive &&
        aabbHit(e.x, e.y, e.w, e.h, game.player.x, game.player.y, game.player.w - 4, game.player.h - 4)
      ) {
        damagePlayer();
        if (e.type !== "boss") {
          destroyEnemy(e);
          game.enemies.splice(i, 1);
        }
      }
    }
  }

  function updateBulletsAndPowerups(dt) {
    // Player bullets vs Enemies
    for (let i = game.playerBullets.length - 1; i >= 0; i--) {
      const b = game.playerBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < HUD_TOP - 16 || b.x < -16 || b.x > WIDTH + 16) {
        game.playerBullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = game.enemies.length - 1; j >= 0; j--) {
        const e = game.enemies[j];
        if (e.state === "ENTERING" && e.entryDelay > 0) continue;
        if (aabbHit(b.x, b.y, b.w + 4, b.h + 4, e.x, e.y, e.w, e.h)) {
          e.hp -= b.dmg;
          e.flashTimer = 0.085;
          hit = true;
          if (e.hp <= 0) {
            destroyEnemy(e);
            game.enemies.splice(j, 1);
          } else {
            GAudio.playEnemyHit();
            spawnParticles(b.x, b.y, ["#ffffff", e.colors[0]], 5, 35, 110, 2, 2);
          }
          break;
        }
      }
      if (hit) {
        game.playerBullets.splice(i, 1);
      }
    }

    // Enemy bullets vs Player
    const pl = game.player;
    for (let i = game.enemyBullets.length - 1; i >= 0; i--) {
      const eb = game.enemyBullets[i];
      eb.x += eb.vx * dt;
      eb.y += eb.vy * dt;
      if (eb.y > HEIGHT + 20 || eb.y < -20 || eb.x < -20 || eb.x > WIDTH + 20) {
        game.enemyBullets.splice(i, 1);
        continue;
      }

      if (pl && pl.alive && aabbHit(eb.x, eb.y, eb.r * 2, eb.r * 2, pl.x, pl.y, pl.w - 6, pl.h - 6)) {
        game.enemyBullets.splice(i, 1);
        damagePlayer();
      }
    }

    // Power-ups
    for (let i = game.powerups.length - 1; i >= 0; i--) {
      const p = game.powerups[i];
      p.phase += dt * 5;
      p.y += p.vy * dt;
      p.x += Math.sin(p.phase) * 28 * dt;
      if (p.y > HUD_BOTTOM + 16) {
        game.powerups.splice(i, 1);
        continue;
      }
      if (pl && pl.alive && aabbHit(p.x, p.y, p.w + 4, p.h + 4, pl.x, pl.y, pl.w + 6, pl.h + 6)) {
        collectPowerup(p);
        game.powerups.splice(i, 1);
      }
    }
  }

  function update(dt) {
    game.time += dt;
    updateStars(dt);

    if (game.mode === "PAUSED") return;

    if (game.mode === "TITLE") {
      game.stateTimer += dt;
      return;
    }

    if (game.mode === "GAME_OVER") {
      game.stateTimer += dt;
      updateEffects(dt);
      return;
    }

    if (game.hitStop > 0) {
      game.hitStop = Math.max(0, game.hitStop - dt);
      updateEffects(dt * 0.35);
      return;
    }

    updateEffects(dt);
    updatePlayer(dt);
    updateEnemies(dt);
    updateBulletsAndPowerups(dt);

    if (game.mode === "WAVE_INTRO") {
      game.stateTimer -= dt;
      if (game.stateTimer <= 0) {
        game.mode = "PLAYING";
      }
      return;
    }

    // Wave Clear Check
    if (game.mode === "PLAYING" && game.enemies.length === 0) {
      if (game.waveClearDelay === 0) {
        GAudio.playWaveClear();
        pushBanner("STAGE " + game.wave + " CLEAR!", "#4dff9e", 1.5);
        game.waveClearDelay = 1.75;
      } else {
        game.waveClearDelay -= dt;
        if (game.waveClearDelay <= 0) {
          game.waveClearDelay = 0;
          game.wave += 1;
          game.mode = "WAVE_INTRO";
          game.stateTimer = 1.5;
          spawnWave(game.wave);
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------
  function drawBackground() {
    ctx.fillStyle = "#04060f";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle deep-space nebula pixel bands
    ctx.fillStyle = "rgba(38, 22, 74, 0.22)";
    ctx.fillRect(0, 120, WIDTH, 90);
    ctx.fillStyle = "rgba(14, 52, 82, 0.18)";
    ctx.fillRect(0, 350, WIDTH, 110);

    // Parallax twinkling pixel stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const alpha = 0.45 + 0.55 * Math.sin(s.twinklePhase);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawThruster(x, y, scale) {
    const flick = Math.floor(game.time * 28) % 3;
    const h = (flick === 0 ? 7 : flick === 1 ? 10 : 5) * scale;
    ctx.fillStyle = "#ff7b1c";
    ctx.fillRect(Math.round(x - 3 * scale), Math.round(y), Math.round(6 * scale), Math.round(h));
    ctx.fillStyle = "#ffe866";
    ctx.fillRect(Math.round(x - 1.5 * scale), Math.round(y), Math.round(3 * scale), Math.round(h * 0.65));
  }

  function drawPlayerAndWingmen() {
    const pl = game.player;
    if (!pl || !pl.alive) return;

    const blinkSkip = pl.invulnTimer > 0 && Math.floor(game.time * 18) % 2 === 0;

    // Wingmen first
    for (let i = 0; i < game.wingmen.length; i++) {
      const wm = game.wingmen[i];
      drawThruster(wm.x, wm.y + 8, 0.7);
      const sp = SPRITES.wingman;
      ctx.drawImage(sp, Math.round(wm.x - sp.width / 2), Math.round(wm.y - sp.height / 2));
    }

    if (!blinkSkip) {
      drawThruster(pl.x, pl.y + 12, 1.0);
      const sprite =
        pl.bank < 0 ? SPRITES.playerLeft : pl.bank > 0 ? SPRITES.playerRight : SPRITES.playerIdle;
      ctx.drawImage(sprite, Math.round(pl.x - sprite.width / 2), Math.round(pl.y - sprite.height / 2));
    }

    // Energy Shield Ring
    if (pl.shield > 0) {
      ctx.save();
      ctx.strokeStyle = pl.shield > 1 ? "#ffd447" : "#4dff9e";
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65 + Math.sin(game.time * 10) * 0.2;
      ctx.beginPath();
      ctx.arc(Math.round(pl.x), Math.round(pl.y), 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies() {
    const frameIdx = Math.floor(game.time * 4.5) % 2;
    for (let i = 0; i < game.enemies.length; i++) {
      const e = game.enemies[i];
      if (e.state === "ENTERING" && e.entryDelay > 0) continue;

      const bank = SPRITES.enemies[e.type];
      const img = e.flashTimer > 0 ? bank.flash[frameIdx] : bank.frames[frameIdx];
      ctx.drawImage(img, Math.round(e.x - img.width / 2), Math.round(e.y - img.height / 2));

      // Boss health bar
      if (e.type === "boss") {
        const barW = 54;
        const barH = 5;
        const bx = Math.round(e.x - barW / 2);
        const by = Math.round(e.y - img.height / 2 - 10);
        ctx.fillStyle = "#1c0914";
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = ratio > 0.45 ? "#ff3864" : "#ffd447";
        ctx.fillRect(bx, by, Math.round(barW * ratio), barH);
      }
    }
  }

  function drawBulletsAndPowerups() {
    // Player Lasers
    for (let i = 0; i < game.playerBullets.length; i++) {
      const b = game.playerBullets[i];
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x - b.w / 2), Math.round(b.y - b.h / 2), b.w, b.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(b.x - 1), Math.round(b.y - b.h / 2 + 1), 2, Math.max(2, b.h - 4));
    }

    // Enemy Plasma Bolts
    for (let i = 0; i < game.enemyBullets.length; i++) {
      const eb = game.enemyBullets[i];
      const sz = Math.round(eb.r * 2);
      ctx.fillStyle = eb.color;
      ctx.fillRect(Math.round(eb.x - eb.r), Math.round(eb.y - eb.r), sz, sz);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(eb.x - 1), Math.round(eb.y - 1), 2, 2);
    }

    // Power-up Capsules
    for (let i = 0; i < game.powerups.length; i++) {
      const p = game.powerups[i];
      const sp = SPRITES.powerups[p.kind];
      const pulse = 0.75 + 0.25 * Math.sin(game.time * 12);
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.drawImage(sp, Math.round(p.x - sp.width / 2), Math.round(p.y - sp.height / 2));
      ctx.restore();
    }
  }

  function drawEffects() {
    // Shockwaves
    for (let i = 0; i < game.shockwaves.length; i++) {
      const sw = game.shockwaves[i];
      ctx.save();
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth;
      ctx.beginPath();
      ctx.arc(Math.round(sw.x), Math.round(sw.y), Math.round(sw.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Pixel Explosion Particles
    for (let i = 0; i < game.particles.length; i++) {
      const p = game.particles[i];
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Floating 2 -> 2048 Explosion Numbers!
    for (let i = 0; i < game.popups.length; i++) {
      const pop = game.popups[i];
      const elapsed = pop.maxLife - pop.life;
      const alpha = pop.life < 0.28 ? clamp(pop.life / 0.28, 0, 1) : 1;

      // Crisp arcade pop-in punch during first 120ms
      let bounce = 1.0;
      if (elapsed < 0.12) {
        bounce = 1.42 - (elapsed / 0.12) * 0.42;
      }

      let fillColor = pop.color;
      if (pop.is2048) {
        // Radiant retro gold/rainbow cycling for 2048!
        const palette2048 = ["#ffd447", "#ffffff", "#4ef3ff", "#ff4db8", "#ffe866"];
        fillColor = palette2048[Math.floor(game.time * 18) % palette2048.length];
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      const drawScale = pop.scale * bounce;
      const metrics = measurePixelText(pop.text, drawScale, 1);

      // Soft retro glow backdrop behind big explosion numbers
      if (pop.value >= 2) {
        ctx.shadowColor = pop.glow;
        ctx.shadowBlur = pop.is2048 ? 18 : pop.value >= 256 ? 12 : 7;
      }

      drawPixelText(ctx, pop.text, pop.x, pop.y - metrics.height / 2, {
        scale: drawScale,
        align: "center",
        color: fillColor,
        outline: pop.outline,
        shadow: "rgba(0,0,0,0.65)"
      });

      // Tiny "+2048 MAX!" or "x2" accent flare on high milestones
      if (pop.isMilestone && elapsed < 1.2) {
        ctx.shadowBlur = 10;
        drawPixelText(ctx, "MAX NOVA!", pop.x, pop.y + metrics.height / 2 + 4, {
          scale: 2,
          align: "center",
          color: "#ffd447",
          outline: "#2b0c00"
        });
      }
      ctx.restore();
    }

    // Center Stage / Milestone Banners
    for (let i = 0; i < game.banners.length; i++) {
      const b = game.banners[i];
      const alpha = b.life < 0.3 ? clamp(b.life / 0.3, 0, 1) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      const y = 300 + i * 32;
      ctx.fillStyle = "rgba(6, 9, 20, 0.72)";
      ctx.fillRect(40, y - 10, WIDTH - 80, 34);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(40, y - 10, WIDTH - 80, 34);
      drawPixelText(ctx, b.text, WIDTH / 2, y, {
        scale: 2.2,
        align: "center",
        color: b.color,
        outline: "#05070f"
      });
      ctx.restore();
    }

    // Screen Flash
    if (game.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = game.flashAlpha;
      ctx.fillStyle = game.flashColor;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.restore();
    }
  }

  function drawPowerLadderHUD() {
    // Sleek 11-step retro LED meter: 2 -> 4 -> 8 -> ... -> 2048
    const y = 41;
    const h = 18;
    const marginX = 8;
    const totalW = WIDTH - marginX * 2;
    const cellW = totalW / POWER_SEQUENCE.length;

    const currentIdx = POWER_SEQUENCE.indexOf(game.chainValue);

    for (let i = 0; i < POWER_SEQUENCE.length; i++) {
      const val = POWER_SEQUENCE[i];
      const tier = POWER_TIERS[val];
      const cx = marginX + i * cellW;
      const isReached =
        game.reached2048ThisStreak || i < currentIdx;
      const isNext = !game.reached2048ThisStreak && i === currentIdx;
      const isMaxActive = game.reached2048ThisStreak && val === 2048;

      ctx.fillStyle = isMaxActive
        ? "#4a3300"
        : isNext
        ? "#182847"
        : isReached
        ? "#101b33"
        : "#090d1a";
      ctx.fillRect(Math.round(cx + 1), y, Math.round(cellW - 2), h);

      ctx.strokeStyle = isMaxActive
        ? "#ffd447"
        : isNext
        ? tier.glow
        : isReached
        ? tier.color
        : "#212b4a";
      ctx.lineWidth = isNext || isMaxActive ? 1.5 : 1;
      ctx.strokeRect(Math.round(cx + 1.5), y + 0.5, Math.round(cellW - 3), h - 1);

      const txtColor = isMaxActive
        ? "#ffd447"
        : isNext
        ? "#ffffff"
        : isReached
        ? tier.color
        : "#465278";

      // Crisp integer 1x pixel font inside each LED cell shows full 2..2048
      drawPixelText(ctx, String(val), cx + cellW / 2, y + 6, {
        scale: 1,
        align: "center",
        color: txtColor
      });
    }
  }

  function drawHUD() {
    // Top Arcade Header Panel
    ctx.fillStyle = "rgba(6, 9, 20, 0.9)";
    ctx.fillRect(0, 0, WIDTH, HUD_TOP);
    ctx.fillStyle = "#223059";
    ctx.fillRect(0, HUD_TOP - 2, WIDTH, 2);

    // SCORE
    drawPixelText(ctx, "SCORE", 14, 7, { scale: 1.5, color: "#6f88bf" });
    drawPixelText(ctx, String(game.score).padStart(6, "0"), 14, 21, {
      scale: 2.1,
      color: "#ffffff"
    });

    // HIGH SCORE
    drawPixelText(ctx, "HIGH", WIDTH / 2, 7, { scale: 1.5, align: "center", color: "#ffd447" });
    drawPixelText(ctx, String(game.highScore).padStart(6, "0"), WIDTH / 2, 21, {
      scale: 2.1,
      align: "center",
      color: "#ffe894"
    });

    // NEXT EXPLOSION VALUE + WAVE
    const nextTier = POWER_TIERS[game.chainValue] || POWER_TIERS[2048];
    const nextLabel = game.reached2048ThisStreak ? "MAX 2048" : "NEXT:" + game.chainValue;
    drawPixelText(ctx, "STG " + game.wave, WIDTH - 14, 7, {
      scale: 1.5,
      align: "right",
      color: "#6f88bf"
    });
    drawPixelText(ctx, nextLabel, WIDTH - 14, 21, {
      scale: 2.0,
      align: "right",
      color: game.reached2048ThisStreak ? "#ffd447" : nextTier.color
    });

    drawPowerLadderHUD();

    // Bottom Status Strip
    ctx.fillStyle = "rgba(6, 9, 20, 0.92)";
    ctx.fillRect(0, HUD_BOTTOM, WIDTH, HEIGHT - HUD_BOTTOM);
    ctx.fillStyle = "#223059";
    ctx.fillRect(0, HUD_BOTTOM, WIDTH, 2);

    // Lives Icons
    const lives = game.player ? game.player.lives : 0;
    for (let i = 0; i < lives; i++) {
      ctx.drawImage(SPRITES.lifeIcon, 12 + i * 22, HUD_BOTTOM + 9);
    }

    // Active Power-Up Chips (Center)
    const chips = [];
    if (game.player && game.player.shield > 0) {
      chips.push({ text: "SHLD:" + game.player.shield, color: "#4dff9e" });
    }
    if (game.player && game.player.spreadTimer > 0) {
      chips.push({ text: "SPRD:" + Math.ceil(game.player.spreadTimer) + "S", color: "#ffd447" });
    }
    if (game.wingmen.length > 0) {
      chips.push({ text: "WING:" + game.wingmen.length, color: "#3bf4ff" });
    }
    if (chips.length > 0) {
      let cx = WIDTH / 2 - ((chips.length - 1) * 76) / 2;
      for (let i = 0; i < chips.length; i++) {
        drawPixelText(ctx, chips[i].text, cx, HUD_BOTTOM + 12, {
          scale: 1.5,
          align: "center",
          color: chips[i].color
        });
        cx += 76;
      }
    } else {
      drawPixelText(ctx, "CHAIN x2 TO 2048", WIDTH / 2, HUD_BOTTOM + 12, {
        scale: 1.4,
        align: "center",
        color: "#60709e"
      });
    }

    // 2048 Counter (Right)
    drawPixelText(ctx, "2048s:" + game.count2048, WIDTH - 14, HUD_BOTTOM + 11, {
      scale: 1.7,
      align: "right",
      color: game.count2048 > 0 ? "#ffd447" : "#5a6894"
    });
  }

  function drawTitleScreen() {
    drawBackground();

    // Patrolling Demo Aliens in Attract Mode
    const frameIdx = Math.floor(game.time * 4) % 2;
    for (let i = 0; i < game.demoAliens.length; i++) {
      const a = game.demoAliens[i];
      const x = a.baseX + Math.sin(game.time * 1.4 + a.phase) * 26;
      const y = a.baseY + Math.cos(game.time * 2.2 + a.phase) * 6;
      const img = SPRITES.enemies[a.type].frames[frameIdx];
      ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
    }

    // High score header
    drawPixelText(ctx, "HIGH SCORE  " + String(game.highScore).padStart(6, "0"), WIDTH / 2, 24, {
      scale: 2,
      align: "center",
      color: "#ffd447"
    });

    // Main Retro Logo
    ctx.save();
    ctx.shadowColor = "#3bf4ff";
    ctx.shadowBlur = 16;
    drawPixelText(ctx, "GALACTIC", WIDTH / 2, 68, {
      scale: 6.2,
      align: "center",
      color: "#4ef3ff",
      outline: "#071a33",
      shadow: "#050a18"
    });
    ctx.shadowColor = "#ffd447";
    ctx.shadowBlur = 20;
    drawPixelText(ctx, "2048", WIDTH / 2, 126, {
      scale: 7.4,
      align: "center",
      color: "#ffd447",
      outline: "#451900",
      shadow: "#050a18"
    });
    ctx.restore();

    // Animated 2 -> 4 -> 8 -> ... -> 2048 Showcase Strip
    const stripY = 344;
    ctx.fillStyle = "rgba(8, 13, 30, 0.86)";
    ctx.fillRect(24, stripY - 12, WIDTH - 48, 86);
    ctx.strokeStyle = "#2b3b6e";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, stripY - 12, WIDTH - 48, 86);

    drawPixelText(ctx, "BLAST ALIENS TO DOUBLE EXPLOSIONS!", WIDTH / 2, stripY - 2, {
      scale: 1.65,
      align: "center",
      color: "#d4e3ff"
    });

    const activeIdx = Math.floor(game.time * 3.5) % POWER_SEQUENCE.length;
    const row1 = POWER_SEQUENCE.slice(0, 6);
    const row2 = POWER_SEQUENCE.slice(6);

    for (let i = 0; i < row1.length; i++) {
      const val = row1[i];
      const tier = POWER_TIERS[val];
      const isHot = activeIdx === i;
      drawPixelText(ctx, String(val), 68 + i * 68, stripY + 24, {
        scale: isHot ? 2.4 : 1.9,
        align: "center",
        color: isHot ? "#ffffff" : tier.color,
        outline: tier.outline
      });
    }
    for (let i = 0; i < row2.length; i++) {
      const val = row2[i];
      const tier = POWER_TIERS[val];
      const isHot = activeIdx === i + 6;
      drawPixelText(ctx, String(val), 74 + i * 82, stripY + 48, {
        scale: isHot ? 2.5 : 2.0,
        align: "center",
        color: isHot ? "#ffffff" : tier.color,
        outline: tier.outline
      });
    }

    // Power-up Legend Box
    const legY = 446;
    drawPixelText(ctx, "POWER-UPS", WIDTH / 2, legY, {
      scale: 1.8,
      align: "center",
      color: "#8ea4db"
    });

    const items = [
      { sprite: SPRITES.powerups.wingman, label: "WINGMAN", x: 105, color: "#3bf4ff" },
      { sprite: SPRITES.powerups.spread, label: "SPREAD", x: 240, color: "#ffd447" },
      { sprite: SPRITES.powerups.shield, label: "SHIELD", x: 375, color: "#4dff9e" }
    ];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      ctx.drawImage(it.sprite, Math.round(it.x - it.sprite.width / 2), legY + 20);
      drawPixelText(ctx, it.label, it.x, legY + 48, {
        scale: 1.5,
        align: "center",
        color: it.color
      });
    }

    // Player ship hovering near bottom
    const shipX = WIDTH / 2 + Math.sin(game.time * 2.1) * 58;
    const shipY = 536;
    drawThruster(shipX, shipY + 12, 1.0);
    ctx.drawImage(
      SPRITES.playerIdle,
      Math.round(shipX - SPRITES.playerIdle.width / 2),
      Math.round(shipY - SPRITES.playerIdle.height / 2)
    );

    // Blinking Start Prompt
    if (Math.floor(game.time * 2.4) % 2 === 0) {
      drawPixelText(ctx, "PRESS SPACE OR ENTER TO START", WIDTH / 2, 586, {
        scale: 2.1,
        align: "center",
        color: "#ffffff",
        outline: "#0a1733"
      });
    }
    drawPixelText(ctx, "100% OFFLINE RETRO ARCADE", WIDTH / 2, 616, {
      scale: 1.35,
      align: "center",
      color: "#5f71a3"
    });
  }

  function drawPauseOverlay() {
    ctx.fillStyle = "rgba(4, 6, 15, 0.72)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#0b1126";
    ctx.fillRect(90, 240, WIDTH - 180, 140);
    ctx.strokeStyle = "#3bf4ff";
    ctx.lineWidth = 2;
    ctx.strokeRect(90, 240, WIDTH - 180, 140);

    drawPixelText(ctx, "PAUSED", WIDTH / 2, 272, {
      scale: 4.2,
      align: "center",
      color: "#3bf4ff",
      outline: "#040814"
    });
    drawPixelText(ctx, "PRESS P OR ESC TO RESUME", WIDTH / 2, 336, {
      scale: 1.7,
      align: "center",
      color: "#d4e3ff"
    });
  }

  function drawGameOverOverlay() {
    ctx.fillStyle = "rgba(4, 6, 15, 0.78)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const bx = 52;
    const by = 148;
    const bw = WIDTH - 104;
    const bh = 342;

    ctx.fillStyle = "#0b1024";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#ff3864";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);

    drawPixelText(ctx, "GAME OVER", WIDTH / 2, by + 26, {
      scale: 4.5,
      align: "center",
      color: "#ff3864",
      outline: "#2b0510"
    });

    if (game.newHighScore) {
      drawPixelText(ctx, "* NEW HIGH SCORE! *", WIDTH / 2, by + 74, {
        scale: 2.0,
        align: "center",
        color: "#ffd447"
      });
    }

    const maxTier = POWER_TIERS[game.maxChainReached] || { color: "#8ea4db" };
    const rows = [
      { k: "FINAL SCORE", v: String(game.score), c: "#ffffff" },
      { k: "HIGH SCORE", v: String(game.highScore), c: "#ffd447" },
      { k: "MAX NUMBER", v: game.maxChainReached ? String(game.maxChainReached) : "-", c: maxTier.color },
      { k: "2048 EXPLOSIONS", v: String(game.count2048), c: "#ffd447" },
      { k: "ALIENS BLASTED", v: String(game.totalKills), c: "#4ef3ff" },
      { k: "STAGE REACHED", v: String(game.wave), c: "#4dff9e" }
    ];

    for (let i = 0; i < rows.length; i++) {
      const ry = by + 110 + i * 28;
      drawPixelText(ctx, rows[i].k, bx + 24, ry, {
        scale: 1.75,
        color: "#8ea4db"
      });
      drawPixelText(ctx, rows[i].v, bx + bw - 24, ry, {
        scale: 1.9,
        align: "right",
        color: rows[i].c
      });
    }

    if (game.stateTimer > 0.45 && Math.floor(game.time * 2.5) % 2 === 0) {
      drawPixelText(ctx, "PRESS ENTER OR CLICK TO RETRY", WIDTH / 2, by + bh - 38, {
        scale: 1.75,
        align: "center",
        color: "#ffffff"
      });
    }
  }

  function render() {
    if (game.mode === "TITLE") {
      drawTitleScreen();
      return;
    }

    ctx.save();
    if (game.shakeTime > 0 && game.shakeMag > 0) {
      const sx = Math.round((Math.random() * 2 - 1) * game.shakeMag);
      const sy = Math.round((Math.random() * 2 - 1) * game.shakeMag);
      ctx.translate(sx, sy);
    }

    drawBackground();
    drawBulletsAndPowerups();
    drawEnemies();
    drawPlayerAndWingmen();
    drawEffects();
    ctx.restore();

    drawHUD();

    if (game.mode === "PAUSED") {
      drawPauseOverlay();
    } else if (game.mode === "GAME_OVER") {
      drawGameOverOverlay();
    }
  }

  // --------------------------------------------------------------------------
  // Controls & UI Wiring
  // --------------------------------------------------------------------------
  function syncAudioButtons() {
    btnSound.textContent = GAudio.sfxEnabled ? "SFX: ON" : "SFX: OFF";
    btnSound.setAttribute("aria-pressed", String(GAudio.sfxEnabled));
    btnMusic.textContent = GAudio.bgmEnabled ? "BGM: ON" : "BGM: OFF";
    btnMusic.setAttribute("aria-pressed", String(GAudio.bgmEnabled));
  }

  function toggleCRT() {
    const on = crtViewport.classList.toggle("crt-on");
    btnCrt.textContent = on ? "CRT: ON" : "CRT: OFF";
    btnCrt.setAttribute("aria-pressed", String(on));
  }

  btnSound.addEventListener("click", function () {
    GAudio.unlock();
    GAudio.toggleSfx();
    syncAudioButtons();
    btnSound.blur();
  });

  btnMusic.addEventListener("click", function () {
    GAudio.unlock();
    GAudio.toggleBgm();
    syncAudioButtons();
    btnMusic.blur();
  });

  btnCrt.addEventListener("click", function () {
    toggleCRT();
    btnCrt.blur();
  });

  btnPause.addEventListener("click", function () {
    togglePause();
    btnPause.blur();
  });

  global.addEventListener("keydown", function (e) {
    const code = e.code;
    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space"
    ) {
      e.preventDefault();
    }

    GAudio.unlock();
    keys[code] = true;

    if (code === "KeyM") {
      GAudio.toggleSfx();
      syncAudioButtons();
      return;
    }
    if (code === "KeyB") {
      GAudio.toggleBgm();
      syncAudioButtons();
      return;
    }
    if (code === "KeyC") {
      toggleCRT();
      return;
    }
    if (code === "KeyP" || code === "Escape") {
      togglePause();
      return;
    }

    if (game.mode === "TITLE" && (code === "Enter" || code === "Space")) {
      startNewGame();
    } else if (
      game.mode === "GAME_OVER" &&
      game.stateTimer > 0.45 &&
      (code === "Enter" || code === "Space")
    ) {
      startNewGame();
    }
  });

  global.addEventListener("keyup", function (e) {
    keys[e.code] = false;
  });

  global.addEventListener("blur", function () {
    for (const k in keys) keys[k] = false;
    pointer.active = false;
  });

  // Canvas Pointer / Mouse Control
  function updatePointerCoords(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * WIDTH;
    pointer.y = ((e.clientY - rect.top) / rect.height) * HEIGHT;
  }

  canvas.addEventListener("pointerdown", function (e) {
    GAudio.unlock();
    updatePointerCoords(e);
    if (game.mode === "TITLE") {
      startNewGame();
      return;
    }
    if (game.mode === "GAME_OVER" && game.stateTimer > 0.45) {
      startNewGame();
      return;
    }
    if (game.mode === "PAUSED") {
      togglePause();
      return;
    }
    pointer.active = true;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!pointer.active) return;
    updatePointerCoords(e);
  });

  canvas.addEventListener("pointerup", function () {
    pointer.active = false;
  });

  canvas.addEventListener("pointercancel", function () {
    pointer.active = false;
  });

  // Touch Controls Wiring
  const touchButtons = document.querySelectorAll(".touch-btn");
  for (let i = 0; i < touchButtons.length; i++) {
    const btn = touchButtons[i];
    const keyCode = btn.getAttribute("data-key");
    btn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      GAudio.unlock();
      if (game.mode === "TITLE" || (game.mode === "GAME_OVER" && game.stateTimer > 0.45)) {
        startNewGame();
        return;
      }
      keys[keyCode] = true;
      btn.classList.add("pressed");
    });
    const release = function () {
      keys[keyCode] = false;
      btn.classList.remove("pressed");
    };
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointerleave", release);
  }

  // Expose lightweight read-only inspection hook for debugging/testing
  global.GalacticGame = {
    getState: function () {
      return {
        mode: game.mode,
        score: game.score,
        highScore: game.highScore,
        wave: game.wave,
        chainValue: game.chainValue,
        lastExplodedValue: game.lastExplodedValue,
        maxChainReached: game.maxChainReached,
        count2048: game.count2048,
        totalKills: game.totalKills,
        enemiesLeft: game.enemies.length,
        lives: game.player ? game.player.lives : 0,
        wingmen: game.wingmen.length
      };
    }
  };

  // --------------------------------------------------------------------------
  // Main 60FPS Animation Loop
  // --------------------------------------------------------------------------
  let lastTimestamp = 0;
  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = Math.min(rawDt, 0.05);

    update(dt);
    render();
    global.requestAnimationFrame(loop);
  }

  syncAudioButtons();
  global.requestAnimationFrame(loop);
})(window);
