/* Fichas de «Casas de Hermes: Societates» (Atlas Games; edición española de Holocubierta), texto literal del libro, para el Bestiario
   (bestiarioasist.js), con el formato de bestiariocastas.js: Wahhab, el yinnī de ejemplo del capítulo de la Casa Ex Miscellanea (saḥirs
   herméticos, pág. 186). Texto del PDF del libro (libros/es/hoh-s.pdf). */

const C = (int, per, pre, com, fue, vit, des, rap) => ({ Inteligencia: int, Percepción: per, Presencia: pre, Comunicación: com, Fuerza: fue, Vitalidad: vit, Destreza: des, Rapidez: rap });
const A = (n, ini, ata, def, dan) => ({ n, ini, ata, def, dan });
const H = (n, v, esp) => ({ n, v, esp });
const P = (n, coste, ini, forma, desc) => ({ n, coste, ini, forma, desc });
const INF = 'Infatigable';

export const EXMISC_LIBRO = '«Casas de Hermes: Societates» (Holocubierta Ediciones, 2025; © Trident, Inc. d/b/a Atlas Games)';
export const EXMISC_CRI_SECS = [
  ["exmiscellanea", "Casa Ex Miscellanea", "Capítulo IV: Wahhab, el yinnī de ejemplo de los saḥirs herméticos."],
];

export const EXMISC = [
  { id: "hos-wahhab", sec: "exmiscellanea", pag: 186, reino: "magica", nombre: "Wahhab", concepto: "Yinnī de fuego (ejemplo de la Virtud Siḥr de los saḥirs herméticos)", tam: 2, car: C(-1, 2, 2, 0, 3, 2, 1, 0),
    c: { reino: "magica", poder: 15, forma: "Ignem", animal: false, edad: "", confianza: "1 (3)", aguante: 6, fatiga: INF, carga: "",
      ataques: [A("Mandoble", 2, 10, 6, 12)],
      habilidades: [H("Árabe", 4, "negociaciones"), H("Arma Grande", 3, "mandoble"), H("Atletismo", 3, "saltar"), H("Clarividencia", 4, "yinnī"), H("Penetración", 4, "calor")],
      poderes: [P("Moldeador del Fuego", "1–3", 0, "Ignem", "Duplica cualquier hechizo no ritual de Creo o Muto Ignem de nivel quince o menos, a un coste de un punto de poder por magnitud del efecto."),
        P("Etéreo", 0, "constante", "Mentem", "Wahhab es invisible e intangible por naturaleza y no puede ser afectado por el mundo físico. La magia solo puede afectarlo directamente si el lanzador es capaz de percibirlo. En esta forma no tiene estadísticas físicas ni puntuaciones de combate. Si no asume su forma corpórea, sus características físicas solo se utilizan cuando interactúa con otras criaturas incorpóreas."),
        P("Vestir el Velo Corpóreo", 2, 1, "Corpus", "Wahhab puede adoptar la forma física que se describe en el apartado de «Apariencia» para albergar su forma espiritual; cuando lo hace, adquiere las características físicas, el tamaño, las estadísticas de combate y los niveles de heridas que aparecen en su ficha. Además, Wahhab no puede fatigarse. Sus armas y armaduras también se crean con este poder. Este cuerpo puede durar hasta que Wahhab decida que ya no lo necesita, y matarlo o destruirlo no afecta en absoluto al yinnī."),
        P("Presencia", 0, "constante", "Mentem", "Wahhab es consciente de todo lo que pasa en el lugar donde mora. Para que este poder pueda percibir a seres con resistencia mágica, tiene que penetrarla.")],
      cualidades: "Virtudes y Defectos: Sabiduría de las Dunas; Cambiapieles, Clarividencia; Avaricia.", rasgos: "Codicioso +5, Valiente +3, Orgulloso +2", reputaciones: "", equipo: "",
      vis: "Se puede recolectar un peón de vis Ignem al año en el lugar donde mora. El peón tiene la forma de una llama centelleante que aparece sobre el agrietado altar que hay allí. Si se destruye su forma física, su cuerpo contiene tres peones de vis Ignem.",
      apariencia: "Wahhab puede asumir la apariencia de un hombre enorme y musculoso, con piel de color rojo cobrizo y el pelo negro. El yinnī lleva una espada curva inmensa y viste un jubón de escamas de metal (armadura parcial), cuyas placas tienen la forma de lenguas de fuego. Cuando está en su forma física, puede utilizar su Virtud Cambiapieles para adoptar la forma de un halcón del desierto.",
      notas: "Penalizaciones por heridas: –1 (1–7), –3 (8–14), –5 (15–21), Incapacitado (22–28), Muerto (29+). " + "Wahhab es un yinnī que habita las ruinas de un antiguo templo de un dios olvidado, cuyo origen es anterior al cristianismo y a la llegada del islam a Iberia. Wahhab es un espíritu de fuego que disfruta del calor achicharrante de su desértico hogar. Wahhab es apasionado, valiente y vanidoso, y le encanta cómo se reflejan las llamas en los metales preciosos y las gemas, las cuales acumula en un escondite secreto. Wahhab se puede utilizar como plantilla para crear otros yinn; échale un vistazo a las reglas para crear espíritus que vienen en el suplemento de El reino del poder mágico. Todos los yinn pueden emular hechizos herméticos relacionados con su elemento (ver el poder Moldeador del Fuego), pero no pueden crear efectos de nivel superior a su Poder. Los genios más poderosos pueden tener más poderes, como la traslación instantánea o la creación de riqueza. Además, como son espíritus de lugares, los sitios donde moran actúan como una conexión arcana que otorga una bonificación de +1 al multiplicador de la penetración;" } },
];
