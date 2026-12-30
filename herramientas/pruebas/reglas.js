/* Pruebas de los cálculos (reglas.html). Cada grupo: es(lo que sale, lo que debe salir, qué se prueba). */
const casos = [];
let grupo = null;
const g = (n, fn) => casos.push([n, fn]);
const es = (sale, debe, que) => { const a = JSON.stringify(sale), b = JSON.stringify(debe); grupo.push([a === b, que + (a === b ? '' : ': sale ' + a + ', debía ser ' + b)]); };

// (the modules look for the page's own elements as they load)
document.getElementById('web').innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(await (await fetch('index.html')).text())[1];
window.EM_DATA = { data: await (await fetch('data/ayudas.json')).json(), hech: await (await fetch('data/hechizos.json')).json(), img: {} };
window.EM_WEB = { guest: true, saga: null, rol: null, uid: null, user: null, db: null, assets: null, api: () => Promise.reject(new Error('sin servidor')), blobUrl: () => null, entrar: () => {}, refresh: () => {} };
// (los módulos se importan en círculo: se entra por todo.js, como la web, para que carguen en su orden)
await import('../../js/app/saga/todo.js');
const [R, C, B, V, E, ST, TR, PF, LB, TO, RM, IN] = await Promise.all(['saga/rules.js', 'creation/rules.js', 'saga/combate.js', 'saga/envejecimiento.js', 'saga/equipo.js', 'saga/state.js', 'saga/traspaso.js', 'saga/pjfile.js', 'saga/library.js', 'saga/textoobjeto.js', 'saga/rdomisterio.js', 'info.js'].map(m => import('../../js/app/' + m)));
const S = ST.S;
S.estado = { anio: 1220, est: 1, aura: 3 };

const mago = extra => Object.assign({ nombre: 'Prueba', tipo: 'Magus', casa: 'Bonisagus', car: { Inteligencia: 3, Vitalidad: 1, Rapidez: 1, Destreza: 2, Fuerza: 0, Percepción: 0, Presencia: 0, Comunicación: 0 },
  artes: { Creo: 55, Ignem: 36, Rego: 15 }, hab: [{ n: 'Teoría Mágica', cat: 'Arcanas', base: 75 }, { n: 'Penetración', cat: 'Arcanas', base: 15 }], virtudes: [], defectos: [], hechizos: [] }, extra || {});
const est = (reparto, anio, e, mas) => Object.assign({ _id: 'x' + anio + e + JSON.stringify(reparto).length, anio: anio, est: e, tipo: 'Estudio', reparto: reparto }, mas || {});
const nivel = (c, n) => R.habLevel(c, n);

