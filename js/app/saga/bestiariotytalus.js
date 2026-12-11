/* Fichas de «Casas de Hermes: Societates» (Atlas Games; edición española de Holocubierta), texto literal del libro, para el Bestiario
   (bestiarioasist.js), con el formato de bestiariocastas.js: los dos espíritus del capítulo de la Casa Tytalus (el espíritu de la ira,
   pág. 137, que invoca el hechizo Invocar el espíritu de la ira, y el Aspecto de Zelo, pág. 139). Texto del PDF del libro
   (libros/es/hoh-s.pdf). */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });
const H = (n, v, esp) => ({ n, v, esp });
const P = (n, coste, ini, forma, desc) => ({ n, coste, ini, forma, desc });
const INF = 'Infatigable';

export const TYTALUS_LIBRO = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)';
export const TYTALUS_CRI_SECS = [
  ["tytalus", "Casa Tytalus", "Capítulo III: el espíritu de la ira y el Aspecto de Zelo."],
];

const INCORPOREO = "El espíritu es invisible e intangible y nada de lo que hay en el mundo físico puede afectarlo. Para que el espíritu pueda ser objetivo de un efecto mágico, el lanzador debe poder percibirlo de algún modo. Las Características físicas del espíritu solo se utilizan cuando interactúa con otras entidades incorpóreas.";

export const TYTALUS = [
  { id: "hos-espiritu-ira", sec: "tytalus", pag: 137, reino: "magica", nombre: "Espíritu de la ira", concepto: "Espíritu de la ira, invocado por el hechizo Invocar el espíritu de la ira", tam: 0, car: C(-1, 0, 1, 3, 3, 1, 2, 1),
    c: { reino: "magica", poder: 20, forma: "Mentem", animal: false, edad: "", confianza: "", aguante: 0, fatiga: INF, carga: "0 (0)",
      ataques: [], habilidades: [],
      poderes: [P("Incorpóreo", 0, "constante", "Mentem", INCORPOREO),
        P("Furia", 3, 2, "Mentem", "El objetivo de este poder debe sacar nueve o más en un dado de estrés si no quiere caer presa de una ira destructiva e incontrolable, y puede tirar cada asalto para intentar calmarse. Si pifia, intentará matar a todos a su alrededor. Si el objetivo tiene un Rasgo de Personalidad apropiado, tiene que sumarlo o restarlo a estas tiradas.")],
      cualidades: "Ira.", rasgos: "Iracundo +6", reputaciones: "", equipo: "", vis: "",
      apariencia: "Para aquellos con Clarividencia (o cualquier otra cosa parecida), este espíritu de la ira se asemeja a un humano con la cara roja, con los músculos y los tendones crispados por la furia de su ira, que no para de gritar con rabia al mundo.",
      notas: "En el libro la primera Característica figura como «Ast» (se ha puesto en Inteligencia)." } },
  { id: "hos-aspecto-zelo", sec: "tytalus", pag: 139, reino: "magica", nombre: "Aspecto de Zelo", concepto: "Aspecto de Zelo, el demon de la rivalidad, la envidia y la competitividad", tam: 0, car: C(3, 4, 2, 2, 0, 1, 1, 2),
    c: { reino: "magica", poder: 20, forma: "Mentem", animal: false, edad: "", confianza: "", aguante: 0, fatiga: INF, carga: "0 (0)",
      ataques: [], habilidades: [H("Don de Gentes", 4, "rivalidades"), H("Intriga", 6, "rivalidad")],
      poderes: [P("Incorpóreo", 0, "constante", "Mentem", INCORPOREO),
        P("Toque etéreo", 5, 1, "Corpus", "Zelo puede compartir su naturaleza incorpórea. El poder dura mientras Zelo esté en contacto con el objetivo y tiene que penetrar cualquier resistencia mágica que haya, por lo que lo normal es que los magi bajen sus Parmae para que funcione con ellos."),
        P("Navegar por los mares de la rivalidad", 2, 5, "Mentem", "El espíritu percibe las intrigas en las que está implicado el objetivo y puede viajar instantáneamente hasta la ubicación de cualquiera de sus rivales. Cuando viaja de esta forma, puede llevar consigo a cualquier ser incorpóreo.")],
      cualidades: "Maña con Intriga.", rasgos: "Ladino +3", reputaciones: "", equipo: "", vis: "",
      apariencia: "Zelo se presenta como un joven griego con un par de enormes alas de plumas negras que viste una túnica sencilla y lleva una corona de laurel en la cabeza.",
      notas: "Zelo es el demon de la rivalidad, la envidia y la competitividad, por lo que nunca se presta a resolver un conflicto con otro, sin embargo, nunca tiene inconvenientes en brindar su ayuda para propagar los enfrentamientos. Para Zelo, las redes de rivalidad y celos que envuelven a las personas son como una maraña de intrigas, y es capaz de seguir sus hilos hasta cada una de sus fuentes. Habilidades: Intriga 6 + 2 (rivalidad), es decir, 6 con el bono de 2 de Maña con Intriga en su especialidad." } }
];
