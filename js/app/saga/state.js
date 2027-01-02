/* La saga en curso: tablas fijas (estaciones, características, habilidades…) y el estado compartido S. */
import { norm } from '../base.js';

/* ================================================================== SAGA EN CURSO
   Live data kept in the saga's database on the server (window.EM_WEB.db, see js/gate.js):
     personajes/{id}      one document per character (sheet + starting experience)
     avance/{pj}--{y}-{s} one document per character and season: activity + XP split
     vis/{id}             vis movements recorded from the web
     tesoreria/{id}       treasury movements recorded from the web
     saga/estado          the saga's current season and the covenant aura
     virtudes/{id}        virtues and flaws made for this saga alone (creation/vdtab.js); new sagas start without them
     libros/{id}          the covenant's books, summae and tractatus: title, subject, level, quality (saga/libros.js); the Build Points of its sheet point to them
     textos/{id}          laboratory texts added in the web to the saga's library sheet (saga/library.js), which the seasons learn, invent, decipher and translate
     armeria/{id}         the covenant's armoury: weapons, armour and gear (saga/covenant.js)
     laboratorios/{id}    the magi's laboratories (Covenants, section 9): dueno = the character's id, or '' when free (saga/laboratory.js)
     cronica/{id}         the saga's chronicle, one entry per season or event (saga/covenant.js)
     alianzas/{id}        other covenants, by Tribunal, that the master adds (saga/covenant.js); the main one is in saga/estado (saga/alianzaprincipal.js)
     partidas/{id}        the games each master prepares, only for them and the masters they let see it (saga/partidas.js)
     pnotas/{id}          the players' notes on the characters and places shown from a game (saga/partidas.js)
     espias/{pj}          a player character's spy network: agents and attempts (saga/espias.js)
     lugares/{id}         the places the masters keep from their games to use them again {n, sub, d, fotos, tipo, nivel} (saga/partidas.js);
                          only the masters see them
     plantillas/{id}      character templates the masters upload (saga/plantillas.js): {n, grupo, nombre, d (a sheet) or t (book format)}
     concilio/{id}        the covenant council's meetings (saga/concilio.js): {anio, est, tipo, titulo, asist: [member ids], abierta, delega: {member: member},
                          props: [{id, t, tema, resol, minimo, oficial, estado, res}]}; only the masters write them
     votos/{acta}--{prop}--{member}  a member's vote on a proposal {v: si|no|abs, secreto}; a player casts it only for the members whose account they are
                          (ficha.gob.miembros[].cuenta) or who delegated them their sigil; the server hides secret ones from the other players
     secretos/{id}        what only the masters and one player see (para: the player's user name), as the covenant's Unknown Hook
                          (secretos/desconocida, saga/alianza.js); the server does not send it to anyone else
   The Excel pages stay as the archive; these views grow season by season. */
