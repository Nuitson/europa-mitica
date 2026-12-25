/* Personajes al azar para una alianza (la pestaña «Personajes» del editor de alianzas, saga/creadoralianza.js), para no tener que pensar
   cada PNJ: una ventana pequeña con lo que importa de cada uno y una vista previa que se repite con «Otro» hasta que guste.
   - Mago: Casa, edad y áreas favoritas (Técnicas, Formas y una Habilidad). Sale de la plantilla de su Casa (data/plantillas.json, a los
     25 años, recién salido del aprendizaje) y cada año más suma 30 PX (ArM5, pág. 31): unas dos terceras partes a sus Artes favoritas y
     el resto a su Habilidad favorita, Teoría Mágica y Penetración.
   - Compañero y grog: su especialidad (guerrero, erudito, artesano, especialista o social; el grog, guerrero, sirviente, transportista, jornalero o especialista)
     elige una de las plantillas del libro básico o de «Alianzas» que encajan; cada año por encima de la edad de la plantilla suma 15 PX
     a sus mejores Habilidades.
   - Animal mágico: una bestia con Poder Mágico del Bestiario (libro básico y «Reinos de Poder: La Magia»), con el Poder que se elija.
   Se guarda como PNJ (o personaje de la saga, en la alianza de la saga) y la alianza lo añade a sus habitantes. */
