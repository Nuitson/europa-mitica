/* Las tradiciones con Artes propias y los poderes de los demás reinos que se lanzan desde la pestaña «Magia» (la lista se junta con la de magiapropiadatos.js, que
   explica cómo es cada poder). Aquí están también las Artes de esas tradiciones: en la ficha se guardan como Habilidades Sobrenaturales con su nombre
   («Gruagach: Dar», «Elementalista de Aire», «Succurro», «Rito: Vuelo»…); las que el libro cuesta como Habilidad («Artes difíciles») usan la tabla de Habilidades y las demás,
   la de Artes (RE_ACEL en rules.js). «Poner sus Artes» (magiapropia.js) las escribe todas de una vez.
   Las fórmulas son las de los libros que dice «lib», traducidos en Ayudas. */
import { auraNow, auraOculta, numv } from './rules.js';
import { tkey } from './state.js';

export const techo = (a, b) => Math.ceil(a / b);
export const uno = (n, s, p) => n + ' ' + (n === 1 ? s : p);
export const REINOS = [['mag', 'Mágico'], ['fee', 'Feérico'], ['inf', 'Infernal'], ['div', 'Divino']];
export const CON_REINO = { mag: /^(con|conocimiento)-magico$/, fee: /^((con|conocimiento)-(del-poder-)?feerico|cultura-feerica)$/, inf: /^(con|conocimiento)-(del-poder-)?infernal$/, div: /^((con|conocimiento)-(del-poder-)?divino|conocimiento-del-dominio)$/ };

/* quién es de cada tradición de «Magia Limítrofe» (HMRE) y «Magia Rival» (RM), por sus Virtudes y Defectos (también lo usa crepusculoslim.js) */
export const RE_TRAD = {
  bruja: /^(bruja-rural|folk-witch|luna-sin-dolor|painless-moon|luna-aspera|harsh-moon|bruja-popular-bien-entrenada|well-trained-folk-witch|bruja-rural-mal-entrenada|poorly-trained-folk-witch)$/,
  gruagach: /^(dar|give|tomar|take|maestro-gruagach|gruagach-master|.*-gruagach|propenso-a-la-transmutacion|transformation-prone|magia-de-cailleach|cailleach-magic|dominio-del-tatuaje|tattoo-mastery|sin-magia-de-tatuajes|no-tattoo-magic|magia-del-tatuaje-debil|weak-tattoo-magic|flexible-gruagach-magic|magia-gruagach-flexible)$/,
  erudito: /^(rogar-a-los-poderes.*|entreat-the-.*powers|mathematicus-.*|propenso-a-la-intervencion|intervention-prone|hechicero-natural|natural-magician|hechicero-de-encantamientos|charm-magician|hechicero-de-laboratorio|laboratory-magician|succurro|tueor|vulnero|fortunam|salutem|magicam)$/,
  vitki: /^(propenso-al-natt-thel|natt-thel-prone|runa-habil|deft-rune|focus-(mayor|menor)-en-runa|(major|minor)-rune-focus|hechizos-rapidos-runas|fast-caster-runes|runa-dominada|mastered-rune|runas-sin-nombre|nameless-runes|runas-secretas|secret-runes|runas-de-corta-duracion|short-lived-runes|vitki)$/,
  amazona: /^(hechicera-amazona|amazon-sorceress)$/, augusto: /^(mago-de-la-corte|court-wizard|sortes-virgilianae)$/,
  muspelli: /^(muspelli|valgaldrar|sjonhverfing|spadomur|fuego-salvaje|wildfire|aliento-de-invierno|winter-?s-breath|ojo-de-tormenta|storm-?s-eye|hilos-del-destino|threads-of-fate)$/,
  soqotra: /^(hechicero-socotri(-veterano)?|(senior-)?soqotran-sorcerer)$/
};
const RE_ELEM = /^(elementalista-de-(aire|tierra|fuego|agua)|elementalist-(air|earth|fire|water)|(medicina|philosophiae|teurgia)-elemental|elemental-(medicine|philosophiae|theurgy))$/;
const RE_GOETIA = /^(ablacion|ablating|atadura|binding|dominar|commanding|invocacion-de-espiritus|spirit-summoning|invocador|summoner)$/;
const RE_RIADI = /^(alineado-con-los-astros|misterio-de-las-cualidades-primarias)$/;
const RE_ASTRAL = /^(don-del-zodiaco|gift-of-the-zodiac)$/;

/* ------------------------------------------------------------------ las Artes de cada tradición: dif, con la tabla de Habilidades; art, con la de Artes. pre: con lo que empieza su nombre; libre: Artes con nombre propio que se añaden a mano */
const ELEM = ['Aire', 'Tierra', 'Fuego', 'Agua'], ELEM_T = ['Invocación', 'Controlar', 'Adivinación', 'Refinación'];
const GRU_T = ['Dar', 'Tomar'], GRU_F = ['Bendición', 'Maldición', 'Transformación', 'Visión'];
const BRU_T = ['Succurro', 'Tueor', 'Vulnero'], BRU_F = ['Fortunam', 'Magicam', 'Salutem'];
const AMA_V = ['Alala', 'Ma\'at', 'Papaios'], AMA_C = ['Api', 'Kardia', 'Nux', 'Soma', 'Zoi'];
const ESC = ['Boreas', 'las Náyades', 'Prometeo', 'las Piedras', 'las Dríadas Silvanas', 'las Abejas Vigilantes'];
const GOE = ['Invocar', 'Ablación', 'Atadura', 'Mando'];
export const ARTES_TRAD = [
  { id: 'elem', n: 'Artes elementalistas', lib: 'HMRE, pp. 21-31', re: RE_ELEM, hab: /^elementalista-/, dif: ELEM.map(e => 'Elementalista de ' + e), art: ELEM_T.map(t => 'Elementalista: ' + t) },
  { id: 'gruagach', n: 'Artes gruagach', lib: 'HMRE, pp. 58-66', re: RE_TRAD.gruagach, hab: /^gruagach-/, dif: GRU_T.map(t => 'Gruagach: ' + t), art: GRU_F.map(f => 'Gruagach: ' + f) },
  { id: 'erudito', n: 'Artes de los brujos ilustrados', lib: 'HMRE, pp. 84-95', re: RE_TRAD.erudito, hab: /^(succurro|tueor|vulnero|fortunam|magicam|salutem)$/, dif: BRU_T, art: BRU_F },
  { id: 'amazona', n: 'Artes amazónicas', lib: 'Magia Rival, cap. 2', re: RE_TRAD.amazona, hab: /^(alala|ma-at|papaios|api|kardia|nux|soma|zoi|cetro)$/, dif: [], art: AMA_V.concat(AMA_C, 'Cetro') },
  { id: 'augusto', n: 'Artes virgilianas', lib: 'Magia Rival, pp. 50-59', re: RE_TRAD.augusto, hab: /^(escuela-de-|rito-)/, dif: ESC.map(e => 'Escuela de ' + e), art: [], libre: 'Rito: ' },
  { id: 'soqotra', n: 'Magia de Soqotra', lib: 'Magia Rival, cap. 5', re: RE_TRAD.soqotra, hab: /^magia-(aloe|cinabrio|mirra|olibanum)$/, dif: ['Magia Aloe', 'Magia Cinabrio', 'Magia Mirra', 'Magia Olibanum'], art: [] },
  { id: 'goetia', n: 'Ars Goetia', lib: 'RoP: The Infernal, pp. 112-119', re: RE_GOETIA, hab: /^ars-goetia-/, dif: [], art: GOE.map(a => 'Ars Goetia: ' + a) }
];
export const esDe = (x, id) => { const t = ARTES_TRAD.find(y => y.id === id); return x.virtud(t.re) || x.con(t.hab); };
export const tradicionesDe = x => ARTES_TRAD.filter(t => x.virtud(t.re) || x.con(t.hab));

/* ------------------------------------------------------------------ piezas */
const lista = (x, pre, L) => L.map(n => [n, n, x.hab(pre + n)]);
const dos = v => (v.mo === 'e' ? 0.5 : 1);
// «si falla por 10 o menos, sale igual y pierde un nivel de Fatiga; por más, no sale y también lo pierde»
const porPoco = (margen, si, no) => (t, fd, v, x, ok) => ({ l: [ok ? si(v, x, t, fd) : t >= fd - margen ? si(v, x, t, fd) + ' Pierde un nivel de Fatiga.' : no + ' Pierde un nivel de Fatiga.'], fat: ok ? 0 : 1, sale: t >= fd - margen });
const efecto = v => (v.ef ? 'Sale: ' + v.ef : 'El efecto sale.');
const NIVEL = { k: 'niv', l: 'Nivel del efecto', num: true, v: 10, min: 1 };
const EFECTO = { k: 'ef', l: 'Efecto', txt: true, ph: () => 'qué hace' };
/* el botón «Diseñar»: qué diseñador abre, con qué par y qué pone en la ficha */
const disena = (trad, btn, a, b, pon) => ({ trad, btn, a, b, usa: (v, n, d) => Object.assign(v, pon(d), { niv: n, ef: d.n || d.ef || v.ef }) });

