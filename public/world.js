// 4 Interconnected 20x14 Pixel Maps & Reactive World State
window.World = (() => {
  const COLS = 20;
  const ROWS = 14;

  // Legend:
  // . = grass, , = grass2, f = flower, c = cobble, d = dirt, w = water, b = bridge
  // T = tree, t = deadtree, W = wall, R = roof, D = door, F = fence, r = rock
  // P = pillar, O = fountain, S = shrine, A = altar, C = chest, ! = sign, k = campfire
  // M = millWheel, X = darkfloor
  const MAPS = {
    village: {
      name: "Ashbrook Square",
      subtitle: "Heart of the borderlands",
      rows: [
        "TTTWWWRRWWTTTTWWRRWT",
        "TTTWWWRRWWTTTTWWRRWT",
        "TT.WDWWWW....TTWDW.T",
        "T..cccccc....cccccc.",
        "T..cccccc.OO.cccccc.",
        "T..cccdddccccdddccc.",
        "T..ccddddddddddddddd",
        "T..ccddddddddddddddd",
        "T..cccccc.ff.cccccc.",
        "T.,cccccc!dd.cccccc.",
        "TT.ff..cdddddc..ff.T",
        "TTT.F..ccdddcc..F.TT",
        "TTTTTT..cdddcc.TTTTT",
        "TTTTTTTT.ddd.TTTTTTT"
      ],
      portals: [
        { x: 19, y: 6, to: "woods", tx: 1, ty: 6 },
        { x: 19, y: 7, to: "woods", tx: 1, ty: 7 },
        { x: 9, y: 13, to: "mill", tx: 9, ty: 1 },
        { x: 10, y: 13, to: "mill", tx: 10, ty: 1 },
        { x: 11, y: 13, to: "mill", tx: 10, ty: 1 }
      ]
    },
    woods: {
      name: "Whispering Woods",
      subtitle: "Wild paths & the Twin-Moon Shrine",
      rows: [
        "TTTTTTTTTTTTTTTTTTTT",
        "TC.T,,,..S..,,TTTTTT",
        "T..TT..ddddd..TT...T",
        "T..ff..ddddd..T..f.T",
        "TT.....ddddd.....TTT",
        "TTT.ddddddddddd..TTT",
        "dddddddddddddddddddd",
        "dddddddddddddddddddd",
        "TTT..ddd...ddd...TTT",
        "TT...ddd.T.dddd...TT",
        "T..f.ddd.T.ddddd..fT",
        "T....ddd...dddddk..T",
        "TT..ff..TTT..ff...TT",
        "TTTTTTTTTTTTTTTTTTTT"
      ],
      portals: [
        { x: 0, y: 6, to: "village", tx: 18, ty: 6 },
        { x: 0, y: 7, to: "village", tx: 18, ty: 7 },
        { x: 19, y: 6, to: "ruins", tx: 1, ty: 6 },
        { x: 19, y: 7, to: "ruins", tx: 1, ty: 7 }
      ]
    },
    mill: {
      name: "Old Mill Crossing",
      subtitle: "River crossing & grain mill",
      rows: [
        "TTTTTTTT.ddd.TTTTTTT",
        "TT..,....ddd....,TTT",
        "T..ff....ddd...ff..T",
        "T........ddd.......T",
        "TT...F...ddd...F..TT",
        "T........ddd.......T",
        "wwwwwwwwwbbbwwwwwwww",
        "wwwwwwwwwbbbwwwwwwww",
        "T........ddd.......T",
        "T.RRR....ddd...k...T",
        "T.WMW....ddddddd...T",
        "T.WDW....ddd.......T",
        "TT...,...ff....,..TT",
        "TTTTTTTTTTTTTTTTTTTT"
      ],
      portals: [
        { x: 9, y: 0, to: "village", tx: 9, ty: 12 },
        { x: 10, y: 0, to: "village", tx: 10, ty: 12 },
        { x: 11, y: 0, to: "village", tx: 10, ty: 12 }
      ]
    },
    ruins: {
      name: "Hollow Ruins",
      subtitle: "The Moonlit Altar",
      rows: [
        "TTTTTTTTTTTTTTTTTTTT",
        "TtXXXXPXXXXXXPXXXXtT",
        "TXXXXXXkXXXXkXXXXXXT",
        "TtXXXPXXXXXXXXPXXXtT",
        "TXXXXXXXXXXXXXXXXXXT",
        "TXXXXXXXXXXXXXXXXXXT",
        "ddddddXXXXXXXXAXXXXT",
        "ddddddXXXXXXXXXXXXXT",
        "TXXXXXXXXXXXXXXXXXXT",
        "TtXXXPXXXXXXXXPXXXtT",
        "TXXXXXXkXXXXkXXXXXXT",
        "TtXXXXPXXXXXXPXXXXtT",
        "TXXXXXXXXXXXXXXXXXXT",
        "TTTTTTTTTTTTTTTTTTTT"
      ],
      portals: [
        { x: 0, y: 6, to: "woods", tx: 18, ty: 6 },
        { x: 0, y: 7, to: "woods", tx: 18, ty: 7 }
      ]
    }
  };

  const CHAR_TO_TILE = {
    ".": "grass",
    ",": "grass2",
    "f": "flower",
    "c": "cobble",
    "d": "dirt",
    "w": "water",
    "b": "bridge",
    "T": "tree",
    "t": "deadtree",
    "W": "wall",
    "R": "roof",
    "D": "door",
    "F": "fence",
    "r": "rock",
    "P": "pillar",
    "O": "fountain",
    "S": "shrineNeutral",
    "A": "altar",
    "C": "chest",
    "!": "sign",
    "k": "campfire",
    "M": "millWheel",
    "X": "darkfloor"
  };

  const SOLID_TILES = new Set([
    "tree", "deadtree", "wall", "roof", "roofBurned", "millWheel", "millBurned",
    "fence", "rock", "pillar", "water", "fountain", "shrineNeutral",
    "shrineGood", "shrineEvil", "altar", "chest", "sign", "campfire", "barricade", "door"
  ]);

  function getTileAt(mapId, tx, ty, flags = {}) {
    const map = MAPS[mapId];
    if (!map || ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return "tree";
    const ch = map.rows[ty][tx];
    let tile = CHAR_TO_TILE[ch] || "grass";

    // Reactive world state tile transformations!
    if (mapId === "woods" && tile === "shrineNeutral") {
      if (flags.shrine === "good") tile = "shrineGood";
      else if (flags.shrine === "evil") tile = "shrineEvil";
    }
    if (mapId === "mill") {
      if (flags.millOutcome === "burned") {
        if (tile === "roof") tile = "roofBurned";
        if (tile === "millWheel") tile = "millBurned";
      }
    }
    if (mapId === "village" && flags.aldousSecret === "fortified") {
      // Aldous built defensive barricades at the town entrances
      if ((tx === 16 && (ty === 5 || ty === 8)) || (tx === 8 && ty === 12) || (tx === 12 && ty === 12)) {
        tile = "barricade";
      }
    }
    if (mapId === "woods" && tile === "chest" && flags.woodsChestOpened) {
      tile = "dirt";
    }
    return tile;
  }

  function isSolid(mapId, tx, ty, flags = {}) {
    const tile = getTileAt(mapId, tx, ty, flags);
    return SOLID_TILES.has(tile);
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
        { id: "aldous", name: "Mayor Aldous", role: "Town Mayor", sprite: "mayor", x: 4.5, y: 3.3, talkId: "aldous" },
        { id: "vance", name: "Guildmaster Vance", role: "Hero's Guild Envoy", sprite: "guildmaster", x: 15.5, y: 3.3, talkId: "vance" },
        { id: "mara", name: "Mara the Smith", role: "Master Blacksmith", sprite: "blacksmith", x: 16.5, y: 9.2, talkId: "mara" },
        { id: "corin", name: "Corin the Alchemist", role: "Potion Brewer", sprite: "alchemist", x: 13.5, y: 9.2, talkId: "corin" },
        { id: "barnaby", name: "Old Barnaby", role: f.barnaby === "helped" ? "Grateful Elder" : "Town Beggar", sprite: "beggar", x: 6.5, y: 10.2, talkId: "barnaby" },
        { id: "villager", name: "Townsfolk", role: "Ashbrook Citizen", sprite: "villager", x: 8.5, y: 5.5, talkId: "villager" }
      );
      if (f.lyra === "saved") {
        list.push({ id: "lyra", name: "Merchant Lyra", role: "Relic Peddler", sprite: "merchant", x: 12.5, y: 5.2, talkId: "lyra_town" });
      }
      if (f.aldousSecret === "fortified") {
        list.push({ id: "guard", name: "Captain Brann", role: "Fortified Watch", sprite: "guard", x: 10.5, y: 11.2, talkId: "guard" });
      }
    } else if (mapId === "woods") {
      if (!f.lyra) {
        list.push({ id: "lyra_woods", name: "Merchant Lyra", role: "Trapped Peddler", sprite: "merchant", x: 14.5, y: 10.2, talkId: "lyra_woods" });
      }
      // Shrine interaction is handled via getInteractiveObjects("woods")
    } else if (mapId === "mill") {
      if (f.millOutcome !== "burned") {
        list.push({ id: "thomas", name: "Miller Thomas", role: "Grain Miller", sprite: "miller", x: 3.5, y: 12.2, talkId: "thomas" });
      }
      if (!f.millOutcome || f.millOutcome === "truce" || f.millOutcome === "burned") {
        list.push({ id: "garrick", name: "Captain Garrick", role: f.millOutcome === "truce" ? "Bridge Watch" : "Bandit Leader", sprite: "bandit", x: 13.5, y: 10.2, talkId: "garrick" });
      }
    } else if (mapId === "ruins") {
      if (!f.endingReached) {
        list.push({ id: "malakor", name: "Malakor", role: "Hollow Warden", sprite: "malakor", x: 13.5, y: 6.5, talkId: "malakor", boss: true });
      }
      if (f.aldousSecret === "fortified") {
        list.push({ id: "ally_guard", name: "Ashbrook Watch", role: "Sworn Ally", sprite: "guard", x: 4.5, y: 5.5, talkId: "ally_ruins" });
      }
      if (f.millOutcome === "truce" || f.millOutcome === "burned") {
        list.push({ id: "ally_raider", name: "Garrick's Raider", role: "Blade for Hire", sprite: "bandit", x: 4.5, y: 8.5, talkId: "ally_ruins" });
      }
    }

    return list;
  }

  function getInteractiveObjects(mapId, state) {
    const objs = [];
    if (mapId === "village") {
      objs.push({ id: "sign_village", x: 9.5, y: 9.5, label: "Town Notice Board", talkId: "sign_village" });
      objs.push({ id: "fountain", x: 10.5, y: 4.5, label: "Ashbrook Fountain", talkId: "fountain" });
    } else if (mapId === "woods") {
      objs.push({ id: "shrine", x: 9.5, y: 1.5, label: "Shrine of Twin Moons", talkId: "shrine" });
      if (!state.flags.woodsChestOpened) {
        objs.push({ id: "woods_chest", x: 1.5, y: 1.5, label: "Mossy Chest", talkId: "woods_chest" });
      }
    } else if (mapId === "ruins") {
      objs.push({ id: "moon_altar", x: 14.5, y: 6.5, label: "Moonlit Altar", talkId: "malakor" });
    }
    return objs;
  }

  function createZoneEnemies(mapId, state) {
    const f = state.flags;
    const enemies = [];
    if (mapId === "woods") {
      if (!f.woodsCleared) {
        enemies.push(
          { id: "wolf1", name: "Dire Wolf", sprite: "wolf", x: 12.5, y: 9.5, hp: 35, maxHp: 35, atk: 7, speed: 2.1, aggroDist: 4.5, rewardGold: 8 },
          { id: "wolf2", name: "Timber Wolf", sprite: "wolf", x: 15.5, y: 4.5, hp: 30, maxHp: 30, atk: 6, speed: 2.0, aggroDist: 4.0, rewardGold: 8 }
        );
      }
    } else if (mapId === "mill") {
      if (f.millBattleActive) {
        enemies.push(
          { id: "raider1", name: "Garrick's Thug", sprite: "bandit", x: 11.5, y: 9.5, hp: 42, maxHp: 42, atk: 8, speed: 1.9, aggroDist: 7.0, rewardGold: 15, questTag: "mill_raider" },
          { id: "raider2", name: "Mill Cutthroat", sprite: "bandit", x: 14.5, y: 11.5, hp: 48, maxHp: 48, atk: 9, speed: 2.0, aggroDist: 7.0, rewardGold: 20, questTag: "mill_raider" }
        );
      }
    } else if (mapId === "ruins") {
      if (f.malakorBattleActive && !f.endingReached) {
        enemies.push(
          { id: "shade1", name: "Hollow Shade", sprite: "shade", x: 11.5, y: 4.5, hp: 45, maxHp: 45, atk: 9, speed: 2.0, aggroDist: 7.0, rewardGold: 15 },
          { id: "boss_malakor", name: "Malakor", sprite: "malakor", x: 13.5, y: 6.5, hp: 115, maxHp: 115, atk: 12, speed: 2.2, aggroDist: 9.0, rewardGold: 50, isBoss: true }
        );
      }
    }
    return enemies;
  }

  return {
    COLS,
    ROWS,
    MAPS,
    getTileAt,
    isSolid,
    getPortalAt,
    getDynamicNPCs,
    getInteractiveObjects,
    createZoneEnemies
  };
})();
