// Module Battle - Gère la logique du combat
// Utilise le module events pour émettre les événements du combat

const EventEmitter = require("node:events");

class Battle extends EventEmitter {
  /**
   * @param {import('./player')} player1 - Le joueur humain
   * @param {import('./player')} player2 - Le bot
   */
  constructor(player1, player2) {
    super();
    this.player1 = player1;
    this.player2 = player2;
    this.turn = 1;
  }

  /**
   * Exécute une attaque d'un joueur vers un autre
   * @param {import('./player')} attacker - Le joueur qui attaque
   * @param {import('./player')} defender - Le joueur qui défend
   * @param {Object} move - Le move utilisé
   * @returns {Object} - Résultat de l'attaque
   */
  executeAttack(attacker, defender, move) {
    const result = {
      attacker: attacker.name,
      defender: defender.name,
      moveName: move.name,
      hit: false,
      damage: 0,
      message: "",
    };

    // Vérifier si les PP du move sont inférieurs aux PP de l'ennemi
    // "If the move's pp is lower than the enemy's the attack will not take place"
    // On interprète : si les PP restants du move sont < PP du move adverse le plus bas
    if (move.currentPp <= 0) {
      result.message = `${attacker.name} n'a plus de PP pour ${move.name}!`;
      return result;
    }

    // Décrémenter les PP
    move.currentPp--;

    // Vérifier la précision (accuracy)
    const accuracyRoll = Math.random() * 100;
    if (accuracyRoll > move.accuracy) {
      result.message = `${attacker.pokemonName} utilise ${move.name}... mais rate son attaque! (Précision: ${move.accuracy}%)`;
      result.hit = false;
      return result;
    }

    // Calculer les dégâts
    result.hit = true;
    result.damage = move.power;
    defender.takeDamage(result.damage);

    result.message = `${attacker.pokemonName} utilise ${move.name}! Inflige ${result.damage} dégâts!`;

    return result;
  }

  /**
   * Vérifie si les PP du move sont inférieurs à ceux de l'adversaire
   * Règle du TP: "If the move's pp is lower than the enemy's the attack will not take place"
   * @param {Object} move - Le move de l'attaquant
   * @param {import('./player')} defender - Le défenseur
   * @returns {boolean} - true si l'attaque peut avoir lieu
   */
  canAttack(move, defender) {
    // Trouver le PP minimum des moves de l'adversaire
    const defenderMinPp = Math.min(
      ...defender.moves.map((m) => m.currentPp)
    );
    
    if (move.currentPp < defenderMinPp) {
      return false;
    }
    return true;
  }

  /**
   * Affiche le statut des deux joueurs
   * @returns {string}
   */
  getStatus() {
    let status = "\n";
    status += "═══════════════════════════════════════════════\n";
    status += `  ⚡ Tour ${this.turn}\n`;
    status += "═══════════════════════════════════════════════\n";
    status += `  🔴 ${this.player1.name} (${this.player1.pokemonName})\n`;
    status += `     ${this.player1.getHealthBar()}\n`;
    status += `  🔵 ${this.player2.name} (${this.player2.pokemonName})\n`;
    status += `     ${this.player2.getHealthBar()}\n`;
    status += "═══════════════════════════════════════════════\n";
    return status;
  }

  /**
   * Vérifie si le combat est terminé
   * @returns {boolean}
   */
  isOver() {
    return !this.player1.isAlive() || !this.player2.isAlive();
  }

  /**
   * Retourne le gagnant
   * @returns {import('./player')|null}
   */
  getWinner() {
    if (!this.player1.isAlive()) return this.player2;
    if (!this.player2.isAlive()) return this.player1;
    return null;
  }
}

module.exports = Battle;