import { ARTS, ARTS_F, ARTS_T, h, norm } from '../base.js';
import { CASAS, CHARS, S } from './state.js';
import { dbWrite, falta, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { abLvl, artCost, artLvl, curSeason, guessCat, newId, numv } from './rules.js';
import { aBorrador, cargarPlantillas } from './plantillas.js';
import { campoImg, guardaImagen, tipoPj } from './imagenes.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/* how it is saved: a PNJ, unpublished; a grog of the saga's covenant, hidden until a player chooses it (grogselegir.js); anyone else, in sight */
const estadoDe = (doc, ctx) => (ctx.pnj ? { publicado: false, pnj: true } : doc.tipo === 'Grog' && S.owner === true ? { publicado: false, porElegir: true } : { publicado: S.owner === true });
const pick = L => L[Math.floor(Math.random() * L.length)];
const shuffle = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/* names of the Iberian Middle Ages (the saga's Tribunal), Latin ones for the magi, and for the animals */
const NOMBRES = {
  m: ['Álvaro', 'Bermudo', 'Diego', 'Domingo', 'Fernando', 'García', 'Gonzalo', 'Íñigo', 'Lope', 'Martín', 'Munio', 'Nuño', 'Ordoño', 'Pedro', 'Pelayo', 'Ramiro', 'Rodrigo', 'Sancho', 'Tello', 'Vela', 'Bernat', 'Guillem', 'Jaume', 'Arnau', 'Ermengol', 'Mateo', 'Esteban', 'Julián', 'Benito', 'Fortún', 'Aznar', 'Galindo', 'Jimeno', 'Oriol', 'Ponce'],
  f: ['Aldonza', 'Berenguela', 'Elvira', 'Estefanía', 'Godina', 'Jimena', 'Leonor', 'Mayor', 'Mencía', 'Oria', 'Sancha', 'Teresa', 'Toda', 'Urraca', 'Urraca', 'Constanza', 'Ermesinda', 'Garsenda', 'Dolça', 'Blanca', 'Marquesa', 'Inés', 'María', 'Juana', 'Catalina', 'Lucía', 'Andregoto', 'Munia', 'Brunilda', 'Guiomar']
};
const LATIN = {
  m: ['Aurelius', 'Bartholomaeus', 'Caecilius', 'Cassius', 'Corvinus', 'Decimus', 'Fabricius', 'Gaius', 'Hilarius', 'Iulianus', 'Lucanus', 'Marcellus', 'Octavianus', 'Quintus', 'Severus', 'Tiberius', 'Valerius', 'Vitalis', 'Ambrosius', 'Crescens', 'Felix', 'Laurentius'],
  f: ['Aemilia', 'Antonia', 'Aurelia', 'Caecilia', 'Claudia', 'Cornelia', 'Domitia', 'Fabia', 'Flavia', 'Iulia', 'Livia', 'Lucretia', 'Marcella', 'Octavia', 'Placidia', 'Prisca', 'Sabina', 'Serena', 'Valeria', 'Vibia', 'Galla', 'Honoria']
};
// (the nicknames agree with the sex: «Urraca la Tuerta», «Pedro el Zurdo»; those of a place go with both)
const APODO = { m: ['el Rojo', 'el Viejo', 'de Huesca', 'de Jaca', 'el Manco', 'de Barbastro', 'el Callado', 'el de Ribagorza', 'el Zurdo'], f: ['la Tuerta', 'la Vieja', 'de Huesca', 'de Jaca', 'la Morena', 'de Barbastro', 'la Callada', 'la de Ribagorza', 'la Hilandera'] };
const ANIMAL_N = ['Ceniza', 'Brasa', 'Sombra', 'Escarcha', 'Aurora', 'Trueno', 'Niebla', 'Ámbar', 'Lucero', 'Centella', 'Pizarra', 'Viento Negro', 'Ojo de Luna', 'Azabache', 'Rocío', 'Hollín'];

/* the specialities: the templates of data/plantillas.json that fit each one (by their names; the companion ones first) */
const ESP_COMP = [['guerrero', 'Guerrero', ['Caballero', 'Maestro de Armas', 'Veterano con Canas', 'Berserker', 'Tipo Duro']],
  ['erudito', 'Erudito', ['Erudita', 'Sacerdote', 'Sabio', 'Escriba', 'Capellán']],
  ['artesano', 'Artesano', ['Herrero', 'Artesano o Artesana', 'Soplador de Vidrio', 'Artista', 'Panadero']],
  ['especialista', 'Especialista', ['Bruja', 'Cazador', 'Especialista', 'Agricultor']],
  ['social', 'Social', ['Pícaro', 'Juglar', 'Agente Político', 'Señor del Feudo', 'Dama del Feudo', 'Criada Espía', 'Ladrón']]];
const ESP_GROG = [['guerrero', 'Guerrero', ['Soldado Estándar', 'Tipo Duro', 'Berserker', 'Veterano con Canas', 'Maestro de Armas']],
  ['sirviente', 'Sirviente', ['Lavandera', 'Panadero', 'Criada Espía']],
  ['transportista', 'Transportista', ['Agricultor', 'Tipo Duro', 'Soldado Estándar']],
  ['jornalero', 'Jornalero', ['Agricultor']],
  ['especialista', 'Especialista (artesano, cazador, escriba…)', ['Herrero', 'Artesano o Artesana', 'Panadero', 'Soplador de Vidrio', 'Cazador', 'Especialista', 'Escriba']]];
// the role of a grog in the covenant (its group in the sheet of inhabitants), by its speciality
const ROL_DE = { guerrero: 'turba', sirviente: 'sirvientes', transportista: 'transportistas', jornalero: 'jornaleros', especialista: 'especialistas' };
// a companion's role, by its speciality (a craftsman is a specialist)
const ROL_COMP_DE = { especialista: 'especialistas', artesano: 'especialistas' };
/* what a specialist costs in Build Points (ArM5, p. 115; «Alianzas», p. 6): the Ability it is a specialist in (its trade, Profesión or
   Manufactura; if it has none, its best one that is not for fighting, a language, Atención or Atletismo); a teacher, Communication +
   Teaching + that Ability. { pts, hab: 'Profesión (herrero) 5', profesor: the cost as a teacher, when it has Teaching } */
const NO_ESP = /^(pelea|un arma|arma grande|arco|arrojadiza|atenci[oó]n|atletismo|ense[nñ]anza)$|lengua|lat[ií]n|griego|[áa]rabe|hebreo/i;
function pcEspecialista(doc) {
  const hs = (doc.hab || []).filter(x => x && x.cat !== 'Reputaciones' && x.cat !== 'Marciales').map(x => [String(x.n || ''), abLvl(numv(x.base))]).filter(x => x[1] > 0);
  const top = L => L.sort((a, b) => b[1] - a[1])[0];
  const mejor = top(hs.filter(x => /^(profesi[oó]n|manufactura|artesan[ií]a|oficio)/i.test(x[0]))) || top(hs.filter(x => !NO_ESP.test(x[0].trim())));
  if (!mejor) return { pts: 0, hab: '', profesor: 0 };
  const ens = (hs.find(x => /^ense[nñ]anza$/i.test(x[0].trim())) || [0, 0])[1];
  return { pts: mejor[1], hab: mejor[0] + ' ' + mejor[1], profesor: ens > 0 ? Math.max(0, numv((doc.car || {}).Comunicación) + ens + mejor[1]) : 0 };
}

const HAB_MAGO = ['Teoría Mágica', 'Penetración', 'Concentración', 'Parma Mágica', 'Precisión', 'Artes Liberales', 'Philosophiae', 'Derecho Hermético', 'Conocimiento Mágico', 'Medicina', 'Enseñanza', 'Liderazgo', 'Intriga', 'Latín'];
const PODERES = [['', 'Cualquiera'], ['bajo', 'Bajo (hasta 10)'], ['medio', 'Medio (11 a 25)'], ['alto', 'Alto (más de 25)']];

const ABR = { Inteligencia: 'Int', Percepción: 'Per', Presencia: 'Pre', Comunicación: 'Com', Fuerza: 'Fue', Vitalidad: 'Vit', Destreza: 'Des', Rapidez: 'Rap' };
const sg = n => (n > 0 ? '+' : '') + n;
// the sex a template says («La Bruja», «El Berserker»); «El Artesano o la Artesana» and the ones with no article (Juglar, Capellán, the Houses) fit both
const generoDe = t => { const n = String(t.nombre || ''); return / o la /i.test(n) ? '' : /^La /.test(n) ? 'f' : /^El /.test(n) ? 'm' : ''; };
const genero = t => generoDe(t) || pick(['m', 'f']);
const SEXO = { m: 'Hombre', f: 'Mujer' };
const nombreDe = (g, mago, casa) => (mago ? pick(LATIN[g]) + ' ex ' + casa : pick(NOMBRES[g]) + (Math.random() < 0.3 ? ' ' + pick(APODO[g]) : ''));
const habXp = l => 5 * l * (l + 1) / 2;

/* px into Abilities, one level at a time, to the one that has least of them (the cheapest next level) */
function subeHab(d, nombres, xp) {
  const lista = nombres.map(n => d.hab.find(x => norm(x.n) === norm(n)) || (d.hab.push({ n: n, cat: guessCat(n), esp: '', base: 0 }), d.hab[d.hab.length - 1]));
  for (let i = 0; i < 400 && lista.length; i++) {
    const x = lista.slice().sort((a, b) => abLvl(numv(a.base)) - abLvl(numv(b.base)))[0], l = abLvl(numv(x.base)), coste = habXp(l + 1) - numv(x.base);
    if (coste > xp) break;
    x.base = numv(x.base) + coste; xp -= coste;
  }
  return xp;
}
/* px into Arts, the same way */
function subeArtes(d, artes, xp) {
  for (let i = 0; i < 600 && artes.length; i++) {
    const a = artes.slice().sort((p, q) => artLvl(numv(d.artes[p])) - artLvl(numv(d.artes[q])))[0], l = artLvl(numv(d.artes[a])), coste = artCost(l + 1) - numv(d.artes[a]);
    if (coste > xp) break;
    d.artes[a] = numv(d.artes[a]) + coste; xp -= coste;
  }
  return xp;
}

/* a human: the draft of the sheet (creation/editor.js) and what the preview says */
function humano(T, o) {
  const [ca] = curSeason();
  let t;
  if (o.k === 'consejo') t = T.find(x => x.grupo === 'magus' && x.casa === o.casa) || pick(T.filter(x => x.grupo === 'magus'));
  else {
    const lista = (o.k === 'turba' ? ESP_GROG : ESP_COMP).find(e => e[0] === o.esp)[2];
    // (with a sex asked for, a template that says the other one is left out: no «La Lavandera» as a man; if none fits, any of the group that does)
    const encaja = x => !o.g || !generoDe(x) || generoDe(x) === o.g, grupo = T.filter(x => x.grupo === (o.k === 'turba' ? 'grog' : 'companero'));
    t = pick(T.filter(x => lista.some(n => norm(n) === norm(x.n)) && encaja(x))) || pick(grupo.filter(encaja)) || pick(T.filter(x => lista.some(n => norm(n) === norm(x.n)))) || pick(grupo);
  }
  const d = aBorrador(t), g = o.g && (!generoDe(t) || generoDe(t) === o.g) ? o.g : genero(t), mago = o.k === 'consejo';
  d.tipo = mago ? 'Magus' : o.k === 'turba' ? 'Grog' : 'Compañero';
  d.genero = g;
  const base = numv(t.edad) || 25, edad = numv(o.edad) > 0 ? Math.max(mago ? 25 : 15, Math.round(numv(o.edad))) : base + rnd(0, mago ? 15 : 8), extra = Math.max(0, edad - base);
  d.nacimiento = ca - edad;
  const notas = ['Generado al azar desde la plantilla «' + t.n + '», con ' + edad + ' años.'];
  if (mago) {
    // the favourite Arts (or a Technique and a Form at random) get two thirds of the 30 px a year; the rest, the Abilities
    const fav = o.artes.length ? o.artes.slice() : [pick(ARTS_T), pick(ARTS_F)];
    const px = 30 * extra;
    const sobra = subeArtes(d, fav, Math.round(px * 2 / 3));
    subeHab(d, [o.hab || pick(HAB_MAGO), 'Teoría Mágica', 'Penetración'], px - Math.round(px * 2 / 3) + sobra);
    d.concepto = (g === 'f' ? 'Maga' : 'Magus') + ' de la Casa ' + t.casa + ', estudios' + (g === 'f' ? 'a' : 'o') + ' de ' + new Intl.ListFormat('es').format(fav.concat(o.hab ? [o.hab] : []));
    if (extra) notas.push('Suma ' + px + ' PX por sus ' + extra + ' años después del aprendizaje (30 al año): sobre todo a ' + new Intl.ListFormat('es').format(fav) + '. Los hechizos son los de la plantilla: añade los que aprendió después.');
  } else {
    if (extra) { subeHab(d, d.hab.filter(x => x.cat !== 'Reputaciones').sort((a, b) => numv(b.base) - numv(a.base)).slice(0, 3).map(x => x.n), 15 * extra); notas.push('Suma ' + 15 * extra + ' PX a sus mejores Habilidades por tener ' + extra + ' años más que la plantilla (15 al año).'); }
    const esp = (o.k === 'turba' ? ESP_GROG : ESP_COMP).find(e => e[0] === o.esp)[1].replace(/ \(.*\)$/, '');
    d.concepto = esp + ': ' + String(t.nombre || t.n).replace(/^(El|La) /, '').toLowerCase();
  }
  if (o.d) notas.unshift((o.libro ? 'Según «' + o.libro + '»: ' : '') + o.d);
  d.notas = notas.concat([d.notas || '']).filter(Boolean).join('\n');
  d.nombre = o.nombre || nombreDe(g, mago, t.casa);
  return d;
}

/* the preview: who comes out, before saving it */
function vistaHumano(d, esp) {
  const top = (L, f) => L.slice().sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0).slice(0, f).map(x => x[0] + ' ' + x[1]).join(', ');
  const [ca] = curSeason();
  const filas = [['Concepto', d.concepto], ['Género', SEXO[d.genero] || '—'], ['Edad', (ca - numv(d.nacimiento)) + ' años'], ['Características', CHARS.map(c => ABR[c] + ' ' + sg(numv(d.car[c]))).join(', ')]];
  if (d.tipo === 'Magus') filas.push(['Artes', top(ARTS.map(a => [a, artLvl(numv(d.artes[a]))]), 6)]);
  filas.push(['Habilidades', top(d.hab.filter(x => x.cat !== 'Reputaciones').map(x => [x.n, abLvl(numv(x.base))]), 6)]);
  if (esp) { const c = pcEspecialista(d); filas.push(['Puntos de Construcción', c.pts ? c.pts + ' como especialista (su Habilidad de especialista, ' + c.hab + ')' + (c.profesor ? '; ' + c.profesor + ' como profesor (Comunicación + Enseñanza + ' + c.hab + ')' : '') : 'ninguno: no tiene una Habilidad de especialista']); }
  filas.push(['Virtudes', d.virtudes.map(x => x.n).slice(0, 6).join(', ') || '—'], ['Defectos', d.defectos.map(x => x.n).slice(0, 4).join(', ') || '—']);
  return h('dl', { class: 'kv gen-kv' }, [].concat(...filas.map(([k, v]) => [h('dt', { text: k }), h('dd', { text: v })])));
}

