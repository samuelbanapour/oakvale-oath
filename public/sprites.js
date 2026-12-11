// Procedural 16x16 Pixel Art Sprite & Tile Engine for Oakvale Oath (Expanded 6-Region Edition)
window.Sprites = (() => {
  const TILE = 16;
  const cache = new Map();

  function makeCanvas(w = TILE, h = TILE) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    return [c, ctx];
  }

  function px(ctx, x, y, color, w = 1, h = 1) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function hash(x, y, seed = 1) {
    let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function getTile(name, frame = 0) {
    const animNames = new Set(["water", "swampWater", "fountain", "campfire", "beaconLit", "altar", "waystone", "herb", "wisp", "belltower"]);
    const f = animNames.has(name) ? frame : 0;
    const key = `tile:${name}:${f}`;
    if (cache.has(key)) return cache.get(key);

    const [c, ctx] = makeCanvas(TILE, TILE);

    if (name === "grass" || name === "grass2") {
      px(ctx, 0, 0, "#3f7d3a", 16, 16);
      const seed = name === "grass2" ? 9 : 3;
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = hash(x, y, seed);
          if (r > 0.86) px(ctx, x, y, "#4f9646");
          else if (r < 0.14) px(ctx, x, y, "#32662e");
        }
      }
      if (name === "grass2") {
        px(ctx, 4, 10, "#62b356", 1, 2);
        px(ctx, 11, 5, "#62b356", 1, 2);
      }
    } else if (name === "flower") {
      ctx.drawImage(getTile("grass"), 0, 0);
      px(ctx, 3, 4, "#f8fafc", 3, 3);
      px(ctx, 4, 5, "#facc15");
      px(ctx, 10, 10, "#f472b6", 3, 3);
      px(ctx, 11, 11, "#fde047");
    } else if (name === "snowGrass") {
      px(ctx, 0, 0, "#94a3b8", 16, 16);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = hash(x, y, 42);
          if (r > 0.82) px(ctx, x, y, "#cbd5e1");
          else if (r < 0.14) px(ctx, x, y, "#64748b");
        }
      }
    } else if (name === "marshGrass") {
      px(ctx, 0, 0, "#365314", 16, 16);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = hash(x, y, 57);
          if (r > 0.84) px(ctx, x, y, "#4d7c0f");
          else if (r < 0.16) px(ctx, x, y, "#1a2e05");
        }
      }
    } else if (name === "cobble") {
      px(ctx, 0, 0, "#525866", 16, 16);
      const stones = [
        [1, 1, 6, 5], [8, 1, 7, 4],
        [1, 7, 4, 4], [6, 6, 6, 5], [13, 6, 2, 5],
        [1, 12, 7, 3], [9, 12, 6, 3]
      ];
      for (const [sx, sy, sw, sh] of stones) {
        px(ctx, sx, sy, "#737b8c", sw, sh);
        px(ctx, sx, sy, "#8b94a8", sw, 1);
        px(ctx, sx, sy + sh - 1, "#3b404d", sw, 1);
      }
    } else if (name === "dirt") {
      px(ctx, 0, 0, "#7c5836", 16, 16);
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = hash(x, y, 21);
          if (r > 0.85) px(ctx, x, y, "#946b45");
          else if (r < 0.14) px(ctx, x, y, "#614327");
        }
      }
    } else if (name === "darkfloor") {
      px(ctx, 0, 0, "#242834", 16, 16);
      px(ctx, 1, 1, "#303647", 6, 6);
      px(ctx, 8, 1, "#2c3140", 7, 6);
      px(ctx, 1, 8, "#2c3140", 7, 7);
      px(ctx, 9, 8, "#303647", 6, 7);
      px(ctx, 3, 3, "#1a1d26", 1, 1);
      px(ctx, 11, 11, "#3d465c", 1, 1);
    } else if (name === "water") {
      px(ctx, 0, 0, "#1d4ed8", 16, 16);
      const off = f % 2 === 0 ? 0 : 3;
      px(ctx, (2 + off) % 14, 3, "#60a5fa", 4, 1);
      px(ctx, (9 - off + 14) % 12, 8, "#93c5fd", 4, 1);
      px(ctx, (4 + off) % 13, 13, "#3b82f6", 5, 1);
    } else if (name === "swampWater") {
      px(ctx, 0, 0, "#14532d", 16, 16);
      const off = f % 2 === 0 ? 0 : 2;
      px(ctx, (3 + off) % 13, 4, "#22c55e", 3, 1);
      px(ctx, (8 - off + 13) % 12, 10, "#4ade80", 4, 1);
      px(ctx, 6, 13, "#052e16", 3, 1);
    } else if (name === "bridge" || name === "boardwalk") {
      ctx.drawImage(getTile(name === "boardwalk" ? "swampWater" : "water", f), 0, 0);
      px(ctx, 0, 2, "#784724", 16, 12);
      for (let x = 0; x < 16; x += 4) {
        px(ctx, x, 2, "#9a5d32", 3, 12);
        px(ctx, x + 3, 2, "#4d2c15", 1, 12);
      }
      px(ctx, 0, 1, "#5c3419", 16, 2);
      px(ctx, 0, 13, "#5c3419", 16, 2);
    } else if (name === "tree") {
      ctx.drawImage(getTile("grass"), 0, 0);
      px(ctx, 5, 13, "#21421e", 6, 2);
      px(ctx, 6, 9, "#5c381f", 4, 5);
      px(ctx, 7, 9, "#784b2a", 2, 5);
      px(ctx, 2, 4, "#1e4d23", 12, 7);
      px(ctx, 3, 2, "#296930", 10, 7);
      px(ctx, 5, 1, "#3b8a42", 6, 4);
      px(ctx, 4, 4, "#4aa352", 3, 2);
    } else if (name === "pineTree") {
      ctx.drawImage(getTile("snowGrass"), 0, 0);
      px(ctx, 6, 11, "#4a2c16", 4, 4);
      px(ctx, 2, 8, "#1e3a3a", 12, 4);
      px(ctx, 3, 5, "#285e54", 10, 4);
      px(ctx, 5, 2, "#e2e8f0", 6, 3);
      px(ctx, 6, 1, "#f8fafc", 4, 2);
    } else if (name === "deadtree") {
      ctx.drawImage(getTile("darkfloor"), 0, 0);
      px(ctx, 6, 8, "#3f2e26", 4, 7);
      px(ctx, 7, 4, "#4f3a30", 2, 10);
      px(ctx, 3, 4, "#3f2e26", 4, 2);
      px(ctx, 9, 3, "#3f2e26", 4, 2);
    } else if (name === "mountainWall") {
      px(ctx, 0, 0, "#334155", 16, 16);
      px(ctx, 1, 2, "#475569", 14, 12);
      px(ctx, 3, 2, "#cbd5e1", 10, 4);
      px(ctx, 5, 1, "#f8fafc", 6, 2);
      px(ctx, 2, 12, "#1e293b", 12, 3);
    } else if (name === "wall") {
      px(ctx, 0, 0, "#cbd5e1", 16, 16);
      px(ctx, 0, 0, "#94a3b8", 16, 2);
      px(ctx, 0, 13, "#64748b", 16, 3);
      px(ctx, 0, 0, "#5c381f", 2, 16);
      px(ctx, 14, 0, "#5c381f", 2, 16);
      px(ctx, 2, 7, "#5c381f", 12, 2);
      px(ctx, 5, 3, "#38bdf8", 6, 4);
      px(ctx, 7, 3, "#5c381f", 2, 4);
    } else if (name === "roof") {
      px(ctx, 0, 0, "#7c2d12", 16, 16);
      for (let y = 0; y < 16; y += 4) {
        px(ctx, 0, y, "#9a3412", 16, 2);
        px(ctx, 0, y + 3, "#431407", 16, 1);
      }
    } else if (name === "roofBurned") {
      px(ctx, 0, 0, "#1c1917", 16, 16);
      px(ctx, 2, 2, "#292524", 12, 3);
      px(ctx, 1, 7, "#44403c", 6, 2);
      px(ctx, 9, 10, "#ea580c", 2, 2);
    } else if (name === "millWheel") {
      ctx.drawImage(getTile("wall"), 0, 0);
      px(ctx, 7, 2, "#9a5d32", 2, 12);
      px(ctx, 2, 7, "#9a5d32", 12, 2);
      px(ctx, 6, 6, "#facc15", 4, 4);
    } else if (name === "millBurned") {
      px(ctx, 0, 0, "#292524", 16, 16);
      px(ctx, 4, 4, "#0c0a09", 8, 8);
      px(ctx, 5, 11, "#ef4444", 2, 2);
    } else if (name === "door") {
      ctx.drawImage(getTile("wall"), 0, 0);
      px(ctx, 4, 4, "#451a03", 8, 12);
      px(ctx, 5, 5, "#78350f", 6, 11);
      px(ctx, 9, 10, "#facc15", 1, 2);
    } else if (name === "mineEntrance") {
      ctx.drawImage(getTile("mountainWall"), 0, 0);
      px(ctx, 3, 5, "#0f172a", 10, 11);
      px(ctx, 2, 4, "#78350f", 2, 12);
      px(ctx, 12, 4, "#78350f", 2, 12);
      px(ctx, 2, 3, "#9a5d32", 12, 2);
    } else if (name === "fence") {
      ctx.drawImage(getTile("grass"), 0, 0);
      px(ctx, 0, 6, "#854d0e", 16, 2);
      px(ctx, 0, 11, "#854d0e", 16, 2);
      px(ctx, 2, 4, "#a16207", 3, 11);
      px(ctx, 11, 4, "#a16207", 3, 11);
    } else if (name === "barricade") {
      ctx.drawImage(getTile("cobble"), 0, 0);
      px(ctx, 1, 5, "#78350f", 14, 8);
      px(ctx, 2, 2, "#94a3b8", 2, 6);
      px(ctx, 7, 1, "#cbd5e1", 2, 7);
      px(ctx, 12, 2, "#94a3b8", 2, 6);
    } else if (name === "rock") {
      ctx.drawImage(getTile("dirt"), 0, 0);
      px(ctx, 3, 5, "#64748b", 10, 8);
      px(ctx, 4, 4, "#94a3b8", 8, 6);
      px(ctx, 5, 5, "#cbd5e1", 3, 2);
    } else if (name === "grave") {
      ctx.drawImage(getTile("grass2"), 0, 0);
      px(ctx, 4, 3, "#64748b", 8, 10);
      px(ctx, 5, 2, "#94a3b8", 6, 9);
      px(ctx, 7, 4, "#334155", 2, 5);
      px(ctx, 6, 5, "#334155", 4, 1);
    } else if (name === "pillar") {
      ctx.drawImage(getTile("darkfloor"), 0, 0);
      px(ctx, 3, 1, "#475569", 10, 14);
      px(ctx, 4, 2, "#64748b", 8, 12);
      px(ctx, 5, 4, "#94a3b8", 2, 9);
    } else if (name === "fountain") {
      ctx.drawImage(getTile("cobble"), 0, 0);
      px(ctx, 2, 2, "#94a3b8", 12, 12);
      px(ctx, 3, 3, "#2563eb", 10, 10);
      px(ctx, 6, 6, "#cbd5e1", 4, 4);
      px(ctx, 7, 4 + (f % 2), "#93c5fd", 2, 3);
    } else if (name === "shrineNeutral" || name === "shrineGood" || name === "shrineEvil") {
      ctx.drawImage(getTile("grass"), 0, 0);
      const base = name === "shrineGood" ? "#eab308" : name === "shrineEvil" ? "#7f1d1d" : "#64748b";
      const glow = name === "shrineGood" ? "#fef08a" : name === "shrineEvil" ? "#ef4444" : "#cbd5e1";
      px(ctx, 3, 10, "#475569", 10, 5);
      px(ctx, 5, 3, base, 6, 8);
      px(ctx, 6, 4, glow, 4, 4);
    } else if (name === "waystone") {
      ctx.drawImage(getTile("cobble"), 0, 0);
      px(ctx, 4, 11, "#475569", 8, 4);
      px(ctx, 5, 3, "#334155", 6, 9);
      px(ctx, 7, 4, f % 2 === 0 ? "#38bdf8" : "#a5f3fc", 2, 5);
    } else if (name === "belltower") {
      ctx.drawImage(getTile("marshGrass"), 0, 0);
      px(ctx, 3, 2, "#475569", 10, 13);
      px(ctx, 5, 5, "#facc15", 6, 6);
      px(ctx, 7, 11, f % 2 === 0 ? "#fde047" : "#ca8a04", 2, 2);
    } else if (name === "beacon" || name === "beaconLit") {
      ctx.drawImage(getTile("snowGrass"), 0, 0);
      px(ctx, 3, 9, "#475569", 10, 6);
      px(ctx, 5, 6, "#78350f", 6, 4);
      if (name === "beaconLit") {
        px(ctx, 5, 2 + (f % 2), "#f97316", 6, 5);
        px(ctx, 7, 3 + (f % 2), "#fde047", 2, 3);
      }
    } else if (name === "altar") {
      ctx.drawImage(getTile("darkfloor"), 0, 0);
      px(ctx, 2, 5, "#475569", 12, 9);
      px(ctx, 3, 4, "#64748b", 10, 4);
      px(ctx, 6, 2, f % 2 === 0 ? "#a855f7" : "#38bdf8", 4, 4);
    } else if (name === "chest") {
      ctx.drawImage(getTile("dirt"), 0, 0);
      px(ctx, 3, 6, "#78350f", 10, 7);
      px(ctx, 3, 6, "#facc15", 10, 2);
      px(ctx, 7, 8, "#fef08a", 2, 2);
    } else if (name === "crate") {
      ctx.drawImage(getTile("dirt"), 0, 0);
      px(ctx, 3, 5, "#92400e", 10, 9);
      px(ctx, 4, 6, "#b45309", 8, 7);
      px(ctx, 3, 9, "#78350f", 10, 1);
    } else if (name === "herb") {
      ctx.drawImage(getTile("grass2"), 0, 0);
      px(ctx, 6, 9, "#15803d", 4, 4);
      px(ctx, 5, 5, f % 2 === 0 ? "#67e8f9" : "#e0f2fe", 6, 4);
      px(ctx, 7, 6, "#facc15", 2, 2);
    } else if (name === "wisp") {
      ctx.drawImage(getTile("marshGrass"), 0, 0);
      px(ctx, 5, 4 + (f % 2), "#c084fc", 6, 6);
      px(ctx, 7, 6 + (f % 2), "#f5d0fe", 2, 2);
    } else if (name === "sign") {
      ctx.drawImage(getTile("grass"), 0, 0);
      px(ctx, 7, 9, "#5c381f", 2, 6);
      px(ctx, 3, 4, "#a16207", 10, 6);
      px(ctx, 4, 5, "#d97706", 8, 4);
    } else if (name === "campfire") {
      ctx.drawImage(getTile("dirt"), 0, 0);
      px(ctx, 4, 11, "#5c381f", 8, 3);
      px(ctx, 6, 6 + (f % 2), "#f97316", 4, 5);
      px(ctx, 7, 7 + (f % 2), "#facc15", 2, 3);
    }

    cache.set(key, c);
    return c;
  }

  function drawHeroSprite(alignment, dir, frame) {
    const key = `hero:${alignment}:${dir}:${frame}`;
    if (cache.has(key)) return cache.get(key);

    const [c, ctx] = makeCanvas(TILE, TILE);
    const bob = frame === 1 ? -1 : 0;

    let hair = "#6b4423";
    let skin = "#f4c7a1";
    let tunic = "#2f855a";
    let trim = "#a37b45";
    let eyes = "#1e293b";

    if (alignment === "good") {
      hair = "#fde047";
      skin = "#fde2c4";
      tunic = "#2563eb";
      trim = "#facc15";
      eyes = "#1d4ed8";
    } else if (alignment === "evil") {
      hair = "#1f2937";
      skin = "#cbd5e1";
      tunic = "#450a0a";
      trim = "#dc2626";
      eyes = "#ef4444";
    }

    px(ctx, 4, 14, "rgba(0,0,0,0.45)", 8, 2);
    px(ctx, 5, frame === 1 ? 12 : 13, "#2d241e", 2, 2);
    px(ctx, 9, frame === 1 ? 13 : 12, "#2d241e", 2, 2);
    px(ctx, 4, 8 + bob, tunic, 8, 5);
    px(ctx, 4, 11 + bob, trim, 8, 1);
    px(ctx, 5, 3 + bob, skin, 6, 5);
    px(ctx, 4, 2 + bob, hair, 8, 2);

    if (dir === "up") {
      px(ctx, 4, 3 + bob, hair, 8, 5);
    } else {
      px(ctx, 4, 3 + bob, hair, 1, 3);
      px(ctx, 11, 3 + bob, hair, 1, 3);
      if (dir === "down") {
        px(ctx, 6, 5 + bob, eyes, 1, 1);
        px(ctx, 9, 5 + bob, eyes, 1, 1);
      } else if (dir === "left") {
        px(ctx, 5, 5 + bob, eyes, 1, 1);
      } else {
        px(ctx, 10, 5 + bob, eyes, 1, 1);
      }
    }

    if (alignment === "good") {
      px(ctx, 5, 0 + bob, "#fde047", 6, 1);
      px(ctx, 4, 1 + bob, "#facc15", 1, 1);
      px(ctx, 11, 1 + bob, "#facc15", 1, 1);
    } else if (alignment === "evil") {
      px(ctx, 4, 0 + bob, "#ef4444", 1, 2);
      px(ctx, 5, 1 + bob, "#b91c1c", 1, 1);
      px(ctx, 11, 0 + bob, "#ef4444", 1, 2);
      px(ctx, 10, 1 + bob, "#b91c1c", 1, 1);
    }

    cache.set(key, c);
    return c;
  }

  function drawEntitySprite(kind, frame = 0) {
    const key = `ent:${kind}:${frame}`;
    if (cache.has(key)) return cache.get(key);

    const [c, ctx] = makeCanvas(TILE, TILE);
    const bob = frame % 2 === 1 ? -1 : 0;

    if (kind === "wolf" || kind === "hound") {
      const fur = kind === "hound" ? "#b45309" : "#64748b";
      const ear = kind === "hound" ? "#78350f" : "#475569";
      px(ctx, 3, 13, "rgba(0,0,0,0.4)", 10, 2);
      px(ctx, 4, 8 + bob, fur, 8, 4);
      px(ctx, 10, 6 + bob, ear, 4, 4);
      px(ctx, 12, 7 + bob, kind === "hound" ? "#0f172a" : "#ef4444", 1, 1);
      px(ctx, 4, 12 + bob, "#334155", 2, 2);
      px(ctx, 10, 12 + bob, "#334155", 2, 2);
    } else if (kind === "golem") {
      px(ctx, 3, 14, "rgba(0,0,0,0.5)", 10, 2);
      px(ctx, 3, 3 + bob, "#475569", 10, 11);
      px(ctx, 4, 4 + bob, "#64748b", 8, 8);
      px(ctx, 5, 6 + bob, "#38bdf8", 2, 2);
      px(ctx, 9, 6 + bob, "#38bdf8", 2, 2);
    } else if (kind === "spider") {
      px(ctx, 4, 7 + bob, "#1e1b4b", 8, 5);
      px(ctx, 2, 6 + bob, "#312e81", 2, 6);
      px(ctx, 12, 6 + bob, "#312e81", 2, 6);
      px(ctx, 6, 9 + bob, "#ef4444", 1, 1);
      px(ctx, 9, 9 + bob, "#ef4444", 1, 1);
    } else if (kind === "shade" || kind === "malakor" || kind === "ghost") {
      const col = kind === "malakor" ? "#581c87" : kind === "ghost" ? "#67e8f9" : "#312e81";
      const eye = kind === "malakor" ? "#f43f5e" : kind === "ghost" ? "#ffffff" : "#38bdf8";
      px(ctx, 4, 14, "rgba(0,0,0,0.45)", 8, 2);
      px(ctx, 4, 4 + bob, col, 8, 9);
      px(ctx, 5, 2 + bob, kind === "ghost" ? "#0891b2" : "#1e1b4b", 6, 4);
      px(ctx, 6, 4 + bob, eye, 1, 1);
      px(ctx, 9, 4 + bob, eye, 1, 1);
      if (kind === "malakor") {
        px(ctx, 4, 0 + bob, "#facc15", 2, 2);
        px(ctx, 7, 0 + bob, "#facc15", 2, 2);
        px(ctx, 10, 0 + bob, "#facc15", 2, 2);
      }
    } else {
      const palettes = {
        villager: { hair: "#854d0e", shirt: "#65a30d", skin: "#f4c7a1" },
        mayor: { hair: "#cbd5e1", shirt: "#7c3aed", skin: "#f4c7a1", hat: "#eab308" },
        guildmaster: { hair: "#475569", shirt: "#1d4ed8", skin: "#e2b48f", hat: "#1e293b" },
        blacksmith: { hair: "#292524", shirt: "#9a3412", skin: "#d6a47e" },
        alchemist: { hair: "#a855f7", shirt: "#0f766e", skin: "#f4c7a1" },
        beggar: { hair: "#94a3b8", shirt: "#78716c", skin: "#d9b391" },
        merchant: { hair: "#b45309", shirt: "#be185d", skin: "#f4c7a1", hat: "#facc15" },
        miller: { hair: "#fde68a", shirt: "#d97706", skin: "#f4c7a1" },
        bandit: { hair: "#1f2937", shirt: "#991b1b", skin: "#e0b394", bandana: true },
        guard: { hair: "#475569", shirt: "#64748b", skin: "#f4c7a1", hat: "#94a3b8" },
        hermit: { hair: "#14532d", shirt: "#15803d", skin: "#e2b48f", hat: "#166534" },
        miner: { hair: "#78350f", shirt: "#b45309", skin: "#d6a47e", hat: "#facc15" },
        witch: { hair: "#4c1d95", shirt: "#581c87", skin: "#cbd5e1", hat: "#3b0764" },
        innkeeper: { hair: "#9a3412", shirt: "#be123c", skin: "#fde2c4" },
        caretaker: { hair: "#64748b", shirt: "#334155", skin: "#cbd5e1" },
        smuggler: { hair: "#1e293b", shirt: "#0369a1", skin: "#e2b48f", bandana: true },
        courier: { hair: "#92400e", shirt: "#0284c7", skin: "#f4c7a1" }
      };
      const p = palettes[kind] || palettes.villager;
      px(ctx, 4, 14, "rgba(0,0,0,0.4)", 8, 2);
      px(ctx, 5, 12, "#1e293b", 2, 2);
      px(ctx, 9, 12, "#1e293b", 2, 2);
      px(ctx, 4, 8 + bob, p.shirt, 8, 5);
      px(ctx, 5, 3 + bob, p.skin, 6, 5);
      px(ctx, 4, 2 + bob, p.hair, 8, 2);
      px(ctx, 6, 5 + bob, "#0f172a", 1, 1);
      px(ctx, 9, 5 + bob, "#0f172a", 1, 1);
      if (p.hat) px(ctx, 4, 1 + bob, p.hat, 8, 2);
      if (p.bandana) px(ctx, 5, 6 + bob, "#dc2626", 6, 2);
    }

    cache.set(key, c);
    return c;
  }

  function renderPortrait(targetCanvas, kind) {
    const ctx = targetCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    const sprite = kind.startsWith("hero:")
      ? drawHeroSprite(kind.split(":")[1], "down", 0)
      : drawEntitySprite(kind, 0);
    ctx.drawImage(sprite, 0, 0, TILE, TILE, 0, 0, targetCanvas.width, targetCanvas.height);
  }

  return {
    TILE,
    getTile,
    drawHeroSprite,
    drawEntitySprite,
    renderPortrait
  };
})();
