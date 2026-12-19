/* ============================================================================
   GALACTIC 2048 — Pixel-Art Sprite & 5x7 Arcade Bitmap Font Engine (Offline)
   ============================================================================ */
(function (global) {
  "use strict";

  // --------------------------------------------------------------------------
  // Power-of-2 Progression Tiers (2 -> 2048)
  // --------------------------------------------------------------------------
  const POWER_SEQUENCE = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];

  const POWER_TIERS = {
    2:    { color: "#d8f8ff", glow: "#3bf4ff", outline: "#082438", scale: 3.0, label: "2" },
    4:    { color: "#4ef3ff", glow: "#00c8ff", outline: "#062536", scale: 3.2, label: "4" },
    8:    { color: "#4dff9e", glow: "#00e676", outline: "#082e1b", scale: 3.4, label: "8" },
    16:   { color: "#b6ff4d", glow: "#8ce600", outline: "#203305", scale: 3.5, label: "16" },
    32:   { color: "#fff14d", glow: "#ffd000", outline: "#3b2c00", scale: 3.6, label: "32" },
    64:   { color: "#ffaa3b", glow: "#ff7b00", outline: "#3d1b00", scale: 3.8, label: "64" },
    128:  { color: "#ff5c4d", glow: "#ff2a2a", outline: "#3d0707", scale: 3.9, label: "128" },
    256:  { color: "#ff4db8", glow: "#ff1493", outline: "#3a0526", scale: 4.1, label: "256" },
    512:  { color: "#c26bff", glow: "#9b2eff", outline: "#250842", scale: 4.3, label: "512" },
    1024: { color: "#ffe169", glow: "#ff9d00", outline: "#3d2200", scale: 4.6, label: "1024" },
    2048: { color: "#ffffff", glow: "#ffd447", outline: "#451400", scale: 5.2, label: "2048" }
  };

  // --------------------------------------------------------------------------
  // 5x7 Retro Arcade Bitmap Font (Zero External Font Dependencies)
  // --------------------------------------------------------------------------
  const FONT_5X7 = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "J": ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    "?": ["01110", "10001", "00010", "00100", "00100", "00000", "00100"],
    "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    ",": ["00000", "00000", "00000", "00000", "00100", "00100", "01000"],
    ">": ["00100", "00010", "00001", "11111", "00001", "00010", "00100"],
    "*": ["00100", "10101", "01110", "11111", "01110", "10101", "00100"],
    "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
    ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
    "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
    "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
  };

  function measurePixelText(text, scale, spacing) {
    const str = String(text).toUpperCase();
    const s = scale || 2;
    const gap = spacing !== undefined ? spacing : 1;
    if (!str.length) return { width: 0, height: 7 * s };
    return {
      width: (str.length * (5 + gap) - gap) * s,
      height: 7 * s
    };
  }

  function drawPixelText(ctx, text, x, y, opts) {
    const str = String(text).toUpperCase();
    const o = opts || {};
    const scale = o.scale || 2;
    const spacing = o.spacing !== undefined ? o.spacing : 1;
    const align = o.align || "left";
    const color = o.color || "#ffffff";
    const outline = o.outline || null;
    const shadow = o.shadow || null;

    const metrics = measurePixelText(str, scale, spacing);
    let startX = x;
    if (align === "center") {
      startX = Math.round(x - metrics.width / 2);
    } else if (align === "right") {
      startX = Math.round(x - metrics.width);
    } else {
      startX = Math.round(x);
    }
    const startY = Math.round(y);
    const step = (5 + spacing) * scale;

    function stamp(offsetX, offsetY, fill) {
      ctx.fillStyle = fill;
      for (let i = 0; i < str.length; i++) {
        const glyph = FONT_5X7[str[i]] || FONT_5X7[" "];
        const gx = startX + i * step + offsetX;
        for (let row = 0; row < 7; row++) {
          const line = glyph[row];
          for (let col = 0; col < 5; col++) {
            if (line[col] === "1") {
              const px = Math.round(gx + col * scale);
              const py = Math.round(startY + row * scale + offsetY);
              const pw = Math.max(1, Math.round(gx + (col + 1) * scale) - px);
              const ph = Math.max(1, Math.round(startY + (row + 1) * scale + offsetY) - py);
              ctx.fillRect(px, py, pw, ph);
            }
          }
        }
      }
    }

    if (shadow) {
      const shDist = Math.max(1, Math.round(scale * 0.65));
      stamp(shDist, shDist, shadow);
    }

    if (outline) {
      const oDist = Math.max(1, Math.round(scale * 0.45));
      stamp(-oDist, 0, outline);
      stamp(oDist, 0, outline);
      stamp(0, -oDist, outline);
      stamp(0, oDist, outline);
      stamp(-oDist, -oDist, outline);
      stamp(oDist, -oDist, outline);
      stamp(-oDist, oDist, outline);
      stamp(oDist, oDist, outline);
    }

    stamp(0, 0, color);
  }

  // --------------------------------------------------------------------------
  // Sprite Baking Helpers
  // --------------------------------------------------------------------------
  function bakeSprite(rows, palette, pixelSize, forceColor) {
    const h = rows.length;
    const w = rows[0].length;
    const canvas = document.createElement("canvas");
    canvas.width = w * pixelSize;
    canvas.height = h * pixelSize;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        if (ch === "." || ch === " ") continue;
        const fill = forceColor || palette[ch];
        if (!fill) continue;
        ctx.fillStyle = fill;
        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
      }
    }
    return canvas;
  }

  // --------------------------------------------------------------------------
  // Pixel-Art Sprite Definitions
  // --------------------------------------------------------------------------

  // Player Starfighter (15x14)
  const PLAYER_PALETTE = {
    W: "#f4f8ff", // hull highlight
    S: "#a9b9e0", // hull silver
    D: "#5b6d9e", // hull shadow
    C: "#3bf4ff", // cockpit cyan
    B: "#0f88c2", // cockpit shade
    R: "#ff3864", // laser tips / wing stripes
    G: "#ffd447"  // gold accent
  };

  const PLAYER_IDLE = [
    ".......W.......",
    "......WWW......",
    "......WCW......",
    ".....WWCWW.....",
    ".....WCBWW.....",
    "..R..WSSSW..R..",
    "..R.WWSSSWW.R..",
    "..RWWSSSSSWWR..",
    ".RWSSSGWGSSSWR.",
    ".WSSSDSSSDSSSW.",
    "WWSDDDSSSDDDSWW",
    "WD..DDSSSDD..DW",
    "....D.DDD.D....",
    "......D.D......"
  ];

  const PLAYER_LEFT = [
    "......W........",
    ".....WWW.......",
    ".....WCW.......",
    "....WWCWW......",
    "....WCBWW......",
    ".R..WSSSW..R...",
    ".R.WWSSSWW.R...",
    ".RWWSSSSSWWR...",
    ".WSSSGWGSSSWR..",
    "WWSSSDSSSDSSW..",
    "WSDDDSSSDDDSWW.",
    "D..DDSSSDD..DW.",
    "...D.DDD.D.....",
    ".....D.D......."
  ];

  const PLAYER_RIGHT = [
    "........W......",
    ".......WWW.....",
    ".......WCW.....",
    "......WWCWW....",
    "......WCBWW....",
    "...R..WSSSW..R.",
    "...R.WWSSSWW.R.",
    "...RWWSSSSSWWR.",
    "..RWSSSGWGSSSW.",
    "..WSSSDSSSDSSWW",
    ".WWSDDDSSSDDDSW",
    ".WD..DDSSSDD..D",
    ".....D.DDD.D...",
    ".......D.D....."
  ];

  // Mini Wingman Fighter (11x10)
  const WINGMAN_PALETTE = {
    W: "#d6faff",
    C: "#3bf4ff",
    B: "#1885c9",
    G: "#ffd447",
    R: "#ff4d88"
  };

  const WINGMAN_ROWS = [
    ".....W.....",
    "....WCW....",
    "....WCW....",
    ".R.WWCWW.R.",
    ".RWWCGCWWR.",
    "WWCCBBBCCWW",
    "WCB.BBB.BCW",
    "B...B.B...B",
    "....G.G....",
    "..........."
  ];

  // Mini Life Icon (9x8)
  const LIFE_ROWS = [
    "....W....",
    "...WCW...",
    ".R.WSW.R.",
    ".RWSSSWW.",
    "WWSSSSSWW",
    "W.DSSSD.W",
    "..D...D..",
    "........."
  ];

  // Alien 1: Grunt Drone Bug (12x10, 2 frames) — Emerald & Cyan
  const DRONE_PALETTE = {
    G: "#39ff9e",
    D: "#10a862",
    C: "#75ffff",
    Y: "#ffe84d",
    E: "#071a14"
  };

  const DRONE_F0 = [
    "..C......C..",
    "...C....C...",
    "..GGGGGGGG..",
    ".GGYGGGGYGG.",
    "GGGGGGGGGGGG",
    "G.GGGGGGGG.G",
    "G.G.DDDD.G.G",
    "...DD..DD...",
    "..D......D..",
    "............"
  ];

  const DRONE_F1 = [
    "...C....C...",
    "..C......C..",
    "..GGGGGGGG..",
    ".GGYGGGGYGG.",
    "GGGGGGGGGGGG",
    ".GGGGGGGGGG.",
    "..G.DDDD.G..",
    ".D..DD..D...",
    "D........D..",
    "............"
  ];

  // Alien 2: Plasma Viper (14x11, 2 frames) — Neon Magenta & Violet
  const VIPER_PALETTE = {
    M: "#ff4db8",
    P: "#a83bff",
    D: "#5c1499",
    Y: "#fff266",
    R: "#ff2a55",
    W: "#ffd6f0"
  };

  const VIPER_F0 = [
    "....MM..MM....",
    "...MWMMMMWM...",
    "..MPPMMMMPPM..",
    ".MPYPMMMMPYPM.",
    "MMPPMMRRMPPMMM",
    "MPPPPPPPPPPPPM",
    "M.PPDDDDDDPP.M",
    "..P..DDDD..P..",
    ".P..P....P..P.",
    "....P....P....",
    ".............."
  ];

  const VIPER_F1 = [
    "...MM....MM...",
    "...MWMMMMWM...",
    "..MPPMMMMPPM..",
    ".MPYPMMMMPYPM.",
    "MMPPMMRRMPPMMM",
    ".MPPPPPPPPPPM.",
    "..PPDDDDDDPP..",
    ".P...DDDD...P.",
    "P...P....P...P",
    ".....P..P.....",
    ".............."
  ];

  // Alien 3: Saucer Cruiser (16x10, 2 frames) — Amber / Gold / Cyan lights
  const CRUISER_PALETTE = {
    G: "#ffd447",
    O: "#ff8c24",
    R: "#cc3e14",
    C: "#4ef3ff",
    W: "#fff7c2"
  };

  const CRUISER_F0 = [
    ".....GGGGGG.....",
    "...GGWWWWWWGG...",
    "..GGOOOOOOOOGG..",
    ".GOOCOOCCOOOCOG.",
    "GOOOOOOOOOOOOOOG",
    "ORRRRRRRRRRRRRRO",
    ".RRRRROOOORRRRR.",
    "..RR..G..G..RR..",
    "......G..G......",
    "................"
  ];

  const CRUISER_F1 = [
    ".....GGGGGG.....",
    "...GGWWWWWWGG...",
    "..GGOOOOOOOOGG..",
    ".GOCOOOCCOOOCOG.",
    "GOOOOOOOOOOOOOOG",
    "ORRRRRRRRRRRRRRO",
    ".RRRRROOOORRRRR.",
    "..RR.G....G.RR..",
    ".....G....G.....",
    "................"
  ];

  // Alien 4: Dreadnought Boss (26x16, 2 frames) — Crimson / Gold / Reactor Cyan
  const BOSS_PALETTE = {
    R: "#ff2e58",
    D: "#9e1135",
    K: "#4f081e",
    G: "#ffd447",
    O: "#ff8524",
    C: "#4ef3ff",
    W: "#ffffff"
  };

  const BOSS_F0 = [
    "......GG..........GG......",
    ".....GRRG........GRRG.....",
    "....GRRRRG..GG..GRRRRG....",
    "...GRRRRRRGRRRRGRRRRRRG...",
    "..DRRRRRRRRRRRRRRRRRRRRD..",
    ".DRRKKRRRRGWWWWGRRRRKKRRD.",
    "DRRKKKRRRRGCCCCGRRRRKKKRRD",
    "DRRRRRRRRRGCCCCGRRRRRRRRRD",
    "DRRGGDRRRRRGGGGRRRRRDGGRRD",
    "D.RGGDRDDDDDDDDDDDDDRGGR.D",
    "D.R..DRD.DDG..GDD.DRD..R.D",
    "..O..D.D..D....D..D.D..O..",
    "..G.......O....O.......G..",
    "..........G....G..........",
    "..........................",
    ".........................."
  ];

  const BOSS_F1 = [
    ".....GG............GG.....",
    ".....GRRG........GRRG.....",
    "....GRRRRG..GG..GRRRRG....",
    "...GRRRRRRGRRRRGRRRRRRG...",
    "..DRRRRRRRRRRRRRRRRRRRRD..",
    ".DRRKKRRRRGCCCCGRRRRKKRRD.",
    "DRRKKKRRRRGWWWWGRRRRKKKRRD",
    "DRRRRRRRRRGCCCCGRRRRRRRRRD",
    "DRRGGDRRRRRGGGGRRRRRDGGRRD",
    "D.RGGDRDDDDDDDDDDDDDRGGR.D",
    "..R..DRD.DDG..GDD.DRD..R..",
    "..G..D.D..O....O..D.D..G..",
    "..O.......G....G.......O..",
    "..........O....O..........",
    "..........................",
    ".........................."
  ];

  // Power-Up Capsules (11x11)
  function buildPowerupSprite(letterRows, borderColor, fillColor, letterColor) {
    const pal = {
      B: borderColor,
      F: fillColor,
      L: letterColor,
      W: "#ffffff"
    };
    const rows = [
      "..BBBBBBB..",
      ".BWWFFFFFB.",
      "BWWFFFFFFFB",
      "BFF" + letterRows[0] + "FFB",
      "BFF" + letterRows[1] + "FFB",
      "BFF" + letterRows[2] + "FFB",
      "BFF" + letterRows[3] + "FFB",
      "BFF" + letterRows[4] + "FFB",
      "BFFFFFFFFFB",
      ".BFFFFFFFB.",
      "..BBBBBBB.."
    ];
    return bakeSprite(rows, pal, 2);
  }

  const LETTER_W = ["LFFFL", "LFFFL", "LFLFL", "LLFLL", "LFFFL"];
  const LETTER_S = ["FLLLL", "LFFFF", "FLLLF", "FFFFL", "LLLLF"];
  const LETTER_B = ["LLLLF", "LFFFL", "LLLLF", "LFFFL", "LLLLF"];

  // Pre-baked sprite cache
  const SPRITES = {
    playerIdle: bakeSprite(PLAYER_IDLE, PLAYER_PALETTE, 2),
    playerLeft: bakeSprite(PLAYER_LEFT, PLAYER_PALETTE, 2),
    playerRight: bakeSprite(PLAYER_RIGHT, PLAYER_PALETTE, 2),
    wingman: bakeSprite(WINGMAN_ROWS, WINGMAN_PALETTE, 2),
    lifeIcon: bakeSprite(LIFE_ROWS, PLAYER_PALETTE, 2),

    enemies: {
      drone: {
        frames: [
          bakeSprite(DRONE_F0, DRONE_PALETTE, 2),
          bakeSprite(DRONE_F1, DRONE_PALETTE, 2)
        ],
        flash: [
          bakeSprite(DRONE_F0, DRONE_PALETTE, 2, "#ffffff"),
          bakeSprite(DRONE_F1, DRONE_PALETTE, 2, "#ffffff")
        ]
      },
      viper: {
        frames: [
          bakeSprite(VIPER_F0, VIPER_PALETTE, 2),
          bakeSprite(VIPER_F1, VIPER_PALETTE, 2)
        ],
        flash: [
          bakeSprite(VIPER_F0, VIPER_PALETTE, 2, "#ffffff"),
          bakeSprite(VIPER_F1, VIPER_PALETTE, 2, "#ffffff")
        ]
      },
      cruiser: {
        frames: [
          bakeSprite(CRUISER_F0, CRUISER_PALETTE, 2),
          bakeSprite(CRUISER_F1, CRUISER_PALETTE, 2)
        ],
        flash: [
          bakeSprite(CRUISER_F0, CRUISER_PALETTE, 2, "#ffffff"),
          bakeSprite(CRUISER_F1, CRUISER_PALETTE, 2, "#ffffff")
        ]
      },
      boss: {
        frames: [
          bakeSprite(BOSS_F0, BOSS_PALETTE, 2),
          bakeSprite(BOSS_F1, BOSS_PALETTE, 2)
        ],
        flash: [
          bakeSprite(BOSS_F0, BOSS_PALETTE, 2, "#ffffff"),
          bakeSprite(BOSS_F1, BOSS_PALETTE, 2, "#ffffff")
        ]
      }
    },

    powerups: {
      wingman: buildPowerupSprite(LETTER_W, "#3bf4ff", "#0a2f4a", "#ffffff"),
      spread: buildPowerupSprite(LETTER_S, "#ffd447", "#4a2c04", "#ffffff"),
      shield: buildPowerupSprite(LETTER_B, "#4dff9e", "#083b22", "#ffffff")
    }
  };

  global.GalacticSprites = {
    POWER_SEQUENCE: POWER_SEQUENCE,
    POWER_TIERS: POWER_TIERS,
    SPRITES: SPRITES,
    measurePixelText: measurePixelText,
    drawPixelText: drawPixelText
  };
})(window);