g('Experiencia: cuánto cuesta cada nivel', () => {
  es([1, 5, 10, 20].map(R.artCost), [1, 15, 55, 210], 'Artes');
  es([1, 2, 5, 6, 9].map(R.abCost), [5, 15, 75, 105, 225], 'Habilidades');
  es([0, 14, 15, 54, 55].map(R.artLvl), [0, 4, 5, 9, 10], 'nivel de un Arte');
  es([4, 5, 74, 75].map(R.abLvl), [0, 1, 4, 5], 'nivel de una Habilidad');
});
g('Experiencia: la ficha con sus estaciones', () => {
  const pj = mago(), L = [est([{ r: 'Creo', px: 11 }], 1219, 1), est([{ r: 'Latín', px: 20 }], 1219, 2), est([{ r: 'Creo', px: 40 }], 1220, 1), est([{ r: 'Creo', px: 40 }], 1221, 1)];
  const c = R.calc(pj, L);
  es([c.arts.Creo, R.artLvl(c.arts.Creo)], [66, 11], 'suma las pasadas; la de ahora y las futuras, no');
  es(nivel(c, 'Latín'), 2, 'una Habilidad nueva sale de la estación');
  es(R.calc(pj, L, null, true).arts.Creo, 146, 'con todo, también las planeadas');
  es(R.calc(pj, [est([{ r: 'Informidad', px: 2, auto: 1 }], 1219, 1)]).inf, 2, 'la Informidad no es experiencia');
  const m = R.calc(mago({ hechizos: [{ n: 'Palpabunt', maestria: 1 }] }), [est([{ r: 'Maestría: Palpabunt', px: 10 }], 1219, 1)]);
  es(R.traitLevel(m, 'Maestría: Palpabunt').lv, 2, 'la Maestría de un hechizo suma a la que tenía');
});
g('Encantar con un texto de laboratorio', () => {
  es(['Encantamiento Menor', 'Encantamiento Mayor', 'Objeto con Cargas', 'Poción o ungüento', 'Talismán', 'Familiar', ''].map(LB.encDeTipo), ['menor', 'imbuido', 'cargas', 'cargas', 'imbuido', '', 'menor'], 'la clase que dice su tipo');
  es([LB.conTextoEnc('menor', 20, 20), LB.conTextoEnc('menor', 19, 20)], [{ llega: true, cargas: 0 }, { llega: false, cargas: 0 }], 'basta con llegar al nivel');
  es([LB.conTextoEnc('cargas', 31, 20).cargas, LB.conTextoEnc('cargas', 15, 20).cargas], [7, 0], 'un quinto del Total, hacia arriba');
  const t = { tipo: 'Talismán', tec: 'Creo', forma: 'Ignem', nivel: 10, autor: 'Prueba ex Bonisagus' };
  es([LB.encSirve(mago(), t), LB.encSirve(mago({ nombre: 'Otra' }), t), LB.encSirve(mago(), { tipo: 'Encantamiento Menor', tec: 'Creo' })], [true, false, false], 'el de un talismán, solo a su autor; sin nivel, a nadie');
  const p = TO.objetoTexto({ n: 'El Pico de los enanos' });
  es([p.cosa, p.mat, p.tam, p.fym.map(x => x.b)], ['Pico de bronce', 4, -1, [3, 4]], 'el objeto de la hoja, por su nombre, con sus bonos');
  es(TO.objetoTexto({ n: 'El Pico de los enanos', cosa: 'Pala', tam: 'Medio' }), { cosa: 'Pala', mat: -1, tam: 2, cap: '', fym: [] }, 'los campos del texto mandan');
  es([TO.distintoTexto(p, { cosa: 'pico grande de Bronce', mat: '4', tam: 1 }).length, TO.distintoTexto(p, { cosa: 'Pico de hierro', mat: 1, tam: 1 }).length, TO.distintoTexto(TO.objetoTexto({ n: 'x' }), { cosa: '', mat: 1, tam: 1 }).length], [0, 2, 0], 'la forma y el material, como en el original');
  es(['Studiosus Amicum', 'Incendior Homines', 'El Horno de Vulcano', 'Vara de los Ayudantes', 'Primer Hermano', 'Macetero Prodigioso', 'Perdición de Gelu', 'La Miel Preservada', 'La perdición del bosque', 'El desafío a Urano'].map(n => TO.objetoTexto({ n: n }).fym.reduce((s, x) => s + x.b, 0)), [7, 4, 8, 4, 3, 8, 4, 2, 4, 5], 'los bonos de la hoja están en la tabla');
  es([R.textosEst({ obj: { texto: 'a' } }), R.textosEst({ obj: { texto: 'a', prep: true } })], [['a'], []], 'ocupa el texto, salvo al preparar el objeto');
});
g('Creación: cada aviso, con su parte del editor y su arreglo', () => {
  const r = C.creationCheck(mago({ nacimiento: 1195 })), de = f => r.items.filter(i => i.fix === f).map(i => i.k);
  es([de('don'), de('estatus'), de('defherm'), de('variante'), de('rasgos'), de('lengua')], [['vd'], ['vd'], ['vd'], ['datos'], ['car'], ['cr']], 'a su pestaña');
  es([r.items.filter(i => i.n === 'error').map(i => i.t), r.items.filter(i => i.n === 'aviso').map(i => i.t)], [r.errors, r.avisos], 'los mismos que en las listas de siempre');
  es(r.lines.every(l => Number.isFinite(l.n) && Number.isFinite(l.m)), true, 'cada cuenta lleva sus dos cifras');
});
g('Vis: el tipo de cada movimiento', () => {
  es(['Recolección de Vis', 'recoger vis', 'Recolección de vis y recoger vis', 'Extraer el vis', 'Reparto de la vis', 'Compra de un libro', 'INtercambio', ''].map(t => R.tipoVis(t)[0]),
    ['Recolección', 'Recolección', 'Recolección', 'Extracción', 'Reparto de vis', 'Comercio', 'Comercio', 'Otro'], 'los repetidos, en uno');
  es(R.tipoVis('Estandarte de Arazas', ''), ['Laboratorio', 'Estandarte de Arazas'], 'el nombre de un objeto es su nota');
  es(R.tipoVis('Aegis', ''), ['Ritual', 'Aegis'], 'el Aegis es un ritual');
  es([R.visPropia({ vis: { Creo: 3 } }, 'Creo'), R.visSuma({ Creo: 3 }, 'Creo', -3), R.visSuma({ Creo: 3 }, 'Vim', 2)], [3, {}, { Creo: 3, Vim: 2 }], 'la reserva del mago');
  es(R.tipoVis('El regalo a Uria', 'Presencia'), ['Otro', 'El regalo a Uria · Presencia'], 'lo que no es un tipo, delante de su nota');
  es(R.tipoVis('Pago de vis', 'x'), ['Pago de vis', 'x'], 'los que pone la web se quedan');
});
g('Oficios: da igual cómo se escriban', () => {
  const formas = ['Escriba', 'Profesión: Escriba', 'Profesión (Escriba)', 'Profesion escriba'];
  formas.forEach(f => { const c = R.calc(mago({ hab: [{ n: f, base: 30 }] }), []); es(formas.map(x => nivel(c, x)), [3, 3, 3, 3], 'escrito «' + f + '»'); });
  const c = R.calc(mago({ hab: [{ n: 'Escriba', base: 30 }] }), [est([{ r: 'Profesión: Escriba', px: 20 }], 1219, 1)]);
  es([c.hab.length, nivel(c, 'Escriba'), R.traitLevel(c, 'Profesión (Escriba)').lv], [1, 4, 4], 'los px de una estación van a la misma');
  es(ST.catOficio('Cristalero'), 'Manufacturas', 'Cristalero es una Manufactura');
  es([ST.claveOficio('Medicina'), ST.claveOficio('Hijo de herrero')], ['', ''], 'lo que no es un oficio');
});
g('Virtudes: Maña, Afinidad y Lingüista', () => {
  const v = (n, en, obj) => ({ n: n, en: en, valor: 'Menor', obj: obj });
  const fx = L => C.vdEffects(mago({ virtudes: L }));
  es(fx([v('Talento con Habilidad', 'Puissant (Ability)', 'Concentración')]).mana.hab, { concentracion: 2 }, 'Maña con una Habilidad: +2');
  es(fx([v('Talento con Arte', 'Puissant Art', 'Creo')]).mana.art, { Creo: 3 }, 'Maña con un Arte: +3');
  const pj = mago({ hab: [{ n: 'Escriba', base: 10 }], virtudes: [v('Afinidad con Habilidad', 'Affinity with Ability', 'Profesión: Escriba'), v('Talento con Habilidad', 'Puissant (Ability)', 'Profesión: Escriba')] }), c = R.calc(pj, []);
  es([c.hab[0].xp, nivel(c, 'Escriba')], [15, 4], 'también a un oficio escrito de otra forma');
  const l = R.calc(mago({ hab: [{ n: 'Francés', cat: 'Idiomas vivos', base: 20 }, { n: 'Sigilo', base: 20 }], virtudes: [v('Lingüista', 'Linguist')] }), []);
  es(l.hab.map(x => x.xp), [25, 20], 'Lingüista: ×1,25 a las lenguas y a nada más');
});
g('Compendio de virtudes y defectos', () => {
  const T = window.EM_DATA.data.docs.find(d => d.id === 'virtudes-defectos'), L = T.sheets.slice(0, 2).map(s => s.blocks.find(b => b.t === 'table').rows);
  const rep = L.map(r => { const m = new Map(); r.forEach(x => { const k = [ST.tkey(x[1] || x[0]), x[3], x[4]].join('|'); m.set(k, (m.get(k) || 0) + 1); }); return [...m].filter(x => x[1] > 1).map(x => x[0]); });
  es(rep, [[], []], 'ninguno sale dos veces en el mismo libro con el mismo valor');
  const otras = new Set(T.sheets.slice(2).flatMap(s => s.blocks.filter(b => b.t === 'table').flatMap(b => b.rows.map(r => ST.tkey(r[0])))));   // (los seres sobrenaturales)
  es(Object.keys(T.alias).filter(a => !otras.has(ST.tkey(T.alias[a])) && !['virtud', 'defecto'].some(k => C.vdFind(a, k))), [], 'los nombres antiguos encuentran el suyo');
});
g('Lanzar hechizos', () => {
  const pj = mago(), c = R.calc(pj, []), s = { n: 'Inventado', tec: 'Creo', forma: 'Ignem', nivel: 20 };
  es(R.spellTotal(pj, c, s, 3, false, false), 10 + 8 + 1 + 3, 'Técnica + Forma + Vitalidad + aura');
  es(R.spellTotal(pj, c, s, 3, false, true), 10 + 8 + 1 + 3 + 8, 'con Foco: otra vez la menor');
  es([1, 5, 6, 20, 25].map(n => R.magnitude({ nivel: n })), [1, 1, 2, 4, 5], 'magnitudes');
  es([R.realmMod('magica', 4), R.realmMod('divina', 4), R.realmMod('infernal', 4), R.realmMod('feerica', 4)], [4, -12, -4, 2], 'lo que da o quita cada aura a la magia hermética');
  es([R.botchDice('magica', 4), R.botchDice('divina', 4)], [0, 4], 'dados de pifia de más');
});
g('Laboratorio', async () => {
  const pj = mago(), c = R.calc(pj, []);
  es(R.labTotal(pj, c, 'Creo', 'Ignem').total, 10 + 8 + 3 + 5 + 3, 'Técnica + Forma + Inteligencia + Teoría Mágica + aura');
  es(R.labTotal(pj, c, 'Creo', 'Ignem', { horas: 3 }).total, Math.floor(29 * 0.7), 'con 3 horas menos: −30 %');
  es(R.labTotal(pj, c, 'Creo', 'Ignem', { foco: true }).total, 37, 'con Foco mágico');
  // un laboratorio va con el aura de la alianza en cuya hoja está
  const calcL = { car: { 'Calidad General': 2 }, esp: {} }, al = inter => ({ naj: { n: 'Nájera', aura: 6, rec: { pc: [['Construcción', 'Laboratorio', '50', 'lab:inv']] }, inter: inter } });
  const t = (base, id) => [R.labTotal(pj, base, 'Creo', 'Ignem', { pjId: id }).total, R.auraLab(base, id).v];
  Object.assign(S, { lab: { inv: { n: 'De invitados', dueno: '', calc: calcL }, casa: { n: 'De casa', dueno: 'm2', calc: calcL } }, al: al({ m1: { visita: true, lab: true }, m2: { visita: true, lab: true } }) });
  es(t(c, 'm1'), [26 + 6 + 2, 6], 'invitado sin laboratorio: el libre de Nájera, con su aura');
  es(t(c, 'm2'), [26 + 3 + 2, 3], 'el laboratorio de casa: el aura de casa');
  es(t(Object.assign({}, c, { labEn: { al: 'naj', lab: 'inv' } }), 'm2'), [26 + 6 + 2, 6], 'elegido en la estación el de Nájera: su aura');
  S.lab.inv.dueno = 'm3'; S.al = al({});
  es(t(c, 'm3'), [26 + 6 + 2, 6], 'con dueño y en Nájera: el aura de Nájera');
  es(t(Object.assign({}, c, { labEn: { al: '', lab: '' } }), 'm3'), [26 + 6 + 2, 6], 'el suyo, elegido en la estación: el aura de Nájera');
  // una alianza móvil toma el aura del lugar donde se asienta
  const AS = await import('../../js/app/saga/asentar.js'), VS = await import('../../js/app/saga/visitas.js');
  const pon = (f, x, a) => { f.aura = { tipo: x.tipo || 'magica', hist: AS.historiaEn((f.aura || {}).hist, x, a) }; };
  const naj = S.al.naj; naj.ficha = { vt: [{ id: 'movimiento-erratico-t1' }], aura: { hist: [{ a: 1220, base: 6, act: 6 }] } };
  es(AS.moviles().map(x => x.id), ['naj'], 'móvil por su Traba');
  pon(naj.ficha, { ref: 'l1', n: 'Bosque', tipo: 'feerica', nivel: 5 }, 1220);
  es([t(c, 'm3'), VS.sedeDe('naj').nivel, AS.moviles()[0].lug], [[26 + 3 + 2, 3], 5, 'l1'], 'asentada en un aura feérica 5: +3 al laboratorio');
  pon(naj.ficha, { ref: 'l1', n: 'Bosque', tipo: 'feerica', nivel: 2 }, 1221);
  es([t(c, 'm3')[1], naj.ficha.aura.hist.length], [1, 2], 'cambia el aura del lugar: la sigue, sin otra fila');
  pon(naj.ficha, { ref: 'l2', n: 'Cumbre', tipo: 'magica', nivel: 4 }, 1221);
  es([t(c, 'm3')[1], naj.ficha.aura.hist.length], [4, 3], 'asentada en otro lugar: su aura');
  S.estado.ficha = { vt: [{ id: 'movimiento-perpetuo-t3' }] };
  pon(S.estado.ficha, { ref: 'l3', n: 'Ermita', tipo: 'divina', nivel: 2 }, 1220);
  es([R.sagaAura(), R.auraNow().tipo, R.auraNow().nivel], [-6, 'divina', 2], 'la de la saga, en un aura divina 2');
  delete S.estado.ficha;
  es([R.sagaAura(), R.auraNow().tipo], [3, 'magica'], 'sin asentar, como siempre');
  Object.assign(S, { lab: {}, al: {} });
});
g('Combate', () => {
  es([0, 1, 5, 6, 11, 16, 21, 99].map(x => B.nivelHerida(x, 0)), [null].concat([0, 0, 1, 2, 3, 4, 4].map(i => B.KEYS[i])), 'Heridas de un personaje de Tamaño 0 (de 5 en 5)');
  es([3, 4].map(x => B.nivelHerida(x, -2)), [B.KEYS[0], B.KEYS[1]], 'y de Tamaño −2 (de 3 en 3)');
});
g('Edad', () => {
  es([25, 30, 36, 41, 50].map(C.abilityCap), [5, 6, 7, 8, 9], 'tope de las Habilidades al crear el personaje');
  es([V.resultado(2).aparente, V.resultado(5).aparente], [false, true], 'envejecer: hasta 2 no se nota');
  es([10, 13, 14, 22].map(n => { const r = V.resultado(n); return [r.cualquiera, r.puntos, r.crisis]; }), [[1, [], false], [0, [], true], [0, ['Rapidez'], false], [0, [], true]], 'Puntos de Envejecimiento y Crisis');
});
g('Permisos de los jugadores (la página)', () => {
  Object.assign(S, { db: {}, canWrite: true, owner: false, uid: 'yo', mios: new Set(['mio']), suyo: new Set(['cronica/c1']), pj: { mio: { nombre: 'Mío' }, otro: { nombre: 'Otro' } }, cro: { c1: { titulo: 'a' }, c2: { titulo: 'b' } } });
  const con = p => { S.estado = { anio: 1220, est: 1, aura: 3, permisos: p }; };
  con({}); es([R.puede('biblioteca'), R.puede('ficha'), R.puede('alianzas')], [true, false, false], 'de serie');
  con({ cronica: 'suyo' }); es([R.puede('cronica'), R.puede('cronica', S.cro.c1), R.puede('cronica', S.cro.c2)], [true, true, false], '«Solo lo suyo»');
  con({ laboratorios: 'no', vis: 'no' }); es([R.puede('laboratorios', { dueno: 'mio' }), R.puede('laboratorios', { dueno: 'otro' }), R.puede('vis')], [true, false, false], '«Solo el máster»');
  S.owner = true; es([R.puede('vis'), R.puede('ficha')], [true, true], 'el máster, siempre');
  Object.assign(S, { db: null, owner: null, uid: null, mios: null, suyo: null, pj: {}, cro: {}, estado: { anio: 1220, est: 1, aura: 3 } });
});

