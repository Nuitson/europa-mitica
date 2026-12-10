/* Fichas de «Casas de Hermes: Castas» (Atlas Games; edición española de Holocubierta), licencia CC BY-SA 4.0, texto literal del libro,
   para el Bestiario (bestiarioasist.js): los magi del capítulo de la Casa Bonisagus (Glaucon, pág. 17), con el formato de los de
   bestiariocultos.js (el de las plantillas del libro básico, data/plantillas.json: car, vd, hab, rep, pers, artes, hechizos…, más lo que
   muestra su ficha). En vd, def: true marca los Defectos (los últimos grupos del libro); en hechizos, los nuevos traen su Alcance,
   Duración, Objetivo y texto. Texto del PDF del libro (libros/es/hoh-tl.pdf). */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });

export const CASTAS_LIBRO = '«Casas de Hermes: Castas» (Holocubierta Ediciones, 2016), licencia CC BY-SA 4.0';
export const CASTAS_SECS = [
  ["bonisagus", "Casa Bonisagus", "Los magi de la Casa Bonisagus del capítulo 1 (los Buscadores)."],
];

export const CASTAS_MAGOS = [
  { id: "htl-glaucon", sec: "bonisagus", pag: 17, nombre: "Glaucon", concepto: "Magus Trianomae y Buscador", casa: "Bonisagus", grupo: "magus", car: C(3, 3, 0, 1, 0, 1, -1, 0),
    tam: 0, edad: 29, edadTxt: "29 (6 años desde su Desafío)", decrepitud: "0", informidad: 2, informidadTxt: "0 (2)", confianza: 1, confianzaTxt: "1 (4)",
    repTxt: "Ladrón de tumbas 4 (Tribunal de los Grandes Alpes)", combate: "Esquivar: Ini +0, Ataq n/a, Def +3, Daño n/a", aguante: "+1", fatiga: "0, -1, -3, -5, Inconsciente", heridas: "-1 (1–5), –3 (6–10), –5 (11– 15), Incapacitado (16–20)",
    artesTxt: "Cr 0, In 9, Mu 2, Pe 8, Re 3; An 0, Aq 0, Au 0, Co 6, He 0, Ig 1, Im 1, Me 10, Te 0, Vi 7", cicatrices: "Ninguna.", carga: "0 (0)",
    vdTxt: "El Don; Magus Hermético; El Don Silencioso; Afinidad con Intellego, Bono de Estudio, Características Mejoradas (x2), Clarividencia, Fuente de Vis Personal, Maña con Intriga (Virtud gratuita), Voluntad de Hierro; Enemigos, Magia Dolorosa; Buscador, Falta de Control, Infame, Manos Temblorosas",
    vd: [{n: "El Don"}, {n: "Magus Hermético"}, {n: "Don Silencioso"}, {n: "Afinidad con Intellego"}, {n: "Bono de Estudio"}, {n: "Características Mejoradas", veces: 2}, {n: "Clarividencia"}, {n: "Fuente de Vis Personal"}, {n: "Maña con Intriga", detalle: "Virtud gratuita"}, {n: "Voluntad de Hierro"},
      {n: "Enemigos", def: true}, {n: "Magia Dolorosa", def: true}, {n: "Buscador", def: true}, {n: "Falta de Control", def: true}, {n: "Infame", def: true}, {n: "Manos Temblorosas", def: true}],
    pers: [{ n: "Curioso", v: 3 }, { n: "Insistente", v: 3 }, { n: "Egoísta", v: 2 }], rep: [{ n: "Ladrón de tumbas", v: 4, tipo: "Tribunal de los Grandes Alpes" }],
    hab: [{ n: "Artes Liberales", v: 1, esp: "geometría" }, { n: "Atención", v: 2, esp: "emboscadas" }, { n: "Atletismo", v: 3, esp: "espeleología" }, { n: "Clarividencia", v: 1, esp: "fantasmas" }, { n: "Concentración", v: 1, esp: "cuando está herido" },
      { n: "Conocimiento Mágico", v: 2, esp: "templos Mercurianos" }, { n: "Conocimiento del Reino de Aragón", v: 2, esp: "montañas" }, { n: "Cultura Feérica", v: 1, esp: "hadas de las montañas" }, { n: "Embaucar", v: 2, esp: "ocultar hechos pasados" },
      { n: "Español", v: 5, esp: "discurso floreado" }, { n: "Intriga", v: 2, bono: 2, esp: "descubrir intereses ajenos" }, { n: "Latín", v: 4, esp: "términos cartográficos" }, { n: "Montar", v: 1, esp: "largas distancias" },
      { n: "Parma Magica", v: 3, esp: "Mentem" }, { n: "Pelea", v: 2, esp: "esquivar" }, { n: "Penetración", v: 3, esp: "Mentem" }, { n: "Supervivencia", v: 2, esp: "montañas" }, { n: "Teoría Mágica", v: 3, esp: "inventar hechizos" }],
    artes: { Creo: { v: 0 }, Intellego: { v: 9 }, Muto: { v: 2 }, Perdo: { v: 8 }, Rego: { v: 3 }, Animal: { v: 0 }, Aquam: { v: 0 }, Auram: { v: 0 }, Corpus: { v: 6 }, Herbam: { v: 0 }, Ignem: { v: 1 }, Imaginem: { v: 1 }, Mentem: { v: 10 }, Terram: { v: 0 }, Vim: { v: 7 } },
    hechizos: [
      { n: "Colosos o Enanos", tec: "Muto", forma: "Corpus", nivel: 15, total: 9, sec: "MuCo" },
      { n: "La Ligereza de la Pluma", tec: "Rego", forma: "Corpus", nivel: 10, total: 10, sec: "ReCo" },
      { n: "Palma Llameante", tec: "Creo", forma: "Ignem", nivel: 5, total: 2, sec: "CrIg" },
      { n: "Revelar al Espíritu Encadenado", tec: "Intellego", forma: "Mentem", nivel: 30, total: 20, sec: "InMe", nuevo: true, alc: "Personal", dur: "Concentración", obj: "Visual", desc: "Este hechizo te permite ver a los fantasmas que sean invisibles, siempre que puedas penetrar su Resistencia Mágica. Este hechizo no hace que el fantasma sea visible para los demás. (Base 5, +1 Concentración, +4 Visual)" },
      { n: "El Inocente Candor de la Infancia", tec: "Perdo", forma: "Mentem", nivel: 10, total: 14, sec: "PeMe" },
      { n: "El Descanso del Espíritu Errante", tec: "Perdo", forma: "Mentem", nivel: 15, total: 19, sec: "PeMe" },
      { n: "El Descanso del Espíritu Errante", tec: "Perdo", forma: "Mentem", nivel: 25, total: 19, sec: "PeMe" },
      { n: "Atravesar el Velo Feérico", tec: "Intellego", forma: "Vim", nivel: 20, total: 17, sec: "InVi" },
      { n: "Atravesar el Velo Mágico", tec: "Intellego", forma: "Vim", nivel: 20, total: 17, sec: "InVi" },
      { n: "Revelar el Ojo Invisible", tec: "Intellego", forma: "Vim", nivel: 20, total: 17, sec: "InVi" }
    ],
    notas: "Glaucon es un Buscador especializado en explorar zonas montañosas en busca de antiguos templos Mercurianos. Como lanzar hechizos le resulta doloroso, cree que si encuentra una fuente de magia más antigua que la suya podrá ayudarle a comprender el porqué de la atroz naturaleza de su Don. Glaucon evita al resto de magi de su Casa, con la esperanza de evitar así las responsabilidades que tienen los magi Trianomae. A los Tenentes Occultorum les molesta la actitud de Glaucon, ya que se muestra reacio a revelar las localizaciones específicas de sus viajes, y en especial el lugar donde se encuentra su fuente secreta de vis." },
];
