// Module Player - Représente un joueur (humain ou bot)
// Chaque joueur a un Pokémon, des HP, et des moves

const EventEmitter = require("node:events");

class Player extends EventEmitter {
  /**
   * @param {string} name - Nom du joueur
   * @param {string} pokemonName - Nom du Pokémon choisi
   * @param {Array} moves - Liste des moves du Pokémon
   * @param {boolean} isBot - Si le joueur est un bot
   */
  constructor(name, pokemonName, moves, isBot = false) {
    super();
    this.name = name;
    this.pokemonName = pokemonName;
    this.hp = 300;
    this.maxHp = 300;
    this.moves = moves;
    this.isBot = isBot;
  }

  /**
   * Vérifie si le joueur est encore en vie
   * @returns {boolean}
   */
  isAlive() {
    return this.hp > 0;
  }

  /**
   * Applique des dégâts au joueur
   * @param {number} damage - Les dégâts à appliquer
   */
  takeDamage(damage) {
    this.hp = Math.max(0, this.hp - damage);
    this.emit("damage", this.name, damage, this.hp);
  }

  /**
   * Retourne la barre de vie visuelle
   * @returns {string}
   */
  getHealthBar() {
    const barLength = 20;
    const filled = Math.round((this.hp / this.maxHp) * barLength);
    const empty = barLength - filled;
    const bar = "█".repeat(filled) + "░".repeat(empty);
    return `[${bar}] ${this.hp}/${this.maxHp} HP`;
  }

  /**
   * Retourne les moves disponibles (qui ont encore des PP)
   * @returns {Array}
   */
  getAvailableMoves() {
    return this.moves.filter((move) => move.currentPp > 0);
  }

  /**
   * Le bot choisit un move aléatoirement parmi ceux disponibles
   * @returns {Object|null} - Le move choisi ou null
   */
  botChooseMove() {
    const available = this.getAvailableMoves();
    if (available.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * available.length);
    return available[randomIndex];
  }
}

module.exports = Player;