g('Traer fichas con una IA', async () => {
  const lee = async o => (await TR.leeFichas([{ n: '', t: typeof o === 'string' ? o : JSON.stringify({ formato: TR.FORMATO_IA, personajes: [].concat(o) }) }], PF.leerArchivo));
  const una = async o => (await lee(Object.assign({ nombre: 'Prueba', clase: 'Magus' }, o))).fichas[0];
  const niv = F => { const c = R.calc(F.x.p, F.x.estaciones.map((e, i) => Object.assign({ _id: 'e' + i }, e)), null, true); return n => (c.arts[n] != null ? R.artLvl(c.arts[n]) : R.abLvl((c.hab.find(x => x.n === n) || { xp: 0 }).xp)); };
  let F = await una({ virtudes: [{ n: 'Affinity with Ignem', valor: 'Minor' }, { n: 'Puissant Parma Magica' }], artes: { Ig: { v: 14, px: 2 }, Creo: { v: 5 } }, habilidades: [{ n: 'Parma Magica', v: 5, mas: 2, px: 4 }] }), n = niv(F);
  es([n('Ignem'), n('Creo'), n('Parma Mágica'), F.x.p.artes.Ignem, F.cuadra], [14, 5, 5, 72, true], 'la Afinidad se descuenta y la Maña no se suma');
  es(F.x.p.virtudes.map(x => [x.n, x.obj || '']), [['El Don', ''], ['Afinidad con Arte', 'Ignem'], ['Maña con (Habilidad)', 'Parma Mágica']], 'las Virtudes en inglés, con aquello a lo que se aplican');
  F = await una({ clase: 'Grog', habilidades: [{ n: 'Brawl', v: 3, px: 34 }, { n: 'Stealth', v: 2, px: 15 }, { n: 'Swim', v: 1, px: 5 }] });
  es(F.x.p.hab.map(x => [x.n, x.base]), [['Pelea', 34], ['Sigilo', 15], ['Nadar', 5]], 'los px de la hoja son el total');
  F = await una({ clase: 'Grog', habilidades: [{ n: 'Pelea', v: 3, px: 4 }, { n: 'Sigilo', v: 2, px: 12 }, { n: 'Nadar', v: 1, px: 5 }] });
  es(F.x.p.hab.map(x => x.base), [34, 27, 10], 'los px de la hoja son los sueltos');
  F = await una({ clase: 'Grog', habilidades: [{ n: 'Arma a dos manos', v: 4, pxTotal: 54 }], estaciones: [{ anio: 1219, est: 'Otoño', reparto: [{ r: 'Arma a dos manos', px: 10 }] }] });
  es([F.x.p.hab[0].n, F.x.p.hab[0].base, niv(F)('Arma grande')], ['Arma grande', 44, 4], 'lo ganado en las estaciones no cuenta dos veces');
  F = await una({ hechizos: [{ n: 'Pilum of Fire', nivel: 20 }, { n: 'Bola de llama abismal (CrIg 35)' }, { n: 'Cosa rara', tec: 'Mu', forma: 'Vi', nivel: 5, alc: 'Touch', dur: 'Sun', obj: 'Ind' }] });
  es(F.x.p.hechizos.map(x => [x.n, x.tec, x.forma, x.nivel, x.alc, x.dur, x.obj].join()), ['Pilum de fuego,Creo,Ignem,20,Voz,Momentáneo,Individuo', 'Bola de llama abismal,Creo,Ignem,35,Voz,Momentáneo,Individuo', 'Cosa rara,Muto,Vim,5,Toque,Solar,Individuo'], 'hechizos por su nombre en inglés, por sus Artes o propios');
  F = await una({ virtudes: [{ n: 'Bendición de los Dragones Azules', valor: 'Menor' }] });
  es([F.x.p.virtudes[1].n, F.sinCasar.length], ['Bendición de los Dragones Azules', 1], 'una Virtud propia no se cambia por otra parecida');
  F = await una({ clase: 'Grog', habilidades: [{ n: 'Profession', esp: 'Apothecary (herbs)', v: 3 }, { n: 'Burgundy', esp: 'monasteries', v: 2 }] });
  es([F.x.p.hab.map(x => [x.n, x.cat, x.esp]), F.sinCasar.map(x => x.cand[0].v)], [[['Profesión (Apotecario)', 'Profesiones', 'herbs'], ['Burgundy', 'Otras', 'monasteries']], [{ n: 'Burgundy', cat: 'Conocimientos de área', esp: 'monasteries', base: 15 }]], 'un oficio escrito en la especialidad, y un lugar sin su clase');
  F = await una({ hechizos: [{ n: "Wizard's Boost (Ignem)", tec: 'Muto', forma: 'Vim', nivel: 20 }] });
  es(F.x.p.hechizos.map(x => [x.n, x.nivel, !!x.cat]), [['El impulso del mago (Ignem)', 20, true]], 'los hechizos con un hueco para la Forma');
  let r = await lee('Aquí lo tienes:\n```json\n{"formato":"' + TR.FORMATO_IA + '","personajes":[{"nombre":"Uno","clase":"Grog",},{"nombre":"Dos","cla');
  es([r.fichas.map(x => x.nombre), r.errores.length], [['Uno'], 1], 'una respuesta cortada: lo que llegó entero, y avisa');
  r = await lee('No puedo abrir ese enlace.');
  es([r.fichas.length, r.errores.length], [0, 1], 'una respuesta sin JSON');
});