/* ---------- elementalistas (HMRE, pp. 26-31): Tamaño que cubre cada Total */
const TAM = [[0, -21], [1, -18], [2, -15], [3, -12], [4, -9], [5, -6], [10, -3], [15, 0], [20, 3], [25, 6], [30, 9], [35, 12], [40, 15], [45, 18], [50, 21]];
const porTam = s => (TAM.find(y => y[1] >= s) || [50 + 5 * techo(s - 21, 3)])[0];
const sube = (b, m) => { let l = b; for (let i = 0; i < m; i++) l = l < 5 ? l + 1 : l + 5; return l; };
const elemF = (v, x) => { const L = ELEM.filter(e => v['f' + e]).map(e => x.hab('Elementalista de ' + e)); return L.length ? (x.virtud(/^elementalista$/) ? Math.max(...L) : Math.min(...L)) : 0; };
const FORMAS_ELEM = ELEM.map((e, i) => ({ k: 'f' + e, l: 'Usa ' + e, chk: true, v: i === 0 }));
const elem = (tec, car) => (v, x) => [[car, x.car(car)], [tec, x.hab('Elementalista: ' + tec)], [x.virtud(/^elementalista$/) ? 'La Forma más alta' : 'La Forma más baja', elemF(v, x)]].concat(v.vis ? [['Vis', 2 * v.vis]] : []);
const VIS_ELEM = { k: 'vis', l: 'Peones de vis (+2 cada uno)', num: true, v: 0, min: 0, max: (v, x) => ELEM.filter(e => v['f' + e]).reduce((s, e) => s + x.hab('Elementalista de ' + e), 0) };
const TAMANO = { k: 'tam', l: 'Tamaño del objetivo', num: true, v: 0, min: -21 }, PODER = { k: 'pod', l: 'Poder del objetivo', num: true, v: 0, min: 0 };

/* ---------- brujas rurales (HMRE, pp. 42-47) */
const HERIDAS = [[6, 'Herida leve', '3 peones'], [9, 'Herida media', '4 peones'], [12, 'Herida grave', '5 peones'], [15, 'Incapacitado', '6 peones'], [6.1, 'Fatigado', '1 peón'], [9.1, 'Cansado', '2 peones'], [12.1, 'Extenuado', '3 peones'], [15.1, 'Inconsciente', '4 peones']];
const VIS_SANAR = { 6: 3, 9: 4, 12: 5, 15: 6, 6.1: 1, 9.1: 2, 12.1: 3, 15.1: 4 };
const AMP = { k: 'amp', l: 'Niveles de Fatiga gastados (+5 cada uno)', num: true, v: 0, min: 0, mas: true };
const amp = v => (v.amp ? [['Fatiga gastada', 5 * v.amp]] : []);
const sanar = (id, n, hab, vis, ic) => ({ id, n, ic, hab, lib: 'Magia Limítrofe (HMRE), pp. 43-44', tiene: x => x.con(new RegExp('^' + tkey(hab) + '$')), pen: true, fatiga: v => v.amp,
  ops: [{ k: 'que', l: 'Qué cura', op: HERIDAS, v: 6 }, { k: 'pag', l: 'Paga la vis: la cura es permanente', chk: true }, AMP], partes: (v, x) => [['Vitalidad', x.car('Vitalidad')], [hab, x.hab(hab)]].concat(amp(v)), fd: v => Math.floor(Number(v.que)),
  coste: v => 'Vis ' + vis + ' para que dure: ' + uno(VIS_SANAR[v.que], 'peón', 'peones'), res: (t, fd, v, x, ok) => ({ l: [ok ? (v.pag ? 'Queda curado.' : 'Queda curado mientras dure; sin vis, la herida vuelve.') : 'No lo cura.'] }) });

/* ---------- cazadores de vampiros (Contra la Oscuridad, pp. 132-137): las Artes de presa que tiene; los niveles suben 10 contra un mortal */
const presas = x => { const L = x.c.hab.filter(h => h.xp > 0 && /^(arte-de-)?presa-/.test(tkey(h.n))).map(h => [h.n, h.n.replace(/^(Arte de )?presa\W*(\(.*?\)\W*)?/i, ''), x.hab(h.n)]); return L.length ? L : [['', 'Ninguna', 0]]; };
const PRESA = { k: 'pr', l: 'Presa', op: presas, v: '' }, MORTAL = { k: 'mor', l: 'Es un mortal sin Poder (+10 al nivel)', chk: true };
const deCaza = (hab, car) => (v, x) => [[typeof car === 'function' ? car(v) : car, x.car(typeof car === 'function' ? car(v) : car)], [hab, Math.max(x.hab(hab), x.hab('Arte ' + hab))], ['Presa', v.pr ? x.hab(v.pr) : 0]];
/* ---------- magia salomónica (The Cradle and the Crescent, pp. 36-37): las cinco artes y la Habilidad corriente que puede acompañar a cada naranj */
const SALOMON = [['Alquimia', /^alquimia-salomonic/], ['Astrología', /^astrologia-salomonic/], ['Física', /^(fisica|medicina)-salomonic/], ['Narración', /^narracion-salomonic/], ['Viajes', /^viajes?-salomonic/]];
const salomon = x => SALOMON.map(a => [a[0], a[0], x.mejor(a[1]).v]);

/* ---------- Soqotra, virgilianos: partes que se repiten */
const MIS_RITOS = x => { const L = x.c.hab.filter(h => h.xp > 0 && /^rito-/.test(tkey(h.n))).map(h => [h.n, h.n.replace(/^Rito:\s*/i, ''), x.hab(h.n)]); return L.length ? L : [['', 'Todavía ninguno', 0]]; };
const SOQ = ['Aloe', 'Cinabrio', 'Mirra', 'Olibanum'];

/* ---------- hechicería feérica (RoP: Faerie, cap. 6): los nombres del libro y los de la guía */
const FEE_M = [['Evocación', 'Comunicación', ['Evocación', 'Evocation']], ['Encantamiento', 'Presencia', ['Encantamiento', 'Enchantment']], ['Empatía', 'Vitalidad', ['Empatía', 'Empathy']]];
const FEE_T = [['Intriga', ['Seducir', 'Cautivar', 'Beguile']], ['Conjurar', ['Conjurar', 'Conjure']], ['Sueños', ['Sueños', 'Sueño', 'Dream', 'Dreams']], ['Otorgar', ['Otorgar', 'Grant']], ['Porte', ['Porte', 'Transporte', 'Portage']], ['Evitar', ['Evitar', 'Vigilar', 'Ware', 'Ward', 'Salvar']],
  ['Prosperidad', ['Prosperidad', 'Mejorar', 'Weal']], ['Pesar', ['Pesar', 'Desgracia', 'Woe']]];
const fee = (x, L) => Math.max(0, ...L.map(n => x.hab(n)));
const feeM = x => FEE_M.filter(m => fee(x, m[2]) > 0).map(m => [m[0], m[0], fee(x, m[2])]), feeT = x => FEE_T.filter(t => fee(x, t[1]) > 0).map(t => [t[0], t[0], fee(x, t[1])]);

/* ---------- Ars Goetia (RoP: The Infernal, pp. 114-118) */
const goe = (x, a) => x.hab('Ars Goetia: ' + a);
const goetia = (id, n, ic, arte, car, pag, fd, si) => ({ id, n, ic, lib: 'Realms of Power: The Infernal, ' + pag, reino: 'infernal', tiene: x => goe(x, arte) > 0,
  ops: [{ k: 're', l: 'El espíritu es', op: REINOS, v: 'inf' }, { k: 'pod', l: 'Su Poder', num: true, v: 10, min: 0 }].concat(arte === 'Invocar' ? [] : [{ k: 'cir', l: 'Está retenido en un círculo de invocación', chk: true, v: true }],
    [{ k: 'jed', l: 'Jerarquía del demonio', num: true, v: 0, min: 0, si: v => v.re === 'inf' }, { k: 'jer', l: 'Jerarquía suya', num: true, v: 0, min: 0, si: v => v.re === 'inf', mas: true }, { k: 'mul', l: 'Multiplicador de Penetración', num: true, v: 1, min: 0, mas: true }]),
  partes: (v, x) => { const l = x.mejor(CON_REINO[v.re]), p = x.hab('Penetración') * v.mul; return [[car, x.car(car)], [arte, goe(x, arte)], [l.n || 'Conocimiento del reino', l.v]].concat(p ? [['Penetración', p]] : [], v.jer ? [['Jerarquía × 5', 5 * v.jer]] : []); },
  fd: v => fd(v) + 5 * v.jed, res: (t, f, v, x, ok) => ({ l: si(t, f, v, ok) }) });
