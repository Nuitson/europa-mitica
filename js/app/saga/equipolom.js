/* Armas y armaduras de «Lords of Men» (suplemento «Arms & Armor», pp. 136-142) en el formato de js/app/saga/equipo.js.
   Lo genera herramientas/lom_f.py a partir de las mismas tablas que data/lom-f.json: no se edita a mano.
   ARMAS_LOM: [nombre del libro, Habilidad (Pelea, Un arma, Arma grande, Arco, Arrojadiza o Ballesta), Iniciativa, Ataque, Defensa, Daño, alcance (pasos),
   Fuerza mínima, carga, coste, tipos de daño (C aplastar, P perforar, S cortar), época de disponibilidad, niveles de daño]; null = «n/a» del libro.
   Los escudos (Shield, …) van en la misma lista con Ataque, Iniciativa y Daño en null. EQUIV: nombre del libro → fila de ARMAS de equipo.js con las
   mismas cifras (donde las hay). */
export const ARMAS_LOM = [
  ["Unarmed", "Pelea", 0, 0, 0, 0, "", null, null, "", "C", "Todas", null],
  ["Kick", "Pelea", -1, 0, -1, 3, "", null, null, "", "C", "Todas", null],
  ["Gauntlet", "Pelea", 0, 0, 1, 2, "", -3, 0, "Barato", "C", "Todas", 2],
  ["Bludgeon", "Pelea", 0, 2, 0, 2, "", -2, 1, "Barato", "C", "Todas", 1],
  ["Dagger", "Pelea", 0, 2, 0, 3, "", -3, 0, "Barato", "P,S", "Todas", 2],
  ["Knife", "Pelea", 0, 1, 0, 2, "", -6, 0, "Barato", "P,S", "Todas", 2],
  ["Axe", "Un arma", 1, 4, 0, 6, "", 0, 1, "Estándar", "S", "Todas", 2],
  ["Club", "Un arma", 1, 2, 1, 3, "", -2, 1, "Barato", "C", "Todas", 1],
  ["Dueling Stick, Short", "Un arma", 2, 4, 1, 2, "", -2, 1, "Barato", "C", "Antigua", 2],
  ["Falchion", "Un arma", 1, 4, 1, 4, "", 0, 1, "Estándar", "S", "Baja Edad Media", 2],
  ["Hatchet", "Un arma", 0, 3, 0, 4, "", -2, 1, "Barato", "S", "Todas", 2],
  ["Lance", "Un arma", 2, 4, 0, 5, "", 0, 2, "Estándar", "P", "Plena Edad Media", 1],
  ["Mace", "Un arma", 1, 3, 0, 8, "", 0, 2, "Estándar", "C", "Todas", 2],
  ["Mace and Chain", "Un arma", 2, 3, 0, 7, "", 0, 2, "Estándar", "C", "Alta Edad Media", 2],
  ["Net", "Un arma", -1, 2, 2, 0, "", -1, 3, "Estándar", "S", "Antigua", 2],
  ["Spear", "Un arma", 2, 2, 0, 5, "", -1, 1, "Barato", "P", "Todas", 1],
  ["Sword, Short", "Un arma", 1, 3, 1, 5, "", -1, 1, "Estándar", "P,S", "Todas", 2],
  ["Sword, Long", "Un arma", 2, 4, 1, 6, "", 0, 1, "Caro", "S,P", "Todas", 2],
  ["Shield, Buckler", "Un arma", null, null, 1, null, "", -2, 1, "Estándar", "n/a", "Plena Edad Media", 2],
  ["Shield, Round", "Un arma", null, null, 2, null, "", -1, 2, "Barato", "n/a", "Todas", 1],
  ["Shield, Heater", "Un arma", null, null, 3, null, "", 0, 2, "Estándar", "n/a", "Plena Edad Media", 2],
  ["Shield, Infantry", "Un arma", null, null, 4, null, "", 0, 3, "Estándar", "n/a", "Antigua", 2],
  ["Trident", "Un arma", 3, 3, 3, 5, "", 1, 3, "Caro", "P", "Antigua", 2],
  ["Whip", "Un arma", 2, 1, 1, -3, "", -2, 2, "Barato", "C,S", "Todas", 1],
  ["Cudgel", "Arma grande", 1, 4, 1, 7, "", 1, 2, "Barato", "C", "Todas", 2],
  ["Farm Implement", "Arma grande", 1, 3, 1, 5, "", 0, 2, "Barato", "P,S", "Todas", 1],
  ["Flail", "Arma grande", 1, 3, 1, 8, "", 0, 2, "Barato", "C", "Todas", 2],
  ["Halberd", "Arma grande", 2, 4, 1, 10, "", 1, 2, "Estándar", "S,P", "Baja Edad Media", 2],
  ["Pole Arm", "Arma grande", 3, 4, 1, 8, "", 0, 2, "Estándar", "S,P", "Plena Edad Media", 2],
  ["Pole Axe", "Arma grande", 1, 5, 0, 11, "", 1, 2, "Estándar", "S", "Todas", 2],
  ["Spear, Long", "Arma grande", 3, 3, 1, 7, "", 0, 3, "Barato", "P", "Todas", 1],
  ["Sword, Great", "Arma grande", 2, 5, 2, 9, "", 1, 2, "Caro", "S,P", "Baja Edad Media", 2],
  ["Staff", "Arma grande", 2, 3, 3, 2, "", -1, 2, "Barato", "C", "Alta Edad Media", 2],
  ["Warhammer", "Arma grande", 0, 6, 0, 12, "", 2, 3, "Barato", "C", "Todas", 2],
  ["Axe, Throwing", "Arrojadiza", 0, 0, 2, 6, "5", 0, 1, "Estándar", "S", "Todas", 2],
  ["Javelin", "Arrojadiza", 0, 2, 0, 5, "10", 0, 1, "Estándar", "P", "Todas", 2],
  ["Knife", "Arrojadiza", 0, 1, 0, 2, "5", -2, 0, "Barato", "P", "Todas", 2],
  ["Sling", "Arrojadiza", -3, 1, 0, 4, "20", -3, 0, "Barato", "P", "Todas", 1],
  ["Rock, sharpened", "Arrojadiza", 0, 0, 1, 3, "5", -1, 1, "Barato", "C,S", "Antigua", 1],
  ["Stone", "Arrojadiza", 0, 1, 0, 2, "5", -1, 1, "Barato", "C", "Todas", null],
  ["Bow", "Arco", -1, 3, 0, 6, "15", -1, 1, "Estándar", "P", "Todas", 2],
  ["Bow, Composite", "Arco", -2, 4, 0, 7, "30", 2, 2, "Caro", "P", "Todas", 2],
  ["Bow, Horse", "Arco", -2, 5, 0, 8, "15", 2, 2, "Caro", "P", "Todas", 2],
  ["Bow, Long", "Arco", -2, 4, 0, 8, "30", 2, 2, "Caro", "P", "Baja Edad Media", 2],
  ["Crossbow", "Ballesta", 5, 5, 0, 8, "25", 1, 2, "Caro", "P", "Plena Edad Media", 2],
  ["Arbalest", "Ballesta", 5, 5, 0, 10, "30", -1, 3, "Caro", "P", "Plena Edad Media", 2],
  ["Arbalest, heavy", "Ballesta", 5, 5, 0, 12, "35", 1, 2, "Caro", "P", "Baja Edad Media", 2],
];