const SOB = await import('../../js/app/saga/sobrenatural.js');
g('Aprender una Habilidad Sobrenatural (ArM5, su ejemplo)', () => {
  const don = [{ n: 'El Don' }], hab = [{ n: 'Música Encantada', cat: 'Sobrenaturales', base: 30 }, { n: 'Zahorí', cat: 'Sobrenaturales', base: 50 }];
  const m = (pj, n) => { const x = SOB.malusSobre(pj, R.calc(pj, []), n); return x && [!!x.sabe, !!x.don, x.pen]; };
  const bruja = mago({ tipo: 'Compañero', artes: {}, hab: hab, virtudes: don });
  es(m(bruja, 'Empatía Animal'), [false, true, 7], 'Música Encantada 3 y Zahorí 4: −7');
  es(m(mago({ artes: {}, hab: hab, virtudes: don }), 'Empatía Animal'), [false, true, 22], 'introducido en las Artes, a 0: −7 y −15');
  es(m(mago({ hab: [], virtudes: don }), 'Empatía Animal'), [false, true, 23], 'Creo 10, Ignem 8 y Rego 5: la suma de las Artes, 23');
  es(m(bruja, 'Zahorí'), [true, false, 0], 'la que ya sabe sube como las demás');
  es(m(mago({ tipo: 'Grog', artes: {}, hab: [] }), 'Empatía Animal'), [false, false, 0], 'sin El Don no la aprende');
  es(m(bruja, 'Atención'), null, 'una que no es sobrenatural');
  es([4, 5].map(px => SOB.llegaSobre({ don: true, pen: 7 }, px)), [false, true], 'la primera estación pide 5 PX');
});

