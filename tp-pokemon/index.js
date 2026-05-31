// TP Pokémon - Mini Jeu de Combat
// Utilise: modules locaux, modules built-in (events, https, path), package tiers (inquirer)
// API: https://pokeapi.co

const inquirer = require("inquirer");
const path = require("node:path");
const fs = require("node:fs/promises");
const { getPokemon, getMove, getPokemonList } = require("./api");
const Player = require("./player");
const Battle = require("./battle");

// ============================================================
//  Fonctions utilitaires
// ============================================================

const logFile = path.join(__dirname, "battle_log.txt");

/**
 * Log un message de façon asynchrone dans le fichier (Module File System)
 */
const logBattle = async (msg) => {
  try {
    const cleanMsg = msg.replace(/\x1b\[[0-9;]*m/g, '').replace(/(\r\n|\n|\r)/gm, " ");
    await fs.appendFile(logFile, cleanMsg + "\n");
  } catch (err) {
    console.error("Erreur d'écriture dans le log", err);
  }
};

/**
 * Affiche un message avec un délai (simulation d'animation) et le loggue
 * @param {string} msg - Le message à afficher
 * @param {number} delay - Le délai en ms
 */
const printWithDelay = (msg, delay = 500) => {
  return new Promise((resolve) => {
    setTimeout(async () => {
      console.log(msg);
      await logBattle(msg);
      resolve();
    }, delay);
  });
};

/**
 * Affiche le titre du jeu
 */
const showTitle = () => {
  console.clear();
  console.log(`
  ╔═══════════════════════════════════════════════════╗
  ║                                                   ║
  ║     ⚡  POKEMON BATTLE SIMULATOR  ⚡              ║
  ║                                                   ║
  ║     Utilisant l'API PokeAPI                       ║
  ║     https://pokeapi.co                            ║
  ║                                                   ║
  ╚═══════════════════════════════════════════════════╝
  `);
};

/**
 * Récupère 5 moves avec power > 0 pour un Pokémon
 * @param {Object} pokemonData - Les données du Pokémon
 * @returns {Promise<Array>} - Les 5 moves sélectionnés
 */
const fetchMoves = async (pokemonData) => {
  console.log(`\n  ⏳ Chargement des moves de ${pokemonData.name}...`);

  const allMoveUrls = pokemonData.moves.map((m) => m.move.url);

  // On mélange les moves et on essaie d'en trouver 5 avec du power
  const shuffled = allMoveUrls.sort(() => Math.random() - 0.5);

  const validMoves = [];

  for (const url of shuffled) {
    if (validMoves.length >= 5) break;

    try {
      const moveData = await getMove(url);

      // On ne prend que les moves qui ont du power (attaques)
      if (moveData.power && moveData.power > 0) {
        validMoves.push({
          name: moveData.name,
          power: moveData.power,
          accuracy: moveData.accuracy || 100,
          pp: moveData.pp,
          currentPp: moveData.pp,
          type: moveData.type ? moveData.type.name : "normal",
        });
      }
    } catch (err) {
      // Ignorer les erreurs pour les moves individuels
      continue;
    }
  }

  // Si on n'a pas trouvé 5 moves avec power, on complète avec des moves basiques
  while (validMoves.length < 5) {
    validMoves.push({
      name: "struggle",
      power: 50,
      accuracy: 100,
      pp: 10,
      currentPp: 10,
      type: "normal",
    });
  }

  return validMoves;
};

/**
 * Affiche les moves d'un joueur
 * @param {Array} moves - Les moves à afficher
 */
const displayMoves = (moves) => {
  console.log("\n  📋 Moves disponibles:");
  console.log("  ─────────────────────────────────────────");
  moves.forEach((move, index) => {
    const ppDisplay = `${move.currentPp}/${move.pp}`;
    console.log(
      `  ${index + 1}. ${move.name.padEnd(20)} | Power: ${String(move.power).padEnd(4)} | Accuracy: ${String(move.accuracy).padEnd(4)}% | PP: ${ppDisplay.padEnd(6)} | Type: ${move.type}`
    );
  });
  console.log("  ─────────────────────────────────────────\n");
};

// ============================================================
//  Boucle principale du jeu
// ============================================================

const main = async () => {
  showTitle();

  // ── ÉTAPE 1 : Charger la liste des Pokémon ──
  console.log("  ⏳ Chargement de la liste des Pokémon...\n");
  let pokemonList;
  try {
    pokemonList = await getPokemonList();
  } catch (err) {
    console.error("  ❌ Erreur lors du chargement de la liste des Pokémon:", err.message);
    process.exit(1);
  }

  // ── ÉTAPE 2 : Le joueur choisit son Pokémon ──
  const { playerPokemonName } = await inquirer.prompt([
    {
      type: "list",
      name: "playerPokemonName",
      message: "Choisissez votre Pokémon:",
      choices: pokemonList,
      pageSize: 15,
    },
  ]);

  // ── ÉTAPE 3 : Charger les données du Pokémon du joueur ──
  console.log(`\n  ⏳ Chargement de ${playerPokemonName}...`);
  let playerPokemonData;
  try {
    playerPokemonData = await getPokemon(playerPokemonName);
  } catch (err) {
    console.error("  ❌ Erreur:", err.message);
    process.exit(1);
  }

  console.log(`  ✅ ${playerPokemonName.toUpperCase()} chargé!`);
  console.log(
    `     Sprite: https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${playerPokemonData.id}.png`
  );

  // ── ÉTAPE 4 : Charger les moves du joueur ──
  const playerMoves = await fetchMoves(playerPokemonData);
  displayMoves(playerMoves);

  // ── ÉTAPE 5 : Le bot choisit un Pokémon aléatoirement ──
  const botPokemonName =
    pokemonList[Math.floor(Math.random() * pokemonList.length)];
  console.log(`\n  🤖 Le BOT choisit: ${botPokemonName.toUpperCase()}!`);

  let botPokemonData;
  try {
    botPokemonData = await getPokemon(botPokemonName);
  } catch (err) {
    console.error("  ❌ Erreur:", err.message);
    process.exit(1);
  }

  console.log(
    `     Sprite: https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${botPokemonData.id}.png`
  );

  // ── ÉTAPE 6 : Charger les moves du bot ──
  const botMoves = await fetchMoves(botPokemonData);
  console.log("\n  📋 Moves du BOT:");
  displayMoves(botMoves);

  // ── ÉTAPE 7 : Créer les joueurs ──
  const player = new Player("JOUEUR", playerPokemonName.toUpperCase(), playerMoves, false);
  const bot = new Player("BOT", botPokemonName.toUpperCase(), botMoves, true);

  // ── ÉTAPE 8 : Écouter les événements de dégâts (Events Module) ──
  player.on("damage", async (name, damage, remainingHp) => {
    const msg = `  💥 ${name} subit ${damage} dégâts! (${remainingHp} HP restants)`;
    console.log(msg);
    await logBattle(msg);
  });

  bot.on("damage", async (name, damage, remainingHp) => {
    const msg = `  💥 ${name} subit ${damage} dégâts! (${remainingHp} HP restants)`;
    console.log(msg);
    await logBattle(msg);
  });

  // ── ÉTAPE 9 : Créer le combat ──
  const battle = new Battle(player, bot);

  // Initialiser le fichier log pour le nouveau combat
  await fs.writeFile(logFile, `=== NOUVEAU COMBAT: ${player.pokemonName} VS ${bot.pokemonName} ===\n`);

  console.log("\n  ⚔️  LE COMBAT COMMENCE! ⚔️");
  console.log(
    `  ${player.pokemonName} (JOUEUR) VS ${bot.pokemonName} (BOT)\n`
  );

  // ── ÉTAPE 10 : Boucle de combat ──
  while (!battle.isOver()) {
    // Afficher le statut
    console.log(battle.getStatus());

    // -- Tour du joueur --
    const availablePlayerMoves = player.getAvailableMoves();

    if (availablePlayerMoves.length === 0) {
      console.log("  ❌ Vous n'avez plus de moves disponibles!");
      break;
    }

    // Construire les choix pour le joueur
    const moveChoices = availablePlayerMoves.map((move) => {
      const canUse = battle.canAttack(move, bot);
      const ppInfo = `PP: ${move.currentPp}/${move.pp}`;
      const statusIcon = canUse ? "⚡" : "🚫";
      return {
        name: `${statusIcon} ${move.name.padEnd(20)} | Power: ${String(move.power).padEnd(4)} | Accuracy: ${move.accuracy}% | ${ppInfo} | Type: ${move.type}`,
        value: move,
        disabled: !canUse ? "PP trop bas par rapport à l'adversaire" : false,
      };
    });

    const { chosenMove } = await inquirer.prompt([
      {
        type: "list",
        name: "chosenMove",
        message: `[Tour ${battle.turn}] Choisissez votre attaque:`,
        choices: moveChoices,
      },
    ]);

    // Exécuter l'attaque du joueur
    await printWithDelay(`\n  ⚡ ${player.pokemonName} attaque!`, 300);
    const playerResult = battle.executeAttack(player, bot, chosenMove);
    await printWithDelay(`  ${playerResult.message}`, 500);

    if (battle.isOver()) break;

    // -- Tour du bot --
    await printWithDelay(`\n  🤖 Tour du BOT...`, 800);

    // Le bot filtre aussi les moves selon la règle des PP
    const availableBotMoves = bot.getAvailableMoves().filter((move) =>
      battle.canAttack(move, player)
    );

    let botMove;
    if (availableBotMoves.length > 0) {
      const randomIndex = Math.floor(Math.random() * availableBotMoves.length);
      botMove = availableBotMoves[randomIndex];
    } else {
      // Si aucun move valide, on prend n'importe quel move restant
      botMove = bot.botChooseMove();
    }

    if (!botMove) {
      console.log("  ❌ Le BOT n'a plus de moves disponibles!");
      break;
    }

    const botResult = battle.executeAttack(bot, player, botMove);
    await printWithDelay(`  ${botResult.message}`, 500);

    battle.turn++;
  }

  // ── ÉTAPE 11 : Résultat du combat ──
  const winner = battle.getWinner();

  console.log("\n");
  console.log("  ═══════════════════════════════════════════════");
  console.log("  ║           🏆 FIN DU COMBAT! 🏆              ║");
  console.log("  ═══════════════════════════════════════════════");

  if (winner) {
    if (winner === player) {
      console.log(`\n  🎉 VICTOIRE! ${player.pokemonName} a gagné! 🎉`);
    } else {
      console.log(`\n  😢 DÉFAITE! ${bot.pokemonName} (BOT) a gagné! 😢`);
    }
  } else {
    console.log("\n  🤝 MATCH NUL!");
  }

  console.log(`\n  📊 Résultat final:`);
  console.log(`     ${player.name} (${player.pokemonName}): ${player.hp} HP`);
  console.log(`     ${bot.name} (${bot.pokemonName}): ${bot.hp} HP`);
  console.log(`     Nombre de tours: ${battle.turn}`);
  console.log("\n  Merci d'avoir joué! 🎮\n");

  // Demander si le joueur veut rejouer
  const { playAgain } = await inquirer.prompt([
    {
      type: "confirm",
      name: "playAgain",
      message: "Voulez-vous rejouer?",
      default: true,
    },
  ]);

  if (playAgain) {
    await main();
  } else {
    console.log("\n  👋 À bientôt, dresseur!\n");
    process.exit(0);
  }
};

// Lancer le jeu
main().catch((err) => {
  console.error("  ❌ Erreur fatale:", err.message);
  process.exit(1);
});