const enCirculo = v => (v.cir ? 1 : 2) * v.pod + 1;   // (hay que superarlo)

/* ---------- los conjuros astrales de Córdoba (El Tribunal de Iberia): vienen de data/iberia.json */
let CONJUROS = [];
const AURA_ASTRAL = { magica: 1, divina: 3, feerica: -1, infernal: -3 };
const auraAstral = () => { const a = auraNow(), k = AURA_ASTRAL[a.tipo] || 0; return k * numv(a.nivel); };

const TORM = [[3, 'Local', '3 millas'], [6, 'Provincial', '21 millas'], [12, 'Nacional', '150 millas']];
const simple = (id, n, ic, hab, car, lib, etq, op, si, mas_) => Object.assign({ id, n, ic, hab, lib, tiene: x => x.con(new RegExp('^' + tkey(hab) + '$')), pen: true, ops: [{ k: 'que', l: etq, op, v: op[0][0] }],
  partes: (v, x) => [[car, x.car(car)], [hab, x.hab(hab)]], fd: v => Math.floor(Number(v.que)), res: (t, fd, v, x, ok) => ({ l: [ok ? si(v, x, t, fd) : 'No lo consigue.'] }) }, mas_ || {});
const RM = 'Magia Rival, ';

export const PODERES_TRAD = [
  /* ------------------------------------------------------------------ elementalistas (HMRE, pp. 26-31) */
  { id: 'el-invocar', n: 'Invocar elemento', ic: 'm-elementos', lib: 'Magia Limítrofe (HMRE), pp. 26-28', tiene: x => x.hab('Elementalista: Invocación') > 0, fatiga: () => 1, largo: true, pen: true,
    ops: [...FORMAS_ELEM, TAMANO, PODER, { k: 'her', l: 'Médico: además lo cura', op: [[-1, 'No'], [0, 'Herida leve'], [1, 'Media'], [2, 'Grave'], [3, 'Incapacitante']], v: -1, mas: true }, VIS_ELEM],
    partes: elem('Invocación', 'Vitalidad'), fd: v => Math.max(v.pod, sube(porTam(v.tam), Math.max(0, Number(v.her)))), res: (t, fd, v, x, ok) => ({ l: [ok ? (Number(v.her) >= 0 ? 'Le saca el humor dañino: cura la herida.' : 'El objetivo aparece a su lado.') : 'No lo invoca.'] }) },
  { id: 'el-controlar', n: 'Controlar elemento', ic: 'm-mano-llama', lib: 'Magia Limítrofe (HMRE), pp. 28-29', tiene: x => x.hab('Elementalista: Controlar') > 0, fatiga: () => 1, pen: true,
    ops: [...FORMAS_ELEM, { k: 'que', l: 'Qué controla', op: [['teu', 'Un ser con Poder', 'teúrgo'], ['ani', 'Un animal', 'filósofo'], ['mat', 'Un material', 'filósofo'], ['emo', 'Una emoción', 'médico']], v: 'teu' }, Object.assign({ si: v => v.que === 'ani' }, TAMANO), Object.assign({}, PODER, { v: 10, si: v => v.que === 'teu' || v.que === 'ani' }), VIS_ELEM],
    partes: elem('Controlar', 'Presencia'), fd: v => (v.que === 'teu' ? v.pod : v.que === 'ani' ? Math.max(v.pod, porTam(v.tam)) + 1 : null),
    res: (t, fd, v, x, ok) => ({ l: [v.que === 'mat' ? '+' + Math.max(0, Math.floor(t / 5)) + ' al Aguante contra ese material mientras se concentre.' : v.que === 'emo' ? 'Rasgo de Personalidad de ±' + Math.max(0, techo(t, 10)) + ' hasta que coma y duerma.' : ok ? 'Obedece la orden.' : 'No lo controla.'] }) },
  { id: 'el-adivinar', n: 'Adivinar elemento', ic: 'm-cuenco-ojo', lib: 'Magia Limítrofe (HMRE), pp. 29-30', tiene: x => x.hab('Elementalista: Adivinación') > 0, pen: v => v.que === 'com',
    ops: [...FORMAS_ELEM, { k: 'que', l: 'Qué', op: [['det', 'Detectar', 'unos 100 pasos'], ['com', 'Comunicarse', 'tocándolo']], v: 'det' }, TAMANO, Object.assign({ si: v => v.que === 'com' }, PODER), VIS_ELEM],
    partes: elem('Adivinación', 'Percepción'), fd: v => Math.max(porTam(v.tam), v.que === 'com' ? v.pod : 0) + 1, res: (t, fd, v, x, ok) => ({ l: [!ok ? 'No lo percibe.' : v.que === 'det' ? 'Sabe la dirección y la distancia aproximadas.' : 'Se comunica con él si penetra.'] }) },

  /* ------------------------------------------------------------------ brujas rurales (HMRE, pp. 42-47) */
  sanar('br-sanar', 'Sanar', 'Sanar', 'Corpus', 'm-mortero-hierbas'), sanar('br-animal', 'Sanar animal', 'Sanar Animal', 'Animal', 'm-pata-hoja'),
  { id: 'br-maldicion', n: 'Maldecir (bruja)', ic: 'm-cuernos-nudo', hab: 'Maldición', lib: 'Magia Limítrofe (HMRE), pp. 45-46', tiene: x => x.con(/^maldicion$/) && (x.virtud(RE_TRAD.bruja) || x.con(/^teoria-magica-(de-)?(la-|las-)?brujas?/)), pen: true, fatiga: v => v.amp,
    ops: [{ k: 'que', l: 'Maldición', op: [[9, 'Enfermedad o aborto'], [12, 'Envejecer o cambiar una emoción'], [15, 'Quitar el habla o paralizar'], [18, 'Convertir en bestia o encoger']], v: 9 }, AMP],
    partes: (v, x) => [['Destreza', x.car('Destreza')], ['Maldición', x.hab('Maldición')]].concat(amp(v)), fd: v => Number(v.que), res: (t, fd, v, x, ok) => ({ l: [ok ? 'La maldición prende si penetra.' : 'La maldición no prende.'] }) },

  /* ------------------------------------------------------------------ gruagachan (HMRE, pp. 66-78) */
  { id: 'gr-lanzar', n: 'Magia gruagach', ic: 'm-brazo-tatuado', lib: 'Magia Limítrofe (HMRE), pp. 66-78', tiene: x => GRU_T.some(t => x.hab('Gruagach: ' + t) > 0) || GRU_F.some(f => x.hab('Gruagach: ' + f) > 0), pen: true, fatiga: v => (v.mo === 'e' ? 1 : 0),
    disena: disena('gruagach', 'Diseñar hechizo', v => v.te, v => v.fo, d => ({ te: d.a, fo: d.b })),
    ops: [{ k: 'te', l: 'Técnica', op: x => lista(x, 'Gruagach: ', GRU_T), v: 'Dar' }, { k: 'fo', l: 'Forma', op: x => lista(x, 'Gruagach: ', GRU_F), v: 'Bendición' }, { k: 'mo', l: 'Cómo', op: [['h', 'Hechizo que conoce'], ['e', 'Espontáneo', 'la mitad, 1 de Fatiga']], v: 'h' }, NIVEL, EFECTO],
    partes: (v, x) => { const a = x.hab('Gruagach: ' + v.te), b = x.hab('Gruagach: ' + v.fo); return [['Vitalidad', x.car('Vitalidad')], [v.te, a], [v.fo, b]].concat(v.mo === 'e' && x.virtud(/^(magia-de-cailleach|cailleach-magic)$/) ? [['Cailleach', Math.min(a, b)]] : []); },
    por: dos, fd: v => v.niv, res: (t, fd, v, x, ok) => (v.mo === 'e' ? { l: [ok ? efecto(v) : 'No sale.'] } : porPoco(10, efecto, 'No sale.')(t, fd, v, x, ok)) },

  /* ------------------------------------------------------------------ brujos ilustrados (HMRE, pp. 79-104) */
  { id: 'er-lanzar', n: 'Encantamiento verbal', ic: 'm-pergamino-sello', lib: 'Magia Limítrofe (HMRE), pp. 95-104', tiene: x => BRU_T.concat(BRU_F).some(a => x.hab(a) > 0), pen: true,
    disena: disena('erudito', 'Diseñar encantamiento', v => v.te, v => v.fo, d => ({ te: d.a, fo: d.b })),
    ops: [{ k: 'te', l: 'Técnica', op: x => lista(x, '', BRU_T), v: 'Succurro' }, { k: 'fo', l: 'Forma', op: x => lista(x, '', BRU_F), v: 'Fortunam' },
      { k: 'mo', l: 'Cómo', op: x => { const F = x.virtud(/^(encantamientos-verbales-fuertes|strong-verbal-charms)$/), D = x.virtud(/^(encantamientos-verbales-debiles|weak-verbal-charms)$/); return [['m', 'De memoria', D ? '÷ 5' : F ? 'entero' : '÷ 2'], ['l', 'Leyendo el texto', F ? '÷ 2' : '÷ 5']]; }, v: 'm' }, NIVEL, EFECTO],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], [v.te, x.hab(v.te)], [v.fo, x.hab(v.fo)]],
    por: (v, x) => { const F = x.virtud(/^(encantamientos-verbales-fuertes|strong-verbal-charms)$/), D = x.virtud(/^(encantamientos-verbales-debiles|weak-verbal-charms)$/); return v.mo === 'm' ? (D ? 0.2 : F ? 1 : 0.5) : F ? 0.5 : 0.2; }, fd: v => v.niv, res: porPoco(10, efecto, 'No sale.') },

  /* ------------------------------------------------------------------ amazonas (Magia Rival, cap. 2) */
  { id: 'am-canto', n: 'Canto amazónico', ic: 'm-hacha-arpa', lib: RM + 'cap. 2, «Magia de las amazonas»', tiene: x => AMA_V.concat(AMA_C).some(a => x.hab(a) > 0), pen: true, disena: disena('amazona', 'Diseñar hechizo', v => v.te, v => v.fo, d => ({ te: d.a, fo: d.b })),
    ops: [{ k: 'te', l: 'Vocal', op: x => lista(x, '', AMA_V), v: 'Alala' }, { k: 'fo', l: 'Consonante', op: x => lista(x, '', AMA_C), v: 'Api' }, { k: 'cet', l: 'Lleva su cetro', chk: true, v: true }, NIVEL, EFECTO],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], [v.te, x.hab(v.te)], [v.fo, x.hab(v.fo)]].concat(v.cet && x.hab('Cetro') ? [['Cetro', x.hab('Cetro')]] : []), fd: v => v.niv,
    res: (t, fd, v, x, ok) => ({ l: [ok ? efecto(v) : 'No sale. Pierde un nivel de Fatiga.'], fat: ok ? 0 : 1 }) },

  /* ------------------------------------------------------------------ Hermandad de Augusto (Magia Rival, pp. 50-59) */
  { id: 'vi-rito', n: 'Rito virgiliano', ic: 'm-templo', lib: RM + 'pp. 53-59', tiene: x => x.con(/^(escuela-de-|rito-)/), pen: true, fatiga: () => 1, largo: true, mult: v => (v.pen ? 5 : 0), disena: disena('virgiliano', 'Diseñar rito', v => v.te, () => 'Rito', d => ({ te: d.a })),
    ops: [{ k: 'te', l: 'Escuela', op: x => ESC.map(e => [e, e.replace(/^las /, ''), x.hab('Escuela de ' + e)]), v: 'Boreas' }, { k: 'ri', l: 'Rito', op: MIS_RITOS, v: '' }, { k: 'vz', l: 'Voz', op: [[0, 'Atronadora'], [-6, 'Normal', '−6'], [-12, 'Baja', '−12']], v: 0 },
      { k: 'mov', l: 'Se mueve mientras recita (−3)', chk: true }, { k: 'pen', l: 'Desde su pentagrama (Penetración × 6)', chk: true }, Object.assign({}, NIVEL, { l: 'Factor de dificultad', v: 12 }), EFECTO],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], [v.te.replace(/^las /, ''), x.hab('Escuela de ' + v.te)], ['Rito', v.ri ? x.hab(v.ri) : 0]].concat(Number(v.vz) ? [['Voz', Number(v.vz)]] : [], v.mov ? [['Movimiento', -3]] : []), fd: v => v.niv,
    coste: v => 'Tarda ' + 15 * techo(v.niv, 6) + ' minutos' + (v.niv >= 33 ? ' · ritual: ' + uno(techo(v.niv, 6), 'peón', 'peones') + ' de vis' : ''),
    res: (t, fd, v, x, ok) => { const f = ok ? 0 : Math.max(0, Math.floor((fd - t - x.car('Vitalidad')) / 3)); return { l: [ok ? efecto(v) : 'El rito falla' + (f ? ' y pierde ' + uno(f, 'nivel', 'niveles') + ' de Fatiga de más.' : '.')], fat: f }; } },
  { id: 'vi-sortes', n: 'Sortes Virgilianae', ic: 'm-libro-dados', hab: 'Sortes Virgilianae', lib: RM + 'pp. 50-52', tiene: x => x.con(/^sortes-virgilianae$/), fatiga: () => 1, largo: true,
    ops: [{ k: 'fam', l: 'Sobre', op: [[0, 'Alguien corriente'], [2, 'Un barco'], [3, 'Alguien famoso, un asedio, una ciudad o un reino'], [5, 'Cartago, Roma o Troya']], v: 0 }, { k: 'niv', l: 'Factor de dificultad', op: [[9, '9'], [12, '12'], [15, '15'], [18, '18'], [21, '21'], [24, '24']], v: 12 }, { k: 'cu', l: 'La pregunta', txt: true, ph: () => 'qué quiere saber' }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Sortes Virgilianae', x.hab('Sortes Virgilianae')]].concat(Number(v.fam) ? [['Fama', Number(v.fam)]] : []), fd: v => Number(v.niv), coste: v => 'Tarda ' + 3 * Number(v.niv) + ' minutos',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'La Eneida responde.' : 'Los versos no le dicen nada.'] }) },

  /* ------------------------------------------------------------------ Soqotra (Magia Rival, cap. 5) */
  { id: 'so-lanzar', n: 'Magia de Soqotra', ic: 'm-drago', lib: RM + 'cap. 5, «La magia soqotrana»', tiene: x => SOQ.some(s => x.hab('Magia ' + s) > 0), pen: true, disena: disena('soqotra', 'Diseñar hechizo', v => v.te, () => 'Magia', d => ({ te: d.a })),
    ops: [{ k: 'te', l: 'Magia', op: x => lista(x, 'Magia ', SOQ), v: 'Aloe' }, { k: 'cer', l: 'Ceremonia', op: [['n', 'Sin ella'], ['m', 'Menor o completa', '+ Artes Liberales']], v: 'n' }, { k: 'chi', l: 'Chispas de vis (+1 y un dado de pifia)', num: true, v: 0, min: 0, max: (v, x) => x.hab('Magia ' + v.te) },
      { k: 'esp', l: 'Poder que pone su espíritu', num: true, v: 0, min: 0, max: (v, x) => 2 * x.hab('Magia ' + v.te) }, Object.assign({}, NIVEL, { l: 'Factor de dificultad', v: 12, min: 0 }), EFECTO],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Magia ' + v.te, x.hab('Magia ' + v.te)]].concat(v.cer === 'm' ? [['Artes Liberales', x.hab('Artes Liberales')]] : [], v.chi ? [['Chispas', v.chi]] : [], v.esp ? [['Espíritu', v.esp]] : []), fd: v => v.niv, pif: v => (v.chi ? 1 : 0),
    res: (t, fd, v, x, ok) => { const r = porPoco(6, efecto, 'No sale.')(t, fd, v, x, ok); if (fd > 18 && r.sale) r.l.push('Factor por encima de 18: puede dar Informidad.'); return r; } },

  /* ------------------------------------------------------------------ muspelli (Magia Rival, pp. 96-106) */
  simple('mu-sjon', 'Ilusión', 'm-mascara-humo', 'Sjonhverfing', 'Inteligencia', RM + 'pp. 96-97', 'La ilusión', [[9, 'Quieta'], [12, 'Con movimiento simple'], [15, 'Con movimiento natural'], [18, 'Hasta diez parecidas'], [21, 'Diez distintas, simples'], [24, 'Diez distintas, naturales']], (v, x, t, fd) => 'La ve quien tenga menos de ' + (t - fd) + ' de Percepción; los demás ven el engaño.', { pen: false }),
  { id: 'mu-spad', n: 'Spadomur', ic: 'm-baston-bola', hab: 'Spadomur', lib: RM + 'pp. 97-98', tiene: x => x.con(/^spadomur$/),
    ops: [{ k: 'que', l: 'El suceso', op: [[9, 'Mayor'], [12, 'Menor'], [15, 'Trivial']], v: 9 }, { k: 'res', l: 'La respuesta', op: [[0, 'Una palabra'], [3, 'Una frase'], [6, 'Una explicación']], v: 0 }, { k: 'ref', l: 'Ha reflexionado antes (+3)', chk: true }, { k: 'cu', l: 'La pregunta', txt: true, ph: () => 'qué quiere saber' }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Spadomur', x.hab('Spadomur')]].concat(v.ref ? [['Reflexión', 3]] : []), fd: v => Number(v.que) + Number(v.res), coste: () => '1 punto de Confianza', res: (t, fd, v, x, ok) => ({ l: [ok ? 'Obtiene la respuesta.' : 'No ve nada.'] }) },
  simple('mu-ojo', 'Ojo de tormenta', 'nube', 'Ojo de Tormenta', 'Fuerza', RM + 'pp. 98-99', 'El tiempo que trae', [[6, 'Niebla'], [9, 'Lluvia ligera'], [12, 'Lluvia fuerte'], [15, 'Lluvia torrencial'], [18, 'Diluvio']], () => 'El tiempo cambia a su orden.', { pen: false }),
  { id: 'mu-hilos', n: 'Hilos del destino', ic: 'm-huso', hab: 'Hilos del Destino', lib: RM + 'pp. 100-102', tiene: x => x.con(/^hilos-del-destino$/), pen: true,
    ops: [{ k: 'niv', l: 'Factor de dificultad', op: [[3, '3'], [6, '6'], [9, '9'], [12, '12'], [15, '15'], [18, '18']], v: 6 }, { k: 'dad', l: 'Dado simple del narrador', num: true, v: 0, min: 0 }], partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Hilos del destino', x.hab('Hilos del Destino')]], fd: v => Number(v.niv) + v.dad,
    coste: (v, x) => 'Usos: ' + techo(x.hab('Hilos del Destino'), 2), res: (t, fd, v, x, ok) => ({ l: [ok ? 'Tuerce el hilo como quería.' : 'El destino no cede.'] }) },
  simple('mu-valg', 'Valgaldrar', 'm-mano-tumba', 'Valgaldrar', 'Comunicación', RM + 'pp. 102-103', 'Al cadáver', [[9, 'Hacerlo hablar'], [12, 'Obligarlo a decir la verdad'], [15, 'Animarlo'], [18, 'Controlarlo']], () => 'El muerto obedece.'),
  simple('mu-fuego', 'Fuego salvaje', 'm-hoguera', 'Fuego Salvaje', 'Presencia', RM + 'pp. 103-104', 'El fuego', [[9, 'Se propaga'], [12, 'Arde más', 'daño +5'], [15, 'Dobla su tamaño'], [18, 'Arde mucho más', 'daño +10']], () => 'El fuego obedece.', { pen: false, pif: () => 2 }),
  simple('mu-aliento', 'Aliento de invierno', 'm-viento-norte', 'Aliento de Invierno', 'Vitalidad', RM + 'pp. 104-106', 'El frío', [[6, 'Frío suave'], [9, 'Helada'], [12, 'Nieve'], [15, 'Nevada'], [18, 'Tormenta de nieve'], [21, 'Ventisca']], () => 'Dura una hora en verano, tres en primavera u otoño y doce en invierno.', { pen: false }),
  { id: 'mu-maldicion', n: 'Maldecir (muspelli)', ic: 'm-muneco', hab: 'Maldición', lib: RM + 'cap. 4', tiene: x => x.con(/^maldicion$/) && x.virtud(RE_TRAD.muspelli), pen: true,
    ops: [{ k: 'gra', l: 'Gravedad', op: [[6, 'Menor'], [12, 'Seria'], [18, 'Mayor'], [24, 'Crítica'], [30, 'Terminal']], v: 6 }, { k: 'pla', l: 'Se cumple en', op: [[-12, 'Un momento'], [-9, 'Una hora'], [-6, 'Un día'], [-3, 'Una semana'], [0, 'Un mes'], [3, 'Una estación'], [6, 'Un año'], [9, 'Una generación'], [12, 'Toda una vida']], v: 0 }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Maldición', x.hab('Maldición')]].concat(Number(v.pla) ? [['Plazo', Number(v.pla)]] : []), fd: v => Number(v.gra), res: (t, fd, v, x, ok) => ({ l: [ok ? 'La maldición se cumplirá si penetra.' : 'La maldición no prende.'] }) },

  /* ------------------------------------------------------------------ magos de la tormenta (Contra la Oscuridad, pp. 128-130) */
  { id: 'to-invocar', n: 'Invocar tormentas', ic: 'nube', hab: 'Invocar Tormentas', lib: 'Contra la Oscuridad, pp. 128-129', tiene: x => x.con(/^invocar-tormentas$/),
    ops: [{ k: 'que', l: 'Qué', op: [['c', 'Crearla'], ['m', 'Moverla', 'sin vis']], v: 'c' }, { k: 'tam', l: 'Tamaño', op: TORM, v: 3 }, { k: 'dur', l: 'Duración', op: [[3, 'Diámetro'], [6, 'Una hora'], [9, 'Solar'], [12, 'Lunar']], v: 3, si: v => v.que === 'c' }],
    partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Invocar Tormentas', x.hab('Invocar Tormentas')]], fd: v => Number(v.tam) + (v.que === 'c' ? Number(v.dur) : 0), coste: v => (v.que === 'c' ? 'Vis Auram: ' + uno({ 3: 1, 6: 2, 12: 4 }[v.tam], 'peón', 'peones') : ''),
    res: (t, fd, v, x, ok) => ({ l: [!ok ? 'La tormenta no obedece.' : v.que === 'c' ? 'Se forma en ' + fd + ' asaltos, centrada donde está. Ya es natural: no tiene que penetrar.' : 'La mueve una milla por Diámetro.'] }) },
  { id: 'to-cabalgar', n: 'Cabalgar tormentas', ic: 'pajaro', hab: 'Cabalgar Tormentas', lib: 'Contra la Oscuridad, p. 129', tiene: x => x.con(/^cabalgar-tormentas$/), pen: v => Number(v.que) !== 12,
    ops: [{ k: 'que', l: 'Qué', op: [[9, 'Ver y oír desde ella'], [12, 'Viajar'], [15, 'Hacer viajar a otro', 'tocándolo']], v: 12 }, { k: 'den', l: 'Está dentro de la tormenta (+3)', chk: true, v: true }], partes: (v, x) => [['Percepción', x.car('Percepción')], ['Cabalgar Tormentas', x.hab('Cabalgar Tormentas')]].concat(v.den ? [['Dentro de la tormenta', 3]] : []), fd: v => Number(v.que),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'La tormenta lo lleva.' : 'La tormenta no lo lleva.'] }) },
  simple('to-luchar', 'Luchar con tormentas', 'llama', 'Luchar con Tormentas', 'Fuerza', 'Contra la Oscuridad, pp. 129-130', 'Ataque', [[3, 'Diluvio', '30 yardas'], [6, 'Granizo', '30 yardas, daño +3'], [9, 'Erosión', 'una estructura']], v => ({ 3: 'Quien esté en la zona tira Destreza 6+ o se cae. Ignora la Resistencia Mágica.', 6: 'Todos sufren daño +3.', 9: 'Los cimientos ceden.' }[v.que]), { pen: false }),

  /* ------------------------------------------------------------------ cazadores de vampiros (Contra la Oscuridad, pp. 134-137) */
  { id: 'ca-escudrinar', n: 'Escudriñar a la presa', ic: 'm-ojo-presa', hab: 'Escudriñar', lib: 'Contra la Oscuridad, pp. 134-135', tiene: x => x.con(/^(arte-)?escudrinar$/), pen: true,
    ops: [PRESA, { k: 'que', l: 'La conexión da', op: [[3, 'Dirección y distancia'], [4, 'Lo que huele'], [5, 'Lo que oye', 'simpatía +1'], [10, 'Lo que ve y oye', 'simpatía +2']], v: 3 }, { k: 'alc', l: 'Alcance', op: [[0, 'Toque'], [1, 'Vista'], [2, 'Conexión arcana']], v: 0 }, MORTAL],
    partes: deCaza('Escudriñar', 'Percepción'), fd: v => sube(Number(v.que), Number(v.alc)) + (v.mor ? 10 : 0), malo: 'Pifia: es la presa quien queda conectada a él.',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Queda conectado hasta que la cancele. Para sentirla: Vitalidad + Concentración contra 6 + Poder ÷ 5.' : 'No hay conexión.'] }) },
  { id: 'ca-proscribir', n: 'Proscribir a la presa', ic: 'm-escudo-presa', hab: 'Proscribir', lib: 'Contra la Oscuridad, pp. 135-136', tiene: x => x.con(/^(arte-)?proscribir$/), pen: v => v.que === 'd',
    ops: [PRESA, { k: 'que', l: 'Amuleto', op: [['f', 'Físico', 'para heridas'], ['s', 'Sobrenatural', 'acorta un poder'], ['d', 'Debilitante', 'un terreno']], v: 'f' }, { k: 'red', l: 'El poder dura', op: [[10, 'Un cuarto menos'], [15, 'La mitad'], [20, 'Tres cuartos menos']], v: 10, si: v => v.que === 's' },
      { k: 'pod', l: 'Poder que resta', num: true, v: 5, min: 1, si: v => v.que === 'd' }, Object.assign({}, MORTAL, { si: v => v.que !== 'd' })],
    partes: deCaza('Proscribir', v => (v.que === 'f' ? 'Presencia' : 'Inteligencia')), fd: v => (v.que === 'd' ? v.pod : (v.que === 'f' ? 5 : Number(v.red)) + (v.mor ? 10 : 0)), coste: v => (v.que === 'd' ? 'Una estaca cada 16 pasos de diámetro, 15 minutos cada una' : 'Doce horas de trabajo'),
    res: (t, fd, v, x, ok) => ({ l: [!ok ? 'No queda hecho.' : v.que === 'f' ? 'Fuerza del amuleto: ' + (t - fd) + '. Cada herida que para le quita 3 (leve), 5 (media), 10 (grave), 15 (incapacitante) o 20 (mortal).' : v.que === 's' ? 'Actúa una vez, con el primer poder que le afecte.' : 'Durante tres días, el Poder de la presa baja ' + v.pod + ' dentro del terreno.'] }) },
  { id: 'ca-matar', n: 'Arma para matarla', ic: 'm-estaca', hab: 'Matar', lib: 'Contra la Oscuridad, pp. 136-137', tiene: x => x.con(/^(arte-)?matar$/), pen: true, fatiga: () => 1,
    ops: [PRESA, { k: 'dat', l: 'Datos ciertos sobre ella (−5 cada uno)', num: true, v: 0, min: 0 }, { k: 'fal', l: 'Datos falsos (+5 cada uno)', num: true, v: 0, min: 0, mas: true }, MORTAL],
    partes: deCaza('Matar', 'Destreza'), fd: v => Math.max(5, 25 - 5 * v.dat + 5 * v.fal) + (v.mor ? 10 : 0), coste: () => 'Un día de trabajo; la Fatiga es duradera',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'El arma queda cargada: si acierta y penetra, la presa sufre una herida incapacitante.' : 'El arma no queda cargada.'] }) },

  /* ------------------------------------------------------------------ magia salomónica (The Cradle and the Crescent, pp. 36-37) */
  { id: 'sa-naranj', n: 'Lanzar un naranj', ic: 'm-sello-salomon', lib: 'The Cradle and the Crescent, pp. 36-37', tiene: x => salomon(x).some(a => a[2] > 0),
    ops: [{ k: 'te', l: 'Arte salomónica', op: salomon, v: '' }, { k: 'rit', l: 'Clase', op: [['n', 'Formulaico'], ['r', 'Ritual', '1 vis por magnitud']], v: 'n' }, { k: 'fue', l: 'Fuerza de la invocación (su total − el Poder del yinnī)', num: true, v: 0 },
      { k: 'ha', l: 'Habilidad con que lo acompaña', num: true, v: 0, min: 0, mas: true }, { k: 'vis', l: 'Peones de vis de más (+2 cada uno)', num: true, v: 0, min: 0, mas: true, max: (v, x) => Math.max(0, x.mejor((SALOMON.find(a => a[0] === v.te) || SALOMON[0])[1]).v - (v.rit === 'r' ? techo(v.niv || 1, 5) : 0)) }, NIVEL, EFECTO],
    partes: (v, x) => [['Presencia', x.car('Presencia')], [v.te, (salomon(x).find(a => a[0] === v.te) || [0, 0, 0])[2]], ['Fuerza de la invocación', v.fue]].concat(v.ha ? [['Habilidad', v.ha]] : [], v.vis ? [['Vis', 2 * v.vis]] : []), fd: v => v.niv,
    coste: (v, x) => [v.rit === 'r' ? 'Vis: ' + uno(techo(v.niv, 5), 'peón', 'peones') : '', x.virtud(/^(el-don|the-gift)$/) ? '' : 'Sin el Don: el nivel no puede pasar del Poder del yinnī'].filter(Boolean).join(' · '),
    res: (t, fd, v, x, ok) => ({ l: [efecto(v) + ' Penetra el yinnī, no él: su Poder + su bono − ' + fd + '.'].concat(ok ? [] : ['La Fuerza de la invocación baja ' + (fd - t) + '. Si la Fatiga lo deja inconsciente, no sale.']), fat: ok ? 0 : Math.floor((fd - t) / 5), sale: true }) },

  /* ------------------------------------------------------------------ riadiines (El Tribunal de Iberia, pp. 288-290): filosofía experimental, sin aura */
  { id: 'ri-ligatura', n: 'Ligatura', ic: 'm-saquito', lib: 'El Tribunal de Iberia, p. 288', tiene: x => x.virtud(RE_RIADI), aura: false, ops: [{ k: 'fd', l: 'Para dar', op: [[9, '+1'], [15, '+2'], [24, '+3']], v: 9 }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Artes Liberales', x.hab('Artes Liberales')]].concat(x.virtud(/^misterio-de-las-cualidades-primarias$/) ? [['Cualidades Primarias', 3]] : []), fd: v => Number(v.fd), coste: () => 'Unas horas; sirve una vez, en un año, a las seis horas que fije',
    res: t => ({ l: [t >= 24 ? 'La tirada que elija gana +3.' : t >= 15 ? 'La tirada que elija gana +2.' : t >= 9 ? 'La tirada que elija gana +1.' : 'La ligatura no sirve.'], sale: t >= 9 }), malo: 'Pifia: la acción sufre −2 y dos dados de pifia más. No debe saberlo.' },
  { id: 'ri-horoscopo', n: 'Horóscopo natal', ic: 'm-astrolabio', lib: 'El Tribunal de Iberia, p. 290', tiene: x => x.virtud(RE_RIADI), aura: false, ops: [], partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Artes Liberales', x.hab('Artes Liberales')]], fd: () => 9,
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Lo calcula. La carta astral tarda un minuto por nivel.' : 'No lo calcula.'] }) },

  /* ------------------------------------------------------------------ magia astral de Córdoba (El Tribunal de Iberia): el aura cuenta a su manera */
  { id: 'as-ritual', n: 'Ritual del zodiaco', ic: 'm-zodiaco', hab: 'Ṭillasm', lib: 'El Tribunal de Iberia, «Tradiciones no herméticas»', tiene: x => x.con(/^tillasm$/) || x.virtud(RE_ASTRAL), pen: true, penSola: true, aura: false,
    carga: () => (CONJUROS.length ? null : fetch('data/iberia.json').then(r => r.json()).then(I => { CONJUROS = I.conjuros || []; })),
    ops: [{ k: 'cj', l: 'Conjuro', op: () => CONJUROS.map((c, i) => [i, c[0], c[1] + ' ' + c[2]]), v: 0 }, { k: 'dom', l: 'Puntuación en el conjuro dominado', num: true, v: 0, min: 0 }, { k: 'vis', l: 'Peones de vis (+2 y un dado de pifia)', num: true, v: 0, min: 0, max: (v, x) => x.hab('Ṭillasm') },
      { k: 'san', l: 'Animales sacrificados', num: true, v: 0, min: 0, max: (v, x) => x.hab('Ṭillasm') }, { k: 'tam', l: 'Suma de sus Tamaños', num: true, v: 0, si: v => v.san > 0 }, { k: 'ing', l: 'Ingredientes excepcionales (+5)', chk: true }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Ṭillasm', x.hab('Ṭillasm')], ['Conjuro dominado', v.dom]].concat(v.vis ? [['Vis', 2 * v.vis]] : [], v.san ? [['Sacrificios', Math.max(0, v.san + v.tam)]] : [], v.ing ? [['Ingredientes', 5]] : [], auraAstral() ? [['Aura', auraAstral(), auraOculta()]] : []),
    fd: v => (CONJUROS[Number(v.cj)] || [0, 0, 0])[2], pif: v => v.vis + v.san + Math.abs(auraAstral()), coste: v => (CONJUROS[Number(v.cj)] ? 'Mansiones de la Luna: ' + CONJUROS[Number(v.cj)][3].join(', ') : ''),
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Funciona. Pierde un nivel de Fatiga.' : t >= fd - 10 ? 'Funciona, pero pierde tres niveles de Fatiga.' : 'No tiene efecto y pierde tres niveles de Fatiga.'], fat: ok ? 1 : 3, sale: t >= fd - 10 }) },

  /* ------------------------------------------------------------------ Magia Antigua */
  { id: 'an-necro', n: 'Necromancia cananea', ic: 'm-calavera-vela', hab: 'Necromancia cananea', lib: 'Magia Antigua, pp. 30-31', tiene: x => x.con(/^(necromancia|nigromancia)-cananea$/), pen: true, disena: disena('muertos', 'Diseñar efecto', () => 'Rego', () => 'Mentem', () => ({})),
    ops: [Object.assign({}, NIVEL, { l: 'Nivel del hechizo de Corpus o Mentem equivalente' }), EFECTO], partes: (v, x) => { const m = x.mejor(/^(necromancia|nigromancia)-cananea$/); return [['Comunicación', x.car('Comunicación')], [m.n, m.v]]; }, fd: v => 3 * techo(v.niv, 5), coste: () => 'Factor: 3 por magnitud',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'El muerto acude u obedece.' : 'El muerto no responde.'] }) },
  { id: 'an-defixio', n: 'Defixio', ic: 'm-lapida-clavo', hab: 'Conocimiento Defixio', lib: 'Magia Antigua, p. 43', tiene: x => x.con(/^conocimiento-defixio$/), pen: true, penSola: true,
    ops: [{ k: 'obj', l: 'Cómo nombra al objetivo', op: [[0, 'Nombre completo y conexión arcana'], [3, 'Nombre completo'], [6, 'Apodo'], [9, 'Descripción precisa'], [12, 'Todavía desconocido']], v: 3 }, { k: 'que', l: 'Qué canaliza', op: [['h', 'Un hechizo'], ['4', 'Habilidad Sobrenatural menor'], ['7', 'Habilidad Sobrenatural mayor']], v: 'h' }, { k: 'niv', l: 'Nivel del hechizo', num: true, v: 20, min: 1, si: v => v.que === 'h' }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Conocimiento Defixio', x.hab('Conocimiento Defixio')]], fd: v => Number(v.obj) + (v.que === 'h' ? techo(v.niv || 1, 5) : Number(v.que)), coste: v => 'Un día y ' + uno(v.que === 'h' ? techo(v.niv || 1, 5) : Number(v.que), 'peón', 'peones') + ' de vis',
    res: (t, fd, v, x, ok) => ({ l: [ok ? 'Puede lanzar el efecto a través de la tablilla: tienen que penetrar los dos.' : 'No sale; puede intentarlo otra vez.'] }), malo: 'Pifia: la defixio se destruye.' },
  { id: 'an-himno', n: 'Himno hiperbóreo', ic: 'm-lira', lib: 'Magia Antigua, p. 104', tiene: x => x.con(/^himno-hiperboreo/), pen: true,
    ops: [Object.assign({}, NIVEL, { l: 'Nivel del poder' }), EFECTO], partes: (v, x) => { const m = x.mejor(/^himno-hiperboreo/); return [['Comunicación', x.car('Comunicación')], [m.n, m.v]]; }, fd: v => v.niv, coste: (v, x) => 'Sabe ' + 15 * x.mejor(/^himno-hiperboreo/).v + ' niveles de poderes',
    res: (t, fd, v, x, ok) => ({ l: [ok ? efecto(v) : 'El dios no responde.'] }) },

  /* ------------------------------------------------------------------ hechicería feérica (Realms of Power: Faerie, cap. 6 y p. 116) */
  { id: 'fe-rito', n: 'Rito feérico', ic: 'm-setas', lib: 'Realms of Power: Faerie, cap. 6', reino: 'feerica', tiene: x => feeM(x).length > 0 && feeT(x).length > 0, pen: true, fatiga: v => (v.te === 'Empatía' ? 1 : 0), disena: disena('rito', 'Diseñar rito', v => v.te, v => v.fo, d => ({ te: d.a, fo: d.b })),
    ops: [{ k: 'te', l: 'Método', op: feeM, v: '' }, { k: 'fo', l: 'Técnica', op: feeT, v: '' }, { k: 'sim', l: 'Rasgos de Simpatía que usa (suma, sin signo)', num: true, v: 3, min: 0 }, { k: 'pre', l: 'Bono de la representación', num: true, v: 0, min: 0, si: v => v.te === 'Encantamiento' }, { k: 'vis', l: 'Peones de vis (+2 cada uno)', num: true, v: 0, min: 0, si: (v, x) => fee(x, FEE_M[0][2]) > 0 }, NIVEL, EFECTO],
    partes: (v, x) => { const m = FEE_M.find(y => y[0] === v.te) || FEE_M[0], t = FEE_T.find(y => y[0] === v.fo) || FEE_T[0]; return [[m[1], x.car(m[1])], [m[0], fee(x, m[2])], [t[0], fee(x, t[1])]].concat(v.pre ? [['Representación', v.pre]] : [], v.vis ? [['Vis', 2 * v.vis]] : []); }, fd: v => v.niv,
    coste: v => ({ Evocación: '1 punto de Informidad o de Confianza', Encantamiento: 'Antes, una actuación contra ' + 3 * techo(v.niv, 5), Empatía: 'Una hora en trance' }[v.te] || '') + ' · nivel máximo ' + 5 * v.sim + ' por la Simpatía',
    res: (t, fd, v, x, ok) => { const llega = ok && fd <= 5 * v.sim; return { l: [llega ? efecto(v) : ok ? 'No sale: sus Rasgos de Simpatía no pasan de nivel ' + 5 * v.sim + '.' : 'No sale.'], sale: llega }; } },
  { id: 'fe-maldicion', n: 'Lanzar una maldición', ic: 'm-espinas', hab: 'Lanzar maldiciones', lib: 'Realms of Power: Faerie, p. 116', reino: 'feerica', tiene: x => x.con(/^lanzar-maldiciones$/), pen: true,
    ops: [{ k: 'que', l: 'Qué pasa a otro', op: [['9', 'Aflicción menor', 'herida leve'], ['12', 'Seria', 'herida media, Defecto menor'], ['15', 'Grave', 'herida grave, Defecto mayor'], ['18', 'Crítica', 'incapacitante'], ['x', 'Hechizo, Habilidad o Poder', '12 + su fuerza']], v: '9' }, { k: 'fu', l: 'Magnitud, puntuación o Puntos de Poder', num: true, v: 3, min: 0, si: v => v.que === 'x' },
      { k: 'rec', l: 'Quien la recibe', op: [[0, 'Está delante'], [-1, 'Conexión arcana de décadas'], [-3, 'De meses o años'], [-6, 'De semanas o menos']], v: 0 }, { k: 'esp', l: 'Es de otra especie (−3)', chk: true }],
    partes: (v, x) => [['Presencia', x.car('Presencia')], ['Lanzar maldiciones', x.hab('Lanzar maldiciones')]].concat(Number(v.rec) ? [['Conexión', Number(v.rec)]] : [], v.esp ? [['Otra especie', -3]] : []), fd: v => (v.que === 'x' ? 12 + v.fu : Number(v.que)),
    coste: v => 'Ritual de ' + uno(techo(v.que === 'x' ? 12 + v.fu : Number(v.que), 5), 'hora', 'horas'), res: (t, fd, v, x, ok) => ({ l: [ok ? 'La maldición pasa al otro si penetra.' : 'No pasa.'] }), malo: 'Pifia: la maldición pasa a quien la lanza.' },

  /* ------------------------------------------------------------------ Ars Goetia (Realms of Power: The Infernal, pp. 114-118) */
  goetia('go-invocar', 'Invocar un espíritu', 'm-circulo-vela', 'Invocar', 'Presencia', 'pp. 114-115', v => v.pod, (t, f, v, ok) => [t >= 2 * v.pod + 5 * v.jed ? 'Aparece en el círculo y se queda hasta el siguiente mediodía o medianoche.' : ok ? 'Acude, pero solo mientras se concentre.' : 'No acude.']),
  goetia('go-ablacion', 'Ablación', 'm-hoz-espiritu', 'Ablación', 'Vitalidad', 'pp. 115-117', enCirculo, (t, f, v, ok) => { const q = Math.min(t - f + 1, v.pod), n = Math.floor(q / 5); return ok ? ['El espíritu pierde ' + q + ' de Poder para siempre y él gana ' + uno(n, 'Punto', 'Puntos') + ' de Ablación y un punto de Informidad.'] : ['No le arranca nada.']; }),
  goetia('go-atadura', 'Atar un espíritu', 'm-demonio-cadenas', 'Atadura', 'Inteligencia', 'p. 117', enCirculo, (t, f, v, ok) => [ok ? 'Queda atado. Quien lo lleva tiene Resistencia Mágica ' + v.pod + '.' : 'No queda atado.']),
  goetia('go-mando', 'Mandar a un espíritu', 'm-mando-demonio', 'Mando', 'Comunicación', 'pp. 117-118', enCirculo, (t, f, v, ok) => [ok ? 'Obedece hasta que cumpla la orden, o hasta el mediodía o la medianoche.' : 'No obedece.']),
  { id: 'in-pasiones', n: 'Sentir pasiones', ic: 'm-corazon-ojo', hab: 'Sentir Pasiones', lib: 'Realms of Power: The Infernal, p. 94', reino: 'infernal', tiene: x => x.con(/^sentir-pasiones$/), pen: v => Number(v.que) !== 6,
    ops: [{ k: 'que', l: 'Qué siente', op: [[9, 'La emoción más fuerte de alguien'], [15, 'Su Rasgo dominante'], [12, 'La emoción más fuerte a la vista'], [6, 'La mancha de un aura']], v: 9 }], partes: (v, x) => [['Percepción', x.car('Percepción')], ['Sentir Pasiones', x.hab('Sentir Pasiones')]], fd: v => Number(v.que), res: (t, fd, v, x, ok) => ({ l: [ok ? 'Lo siente.' : 'No siente nada.'] }) },
  { id: 'in-corrupcion', n: 'Corromper', ic: 'm-manzana', hab: 'Corrupción', lib: 'Realms of Power: The Infernal, p. 91', reino: 'infernal', tiene: x => x.con(/^(corrupcion|corruption)$/),
    ops: [{ k: 'def', l: 'Percepción + Conocimiento infernal del objetivo, con su dado', num: true, v: 6 }], partes: (v, x) => { const m = x.mejor(/^(corrupcion|corruption)$/); return [['Comunicación', x.car('Comunicación')], ['Corrupción', m.v]]; }, fd: v => v.def, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Gana el Defecto o el Rasgo de Personalidad.' : 'Se resiste, y aprende algo.'] }) },

  /* ------------------------------------------------------------------ divina (Realms of Power: The Divine) */
  { id: 'di-notoria', n: 'Ars Notoria: recitar', ic: 'm-libro-halo', hab: 'Ars Notoria', lib: 'Realms of Power: The Divine, pp. 98-99', reino: 'divina', tiene: x => x.con(/^ars-notoria$/), aura: false,
    ops: [{ k: 'ani', l: 'Anillo', op: [1, 2, 3, 4, 5, 6, 7].map(n => [n, String(n)]), v: 1 }, { k: 'pri', l: 'Es la primera vez que lo recita', chk: true, v: true }, { k: 'est', l: 'Estaciones que quiere que dure', num: true, v: 1, min: 0 }, { k: 'ayu', l: 'Estaciones de ayuno (+1 cada una)', num: true, v: 0, min: 0 }, { k: 'cas', l: 'Castidad (+1)', chk: true }, { k: 'vid', l: 'Virtudes y pecados de la estación', num: true, v: 0, mas: true }],
    partes: (v, x) => [['Inteligencia', x.car('Inteligencia')], ['Ars Notoria', x.hab('Ars Notoria')]].concat(v.ayu ? [['Ayuno', v.ayu]] : [], v.cas ? [['Castidad', 1]] : [], numv(x.pj.fe) ? [['Fe verdadera', numv(x.pj.fe)]] : [], v.vid ? [['Conducta', v.vid]] : []), fd: v => (v.pri ? 6 : 3) + 3 * Number(v.ani) + v.est,
    coste: (v, x) => (v.pri ? 'Una estación' : uno(Math.max(1, 10 - x.hab('Ars Notoria')), 'día', 'días')), res: (t, fd, v, x, ok) => ({ l: [ok ? 'Recibe los dones del anillo.' : 'No los recibe; puede intentarlo la estación siguiente.'] }), malo: 'Pifia: se le considera indigno; el narrador decide el castigo.' },
  { id: 'di-musica', n: 'Música Sagrada', ic: 'm-angel', hab: 'Música Sagrada', lib: 'Realms of Power: The Divine, p. 93', reino: 'divina', tiene: x => x.con(/^(musica-sagrada|holy-music)$/),
    ops: [{ k: 'fd', l: 'Factor que fija el narrador', num: true, v: 9, min: 0 }], partes: (v, x) => [['Presencia', x.car('Presencia')], ['Música', x.hab('Música')]], fd: v => v.fd, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Entra en el estado de gracia: el efecto se decide con su Presencia (' + x.car('Presencia') + ').' : 'No lo alcanza.'] }) },

  /* ------------------------------------------------------------------ poderes sueltos con más que elegir de lo que dice su Habilidad */
  { id: 'su-fascinar', n: 'Fascinación', ic: 'm-ojo-espiral', hab: 'Fascinación', lib: 'Ars Magica 5, «Habilidades»', tiene: x => x.con(/^fascinacion$/), pen: true,
    ops: [{ k: 'ord', l: 'La orden', op: [[3, 'Inocua'], [6, 'Cuestionable'], [9, 'Peligrosa'], [12, 'Atroz'], [15, 'Suicida']], v: 3 }, { k: 'vit', l: 'Vitalidad de la víctima, con su dado', num: true, v: 6 }], partes: (v, x) => [['Presencia', x.car('Presencia')], ['Fascinación', x.hab('Fascinación')]], fd: v => Number(v.ord) + v.vit, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Obedece la orden.' : 'Se resiste.'] }) },
  { id: 'su-sirena', n: 'Canto de sirena', ic: 'm-sirena', hab: 'Canto de Sirena', lib: 'Casas de Hermes: Societates, «Canto de sirena»', tiene: x => x.con(/^canto-de-sirena$/) || x.virtud(/^(canto-de-sirena|sirens?-song)$/), pen: true,
    ops: [{ k: 'vit', l: 'Vitalidad del objetivo, con su dado', num: true, v: 6 }], partes: (v, x) => [['Comunicación', x.car('Comunicación')], ['Música', x.hab('Música')]], fd: v => v.vit, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Obedece mientras siga cantando.' : 'No obedece.'] }) },
  { id: 'su-comprension', n: 'Comprensión mágica', ic: 'm-lupa', hab: 'Comprensión Mágica', lib: 'Casas de Hermes: Societates, pp. 177-178', tiene: x => x.con(/^comprension-magica$/),
    ops: [{ k: 'que', l: 'Qué examina', op: [[12, 'Un magus', 'magnitud de su mejor Arte'], [15, 'Una criatura o una Virtud', 'magnitud o puntuación'], [18, 'Un hechizo, poder u objeto', 'magnitud o Puntos de Poder'], [12.1, 'Un aura', 'su nivel'], [9, 'Vis', 'los peones']], v: 18 }, { k: 'fu', l: 'Esa cifra', num: true, v: 3, min: 0 }],
    partes: (v, x) => [['Percepción', x.car('Percepción')], ['Comprensión Mágica', x.hab('Comprensión Mágica')]], fd: v => Math.floor(Number(v.que)) - v.fu, res: (t, fd, v, x, ok) => ({ l: [ok ? 'Sabe si hay magia; si se concentra un asalto más, de qué tipo y cuánta.' : 'No nota nada.'] }) },
  { id: 'su-animales', n: 'Hablar con animales', ic: 'm-zorro-pajaro', hab: 'Empatía Animal', lib: 'Ars Magica 5, «Habilidades»', tiene: x => x.con(/^empatia-animal$/), aura: false, ops: [], partes: () => [], fd: () => null, sinDado: () => true, texto: (v, x) => ['Habla con ellos como con personas: su Empatía Animal (' + x.hab('Empatía Animal') + ') vale como idioma y en lugar de las Habilidades sociales.'] }
];
/* las Habilidades que usan los de arriba o que no se lanzan: no salen además como poder suelto */
export const RE_APARTE_TRAD = new RegExp('^(elementalista-.*|gruagach-.*|escuela-de-.*|rito-.*|ars-goetia-.*|magia-(aloe|cinabrio|mirra|olibanum)|succurro|tueor|vulnero|fortunam|magicam|salutem|alala|ma-at|papaios|api|kardia|nux|soma|zoi|cetro|sortes-virgilianae|animo' +
  '|crear-amuletos|sanar|sanar-animal|matar|escudrinar|proscribir|arte-(matar|escudrinar|proscribir)|arte-de-presa.*|presa-.*|(alquimia|astrologia|fisica|narracion|viajes?)-salomonic[ao]s?|sjonhverfing|spadomur|ojo-de-tormenta|hilos-del-destino|valgaldrar|fuego-salvaje|aliento-de-invierno|(invocar|cabalgar|luchar-con)-tormentas|tillasm|(necromancia|nigromancia)-cananea|conocimiento-defixio|himno-hiperboreo.*' +
  '|evocacion|empatia|seducir|cautivar|beguile|conjurar|suenos?|otorgar|porte|transporte|evitar|vigilar|prosperidad|mejorar|pesar|desgracia|lanzar-maldiciones|sentir-pasiones|corruption|musica-sagrada|holy-music|kabbalah|gematria|merkavah|fascinacion|canto-de-sirena|comprension-magica|empatia-animal|resistencia-a-.*|mecanica-de-heron|meditacion-magica|viricultura-hermetica)$');
/* lo que habilidades.json no dice de las que quedan sueltas: su tirada, según su texto (Societates, pp. 123 y 147) */
export const TIRADA_LIBRO = { 'silbo-de-viento': { car: 'Vitalidad' }, persona: { car: 'Vitalidad', df: [['Tomar o dejar una identidad', 9]] } };
