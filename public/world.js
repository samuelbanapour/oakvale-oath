// 6 Interconnected 80x70 Regions (33,600 tiles = 30x world expansion) & Reactive World State
window.World = (() => {
  const COLS = 80;
  const ROWS = 70;

  const MAPS = {
    village: {
      name: "Ashbrook Valley",
      subtitle: "Capital Square, Farms & Western Crypt",
      portals: [
        { x: 39, y: 0, to: "highlands", tx: 39, ty: 68 },
        { x: 40, y: 0, to: "highlands", tx: 40, ty: 68 },
        { x: 79, y: 34, to: "woods", tx: 1, ty: 34 },
        { x: 79, y: 35, to: "woods", tx: 1, ty: 35 },
        { x: 39, y: 69, to: "mill", tx: 39, ty: 1 },
        { x: 40, y: 69, to: "mill", tx: 40, ty: 1 }
      ]
    },
    highlands: {
      name: "Frostcrest Highlands",
      subtitle: "Collapsed Mine & Northern Signal Ridge",
      portals: [
        { x: 39, y: 69, to: "village", tx: 39, ty: 1 },
        { x: 40, y: 69, to: "village", tx: 40, ty: 1 },
        { x: 79, y: 34, to: "ruins", tx: 1, ty: 17 },
        { x: 79, y: 35, to: "ruins", tx: 1, ty: 18 }
      ]
    },
    woods: {
      name: "Whispering Woods",
      subtitle: "Twin-Moon Shrine, Wolf Den & Caravan Trail",
      portals: [
        { x: 0, y: 34, to: "village", tx: 78, ty: 34 },
        { x: 0, y: 35, to: "village", tx: 78, ty: 35 },
        { x: 79, y: 34, to: "ruins", tx: 1, ty: 34 },
        { x: 79, y: 35, to: "ruins", tx: 1, ty: 35 },
        { x: 39, y: 69, to: "marsh", tx: 39, ty: 1 },
        { x: 40, y: 69, to: "marsh", tx: 40, ty: 1 }
      ]
    },
    mill: {
      name: "Old Mill Crossing",
      subtitle: "Silver River, Grain Mill & Smuggler's Cove",
      portals: [
        { x: 39, y: 0, to: "village", tx: 39, ty: 68 },
        { x: 40, y: 0, to: "village", tx: 40, ty: 68 },
        { x: 79, y: 34, to: "marsh", tx: 1, ty: 34 },
        { x: 79, y: 35, to: "marsh", tx: 1, ty: 35 }
      ]
    },
    marsh: {
      name: "Sunken Fen",
      subtitle: "Bogwood Boardwalks, Witch Hut & Belltower",
      portals: [
        { x: 39, y: 0, to: "woods", tx: 39, ty: 68 },
        { x: 40, y: 0, to: "woods", tx: 40, ty: 68 },
        { x: 0, y: 34, to: "mill", tx: 78, ty: 34 },
        { x: 0, y: 35, to: "mill", tx: 78, ty: 35 }
      ]
    },
    ruins: {
      name: "Hollow Citadel",
      subtitle: "Outer Gatehouse & Moonlit Altar",
      portals: [
        { x: 0, y: 17, to: "highlands", tx: 78, ty: 34 },
        { x: 0, y: 18, to: "highlands", tx: 78, ty: 35 },
        { x: 0, y: 34, to: "woods", tx: 78, ty: 34 },
        { x: 0, y: 35, to: "woods", tx: 78, ty: 35 }
      ]
    }
  };

  const WAYSTONES = {
    village: { x: 42, y: 31, label: "Ashbrook Square" },
    highlands: { x: 38, y: 63, label: "Frostcrest Base" },
    woods: { x: 7, y: 32, label: "Whispering Trail" },
    mill: { x: 37, y: 26, label: "Silver Crossing" },
    marsh: { x: 7, y: 32, label: "Fen Pier" },
    ruins: { x: 7, y: 32, label: "Citadel Gate" }
  };

  const SAFE_SPOTS = {
    village: [
      { id: "safe_fountain", name: "Ashbrook Fountain", x: 39.5, y: 34.5, radius: 4.0, respawnX: 40.5, respawnY: 36.5 }
    ],
    highlands: [
      { id: "safe_highlands_ws", name: "Frostcrest Base Camp", x: 38.5, y: 63.5, radius: 3.5, respawnX: 39.5, respawnY: 64.5 },
      { id: "safe_ridge_fire", name: "Signal Ridge Campfire", x: 65.5, y: 14.5, radius: 3.5, respawnX: 64.5, respawnY: 15.5, campfire: true }
    ],
    woods: [
      { id: "safe_woods_ws", name: "Whispering Waystone", x: 7.5, y: 32.5, radius: 3.5, respawnX: 8.5, respawnY: 34.5 },
      { id: "safe_kael_hearth", name: "Ranger Kael's Hearth", x: 21.5, y: 56.5, radius: 3.5, respawnX: 20.5, respawnY: 56.5, campfire: true }
    ],
    mill: [
      { id: "safe_mill_ws", name: "Silver Crossing Sanctuary", x: 37.5, y: 26.5, radius: 3.5, respawnX: 38.5, respawnY: 27.5 }
    ],
    marsh: [
      { id: "safe_marsh_ws", name: "Fen Pier Waystone", x: 7.5, y: 32.5, radius: 3.5, respawnX: 8.5, respawnY: 34.5 },
      { id: "safe_morwen_hearth", name: "Morwen's Hearth", x: 29.5, y: 25.5, radius: 3.2, respawnX: 28.5, respawnY: 25.5, campfire: true }
    ],
    ruins: [
      { id: "safe_ruins_ws", name: "Citadel Gate Sanctuary", x: 7.5, y: 32.5, radius: 3.5, respawnX: 8.5, respawnY: 34.5 }
    ]
  };

  function getSafeSpots(mapId, state = { flags: {} }) {
    const base = SAFE_SPOTS[mapId] || [];
    if (mapId === "woods" && state.flags?.shrine === "good") {
      return [...base, { id: "safe_shrine_good", name: "Radiant Twin-Moon Shrine", x: 40.5, y: 13.5, radius: 3.5, respawnX: 40.5, respawnY: 14.5 }];
    }
    return base;
  }

  function findSafeSpotAt(mapId, x, y, state = { flags: {} }) {
    for (const s of getSafeSpots(mapId, state)) {
      if (Math.hypot(x - s.x, y - s.y) <= s.radius) return s;
    }
    return null;
  }

  const SOLID_TILES = new Set([
    "tree", "pineTree", "deadtree", "mountainWall", "wall", "roof", "roofBurned",
    "millWheel", "millBurned", "fence", "rock", "pillar", "water", "swampWater",
    "fountain", "shrineNeutral", "shrineGood", "shrineEvil", "altar", "chest",
    "sign", "campfire", "barricade", "door", "grave", "waystone", "belltower",
    "beacon", "beaconLit", "crate", "mineEntrance"
  ]);

  function hash(x, y, seed = 1) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function makeGrid(fill = "grass") {
    const g = new Array(ROWS);
    for (let y = 0; y < ROWS; y++) {
      g[y] = new Array(COLS).fill(fill);
    }
    return g;
  }

  function fillRect(g, x0, y0, w, h, tile) {
    for (let y = Math.max(0, y0); y < Math.min(ROWS, y0 + h); y++) {
      for (let x = Math.max(0, x0); x < Math.min(COLS, x0 + w); x++) {
        g[y][x] = tile;
      }
    }
  }

  function strokeBorder(g, borderTile) {
    for (let x = 0; x < COLS; x++) {
      g[0][x] = borderTile;
      g[ROWS - 1][x] = borderTile;
    }
    for (let y = 0; y < ROWS; y++) {
      g[y][0] = borderTile;
      g[y][COLS - 1] = borderTile;
    }
  }

  function stampHouse(g, x, y, w, h, roofTile = "roof", doorOffset = 1) {
    fillRect(g, x, y, w, Math.max(1, h - 1), roofTile);
    fillRect(g, x, y + h - 1, w, 1, "wall");
    g[y + h - 1][x + doorOffset] = "door";
  }

  function scatterProps(g, seed, prob, tile, allowedBase) {
    for (let y = 2; y < ROWS - 2; y++) {
      for (let x = 2; x < COLS - 2; x++) {
        if (g[y][x] === allowedBase && hash(x, y, seed) < prob) {
          g[y][x] = tile;
        }
      }
    }
  }

  function buildGrids() {
    const grids = {};

    // 1. VILLAGE (Ashbrook Valley)
    {
      const g = makeGrid("grass");
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const r = hash(x, y, 11);
          if (r > 0.72) g[y][x] = "grass2";
          else if (r > 0.94) g[y][x] = "flower";
        }
      }
      strokeBorder(g, "tree");
      scatterProps(g, 19, 0.09, "tree", "grass");
      scatterProps(g, 23, 0.04, "flower", "grass2");

      // Main Roads N-S and W-E
      fillRect(g, 38, 0, 4, ROWS, "dirt");
      fillRect(g, 12, 33, 68, 4, "dirt");

      // Central Ashbrook Square
      fillRect(g, 30, 27, 21, 16, "cobble");
      fillRect(g, 39, 34, 2, 2, "fountain");
      g[31][42] = "waystone";
      g[39][39] = "sign";
      stampHouse(g, 31, 28, 5, 3); // Mayor's Hall
      stampHouse(g, 45, 28, 5, 3); // Guildhall
      stampHouse(g, 46, 36, 4, 3); // Mara's Forge
      stampHouse(g, 41, 36, 4, 3); // Corin's Apothecary
      stampHouse(g, 30, 36, 5, 3); // Tavern

      // Western Graveyard & Crypt
      fillRect(g, 8, 25, 14, 18, "grass2");
      fillRect(g, 8, 25, 14, 1, "fence");
      fillRect(g, 8, 42, 14, 1, "fence");
      for (let gx = 10; gx <= 16; gx += 3) {
        g[28][gx] = "grave";
        g[38][gx] = "grave";
      }
      g[27][10] = "chest";

      // Eastern Orchard & Farms
      fillRect(g, 56, 16, 16, 12, "grass");
      fillRect(g, 56, 16, 16, 1, "fence");
      fillRect(g, 56, 27, 16, 1, "fence");
      stampHouse(g, 60, 19, 4, 3);
      g[18][68] = "chest";

      // South-East Meadow
      fillRect(g, 54, 46, 16, 14, "flower");
      g[55][65] = "chest";

      // Clear roads around exits
      fillRect(g, 38, 0, 4, 6, "dirt");
      fillRect(g, 38, 64, 4, 6, "dirt");
      fillRect(g, 73, 33, 7, 4, "dirt");
      grids.village = g;
    }

    // 2. HIGHLANDS (Frostcrest Highlands)
    {
      const g = makeGrid("snowGrass");
      strokeBorder(g, "mountainWall");
      scatterProps(g, 31, 0.14, "pineTree", "snowGrass");
      scatterProps(g, 37, 0.05, "rock", "snowGrass");

      // Roads: South entrance up to Quarry & Signal Ridge & East exit to Ruins
      fillRect(g, 38, 34, 4, 36, "dirt");
      fillRect(g, 20, 34, 60, 3, "dirt");
      fillRect(g, 22, 22, 4, 15, "dirt");
      fillRect(g, 42, 16, 20, 3, "dirt");
      fillRect(g, 40, 16, 3, 20, "dirt");

      // Waystone
      g[63][38] = "waystone";

      // Collapsed Mine & Quarry
      fillRect(g, 14, 18, 16, 14, "dirt");
      fillRect(g, 16, 18, 12, 3, "mountainWall");
      g[20][23] = "mineEntrance";
      g[21][16] = "chest";

      // Signal Ridge & Beacon
      fillRect(g, 56, 12, 12, 10, "snowGrass");
      g[16][62] = "beacon";
      g[14][65] = "campfire";

      // Treasure groves
      fillRect(g, 10, 54, 6, 6, "snowGrass");
      g[56][12] = "chest";
      fillRect(g, 64, 52, 8, 8, "snowGrass");
      g[56][68] = "chest";
      grids.highlands = g;
    }

    // 3. WOODS (Whispering Woods)
    {
      const g = makeGrid("grass");
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (hash(x, y, 41) > 0.7) g[y][x] = "grass2";
        }
      }
      strokeBorder(g, "tree");
      scatterProps(g, 43, 0.22, "tree", "grass");
      scatterProps(g, 47, 0.06, "flower", "grass2");

      // Forest Trails
      fillRect(g, 0, 33, COLS, 4, "dirt");
      fillRect(g, 38, 14, 4, 56, "dirt");
      fillRect(g, 18, 35, 3, 22, "dirt");
      fillRect(g, 54, 35, 3, 14, "dirt");
      fillRect(g, 41, 19, 26, 3, "dirt");

      // Waystone
      g[32][7] = "waystone";

      // Twin-Moon Shrine Glade (North)
      fillRect(g, 35, 9, 11, 9, "flower");
      g[13][40] = "shrineNeutral";

      // Lyra's Caravan Clearing (South-East)
      fillRect(g, 52, 42, 12, 10, "dirt");
      g[46][60] = "campfire";

      // Hermit's Glade (South-West)
      fillRect(g, 13, 50, 12, 10, "grass2");
      stampHouse(g, 15, 51, 4, 3);
      g[56][21] = "campfire";

      // Wolf Den (North-East)
      fillRect(g, 60, 14, 14, 11, "dirt");
      g[16][63] = "rock";

      // Side-quest Moonpetal Herbs (3 locations)
      fillRect(g, 20, 14, 5, 5, "grass2");
      g[16][22] = "herb";
      fillRect(g, 50, 22, 5, 5, "grass2");
      g[24][52] = "herb";
      fillRect(g, 44, 56, 5, 5, "grass2");
      g[58][46] = "herb";

      // Chests
      fillRect(g, 8, 8, 5, 5, "dirt");
      g[10][10] = "chest";
      fillRect(g, 66, 56, 6, 6, "dirt");
      g[59][69] = "chest";
      grids.woods = g;
    }

    // 4. MILL (Old Mill Crossing)
    {
      const g = makeGrid("grass");
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (hash(x, y, 53) > 0.72) g[y][x] = "grass2";
        }
      }
      strokeBorder(g, "tree");
      scatterProps(g, 59, 0.12, "tree", "grass");

      // Silver River across middle
      fillRect(g, 1, 30, COLS - 2, 4, "water");
      // Main Bridge & East Footbridge
      fillRect(g, 37, 30, 6, 4, "bridge");
      fillRect(g, 63, 30, 4, 4, "bridge");

      // Roads
      fillRect(g, 38, 0, 4, 58, "dirt");
      fillRect(g, 20, 42, 32, 3, "dirt");
      fillRect(g, 41, 33, 39, 4, "dirt");
      fillRect(g, 18, 44, 3, 18, "dirt");

      // Waystone
      g[26][37] = "waystone";

      // The Old Mill (South-West of bridge)
      fillRect(g, 21, 39, 9, 9, "grass");
      fillRect(g, 22, 40, 4, 2, "roof");
      fillRect(g, 22, 42, 4, 1, "wall");
      g[41][23] = "millWheel";
      g[42][24] = "door";

      // Bandit Camp (East of Mill road)
      fillRect(g, 44, 39, 10, 8, "dirt");
      g[41][48] = "campfire";

      // Smuggler's Cove & Pier (South)
      fillRect(g, 56, 54, 16, 11, "water");
      fillRect(g, 54, 56, 12, 3, "bridge");
      g[57][65] = "crate";

      // Chests
      fillRect(g, 8, 10, 5, 5, "dirt");
      g[12][10] = "chest";
      fillRect(g, 68, 12, 5, 5, "dirt");
      g[14][70] = "chest";
      grids.mill = g;
    }

    // 5. MARSH (Sunken Fen)
    {
      const g = makeGrid("marshGrass");
      strokeBorder(g, "tree");
      for (let y = 2; y < ROWS - 2; y++) {
        for (let x = 2; x < COLS - 2; x++) {
          const r = hash(x, y, 67);
          if (r < 0.28) g[y][x] = "swampWater";
          else if (r > 0.90) g[y][x] = "deadtree";
        }
      }

      // Main Boardwalks & Roads
      fillRect(g, 38, 0, 4, 56, "boardwalk");
      fillRect(g, 0, 33, 66, 4, "boardwalk");
      fillRect(g, 24, 24, 4, 12, "boardwalk");
      fillRect(g, 54, 36, 4, 16, "boardwalk");

      // Waystone
      g[32][7] = "waystone";

      // Morwen's Witch Hut
      fillRect(g, 22, 19, 10, 9, "marshGrass");
      stampHouse(g, 24, 20, 5, 3);
      g[25][29] = "campfire";

      // Sunken Belltower
      fillRect(g, 52, 46, 9, 8, "marshGrass");
      g[49][56] = "belltower";

      // 3 Wisp Essences on solid marsh islands
      fillRect(g, 16, 50, 5, 5, "marshGrass");
      fillRect(g, 18, 36, 2, 15, "boardwalk");
      g[52][18] = "wisp";

      fillRect(g, 44, 20, 5, 5, "marshGrass");
      fillRect(g, 41, 22, 5, 2, "boardwalk");
      g[22][46] = "wisp";

      fillRect(g, 62, 28, 5, 5, "marshGrass");
      g[30][64] = "wisp";

      // Chests
      fillRect(g, 10, 58, 5, 5, "marshGrass");
      fillRect(g, 12, 36, 2, 23, "boardwalk");
      g[60][12] = "chest";

      fillRect(g, 66, 10, 5, 5, "marshGrass");
      fillRect(g, 41, 12, 26, 2, "boardwalk");
      g[12][68] = "chest";
      grids.marsh = g;
    }

    // 6. RUINS (Hollow Citadel)
    {
      const g = makeGrid("darkfloor");
      strokeBorder(g, "mountainWall");
      scatterProps(g, 79, 0.08, "deadtree", "darkfloor");

      // Entry Roads from Highlands (y=17..18) & Woods (y=34..35)
      fillRect(g, 0, 16, 22, 4, "dirt");
      fillRect(g, 0, 33, 66, 4, "dirt");
      fillRect(g, 18, 16, 4, 20, "dirt");

      // Waystone
      g[32][7] = "waystone";

      // Ruined Pillar Halls
      for (let px = 28; px <= 48; px += 6) {
        g[24][px] = "pillar";
        g[44][px] = "pillar";
        g[28][px] = "campfire";
      }

      // Moonlit Altar Sanctum (East)
      fillRect(g, 54, 24, 18, 22, "darkfloor");
      fillRect(g, 54, 24, 18, 2, "pillar");
      fillRect(g, 54, 44, 18, 2, "pillar");
      g[34][66] = "altar";

      // Side Vault Chests
      fillRect(g, 22, 10, 6, 6, "darkfloor");
      g[12][24] = "chest";
      fillRect(g, 22, 56, 6, 6, "darkfloor");
      g[58][24] = "chest";
      grids.ruins = g;
    }

    return grids;
  }

  const GRIDS = buildGrids();

  function getTileAt(mapId, tx, ty, flags = {}) {
    const g = GRIDS[mapId];
    if (!g || ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return "tree";
    let tile = g[ty][tx];

    // Reactive world state transformations
    if (mapId === "woods" && tile === "shrineNeutral") {
      if (flags.shrine === "good") tile = "shrineGood";
      else if (flags.shrine === "evil") tile = "shrineEvil";
    }
    if (mapId === "mill" && flags.millOutcome === "burned") {
      if (tile === "roof") tile = "roofBurned";
      if (tile === "millWheel") tile = "millBurned";
    }
    if (mapId === "highlands" && tile === "beacon" && flags.sq_beacon === "lit") {
      tile = "beaconLit";
    }
    if (mapId === "village" && flags.aldousSecret === "fortified") {
      if ((tx === 52 && (ty === 32 || ty === 37)) || (tx === 37 && ty === 45) || (tx === 42 && ty === 45)) {
        tile = "barricade";
      }
    }
    if (tile === "chest" && flags[`chest_${mapId}_${tx}_${ty}`]) {
      tile = "dirt";
    }
    if (tile === "herb" && flags[`herb_${tx}_${ty}`]) {
      tile = "grass2";
    }
    if (tile === "wisp" && flags[`wisp_${tx}_${ty}`]) {
      tile = "marshGrass";
    }
    if (tile === "crate" && flags.sq_crateTaken) {
      tile = "bridge";
    }
    return tile;
  }

  function isSolid(mapId, tx, ty, flags = {}) {
    return SOLID_TILES.has(getTileAt(mapId, tx, ty, flags));
  }

  function getPortalAt(mapId, tx, ty) {
    const map = MAPS[mapId];
    if (!map) return null;
    return map.portals.find((p) => p.x === tx && p.y === ty) || null;
  }

  function getDynamicNPCs(mapId, state) {
    const f = state.flags;
    const list = [];

    if (mapId === "village") {
      list.push(
        { id: "aldous", name: "Mayor Aldous", role: "Town Mayor", sprite: "mayor", x: 33.5, y: 31.4, talkId: "aldous" },
        { id: "vance", name: "Guildmaster Vance", role: "Hero's Guild Envoy", sprite: "guildmaster", x: 47.5, y: 31.4, talkId: "vance" },
        { id: "mara", name: "Mara the Smith", role: "Master Blacksmith", sprite: "blacksmith", x: 47.5, y: 39.4, talkId: "mara" },
        { id: "corin", name: "Corin the Alchemist", role: "Potion Brewer", sprite: "alchemist", x: 42.5, y: 39.4, talkId: "corin" },
        { id: "maeve", name: "Innkeeper Maeve", role: "Ashbrook Tavern", sprite: "innkeeper", x: 32.5, y: 39.4, talkId: "maeve" },
        { id: "barnaby", name: "Old Barnaby", role: f.barnaby === "helped" ? "Grateful Elder" : "Town Beggar", sprite: "beggar", x: 35.5, y: 41.4, talkId: "barnaby" },
        { id: "villager", name: "Townsfolk", role: "Ashbrook Citizen", sprite: "villager", x: 37.5, y: 35.5, talkId: "villager" },
        { id: "bram", name: "Caretaker Bram", role: "Graveyard Keeper", sprite: "caretaker", x: 19.5, y: 34.5, talkId: "bram" }
      );
      if (f.lyra === "saved") {
        list.push({ id: "lyra", name: "Merchant Lyra", role: "Relic Peddler", sprite: "merchant", x: 41.5, y: 33.5, talkId: "lyra_town" });
      }
      if (f.aldousSecret === "fortified") {
        list.push({ id: "guard", name: "Captain Brann", role: "Fortified Watch", sprite: "guard", x: 40.5, y: 44.2, talkId: "guard" });
      }
    } else if (mapId === "highlands") {
      list.push(
        { id: "dain", name: "Foreman Dain", role: "Quarry Master", sprite: "miner", x: 23.5, y: 24.5, talkId: "dain" },
        { id: "elara", name: "Scout Elara", role: "Ridge Watcher", sprite: "guard", x: 59.5, y: 19.5, talkId: "elara" }
      );
    } else if (mapId === "woods") {
      if (!f.lyra) {
        list.push({ id: "lyra_woods", name: "Merchant Lyra", role: "Trapped Peddler", sprite: "merchant", x: 56.5, y: 45.5, talkId: "lyra_woods" });
      }
      list.push({ id: "kael", name: "Ranger Kael", role: "Forest Hermit", sprite: "hermit", x: 17.5, y: 55.5, talkId: "kael" });
      if (!f.sq_houndDone) {
        list.push({ id: "hound", name: "Injured Hound", role: "Kael's Companion", sprite: "hound", x: 67.5, y: 19.5, talkId: "hound" });
      }
    } else if (mapId === "mill") {
      if (f.millOutcome !== "burned") {
        list.push({ id: "thomas", name: "Miller Thomas", role: "Grain Miller", sprite: "miller", x: 25.5, y: 44.5, talkId: "thomas" });
      }
      if (!f.millOutcome || f.millOutcome === "truce" || f.millOutcome === "burned") {
        list.push({ id: "garrick", name: "Captain Garrick", role: f.millOutcome === "truce" ? "Bridge Watch" : "Bandit Leader", sprite: "bandit", x: 45.5, y: 42.5, talkId: "garrick" });
      }
      list.push({ id: "pip", name: "Smuggler Pip", role: "River Broker", sprite: "smuggler", x: 20.5, y: 58.5, talkId: "pip" });
    } else if (mapId === "marsh") {
      list.push({ id: "morwen", name: "Morwen", role: "Bog-Witch", sprite: "witch", x: 26.5, y: 24.5, talkId: "morwen" });
    } else if (mapId === "ruins") {
      list.push({ id: "courier", name: "Scout Tomas", role: "Wounded Courier", sprite: "courier", x: 14.5, y: 34.5, talkId: "courier" });
      if (!f.endingReached) {
        list.push({ id: "malakor", name: "Malakor", role: "Hollow Warden", sprite: "malakor", x: 63.5, y: 34.5, talkId: "malakor", boss: true });
      }
      if (f.aldousSecret === "fortified") {
        list.push({ id: "ally_guard", name: "Ashbrook Watch", role: "Sworn Ally", sprite: "guard", x: 52.5, y: 31.5, talkId: "ally_ruins" });
      }
      if (f.millOutcome === "truce" || f.millOutcome === "burned") {
        list.push({ id: "ally_raider", name: "Garrick's Raider", role: "Blade for Hire", sprite: "bandit", x: 52.5, y: 37.5, talkId: "ally_ruins" });
      }
    }

    return list;
  }

  function getInteractiveObjects(mapId, state) {
    const f = state.flags;
    const objs = [];
    const ws = WAYSTONES[mapId];
    if (ws) {
      objs.push({ id: `ws_${mapId}`, x: ws.x + 0.5, y: ws.y + 0.5, label: `${ws.label} Waystone`, talkId: "waystone" });
    }
    for (const s of getSafeSpots(mapId, state)) {
      if (s.campfire) {
        objs.push({ id: s.id, x: s.x, y: s.y, label: `${s.name} (Safe Spot)`, talkId: "campfire_rest", safeName: s.name });
      }
    }

    if (mapId === "village") {
      objs.push(
        { id: "sign_village", x: 39.5, y: 39.5, label: "Notice Board", talkId: "sign_village" },
        { id: "fountain", x: 39.5, y: 34.5, label: "Ashbrook Fountain", talkId: "fountain" }
      );
    } else if (mapId === "woods") {
      objs.push({ id: "shrine", x: 40.5, y: 13.5, label: "Shrine of Twin Moons", talkId: "shrine" });
      [[22, 16], [52, 24], [46, 58]].forEach(([hx, hy]) => {
        if (!f[`herb_${hx}_${hy}`]) {
          objs.push({ id: `herb_${hx}_${hy}`, x: hx + 0.5, y: hy + 0.5, label: "Moonpetal Herb", talkId: "pickup_herb", hx, hy });
        }
      });
    } else if (mapId === "highlands") {
      objs.push({ id: "beacon", x: 62.5, y: 16.5, label: "Signal Beacon", talkId: "beacon" });
      objs.push({ id: "mine", x: 23.5, y: 20.5, label: "Collapsed Mine", talkId: "mine" });
    } else if (mapId === "mill") {
      if (!f.sq_crateTaken) {
        objs.push({ id: "smuggler_crate", x: 65.5, y: 57.5, label: "Sunken Cargo Crate", talkId: "pickup_crate" });
      }
    } else if (mapId === "marsh") {
      objs.push({ id: "belltower", x: 56.5, y: 49.5, label: "Sunken Belltower", talkId: "belltower" });
      [[18, 52], [46, 22], [64, 30]].forEach(([wx, wy]) => {
        if (!f[`wisp_${wx}_${wy}`]) {
          objs.push({ id: `wisp_${wx}_${wy}`, x: wx + 0.5, y: wy + 0.5, label: "Wisp Essence", talkId: "pickup_wisp", wx, wy });
        }
      });
    } else if (mapId === "ruins") {
      objs.push({ id: "moon_altar", x: 66.5, y: 34.5, label: "Moonlit Altar", talkId: "malakor" });
    }

    // Scan for unopened chests on this map
    const g = GRIDS[mapId];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (g[y][x] === "chest" && !f[`chest_${mapId}_${x}_${y}`]) {
          objs.push({ id: `chest_${mapId}_${x}_${y}`, x: x + 0.5, y: y + 0.5, label: "Treasure Chest", talkId: "open_chest", cx: x, cy: y });
        }
      }
    }

    return objs;
  }

  function createZoneEnemies(mapId, state) {
    const f = state.flags;
    const enemies = [];
    if (mapId === "village") {
      if (f.sq_crypt === "active") {
        enemies.push(
          { id: "crypt_g1", name: "Risen Shade", sprite: "ghost", x: 11.5, y: 32.5, hp: 38, maxHp: 38, atk: 7, speed: 1.9, aggroDist: 6.0, rewardGold: 12 },
          { id: "crypt_g2", name: "Crypt Wraith", sprite: "ghost", x: 15.5, y: 34.5, hp: 44, maxHp: 44, atk: 8, speed: 2.0, aggroDist: 6.0, rewardGold: 15 }
        );
      }
    } else if (mapId === "woods") {
      if (!f.woodsCleared) {
        enemies.push(
          { id: "wolf1", name: "Dire Wolf", sprite: "wolf", x: 54.5, y: 43.5, hp: 35, maxHp: 35, atk: 7, speed: 2.1, aggroDist: 5.5, rewardGold: 9 },
          { id: "wolf2", name: "Timber Wolf", sprite: "wolf", x: 58.5, y: 47.5, hp: 32, maxHp: 32, atk: 6, speed: 2.0, aggroDist: 5.5, rewardGold: 9 },
          { id: "wolf3", name: "Den Alpha", sprite: "wolf", x: 64.5, y: 18.5, hp: 48, maxHp: 48, atk: 9, speed: 2.2, aggroDist: 6.0, rewardGold: 16 }
        );
      }
    } else if (mapId === "highlands") {
      if (!f.highlandsCleared) {
        enemies.push(
          { id: "golem1", name: "Quarry Golem", sprite: "golem", x: 20.5, y: 27.5, hp: 65, maxHp: 65, atk: 10, speed: 1.5, aggroDist: 5.5, rewardGold: 22 },
          { id: "hwolf1", name: "Frost Wolf", sprite: "wolf", x: 48.5, y: 17.5, hp: 40, maxHp: 40, atk: 8, speed: 2.2, aggroDist: 5.5, rewardGold: 12 }
        );
      }
    } else if (mapId === "mill") {
      if (f.millBattleActive) {
        enemies.push(
          { id: "raider1", name: "Garrick's Thug", sprite: "bandit", x: 43.5, y: 41.5, hp: 44, maxHp: 44, atk: 8, speed: 1.9, aggroDist: 7.0, rewardGold: 15 },
          { id: "raider2", name: "Mill Cutthroat", sprite: "bandit", x: 47.5, y: 43.5, hp: 50, maxHp: 50, atk: 9, speed: 2.0, aggroDist: 7.0, rewardGold: 20 }
        );
      }
    } else if (mapId === "marsh") {
      if (!f.marshCleared) {
        enemies.push(
          { id: "spider1", name: "Bog Spider", sprite: "spider", x: 32.5, y: 34.5, hp: 42, maxHp: 42, atk: 8, speed: 2.1, aggroDist: 5.5, rewardGold: 12 },
          { id: "mshade1", name: "Fen Shade", sprite: "shade", x: 55.5, y: 42.5, hp: 46, maxHp: 46, atk: 9, speed: 1.9, aggroDist: 5.5, rewardGold: 14 }
        );
      }
    } else if (mapId === "ruins") {
      if (f.malakorBattleActive && !f.endingReached) {
        const shadeCount = f.sq_beacon === "lit" ? 1 : 2;
        enemies.push({ id: "shade1", name: "Hollow Shade", sprite: "shade", x: 58.5, y: 31.5, hp: 45, maxHp: 45, atk: 9, speed: 2.0, aggroDist: 8.0, rewardGold: 15 });
        if (shadeCount === 2) {
          enemies.push({ id: "shade2", name: "Citadel Shade", sprite: "shade", x: 58.5, y: 38.5, hp: 45, maxHp: 45, atk: 9, speed: 2.0, aggroDist: 8.0, rewardGold: 15 });
        }
        enemies.push({ id: "boss_malakor", name: "Malakor", sprite: "malakor", x: 62.5, y: 34.5, hp: 130, maxHp: 130, atk: 12, speed: 2.2, aggroDist: 10.0, rewardGold: 60, isBoss: true });
      }
    }
    return enemies;
  }

  return {
    COLS,
    ROWS,
    MAPS,
    WAYSTONES,
    SAFE_SPOTS,
    getSafeSpots,
    findSafeSpotAt,
    getTileAt,
    isSolid,
    getPortalAt,
    getDynamicNPCs,
    getInteractiveObjects,
    createZoneEnemies
  };
})();
