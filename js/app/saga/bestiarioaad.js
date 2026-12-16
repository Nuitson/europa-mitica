/* Ficha del hermano Julián de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el
   Bestiario (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la
   sección del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres, Virtudes y Defectos, Habilidades y
   especialidades); solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Lo genera herramientas/aa_d.py a partir de
   libros/en/aa.pdf. */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const AAD_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';
export const AAD_SECS = [
  ["educacion", "Educación institucional", "Capítulo VI, p. 85: el hermano Julián, fraile dominico, compañero de partida."],
];

export const AAD = [
  { id: "aa-hermano-julian", sec: "educacion", pag: 85, reino: '', nombre: "Brother Julian", concepto: "Mendicant Friar (Dominican), companion", tam: 0, car: C(2, 2, 1, 3, -4, 2, 0, 0),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "20 (20)", confianza: "1 (3)", aguante: 2, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Dodge", "ini": -1, "ata": "n/a", "def": -1, "dan": "n/a"}, {"n": "Fist", "ini": -1, "ata": 2, "def": 2, "dan": -4}],
      habilidades: [{"n": "Artes Liberales", "v": 2, "esp": "rhetoric"}, {"n": "Athletics", "v": 2, "esp": "running"}, {"n": "Awareness", "v": 2, "esp": "searching"}, {"n": "Brawl", "v": 2, "esp": "fist"}, {"n": "Church Lore", "v": 2, "esp": "offices"}, {"n": "French", "v": 5, "esp": "directions"}, {"n": "Folk Ken", "v": 3, "esp": "peasants"}, {"n": "Greek", "v": 2, "esp": "rhetoric"}, {"n": "Languedoc Lore", "v": 2, "esp": "geography"}, {"n": "Latin", "v": 4, "esp": "church ceremonies"}, {"n": "Medicine", "v": 2, "esp": "anatomy"}, {"n": "Occitan", "v": 3, "esp": "directions"}, {"n": "Philosophiae", "v": 2, "esp": "moral philosophy"}, {"n": "Preaching", "v": 3, "esp": "charity"}, {"n": "Teaching", "v": 2, "esp": "rhetoric"}, {"n": "Theology", "v": 3, "esp": "heresy"}],
      poderes: [],
      cualidades: "Virtues and Flaws: Mendicant Friar; True Faith; Academic Concentration (rhetoric), Aristotelian Training, Clear Thinker, Educated, Improved Characteristics, Strong-Willed; Driven (knowledge), Monastic Vows; Fragile Constitution, Hunchback, Lame, Poor Strength · Decrepitude: 0 · Warping Score: 0 (0) · Wound Penalties: –1 (1–5), –3 (6–10), –5 (11–15), Incapacitated (16–20), Dead (21+)", rasgos: "Driven +3, Boisterous +2, Polite +1", reputaciones: "", equipo: "Monk’s habit, sandals, walking stick", vis: "",
      apariencia: "Hook-nosed and hunchbacked, Brother Julian is an ominous figure. Draped in his black habit and clutching a walking stick, he casts a fearsome appearance despite his young age.",
      notas: "Born deformed, Brother Julian was given to a Benedictine abbey to be raised. He proved an able student, with a sharp mind and a natural inclination for rhetoric. A rambunctious youth, Julian flew from text to text as quickly as the preceptor would allow him. Devouring the academic learning at hand, he craved more than the monastery could provide. Because of this appetite, his abbot allowed him to leave the monastery and join Dominic’s burgeoning Order of Preachers. Brother Julian has spent the last two years wandering the roads of Languedoc, traveling with his brothers and preaching against heresy. While a reasonable preacher in central France, Julian’s Occitan is too poor to effectively preach in Languedoc. He hopes to improve his language skills as he travels. Currently, he preaches in central southern France to stem the spread of the Cathar heresy. Julian’s desire for knowledge is insatiable, and he desperately desires to attend a cathedral school or, better yet, the University of Paris. To improve his chances, he wishes to write, knowing that authorship will improve his reputation with his superiors. This is impossible on the road, and Julian would like to find someplace where he could spend a season or two and be allowed to write tractatus. Brother Julian can be used as a starting companion-level character." } },
];