const LV = await import('../../js/app/saga/labveta.js');
g('Lo que el laboratorio no deja hacer en la estación (Alianzas)', () => {
  const no = (vd, t, txt) => !!LV.vetaLab({ vd: vd }, LV.pideAct(t, txt));
  const F = [{ n: 'Equipamiento Faltante', sel: ['Textos'] }], E_ = [{ n: 'Elemental', sel: ['Extracción de vis'] }], R_ = [{ n: 'Restricción', sel: ['Familiar'] }];
  es(['Laboratorio: aprender de textos', 'Laboratorio: descifrar un texto', 'Traducir textos de laboratorio', 'Laboratorio: inventar un hechizo', 'Estudio: summa'].map(t => no(F, t)), [true, true, true, false, false], 'sin escritorio no se trabaja con textos; los libros sí se estudian');
  es(['Laboratorio: extraer vis', 'Laboratorio: inventar un hechizo', 'Laboratorio: crear un objeto mágico', 'Laboratorio: mejorar el laboratorio'].map(t => no(E_, t)), [false, true, true, false], 'uno Elemental solo hace la suya, y se puede mejorar');
  es([no(R_, 'Laboratorio', 'Vincular un familiar'), no(R_, 'Laboratorio', 'Ritual de Longevidad'), no(R_, 'Laboratorio', '')], [true, false, false], '«Otro trabajo», por lo que se escribe');
  es([no([{ n: 'Angosto', sel: ['Textos'] }], 'Laboratorio: inventar un hechizo'), no([], 'Laboratorio: extraer vis'), no([{ n: 'Elemental' }], 'Laboratorio: extraer vis')], [false, false, false], 'Angosto no impide nada; ni un Elemental sin elegir');
});

const RT = await import('../../js/app/saga/rutinas.js');
g('Requisitos: rutinas que no se combinan y vis que falta', () => {
  es([RT.rutErrores([]).length, RT.rutErrores(['Nocturna', 'Prolongada']).length, RT.rutErrores(['Tempranera', 'Nocturna']).length, RT.rutErrores(['Prolongada', 'Doble prolongada']).length], [0, 0, 1, 1], 'una de cada grupo');
  const antes = S.vis;
  S.vis = { a: { v: { Vim: 2 } }, 'ca-x': { v: { Vim: -1 } } };
  es([R.faltaVis({ Vim: 1 }).length, R.faltaVis({ Vim: 2 }).length, R.faltaVis({ Vim: 2 }, 'ca-x').length], [0, 1, 0], 'lo que ya cobró la estación que se edita sigue contando');
  S.vis = antes;
});
const RV = await import('../../js/app/saga/repartovis.js');
g('Reparto de la vis entre los magos', () => {
  const s = v => Object.values(v).reduce((t, n) => t + n, 0), q = (m, x) => RV.cuotas(m, x, ['a', 'b', 'c']);
  es(q('mitad', { total: 21 }), { alianza: 11, magos: { a: 3, b: 3, c: 3 } }, 'a medias: 21 peones, 11 para la alianza y 3 por mago');
  es(q('derecho', { total: 20, guarda: 8 }), { alianza: 8, magos: { a: 4, b: 4, c: 4 } }, 'derecho a vis: aparta 8 y reparte 12');
  es(q('servicios', { total: 20, pagos: { a: 1, b: 2 } }), { alianza: 0, magos: { a: 3, b: 6, c: 0 } }, 'por servicios: la mitad entre tres, uno o dos pagos');
  es(q('estipendio', { total: 20, est: { b: 2 } }).magos, { a: 0, b: 4, c: 0 }, 'estipendio: dos peones por estación');
  const T = { Creo: 6, Ignem: 4, Vim: 10 }, r = RV.reparte(T, { n: 10, w: { Rego: 6, Vim: 6 } }, [{ id: 'a', n: 5, w: { Ignem: 1 } }, { id: 'b', n: 5, w: {} }]);
  es(r.alianza, { Vim: 10 }, 'la alianza elige primero, del Arte de su Aegis');
  es(r.magos.a, { Ignem: 4, Creo: 1 }, 'el mago de Ignem se lleva la Ignem que hay');
  es(r.magos.b, { Creo: 5 }, 'el que no tiene proyectos deja la Ignem a quien la pide');
  es(s(r.alianza) + s(r.magos.a) + s(r.magos.b), 20, 'no se pierde ni se crea ningún peón');
  es(RV.reparte({ Vim: 4 }, { n: 0, w: {} }, [{ id: 'a', n: 2, w: { Vim: 1 } }, { id: 'b', n: 2, w: { Vim: 5 } }]).magos, { a: { Vim: 2 }, b: { Vim: 2 } }, 'dos que piden lo mismo reciben lo mismo');
  es(s(RV.reparte({ Creo: 3 }, { n: 0, w: {} }, [{ id: 'a', n: 5, w: {} }]).magos.a), 3, 'no da más de lo que hay');
});

