// Branching Main Quests, 10 Side Quests, Waystones, Reactive Dialogue & Epilogue
window.Story = (() => {
  function getAlignmentTier(morality) {
    if (morality >= 60) return { label: "Radiant Saint", kind: "good" };
    if (morality >= 25) return { label: "Noble Hero", kind: "good" };
    if (morality > -25) return { label: "Neutral Wanderer", kind: "neutral" };
    if (morality > -60) return { label: "Wicked Outlaw", kind: "evil" };
    return { label: "Dread Fiend", kind: "evil" };
  }

  function getPriceMultiplier(morality) {
    if (morality >= 25) return 0.85;
    if (morality <= -25) return 1.2;
    return 1.0;
  }

  function formatCost(base, morality) {
    return Math.max(1, Math.round(base * getPriceMultiplier(morality)));
  }

  function getQuestHint(state) {
    const f = state.flags;
    if (!f.metVance) return "Speak with Guildmaster Vance (top-right of Ashbrook Square).";
    if (!f.charter) return "Decide the Town Charter with Vance (Mara vs Corin).";
    if (!f.millOutcome) return "Head south to Old Mill Crossing to resolve the bandit standoff.";
    if (!f.shrine) return "Explore Whispering Woods (east) for the Twin-Moon Shrine & Side Quests.";
    if (!f.aldousResolved) return "Speak with Mayor Aldous (top-left of Square) about Ashbrook's funds.";
    if (!f.endingReached) return "Travel east to Hollow Citadel (via Woods or Frostcrest) and face Malakor.";
    return "Your legend is carved! Explore side quests across the 6 regions or open Ledger [Tab].";
  }

  function getQuestLists(state) {
    const f = state.flags;
    const herbs = f.herbCount || 0;
    const wisps = f.wispCount || 0;

    const mainQuests = [
      {
        title: "The Guild Charter",
        done: !!f.charter,
        desc: f.charter === "mara"
          ? "Awarded charter to Mara's Forge (+5 Attack)."
          : f.charter === "corin"
          ? "Awarded charter to Corin's Apothecary (+30 Will, +2 Potions)."
          : "Speak with Guildmaster Vance in Ashbrook Square."
      },
      {
        title: "Old Barnaby's Fate",
        done: !!f.barnaby,
        desc: f.barnaby === "helped"
          ? "Gave Barnaby 15g; he found warm shelter."
          : f.barnaby === "robbed"
          ? "Stole Barnaby's heirloom for 25g."
          : "Old Barnaby begs near the southern square."
      },
      {
        title: "Ambush in Whispering Woods",
        done: !!f.lyra,
        desc: f.lyra === "saved"
          ? "Rescued Lyra; she opened a relic stall in Ashbrook."
          : f.lyra === "extorted"
          ? "Demanded 35g escort fee from Lyra."
          : f.lyra === "looted"
          ? "Looted Lyra's wagon in the woods."
          : "Find Merchant Lyra in eastern Whispering Woods."
      },
      {
        title: "Shrine of Twin Moons",
        done: !!f.shrine,
        desc: f.shrine === "good"
          ? "Purified in golden light (+25 Max HP)."
          : f.shrine === "evil"
          ? "Desecrated in shadow blood (+5 Atk & Lifesteal)."
          : "Seek the Shrine in northern Whispering Woods."
      },
      {
        title: "Standoff at Old Mill Crossing",
        done: !!f.millOutcome,
        desc: f.millOutcome
          ? `Resolved (${f.millOutcome}).`
          : "Travel south from Ashbrook Square to settle the Mill crisis."
      },
      {
        title: "Mayor Aldous's Secret",
        done: !!f.aldousResolved,
        desc: f.aldousResolved
          ? `Resolved (${f.aldousResolved}).`
          : "Speak with Mayor Aldous after meeting Vance."
      },
      {
        title: "Reckoning at Hollow Citadel",
        done: !!f.endingReached,
        desc: f.endingReached
          ? `Concluded: ${f.endingTitle || "Legend Sealed"}.`
          : "Reach eastern Hollow Citadel and confront Malakor."
      }
    ];

    const sideQuests = [
      {
        title: "Moonpetal Harvest (Woods)",
        done: !!f.sq_herbsDone,
        desc: f.sq_herbsDone
          ? `Completed (${f.sq_herbsDone}).`
          : `Gather 3 glowing Moonpetals in Whispering Woods (${herbs}/3), then deliver to Corin or Smuggler Pip.`
      },
      {
        title: "Haunted Crypt (Ashbrook West)",
        done: f.sq_crypt === "consecrated" || f.sq_crypt === "looted",
        desc: f.sq_crypt === "active"
          ? "Defeat the Risen Shades in the western graveyard, then return to Caretaker Bram."
          : f.sq_crypt
          ? `Completed (${f.sq_crypt}).`
          : "Speak with Caretaker Bram in Ashbrook's western graveyard."
      },
      {
        title: "Tavern Feast (Ashbrook Tavern)",
        done: !!f.sq_feast,
        desc: f.sq_feast
          ? `Completed (${f.sq_feast}).`
          : "Speak with Innkeeper Maeve at Ashbrook Tavern."
      },
      {
        title: "Lost Hunter's Hound (Woods)",
        done: !!f.sq_houndDone,
        desc: f.sq_houndDone
          ? `Completed (${f.sq_houndDone}).`
          : "Speak with Ranger Kael in SW Whispering Woods and find his hound in the NE Wolf Den."
      },
      {
        title: "Smuggler's Ferry Crate (Mill)",
        done: !!f.sq_crateDelivered,
        desc: f.sq_crateTaken
          ? "Crate recovered! Deliver tools to Mara or spices to Innkeeper Maeve."
          : "Speak with Smuggler Pip at the south pier of Old Mill Crossing."
      },
      {
        title: "Collapsed Mine (Frostcrest)",
        done: !!f.sq_mineDone,
        desc: f.sq_mineDone
          ? `Completed (${f.sq_mineDone}).`
          : "Head north from Ashbrook to Frostcrest Highlands and speak with Foreman Dain."
      },
      {
        title: "Signal Pyre (Frostcrest Ridge)",
        done: f.sq_beacon === "lit",
        desc: f.sq_beacon === "lit"
          ? "Beacon lit! Scouts thinned Malakor's shades in Hollow Citadel."
          : "Speak with Scout Elara in NE Frostcrest Highlands and light the Signal Beacon."
      },
      {
        title: "Bog-Witch's Brew (Sunken Fen)",
        done: !!f.sq_witchDone,
        desc: f.sq_witchDone
          ? `Completed (${f.sq_witchDone}).`
          : `Collect 3 Wisp Essences in Sunken Fen (${wisps}/3) for Morwen the Bog-Witch.`
      },
      {
        title: "Sunken Belltower (Sunken Fen)",
        done: !!f.sq_bellDone,
        desc: f.sq_bellDone
          ? `Completed (${f.sq_bellDone}).`
          : "Inspect the golden Belltower in SE Sunken Fen."
      },
      {
        title: "The Deserter's Letter (Citadel)",
        done: !!f.sq_courierDone,
        desc: f.sq_courierDone
          ? `Completed (${f.sq_courierDone}).`
          : "Speak with Scout Tomas inside Hollow Citadel's outer gate."
      }
    ];

    return { mainQuests, sideQuests };
  }

  function getNPCQuestMarker(npc, state) {
    const f = state.flags;
    if (npc.id === "vance" && !f.charter) return "!";
    if (npc.id === "barnaby" && !f.barnaby) return "!";
    if (npc.id === "aldous" && f.metVance && !f.aldousResolved) return "!";
    if (npc.id === "lyra_woods" && !f.lyra) return "!";
    if (npc.id === "garrick" && !f.millOutcome) return "!";
    if (npc.id === "malakor" && !f.endingReached) return "!";
    // Side quest markers in cyan (?)
    if (npc.id === "bram" && f.sq_crypt !== "consecrated" && f.sq_crypt !== "looted") return "?";
    if (npc.id === "maeve" && (!f.sq_feast || (f.sq_crateTaken && !f.sq_crateDelivered))) return "?";
    if (npc.id === "corin" && (f.herbCount || 0) >= 3 && !f.sq_herbsDone) return "?";
    if (npc.id === "mara" && f.sq_crateTaken && !f.sq_crateDelivered) return "?";
    if (npc.id === "kael" && !f.sq_houndDone) return "?";
    if (npc.id === "hound" && !f.sq_houndDone) return "?";
    if (npc.id === "pip" && (!f.sq_crateTaken || ((f.herbCount || 0) >= 3 && !f.sq_herbsDone))) return "?";
    if (npc.id === "dain" && !f.sq_mineDone) return "?";
    if (npc.id === "elara" && f.sq_beacon !== "lit") return "?";
    if (npc.id === "morwen" && !f.sq_witchDone) return "?";
    if (npc.id === "courier" && !f.sq_courierDone) return "?";
    return null;
  }

  function getDialogue(talkId, state, api, obj) {
    const f = state.flags;
    const align = getAlignmentTier(state.morality);
    const isGood = align.kind === "good";
    const isEvil = align.kind === "evil";

    // Waystone Fast Travel & Safe Spot Rest
    if (talkId === "waystone") {
      f.discoveredWaystones = f.discoveredWaystones || { village: true };
      f.discoveredWaystones[state.mapId] = true;
      const choices = [
        {
          label: "Rest by the Waystone & Auto-Save (Restore HP & Will)",
          tag: "Safe Spot",
          tagClass: "moral-good",
          action: () => {
            api.restAtSafeSpot(`${World.WAYSTONES[state.mapId].label} Waystone`);
            api.closeDialogue();
          }
        }
      ];
      for (const [id, ws] of Object.entries(World.WAYSTONES)) {
        if (id !== state.mapId && f.discoveredWaystones[id]) {
          choices.push({
            label: `Travel to ${ws.label} (${World.MAPS[id].name})`,
            tag: "Fast Travel",
            tagClass: "tactical",
            action: () => {
              api.fastTravel(id);
              api.closeDialogue();
            }
          });
        }
      }
      choices.push({ label: "Remain here.", action: () => api.closeDialogue() });
      return {
        speaker: `${World.WAYSTONES[state.mapId].label} Waystone`,
        role: "Safe Spot & Travel Stone",
        portrait: "guildmaster",
        text: "Blue runes radiate a protective Sanctuary barrier. Monsters cannot cross this ring, and resting here restores your strength and binds your Auto-Save respawn point.",
        choices
      };
    }

    if (talkId === "campfire_rest") {
      const campName = obj?.safeName || "Sanctuary Campfire";
      return {
        speaker: campName,
        role: "Sanctuary Safe Spot",
        portrait: "hermit",
        text: "Warm embers hold back the monsters of the wild. You can rest here to mend your wounds, restore Willpower, and anchor your Auto-Save respawn point.",
        choices: [
          {
            label: "Rest at the Hearth & Auto-Save (Full HP & Will)",
            tag: "Safe Spot",
            tagClass: "moral-good",
            action: () => {
              api.restAtSafeSpot(campName);
              api.closeDialogue();
            }
          },
          { label: "Keep moving.", action: () => api.closeDialogue() }
        ]
      };
    }

    // World Pickups & Chests
    if (talkId === "open_chest" && obj) {
      f[`chest_${state.mapId}_${obj.cx}_${obj.cy}`] = true;
      const goldGain = 25 + ((obj.cx + obj.cy) % 20);
      state.gold += goldGain;
      state.potions += 1;
      SFX.coin();
      api.toast(`Looted ${goldGain}g & 1 Potion!`, "decision");
      return {
        speaker: "Treasure Chest",
        role: "Hidden Cache",
        portrait: "merchant",
        text: `You unlock the ironbound chest!\nFound ${goldGain} Gold and 1 Healing Draught.`,
        choices: [{ label: "Take loot", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "pickup_herb" && obj) {
      f[`herb_${obj.hx}_${obj.hy}`] = true;
      f.herbCount = (f.herbCount || 0) + 1;
      SFX.coin();
      api.toast(`Moonpetal gathered (${f.herbCount}/3)!`, "good");
      return {
        speaker: "Glowing Moonpetal",
        role: "Rare Herb",
        portrait: "alchemist",
        text: `You carefully pluck a luminous Moonpetal (${f.herbCount}/3 collected).\nCorin the Alchemist will pay for medicine — or Smuggler Pip will buy them on the black market.`,
        choices: [{ label: "Pocket herb", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "pickup_wisp" && obj) {
      f[`wisp_${obj.wx}_${obj.wy}`] = true;
      f.wispCount = (f.wispCount || 0) + 1;
      SFX.spellGood();
      api.toast(`Wisp Essence bottled (${f.wispCount}/3)!`, "decision");
      return {
        speaker: "Wisp Essence",
        role: "Fen Reagent",
        portrait: "witch",
        text: `You trap a glowing marsh wisp inside a glass phial (${f.wispCount}/3 collected).\nBring 3 to Morwen the Bog-Witch in NW Sunken Fen.`,
        choices: [{ label: "Continue", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "pickup_crate") {
      f.sq_crateTaken = true;
      SFX.coin();
      api.toast("Recovered Sunken Cargo Crate!", "decision");
      return {
        speaker: "Sunken Cargo Crate",
        role: "Smuggler's Cove",
        portrait: "smuggler",
        text: "Inside are fine Guildsmith tools AND sealed jars of rare spices.\nYou can deliver the tools to Mara the Smith or the spices to Innkeeper Maeve in Ashbrook!",
        choices: [{ label: "Haul crate", action: () => api.closeDialogue() }]
      };
    }

    // MAIN QUESTS
    if (talkId === "vance") {
      f.metVance = true;
      if (!f.charter) {
        return {
          speaker: "Guildmaster Vance",
          role: "Hero's Guild Envoy",
          portrait: "guildmaster",
          text:
            "Welcome to Ashbrook Valley, Hero. Shadows stir in Hollow Citadel to the far east, and the town can fund ONE Guild Charter before nightfall.\n\n" +
            "Mara's Forge promises sharper steel. Corin's Apothecary promises stronger Will magic and potions. This is a strategic choice — neither is evil or good.",
          choices: [
            {
              label: "Grant Charter to Mara the Smith (+5 Sword Attack, Forge discounts)",
              tag: "Tactical Decision",
              tagClass: "tactical",
              action: () => {
                f.charter = "mara";
                state.atk += 5;
                api.addConsequence("Awarded Guild Charter to Blacksmith Mara (+5 Attack).");
                api.toast("Decision: Mara's Forge Empowered!", "decision");
                SFX.decision();
                api.openDialogue("vance_done");
              }
            },
            {
              label: "Grant Charter to Corin the Alchemist (+30 Max Will, +2 Potions)",
              tag: "Tactical Decision",
              tagClass: "tactical",
              action: () => {
                f.charter = "corin";
                state.maxWill += 30;
                state.will = state.maxWill;
                state.potions += 2;
                api.addConsequence("Awarded Guild Charter to Alchemist Corin (+30 Will, +2 Potions).");
                api.toast("Decision: Corin's Apothecary Empowered!", "decision");
                SFX.decision();
                api.openDialogue("vance_done");
              }
            },
            { label: "I need more time.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Guildmaster Vance",
        role: "Hero's Guild Envoy",
        portrait: "guildmaster",
        text: isGood
          ? "Your radiant deeds echo across all six regions, Hero! Remember to attune Waystones as you explore so you can fast-travel back anytime."
          : isEvil
          ? "Your dark reputation terrifies the square... Yet Ashbrook still needs your blade at Hollow Citadel."
          : "Explore the valley, aid folks (or exploit them) in side quests, and prepare for Malakor in Hollow Citadel to the east.",
        choices: [{ label: "Farewell.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "vance_done") {
      return {
        speaker: "Guildmaster Vance",
        role: "Hero's Guild Envoy",
        portrait: "guildmaster",
        text: "The Charter is sealed! Speak with Mayor Aldous across the square, check the western Graveyard or Tavern for side work, and use the Waystone just south of here as you explore the wider valley.",
        choices: [{ label: "Understood.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "barnaby") {
      if (!f.barnaby) {
        return {
          speaker: "Old Barnaby",
          role: "Town Beggar",
          portrait: "beggar",
          text: "Spare a few coins for an old soldier, traveler? All I have left is my late wife's tarnished silver ring...",
          choices: [
            {
              label: "Give Barnaby 15g for food and shelter",
              tag: "Cost: 15g · Moral",
              tagClass: "moral-good",
              disabled: state.gold < 15,
              action: () => {
                state.gold -= 15;
                f.barnaby = "helped";
                api.changeMorality(15, "Kindness to Barnaby");
                api.addConsequence("Gave 15g to Old Barnaby; he found warm shelter.");
                api.closeDialogue();
              }
            },
            {
              label: "Demand his tarnished ring at blade-point",
              tag: "+25g · Moral",
              tagClass: "moral-evil",
              action: () => {
                state.gold += 25;
                f.barnaby = "robbed";
                api.changeMorality(-18, "Robbed Old Barnaby");
                api.addConsequence("Stole Old Barnaby's last heirloom for 25g.");
                api.closeDialogue();
              }
            },
            { label: "Walk away.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Old Barnaby",
        role: f.barnaby === "helped" ? "Grateful Elder" : "Broken Beggar",
        portrait: "beggar",
        text: f.barnaby === "helped"
          ? "Bless your golden heart, Hero! May the Twin Moons shield you."
          : "Please... don't hurt me again!",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "villager") {
      return {
        speaker: "Ashbrook Villager",
        role: "Townsfolk",
        portrait: "villager",
        text: isGood
          ? "Look! It's our Champion! Folks say you're even helping Caretaker Bram and Innkeeper Maeve — and shops lowered their prices for you!"
          : isEvil
          ? "Those horns... stay back! Merchants raised prices 20% out of sheer terror!"
          : "Between the highlands to the north, Sunken Fen to the southeast, and bandits at the Mill, there's work for an adventurer everywhere.",
        choices: [{ label: "Move along.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "mara") {
      const bladeCost = formatCost(f.charter === "mara" ? 28 : 40, state.morality);
      const armorCost = formatCost(35, state.morality);
      const choices = [];
      if (f.sq_crateTaken && !f.sq_crateDelivered) {
        choices.push({
          label: "Deliver Smuggler's Cove Guild Tools (+4 Sword Attack)",
          tag: "Side Quest · Tactical",
          tagClass: "tactical",
          action: () => {
            f.sq_crateDelivered = "mara";
            state.atk += 4;
            SFX.decision();
            api.addConsequence("Delivered salvaged Guild tools to Mara (+4 Attack).");
            api.toast("Mara forged your blade stronger (+4 Attack)!", "decision");
            api.openDialogue("mara");
          }
        });
      }
      choices.push(
        {
          label: "Tempered Broadsword (+5 Attack)",
          tag: `${bladeCost}g`,
          disabled: f.boughtBlade || state.gold < bladeCost,
          action: () => {
            state.gold -= bladeCost;
            state.atk += 5;
            f.boughtBlade = true;
            SFX.coin();
            api.toast("Bought Tempered Broadsword (+5 Attack)!", "decision");
            api.openDialogue("mara");
          }
        },
        {
          label: "Reinforced Brigandine (+25 Max HP & Full Heal)",
          tag: `${armorCost}g`,
          disabled: f.boughtArmor || state.gold < armorCost,
          action: () => {
            state.gold -= armorCost;
            state.maxHp += 25;
            state.hp = state.maxHp;
            f.boughtArmor = true;
            SFX.coin();
            api.toast("Bought Reinforced Brigandine (+25 Max HP)!", "decision");
            api.openDialogue("mara");
          }
        },
        { label: "Leave Forge.", action: () => api.closeDialogue() }
      );
      return {
        speaker: "Mara the Smith",
        role: "Master Blacksmith",
        portrait: "blacksmith",
        text: isGood
          ? "An honor to forge for a true Hero! You get 15% off everything here."
          : isEvil
          ? "Don't start trouble in my smithy. Prices are 20% higher."
          : "Need sharper steel or sturdier mail?",
        choices
      };
    }

    if (talkId === "corin") {
      const potCost = formatCost(f.charter === "corin" ? 12 : 18, state.morality);
      const willCost = formatCost(32, state.morality);
      const choices = [];
      if ((f.herbCount || 0) >= 3 && !f.sq_herbsDone) {
        choices.push({
          label: "Deliver 3 Moonpetals to heal Ashbrook's sick (+25g, +2 Potions)",
          tag: "Side Quest · Moral",
          tagClass: "moral-good",
          action: () => {
            f.sq_herbsDone = "corin";
            state.gold += 25;
            state.potions += 2;
            api.changeMorality(10, "Moonpetal Medicine");
            api.addConsequence("Brought 3 Moonpetals to Corin to brew fever remedies.");
            api.openDialogue("corin");
          }
        });
      }
      choices.push(
        {
          label: "Buy Healing Draught (+1 Potion)",
          tag: `${potCost}g`,
          disabled: state.gold < potCost,
          action: () => {
            state.gold -= potCost;
            state.potions += 1;
            SFX.coin();
            api.toast("Bought Healing Draught!", "decision");
            api.openDialogue("corin");
          }
        },
        {
          label: "Sapphire Will Focus (+25 Max Will & +4 Spell Power)",
          tag: `${willCost}g`,
          disabled: f.boughtWillFocus || state.gold < willCost,
          action: () => {
            state.gold -= willCost;
            state.maxWill += 25;
            state.will = state.maxWill;
            state.spellPower += 4;
            f.boughtWillFocus = true;
            SFX.coin();
            api.toast("Willpower Empowered!", "decision");
            api.openDialogue("corin");
          }
        },
        { label: "Done.", action: () => api.closeDialogue() }
      );
      return {
        speaker: "Corin the Alchemist",
        role: "Potion Brewer",
        portrait: "alchemist",
        text: (!f.sq_herbsDone ? `If you find 3 glowing Moonpetals in Whispering Woods (${f.herbCount || 0}/3), bring them to me!\n\n` : "") +
          (isEvil ? "Keep your eyes off my shelves — +20% markup." : "Potions mend flesh; Will charms sharpen the mind."),
        choices
      };
    }

    // SIDE QUEST: Maeve (Tavern Feast + Smuggler Spices)
    if (talkId === "maeve") {
      const choices = [];
      if (f.sq_crateTaken && !f.sq_crateDelivered) {
        choices.push({
          label: "Deliver Smuggler's Cove Rare Spices (+40g, +2 Potions)",
          tag: "Side Quest · Tactical",
          tagClass: "tactical",
          action: () => {
            f.sq_crateDelivered = "maeve";
            state.gold += 40;
            state.potions += 2;
            SFX.coin();
            api.addConsequence("Sold salvaged cove spices to Ashbrook Tavern (+40g, +2 Potions).");
            api.toast("Maeve paid 40g & 2 Potions for the spices!", "decision");
            api.openDialogue("maeve");
          }
        });
      }
      if (!f.sq_feast) {
        choices.push(
          {
            label: "Sponsor a warm feast for Ashbrook's orphans (Cost: 25g)",
            tag: "Cost: 25g · Moral",
            tagClass: "moral-good",
            disabled: state.gold < 25,
            action: () => {
              state.gold -= 25;
              f.sq_feast = "sponsored";
              state.hp = state.maxHp;
              state.will = state.maxWill;
              api.changeMorality(18, "Sponsored Orphan Feast");
              api.addConsequence("Sponsored a warm tavern feast for Ashbrook's orphans.");
              api.closeDialogue();
            }
          },
          {
            label: "Slip Maeve's till while rigging the ale barrels (+45g)",
            tag: "+45g · Moral",
            tagClass: "moral-evil",
            action: () => {
              state.gold += 45;
              f.sq_feast = "robbed";
              api.changeMorality(-15, "Skimmed Tavern Till");
              api.addConsequence("Watered the tavern ale and robbed Innkeeper Maeve.");
              api.closeDialogue();
            }
          }
        );
      }
      choices.push({ label: "Leave Tavern.", action: () => api.closeDialogue() });
      return {
        speaker: "Innkeeper Maeve",
        role: "Ashbrook Tavern",
        portrait: "innkeeper",
        text: !f.sq_feast
          ? "Winter's been harsh on the orphans behind the inn. For 25 gold I can cook a proper feast for all of them — or are you just eyeing the cellar?"
          : "Good ale and warm hearths keep Ashbrook alive. Watch the roads outside town!",
        choices
      };
    }

    // SIDE QUEST: Caretaker Bram (Haunted Crypt)
    if (talkId === "bram") {
      if (!f.sq_crypt) {
        return {
          speaker: "Caretaker Bram",
          role: "Graveyard Keeper",
          portrait: "caretaker",
          text: "Thank the stars! Risen Shades have been haunting these headstones since dusk! Drive them back for me, please!",
          choices: [
            {
              label: "I'll clear the Haunted Crypt now.",
              tag: "Side Quest",
              tagClass: "tactical",
              action: () => {
                f.sq_crypt = "active";
                api.spawnZoneEnemies();
                api.toast("Risen Shades emerged in the Graveyard!", "decision");
                SFX.slash();
                api.closeDialogue();
              }
            },
            { label: "Not right now.", action: () => api.closeDialogue() }
          ]
        };
      }
      if (f.sq_crypt === "active") {
        return {
          speaker: "Caretaker Bram",
          role: "Graveyard Keeper",
          portrait: "caretaker",
          text: "Watch out — those ghosts are still prowling between the gravestones west of here!",
          choices: [{ label: "On it!", action: () => api.closeDialogue() }]
        };
      }
      if (f.sq_crypt === "cleared") {
        return {
          speaker: "Caretaker Bram",
          role: "Graveyard Keeper",
          portrait: "caretaker",
          text: "The ghosts are banished! Look — one of them dropped a buried Noble's Signet Ring. Will you consecrate the graves or pocket the ring?",
          choices: [
            {
              label: "Consecrate the graves & return the ring (+15 Max HP)",
              tag: "Moral",
              tagClass: "moral-good",
              action: () => {
                f.sq_crypt = "consecrated";
                state.maxHp += 15;
                state.hp = state.maxHp;
                api.changeMorality(15, "Consecrated Ashbrook Crypt");
                api.addConsequence("Consecrated the Haunted Crypt (+15 Max HP).");
                api.closeDialogue();
              }
            },
            {
              label: "Pocket the Noble's Signet Ring (+45g, +2 Attack)",
              tag: "+45g · Moral",
              tagClass: "moral-evil",
              action: () => {
                f.sq_crypt = "looted";
                state.gold += 45;
                state.atk += 2;
                api.changeMorality(-15, "Looted Noble's Grave");
                api.addConsequence("Kept the buried Noble's Signet Ring (+45g, +2 Attack).");
                api.closeDialogue();
              }
            }
          ]
        };
      }
      return {
        speaker: "Caretaker Bram",
        role: "Graveyard Keeper",
        portrait: "caretaker",
        text: f.sq_crypt === "consecrated"
          ? "The graveyard rests peacefully under Twin-Moon light."
          : "You took the dead man's ring... I only hope his spirit doesn't follow you.",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "aldous") {
      if (!f.aldousResolved) {
        if (!f.metVance) {
          return {
            speaker: "Mayor Aldous",
            role: "Town Mayor",
            portrait: "mayor",
            text: "Speak with Guildmaster Vance across the square first — the Guild coordinates Ashbrook's defense.",
            choices: [{ label: "I'll check with Vance.", action: () => api.closeDialogue() }]
          };
        }
        return {
          speaker: "Mayor Aldous",
          role: "Town Mayor",
          portrait: "mayor",
          text:
            "Keep your voice down! I diverted 80 gold from wall repairs to hire covert scouts tracking Malakor.\n" +
            "If I keep the remaining coin hidden, I can raise iron barricades and send Captain Brann to Hollow Citadel. What will you do?",
          choices: [
            {
              label: "Keep his secret & fortify Ashbrook Gate (Brann joins Hollow Citadel)",
              tag: "Pragmatic Decision",
              tagClass: "tactical",
              action: () => {
                f.aldousResolved = "fortified";
                f.aldousSecret = "fortified";
                api.addConsequence("Kept Aldous's secret; fortified Ashbrook & gained Captain Brann's aid.");
                api.toast("Decision: Ashbrook Fortified!", "decision");
                SFX.decision();
                api.closeDialogue();
              }
            },
            {
              label: "Expose Aldous publicly for honesty (+1 Potion, no barricades)",
              tag: "Political Decision",
              tagClass: "tactical",
              action: () => {
                f.aldousResolved = "exposed";
                f.aldousSecret = "exposed";
                state.potions += 1;
                api.addConsequence("Exposed Aldous's ledger; honest council took over.");
                api.toast("Decision: Aldous Exposed!", "decision");
                SFX.decision();
                api.closeDialogue();
              }
            },
            {
              label: "Blackmail Aldous for 75g hush money",
              tag: "+75g · Moral",
              tagClass: "moral-evil",
              action: () => {
                f.aldousResolved = "blackmailed";
                f.aldousSecret = "blackmailed";
                state.gold += 75;
                api.changeMorality(-18, "Blackmailed Mayor Aldous");
                api.addConsequence("Extorted 75g from Mayor Aldous.");
                api.closeDialogue();
              }
            }
          ]
        };
      }
      return {
        speaker: "Mayor Aldous",
        role: "Town Mayor",
        portrait: "mayor",
        text: f.aldousResolved === "fortified"
          ? "Captain Brann awaits your call at Hollow Citadel."
          : f.aldousResolved === "exposed"
          ? "The council stripped my seal, yet the town knows the truth."
          : "Take your tainted coin and leave me.",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "guard") {
      return {
        speaker: "Captain Brann",
        role: "Fortified Watch",
        portrait: "guard",
        text: "Barricades are locked tight! My watchmen will meet you inside Hollow Citadel's sanctum.",
        choices: [{ label: "See you there.", action: () => api.closeDialogue() }]
      };
    }

    // WOODS: Lyra, Shrine, Ranger Kael & Hound
    if (talkId === "lyra_woods") {
      return {
        speaker: "Merchant Lyra",
        role: "Trapped Peddler",
        portrait: "merchant",
        text: "Thank the stars! Wolves cornered my spice wagon here in Whispering Woods. Help me reach Ashbrook Square!",
        choices: [
          {
            label: "Escort Lyra safely to Ashbrook (free)",
            tag: "Moral",
            tagClass: "moral-good",
            action: () => {
              f.lyra = "saved";
              api.changeMorality(18, "Rescued Merchant Lyra");
              api.addConsequence("Rescued Merchant Lyra; she opened a relic stall in Ashbrook.");
              api.closeDialogue();
            }
          },
          {
            label: "Demand 35g 'protection fee'",
            tag: "+35g · Moral",
            tagClass: "moral-evil",
            action: () => {
              f.lyra = "extorted";
              state.gold += 35;
              api.changeMorality(-15, "Extorted Merchant Lyra");
              api.addConsequence("Extorted 35g from Merchant Lyra.");
              api.closeDialogue();
            }
          },
          {
            label: "Scare her off and loot her entire wagon",
            tag: "+60g · Moral",
            tagClass: "moral-evil",
            action: () => {
              f.lyra = "looted";
              state.gold += 60;
              api.changeMorality(-25, "Plundered Lyra's Wagon");
              api.addConsequence("Plundered Lyra's spice wagon (+60g).");
              api.closeDialogue();
            }
          }
        ]
      };
    }

    if (talkId === "lyra_town") {
      const relicCost = formatCost(45, state.morality);
      return {
        speaker: "Merchant Lyra",
        role: "Relic Peddler",
        portrait: "merchant",
        text: "I'll never forget your kindness in the woods! Here's my finest relic.",
        choices: [
          {
            label: "Buy Sun-Moon Amulet (+15 Max HP, +3 Attack, +3 Spell)",
            tag: `${relicCost}g`,
            disabled: f.boughtRelic || state.gold < relicCost,
            action: () => {
              state.gold -= relicCost;
              state.maxHp += 15;
              state.hp = Math.min(state.maxHp, state.hp + 25);
              state.atk += 3;
              state.spellPower += 3;
              f.boughtRelic = true;
              SFX.coin();
              api.toast("Equipped Sun-Moon Amulet!", "decision");
              api.openDialogue("lyra_town");
            }
          },
          { label: "Maybe later.", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "kael") {
      if (!f.sq_houndDone) {
        return {
          speaker: "Ranger Kael",
          role: "Forest Hermit",
          portrait: "hermit",
          text: f.sq_houndFound === "healed"
            ? "Bracken came bounding home, tail wagging! You saved my oldest friend — let me teach you the Ranger's Edge (+3 Attack)!"
            : "My hound Bracken ran off toward the Wolf Den in the northeast corner of Whispering Woods! Bring him back alive and I'll teach you my bladework.",
          choices: [
            ...(f.sq_houndFound === "healed" ? [{
              label: "Learn Ranger's Edge (+3 Sword Attack)",
              tag: "Reward",
              tagClass: "moral-good",
              action: () => {
                f.sq_houndDone = "saved";
                state.atk += 3;
                SFX.decision();
                api.toast("+3 Attack (Ranger's Edge)!", "good");
                api.closeDialogue();
              }
            }] : []),
            { label: "I'll look for Bracken.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Ranger Kael",
        role: "Forest Hermit",
        portrait: "hermit",
        text: f.sq_houndDone === "saved"
          ? "Bracken's sleeping peacefully by the hearth. Safe travels, friend."
          : "Wait... that's just Bracken's collar. You didn't even try to help him, did you?",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "hound") {
      return {
        speaker: "Injured Hound (Bracken)",
        role: "Kael's Companion",
        portrait: "hound",
        text: "The brown hound whimpers softly by the den rocks, nursing a wolf-bitten paw.",
        choices: [
          {
            label: "Use 1 Potion to mend Bracken's wound & guide him home",
            tag: "1 Potion · Moral",
            tagClass: "moral-good",
            disabled: state.potions < 1,
            action: () => {
              state.potions -= 1;
              f.sq_houndFound = "healed";
              f.sq_houndDone = "saved";
              state.atk += 3;
              api.changeMorality(15, "Saved Kael's Hound");
              api.addConsequence("Healed Ranger Kael's hound; learned Ranger's Edge (+3 Attack).");
              api.closeDialogue();
            }
          },
          {
            label: "Snatch his silver collar & leave him in the den (+35g)",
            tag: "+35g · Moral",
            tagClass: "moral-evil",
            action: () => {
              state.gold += 35;
              f.sq_houndDone = "abandoned";
              api.changeMorality(-18, "Abandoned Injured Hound");
              api.addConsequence("Stole Bracken's collar and left him in the Wolf Den.");
              api.closeDialogue();
            }
          },
          { label: "Step back.", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "shrine") {
      if (!f.shrine) {
        return {
          speaker: "Shrine of Twin Moons",
          role: "Ancient Altar",
          portrait: "alchemist",
          text:
            "Moss clings to the twin-moon monolith.\n" +
            "• Dawn's Oath: Offer 20g in purity (+25 Max HP & full heal).\n" +
            "• Ash's Pact: Spill blood upon the stone (+5 Attack & Shadow Drain lifesteal).",
          choices: [
            {
              label: "Purify the Shrine with 20g offering",
              tag: "Cost: 20g · Moral",
              tagClass: "moral-good",
              disabled: state.gold < 20,
              action: () => {
                state.gold -= 20;
                f.shrine = "good";
                state.maxHp += 25;
                state.hp = state.maxHp;
                state.will = state.maxWill;
                api.changeMorality(25, "Purified Twin-Moon Shrine");
                api.addConsequence("Purified the Twin-Moon Shrine (+25 Max HP).");
                api.closeDialogue();
              }
            },
            {
              label: "Desecrate the Shrine in dark blood",
              tag: "-15 HP · Moral",
              tagClass: "moral-evil",
              disabled: state.hp <= 16,
              action: () => {
                state.hp -= 15;
                f.shrine = "evil";
                state.atk += 5;
                state.lifesteal = true;
                api.changeMorality(-30, "Desecrated Twin-Moon Shrine");
                api.addConsequence("Corrupted the Twin-Moon Shrine (+5 Attack & Lifesteal).");
                api.closeDialogue();
              }
            },
            { label: "Leave untouched.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Shrine of Twin Moons",
        role: f.shrine === "good" ? "Radiant Sanctuary" : "Bleeding Altar",
        portrait: "alchemist",
        text: f.shrine === "good"
          ? "Golden lilies bloom around the pedestal. Resting here restores Health and Will."
          : "Crimson runes hum with hungry power.",
        choices: [
          ...(f.shrine === "good" ? [{
            label: "Rest at Radiant Shrine (Restore HP & Will)",
            action: () => {
              state.hp = state.maxHp;
              state.will = state.maxWill;
              SFX.spellGood();
              api.toast("Restored by Golden Light!", "good");
              api.closeDialogue();
            }
          }] : []),
          { label: "Step away.", action: () => api.closeDialogue() }
        ]
      };
    }

    // OLD MILL CROSSING: Thomas, Garrick, Smuggler Pip
    if (talkId === "thomas") {
      return {
        speaker: "Miller Thomas",
        role: "Grain Miller",
        portrait: "miller",
        text: !f.millOutcome
          ? "Garrick and his Redfangs across the road demand half my harvest or they'll torch the Mill!"
          : f.millOutcome === "truce"
          ? "Ten percent grain to those brigands stings, yet the sails keep turning."
          : "The Mill is safe and Ashbrook won't starve!",
        choices: [{ label: "Take care.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "garrick") {
      if (f.millBattleActive) {
        return {
          speaker: "Captain Garrick",
          role: "Bandit Leader",
          portrait: "bandit",
          text: "No more talk — cut down my raiders if you can!",
          choices: [{ label: "Draw steel!", action: () => api.closeDialogue() }]
        };
      }
      if (!f.millOutcome) {
        return {
          speaker: "Captain Garrick",
          role: "Bandit Leader",
          portrait: "bandit",
          text: "This crossing belongs to the Redfangs. Old Thomas pays up or we burn his mill to cinders. What's your play?",
          choices: [
            {
              label: "Pay Garrick 40g out of pocket for peace (+15 Max HP)",
              tag: "Cost: 40g · Moral",
              tagClass: "moral-good",
              disabled: state.gold < 40,
              action: () => {
                state.gold -= 40;
                f.millOutcome = "paid";
                state.maxHp += 15;
                state.hp = Math.min(state.maxHp, state.hp + 15);
                api.changeMorality(15, "Bought Peace at the Mill");
                api.addConsequence("Paid off Garrick peacefully; Thomas gifted his Heirloom (+15 Max HP).");
                api.closeDialogue();
              }
            },
            {
              label: "Fight Garrick's Raiders to defend the Mill!",
              tag: "Combat · Moral",
              tagClass: "moral-good",
              action: () => {
                f.millBattleActive = true;
                api.spawnZoneEnemies();
                api.toast("Raiders attack! Defeat them!", "decision");
                SFX.slash();
                api.closeDialogue();
              }
            },
            {
              label: "Broker a Pragmatic Truce: 10% grain toll for bridge protection",
              tag: "Tactical Decision",
              tagClass: "tactical",
              action: () => {
                f.millOutcome = "truce";
                api.addConsequence("Brokered Mill Truce: Raiders guard the bridge & join you at Citadel.");
                api.toast("Decision: Pragmatic Truce Sealed!", "decision");
                SFX.decision();
                api.closeDialogue();
              }
            },
            {
              label: "Join Garrick and torch the Mill (+75g)",
              tag: "+75g · Moral",
              tagClass: "moral-evil",
              action: () => {
                f.millOutcome = "burned";
                state.gold += 75;
                api.changeMorality(-30, "Burned the Old Mill");
                api.addConsequence("Helped Garrick burn the Old Mill (+75g).");
                api.closeDialogue();
              }
            }
          ]
        };
      }
      return {
        speaker: "Captain Garrick",
        role: f.millOutcome === "truce" ? "Bridge Watch" : "Redfang Boss",
        portrait: "bandit",
        text: "A deal's a deal. My boys have your back inside Hollow Citadel.",
        choices: [{ label: "Stay sharp.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "pip") {
      const choices = [];
      if ((f.herbCount || 0) >= 3 && !f.sq_herbsDone) {
        choices.push({
          label: "Sell 3 Moonpetals on the black market (+55g)",
          tag: "+55g · Moral",
          tagClass: "moral-evil",
          action: () => {
            f.sq_herbsDone = "pip";
            state.gold += 55;
            api.changeMorality(-12, "Sold Herbs to Smuggler");
            api.addConsequence("Sold Whispering Woods Moonpetals to Smuggler Pip (+55g).");
            api.openDialogue("pip");
          }
        });
      }
      choices.push({ label: "Move on.", action: () => api.closeDialogue() });
      return {
        speaker: "Smuggler Pip",
        role: "River Broker",
        portrait: "smuggler",
        text:
          (!f.sq_crateTaken
            ? "My river barge sank east of here in Smuggler's Cove (SE corner of this map). Grab the sunken crate — whoever you deliver its tools or spices to in Ashbrook will reward you handsomely.\n\n"
            : "You grabbed the crate! Take the tools to Mara or the spices to Maeve.\n\n") +
          ((f.herbCount || 0) >= 3 && !f.sq_herbsDone ? "Also, I'll pay 55 gold cash for those Moonpetals you're carrying — no questions asked." : ""),
        choices
      };
    }

    // HIGHLANDS: Dain, Mine, Elara, Beacon
    if (talkId === "dain") {
      return {
        speaker: "Foreman Dain",
        role: "Quarry Master",
        portrait: "miner",
        text: !f.sq_mineDone
          ? "A rockslide sealed the Collapsed Mine right behind me! Two miners are trapped inside — inspect the mine entrance once you're ready to clear the rubble (and watch for the Quarry Golem!)."
          : f.sq_mineDone === "rescued"
          ? "You saved my lads! Every pickaxe in Frostcrest salutes you!"
          : "You ran off with that Moon-Sapphire while my men choked on dust... curse you!",
        choices: [{ label: "Understood.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "mine") {
      if (f.sq_mineDone) {
        return {
          speaker: "Frostcrest Mine",
          role: "Mine Shaft",
          portrait: "miner",
          text: f.sq_mineDone === "rescued"
            ? "Timber beams shore up the cleared shaft safely."
            : "The shaft is caved in completely.",
          choices: [{ label: "Step back.", action: () => api.closeDialogue() }]
        };
      }
      return {
        speaker: "Collapsed Mine Entrance",
        role: "Frostcrest Quarry",
        portrait: "miner",
        text: "You hear miners coughing behind fallen boulders — while a glittering uncut Moon-Sapphire gleams in a side fissure about to collapse!",
        choices: [
          {
            label: "Dig out the trapped miners first (+40g, +20 Max HP)",
            tag: "Side Quest · Moral",
            tagClass: "moral-good",
            action: () => {
              f.sq_mineDone = "rescued";
              state.gold += 40;
              state.maxHp += 20;
              state.hp = Math.min(state.maxHp, state.hp + 20);
              api.changeMorality(20, "Rescued Frostcrest Miners");
              api.addConsequence("Rescued the trapped miners at Frostcrest Quarry (+20 Max HP).");
              api.closeDialogue();
            }
          },
          {
            label: "Snatch the Moon-Sapphire before the tunnel caves in (+80g, +5 Spell)",
            tag: "+80g · Moral",
            tagClass: "moral-evil",
            action: () => {
              f.sq_mineDone = "looted";
              state.gold += 80;
              state.spellPower += 5;
              api.changeMorality(-25, "Abandoned Trapped Miners");
              api.addConsequence("Seized the Moon-Sapphire and left Frostcrest miners buried.");
              api.closeDialogue();
            }
          },
          { label: "Leave for now.", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "elara") {
      return {
        speaker: "Scout Elara",
        role: "Ridge Watcher",
        portrait: "guard",
        text: f.sq_beacon === "lit"
          ? "The Frostcrest Pyre burns bright! Ashbrook rangers saw the signal and are harrying Malakor's shades at Hollow Citadel!"
          : "Our Signal Beacon stands just northeast of here. Light it so our border scouts can ambush Malakor's outer shades before you reach Hollow Citadel!",
        choices: [{ label: "Got it.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "beacon") {
      if (f.sq_beacon === "lit") {
        return {
          speaker: "Signal Beacon",
          role: "Lit Watchfire",
          portrait: "guard",
          text: "Flames roar skyward, warning the entire valley.",
          choices: [{ label: "Warm hands.", action: () => api.closeDialogue() }]
        };
      }
      return {
        speaker: "Frostcrest Signal Beacon",
        role: "Unlit Pyre",
        portrait: "guard",
        text: "Dry pine pitch is stacked inside the iron brazier. Lighting it will alert Ashbrook scouts to weaken Malakor's citadel garrison.",
        choices: [
          {
            label: "Ignite the Signal Beacon!",
            tag: "Side Quest · Tactical",
            tagClass: "tactical",
            action: () => {
              f.sq_beacon = "lit";
              SFX.decision();
              api.addConsequence("Lit the Frostcrest Signal Beacon; scouts thinned Citadel shades.");
              api.toast("Signal Beacon Lit! Citadel defenses weakened!", "decision");
              api.closeDialogue();
            }
          },
          { label: "Leave unlit.", action: () => api.closeDialogue() }
        ]
      };
    }

    // MARSH: Morwen & Belltower
    if (talkId === "morwen") {
      if (!f.sq_witchDone) {
        const w = f.wispCount || 0;
        if (w < 3) {
          return {
            speaker: "Morwen",
            role: "Bog-Witch of Sunken Fen",
            portrait: "witch",
            text: `Hehehe... bring me 3 glowing Wisp Essences from the marsh islands (${w}/3 collected). Together we can distill either a Purifying Tonic or Hexblade Oil!`,
            choices: [{ label: "I'll gather the wisps.", action: () => api.closeDialogue() }]
          };
        }
        return {
          speaker: "Morwen",
          role: "Bog-Witch of Sunken Fen",
          portrait: "witch",
          text: "All 3 Wisp Essences! Now choose what we brew in my cauldron:",
          choices: [
            {
              label: "Brew Purifying Tonic for Ashbrook (+25 Max Will & heal)",
              tag: "Side Quest · Moral",
              tagClass: "moral-good",
              action: () => {
                f.sq_witchDone = "purified";
                state.maxWill += 25;
                state.will = state.maxWill;
                api.changeMorality(15, "Brewed Purifying Tonic");
                api.addConsequence("Used Fen wisps to brew a Purifying Tonic (+25 Max Will).");
                api.closeDialogue();
              }
            },
            {
              label: "Forge Wicked Hexblade Oil (+6 Sword Attack)",
              tag: "Side Quest · Moral",
              tagClass: "moral-evil",
              action: () => {
                f.sq_witchDone = "hexblade";
                state.atk += 6;
                api.changeMorality(-15, "Forged Hexblade Oil");
                api.addConsequence("Forged Hexblade Oil from Fen wisps (+6 Attack).");
                api.closeDialogue();
              }
            }
          ]
        };
      }
      return {
        speaker: "Morwen",
        role: "Bog-Witch of Sunken Fen",
        portrait: "witch",
        text: "The fen remembers every bargain made in the mist.",
        choices: [{ label: "Farewell.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "belltower") {
      if (f.sq_bellDone) {
        return {
          speaker: "Sunken Belltower",
          role: "Fen Landmark",
          portrait: "caretaker",
          text: f.sq_bellDone === "rung"
            ? "A gentle chime still echoes across the dark water."
            : "The shattered bronze bell lies silent in the mud.",
          choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
        };
      }
      return {
        speaker: "Sunken Belltower",
        role: "Ancient Relic",
        portrait: "caretaker",
        text: "A gilded bronze bell hangs above the bog. Ringing it brings peace to wandering spirits; cracking it yields rare cursed bronze.",
        choices: [
          {
            label: "Ring the Bell of Mercy (+15 Max HP)",
            tag: "Side Quest · Moral",
            tagClass: "moral-good",
            action: () => {
              f.sq_bellDone = "rung";
              state.maxHp += 15;
              state.hp = Math.min(state.maxHp, state.hp + 20);
              api.changeMorality(15, "Rang the Bell of Mercy");
              api.addConsequence("Rang the Sunken Belltower of Mercy (+15 Max HP).");
              api.closeDialogue();
            }
          },
          {
            label: "Shatter the bell and harvest its bronze (+65g)",
            tag: "+65g · Moral",
            tagClass: "moral-evil",
            action: () => {
              f.sq_bellDone = "cracked";
              state.gold += 65;
              api.changeMorality(-20, "Shattered Sacred Bell");
              api.addConsequence("Cracked the Sunken Belltower for cursed bronze (+65g).");
              api.closeDialogue();
            }
          },
          { label: "Step away.", action: () => api.closeDialogue() }
        ]
      };
    }

    // RUINS: Courier Tomas & Malakor Finale
    if (talkId === "courier") {
      if (!f.sq_courierDone) {
        return {
          speaker: "Scout Tomas",
          role: "Wounded Courier",
          portrait: "courier",
          text: "Ugh... Malakor's shades cut me down at the gate. Please — take this letter to my sister in Ashbrook... and if you have a spare Potion...",
          choices: [
            {
              label: "Give Tomas 1 Potion & promise to deliver his letter (+25 Max Will)",
              tag: "1 Potion · Moral",
              tagClass: "moral-good",
              disabled: state.potions < 1,
              action: () => {
                state.potions -= 1;
                f.sq_courierDone = "saved";
                state.maxWill += 25;
                state.will = state.maxWill;
                api.changeMorality(15, "Saved Wounded Courier");
                api.addConsequence("Healed Scout Tomas and swore to deliver his letter.");
                api.closeDialogue();
              }
            },
            {
              label: "Take his rations & 20g instead",
              tag: "+1 Potion, +20g · Moral",
              tagClass: "moral-evil",
              action: () => {
                state.potions += 1;
                state.gold += 20;
                f.sq_courierDone = "robbed";
                api.changeMorality(-12, "Robbed Wounded Courier");
                api.addConsequence("Looted Scout Tomas's pack at Hollow Citadel.");
                api.closeDialogue();
              }
            },
            { label: "Press onward.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Scout Tomas",
        role: "Citadel Gate",
        portrait: "courier",
        text: f.sq_courierDone === "saved"
          ? "Thank you... go end Malakor!"
          : "You cold-blooded monster...",
        choices: [{ label: "Move on.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "malakor") {
      if (f.malakorBattleActive) {
        return {
          speaker: "Malakor",
          role: "Hollow Warden",
          portrait: "malakor",
          text: "Steel and Will! Let the Moonlit Altar judge which of us endures!",
          choices: [{ label: "Fight!", action: () => api.closeDialogue() }]
        };
      }

      if (f.malakorDefeated) {
        return {
          speaker: "Moonlit Altar",
          role: "Heart of Hollow Citadel",
          portrait: "malakor",
          text: "Malakor lies defeated before the humming Moonlit Altar. Choose the valley's fate:",
          choices: [
            {
              label: "Shatter the Moonlit Altar in radiant light",
              tag: "Moral",
              tagClass: "moral-good",
              action: () => {
                api.changeMorality(25, "Shattered the Shadow Altar");
                api.finishEnding("shatter");
              }
            },
            {
              label: "Bind the Altar with an Oath of Balance",
              tag: "Fateful Choice",
              tagClass: "tactical",
              action: () => api.finishEnding("seal")
            },
            {
              label: "Claim the Hollow Crown for yourself",
              tag: "Moral",
              tagClass: "moral-evil",
              action: () => {
                api.changeMorality(-35, "Claimed the Hollow Crown");
                api.finishEnding("crown");
              }
            }
          ]
        };
      }

      const choices = [
        {
          label: "Draw your blade and fight Malakor!",
          tag: "Final Battle",
          tagClass: "tactical",
          action: () => {
            f.malakorBattleActive = true;
            api.spawnZoneEnemies();
            api.toast("Final Battle: Defeat Malakor!", "decision");
            SFX.slash();
            api.closeDialogue();
          }
        }
      ];

      if (state.morality >= 45) {
        choices.push({
          label: "[Pure Heart] Banish the Hollow curse through your Radiant Halo",
          tag: "Good Path",
          tagClass: "moral-good",
          action: () => {
            f.malakorDefeated = true;
            api.changeMorality(15, "Radiant Banishment");
            api.openDialogue("malakor");
          }
        });
      }
      if (state.morality <= -45) {
        choices.push({
          label: "[Dread Reputation] Force Malakor to kneel!",
          tag: "Evil Path",
          tagClass: "moral-evil",
          action: () => {
            f.malakorDefeated = true;
            api.changeMorality(-15, "Dominated Malakor");
            api.openDialogue("malakor");
          }
        });
      }
      choices.push({ label: "Prepare a bit longer.", action: () => api.closeDialogue() });

      return {
        speaker: "Malakor",
        role: "Hollow Warden",
        portrait: "malakor",
        text:
          "So, the wanderer of Ashbrook reaches the Moonlit Altar.\n" +
          (f.aldousSecret === "fortified" ? "I see Captain Brann's steel beside you. " : "") +
          (f.millOutcome === "truce" || f.millOutcome === "burned" ? "And even Garrick's cutthroats march under your banner. " : "") +
          (f.sq_beacon === "lit" ? "Your Frostcrest beacon already thinned my outer shades! " : "") +
          "\nDid you come to break this curse, or claim its throne?",
        choices
      };
    }

    if (talkId === "ally_ruins") {
      return {
        speaker: "Sworn Ally",
        role: "Hollow Citadel Vanguard",
        portrait: "guard",
        text: "Engage Malakor and we'll strike alongside you!",
        choices: [{ label: "For Ashbrook!", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "sign_village") {
      return {
        speaker: "Ashbrook Notice Board",
        role: "6-Region Atlas",
        portrait: "guildmaster",
        text:
          "• NORTH: Frostcrest Highlands (Quarry Mine & Signal Ridge)\n" +
          "• EAST: Whispering Woods -> Hollow Citadel\n" +
          "• SOUTH: Old Mill Crossing -> Sunken Fen (East)\n" +
          "• WEST: Ashbrook Graveyard · Touch Waystones to Fast-Travel!",
        choices: [{ label: "Close", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "fountain") {
      return {
        speaker: "Ashbrook Fountain",
        role: "Town Landmark",
        portrait: "villager",
        text: isGood
          ? "Clear water shimmers warmly around your halo."
          : isEvil
          ? "The water darkens as your reflection peers back."
          : "Cool spring water restores weary travelers.",
        choices: [
          {
            label: "Drink & Rest at Fountain (Full HP, Will & Auto-Save)",
            tag: "Safe Spot",
            tagClass: "moral-good",
            action: () => {
              api.restAtSafeSpot("Ashbrook Fountain");
              api.closeDialogue();
            }
          },
          { label: "Leave", action: () => api.closeDialogue() }
        ]
      };
    }

    return null;
  }

  function buildEpilogue(state, finalChoice) {
    const f = state.flags;
    const tier = getAlignmentTier(state.morality);
    const { sideQuests } = getQuestLists(state);
    const completedSide = sideQuests.filter((q) => q.done).length;

    let title = "Pragmatic Guardian of the Oath";
    let summary =
      "Through hard choices across all six regions, Ashbrook endured the encroaching shadow.";

    if (finalChoice === "crown" || state.morality <= -40) {
      title = tier.label === "Dread Fiend" ? "Shadow Tyrant of Ashbrook" : "Lord of the Hollow Crown";
      summary =
        "Under your iron grip, the Moonlit Altar bows to a new master from Frostcrest to Sunken Fen.";
    } else if (finalChoice === "shatter" && state.morality >= 35) {
      title = "Radiant Saint of Ashbrook";
      summary =
        "With the Moonlit Altar shattered in golden light, songs of your halo echo across every road of the valley.";
    }

    const cards = [
      { title: "Soul & Alignment", body: `Final Morality: ${state.morality > 0 ? "+" : ""}${state.morality} (${tier.label}).` },
      { title: "Side Quests Completed", body: `Resolved ${completedSide} of ${sideQuests.length} regional side quests.` },
      { title: "Old Mill & Charter", body: `Charter: ${f.charter || "None"} · Mill: ${f.millOutcome || "Unsettled"}.` },
      { title: "Highlands, Fen & Shrine", body: `Mine: ${f.sq_mineDone || "Untouched"} · Shrine: ${f.shrine || "Untouched"} · Witch: ${f.sq_witchDone || "Untouched"}.` }
    ];

    return { title, summary, cards };
  }

  return {
    getAlignmentTier,
    getPriceMultiplier,
    getQuestHint,
    getQuestLists,
    getNPCQuestMarker,
    getDialogue,
    buildEpilogue
  };
})();
