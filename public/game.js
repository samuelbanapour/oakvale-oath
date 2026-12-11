// Oakvale Oath — Scrolling Camera, Minimap, Combat, Side Quests & Fast Travel
(() => {
  const SAVE_KEY = "oakvale_oath_save_v2";
  const BACKUP_KEY = "oakvale_oath_autosave_v2";
  const TILE = Sprites.TILE;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const hpBar = document.getElementById("hp-bar");
  const hpText = document.getElementById("hp-text");
  const willBar = document.getElementById("will-bar");
  const willText = document.getElementById("will-text");
  const goldText = document.getElementById("gold-text");
  const alignmentTitle = document.getElementById("alignment-title");
  const moralityMarker = document.getElementById("morality-marker");
  const zoneBadge = document.getElementById("zone-badge");
  const safeBadge = document.getElementById("safe-badge");
  const autosaveBadge = document.getElementById("autosave-badge");
  const questHintEl = document.getElementById("quest-hint");
  const potionCountEl = document.getElementById("potion-count");
  const interactPrompt = document.getElementById("interact-prompt");
  const toastArea = document.getElementById("toast-area");

  const titleOverlay = document.getElementById("title-overlay");
  const dialogueOverlay = document.getElementById("dialogue-overlay");
  const ledgerOverlay = document.getElementById("ledger-overlay");
  const epilogueOverlay = document.getElementById("epilogue-overlay");

  const portraitCanvas = document.getElementById("portrait-canvas");
  const dialogueSpeaker = document.getElementById("dialogue-speaker");
  const dialogueRole = document.getElementById("dialogue-role");
  const dialogueText = document.getElementById("dialogue-text");
  const dialogueChoices = document.getElementById("dialogue-choices");
  const btnCloseDialogue = document.getElementById("btn-close-dialogue");
  const btnContinue = document.getElementById("btn-continue-game");
  const btnMute = document.getElementById("btn-mute");

  let state = createDefaultState();
  let enemies = [];
  let npcs = [];
  let objects = [];
  let particles = [];
  let floatingTexts = [];
  let projectiles = [];
  let slashArc = null;
  let running = false;
  let paused = true;
  let lastTime = 0;
  let animTimer = 0;
  let stepTimer = 0;
  let portalCooldown = 0;
  let currentChoices = [];
  let nearbyTarget = null;
  let camX = 0;
  let camY = 0;
  let minimapCache = {};
  let autoSaveTimer = 0;
  let currentSafeSpotId = null;
  let badgeFlashTimer = null;

  const keys = new Set();
  const touchDirs = { up: false, down: false, left: false, right: false };

  function createDefaultState() {
    return {
      mapId: "village",
      px: 40.5,
      py: 36.5,
      dir: "down",
      hp: 100,
      maxHp: 100,
      will: 60,
      maxWill: 60,
      gold: 30,
      atk: 14,
      spellPower: 18,
      potions: 2,
      morality: 0,
      lifesteal: false,
      atkCooldown: 0,
      spellCooldown: 0,
      hurtCooldown: 0,
      flags: { discoveredWaystones: { village: true } },
      consequences: [],
      lastSafeSpot: { mapId: "village", x: 40.5, y: 36.5, name: "Ashbrook Fountain" },
      lastSavedAt: null
    };
  }

  function formatSaveTime(ts) {
    if (!ts) return "Not yet";
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function flashAutoSaveBadge(label = "AUTO-SAVED") {
    if (!autosaveBadge) return;
    autosaveBadge.textContent = label;
    autosaveBadge.classList.add("flash");
    if (badgeFlashTimer) clearTimeout(badgeFlashTimer);
    badgeFlashTimer = setTimeout(() => {
      autosaveBadge.classList.remove("flash");
      autosaveBadge.textContent = `SAVED ${formatSaveTime(state.lastSavedAt)}`;
    }, 1800);
  }

  function saveGame(silent = false, reason = "Auto-Save") {
    try {
      state.lastSavedAt = Date.now();
      const payload = JSON.stringify(state);
      localStorage.setItem(SAVE_KEY, payload);
      localStorage.setItem(BACKUP_KEY, payload);
      flashAutoSaveBadge(silent ? "AUTO-SAVED" : "SAVED");
      if (!silent) toast(`Progress saved (${reason})!`, "decision");
    } catch (_) {}
  }

  function loadGame() {
    for (const key of [SAVE_KEY, BACKUP_KEY]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        state = {
          ...createDefaultState(),
          ...parsed,
          flags: { discoveredWaystones: { village: true }, ...(parsed.flags || {}) },
          consequences: parsed.consequences || [],
          lastSafeSpot: parsed.lastSafeSpot || { mapId: "village", x: 40.5, y: 36.5, name: "Ashbrook Fountain" }
        };
        return true;
      } catch (_) {}
    }
    return false;
  }

  function toast(msg, kind = "decision") {
    const el = document.createElement("div");
    el.className = `toast ${kind}`;
    el.textContent = msg;
    toastArea.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function addFloatingText(x, y, text, color = "#fde047") {
    floatingTexts.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  function spawnParticles(x, y, color, count = 8, speed = 1.6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.3,
        color,
        life: 0.4 + Math.random() * 0.4,
        maxLife: 0.8
      });
    }
  }

  function discoverWaystone(mapId) {
    state.flags.discoveredWaystones = state.flags.discoveredWaystones || { village: true };
    if (!state.flags.discoveredWaystones[mapId]) {
      state.flags.discoveredWaystones[mapId] = true;
      const ws = World.WAYSTONES[mapId];
      if (ws) toast(`Waystone Attuned: ${ws.label}!`, "decision");
    }
  }

  function fastTravel(targetMapId) {
    const ws = World.WAYSTONES[targetMapId];
    if (!ws) return;
    state.mapId = targetMapId;
    state.px = ws.x + 0.5;
    state.py = ws.y + 1.5;
    if (World.isSolid(targetMapId, Math.floor(state.px), Math.floor(state.py), state.flags)) {
      state.py = ws.y - 0.5;
    }
    portalCooldown = 0.5;
    refreshEntities();
    updateCamera();
    updateHUD();
    SFX.spellGood();
    toast(`Fast-traveled to ${World.MAPS[targetMapId].name}!`, "decision");
    saveGame(true);
  }

  function changeMorality(delta, reason) {
    state.morality = Math.max(-100, Math.min(100, state.morality + delta));
    if (delta > 0) {
      SFX.moralityGood();
      toast(`+${delta} GOOD · ${reason}`, "good");
      addFloatingText(state.px * TILE, state.py * TILE - 10, `+${delta} GOOD`, "#fde047");
      spawnParticles(state.px * TILE, state.py * TILE, "#fde047", 14, 2.2);
    } else if (delta < 0) {
      SFX.moralityEvil();
      toast(`${delta} EVIL · ${reason}`, "evil");
      addFloatingText(state.px * TILE, state.py * TILE - 10, `${delta} EVIL`, "#f87171");
      spawnParticles(state.px * TILE, state.py * TILE, "#ef4444", 14, 2.2);
    }
    refreshEntities();
    updateHUD();
    saveGame(true);
  }

  function addConsequence(text) {
    if (!state.consequences.includes(text)) {
      state.consequences.push(text);
    }
    refreshEntities();
    updateHUD();
    saveGame(true);
  }

  function refreshEntities() {
    npcs = World.getDynamicNPCs(state.mapId, state);
    objects = World.getInteractiveObjects(state.mapId, state);
    enemies = World.createZoneEnemies(state.mapId, state);
    delete minimapCache[state.mapId];
  }

  function updateCamera() {
    const maxW = World.COLS * TILE - canvas.width;
    const maxH = World.ROWS * TILE - canvas.height;
    camX = Math.max(0, Math.min(maxW, Math.round(state.px * TILE - canvas.width / 2)));
    camY = Math.max(0, Math.min(maxH, Math.round(state.py * TILE - canvas.height / 2)));
  }

  function updateHUD() {
    hpBar.style.width = `${Math.max(0, (state.hp / state.maxHp) * 100)}%`;
    hpText.textContent = `${Math.ceil(state.hp)}/${state.maxHp}`;
    willBar.style.width = `${Math.max(0, (state.will / state.maxWill) * 100)}%`;
    willText.textContent = `${Math.floor(state.will)}/${state.maxWill}`;
    goldText.textContent = `${state.gold}g`;
    potionCountEl.textContent = state.potions;

    const tier = Story.getAlignmentTier(state.morality);
    const sign = state.morality > 0 ? "+" : "";
    alignmentTitle.textContent = `${tier.label} (${sign}${state.morality})`;
    const pct = ((state.morality + 100) / 200) * 100;
    moralityMarker.style.left = `${pct}%`;
    moralityMarker.style.backgroundColor =
      tier.kind === "good" ? "#fde047" : tier.kind === "evil" ? "#ef4444" : "#f8fafc";

    const mapInfo = World.MAPS[state.mapId];
    zoneBadge.textContent = mapInfo ? mapInfo.name : state.mapId;
    questHintEl.textContent = Story.getQuestHint(state);
  }

  const storyApi = {
    toast,
    changeMorality,
    addConsequence,
    openDialogue,
    closeDialogue,
    fastTravel,
    spawnZoneEnemies: () => {
      enemies = World.createZoneEnemies(state.mapId, state);
    },
    restAtSafeSpot: (spotName) => {
      state.hp = state.maxHp;
      state.will = state.maxWill;
      const spot = World.findSafeSpotAt(state.mapId, state.px, state.py, state);
      if (spot) {
        state.lastSafeSpot = { mapId: state.mapId, x: spot.respawnX, y: spot.respawnY, name: spot.name };
      }
      SFX.spellGood();
      saveGame(true, "Safe Spot Rest");
      toast(`Rested & Auto-Saved at ${spotName}!`, "good");
      updateHUD();
    },
    finishEnding: (finalChoice) => {
      closeDialogue();
      const epi = Story.buildEpilogue(state, finalChoice);
      state.flags.endingReached = true;
      state.flags.endingTitle = epi.title;
      addConsequence(`Final Verdict: ${epi.title}.`);
      saveGame(true);

      document.getElementById("epilogue-title").textContent = epi.title;
      document.getElementById("epilogue-summary").textContent = epi.summary;
      const cardsEl = document.getElementById("epilogue-cards");
      cardsEl.innerHTML = "";
      for (const c of epi.cards) {
        const div = document.createElement("div");
        div.className = "epilogue-card";
        div.innerHTML = `<strong>${c.title}</strong><span>${c.body}</span>`;
        cardsEl.appendChild(div);
      }
      paused = true;
      epilogueOverlay.classList.remove("hidden");
    }
  };

  function openDialogue(talkId, obj = null) {
    const node = Story.getDialogue(talkId, state, storyApi, obj);
    if (!node) return;
    paused = true;
    SFX.blip();
    dialogueSpeaker.textContent = node.speaker;
    dialogueRole.textContent = node.role;
    dialogueText.textContent = node.text;
    Sprites.renderPortrait(portraitCanvas, node.portrait || "villager");

    dialogueChoices.innerHTML = "";
    currentChoices = node.choices || [];
    currentChoices.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.className = "choice-btn";
      btn.disabled = !!ch.disabled;

      const labelSpan = document.createElement("span");
      labelSpan.textContent = `[${idx + 1}] ${ch.label}`;
      btn.appendChild(labelSpan);

      if (ch.tag) {
        const tagSpan = document.createElement("span");
        tagSpan.className = `choice-tag ${ch.tagClass || ""}`;
        tagSpan.textContent = ch.tag;
        btn.appendChild(tagSpan);
      }
      btn.addEventListener("click", () => {
        if (!ch.disabled) ch.action();
      });
      dialogueChoices.appendChild(btn);
    });

    btnCloseDialogue.classList.toggle("hidden", currentChoices.length > 0);
    dialogueOverlay.classList.remove("hidden");
    refreshEntities();
    updateHUD();
  }

  function closeDialogue() {
    dialogueOverlay.classList.add("hidden");
    currentChoices = [];
    paused = !ledgerOverlay.classList.contains("hidden") || !titleOverlay.classList.contains("hidden") || !epilogueOverlay.classList.contains("hidden");
    refreshEntities();
    updateHUD();
  }

  function openLedger() {
    paused = true;
    const tier = Story.getAlignmentTier(state.morality);
    const statsEl = document.getElementById("ledger-stats");
    statsEl.innerHTML =
      `<div><strong>Alignment:</strong> ${tier.label} (${state.morality > 0 ? "+" : ""}${state.morality})</div>` +
      `<div><strong>Health:</strong> ${Math.ceil(state.hp)} / ${state.maxHp} · <strong>Will:</strong> ${Math.floor(state.will)} / ${state.maxWill}</div>` +
      `<div><strong>Sword Attack:</strong> ${state.atk} · <strong>Will Spell:</strong> ${state.spellPower}</div>` +
      `<div><strong>Gold:</strong> ${state.gold}g · <strong>Potions:</strong> ${state.potions}</div>` +
      `<div><strong>Position:</strong> ${World.MAPS[state.mapId].name} (${Math.floor(state.px)}, ${Math.floor(state.py)})</div>` +
      `<div><strong>Safe Spot Anchor:</strong> ${state.lastSafeSpot?.name || "Ashbrook Fountain"}</div>` +
      `<div><strong>Last Auto-Save:</strong> ${formatSaveTime(state.lastSavedAt)}</div>`;

    const gearEl = document.getElementById("ledger-gear");
    const boons = [];
    if (state.flags.charter === "mara") boons.push("Mara's Guild Charter (+5 Attack)");
    if (state.flags.charter === "corin") boons.push("Corin's Guild Charter (+30 Max Will)");
    if (state.flags.boughtBlade) boons.push("Tempered Broadsword (+5 Attack)");
    if (state.flags.boughtArmor) boons.push("Reinforced Brigandine (+25 Max HP)");
    if (state.flags.boughtWillFocus) boons.push("Sapphire Will Focus (+25 Will, +4 Spell)");
    if (state.flags.boughtRelic) boons.push("Sun-Moon Amulet (+15 HP, +3 Atk/Spell)");
    if (state.flags.shrine === "good") boons.push("Blessing of Dawn (+25 Max HP)");
    if (state.flags.shrine === "evil") boons.push("Pact of Ash (+5 Attack & Lifesteal)");
    if (state.flags.sq_houndDone === "saved") boons.push("Ranger's Edge (+3 Attack)");
    if (state.flags.sq_witchDone === "hexblade") boons.push("Hexblade Oil (+6 Attack)");
    if (state.flags.sq_witchDone === "purified") boons.push("Purifying Tonic (+25 Max Will)");
    gearEl.innerHTML = boons.length ? boons.map((b) => `<div>✦ ${b}</div>`).join("") : "<div>Traveler's Tunic & Iron Blade</div>";

    const { mainQuests, sideQuests } = Story.getQuestLists(state);
    document.getElementById("ledger-quests").innerHTML = mainQuests
      .map((q) => `<div class="quest-item"><div class="${q.done ? "quest-done" : ""}">${q.done ? "✓" : "◆"} <strong>${q.title}</strong></div><div>${q.desc}</div></div>`)
      .join("");

    const sideEl = document.getElementById("ledger-sidequests");
    if (sideEl) {
      sideEl.innerHTML = sideQuests
        .map((q) => `<div class="quest-item"><div class="${q.done ? "quest-done" : ""}">${q.done ? "✓" : "?"} <strong>${q.title}</strong></div><div>${q.desc}</div></div>`)
        .join("");
    }

    const wsEl = document.getElementById("ledger-waystones");
    if (wsEl) {
      wsEl.innerHTML = "";
      const disc = state.flags.discoveredWaystones || { village: true };
      Object.entries(World.WAYSTONES).forEach(([id, ws]) => {
        const btn = document.createElement("button");
        btn.className = "pixel-btn small";
        btn.textContent = id === state.mapId ? `${ws.label} (Here)` : ws.label;
        btn.disabled = !disc[id] || id === state.mapId;
        if (!disc[id]) btn.textContent = `${ws.label} (Undiscovered)`;
        btn.addEventListener("click", () => {
          closeLedger();
          fastTravel(id);
        });
        wsEl.appendChild(btn);
      });
    }

    const consEl = document.getElementById("ledger-consequences");
    consEl.innerHTML = state.consequences.length
      ? state.consequences.map((c) => `<div>• ${c}</div>`).join("")
      : "<div>No major choices carved yet.</div>";

    ledgerOverlay.classList.remove("hidden");
  }

  function closeLedger() {
    ledgerOverlay.classList.add("hidden");
    paused = !dialogueOverlay.classList.contains("hidden") || !titleOverlay.classList.contains("hidden") || !epilogueOverlay.classList.contains("hidden");
  }

  function drinkPotion() {
    if (paused) return;
    if (state.potions <= 0) {
      toast("No Healing Draughts left!", "evil");
      return;
    }
    if (state.hp >= state.maxHp && state.will >= state.maxWill) {
      toast("Already at full Health & Will!", "decision");
      return;
    }
    state.potions -= 1;
    state.hp = Math.min(state.maxHp, state.hp + 45);
    state.will = Math.min(state.maxWill, state.will + 20);
    SFX.spellGood();
    addFloatingText(state.px * TILE, state.py * TILE - 8, "+45 HP", "#34d399");
    spawnParticles(state.px * TILE, state.py * TILE, "#34d399", 10, 1.8);
    updateHUD();
  }

  function swordAttack() {
    if (paused || state.atkCooldown > 0) return;
    state.atkCooldown = 0.34;
    SFX.slash();

    const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir];
    const hitX = state.px + dirVec[0] * 0.85;
    const hitY = state.py + dirVec[1] * 0.85;
    slashArc = { x: hitX * TILE, y: hitY * TILE, dir: state.dir, life: 0.16 };

    let hitAny = false;
    for (const e of enemies) {
      const dist = Math.hypot(e.x - hitX, e.y - hitY);
      if (dist <= 1.35) {
        damageEnemy(e, state.atk, dirVec[0], dirVec[1]);
        hitAny = true;
      }
    }
    if (hitAny && state.lifesteal) {
      state.hp = Math.min(state.maxHp, state.hp + 4);
      addFloatingText(state.px * TILE, state.py * TILE - 12, "+4", "#ef4444");
      updateHUD();
    }
  }

  function castWillSpell() {
    if (paused || state.spellCooldown > 0) return;
    const cost = 15;
    if (state.will < cost) {
      toast("Not enough Willpower (needs 15)!", "evil");
      return;
    }
    state.will -= cost;
    state.spellCooldown = 0.6;
    const tier = Story.getAlignmentTier(state.morality);

    if (tier.kind === "evil") {
      SFX.spellEvil();
      const dirVec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[state.dir];
      projectiles.push({
        x: state.px,
        y: state.py,
        vx: dirVec[0] * 7.5,
        vy: dirVec[1] * 7.5,
        dmg: state.spellPower + 6,
        kind: "shadow",
        life: 0.9
      });
      spawnParticles(state.px * TILE, state.py * TILE, "#ef4444", 10, 2.0);
    } else {
      SFX.spellGood();
      spawnParticles(state.px * TILE, state.py * TILE, "#fde047", 18, 2.8);
      for (const e of enemies) {
        const dist = Math.hypot(e.x - state.px, e.y - state.py);
        if (dist <= 3.2) {
          const nx = (e.x - state.px) / (dist || 1);
          const ny = (e.y - state.py) / (dist || 1);
          damageEnemy(e, state.spellPower, nx, ny);
        }
      }
      if (tier.kind === "good") {
        state.hp = Math.min(state.maxHp, state.hp + 8);
        addFloatingText(state.px * TILE, state.py * TILE - 10, "+8 HP", "#fde047");
      }
    }
    updateHUD();
  }

  function damageEnemy(e, dmg, kx = 0, ky = 0) {
    e.hp -= dmg;
    e.hitFlash = 0.16;
    e.x += kx * 0.35;
    e.y += ky * 0.35;
    SFX.hit();
    addFloatingText(e.x * TILE, e.y * TILE - 10, `-${dmg}`, "#fca5a5");
    spawnParticles(e.x * TILE, e.y * TILE, "#f87171", 8, 1.6);

    if (e.hp <= 0) {
      e.dead = true;
      state.gold += e.rewardGold || 5;
      SFX.coin();
      addFloatingText(e.x * TILE, e.y * TILE - 16, `+${e.rewardGold || 5}g`, "#facc15");
      spawnParticles(e.x * TILE, e.y * TILE, "#facc15", 12, 2.0);
    }
    checkZoneBattleResolution();
    updateHUD();
  }

  function checkZoneBattleResolution() {
    const alive = enemies.filter((e) => !e.dead);
    enemies = alive;

    if (state.mapId === "village" && state.flags.sq_crypt === "active" && alive.length === 0) {
      state.flags.sq_crypt = "cleared";
      toast("Haunted Crypt cleared! Return to Caretaker Bram.", "good");
    }
    if (state.mapId === "woods" && alive.length === 0 && !state.flags.woodsCleared) {
      state.flags.woodsCleared = true;
      toast("Whispering Woods pack defeated!", "good");
    }
    if (state.mapId === "highlands" && alive.length === 0 && !state.flags.highlandsCleared) {
      state.flags.highlandsCleared = true;
      toast("Frostcrest threats cleared!", "good");
    }
    if (state.mapId === "marsh" && alive.length === 0 && !state.flags.marshCleared) {
      state.flags.marshCleared = true;
      toast("Sunken Fen monsters cleared!", "good");
    }
    if (state.mapId === "mill" && state.flags.millBattleActive && alive.length === 0) {
      state.flags.millBattleActive = false;
      state.flags.millOutcome = "defeated";
      state.gold += 35;
      changeMorality(12, "Defended the Old Mill");
      addConsequence("Defeated Garrick's raiders by steel; Thomas rewarded you 35g.");
      refreshEntities();
    }
    if (state.mapId === "ruins" && state.flags.malakorBattleActive && !alive.some((e) => e.isBoss)) {
      state.flags.malakorBattleActive = false;
      state.flags.malakorDefeated = true;
      enemies = [];
      refreshEntities();
      openDialogue("malakor");
    }
  }

  function interact() {
    if (paused) return;
    if (nearbyTarget) {
      openDialogue(nearbyTarget.talkId, nearbyTarget);
    }
  }

  function findNearbyTarget() {
    let best = null;
    let bestDist = 1.75;
    for (const n of npcs) {
      if (state.flags.malakorBattleActive && n.id === "malakor") continue;
      const d = Math.hypot(n.x - state.px, n.y - state.py);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    for (const o of objects) {
      const d = Math.hypot(o.x - state.px, o.y - state.py);
      if (d < bestDist) {
        bestDist = d;
        best = o;
      }
    }
    return best;
  }

  function canStand(mapId, x, y) {
    const r = 0.32;
    const pts = [
      [x - r, y - r],
      [x + r, y - r],
      [x - r, y + r],
      [x + r, y + r]
    ];
    for (const [px, py] of pts) {
      const tx = Math.floor(px);
      const ty = Math.floor(py);
      if (World.isSolid(mapId, tx, ty, state.flags)) return false;
    }
    return true;
  }

  function update(dt) {
    animTimer += dt;
    autoSaveTimer += dt;
    if (portalCooldown > 0) portalCooldown -= dt;
    if (state.atkCooldown > 0) state.atkCooldown -= dt;
    if (state.spellCooldown > 0) state.spellCooldown -= dt;
    if (state.hurtCooldown > 0) state.hurtCooldown -= dt;

    if (autoSaveTimer >= 30) {
      autoSaveTimer = 0;
      saveGame(true, "Periodic Auto-Save");
    }

    // Safe Spot Sanctuary check: regen, respawn anchor, auto-save on entry
    const safeSpot = World.findSafeSpotAt(state.mapId, state.px, state.py, state);
    if (safeBadge) {
      safeBadge.classList.toggle("hidden", !safeSpot);
      if (safeSpot) safeBadge.textContent = `SAFE: ${safeSpot.name.toUpperCase()}`;
    }
    if (safeSpot) {
      if (currentSafeSpotId !== safeSpot.id) {
        currentSafeSpotId = safeSpot.id;
        state.lastSafeSpot = { mapId: state.mapId, x: safeSpot.respawnX, y: safeSpot.respawnY, name: safeSpot.name };
        saveGame(true, safeSpot.name);
        toast(`Entered Safe Spot: ${safeSpot.name} (Auto-Saved)`, "good");
      }
      if (state.hp < state.maxHp) {
        state.hp = Math.min(state.maxHp, state.hp + dt * 4.5);
        hpBar.style.width = `${Math.max(0, (state.hp / state.maxHp) * 100)}%`;
        hpText.textContent = `${Math.ceil(state.hp)}/${state.maxHp}`;
      }
      if (state.will < state.maxWill) {
        state.will = Math.min(state.maxWill, state.will + dt * 6.5);
      }
    } else {
      currentSafeSpotId = null;
    }

    if (state.will < state.maxWill) {
      state.will = Math.min(state.maxWill, state.will + dt * 2.6);
      willBar.style.width = `${Math.max(0, (state.will / state.maxWill) * 100)}%`;
      willText.textContent = `${Math.floor(state.will)}/${state.maxWill}`;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp") || touchDirs.up) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown") || touchDirs.down) dy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft") || touchDirs.left) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight") || touchDirs.right) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      if (Math.abs(dx) > Math.abs(dy)) state.dir = dx < 0 ? "left" : "right";
      else state.dir = dy < 0 ? "up" : "down";

      const spd = 5.4 * dt;
      if (canStand(state.mapId, state.px + dx * spd, state.py)) state.px += dx * spd;
      if (canStand(state.mapId, state.px, state.py + dy * spd)) state.py += dy * spd;

      stepTimer += dt;
      if (stepTimer > 0.22) {
        stepTimer = 0;
        SFX.step();
      }
    }

    // Waystone auto-discovery when nearby
    const ws = World.WAYSTONES[state.mapId];
    if (ws && Math.hypot(ws.x + 0.5 - state.px, ws.y + 0.5 - state.py) < 4.5) {
      discoverWaystone(state.mapId);
    }

    // Portal check
    if (portalCooldown <= 0) {
      const p = World.getPortalAt(state.mapId, Math.floor(state.px), Math.floor(state.py));
      if (p) {
        state.mapId = p.to;
        state.px = p.tx + 0.5;
        state.py = p.ty + 0.5;
        portalCooldown = 0.65;
        discoverWaystone(state.mapId);
        refreshEntities();
        updateCamera();
        updateHUD();
        saveGame(true);
      }
    }

    updateCamera();

    // Morality aura particles
    const tier = Story.getAlignmentTier(state.morality);
    if (tier.kind === "good" && Math.random() < dt * 5) {
      particles.push({
        x: state.px * TILE + (Math.random() - 0.5) * 14,
        y: state.py * TILE - 4 + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -0.4 - Math.random() * 0.4,
        color: Math.random() < 0.5 ? "#fef08a" : "#ffffff",
        life: 0.7,
        maxLife: 0.7
      });
    } else if (tier.kind === "evil" && Math.random() < dt * 6) {
      particles.push({
        x: state.px * TILE + (Math.random() - 0.5) * 14,
        y: state.py * TILE + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.6 - Math.random() * 0.5,
        color: Math.random() < 0.6 ? "#dc2626" : "#1f2937",
        life: 0.6,
        maxLife: 0.6
      });
    }

    // Enemy AI (Safe Spots block enemies and prevent player damage inside sanctuary)
    const allyTimerTick = Math.floor(animTimer * 2) !== Math.floor((animTimer - dt) * 2);
    for (const e of enemies) {
      if (e.hitFlash > 0) e.hitFlash -= dt;
      const dist = Math.hypot(state.px - e.x, state.py - e.y);
      if (!safeSpot && dist < e.aggroDist && dist > 0.65) {
        const vx = ((state.px - e.x) / dist) * e.speed * dt;
        const vy = ((state.py - e.y) / dist) * e.speed * dt;
        const nextX = e.x + vx;
        const nextY = e.y + vy;
        if (canStand(state.mapId, nextX, e.y) && !World.findSafeSpotAt(state.mapId, nextX, e.y, state)) e.x = nextX;
        if (canStand(state.mapId, e.x, nextY) && !World.findSafeSpotAt(state.mapId, e.x, nextY, state)) e.y = nextY;
      } else if (!safeSpot && dist <= 0.78 && state.hurtCooldown <= 0) {
        state.hp -= e.atk;
        state.hurtCooldown = 0.75;
        SFX.hurt();
        addFloatingText(state.px * TILE, state.py * TILE - 10, `-${e.atk}`, "#ef4444");
        updateHUD();
        if (state.hp <= 0) {
          const anchor = state.lastSafeSpot || { mapId: "village", x: 40.5, y: 36.5, name: "Ashbrook Fountain" };
          state.hp = Math.floor(state.maxHp * 0.75);
          state.will = state.maxWill;
          state.gold = Math.max(0, state.gold - 10);
          state.mapId = anchor.mapId;
          state.px = anchor.x;
          state.py = anchor.y;
          state.flags.millBattleActive = false;
          state.flags.malakorBattleActive = false;
          refreshEntities();
          updateCamera();
          updateHUD();
          saveGame(true, "Respawn");
          toast(`Revived at Safe Spot: ${anchor.name} (-10g).`, "evil");
          break;
        }
      }
    }

    // Allies in Hollow Citadel
    if (state.mapId === "ruins" && state.flags.malakorBattleActive && enemies.length > 0 && allyTimerTick) {
      const allies = npcs.filter((n) => n.id.startsWith("ally_"));
      if (allies.length > 0 && Math.random() < 0.45) {
        const target = enemies[0];
        damageEnemy(target, 5 * allies.length, 0, 0);
        addFloatingText(allies[0].x * TILE, allies[0].y * TILE - 10, "ALLY STRIKE!", "#38bdf8");
      }
    }

    for (const pr of projectiles) {
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      spawnParticles(pr.x * TILE, pr.y * TILE, "#dc2626", 1, 0.5);
      for (const e of enemies) {
        if (Math.hypot(e.x - pr.x, e.y - pr.y) < 0.75) {
          pr.life = 0;
          damageEnemy(e, pr.dmg, Math.sign(pr.vx), Math.sign(pr.vy));
          state.hp = Math.min(state.maxHp, state.hp + 8);
          addFloatingText(state.px * TILE, state.py * TILE - 10, "+8 HP", "#f87171");
          updateHUD();
          break;
        }
      }
    }
    projectiles = projectiles.filter((p) => p.life > 0);

    if (slashArc) {
      slashArc.life -= dt;
      if (slashArc.life <= 0) slashArc = null;
    }

    for (const p of particles) {
      p.life -= dt;
      p.x += p.vx;
      p.y += p.vy;
    }
    particles = particles.filter((p) => p.life > 0);

    for (const ft of floatingTexts) {
      ft.life -= dt;
      ft.y -= 14 * dt;
    }
    floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

    nearbyTarget = findNearbyTarget();
    interactPrompt.classList.toggle("hidden", !nearbyTarget || paused);
  }

  function getMinimapCanvas(mapId) {
    if (minimapCache[mapId]) return minimapCache[mapId];
    const mc = document.createElement("canvas");
    mc.width = World.COLS;
    mc.height = World.ROWS;
    const mctx = mc.getContext("2d");
    for (let y = 0; y < World.ROWS; y++) {
      for (let x = 0; x < World.COLS; x++) {
        const t = World.getTileAt(mapId, x, y, state.flags);
        if (t === "water" || t === "swampWater") mctx.fillStyle = "#1d4ed8";
        else if (t === "dirt" || t === "bridge" || t === "boardwalk") mctx.fillStyle = "#9a6b40";
        else if (t === "cobble") mctx.fillStyle = "#94a3b8";
        else if (t === "wall" || t === "roof" || t === "roofBurned" || t === "pillar") mctx.fillStyle = "#b45309";
        else if (t === "tree" || t === "pineTree" || t === "deadtree" || t === "mountainWall") mctx.fillStyle = "#14532d";
        else if (t === "snowGrass") mctx.fillStyle = "#cbd5e1";
        else if (t === "darkfloor") mctx.fillStyle = "#334155";
        else mctx.fillStyle = "#3f7d3a";
        mctx.fillRect(x, y, 1, 1);
      }
    }
    minimapCache[mapId] = mc;
    return mc;
  }

  function drawMinimap() {
    const mw = 64;
    const mh = 56;
    const mx = canvas.width - mw - 6;
    const my = 6;
    ctx.fillStyle = "rgba(11, 14, 20, 0.85)";
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.strokeStyle = "#657594";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - 1.5, my - 1.5, mw + 3, mh + 3);

    const mc = getMinimapCanvas(state.mapId);
    ctx.drawImage(mc, 0, 0, World.COLS, World.ROWS, mx, my, mw, mh);

    const sx = mw / World.COLS;
    const sy = mh / World.ROWS;

    // Safe Spot dots (emerald)
    for (const s of World.getSafeSpots(state.mapId, state)) {
      ctx.fillStyle = "#34d399";
      ctx.fillRect(mx + Math.round(s.x * sx) - 1, my + Math.round(s.y * sy) - 1, 2, 2);
    }

    // Quest / NPC dots
    for (const n of npcs) {
      const marker = Story.getNPCQuestMarker(n, state);
      if (marker) {
        ctx.fillStyle = marker === "!" ? "#facc15" : "#38bdf8";
        ctx.fillRect(mx + Math.round(n.x * sx) - 1, my + Math.round(n.y * sy) - 1, 2, 2);
      }
    }

    // Player dot
    ctx.fillStyle = Math.floor(animTimer * 4) % 2 === 0 ? "#ffffff" : "#facc15";
    ctx.fillRect(mx + Math.round(state.px * sx) - 1, my + Math.round(state.py * sy) - 1, 3, 3);
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const frame = Math.floor(animTimer * 3) % 2;
    const tier = Story.getAlignmentTier(state.morality);

    const startCol = Math.max(0, Math.floor(camX / TILE));
    const endCol = Math.min(World.COLS - 1, Math.ceil((camX + canvas.width) / TILE));
    const startRow = Math.max(0, Math.floor(camY / TILE));
    const endRow = Math.min(World.ROWS - 1, Math.ceil((camY + canvas.height) / TILE));

    ctx.save();
    ctx.translate(-camX, -camY);

    // Viewport-culled tile rendering
    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const tileName = World.getTileAt(state.mapId, x, y, state.flags);
        const tileCanvas = Sprites.getTile(tileName, frame);
        ctx.drawImage(tileCanvas, x * TILE, y * TILE);
      }
    }

    // Sanctuary Safe Spot rings
    for (const s of World.getSafeSpots(state.mapId, state)) {
      const px = s.x * TILE;
      const py = s.y * TILE;
      const pr = s.radius * TILE;
      ctx.save();
      ctx.strokeStyle = frame === 0 ? "rgba(52, 211, 153, 0.55)" : "rgba(110, 231, 183, 0.8)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const o of objects) {
      if (nearbyTarget && nearbyTarget.id === o.id) {
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.floor(o.x * TILE - 8), Math.floor(o.y * TILE - 8), 16, 16);
      }
    }

    // NPCs + Quest Markers + Fable Reaction Bubbles
    for (const n of npcs) {
      if (state.flags.malakorBattleActive && n.id === "malakor") continue;
      const sx = Math.round(n.x * TILE - 8);
      const sy = Math.round(n.y * TILE - 8);
      const spr = Sprites.drawEntitySprite(n.sprite, frame);
      ctx.drawImage(spr, sx, sy);

      const qm = Story.getNPCQuestMarker(n, state);
      if (qm) {
        ctx.fillStyle = qm === "!" ? "#facc15" : "#38bdf8";
        ctx.font = "bold 8px monospace";
        ctx.textAlign = "center";
        ctx.fillText(qm, sx + 8, sy - 2 - (frame === 1 ? 1 : 0));
      } else if (Math.hypot(n.x - state.px, n.y - state.py) < 2.6 && n.id === "villager") {
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(sx + 2, sy - 9, 12, 8);
        ctx.font = "bold 7px monospace";
        ctx.textAlign = "center";
        if (tier.kind === "good") {
          ctx.fillStyle = "#fde047";
          ctx.fillText("♥", sx + 8, sy - 3);
        } else if (tier.kind === "evil") {
          ctx.fillStyle = "#ef4444";
          ctx.fillText("!!", sx + 8, sy - 3);
        } else {
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText("...", sx + 8, sy - 3);
        }
      }

      if (nearbyTarget && nearbyTarget.id === n.id) {
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 7px monospace";
        ctx.textAlign = "center";
        ctx.fillText("▼", sx + 8, sy - 9);
      }
    }

    // Enemies
    for (const e of enemies) {
      const sx = Math.round(e.x * TILE - 8);
      const sy = Math.round(e.y * TILE - 8);
      const spr = Sprites.drawEntitySprite(e.sprite, frame);
      ctx.drawImage(spr, sx, sy);
      if (e.hitFlash > 0) {
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.fillRect(sx + 2, sy + 2, 12, 12);
      }
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(sx + 1, sy - 4, 14, 3);
      ctx.fillStyle = e.isBoss ? "#a855f7" : "#ef4444";
      ctx.fillRect(sx + 2, sy - 3, Math.max(0, Math.round(12 * (e.hp / e.maxHp))), 1);
    }

    // Hero
    const walkFrame = (keys.has("KeyW") || keys.has("KeyA") || keys.has("KeyS") || keys.has("KeyD") ||
      keys.has("ArrowUp") || keys.has("ArrowDown") || keys.has("ArrowLeft") || keys.has("ArrowRight") ||
      touchDirs.up || touchDirs.down || touchDirs.left || touchDirs.right)
      ? Math.floor(animTimer * 8) % 2
      : 0;
    const heroSprite = Sprites.drawHeroSprite(tier.kind, state.dir, walkFrame);
    const hx = Math.round(state.px * TILE - 8);
    const hy = Math.round(state.py * TILE - 8);
    if (state.hurtCooldown <= 0 || Math.floor(animTimer * 16) % 2 === 0) {
      ctx.drawImage(heroSprite, hx, hy);
    }

    if (slashArc) {
      ctx.strokeStyle = tier.kind === "evil" ? "#ef4444" : "#f8fafc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(slashArc.x, slashArc.y, 9, 0, Math.PI * 1.3);
      ctx.stroke();
    }

    for (const pr of projectiles) {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(Math.round(pr.x * TILE - 3), Math.round(pr.y * TILE - 3), 6, 6);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(Math.round(pr.x * TILE - 1), Math.round(pr.y * TILE - 1), 2, 2);
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
    }
    ctx.globalAlpha = 1;

    ctx.font = "bold 7px monospace";
    ctx.textAlign = "center";
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = "#000000";
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    drawMinimap();
  }

  function loop(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;
    if (!paused) update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function startGame(fromSave = false) {
    if (fromSave) loadGame();
    else {
      state = createDefaultState();
      saveGame(true);
    }
    titleOverlay.classList.add("hidden");
    epilogueOverlay.classList.add("hidden");
    ledgerOverlay.classList.add("hidden");
    dialogueOverlay.classList.add("hidden");
    paused = false;
    refreshEntities();
    updateCamera();
    updateHUD();
    if (!running) {
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  window.addEventListener("keydown", (e) => {
    if (e.code === "Tab") {
      e.preventDefault();
      if (!titleOverlay.classList.contains("hidden")) return;
      if (ledgerOverlay.classList.contains("hidden")) openLedger();
      else closeLedger();
      return;
    }
    if (e.code === "Escape") {
      if (!dialogueOverlay.classList.contains("hidden") && currentChoices.length === 0) closeDialogue();
      else if (!ledgerOverlay.classList.contains("hidden")) closeLedger();
      return;
    }
    if (!dialogueOverlay.classList.contains("hidden")) {
      const idx = parseInt(e.key, 10) - 1;
      if (!Number.isNaN(idx) && currentChoices[idx] && !currentChoices[idx].disabled) {
        currentChoices[idx].action();
      }
      return;
    }

    keys.add(e.code);
    if (e.code === "KeyE" || e.code === "Space" || e.code === "Enter") {
      if (!paused) {
        e.preventDefault();
        interact();
      }
    } else if (e.code === "KeyJ" || e.code === "KeyF") {
      swordAttack();
    } else if (e.code === "KeyK" || e.code === "KeyQ") {
      castWillSpell();
    } else if (e.code === "KeyH") {
      drinkPotion();
    } else if (e.code === "KeyM") {
      const m = SFX.toggleMute();
      btnMute.textContent = m ? "SFX: OFF" : "SFX: ON";
    }
  });

  window.addEventListener("keyup", (e) => keys.delete(e.code));

  document.querySelectorAll(".dpad-btn").forEach((btn) => {
    const dir = btn.dataset.dir;
    const setDir = (v) => { touchDirs[dir] = v; };
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); setDir(true); });
    btn.addEventListener("pointerup", () => setDir(false));
    btn.addEventListener("pointerleave", () => setDir(false));
    btn.addEventListener("pointercancel", () => setDir(false));
  });

  document.getElementById("btn-new-game").addEventListener("click", () => startGame(false));
  btnContinue.addEventListener("click", () => startGame(true));
  document.getElementById("btn-ledger").addEventListener("click", () => {
    if (ledgerOverlay.classList.contains("hidden")) openLedger();
    else closeLedger();
  });
  document.getElementById("btn-close-ledger").addEventListener("click", closeLedger);
  btnCloseDialogue.addEventListener("click", closeDialogue);
  btnMute.addEventListener("click", () => {
    const m = SFX.toggleMute();
    btnMute.textContent = m ? "SFX: OFF" : "SFX: ON";
  });
  document.getElementById("btn-potion").addEventListener("click", drinkPotion);
  document.getElementById("btn-attack").addEventListener("click", swordAttack);
  document.getElementById("btn-spell").addEventListener("click", castWillSpell);
  document.getElementById("btn-interact").addEventListener("click", interact);
  document.getElementById("btn-save-now").addEventListener("click", () => saveGame(false));
  document.getElementById("btn-reset-game").addEventListener("click", () => startGame(false));
  document.getElementById("btn-epilogue-keep-playing").addEventListener("click", () => {
    epilogueOverlay.classList.add("hidden");
    paused = false;
  });
  document.getElementById("btn-epilogue-replay").addEventListener("click", () => startGame(false));

  if (localStorage.getItem(SAVE_KEY) || localStorage.getItem(BACKUP_KEY)) {
    btnContinue.classList.remove("hidden");
  }

  // Auto-save whenever the tab/app is backgrounded or closed
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && running) {
      saveGame(true, "Background Auto-Save");
    }
  });
  window.addEventListener("pagehide", () => {
    if (running) saveGame(true, "Exit Auto-Save");
  });

  refreshEntities();
  updateCamera();
  updateHUD();
  render();

  if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  let deferredInstallPrompt = null;
  const installBtn = document.getElementById("btn-install-pwa");
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn) installBtn.classList.remove("hidden");
  });
  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installBtn.classList.add("hidden");
    });
  }
})();