const EA = await import('../../js/app/saga/elegiractividad.js');
g('Elegir la actividad: las tarjetas salen también cuando la alianza tiene vis', () => {
  const pj = mago({ vis: { Ignem: 3 } }), A = { maestros: [], reglas: {} };
  S.pj = { prueba: pj }; S.vis = { v1: { anio: 1219, est: 1, tipo: 'Recolección', v: { Creo: 9 } } };
  const nada = new Proxy(A, { get: (o, k) => (k in o ? o[k] : []) });
  const L = EA.gruposActividad({ pjId: 'prueba', base: R.calc(pj, []), mago: true, libros: () => ({ sumas: [], tratL: [], ocupados: [] }), lab: { hay: () => new Proxy({}, { get: () => [] }) }, act: { hay: () => nada }, elige: () => {} });
  const vis = L.map(x => x.querySelector('[data-tipo="Estudio: vis"]')).find(Boolean);
  es([!!vis, /Creo/.test(vis ? vis.textContent : '')], [true, true], 'estudiar vis dice de qué Artes hay bastante');
  S.pj = {}; S.vis = {};
});

const MP = await import('../../js/app/saga/magiapropiadatos.js');
g('Habilidades aceleradas: suben como un Arte', () => {
  const H = L => mago({ hab: L.map(([n, base]) => ({ n, cat: 'Sobrenaturales', base })) }), niv = (L, n) => nivel(R.calc(H(L), []), n);
  es([niv([['Tempestiario', 30]], 'Tempestiario'), niv([['Siḥr', 75]], 'Siḥr'), niv([['Runa: Hagalaz', 45]], 'Runa: Hagalaz')], [7, 11, 9], 'con la tabla de las Artes');
  es([niv([['Abjuración', 105]], 'Abjuración'), niv([['Abjuración', 105], ['Invocación', 5]], 'Abjuración')], [14, 6], 'la Abjuración de los Métodos santos, no');
  es([niv([['Mal de Ojo', 75]], 'Mal de Ojo'), niv([['Magia Rúnica', 30]], 'Magia Rúnica')], [5, 3], 'las demás, como siempre');
});
g('Magia no hermética: totales, factores y penetración', () => {
  const P = id => MP.PODERES.find(p => p.id === id), H = (L, mas) => mago(Object.assign({ hab: L.map(([n, base]) => ({ n, cat: 'Sobrenaturales', base })) }, mas));
  const tira = (id, pj, v0, dado, a, m) => { const x = MP.personaje(pj, R.calc(pj, [])), p = P(id), v = MP.valores(p, v0, x), s = MP.suma(p, v, x, Object.assign({ aura: 0, malus: 0, mod: 0 }, a)), r = MP.resuelve(p, v, x, s, dado ? { v: dado, pifia: false, ceros: 0 } : { v: 0, pifia: true, ceros: 1 }, m); return [s.base, s.fd, r.total, r.sale, r.pen, r.fat]; };
  const tem = H([['Tempestiario', 30], ['Precisión', 15]], { artes: { Auram: 56 }, car: { Comunicación: 1, Fuerza: 0, Percepción: 1 } });
  es(tira('t-invocar', tem, { tam: 6, dur: 9 }, 5), [10, 15, 15, true, null, 0], 'invocar: Com 1 + 7 + Auram 10 ÷ 5; provincial y solar, 15');
  es([tira('t-atacar', tem, { at: 6 }, 1)[0], tira('t-atacar', tem, { at: 12 }, 5)[0], tira('t-atacar', tem, { at: 12 }, 5)[4]], [11, 9, 2], 'atacar: con Precisión, menos el rayo, que tiene que penetrar');
  const sah = H([['Siḥr', 66], ['Penetración', 15]], { car: { Presencia: 3 } });
  es(tira('s-invocar', sah, { pod: 15, q: 2 }, 6), [14, 15, 20, true, 11, 2], 'invocar un yinnī: penetración 5 + Penetración 2 + 4, y dos de Fatiga');
  const dis = H([['Abjuración', 105], ['Ataduras de Protección', 45], ['Penetración', 15]], { car: { Vitalidad: 2 } });
  es([tira('d-abjurar', dis, { ca: true }, 5)[2], tira('d-atar', dis, { ca: true, vis: 9 }, 5)[2]], [46, 54], 'la conexión arcana dobla: en la abjuración también la Penetración, en la atadura no; vis, la mitad de la puntuación como mucho');
  const sor = H([['Mal de Ojo', 75]], { car: { Comunicación: 1 }, virtudes: [{ n: 'Magia Ctónica de las sorginak' }] });
  es([tira('o-ojo', sor, { gra: 12, dur: 3, ret: 6 }, 9)[1], tira('o-ojo', sor, { gra: 6, dur: 0, ret: -12, bla: true }, 1)[0]], [21, 12], 'el Príncipe Verrugoso, 21; la blasfemia, +6');
  const vit = H([['Runa: Hagalaz', 45], ['Runa: Tiwaz', 10]], { car: { Vitalidad: 2 }, virtudes: [{ n: 'Runa dominada', obj: 'Hagalaz' }] });
  es([tira('r-runas', vit, { r1: 'Hagalaz', r2: 'Tiwaz', niv: 15 }, 9), tira('r-runas', vit, { r1: 'Hagalaz', niv: 20 }, 1), tira('r-runas', vit, { r1: 'Hagalaz', niv: 25 }, 1)],
    [[6, 15, 15, true, 0, 0], [11, 20, 12, true, -8, 1], [11, 25, 12, false, null, 1]], 'runas: la más baja; hasta 10 por debajo salen con Fatiga');
  es(tira('r-runas', vit, { r1: 'Hagalaz', niv: 20, nom: -5, des: -5 }, 1)[0], 6, 'Runa dominada: las penalizaciones, a la mitad');
  es([Object.keys(MP.RUNAS).filter(r => !(MP.FORMAS_RUNA[r] || []).length), MP.formasDeRunas(['Mannaz', 'Isa']).map(f => f[0]), MP.formasDeRunas(['Kauno', 'Naudiz'])[1]],
    [[], ['Corpus', 'Mentem', 'Aquam', 'Ignem'], ['Corpus', 'llagas y dolor; moribundos']], 'runas: cada una con sus Formas; con dos, las del objetivo delante y sin repetir');
  es(tira('e-robar', H([['Robo de emociones', 75]], { car: { Presencia: 3 } }), { ras: 3, ver: true }, 0), [8, 12, 0, false, null, 0], 'robar un amor verdadero, 12; una pifia no sale');
  es([MP.tieneMagiaPropia(mago(), R.calc(mago(), [])), MP.tieneMagiaPropia(sor, R.calc(sor, []))], [false, true], 'solo sale a quien tiene un poder');
});
g('Magia no hermética: las tradiciones con Artes propias', () => {
  const P = id => MP.PODERES.find(p => p.id === id), H = (L, mas) => mago(Object.assign({ hab: L.map(([n, base]) => ({ n, cat: 'Sobrenaturales', base })) }, mas));
  const X = pj => MP.personaje(pj, R.calc(pj, [])), hace = (id, pj, v0) => { const x = X(pj), p = P(id), v = MP.valores(p, v0, x), s = MP.suma(p, v, x, { aura: 0, malus: 0, mod: 0 }); return [s.base, s.fd]; };
  const sabe = pj => MP.poderesDe(pj, R.calc(pj, [])).map(p => p.id), suelta = pj => MP.otras(R.calc(pj, [])).map(h => h.n);
  const gru = H([['Dar', 50], ['Forma gruagach: Transformación', 36]]), ama = H([['Vocal: Alala', 21], ['Consonante: Soma', 21]]), goe = H([['Invocar (goético)', 105], ['Dominar (goético)', 91]]);
  es([gru, ama, goe].map(pj => R.calc(pj, []).hab.filter(h => h.cat === 'Sobrenaturales').map(h => nivel(R.calc(pj, []), h.n))), [[4, 8], [6, 6], [14, 13]], 'las Artes, con su tabla, también con los nombres de la ficha');
  es([gru, ama, goe].map(suelta), [[], [], []], 'y no salen además como poder suelto');
  es([sabe(gru), sabe(ama)], [['gr-lanzar'], ['am-canto']], 'cada una lanza lo suyo');
  es(['Magia del olíbano', 'Magia de la mirra', 'Luchar en la tormenta', 'Luchar con Tormentas', 'Invocar (teúrgico)', 'Forma: Salutem', 'Magia Ctónica', 'Mal de Ojo'].map(R.claveTrad), ['magia-olibanum', 'magia-mirra', 'luchar-con-tormentas', 'luchar-con-tormentas', 'elementalista-invocacion', 'salutem', 'magia-ctonica', 'mal-de-ojo'], 'un nombre por Arte');
  const caz = H([['Arte de presa: Vampiros', 75], ['Matar', 75], ['Escudriñar', 50]], { car: { Percepción: 1, Destreza: 2 } });
  es([hace('ca-escudrinar', caz, { que: 3, alc: 1, mor: true }), hace('ca-matar', caz, { dat: 3 }), hace('ca-matar', caz, { dat: 9, mor: true })], [[10, 14], [12, 10], [12, 15]], 'cazador: mortal a la vista, 14; el arma, 25 menos 5 por dato, hasta 5 (15 si es mortal)');
  const sol = H([['Viajes salomónicos', 28]], { car: { Presencia: 1 } });
  es(hace('sa-naranj', sol, { fue: 4, niv: 15, rit: 'r', vis: 9 }), [20, 15], 'naranj: Presencia 1 + 7 + 4, y 4 peones de más: con los 3 del ritual, su puntuación');
});
g('Alcances, Duraciones y Objetivos de los Misterios y otras Virtudes', () => {
  const de = (...v) => RM.misteriosDe(mago({ virtudes: v.map(n => ({ n })) })).map(o => o.k), seg = t => ({ luna: 3, ano: 4 })[t] ?? null;
  es([de(), de('Magia Feérica'), de('Magia Feérica', 'Hechizos Cadentes', 'Perpetuidad'), de('Magia Sensorial'), de('Magia Ctónica')], [[], ['feerica'], ['feerica', 'cadentes', 'perpetuidad'], ['sensorial'], ['ctonica']], 'salen de sus Virtudes');
  es(RM.misteriosDe(mago({ hab: [{ n: 'Magia Feérica', base: 5 }] })).map(o => o.k), ['feerica'], 'o de la Habilidad del Misterio');
  RM.ORIGENES.forEach(o => es((e => !!e && de(e.n).includes(o.k))(C.vdEntry({ en: o.vd[0] }, 'virtud')), true, 'la Virtud «' + o.n + '» está en el compendio'));
  const m = (k, t) => RM.magMisterio(k, t, seg);
  es([m('alc', 'Camino'), m('obj', 'Linaje'), m('dur', 'Año + 1'), m('dur', 'Un año y un día'), m('dur', 'Hasta que [toque el hierro]'), m('dur', 'Hasta que no [hable]'), m('dur', 'Mientras esté despierto')], [2, 3, 4, 4, 4, 2, 1], 'las magnitudes, también escritas a mano');
  es([m('dur', 'Acuerdo + Luna'), m('dur', 'Si [alguien la toca] + Año'), m('dur', 'Acuerdo'), m('dur', 'Sol'), m('alc', 'Voz')], [6, 8, null, null, null], 'con segunda Duración, las dos; las comunes no son suyas');
  es(IN.spellDiseno({ n: 'x', base: 4, alc: 'Camino', dur: 'Hasta que [amanezca]', obj: 'Línea de Sangre', cat: '-' }).nivel, 45, 'el nivel en la ficha: base 4 y 9 magnitudes');
  es(IN.spellDiseno(IN.hechCat().byKey.get('la-fragancia-del-depredador')[0]).nivel, 20, 'en el catálogo, «+2 Olor» es su Objetivo, no complejidad');
  const bj = mago({ virtudes: [{ n: 'Magia Sensorial' }], hab: [{ n: 'Teoría Mágica', base: 75 }, { n: 'Bestia Interior', base: 30 }] }), lt = obj => R.labTotal(bj, R.calc(bj, []), 'Creo', 'Ignem', { inventar: true, hz: { obj } }).total;
  es(lt('Olor') - lt('Grupo'), 3, 'la Magia Sensorial suma la Bestia Interior al inventar');
});

