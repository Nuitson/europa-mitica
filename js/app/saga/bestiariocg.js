/* Fichas de PNJ de «Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games), para añadirlas a la saga desde el Bestiario
   (bestiarioasist.js). Una entrada es como las de bestiariolomb.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección
   del libro y pag su página impresa. El texto de las fichas es el del libro, literal y en inglés (nombres, Virtudes, Habilidades y especialidades);
   solo las etiquetas del Bestiario salen en español. Sin Poder: reino '' (el reino mundano). Lo genera herramientas/cg_b.py. */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const CGB_LIBRO = '«Cities and Guilds» (Atlas Games, 2006; © Trident, Inc. d/b/a Atlas Games), fichas literales en inglés';
export const CGB_SECS = [
  ["gremios", "Gremios: aprendices, oficiales y maestros", "Capítulo III, pp. 44-51: Julian (aprendiz de carpintero), Obano (oficial espadero), Doolin (maestro sastre) y Banco (decano de orfebres)."],
];

export const CGB = [
  { id: "cg-julian", sec: "gremios", pag: 44, reino: '', nombre: "Julian, Apprentice Carpenter", concepto: '', tam: -1, car: C(-1, 1, 1, 0, 1, 2, 2, -1),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "15 (15)", confianza: "", aguante: 2, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Brawl", "ini": -1, "ata": 6, "def": 3, "dan": 1}],
      habilidades: [{"n": "Athletics", "v": 2, "esp": "running"}, {"n": "Awareness", "v": 2, "esp": "strangers"}, {"n": "Bargain", "v": 1, "esp": "meals"}, {"n": "Brawl", "v": 3, "esp": "fists"}, {"n": "Carouse", "v": 2, "esp": "meeting women"}, {"n": "Carpenter", "v": 3, "esp": "framing houses"}, {"n": "English", "v": 5, "esp": "rhyming"}, {"n": "Folk Ken", "v": 2, "esp": "city folk"}, {"n": "Guild Lore", "v": 1, "esp": "apprentice rules"}, {"n": "Guile", "v": 2, "esp": "lying to master"}, {"n": "Intrigue", "v": 1, "esp": "guild members"}, {"n": "Magic Sensitivity", "v": 3, "esp": "enchanted items"}, {"n": "Stealth", "v": 2, "esp": "hiding"}],
      poderes: [],
      cualidades: "Virtudes y defectos: Guild Apprentice; Busybody, Magic Sensitivity; Short Attention Span, Small Frame, Visions · Penalizadores por heridas: –1 (1–4), –3 (5–8), –5 (9–12), Incapacitated (13–16), Dead (17+)", rasgos: "Curious +2, Brave +1, Loyal –1", reputaciones: "None", equipo: "rough clothes, leather apron, saw", vis: "",
      apariencia: "",
      notas: "Aprendiz de carpintero: lleva cinco años en el taller y espera ser oficial en dos más." } },
  { id: "cg-obano", sec: "gremios", pag: 47, reino: '', nombre: "Obano, Journeyman Swordsmith", concepto: '', tam: 0, car: C(1, 1, -2, 1, 3, 3, 1, -2),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "25 (25)", confianza: "", aguante: 3, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Brawl", "ini": -2, "ata": 4, "def": 1, "dan": 3}, {"n": "Dagger", "ini": -2, "ata": 7, "def": 2, "dan": 6}],
      habilidades: [{"n": "Athletics", "v": 2, "esp": "climbing"}, {"n": "Awareness", "v": 3, "esp": "alertness"}, {"n": "Bargain", "v": 3, "esp": "raw materials"}, {"n": "Brawl", "v": 3, "esp": "dagger"}, {"n": "Carouse", "v": 2, "esp": "guild feasts"}, {"n": "French", "v": 4, "esp": "selling goods"}, {"n": "Folk Ken", "v": 2, "esp": "customers"}, {"n": "Guild Lore", "v": 2, "esp": "working hours"}, {"n": "Hunt", "v": 2, "esp": "killing rats"}, {"n": "Intrigue", "v": 2, "esp": "finding work"}, {"n": "Spanish", "v": 5, "esp": "slang"}, {"n": "Swim", "v": 1, "esp": "annual bath"}, {"n": "Swordsmith", "v": 5, "esp": "greatswords"}, {"n": "Teaching", "v": 1, "esp": "advanced students"}, {"n": "Town Area Lore", "v": 3, "esp": "craftsmen’s shops"}],
      poderes: [],
      cualidades: "Virtudes y defectos: Journeyman; Improved Characteristics, Social Contacts; Blackmail, Disfigured, Oversensitive · Penalizadores por heridas: –1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)", rasgos: "Brave +2, Touchy +2, Loyal +1", reputaciones: "None", equipo: "swordsmith tools, dagger", vis: "",
      apariencia: "",
      notas: "Oficial espadero de Aragón que trabaja en la ciudad para un maestro. Tiene pruebas de las malas prácticas de su antiguo maestro." } },
  { id: "cg-doolin", sec: "gremios", pag: 48, reino: '', nombre: "Doolin, Guild Master Clothier", concepto: '', tam: 0, car: C(1, -1, 2, 0, -1, -1, 3, 0),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "35 (35)", confianza: "", aguante: -1, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Dodge", "ini": 0, "ata": "n/a", "def": 6, "dan": "n/a"}],
      habilidades: [{"n": "Artes Liberales", "v": 1, "esp": "grammar"}, {"n": "Awareness", "v": 3, "esp": "inspecting goods"}, {"n": "Bargain", "v": 3, "esp": "selling"}, {"n": "Brawl", "v": 2, "esp": "dodge"}, {"n": "Carouse", "v": 3, "esp": "staying sober"}, {"n": "Charm", "v": 3, "esp": "first impressions"}, {"n": "Clothier", "v": "6+2", "esp": "excellent quality blouses"}, {"n": "Etiquette", "v": 2, "esp": "guild funerals"}, {"n": "Folk Ken", "v": 3, "esp": "guild inquisitors"}, {"n": "French", "v": 5, "esp": "guild lingo"}, {"n": "Guild Lore", "v": 3, "esp": "defrocked members"}, {"n": "Intrigue", "v": 3, "esp": "guild politics"}, {"n": "Latin", "v": 3, "esp": "Church ceremonies"}, {"n": "Leadership", "v": 4, "esp": "reprimanding apprentices"}, {"n": "Second Sight", "v": 2, "esp": "faeries"}, {"n": "Ride", "v": 1, "esp": "in processions"}, {"n": "Teaching", "v": 2, "esp": "female students"}, {"n": "Town Area Lore", "v": 3, "esp": "street layout"}],
      poderes: [],
      cualidades: "Virtudes y defectos: Guild Master; Puissant Craft, Second Sight; Afflicted Tongue, Faerie Friend, Reckless · Penalizadores por heridas: –1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)", rasgos: "Reckless +3, Loyal +2, Brave –1", reputaciones: "None", equipo: "excellent quality clothes, furred hat", vis: "",
      apariencia: "",
      notas: "Maestro sastre en París. Un hada, Argantael, le habla de una sociedad de magos y de las reuniones que celebran." } },
  { id: "cg-banco", sec: "gremios", pag: 51, reino: '', nombre: "Banco, Dean of the Goldsmith’s Guild", concepto: '', tam: 0, car: C(2, -3, 2, 0, -2, -3, 3, -2),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "50 (50), decrepitud 2 (8)", confianza: "", aguante: -3, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Brawl", "ini": -2, "ata": 5, "def": 0, "dan": -1}, {"n": "Dagger", "ini": -2, "ata": 8, "def": 1, "dan": 2}],
      habilidades: [{"n": "Artes Liberales", "v": 2, "esp": "rhetoric"}, {"n": "Awareness", "v": 2, "esp": "guild inquisitors"}, {"n": "Bargain", "v": 5, "esp": "contracts with other guilds"}, {"n": "Brawl", "v": 2, "esp": "dagger"}, {"n": "Carouse", "v": 3, "esp": "guild functions"}, {"n": "Charm", "v": 3, "esp": "guild inquisitors"}, {"n": "Church Lore", "v": 1, "esp": "papal curia"}, {"n": "Civil and Canon Law", "v": 3, "esp": "town law"}, {"n": "Goldsmith", "v": 8, "esp": "wondrous items"}, {"n": "Etiquette", "v": 3, "esp": "guild funerals"}, {"n": "Folk Ken", "v": 3, "esp": "fellow masters"}, {"n": "Guild Lore", "v": 5, "esp": "roster membership"}, {"n": "Guile", "v": 3, "esp": "masters"}, {"n": "Intrigue", "v": 3, "esp": "guild politics"}, {"n": "Italian", "v": 5, "esp": "technical language"}, {"n": "Latin", "v": 5, "esp": "legal codes"}, {"n": "Leadership", "v": 5, "esp": "guild masters"}, {"n": "Teaching", "v": 2, "esp": "young apprentices"}, {"n": "Town Area Lore", "v": 2, "esp": "city gates"}],
      poderes: [],
      cualidades: "Virtudes y defectos: Guild Dean; Touched by the Divine Realm; Educated, Famous, Improved Characteristics; Ambitious, Favors; Fragile Constitution, Poor Hearing, Weakness (for flattery) · Penalizadores por heridas: –1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)", rasgos: "Ambitious +3", reputaciones: "Renown Goldsmith 4 (Rome)", equipo: "elegant robes and gown, gold rings and jewelry, and a jeweled dagger hidden beneath his gown", vis: "",
      apariencia: "",
      notas: "Decano del gremio de orfebres de Roma, de la familia Savelli. En el libro: Str –2 (2), Sta –3 (1), Qik –2 (1); las cifras entre paréntesis van tal cual." } },
];