const SEASONS = ['Primavera', 'Verano', 'Otoño', 'Invierno'];
const CHARS = ['Inteligencia', 'Percepción', 'Fuerza', 'Vitalidad', 'Presencia', 'Comunicación', 'Destreza', 'Rapidez'];
const TIPOS = ['Magus', 'Aprendiz', 'Compañero', 'Grog', 'Otro'];
const TIPOS_PL = { Magus: 'Magi', Aprendiz: 'Aprendices', 'Compañero': 'Compañeros', Grog: 'Grogs', Otro: 'Otros' };
const CASAS = ['Bjornaer', 'Bonisagus', 'Criamon', 'Ex Miscellanea', 'Flambeau', 'Guernicus', 'Jerbiton', 'Mercere', 'Merinita', 'Tremere', 'Tytalus', 'Verditius'];
const VALORES = ['Menor', 'Mayor', 'Gratuita', 'Especial'];
const VD_CATS = ['General', 'Hermética', 'Sobrenatural', 'Estatus Social', 'Mistérica', 'Personalidad', 'Historia', 'Heroica', 'Corrupta', 'Infantil', 'Especial'];
const ACT_TIPOS = [
  ['Estudio: summa', 'la calidad de la summa; no sube por encima de su nivel.'],
  ['Estudio: tractatus', 'la calidad del tractatus.'],
  ['Estudio: vis', 'dado de estrés + aura (solo Artes).'],
  ['Aprender', 'de un maestro que enseña esta estación: Comunicación + Enseñanza + 3 (+6 con un solo alumno, +3 con dos) + Virtudes; límite: la puntuación del maestro. Los hechizos, hasta sus Totales de Laboratorio, y 2 px de exposición en la Técnica o la Forma de uno de ellos.'],
  ['Enseñar', 'el maestro solo gana exposición: 2 px en Enseñanza o en el idioma de la clase.'],
  ['Enseñanza', 'Comunicación del maestro + Enseñanza + 3 + bonos; límite: la puntuación del maestro.'],
  ['Entrenar', 'el entrenador solo gana exposición: 2 px en la Habilidad que entrena.'],
  ['Entrenamiento', 'con un entrenador que entrena esta estación: su puntuación + 3; límite: su puntuación. Solo Habilidades y un entrenado.'],
  ['Entrenar en grupo', '4 px, los de la práctica, en una habilidad de combate. Quienes pasan juntos la estación forman un grupo entrenado.'],
  ['Aventura', '5 a 10, repartida entre lo que se usó.'],
  ['Práctica', '4 a 8, normalmente 4.'],
  ['Exposición', '2 px.'],
  ['Domar una criatura', 'exposición: 2 px en algo relacionado, como Manejo de animales. Los puntos se acumulan en estaciones seguidas hasta superar el Poder de la criatura.'],
  ['Laboratorio', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: extraer vis', 'exposición: 2 px en algo relacionado. Un peón de vis Vim por cada diez puntos del Total de Creo Vim.'],
  ['Laboratorio: aprender de textos', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: inventar un hechizo', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: ayudar a otro mago', 'exposición: 2 px en algo relacionado. Un aprendiz que ayuda a su maestro a hacer un hechizo o un objeto mágico entiende sus notas cifradas hasta su nivel.'],
  ['Laboratorio: descifrar un texto', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: crear o montar un laboratorio', 'exposición: 2 px en algo relacionado. Dos estaciones: tres libras la primera y dos la segunda.'],
  ['Laboratorio: mejorar el laboratorio', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: crear un objeto mágico', 'exposición: 2 px en algo relacionado.'],
  ['Laboratorio: fijar una Conexión Arcana', 'exposición: 2 px en algo relacionado. Una estación y un peón de vis de Vim.'],
  ['Traducir textos de laboratorio', 'exposición: 2 px en algo relacionado.'],
  ['Escribir un libro', 'exposición: 2 px en algo relacionado, como el idioma o la materia del libro. Summa: Comunicación + Lenguaje puntos por estación hasta el nivel (Artes) o 5 × nivel (Habilidades); tractatus: una estación.'],
  ['Copiar un libro', 'exposición: 2 px en algo relacionado, como Profesión: Escriba. Detallada: un tractatus por estación o 6 + Profesión: Escriba puntos para una summa; rápida: el triple, con un punto menos de calidad.'],
  ['Reputación', '1 px por cada acción notable que encaje con la Reputación (de 1 a 2 hacen falta 10); se anota con su nombre en el reparto.'],
  ['Informidad', 'puntos de Informidad (no de experiencia): 5 × la puntuación que va a alcanzar; se ganan viviendo en un aura de 6 o más o por efectos místicos poderosos.'],
  ['Otro', '']
];
/* types no longer offered when choosing a season's activity (an adventure is chosen below the type, teaching is «Aprender» /
   «Enseñar»); an entry that already has one keeps it */
const ACT_OCULTOS = ['Aventura', 'Enseñanza', 'Reputación', 'Informidad'];
/* a season with more than one activity (seasons.js): its other activities (ent.otras: [{tipo, actividad, xp}], xp in the one the
   experience comes from) and the adventure the player wrote down (ent.avent: {partida, n, px}), in lines */
const otraXp = ent => ((ent && ent.otras) || []).find(o => o.xp) || null;
const otrasTxt = ent => {
  const av = ent && ent.avent, pr = ent && ent.premio;
  return ((ent && ent.otras) || []).map(o => 'También: ' + [o.tipo, o.actividad].filter(Boolean).join(' · ') + (o.xp && !pr ? ' (de aquí sale la experiencia)' : ''))
    .concat(av && av.n && !(pr && pr.partida === (av.partida || 'mano')) ? ['Participó en la aventura «' + av.n + '».'] : [])
    .concat(ent && ent.confAv > 0 ? ['Ganó ' + ent.confAv + (ent.confAv === 1 ? ' Punto' : ' Puntos') + ' de Confianza en la aventura.'] : []);
};
const ABIL_CATS = ['Generales', 'Marciales', 'Académicas', 'Arcanas', 'Sobrenaturales', 'Idiomas vivos', 'Lenguas muertas', 'Conocimientos de área', 'Conocimientos de Organización', 'Manufacturas', 'Profesiones', 'Reputaciones', 'Otras'];
const ABIL_STD = {
  'Generales': ['Ajedrez', 'Atención', 'Atletismo', 'Cazar', 'Cirugía', 'Concentración', 'Don de gentes', 'Embaucar', 'Encanto', 'Enseñanza', 'Etiqueta', 'Intriga', 'Liderazgo', 'Manejo de animales', 'Montar', 'Música', 'Nadar', 'Pelea', 'Prestidigitación', 'Regatear', 'Sigilo', 'Socializar', 'Supervivencia'],
  'Marciales': ['Un arma', 'Arma grande', 'Arco', 'Arrojadiza'],
  'Académicas': ['Artes Liberales', 'Filosofía', 'Ley civil y canónica', 'Ley común', 'Medicina', 'Teología', 'Derecho Islámico', 'Derecho Rabínico', 'Teología Islámica', 'Teología Hebrea', 'Conocimiento de los Distaurnanja', 'Conocimiento de los Riadiines'],
  'Arcanas': ['Con. divino', 'Con. feérico', 'Con. infernal', 'Con. mágico', 'Derecho Hermético', 'Parma Mágica', 'Penetración', 'Precisión', 'Sab. Enigmática', 'Teoría Mágica'],
  'Sobrenaturales': ['Augurios', 'Segunda vista', 'Sentir lo santo y lo profano', 'Zahorí', 'Cambiaformas', 'Conexión con la Naturaleza', 'Empatía Animal', 'Fascinación', 'Música Encantada', 'Sensibilidad a la Magia', 'Abjuración', 'Ataduras de Protección', 'Siḥr', 'Tempestiario', 'Ṭillasm', 'Ayuda del Santo', 'Magia Extática', 'Mal de Ojo'],
  'Lenguas muertas': ['Latin', 'Griego', 'Hebreo'],
  'Conocimientos de Organización': ['Orden de Hermes', 'Iglesia']
};
/* the trades the books use for something: [name, 'M' Manufactura | 'P' Profesión, other ways of writing it (tkeys), what it is for] */
const OFICIOS = [
  ['Armero', 'M', 'armeria armorer armourer', 'Ahorra gasto de Armas y Armaduras a la alianza.'],
  ['Autómatas', 'M', 'automata', 'Construye autómatas (Cultos Mistéricos).'],
  ['Calderero', 'M', 'caldereria', 'Ahorra gasto de Consumibles a la alianza.'],
  ['Cantero', 'M', 'canteria mason stonemason stonemasonry', 'Ahorra gasto de Edificios; arquitectura como arte.'],
  ['Carpintero', 'M', 'carpinteria carpenter carpentry', 'Ahorra gasto de Consumibles y Edificios.'],
  ['Cervecero', 'M', 'brewer brewing', 'Ahorra gasto de Provisiones a la alianza.'],
  ['Curtidor', 'M', 'curtiduria tanner tanning', 'Ahorra gasto de Consumibles a la alianza.'],
  ['Ebanista', 'M', 'ebanisteria fabricante-de-muebles furniture-maker', 'Muebles: ahorra gasto de Edificios.'],
  ['Encuadernador', 'M', 'encuadernacion bookbinder bookbinding', '+1 a la Calidad máxima de un libro (con 6 o más).'],
  ['Escultor', 'M', 'escultura sculptor sculpture', 'Obras de arte: Calidad Estética.'],
  ['Espadero', 'M', 'swordsmith', 'Ahorra gasto de Armas y Armaduras a la alianza.'],
  ['Fabricante de tintas', 'M', 'tintas ink-maker', 'Ahorra gasto de Materiales de Escritura.'],
  ['Flechero', 'M', 'fletcher fletching', 'Ahorra gasto de Armas y Armaduras a la alianza.'],
  ['Herrador', 'M', 'farrier', 'Cuida los cascos y hierra a los caballos.'],
  ['Herrero', 'M', 'herreria blacksmith blacksmithing metalsmith metalurgia metalista forjador', 'Ahorra gasto de Consumibles; runas de Verditius.'],
  ['Iluminador', 'M', 'iluminacion illuminator illumination', '+1 a la Calidad máxima de un libro (con 6 o más).'],
  ['Lapidario', 'M', 'lapidary', 'Ahorra gasto de Laboratorios a la alianza.'],
  ['Orfebre', 'M', 'orfebreria goldsmith', 'Artesano raro (Laboratorios); joyas como arte.'],
  ['Pergaminero', 'M', 'percamenarius percamenario pergamineria parchment-maker', 'Artesano raro: ahorra en Materiales de Escritura.'],
  ['Pintor', 'M', 'pintura painter painting', 'Obras de arte: Calidad Estética.'],
  ['Platero', 'M', 'plateria silversmith', 'Ahorra gasto de Laboratorios a la alianza.'],
  ['Poeta', 'M', 'poesia poetry poet', 'Poemas y canciones: Calidad Estética.'],
  ['Runas', 'M', 'runes', 'Graba runas (vitkir).'],
  ['Techador', 'M', 'roofer thatcher', 'Ahorra gasto de Edificios a la alianza.'],
  ['Tejedor', 'M', 'tejer tejido weaver weaving', 'Ahorra gasto de Consumibles a la alianza.'],
  ['Tonelero', 'M', 'toneleria cooper cooperage', 'Ahorra gasto de Consumibles a la alianza.'],
  ['Velero', 'M', 'cereria candlemaker candle-maker', 'Velas: ahorra gasto de Consumibles.'],
  ['Vidriero', 'M', 'cristalero soplador-de-vidrio vidrio cristaleria glassblower glazier', 'Artesano raro: vidrio de laboratorio.'],
  ['Viticultor', 'M', 'viticultura vintner', 'Ahorra gasto de Provisiones a la alianza.'],
  ['Zapatero', 'M', 'zapateria shoemaker cobbler', 'Ahorra gasto de Consumibles a la alianza.'],
  ['Acróbata', 'P', 'acrobat', 'Espectáculos: Calidad Estética.'],
  ['Adiestrador de animales', 'P', 'animal-trainer domador', 'Enseña trucos a los animales.'],
  ['Apotecario', 'P', 'boticario apothecary', 'Busca ingredientes y prepara medicinas.'],
  ['Barquero', 'P', 'boating boatman', 'Gobierna barcas en ríos difíciles.'],
  ['Cetrero', 'P', 'halconero falconer', 'Lleva la halconera (tirada de invierno).'],
  ['Chambelán', 'P', 'chamberlain', 'Suma Lealtad en la alianza.'],
  ['Escriba', 'P', 'escribano copista scribe', 'Copia libros; +1 a la Calidad máxima (con 6 o más).'],
  ['Heraldo', 'P', 'herald', 'Reconoce blasones y encuentra torneos.'],
  ['Ingeniero de asedio', 'P', 'siege-engineer', 'Máquinas de asedio y defensa de castillos.'],
  ['Maestro de Perreras', 'P', 'maestro-de-perrera master-of-kennels', 'Lleva la perrera (tirada de invierno).'],
  ['Marinero', 'P', 'sailor sailing', 'Gobierna barcos: tormentas y combate naval.'],
  ['Mariscal', 'P', 'marshal', 'Lleva la cuadra y cura caballos.'],
  ['Mayoral', 'P', 'steward', 'Suma Lealtad en la alianza.'],
  ['Mercader', 'P', 'comerciante merchant', 'Comercio: puntos de trabajo.'],
  ['Minero', 'P', 'miner mining', 'Cava minas y túneles.'],
  ['Narrador', 'P', 'storyteller cuentacuentos', 'Crea ofrendas habladas a las hadas.'],
  ['Predicador', 'P', 'predicacion preacher preaching', 'Conmueve y enseña la fe a un público.'],
  ['Trovador', 'P', 'trouvere juglar minstrel minnesinger', 'Canciones y poemas en público: Calidad Estética.'],
  ['Zapador', 'P', 'sapper', 'Mina murallas y las defiende.']
];
const OF_SEC = { M: 'Manufacturas', P: 'Profesiones' };
['M', 'P'].forEach(s => { ABIL_STD[OF_SEC[s]] = OFICIOS.filter(o => o[1] === s).map(o => (s === 'M' ? 'Manufactura (' : 'Profesión (') + o[0] + ')'); });
/* what each Characteristic stands for (Reglas básicas, «Aspectos básicos del personaje», p. 25) */
const CHAR_DESC = {
  Inteligencia: 'Capacidad de análisis y síntesis de conceptos, y la memoria. Importa para lo que pide razonar y es primordial para las Artes herméticas (y el trabajo de laboratorio). Una Inteligencia baja no es ser estúpido: el sentido común y la sabiduría no dependen de ella.',
  Percepción: 'El talento para darse cuenta de las cosas y el poder de la intuición. Importa para Atención, Cazar y Don de gentes.',
  Fuerza: 'El poderío físico: levantar, empujar, derribar, tirar. Importa al blandir un arma cuerpo a cuerpo y en la fuerza bruta.',
  Vitalidad: 'El límite de esfuerzo y el castigo físico que se aguanta; la resistencia mental y física. De ella depende el lanzamiento de hechizos, la Carga, ignorar la fatiga y aguantar las heridas.',
  Presencia: 'La apariencia, la conducta y el carisma. Importa para causar buena impresión y liderar; mide lo imponente o intimidatorio que resulta alguien.',
  Comunicación: 'La aptitud para expresarse, de palabra o de otro modo. Importa para influir o comunicarse, y para escribir buenos libros.',
  Destreza: 'Moverse con agilidad y manipular objetos con precisión: coordinación, motricidad, elegancia. Ayuda a blandir una espada o lanzar un cuchillo.',
  Rapidez: 'La velocidad de reacción y los reflejos: quién actúa primero. También mide lo bien que se hace algo con prisa. Se resta la Carga.'
};
const TAM_DESC = 'Tamaño: casi todos los humanos tienen 0 (adulto medio). Cada 3 puntos son diez veces más o menos de masa; un humano adulto puede ir de −2 a +2 con las Virtudes o Defectos adecuados. Las heridas son de 5 + Tamaño puntos.';
const tkey = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const CAT_OF = {};
Object.keys(ABIL_STD).forEach(c => ABIL_STD[c].forEach(n => { CAT_OF[tkey(n)] = c; }));
/* the languages by their name («Occitano», «Italiano del norte»), for the ones written by hand without their category: '' if it is not one */
const LENG_VIVAS = new Set(('arabe aragones aleman altoaleman bajoaleman amazige anglosajon armenio asturiano asturleones bereber bizantino breton bretonico bulgaro cumano castellano catalan checo cornico corso croata curdo danes '
  + 'escoces eslavo eslovaco esloveno espanol estonio euskera finlandes finnico flamenco frances franconio frisio gaelico galaicoportugues gales gallego gascon georgiano hungaro ingles irlandes islandes '
  + 'italiano kurdo langue leones leton lituano lombardo magiar maltes manes mongol mozarabe napolitano navarro neerlandes noruego normando nordico occitano persa picardo polaco portugues provenzal prusiano romance romaico '
  + 'romani ruso ruteno sardo serbio siciliano sueco toscano turco valon vasco veneciano yidis '
  + 'albanes carelio dalmata francoprovenzal livonio retorromance valaco').split(' '));
const LENG_MUERTAS = new Set('latin griego hebreo arameo siriaco copto gotico punico etrusco acadio sumerio'.split(' '));
function catLengua(n) {
  const k = tkey(n), w = k.split('-')[0];
  return LENG_MUERTAS.has(w) || /^(idioma|lengua)-muert[oa]/.test(k) ? 'Lenguas muertas' : LENG_VIVAS.has(w) || /^((alto|bajo)-aleman|idioma|(lengua|lenguaje|lingua)-(matern[oa]|viv[oa]|mater|nativ[oa])|segundo-idioma)(-|$)/.test(k) ? 'Idiomas vivos' : '';
}

/* the same trade however it is written: «Profesión: Escriba», «Profesión (Escriba)», «Profesion Escriba», «Manufactura (…)», «Craft: …»
   and, for the trades of OFICIOS, the bare name («Copista»). '' if the name is not a trade */
const OF_ID = new Map(), OF_DE = new Map();
OFICIOS.forEach(([n, sec, otros, uso]) => {
  const id = tkey(n);
  [id].concat(otros.split(' ')).forEach(a => { OF_ID.set(a, id); if (/^[a-z]+o$/.test(a)) OF_ID.set(a.slice(0, -1) + 'a', id); else if (/^[a-z]+or$/.test(a)) OF_ID.set(a + 'a', id); });
  OF_DE.set('of:' + id, { sec: OF_SEC[sec], uso: uso });
});
const OF_PRE = /^(?:profesion|profession|manufactura|artesania|craft)-(?:(?:de-la|de-los|de-las|del|de)-)?(.+)$/;
function claveOficio(n) {
  const k = tkey(String(n || '').replace(/\((?:corrupta|corrupto)\)\s*$/i, '')), m = OF_PRE.exec(k), id = OF_ID.get(m ? m[1] : k);
  return id ? 'of:' + id : m ? 'of:' + m[1] : '';
}
/* the key to compare two Abilities by name */
const claveHab = n => claveOficio(n) || tkey(n);
/* the row of an Ability in a list of a sheet: by its name, or by its trade (a Reputation is never a trade) */
function filaHab(L, n) {
  const k = tkey(n), of = claveOficio(n);
  return L.find(x => tkey(x.n) === k) || (of ? L.find(x => x.cat !== 'Reputaciones' && claveOficio(x.n) === of) : undefined);
}
const usoOficio = n => (OF_DE.get(claveOficio(n)) || { uso: '' }).uso;

/* the trades: «Manufactura (…)» and «Profesión: …», and the ones that make things written by their bare name («Cristalero»), which are a
   Manufactura (ArM5: a Profesión is a job that makes no objects): '' if it is not one */
const MANUF = /^(manufactura|artesan[oi]a?|(cristaler|vidrier|herrer|carpinter|ebanist|canter|albanil|alfarer|ceramist|zapater|orfebre|joyer|plater|cuchiller|espader|toneler|cester|tintorer|peleter|talabarter|guarnicioner|cordeler|flecher|hilander|costurer|encuadernador|sastre)[a-z]*|(herrador|escultor|pintor|tejedor|curtidor|bordador|fundidor|forjador|iluminador)a?|escultura|pintura|armer[oa])(-|$)/;
const catOficio = n => { const k = tkey(n); return MANUF.test(k) || /^craft-/.test(k) ? 'Manufacturas' : /^profess?ion(-|$)/.test(k) ? 'Profesiones' : (OF_DE.get('of:' + OF_ID.get(k)) || { sec: '' }).sec; };

/* js/gate.js sets window.EM_WEB (saga, role, database) before starting the page; keys in this browser carry the saga */
const KEYP = (window.EM_WEB.saga ? window.EM_WEB.saga.id : 'invitado') + ':';
const S = { db: null, assets: null, uid: null, canWrite: null, owner: null, status: 'loading', pj: {}, av: {}, vis: {}, tes: {}, vd: {}, tx: {}, li: {}, arm: {}, cro: {}, al: {}, lab: {}, par: {}, pno: {}, esp: {}, pla: {}, lug: {}, sec: {}, con: {}, vot: {}, ses: {}, asi: {}, estado: null, fuera: {}, seen: {}, fresh: {}, timer: null };
const SUBS = [['personajes', 'pj'], ['avance', 'av'], ['vis', 'vis'], ['tesoreria', 'tes'], ['virtudes', 'vd'], ['textos', 'tx'], ['libros', 'li'], ['armeria', 'arm'], ['cronica', 'cro'], ['alianzas', 'al'], ['laboratorios', 'lab'], ['partidas', 'par'], ['pnotas', 'pno'], ['espias', 'esp'], ['plantillas', 'pla'], ['lugares', 'lug'], ['secretos', 'sec'], ['concilio', 'con'], ['votos', 'vot'], ['sesiones', 'ses'], ['asistencia', 'asi'], ['saga/estado', 'estado']];

/* the goods that stayed with a covenant when it stopped being the main one (alianzaprincipal.js): their documents carry deAl, that covenant's
   id, and go to S.fuera[key] instead of S[key], so no page counts them. conFuera(key): all of them, for what a past season left written.
   archivoDe(que): the covenant that kept a part of the saga's archive («ficha», «vis» or «bib»), or '' while it is the main one's */
const CON_DUENO = ['vis', 'tes', 'li', 'tx', 'arm', 'con'];
const conFuera = key => Object.assign({}, S.fuera[key], S[key]);
const archivoDe = que => ((S.estado && S.estado.archivoDe) || {})[que] || '';

// the groups of a covenant's sheet of inhabitants (here, a leaf module: pnjlugar.js reads them as it loads)
// [key, name, kind for the points table]
const GRUPOS = [['consejo', 'Miembros del Consejo', 'magus'], ['companeros', 'Compañeros', 'comp'], ['aprendices', 'Aprendices', 'esp'],
  ['especialistas', 'Especialistas', 'esp'], ['artesanos', 'Artesanos', 'esp'], ['turba', 'Turba', 'otro'], ['jornaleros', 'Jornaleros', 'otro'],
  ['sirvientes', 'Sirvientes', 'otro'], ['transportistas', 'Transportistas', 'otro'], ['dependientes', 'Dependientes', 'otro'],
  ['fuentes', 'Trabajadores de las Fuentes de Ingresos', 'nada'], ['nodep', 'No Dependientes', 'nada'], ['animales', 'Animales', 'caballo']];
export { otraXp, otrasTxt, archivoDe, CON_DUENO, conFuera, CHAR_DESC, TAM_DESC, ABIL_CATS, ABIL_STD, ACT_OCULTOS, ACT_TIPOS,CASAS, CAT_OF, catLengua, catOficio, claveHab, claveOficio, filaHab, usoOficio, CHARS, GRUPOS, KEYP, S, SEASONS, SUBS, TIPOS, TIPOS_PL, tkey, VD_CATS };
