/* Ficha del estudiante de «Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), para añadirla a la saga desde el Bestiario
   (bestiarioasist.js). Una entrada es como las de bestiarioprovenza.js, { id, sec, pag, reino, nombre, concepto, tam, car, c }, con sec la sección
   del libro y pag su página impresa. El texto de la ficha es el del libro, literal y en inglés (nombres, Virtudes y Defectos, Habilidades y especialidades);
   solo las etiquetas del Bestiario (Aguante, Ataq., Def., etc.) salen en español. Sin Poder: reino '' (el reino mundano). Lo genera herramientas/aa_e.py
   a partir de libros/en/aa.pdf. */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const AAE_LIBRO = '«Art & Academe» (Atlas Games, 2008; © Trident, Inc. d/b/a Atlas Games), ficha literal en inglés';
export const AAE_SECS = [
  ["estudiantes", "Estudiantes universitarios", "Capítulo VII, p. 98: Gilpatrick, estudiante irlandés de la Universidad de París."],
];

export const AAE = [
  { id: "aa-gilpatrick", sec: "estudiantes", pag: 98, reino: '', nombre: "Gilpatrick", concepto: '', tam: -1, car: C(2, 1, -1, 2, 1, 0, 0, 0),
    c: { reino: '', poder: 0, forma: "", animal: false, edad: "19 (19)", confianza: "1 (3)", aguante: 0, fatiga: "OK, 0, –1, –3, –5, Unconscious", carga: "",
      ataques: [{"n": "Dodge", "ini": 0, "ata": "n/a", "def": 0, "dan": "n/a"}],
      habilidades: [{"n": "Arabic", "v": 2, "esp": "astronomical terms"}, {"n": "Artes Liberales", "v": 3, "esp": "astronomy"}, {"n": "Athletics", "v": 2, "esp": "contortions"}, {"n": "Awareness", "v": 1, "esp": "alertness"}, {"n": "Bargain", "v": 2, "esp": "writing supplies"}, {"n": "Charm", "v": 2, "esp": "flattery"}, {"n": "English", "v": 3, "esp": "slang"}, {"n": "Entrancement", "v": 3, "esp": "social equals"}, {"n": "Folk Ken", "v": 1, "esp": "clergy"}, {"n": "French", "v": 4, "esp": "slang"}, {"n": "Greek", "v": 3, "esp": "mathematical terms"}, {"n": "Irish", "v": 5, "esp": "slang"}, {"n": "Latin", "v": 5, "esp": "academic usage"}, {"n": "Swim", "v": 1, "esp": "long distances"}, {"n": "Theology", "v": 3, "esp": "ontological arguments"}],
      poderes: [],
      cualidades: "Virtues and Flaws: Baccalaureus; Entrancement; Book Learner, Intuition, Latent Magic Ability; Favors, Overconfident; Small Frame · Decrepitude: 0 · Warping Score: 0 (0) · Wound Penalties: –1 (1–4), –3 (5–8), –5 (9–12), Incapacitated (13–16), Dead (17+)", rasgos: "Overconfident +3, Chatty +2, Self-obsessed +2", reputaciones: "Good Astronomer 1 (academic)", equipo: "Scholar’s robes · Encumbrance: 0 (0)", vis: "",
      apariencia: "Gilpatrick has blue eyes, ruddy cheeks, and dark hair poking out of the hood of his scholastic robes. He is short with a slight build.",
      notas: "Gilpatrick is an Irish-born student studying at the University of Paris. He is indebted to the bishop of Dublin for his initial scholastic placement, a debt he has yet to repay. He has used his Entrancement Ability to his advantage, finding cheap housing, a master, and securing school supplies. Unfortunately, he can’t use it in disputationes, which are as difficult as combat for those who want to look someone in the eye. He has studied for three years at the university and (barely) received his baccalaureate license. Presently, he is preparing to enter the Faculty of Theology. Gilpatrick is never at a loss to talk about himself. He loves the university environment, both the learning and the wilder side of student life. His overconfidence has led him to some of Paris’ seedier drinking establishments, where he has heard rumors of an order of “philosophers,” men and women who can manipulate reality at their whim. He would be very interested in meeting such a person. Gilpatrick is a companion-level character. He is easily customized for universities other than Paris. If, for example, your saga is set closer to Italy, replace Gilpatrick’s French with Italian, and his Theology with Canon and Civil Law. He also has room for three more points of Virtues and Flaws. He knows the Latin, Greek, and Arabic writing systems." } },
];