// [material, Cuirass/Jerkin: Protección, Carga, Haubergeon: Protección, Carga, Hauberk: Protección, Carga, Full: Protección, Carga] (null = «n/a»; pp. 140)
export const ARMADURAS_LOM = [
  ["Padded", 1, 1.5, 1, 1.5, 1, 1.5, 1, 1.5],
  ["Boiled Leather", 2, 3, null, null, null, null, 3, 4.5],
  ["Reinforced", 2, 2, 2.5, 2.5, 3, 3, 3.5, 3.5],
  ["Rigid Scale", 2, 2, 2.5, 2.5, 3.5, 3.5, 4.5, 4.5],
  ["Metal Scale", 3, 3, 4, 4, 5, 5, 6, 6],
  ["Mail", 3, 1.5, 4, 2, 5, 2.5, 7, 3.5],
  ["Plate", 3, 3, null, null, null, null, 12, 6],
  ["Plate and Mail", 4, 2, 6, 3, 8, 4, 10, 5],
];

// [prenda: surcoat o grebas, Protección, Carga, coste] (pp. 140)
export const SURCOATS_LOM = [
  ["Gambeson", 1, 1.5, "Inexpensive"],
  ["Coat of Plates", 2, 2, "Expensive"],
  ["Boiled-leather greaves", 1, 1, "Inexpensive"],
  ["Plate jambes", 1, 1, "Expensive"],
  ["Plate-and-mail jambes", 2, 0.5, "Expensive"],
];

// [yelmo, Protección, Carga, penalización de Percepción, coste] (pp. 140)
export const YELMOS_LOM = [
  ["Cap, Iron", 0, 0, 0, "Inexpensive"],
  ["Coif/Camail", 0.5, 0, 0, "Expensive"],
  ["Helmet, Open", 1, 1, -1, "Standard"],
  ["Helm", 2, 2, -3, "Expensive"],
  ["Bascinet", 2, 1, -1, "Expensive (late medieval only)"],
];

export const EQUIV = {"Bludgeon": "Porra", "Dagger": "Daga", "Knife": "Cuchillo", "Axe": "Hacha", "Hatchet": "Hacha de mano", "Mace": "Maza", "Mace and Chain": "Maza con cadena", "Spear": "Lanza corta", "Sword, Short": "Espada corta", "Sword, Long": "Espada larga", "Cudgel": "Garrote", "Farm Implement": "Herramienta de labranza", "Flail": "Mayal", "Pole Arm": "Arma de asta", "Spear, Long": "Lanza larga", "Sword, Great": "Mandoble", "Staff": "Cayado", "Warhammer": "Martillo de guerra"};
