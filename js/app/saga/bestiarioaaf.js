/* Ficha de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), grupo F (cap. VIII, p. 122), para añadirla a la saga desde el Bestiario
   (bestiarioasist.js): Brogo el enano, trouvère y personaje de nivel compañero. Es una entrada como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre,
   concepto, tam, car, c }; el texto de la ficha es el del libro, literal y en inglés (Virtudes y Defectos, Habilidades, equipo, apariencia y su historia, en
   «notas»); solo las etiquetas del Bestiario salen en español. Lo genera herramientas/aa_f.py a partir de libros/en/aa.pdf. */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const AAF_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';
export const AAF_SECS = [
  ["personajes", "Personajes", "Capítulo VIII, p. 122: Brogo el enano, trouvère (personaje de nivel compañero)."],
];

export const AAF = [
  { id: "aa-f-brogo", sec: "personajes", pag: 122, reino: '', nombre: "Brogo the Dwarf", concepto: "Trouvère; companion-level character", tam: -2, car: C(-2, 1, 0, 4, -1, -1, 2, 0),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "30 (30); Decrepitude 0", confianza: "1 (3)", aguante: -1, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "0 (0)",
      ataques: [{"n": "Dodge", "ini": 0, "ata": "n/a", "def": 0, "dan": "n/a"}],
      habilidades: [{"n": "Athletics", "v": 2, "esp": "grace"}, {"n": "Artes Liberales", "v": 2, "esp": "music"}, {"n": "Awareness", "v": 2, "esp": "searching"}, {"n": "Bargain", "v": 4, "esp": "benefactors"}, {"n": "Carouse", "v": 3, "esp": "drinking songs"}, {"n": "Concentration", "v": 2, "esp": "maintaining enchanting music"}, {"n": "Enchanting Music", "v": 7, "esp": "joviality"}, {"n": "Etiquette", "v": 2, "esp": "court"}, {"n": "Folk Ken", "v": 2, "esp": "sponsors"}, {"n": "French", "v": 5, "esp": "music terminology"}, {"n": "German", "v": 3, "esp": "music terminology"}, {"n": "Guile", "v": 2, "esp": "lying about his past"}, {"n": "Order of Hermes Lore", "v": 1, "esp": "covenants"}, {"n": "Profession: Trouvère", "v": 5, "esp": "adulterous love songs (+2)"}, {"n": "Music", "v": 3, "esp": "lyre"}, {"n": "Latin", "v": 4, "esp": "music"}, {"n": "Swim", "v": 1, "esp": "diving"}],
      poderes: [],
      cualidades: "Virtudes y Defectos: Wanderer; Death Prophecy; Artistic Renown, Affinity with Enchanting Music, Educated, Enchanting Music, Great Communication, Puissant Trouvère; Curse of Venus, Dwarf, Proud. Warping Score: 0 (0). Wound Penalties: –1 (1–3), –3 (4–6), –5 (7–9), Incapacitated (10–12), Dead (13+)", rasgos: "Proud +3, Gregarious +2, Sly +2", reputaciones: "Trouvère 2 (Artist)", equipo: "Colorful clothes and a small lyre", vis: "",
      apariencia: "Brogo is short, the height of a seven-year-old child, but stocky, with a bristling black beard and long hair cut short in the front and long in the back. He wears a yellow-and-purple-striped tunic and trousers, and a wide-brimmed, yellow hat with a long peacock feather jutting out.",
      notas: "Brogo was born and raised in Tournai, where he attended the cathedral school as a young man. A natural with the harp and lyre, Brogo spent most of his young adulthood singing and playing in inns and taverns in Picardy. As his reputation as a trouvère grew, he extended his performing circuit, and now travels throughout France and the Holy Roman Empire, entertaining and entrancing audiences with his songs. Brogo has visited Hermetic covenants before, and wouldn’t hesitate to visit a new one.\nBrogo is a composer, using his Performance: Trouvère to create and perform songs. The Aesthetic Quality of his compositions is 12: Com (+4) + Trouvère (5) + Puissant Trouvère (+2) + one-third Artes Liberales (+1). Because of his pride, he will probably attract an infernal muse once his Trouvère Reputation reaches 7.\nBrogo can be used as a starting companion-level character." } },
];