/* the magical animals of the Bestiary, by their Might */
async function animales() {
  const [{ CRIATURAS }, { MAGIA }] = await Promise.all([import('./bestiariodatos.js'), import('./bestiariomagia.js')]);
  return CRIATURAS.concat(MAGIA).filter(e => e && e.c && e.reino === 'magica' && numv(e.c.poder) > 0 && (e.c.animal || /animal/i.test(e.c.forma || '')));
}
const encajaPoder = (e, p) => { const n = numv(e.c.poder); return !p || (p === 'bajo' ? n <= 10 : p === 'medio' ? n > 10 && n <= 25 : n > 25); };

/* k: the group of the inhabitants (consejo, companeros, turba, animales); ctx: { pnj, para: the covenant's name, alCrear(pid, doc), and for a magus
   already in the census, pref: { nombre, casa, edad, artes, hab, g, d, libro }, what his Tribunal book says of him, chosen beforehand } */
async function openGenerarPj(k, ctx) {
  const titulo = { consejo: 'un mago', companeros: 'un compañero', turba: 'un grog', animales: 'un ser mágico' }[k];
  let T = [], A = [];
  try { if (k === 'animales') A = await animales(); else T = await cargarPlantillas(); } catch (err) { toast('No se han podido cargar las plantillas: prueba otra vez.'); return; }
  const pf = (k === 'consejo' && ctx.pref) || {};
  const o = { k: k, casa: CASAS.includes(pf.casa) ? pf.casa : '', edad: pf.edad ? String(pf.edad) : '', artes: (pf.artes || []).filter(a => ARTS_T.includes(a) || ARTS_F.includes(a)), hab: HAB_MAGO.includes(pf.hab) ? pf.hab : '', esp: '', poder: '',
    g: pf.g === 'f' || pf.g === 'm' ? pf.g : '', nombre: pf.nombre || '', d: pf.d || '', libro: pf.libro || '' };
  const opciones = [];
  if (k === 'consejo') {
    const arteBox = h('div', { class: 'gen-artes', role: 'group', 'aria-label': 'Artes favoritas' }, [['Técnicas', ARTS_T], ['Formas', ARTS_F]].map(([t, L]) => h('div', null, [h('span', { class: 'fh', text: t + ': ' }),
      ...L.map(a => h('label', { class: 'gen-chip' }, [h('input', { type: 'checkbox', checked: o.artes.includes(a) ? true : null, onchange: ev => { o.artes = o.artes.filter(x => x !== a); if (ev.target.checked) o.artes.push(a); } }), ' ' + a]))])));
    if (o.d) opciones.push(h('div', { class: 'note gen-desc' }, [h('b', { text: (o.libro ? 'Según «' + o.libro + '»' : 'Del libro') + ': ' }), o.d, h('br'), h('span', { class: 'fh', text: 'Ya están marcadas sus preferencias; cámbialas si quieres.' })]));
    opciones.push(h('div', { class: 'fld-row' }, [field('Casa', sel([['', 'Al azar']].concat(CASAS), o.casa, v => { o.casa = v; })),
      field('Edad', inp(o.edad, v => { o.edad = v; }, { type: 'number', min: '25', max: '200', inputmode: 'numeric', placeholder: '25 a 40' }), '25: recién salido del aprendizaje; cada año más, 30 PX.')]),
      h('div', { class: 'fld' }, [h('span', { class: 'fl', text: 'Artes favoritas' }), arteBox, h('p', { class: 'fh', text: 'Las que más estudia. Sin marcar: una Técnica y una Forma al azar.' })]),
      field('Habilidad favorita', sel([['', 'Al azar']].concat(HAB_MAGO), o.hab, v => { o.hab = v; })));
  } else if (k === 'animales') {
    opciones.push(field('Poder Mágico', sel(PODERES, '', v => { o.poder = v; }), A.length + ' bestias con Poder Mágico en el Bestiario (libro básico y «Reinos de Poder: La Magia»).'));
  } else {
    const L = k === 'turba' ? ESP_GROG : ESP_COMP;
    opciones.push(h('div', { class: 'fld-row' }, [field('Especialidad', sel([['', 'Al azar']].concat(L.map(e => [e[0], e[1]])), '', v => { o.esp = v; }), L.map(e => e[1] + ': ' + e[2].join(', ').toLowerCase()).join('. ') + '.'),
      field('Edad', inp('', v => { o.edad = v; }, { type: 'number', min: '15', max: '90', inputmode: 'numeric', placeholder: 'Al azar' }))]));
  }
  // the sex: asked for here (the names, the templates and the nicknames follow it) or at random
  if (k !== 'animales') opciones.unshift(field('Género', sel([['', 'Al azar'], ['m', 'Hombre'], ['f', 'Mujer']], o.g, v => { o.g = v; }), 'El nombre y la plantilla concuerdan con lo que elijas.'));
  // the preview and its name
  let d = null, e = null, espSale = '';
  const rolDe = esp => (k === 'turba' ? ROL_DE[esp] || 'turba' : k === 'companeros' ? ROL_COMP_DE[esp] || '' : '');
  const nameIn = inp('', v => { if (d) d.nombre = v; else if (e) e.nombre = v; }, { maxlength: '80', 'aria-label': 'Nombre' });
  const vista = h('div', { class: 'gen-vista', 'aria-live': 'polite' });
  function genera() {
    if (k === 'animales') {
      const L = A.filter(x => encajaPoder(x, o.poder));
      if (!L.length) { vista.replaceChildren(h('p', { class: 'note', text: 'No hay ninguna bestia con ese Poder: elige otro.' })); e = null; return; }
      const x = pick(L);
      e = { x: x, nombre: pick(ANIMAL_N) };
      nameIn.value = e.nombre;
      vista.replaceChildren(h('dl', { class: 'kv gen-kv' }, [['Qué es', x.nombre + (x.concepto ? ' (' + x.concepto + ')' : '')], ['Poder Mágico', String(x.c.poder) + (x.c.forma ? ' (' + x.c.forma + ')' : '')], ['Tamaño', sg(numv(x.tam))],
        ['Poderes', (x.c.poderes || []).map(p => p.n).slice(0, 5).join(', ') || '—']].flatMap(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })])));
      return;
    }
    const oo = Object.assign({}, o, { casa: o.casa || pick(CASAS), esp: o.esp || pick((k === 'turba' ? ESP_GROG : ESP_COMP).map(x => x[0])) });
    d = humano(T, oo);
    espSale = oo.esp;
    nameIn.value = d.nombre;
    vista.replaceChildren(vistaHumano(d, rolDe(oo.esp) === 'especialistas'));
    fotoFld.redibuja();   // (the picture of its House, or of its role)
  }
  const otro = h('button', { type: 'button', class: 'btn ghost', onclick: () => genera() }, 'Otro al azar');
  const otroNombre = h('button', { type: 'button', class: 'btn ghost', onclick: () => { const n = k === 'animales' ? pick(ANIMAL_N) : nombreDe(d.genero, k === 'consejo', (d.concepto.match(/Casa (.+?),/) || [])[1] || ''); nameIn.value = n; if (d) d.nombre = n; else if (e) e.nombre = n; } }, 'Otro nombre');
  const crear = h('button', { type: 'button', class: 'btn' }, 'Crear y añadir a la alianza');
  // (its portrait, optional: without one, the picture of its kind)
  const ret = {}, fotoFld = campoImg(ret, () => (k === 'animales' ? 'animal' : tipoPj(d || {}, k === 'consejo' ? 'consejo' : rolDe(espSale) || k)), 'Retrato');
  const body = [h('p', { class: 'fh', text: 'Elige lo que importa; lo demás sale al azar. «Otro al azar» lo vuelve a sacar con lo elegido. Se guarda como ' + (ctx.pnj ? 'PNJ (solo lo ves tú hasta que lo publiques)' : k === 'turba' ? 'grog de la alianza, con la ficha oculta hasta que un jugador lo elija para jugarlo,' : 'personaje de la saga') + ' y se añade a ' + ctx.para + '; luego se cambia como cualquier ficha.' }),
    ...opciones, h('div', { class: 'gen-res' }, [h('div', { class: 'gen-nombre' }, [field('Nombre', nameIn, null, 'req'), otroNombre]), vista, fotoFld])];
  // (a portrait uploaded and in the end not used is cleaned up by the server's daily pass: core.js. A retry of «Crear» reuses it)
  const close = openModal('Generar ' + titulo + ' al azar', body, [crear, otro, h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cancelar')]);
  [...document.querySelectorAll('.modal')].pop().addEventListener('change', ev => { if (ev.target.closest('.gen-res')) return; genera(); });   // a choice changes, the preview follows
  genera();
  crear.addEventListener('click', async () => {
    const nombre = nameIn.value.trim();
    if (!nombre) { falta(nameIn, 'Escribe el nombre o pulsa «Otro nombre».'); return; }
    if (!d && !e) { falta(otro, 'Primero tiene que salir uno: cambia lo elegido o pulsa «Otro al azar».'); return; }
    crear.disabled = true;
    if (!await guardaImagen(ret)) { crear.disabled = false; return; }
    const retrato = ret.img && ret.img.id ? { retrato: { id: ret.img.id } } : null;
    let pid = null, doc = null;
    if (k === 'animales') {
      const m = await import('./bestiarioasist.js');
      pid = await m.añadeCriatura(Object.assign({}, e.x, { concepto: e.x.nombre }), { pnj: ctx.pnj, nombre: nombre });
      doc = pid ? S.pj[pid] : null;
      if (pid && doc && retrato && await dbWrite(() => S.db.doc('personajes/' + pid).update(stamp(Object.assign({}, retrato))), null)) { doc = Object.assign({}, doc, retrato); localPut('pj', pid, doc); }
    } else {
      doc = Object.assign(d, { nombre: nombre, activo: true }, estadoDe(d, ctx), retrato || {});
      pid = newId(nombre);
      if (!await dbWrite(() => S.db.doc('personajes/' + pid).set(stamp(doc, true)), (ctx.pnj ? 'PNJ creado: ' : 'Personaje creado: ') + nombre)) pid = null;
      else localPut('pj', pid, doc);
    }
    crear.disabled = false;
    if (!pid) return;
    close();
    const rol = rolDe(espSale);
    await ctx.alCrear(pid, doc, rol, rol === 'especialistas' && doc ? pcEspecialista(doc).pts : 0);
  });
}

/* several grogs at random at once, with no window (the button «Rellenar al azar» of the covenant's editor): one for each speciality of
   the list (guerrero, sirviente, transportista…), saved as PNJ (ctx.pnj) or characters of the saga, in batches; [[pid, doc, group]] */
async function grogsAlAzar(esps, ctx) {
  const T = await cargarPlantillas();
  const L = esps.map(it => {
    // (a text is a grog's speciality; {k: 'companeros', esp} asks for a companion)
    const k = typeof it === 'string' ? 'turba' : it.k, esp = typeof it === 'string' ? it : it.esp;
    // (at random: half men and half women, with a template that fits each)
    const d = humano(T, { k: k, esp: esp, artes: [], casa: '', edad: '', hab: '', g: pick(['m', 'f']), nombre: '', d: '', libro: '' });
    const doc = Object.assign(d, { activo: true }, estadoDe(d, ctx));
    return [newId(doc.nombre), doc, k === 'companeros' ? 'companeros' : ROL_DE[esp] || 'turba'];
  });
  for (let i = 0; i < L.length; i += 300) {   // (the server takes at most 300 changes per request)
    const part = L.slice(i, i + 300);
    if (!await dbWrite(() => { const b = S.db.batch(); part.forEach(([pid, doc]) => b.set('personajes/' + pid, stamp(doc, true))); return b.commit(); }, null)) return null;
    part.forEach(([pid, doc]) => localPut('pj', pid, doc));
  }
  return L;
}

export { grogsAlAzar, openGenerarPj, pcEspecialista };