const BA = await import('../../js/app/saga/bestiarioasist.js'), BI = await import('../../js/app/saga/bestiarioinfernal.js');
g('Bestiario: los magi, en «Magos»', () => {
  const donde = n => BA.indiceBestiario().filter(x => x.n.startsWith(n)).map(x => x.k);
  es([donde('Releganta'), donde('Nicolai'), donde('Malachi')], [['magos'], ['mundano'], ['infernal']], 'Releganta es maga; los demás personajes infernales siguen en su reino');
  const rel = BA.borradorPersona(BI.INFERNAL.find(e => e.id === 'rpi-releganta'));
  es([rel.tipo, rel.casa, rel.artes.Perdo > 0, rel.hechizos.length], ['Magus', 'Flambeau', true, 7], 'se añade como maga de Flambeau, con sus Artes y hechizos');
  es(rel.virtudes.filter(v => v.casaGratis).map(v => v.n + ' ' + (v.obj || '')), ['Maña con Arte Perdo'], 'su Maña con Perdo es la gratuita de la Casa');
});

const CEQ = await import('../../js/app/saga/equipo.js'), CVD = await import('../../js/app/saga/criaturavd.js'), BF = await import('../../js/app/saga/bestiariofeerico.js');
g('Criaturas: el combate, en «Combate y equipo»', () => {
  const pj = x => Object.assign({ tipo: 'Criatura', car: { Fuerza: 5, Vitalidad: 1, Destreza: 2, Rapidez: 3 }, criatura: { aguante: 4, habilidades: [{ n: 'Pelea', v: 5 }, { n: 'Arma arrojadiza', v: 3 }],
    ataques: [{ n: 'Esquivar', ini: 3, ata: 'n/a', def: 9, dan: 'n/a' }, { n: 'Mordisco', ini: 2, ata: 11, def: 9, dan: 0 }, { n: 'Arrojar rocas', ini: 1, ata: 6, def: '–1', dan: 8 }] } }, x);
  const de = (x, i) => { const cb = CEQ.combate(pj(x)), m = i == null ? cb.mano : cb.armas[i]; return [m.w.t, m.ini, m.ata, m.def, m.dan, m.hab, cb.soak]; };
  es(de(), ['Mordisco', 2, 11, 9, 0, 5, 4], 'sus cifras son totales: no se les suman las Características ni la Habilidad; en uso, el primero que golpea');
  es([de({ formaArma: 0 }), de({ formaArma: 2 })], [['Esquivar', 3, null, 9, null, 5, 4], ['Arrojar rocas', 1, 6, -1, 8, 3, 4]], 'el que se elige; «n/a» no es una cifra');
  es(de({ equipo: { armas: [{ t: 'Maza', hab: 'Pelea', ini: 1, ata: 3, def: 0, dan: 8 }], armadura: { t: 'x', prot: 2, peso: 0 } } }), ['Maza', 4, 10, 8, 13, 5, 6], 'el arma que lleva se calcula, y la armadura se suma a su Aguante');
  const c = { cualidades: 'Virtudes y Defectos: Duro. Aguante: +4 (pelaje). Combate: Garras: Ini 0, Ataq +3. Orden: Ira. · Heridas: –1 (1–5), –3 (6–10), –5 (11–15), Incapacitado (16–20), Muerto (21+)', equipo: 'Un collar. Armas naturales: Garras.' };
  es(CVD.partesFicha(c.cualidades).ficha.map(x => x[0]), ['Virtudes y Defectos', 'Orden'], 'la Ficha no enseña el combate');
  es(CVD.notasCombate(c).map(x => x[0]), ['Aguante', 'Combate', 'Armas naturales'], 'lo enseña «Combate y equipo», sin las heridas de siempre');
  es(CVD.equipoFicha(c), 'Un collar', 'las armas naturales no son equipo');
  es(BF.FEERICO.filter(e => (e.c.ataques || []).some(a => /^(\(|\+|tamaño|2 [^x])/i.test(a.n))).map(e => e.id), [], 'los nombres de los ataques, bien cortados');
});

g('Ajuste de px a mano: suma o resta sobre los iniciales y las estaciones', () => {
  const pj = mago({ hab: [{ n: 'Escriba', base: 10, aj: 5 }, { n: 'Sigilo', base: 5, aj: -50 }], artesAj: { Creo: -3, Perdo: 7 } }), sin = Object.assign({}, pj, { artesAj: null, hab: pj.hab.map(x => ({ n: x.n, base: x.base })) });
  const L = [est([{ r: 'Escriba', px: 20 }, { r: 'Creo', px: 4 }], 1219, 1)], c = R.calc(pj, L), c0 = R.calc(sin, L), xp = n => c.hab.find(x => x.n === n).xp;
  es([xp('Escriba'), xp('Sigilo')], [35, 0], 'en las Habilidades, y nunca bajo 0');
  es([c.arts.Creo - c0.arts.Creo, c.arts.Perdo - c0.arts.Perdo], [-3, 7], 'en las Artes');
  es(c.total, c0.total, 'no cuenta como ganado en estaciones');
  const hz = [{ n: 'Palpabunt', maestria: 1, maestriaMas: 3, maestriaAj: 2 }, { n: 'Mechero', maestriaAj: -9 }], m = R.calc(mago({ hechizos: hz, informidad: 5, informidadAj: 4 }), [est([{ r: 'Maestría: Palpabunt', px: 5 }, { r: 'Informidad', px: 6 }], 1219, 1)]);
  es([R.domXp(m, hz[0]), R.domLvl(m, hz[0]), R.domXp(m, hz[1])], [15, 2, 0], 'en la Maestría de los hechizos');
  es(m.inf, 15, 'en la Informidad');
});

let bien = 0, mal = 0;
const res = document.getElementById('res');
for (const [n, fn] of casos) {
  grupo = [];
  try { await fn(); } catch (e) { grupo.push([false, 'error: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]]); }
  const ul = document.createElement('ul'), t = document.createElement('h2');
  t.textContent = n;
  grupo.forEach(([ok, x]) => { const li = document.createElement('li'); li.className = ok ? 'bien' : 'mal'; li.textContent = (ok ? '✓ ' : '✗ ') + x; ul.appendChild(li); if (ok) bien++; else mal++; });
  res.append(t, ul);
}
document.getElementById('total').textContent = bien + ' bien, ' + mal + ' fallan';
document.title = (mal ? '✗ ' : '✓ ') + document.title;
