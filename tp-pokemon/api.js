// Module pour communiquer avec l'API PokeAPI
// Utilise le module built-in https de Node.js

const https = require("node:https");

/**
 * Fait une requête GET vers une URL et retourne les données JSON
 * @param {string} url - L'URL à requêter
 * @returns {Promise<Object>} - Les données JSON parsées
 */
const fetchJSON = (url) => {
  return new Promise((resolve, reject) => {
    https
      .request(url, (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (err) {
            reject(new Error("Erreur de parsing JSON"));
          }
        });
      })
      .on("error", (err) => {
        reject(err);
      })
      .end();
  });
};

/**
 * Récupère les données d'un Pokémon par son nom
 * @param {string} name - Le nom du Pokémon
 * @returns {Promise<Object>} - Les données du Pokémon
 */
const getPokemon = async (name) => {
  const url = `https://pokeapi.co/api/v2/pokemon/${name.toLowerCase()}`;
  return await fetchJSON(url);
};

/**
 * Récupère les détails d'un move par son URL ou nom
 * @param {string} urlOrName - L'URL complète ou le nom du move
 * @returns {Promise<Object>} - Les détails du move
 */
const getMove = async (urlOrName) => {
  const url = urlOrName.startsWith("http")
    ? urlOrName
    : `https://pokeapi.co/api/v2/move/${urlOrName}`;
  return await fetchJSON(url);
};

/**
 * Récupère la liste des Pokémon disponibles (premier 151 - Gen 1)
 * @returns {Promise<string[]>} - Liste des noms de Pokémon
 */
const getPokemonList = async () => {
  const data = await fetchJSON(
    "https://pokeapi.co/api/v2/pokemon?limit=151&offset=0"
  );
  return data.results.map((p) => p.name);
};

module.exports = { getPokemon, getMove, getPokemonList };
