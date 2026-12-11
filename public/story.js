// Branching Quests, Reactive Dialogue, Shops, Morality & Epilogue System
window.Story = (() => {
  function getAlignmentTier(morality) {
    if (morality >= 60) return { label: "Radiant Saint", kind: "good" };
    if (morality >= 25) return { label: "Noble Hero", kind: "good" };
    if (morality > -25) return { label: "Neutral Wanderer", kind: "neutral" };
    if (morality > -60) return { label: "Wicked Outlaw", kind: "evil" };
    return { label: "Dread Fiend", kind: "evil" };
  }

  function getPriceMultiplier(morality) {
    if (morality >= 25) return 0.85; // 15% Righteous Discount
    if (morality <= -25) return 1.2; // 20% Fear Markup
    return 1.0;
  }

  function formatCost(base, morality) {
    return Math.max(1, Math.round(base * getPriceMultiplier(morality)));
  }

  function getQuestHint(state) {
    const f = state.flags;
    if (!f.metVance) return "Speak with Guildmaster Vance (top-right of Ashbrook Square).";
    if (!f.charter) return "Decide the Town Charter with Guildmaster Vance (Mara vs Corin).";
    if (!f.millOutcome) return "Travel south to Old Mill Crossing to resolve the bandit standoff.";
    if (!f.shrine) return "Explore Whispering Woods (east) and inspect the Twin-Moon Shrine.";
    if (!f.aldousResolved) return "Speak with Mayor Aldous (top-left) about Ashbrook's secret funds.";
    if (!f.endingReached) return "Head east through Whispering Woods to the Hollow Ruins and face Malakor.";
    return "Your legend is carved! Explore Ashbrook or view your Hero Ledger [Tab].";
  }

  function getQuestList(state) {
    const f = state.flags;
    return [
      {
        title: "The Guild Charter",
        done: !!f.charter,
        desc: f.charter === "mara"
          ? "Awarded charter to Mara's Forge (weaponry strengthened)."
          : f.charter === "corin"
          ? "Awarded charter to Corin's Apothecary (willpower & elixirs boosted)."
          : "Speak with Guildmaster Vance to assign Ashbrook's trade charter."
      },
      {
        title: "Old Barnaby's Fate",
        done: !!f.barnaby,
        desc: f.barnaby === "helped"
          ? "You gave Barnaby gold. He now blesses travelers in the square."
          : f.barnaby === "robbed"
          ? "You stole Barnaby's heirloom. Villagers whisper of your cruelty."
          : "Old Barnaby begs near the southern square."
      },
      {
        title: "Ambush in Whispering Woods",
        done: !!f.lyra,
        desc: f.lyra === "saved"
          ? "You rescued Merchant Lyra; she opened a relic stall in Ashbrook."
          : f.lyra === "extorted"
          ? "You demanded half of Lyra's gold before letting her go."
          : f.lyra === "looted"
          ? "You abandoned Lyra and looted her wagon."
          : "Explore Whispering Woods to the east."
      },
      {
        title: "Shrine of Twin Moons",
        done: !!f.shrine,
        desc: f.shrine === "good"
          ? "Purified in golden light (+25 Max HP & Solar Blessing)."
          : f.shrine === "evil"
          ? "Desecrated in shadow blood (+5 Attack & Shadow Drain lifesteal)."
          : "Seek the ancient shrine in northern Whispering Woods."
      },
      {
        title: "Standoff at Old Mill Crossing",
        done: !!f.millOutcome,
        desc: f.millOutcome === "paid"
          ? "Paid off Garrick peacefully; the Mill thrives."
          : f.millOutcome === "defeated"
          ? "Drove off Garrick's raiders by steel; Thomas is safe."
          : f.millOutcome === "truce"
          ? "Brokered a pragmatic grain-tax truce; raiders now guard the river."
          : f.millOutcome === "burned"
          ? "Sided with Garrick and burned the Mill to cinders."
          : "Head south from Ashbrook Square to settle the Mill crisis."
      },
      {
        title: "Mayor Aldous's Secret",
        done: !!f.aldousResolved,
        desc: f.aldousResolved === "exposed"
          ? "Exposed Aldous publicly; town council took over without barricades."
          : f.aldousResolved === "fortified"
          ? "Kept the secret and fortified Ashbrook Gate with Captain Brann."
          : f.aldousResolved === "blackmailed"
          ? "Blackmailed Aldous for 75g; town defenses crumbled."
          : "Speak with Mayor Aldous once you've explored the Guild's briefing."
      },
      {
        title: "Reckoning at Hollow Ruins",
        done: !!f.endingReached,
        desc: f.endingReached
          ? `Concluded: ${f.endingTitle || "Legend Sealed"}.`
          : "Enter Hollow Ruins east of Whispering Woods and confront Malakor."
      }
    ];
  }

  // Build dialogue node dynamically for any talkId
  function getDialogue(talkId, state, api) {
    const f = state.flags;
    const align = getAlignmentTier(state.morality);
    const isGood = align.kind === "good";
    const isEvil = align.kind === "evil";

    if (talkId === "vance") {
      f.metVance = true;
      if (!f.charter) {
        return {
          speaker: "Guildmaster Vance",
          role: "Hero's Guild Envoy",
          portrait: "guildmaster",
          text:
            "Welcome to Ashbrook, Hero. Shadows stir in the eastern ruins, and the town can only fund ONE Guild Charter before nightfall.\n\n" +
            "Mara's Forge promises sharper steel. Corin's Apothecary promises stronger Will magic and potions. This is a strategic choice — neither is right or wrong. Who receives the Charter?",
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
            { label: "I need more time to decide.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Guildmaster Vance",
        role: "Hero's Guild Envoy",
        portrait: "guildmaster",
        text: isGood
          ? "Your radiant deeds precede you, Hero. Word in the square says even the birds follow your step. Remember: bandits threaten the Old Mill south of here, and Malakor waits in the eastern Hollow Ruins."
          : isEvil
          ? "That dark aura around you makes the guards uneasy... Yet Ashbrook still needs a blade strong enough to end Malakor in the eastern ruins. Just try not to burn the whole town first."
          : "Ashbrook watches your every move. Head south to the Old Mill or east through Whispering Woods toward the Hollow Ruins.",
        choices: [{ label: "Farewell.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "vance_done") {
      return {
        speaker: "Guildmaster Vance",
        role: "Hero's Guild Envoy",
        portrait: "guildmaster",
        text: "So be it! The Charter is sealed. Also, speak with Mayor Aldous across the square — he's been pacing nervously over the town treasury. And watch the road south to the Old Mill.",
        choices: [{ label: "Understood.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "barnaby") {
      if (!f.barnaby) {
        return {
          speaker: "Old Barnaby",
          role: "Town Beggar",
          portrait: "beggar",
          text: "Spare a crust or a few coins for an old soldier, traveler? Winter took my cottage, and all I have left is my late wife's tarnished silver ring...",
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
            { label: "Walk away without a word.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Old Barnaby",
        role: f.barnaby === "helped" ? "Grateful Elder" : "Broken Beggar",
        portrait: "beggar",
        text: f.barnaby === "helped"
          ? "Bless your golden heart, Hero! Thanks to you, I've a warm hearth again. May the Twin Moons shield you."
          : "Please... don't hurt me again. Take whatever shadows you want, just leave me be!",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "villager") {
      const greeting = isGood
        ? "Look! It's our Champion! Everyone's talking about your halo — Mara and Corin even lowered their prices for you!"
        : isEvil
        ? "Gah! Those horns... those red eyes! Please don't curse my family! Merchants are charging extra just to keep their shutters up!"
        : "Things are tense in Ashbrook. Between the bandits at the Old Mill and whispers from the eastern woods, folks don't know who to trust.";
      return {
        speaker: "Ashbrook Villager",
        role: "Townsfolk",
        portrait: "villager",
        text: greeting + (f.millOutcome === "burned" ? "\n\nAnd smoke still rises from the Old Mill... gods help us." : ""),
        choices: [{ label: "Move along.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "mara") {
      const bladeCost = formatCost(f.charter === "mara" ? 28 : 40, state.morality);
      const armorCost = formatCost(35, state.morality);
      return {
        speaker: "Mara the Smith",
        role: "Master Blacksmith",
        portrait: "blacksmith",
        text: isGood
          ? "An honor to forge for a true Hero! I've knocked 15% off my prices for you."
          : isEvil
          ? "I don't want trouble, demon. My prices are 20% higher — pay up or walk out."
          : "Need sharper steel or sturdier mail? Step up to the anvil.",
        choices: [
          {
            label: `Tempered Broadsword (+5 Attack)`,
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
            label: `Reinforced Brigandine (+25 Max HP & Full Heal)`,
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
          { label: "Leave the Forge.", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "corin") {
      const potCost = formatCost(f.charter === "corin" ? 12 : 18, state.morality);
      const willCost = formatCost(32, state.morality);
      return {
        speaker: "Corin the Alchemist",
        role: "Potion Brewer",
        portrait: "alchemist",
        text: isEvil
          ? "Keep those glowing red eyes off my shelves! Prices are marked up 20% for troublemakers."
          : "Potions mend flesh; Will charms sharpen the mind. What do you need?",
        choices: [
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
              api.toast("Willpower Empowered (+25 Will, +4 Spell)!", "decision");
              api.openDialogue("corin");
            }
          },
          { label: "Done.", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "aldous") {
      if (!f.aldousResolved) {
        if (!f.metVance) {
          return {
            speaker: "Mayor Aldous",
            role: "Town Mayor",
            portrait: "mayor",
            text: "Ah, a traveler. Speak with Guildmaster Vance across the square first — the Guild is coordinating Ashbrook's defense.",
            choices: [{ label: "I'll check with Vance.", action: () => api.closeDialogue() }]
          };
        }
        return {
          speaker: "Mayor Aldous",
          role: "Town Mayor",
          portrait: "mayor",
          text:
            "Keep your voice down! You saw the empty wall-repair chest? I... I diverted 80 gold from the masonry budget to pay covert scouts tracking Malakor.\n\n" +
            "If the council finds out, I'm ruined — yet if I keep the remaining coin hidden, I can raise iron barricades and send Captain Brann with you to the ruins. What will you do?",
          choices: [
            {
              label: "Keep his secret & fund the Gate barricades (Brann joins Hollow Ruins battle)",
              tag: "Pragmatic Decision",
              tagClass: "tactical",
              action: () => {
                f.aldousResolved = "fortified";
                f.aldousSecret = "fortified";
                api.addConsequence("Kept Mayor Aldous's secret; Ashbrook Gate fortified & Brann pledged to aid you.");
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
                api.addConsequence("Exposed Aldous's secret ledger; honest council took over (+1 Potion).");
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
                api.addConsequence("Extorted 75g from Mayor Aldous; town defenses fell apart.");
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
          ? "The barricades are up and Captain Brann stands ready. May the Twin Moons guide your steel."
          : f.aldousResolved === "exposed"
          ? "You ruined my name... yet perhaps Ashbrook deserved the truth more than my pride."
          : "You bled me dry, you vulture. Get out of my sight.",
        choices: [{ label: "Leave.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "guard") {
      return {
        speaker: "Captain Brann",
        role: "Fortified Watch",
        portrait: "guard",
        text: "Barricades are locked tight! Whenever you enter the Hollow Ruins to face Malakor, my watchmen will meet you inside.",
        choices: [{ label: "See you at the Ruins.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "lyra_woods") {
      return {
        speaker: "Merchant Lyra",
        role: "Trapped Peddler",
        portrait: "merchant",
        text: "Thank the stars! Wolves cornered my spice wagon here in the Whispering Woods. Help me get back to Ashbrook Square!",
        choices: [
          {
            label: "Escort Lyra safely to Ashbrook (free)",
            tag: "Moral",
            tagClass: "moral-good",
            action: () => {
              f.lyra = "saved";
              api.changeMorality(18, "Rescued Merchant Lyra");
              api.addConsequence("Rescued Merchant Lyra; she opened a rare relic stall in Ashbrook.");
              api.closeDialogue();
            }
          },
          {
            label: "Demand 35g 'protection fee' before helping",
            tag: "+35g · Moral",
            tagClass: "moral-evil",
            action: () => {
              f.lyra = "extorted";
              state.gold += 35;
              api.changeMorality(-15, "Extorted Merchant Lyra");
              api.addConsequence("Extorted 35g from Merchant Lyra in the woods.");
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
              api.addConsequence("Abandoned Lyra and plundered her spice wagon (+60g).");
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
        text: "I'll never forget your kindness in the woods! Here — I brought rare relics for your journey.",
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

    if (talkId === "shrine") {
      if (!f.shrine) {
        return {
          speaker: "Shrine of Twin Moons",
          role: "Ancient Altar",
          portrait: "alchemist",
          text:
            "Moss clings to the twin-moon monolith. Two inscriptions pulse softly:\n" +
            "• Dawn's Oath: Offer 20 gold in purity to restore the grove (+25 Max HP & full heal).\n" +
            "• Ash's Pact: Spill blood upon the stone to awaken dark fire (+5 Attack & Shadow Drain lifesteal).",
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
                api.addConsequence("Purified the Twin-Moon Shrine (+25 Max HP, Solar blessing).");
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
                api.addConsequence("Corrupted the Twin-Moon Shrine (+5 Attack & Shadow Drain lifesteal).");
                api.closeDialogue();
              }
            },
            { label: "Leave the ancient stone untouched.", action: () => api.closeDialogue() }
          ]
        };
      }
      return {
        speaker: "Shrine of Twin Moons",
        role: f.shrine === "good" ? "Radiant Sanctuary" : "Bleeding Altar",
        portrait: "alchemist",
        text: f.shrine === "good"
          ? "Golden lilies bloom around the pedestal. Resting here restores your Health and Will."
          : "Crimson runes hum with hungry power. Your shadow strikes siphon life.",
        choices: [
          ...(f.shrine === "good" ? [{
            label: "Rest at the Radiant Shrine (Restore HP & Will)",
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

    if (talkId === "thomas") {
      if (!f.millOutcome) {
        return {
          speaker: "Miller Thomas",
          role: "Grain Miller",
          portrait: "miller",
          text: "Thank goodness someone came! Garrick and his raiders are across the clearing demanding half my harvest — or they'll torch the Mill!",
          choices: [{ label: "I'll confront Garrick.", action: () => api.closeDialogue() }]
        };
      }
      return {
        speaker: "Miller Thomas",
        role: "Grain Miller",
        portrait: "miller",
        text: f.millOutcome === "truce"
          ? "Ten percent grain to those brigands stings my ledger, true... yet the blades stay sheathed and the sails still turn."
          : "The Mill is safe and Ashbrook won't starve this winter! Bless you, Hero!",
        choices: [{ label: "Take care, Thomas.", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "garrick") {
      if (f.millBattleActive) {
        return {
          speaker: "Captain Garrick",
          role: "Bandit Leader",
          portrait: "bandit",
          text: "No more talk — cut down my raiders if you think you can!",
          choices: [{ label: "Draw steel!", action: () => api.closeDialogue() }]
        };
      }
      if (!f.millOutcome) {
        return {
          speaker: "Captain Garrick",
          role: "Bandit Leader",
          portrait: "bandit",
          text:
            "Hold it, traveler. This crossing belongs to the Redfangs now. Old Thomas either pays or we burn his mill to cinders.\n\n" +
            "What's your play?",
          choices: [
            {
              label: "Pay Garrick 40g out of pocket to leave the Mill in peace",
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
                api.toast("Raiders attack! Defeat them with [J] or [K]!", "decision");
                SFX.slash();
                api.closeDialogue();
              }
            },
            {
              label: "Broker a Pragmatic Truce: 10% grain toll in exchange for guarding the bridge",
              tag: "Tactical Decision",
              tagClass: "tactical",
              action: () => {
                f.millOutcome = "truce";
                api.addConsequence("Brokered Mill Truce: Redfang Raiders now guard the bridge & aid you at Ruins.");
                api.toast("Decision: Pragmatic Truce Sealed!", "decision");
                SFX.decision();
                api.closeDialogue();
              }
            },
            {
              label: "Join Garrick and torch the Mill for a cut of the plunder",
              tag: "+75g · Moral",
              tagClass: "moral-evil",
              action: () => {
                f.millOutcome = "burned";
                state.gold += 75;
                api.changeMorality(-30, "Burned the Old Mill");
                api.addConsequence("Helped Garrick burn the Old Mill for 75g; Raiders fear & obey you.");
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
        text: f.millOutcome === "truce"
          ? "A deal's a deal. Bridge is safe, and my blades will back you up inside the Hollow Ruins."
          : "Haha! Nothing clears the air like charred timber and heavy coin. My boys have your back in the Ruins.",
        choices: [{ label: "Stay sharp.", action: () => api.closeDialogue() }]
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
          role: "Heart of the Ruins",
          portrait: "malakor",
          text:
            "Malakor lies defeated before the humming Moonlit Altar. Its ancient crystal awaits your final verdict:\n\n" +
            "• Shatter the Altar (+25 Good) to free Ashbrook forever.\n" +
            "• Seal the Altar calmly (Neutral Duty) to preserve the valley's balance.\n" +
            "• Claim the Hollow Crown (-35 Evil) and bend Ashbrook to your will.",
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
          label: "[Dread Reputation] Kneel before no warden — force Malakor to bow!",
          tag: "Evil Path",
          tagClass: "moral-evil",
          action: () => {
            f.malakorDefeated = true;
            api.changeMorality(-15, "Dominated Malakor");
            api.openDialogue("malakor");
          }
        });
      }
      choices.push({ label: "Prepare a bit longer first.", action: () => api.closeDialogue() });

      return {
        speaker: "Malakor",
        role: "Hollow Warden",
        portrait: "malakor",
        text:
          "So, the wanderer of Ashbrook reaches the Moonlit Altar.\n" +
          (f.aldousSecret === "fortified" ? "I see Captain Brann's steel beside you. " : "") +
          (f.millOutcome === "truce" || f.millOutcome === "burned" ? "And even Garrick's cutthroats march under your banner. " : "") +
          "\nTell me — did you come to break this curse, or claim its throne?",
        choices
      };
    }

    if (talkId === "ally_ruins") {
      return {
        speaker: "Sworn Ally",
        role: "Hollow Ruins Vanguard",
        portrait: "guard",
        text: "We're right behind you! Engage Malakor and we'll strike alongside you!",
        choices: [{ label: "For Ashbrook!", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "sign_village") {
      return {
        speaker: "Ashbrook Notice Board",
        role: "Town Directions",
        portrait: "guildmaster",
        text:
          "• EAST ROAD: Whispering Woods & Twin-Moon Shrine -> Hollow Ruins\n" +
          "• SOUTH ROAD: Old Mill Crossing (Bandit Activity Reported)\n" +
          "• NORTH HALLS: Mayor Aldous (West) & Guildmaster Vance (East)",
        choices: [{ label: "Close", action: () => api.closeDialogue() }]
      };
    }

    if (talkId === "fountain") {
      return {
        speaker: "Ashbrook Fountain",
        role: "Town Landmark",
        portrait: "villager",
        text: isGood
          ? "The clear water shimmers warmly. Drinking from the basin restores your Health and Will!"
          : isEvil
          ? "The water darkens as your reflection peers back... still, it cools your wounds."
          : "Cool spring water flows from the carved basin. Rest here to recover.",
        choices: [
          {
            label: "Drink from the fountain (Full HP & Will)",
            action: () => {
              state.hp = state.maxHp;
              state.will = state.maxWill;
              SFX.spellGood();
              api.toast("HP & Will fully restored!", "good");
              api.closeDialogue();
            }
          },
          { label: "Leave", action: () => api.closeDialogue() }
        ]
      };
    }

    if (talkId === "woods_chest") {
      f.woodsChestOpened = true;
      state.gold += 30;
      state.potions += 1;
      SFX.coin();
      return {
        speaker: "Mossy Chest",
        role: "Hidden Cache",
        portrait: "merchant",
        text: "You pry open the ironbound chest hidden in the grove!\nFound 30 Gold and 1 Healing Draught!",
        choices: [{ label: "Take loot", action: () => api.closeDialogue() }]
      };
    }

    return null;
  }

  function buildEpilogue(state, finalChoice) {
    const f = state.flags;
    const tier = getAlignmentTier(state.morality);

    let title = "The Wanderer of Ashbrook";
    let summary = "";

    if (finalChoice === "crown" || state.morality <= -40) {
      title = tier.label === "Dread Fiend" ? "Shadow Tyrant of Ashbrook" : "Lord of the Hollow Crown";
      summary =
        "Under your iron grip, the Moonlit Altar bows to a new master. Villagers bar their doors at dusk, whispering tales of the horned hero who bent both bandits and mayors to their will.";
    } else if (finalChoice === "shatter" && state.morality >= 35) {
      title = "Radiant Saint of Ashbrook";
      summary =
        "With the Moonlit Altar shattered in golden light, peace returns to the valley. Songs of your halo and mercy echo from Ashbrook Square to the farthest borderlands.";
    } else {
      title = "Pragmatic Guardian of the Oath";
      summary =
        "Through careful judgment and hard choices, Ashbrook endures. Not every decision was easy or spotless, yet your oath held the valley together against the encroaching dark.";
    }

    const cards = [
      {
        title: "Soul & Alignment",
        body: `Final Morality: ${state.morality > 0 ? "+" : ""}${state.morality} (${tier.label}).`
      },
      {
        title: "Guild Charter",
        body: f.charter === "mara"
          ? "Mara's Forge boomed, arming Ashbrook with masterwork steel."
          : "Corin's Apothecary flourished, curing winter fevers across the valley."
      },
      {
        title: "Old Mill Crossing",
        body: f.millOutcome === "burned"
          ? "The charred Mill remains a warning of Redfang brutality."
          : f.millOutcome === "truce"
          ? "Thomas grumbles over the 10% toll, yet Garrick's bridge watch kept raiders away."
          : "The Mill sails spin proudly, feeding Ashbrook through winter."
      },
      {
        title: "Town & Shrine",
        body:
          (f.aldousSecret === "fortified"
            ? "Aldous's secret barricades held strong. "
            : f.aldousSecret === "exposed"
            ? "An honest council now governs Ashbrook. "
            : "Ashbrook's treasury never recovered from blackmail. ") +
          (f.shrine === "good"
            ? "The Twin-Moon Shrine blooms with healing lilies."
            : f.shrine === "evil"
            ? "The Twin-Moon Shrine still weeps crimson shadow."
            : "The Twin-Moon Shrine slumbers quietly.")
      }
    ];

    return { title, summary, cards };
  }

  return {
    getAlignmentTier,
    getPriceMultiplier,
    getQuestHint,
    getQuestList,
    getDialogue,
    buildEpilogue
  };
})();
