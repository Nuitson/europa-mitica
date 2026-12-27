/* Calculadoras de «Lords of Men», grupo F (suplemento «Armas y armaduras», pp. 136-142): las tablas de armas cuerpo a cuerpo y de proyectil para consultar
   (con filtro por tipo de daño, Habilidad, época y calidad), el arma con calidad, primitiva, embotada o usada «por el otro extremo» (pp. 136-137), el tensado
   de las ballestas (pp. 138-139), el choque de armas (p. 138), la armadura de la tabla ampliada con su yelmo y su surcoat (pp. 140-141) y el diseño complejo
   de armaduras por zonas del cuerpo (p. 142). CALC[id de pestaña] = (tab) => [nodos]. Las cifras salen de data/lom-f.json (las tablas del libro, que hace
   herramientas/lom_f.py). «Lords of Men» (Atlas Games, 2011; © Trident, Inc. d/b/a Atlas Games). */
import { h } from '../base.js';
import { calc, dec, linea, sg } from './tradiciones.js';
import { anotaTirada } from './registrotiradas.js';

const nota = t => h('p', { class: 'fh', text: t });
const arriba = x => Math.ceil(x - 1e-9);

/* ---------- los datos: las tablas del libro, ya montadas */
let DATOS = null;
const datos = () => DATOS || (DATOS = fetch('data/lom-f.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { DATOS = null; throw e; }));
const filasDe = (D, id, cap) => D.sec.find(s => s.id === id).bloques.find(b => b.tabla && b.tabla.t === cap).tabla.filas;
/* una calculadora que necesita las tablas: se pinta cuando llegan */
const conDatos = fn => {
  const c = h('div');
  c.append(nota('Cargando las tablas…'));
  datos().then(D => c.replaceChildren(...[].concat(fn(D)))).catch(() => c.replaceChildren(h('p', { class: 'warn', text: 'No se pudo cargar data/lom-f.json.' })));
  return c;
};
const tarjeta = (titulo, hijos, pie) => h('section', { class: 'cr-card', style: 'margin:10px 0' }, [h('h3', { class: 'm-sub', text: titulo }), ...hijos, pie ? nota(pie) : null]);
/* un número del libro: «–1» es −1, «+2.5» es 2,5, «8*» es 8 y «n/a» es null */
const num = x => { const s = String(x).replace('–', '-').replace(/\*+$/, '').replace(/^\+/, '').trim(); return s === '' || s === 'n/a' ? null : Number(s); };
const ver = x => (x == null ? 'n/a' : String(x).replace('-', '–'));

/* ---------- las armas */
const ERAS = ['Ancient', 'Early', 'High', 'Late'];
const ERA_ES = { All: 'todas', Ancient: 'antigua', Early: 'alta Edad Media', High: 'plena Edad Media', Late: 'baja Edad Media' };
const TIPO_ES = { C: 'Crushing (aplastar)', P: 'Piercing (perforar)', S: 'Slashing (cortar)' };
const HAB_ES = { Brawl: 'Brawl (Pelea)', Single: 'Single Weapon (un arma)', Great: 'Great Weapon (arma grande)', Bow: 'Bow (arco)', Thrown: 'Thrown (arrojadiza)', Crossbow: 'Crossbow (ballesta)' };
const COSTE_ES = { 'Inexp.': 'Inexpensive', 'Std.': 'Standard', 'Exp.': 'Expensive' };
const CAL = [['std', 'Estándar'], ['shoddy', 'Shoddy (mala calidad)'], ['sup', 'Superior'], ['exc', 'Excellent (excelente)']];

/* la fila de una tabla de armas, con nombres: melee = [Item, Ability, Init, Atk, Dfn, Dam, Str, Load, Cost, Avail, Types, Damage Levels, Notes] y
   proyectil = [Item, Ability, Init, Atk, Dfn, Dam, Range, Str, Load, Cost, Avail, Types, Damage Levels, Notes] */
function armaDe(f, proy) {
  const o = proy ? 1 : 0;
  return { nom: f[0].replace(/\*+$/, ''), hab: f[1], ini: num(f[2]), atk: num(f[3]), dfn: num(f[4]), dam: num(f[5]), alc: proy ? f[6] : '', fue: num(f[6 + o]), car: num(f[7 + o]),
    cos: f[8 + o], disp: f[9 + o], tipos: f[10 + o], niv: f[11 + o], nota: f[12 + o], proy, escudo: /^Shield/.test(f[0]), cruda: f };
}
const armasDe = D => [...filasDe(D, 'f-cuerpo', 'Melee Weapon Table').map(f => armaDe(f, false)), ...filasDe(D, 'f-proyectil', 'Missile Weapon Table').map(f => armaDe(f, true))];

/* el arma con calidad (p. 136: «Quality of Arms and Armor»), primitiva y embotada (p. 136) y usada por el otro extremo (pp. 136-137):
   o = { cal, bono, prim, emb, otro }; devuelve las cifras y una frase por cada cambio */
function ajusta(a, o) {
  const r = { atk: a.atk, dfn: a.dfn, dam: a.dam, notas: [] };
  const bono = o.cal === 'sup' ? 1 : o.cal === 'exc' ? Math.max(2, o.bono) : 0;
  if (o.cal === 'shoddy') r.notas.push('Shoddy: sus cifras no cambian, pero se destruye al fallar una sola tirada de estrés (pp. 136, 138).');
  if (bono) {
    if (a.escudo) { if (r.dfn != null) { r.dfn += bono; r.notas.push('Calidad ' + (o.cal === 'sup' ? 'superior' : 'excelente') + ': ' + sg(bono) + ' a la Defensa del escudo.'); } }
    else if (o.cal === 'sup') { if (r.atk != null) { r.atk += 1; r.notas.push('Superior: +1 al Ataque.'); } }
    else { if (r.atk != null) r.atk += bono; if (r.dfn != null) r.dfn += bono; r.notas.push('Excellent: ' + sg(bono) + ' al Ataque y a la Defensa (el libro da +2, +3 o más; ver City & Guild, p. 69).'); }
  }
  if (o.prim && r.dam != null) {
    const d = Math.min(r.dam, Math.max(r.dam - 2, 1));
    r.notas.push('Primitiva (piedra): −2 al Daño, con un mínimo de +1' + (d === r.dam ? ' (aquí no cambia: ya está en +1 o menos).' : '.'));
    r.dam = d;
  }
  if (o.emb) {
    if (r.dam != null && /[PS]/.test(a.tipos)) { r.dam -= 3; r.notas.push('Embotada: −3 al Daño (puede quedar por debajo de cero).'); }
    else r.notas.push('Embotada: el libro solo habla de armas cortantes (S) o punzantes (P); esta no las tiene, así que no cambia.');
  }
  if (o.otro) {
    if (/,/.test(a.tipos) && r.atk != null) { r.atk -= 1; r.notas.push('Por el otro extremo (opción): −1 al Ataque por la incomodidad; hace el otro tipo de daño: ' + (TIPO_ES[a.tipos.split(',').pop().trim()] || a.tipos) + '.'); }
    else r.notas.push('Por el otro extremo: esta arma no hace dos tipos de daño, así que no se aplica.');
  }
  return r;
}

/* los controles de calidad, primitiva, embotada y otro extremo, que comparten la consulta y la calculadora */
function controlesCalidad(alCambiar, conOtro) {
  const cal = h('select', { 'aria-label': 'Calidad' }, CAL.map(x => h('option', { value: x[0] }, x[1])));
  const bono = h('input', { type: 'number', value: '2', min: '2', style: 'width:4em', 'aria-label': 'Bono de la calidad excelente' });
  const prim = h('input', { type: 'checkbox', 'aria-label': 'Primitiva' }), emb = h('input', { type: 'checkbox', 'aria-label': 'Embotada' });
  const otro = conOtro ? h('input', { type: 'checkbox', 'aria-label': 'Por el otro extremo' }) : null;
  [cal, bono, prim, emb, otro].forEach(e => { if (e) { e.addEventListener('input', alCambiar); e.addEventListener('change', alCambiar); } });
  const lb = (t, e) => h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [t, e]);
  return { els: [lb('Calidad', cal), lb('Bono si es excelente', bono), lb('Primitiva (de piedra)', prim), lb('Embotada (de torneo)', emb), otro ? lb('Usada por el otro extremo', otro) : null].filter(Boolean),
    val: () => ({ cal: cal.value, bono: Number(bono.value) || 2, prim: prim.checked, emb: emb.checked, otro: !!(otro && otro.checked) }) };
}

/* la tabla de armas para consultar: filtros por nombre, tipo de daño, Habilidad y época, y las cifras con la calidad elegida */
function consulta(titulo, armas, proy, pie) {
  const cuerpo = h('tbody'), cuenta = h('p', { class: 'fh' });
  const buscar = h('input', { type: 'search', placeholder: 'Nombre del arma', style: 'width:11em', 'aria-label': 'Buscar por nombre' });
  const tipo = h('select', { 'aria-label': 'Tipo de daño' }, [['', 'Cualquier tipo de daño'], ['C', TIPO_ES.C], ['P', TIPO_ES.P], ['S', TIPO_ES.S]].map(x => h('option', { value: x[0] }, x[1])));
  const habs = [...new Set(armas.map(a => a.hab))];
  const hab = h('select', { 'aria-label': 'Habilidad' }, [h('option', { value: '' }, 'Cualquier Habilidad'), ...habs.map(x => h('option', { value: x }, HAB_ES[x]))]);
  const era = h('select', { 'aria-label': 'Época' }, [h('option', { value: '' }, 'Cualquier época'), h('option', { value: '0' }, 'En uso en la época antigua (hasta c. 480)'),
    h('option', { value: '1' }, 'En uso en la alta Edad Media (siglos VI a X)'), h('option', { value: '2' }, 'En uso en la plena Edad Media (siglos XI a XIII)'),
    h('option', { value: '3' }, 'En uso en la baja Edad Media (desde el siglo XIV)')]);
  const Q = controlesCalidad(pinta, true);
  [buscar, tipo, hab, era].forEach(e => { e.addEventListener('input', pinta); e.addEventListener('change', pinta); });
  const cab = ['Arma', 'Habilidad', 'Ini', 'Atq', 'Def', 'Daño', ...(proy ? ['Alcance'] : []), 'Fue', 'Carga', 'Coste', 'Época', 'Tipos', 'Niv. de daño', 'Notas'];
  const cel = (b, n) => (n == null || n === b ? ver(b) : ver(n) + ' (' + ver(b) + ')');
  function pinta() {
    const q = buscar.value.trim().toLowerCase(), o = Q.val();
    const L = armas.filter(a => (!q || a.nom.toLowerCase().includes(q)) && (!tipo.value || a.tipos.split(',').some(t => t.trim() === tipo.value))
      && (!hab.value || a.hab === hab.value) && (era.value === '' || a.disp === 'All' || ERAS.indexOf(a.disp) <= Number(era.value)));
    cuerpo.replaceChildren(...L.map(a => {
      const r = ajusta(a, o);
      return h('tr', null, [h('th', { scope: 'row', text: a.nom }), h('td', { text: a.hab }), h('td', { text: ver(a.ini) }), h('td', { text: cel(a.atk, r.atk) }),
        h('td', { text: cel(a.dfn, r.dfn) }), h('td', { text: cel(a.dam, r.dam) }), ...(proy ? [h('td', { text: a.alc })] : []), h('td', { text: ver(a.fue) }), h('td', { text: ver(a.car) }),
        h('td', { text: COSTE_ES[a.cos] || a.cos }), h('td', { text: a.disp }), h('td', { text: a.tipos }), h('td', { text: a.niv }), h('td', { text: a.nota })]);
    }));
    cuenta.textContent = L.length + ' de ' + armas.length + ' armas.' + (o.cal !== 'std' || o.prim || o.emb || o.otro ? ' Las cifras entre paréntesis son las del libro.' : '');
  }
  const tb = h('div', { class: 'tw', style: 'margin:8px 0' }, h('table', { class: 'mini' }, [h('thead', null, h('tr', null, cab.map(x => h('th', { scope: 'col', text: x })))), cuerpo]));
  const c = tarjeta(titulo, [h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [buscar, tipo, hab, era]),
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, Q.els), cuenta, tb], pie);
  pinta();
  return c;
}

const PIE_CONSULTA = 'Las columnas son las de la tabla del libro (Ini, Atq y Def son los modificadores de Iniciativa, Ataque y Defensa; Fue, la Fuerza mínima; Carga, la Carga; Tipos: C aplastar, P perforar, S cortar). '
  + 'El filtro de época enseña las armas cuya columna Avail (la época en que se generalizaron: All es en todas) no es posterior a la elegida; no mira si luego dejaron de usarse. '
  + 'La calidad (Superior +1 al Ataque; Excellent, su bono al Ataque y la Defensa; los escudos, a la Defensa) y la condición de primitiva (−2 al Daño, mínimo +1), embotada (−3 al Daño, solo armas P o S) '
  + 'o usada por el otro extremo (−1 al Ataque, opción de la p. 137) cambian las cifras que se ven. Texto original en la pestaña.';

/* ---------- el choque de armas (p. 138) */
const d10 = () => 1 + Math.floor(Math.random() * 10);
function quienRompe() {
  const ent = {};
  const salida = h('div', { 'aria-live': 'polite' });
  const num_ = (k, l) => { const e = h('input', { type: 'number', value: '0', style: 'width:4.5em', 'aria-label': l }); ent[k] = e; return h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, [l, e]); };
  const campos = [num_('fa', 'Fuerza del atacante'), num_('ha', 'Habilidad con su arma (atacante)'), num_('fd', 'Fuerza del defensor'), num_('hd', 'Habilidad con su arma (defensor)'),
    num_('at', 'Total de Ataque'), num_('df', 'Total de Defensa')];
  const tirar = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
    const v = k => Number(ent[k].value) || 0;
    const a = d10(), d = d10(), ta = v('fa') + v('ha') + a, td = v('fd') + v('hd') + d;
    anotaTirada({ n: 'Rotura: atacante', tipo: 'simple', dados: [a], total: ta });
    anotaTirada({ n: 'Rotura: defensor', tipo: 'simple', dados: [d], total: td });
    const L = [];
    if (v('at') !== v('df')) L.push(nota('Los totales de Ataque (' + v('at') + ') y Defensa (' + v('df') + ') no son iguales: no hay que comprobar la rotura (solo cuando son exactamente iguales, p. 138).'));
    L.push(linea('Atacante:', 'Fuerza ' + v('fa') + ' + Habilidad ' + v('ha') + ' + dado simple ' + a + ' = ' + ta + '.'), linea('Defensor:', 'Fuerza ' + v('fd') + ' + Habilidad ' + v('hd') + ' + dado simple ' + d + ' = ' + td + '.'));
    L.push(ta < td ? linea('Tira la rotura:', 'el atacante (obtuvo menos).') : td < ta ? linea('Tira la rotura:', 'el defensor (obtuvo menos); puede elegir tirar por su arma o por su escudo.')
      : nota('Empate: el libro no dice qué pasa si los dos totales son iguales.'));
    salida.replaceChildren(...L);
  } }, 'Tirar los dados simples');
  return tarjeta('Choque de armas: quién tira la rotura', [h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, campos), h('div', { class: 'actions' }, tirar), salida],
    'Regla opcional de la p. 138: se comprueba la rotura cuando el Ataque total del atacante es exactamente igual que el Total de Defensa del defensor (en ArM5 es un fallo). Cada uno tira Fuerza + Habilidad con su arma + un dado simple (1 a 10) y el que saca menos tira la rotura.');
}

/* ---------- la armadura de la tabla ampliada (pp. 140-141) */
const PRENDAS = [['0', 'Cuirass/Jerkin (peto con espaldar, o jubón sin mangas)'], ['1', 'Haubergeon (túnica acorazada de mangas cortas: torso y hombros)'],
  ['2', 'Hauberk (cota larga hasta la rodilla, con mangas)'], ['3', 'Full (completa: los cuatro miembros, el torso y las ingles)']];
const NOTA_MATERIAL = { Mail: 'Mail: las camisas y cotas de malla ya existen en la época antigua; la malla completa es un invento de la alta Edad Media (p. 141).',
  Plate: 'Plate: los griegos y romanos antiguos tenían petos y grebas de placas, pero hacia la alta Edad Media el arnés de placas entero cayó en desuso; la armadura completa de la tabla es gótica de la baja Edad Media (hacia 1400) (p. 141).',
  'Plate and Mail': 'Plate and Mail: algún peto sobre la malla reaparece hacia 1200, pero no es común hasta hacia 1300; las jambas de placas, hacia 1320; la armadura completa de placas, hacia 1360 (p. 141).' };

function armadura(D) {
  const C = filasDe(D, 'f-tabla-armaduras', 'Body Armors'), S = filasDe(D, 'f-tabla-armaduras', 'Surcoats and Greaves'), Y = filasDe(D, 'f-tabla-armaduras', 'Helmets');
  const sur = [['', 'Ninguno'], ...S.slice(0, 2).map((f, i) => ['s' + i, f[0] + ' (' + f[1] + ' Prot, ' + dec(num(f[2])) + ' Carga)'])];
  const greb = [['', 'Ninguna'], ...S.slice(2).map((f, i) => ['g' + (i + 2), f[0].replace(/\*$/, '') + ' (' + f[1] + ' Prot, ' + dec(num(f[2])) + ' Carga)'])];
  const yel = [['', 'Sin yelmo'], ...Y.map((f, i) => ['y' + i, f[0] + ' (Prot ' + f[1] + ', Carga ' + dec(num(f[2])) + ', Percepción ' + f[3].replace('–', '−') + ')'])];
  return calc('Armadura de la tabla ampliada: Protección y Carga', [
    { k: 'm', l: 'Material', op: C.map((f, i) => [String(i), f[0]]), v: '5' }, { k: 'p', l: 'Prenda', op: PRENDAS, v: '2' },
    { k: 'q', l: 'Calidad del cuerpo de armadura', op: CAL.map(x => [x[0], x[1].replace('Superior', 'Superior (+1 a la Protección)')]) }, { k: 'b', l: 'Bono si es excelente', v: 2, min: 2 },
    { k: 's', l: 'Surcoat', op: sur }, { k: 'g', l: 'Grebas o jambas (no con armadura Full)', op: greb }, { k: 'y', l: 'Yelmo', op: yel, v: 'y2' }], v => {
    const f = C[Number(v.m)], i = Number(v.p), P = num(f[1 + 2 * i]), Ld = num(f[2 + 2 * i]);
    if (P == null) return { base: null, lineas: [nota('Esa combinación (' + f[0] + ', ' + PRENDAS[i][1].split(' (')[0] + ') es «n/a» en la tabla: no se puede hacer una prenda con mangas de un material rígido (boiled leather o plate), p. 141.')] };
    const full = i === 3, q = v.q === 'sup' ? 1 : v.q === 'exc' ? Math.max(2, v.b) : 0;
    let prot = P + q, car = Ld;
    const L = [linea('Cuerpo:', f[0] + ', ' + PRENDAS[i][1].split(' (')[0] + ': Protección ' + sg(P) + (q ? ' ' + sg(q) + ' por la calidad' : '') + ', Carga ' + dec(Ld) + '.')];
    const suma = (nom, p, c) => { prot += p; car += c; L.push(linea(nom + ':', 'Protección ' + sg(p) + ', Carga ' + dec(c) + '.')); };
    if (v.s) { const s = S[Number(v.s.slice(1))]; suma(s[0], num(s[1]), num(s[2])); }
    if (v.g) {
      const g = S[Number(v.g.slice(1))];
      if (full) L.push(nota('Con la armadura Full las grebas y jambas ya están incluidas: no se suman otra vez (p. 140).'));
      else suma(g[0].replace(/\*$/, ''), num(g[1]), num(g[2]));
    }
    let pen = 0;
    if (v.y) { const y = Y[Number(v.y.slice(1))]; pen = num(y[3]); suma(y[0], num(y[1]), num(y[2])); }
    L.push(linea('PROTECCIÓN total:', String(arriba(prot)) + (prot !== arriba(prot) ? ' (la suma da ' + dec(prot) + ' y se redondea hacia arriba).' : '.')),
      linea('CARGA total:', String(arriba(car)) + (car !== arriba(car) ? ' (la suma da ' + dec(car) + ' y se redondea hacia arriba).' : '.')));
    if (v.y) L.push(linea('Penalización de Percepción del yelmo:', pen ? sg(pen) : 'ninguna'));
    else L.push(linea('Sin yelmo:', 'un dado de pifia extra en las tiradas de Defensa cuerpo a cuerpo y de Evasión (opción de la p. 141).'));
    if (v.y === 'y4') L.push(nota('El bascinet solo existe en la baja Edad Media (p. 140).'));
    if (v.q === 'shoddy') L.push(nota('Shoddy: la armadura se destruye al fallar una sola tirada de estrés (p. 136).'));
    if (v.q === 'sup') L.push(nota('Una superior no cambia el yelmo salvo contra ataques a la cabeza (un yelmo superior da su +1 solo contra la cabeza, p. 136): aquí el +1 va en el cuerpo.'));
    if (NOTA_MATERIAL[f[0]]) L.push(nota(NOTA_MATERIAL[f[0]]));
    return { base: null, lineas: L };
  }, 'Regla de la p. 140: se suman la Protección y la Carga de la armadura, del yelmo y del surcoat (y de las grebas), se conservan las fracciones hasta el final y entonces se redondea hacia arriba. '
    + 'Las armaduras de tela o cuero se llaman Padded o Boiled Leather; el glosario de la pestaña explica cada prenda.');
}

/* ---------- el diseño complejo de armaduras (p. 142) */
const ZONAS = ['Torso', 'Hips and Thighs', 'Shins', 'Upper Arms', 'Forearms'];
const ZONAS_ES = ['Torso', 'Caderas y muslos', 'Espinillas', 'Parte alta de los brazos', 'Antebrazos'];
function diseno(D) {
  const T = filasDe(D, 'f-compleja', 'Complex Armor Design Table');
  const capas = [0, 1, 2, 3].map(k => ({
    mat: h('select', { 'aria-label': 'Material de la capa ' + (k + 1) }, [h('option', { value: '' }, '— sin capa —'), ...T.map((f, i) => h('option', { value: String(i) }, f[0]))]),
    z: ZONAS.map((z, j) => h('input', { type: 'checkbox', 'aria-label': 'Capa ' + (k + 1) + ': ' + ZONAS_ES[j] }))
  }));
  const salida = h('div', { 'aria-live': 'polite' });
  function pinta() {
    let P = 0, C = 0;
    const L = [];
    capas.forEach((c, k) => {
      if (c.mat.value === '') return;
      const f = T[Number(c.mat.value)], zs = c.z.map((e, j) => (e.checked ? j : -1)).filter(j => j >= 0);
      const p = zs.reduce((s, j) => s + num(f[1 + j]), 0), fc = num(f[6]), ca = p * fc;
      P += p; C += ca;
      L.push(linea('Capa ' + (k + 1) + ' (' + f[0] + '):', zs.length ? zs.map(j => ZONAS_ES[j] + ' ' + dec(num(f[1 + j]))).join(' + ') + ' = Protección ' + dec(p) + '; Carga ' + dec(p) + ' × ' + dec(fc) + ' = ' + dec(ca) + '.'
        : 'no cubre ninguna zona: no suma nada.'));
    });
    if (!L.length) { salida.replaceChildren(nota('Elige al menos un material y las zonas del cuerpo que cubre.')); return; }
    L.push(linea('PROTECCIÓN total:', String(arriba(P)) + (P !== arriba(P) ? ' (la suma da ' + dec(P) + ' y se redondea hacia arriba).' : '.')),
      linea('CARGA total:', String(arriba(C)) + (C !== arriba(C) ? ' (la suma da ' + dec(C) + ' y se redondea hacia arriba).' : '.')));
    salida.replaceChildren(...L);
  }
  capas.forEach(c => [c.mat, ...c.z].forEach(e => { e.addEventListener('input', pinta); e.addEventListener('change', pinta); }));
  const tb = h('div', { class: 'tw', style: 'margin:8px 0' }, h('table', { class: 'mini' }, [
    h('thead', null, h('tr', null, [h('th', { scope: 'col', text: 'Capa' }), h('th', { scope: 'col', text: 'Material' }), ...ZONAS_ES.map(z => h('th', { scope: 'col', text: z }))])),
    h('tbody', null, capas.map((c, k) => h('tr', null, [h('th', { scope: 'row', text: String(k + 1) }), h('td', null, c.mat), ...c.z.map(e => h('td', null, e))])))]));
  const c = tarjeta('Diseño complejo de armaduras por zonas del cuerpo', [nota('Para cada material (una capa), marca las zonas del cuerpo que cubre.'), tb, salida],
    'Regla opcional de la p. 142: para cada material se suman los valores de Protección de las zonas que cubre; esa suma, multiplicada por el Load Factor del material (sin redondear), es su Carga; '
    + 'por último se suman la Protección y la Carga de todos los materiales y se redondea hacia arriba. Estas reglas no cubren la armadura completa de placas del siglo XV (p. 141).');
  pinta();
  return c;
}

/* ---------- el tensado de las ballestas (pp. 138-139) */
const METODOS = [['gancho', 'Crossbow, con gancho de cinturón (el método habitual): 3 asaltos'], ['mano', 'Crossbow, a mano (Fuerza +3 o más): 1 asalto'],
  ['cabra', 'Crossbow, con pie de cabra (goat’s foot; solo en la baja Edad Media): 2 asaltos'], ['torno', 'Arbalest, con torno (windlass): 4 asaltos'],
  ['polea', 'Arbalest, con poleas (block-and-tackle): (6 − Fuerza) asaltos'], ['cranequin', 'Arbalest, heavy, con cranequín (cranequin): 6 asaltos']];
const ARMA_DE_METODO = { gancho: 'Crossbow', mano: 'Crossbow', cabra: 'Crossbow', torno: 'Arbalest', polea: 'Arbalest', cranequin: 'Arbalest, heavy' };
function tensado(D) {
  const M = filasDe(D, 'f-proyectil', 'Missile Weapon Table');
  return calc('Tensar una ballesta: asaltos del Extended Action', [{ k: 'm', l: 'Arma y método', op: METODOS }, { k: 'f', l: 'Fuerza del ballestero', v: 0 }], v => {
    const a = armaDe(M.find(f => f[0] === ARMA_DE_METODO[v.m]), true);
    let r;
    if (v.m === 'gancho') r = 3; else if (v.m === 'cabra') r = 2; else if (v.m === 'torno') r = 4; else if (v.m === 'cranequin') r = 6;
    else if (v.m === 'mano') r = v.f >= 3 ? 1 : null; else r = 6 - v.f;
    const L = [];
    if (r == null) L.push(nota('Con Fuerza ' + sg(v.f) + ' no puede tensarla a mano: hace falta Fuerza +3 o más (p. 139).'));
    else {
      L.push(linea('Asaltos de Extended Action:', String(r) + (v.m === 'polea' ? ' (6 − Fuerza ' + sg(v.f) + ')' : '') + '.'));
      if (v.m === 'polea' && r < 1) L.push(nota('El libro no fija un mínimo para este caso.'));
      if (v.m === 'torno' || v.m === 'polea' || v.m === 'cranequin') L.push(nota('Si se interrumpe el tensado, puede reanudarse más tarde por donde se dejó (p. 139).'));
    }
    L.push(linea(a.nom + ':', 'Iniciativa ' + sg(a.ini) + ', Ataque ' + sg(a.atk) + ', Defensa ' + sg(a.dfn) + ', Daño ' + sg(a.dam) + ' (la tabla lo marca con asterisco: no se suma la Fuerza del tirador, p. 138), alcance ' + a.alc + ' pasos, Fuerza mínima '
      + sg(a.fue) + ', Carga ' + a.car + ', época: ' + a.disp + '.'),
      nota('Las ballestas son fáciles de usar: no llevan los tres dados de pifia extra por usar la Habilidad sin entrenar (p. 138). Con la opción Ready Missiles, disparar una ballesta cargada es una acción rápida.'));
    return { base: null, lineas: L };
  }, 'Reglas de las pp. 138-139, que sustituyen a las de «Covenants», p. 18. Tensar una ballesta es un Extended Action (un asalto por ronda de la acción).');
}

/* ---------- las calculadoras de cada pestaña */
const CALC = {
  'f-reglas': () => [conDatos(D => {
    const armas = armasDe(D), sel = h('select', { 'aria-label': 'Arma' }, [h('optgroup', { label: 'Cuerpo a cuerpo' }, armas.filter(a => !a.proy).map(a => h('option', { value: a.nom }, a.nom))),
      h('optgroup', { label: 'Proyectil' }, armas.filter(a => a.proy).map(a => h('option', { value: a.nom }, a.nom)))]);
    sel.value = 'Sword, Long';
    const salida = h('div', { 'aria-live': 'polite' });
    const Q = controlesCalidad(pinta, true);
    sel.addEventListener('change', pinta);
    function pinta() {
      const a = armas.find(x => x.nom === sel.value), r = ajusta(a, Q.val());
      const L = [linea('Ataque:', a.atk == null ? 'n/a' : sg(r.atk) + (r.atk !== a.atk ? ' (base ' + sg(a.atk) + ')' : '')), linea('Defensa:', a.dfn == null ? 'n/a' : sg(r.dfn) + (r.dfn !== a.dfn ? ' (base ' + sg(a.dfn) + ')' : '')),
        linea('Daño:', a.dam == null ? 'n/a' : sg(r.dam) + (r.dam !== a.dam ? ' (base ' + sg(a.dam) + ')' : '')), linea('Tipo de daño:', a.tipos.split(',').map(t => TIPO_ES[t.trim()] || t).join(', ') + (/,/.test(a.tipos) ? ' (el primero es el modo normal de uso).' : '')),
        linea('Niveles de daño (Clash of Weapons):', a.niv), linea('Habilidad:', HAB_ES[a.hab]), linea('Iniciativa ' + (a.ini == null ? 'n/a' : sg(a.ini)) + ' · Fuerza mínima ' + (a.fue == null ? 'n/a' : sg(a.fue)) + ' · Carga ' + ver(a.car) + ' · Coste:', COSTE_ES[a.cos] || a.cos),
        linea('Época (Avail):', ERA_ES[a.disp] || a.disp)];
      if (a.proy && a.hab === 'Crossbow') L.push(nota('En las ballestas el Daño se usa tal cual, sin sumar la Fuerza (p. 138).'));
      L.push(...r.notas.map(nota));
      salida.replaceChildren(...L);
    }
    const c = tarjeta('Arma con calidad, primitiva, embotada o por el otro extremo', [h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 18px;margin:6px 0' }, [h('label', { class: 'fh', style: 'display:inline-flex;gap:6px;align-items:center' }, ['Arma', sel]), ...Q.els]), salida],
      'Reglas de las pp. 136-137: Superior da +1 al Ataque (a la Defensa, en un escudo); Excellent da +2, +3 o más al Ataque y a la Defensa; Shoddy se destruye al fallar una sola tirada de estrés; las armas de piedra restan 2 al Daño (mínimo +1); '
      + 'las cortantes o punzantes embotadas para torneos restan 3; y, opcionalmente, usar un arma por su «otro extremo» da un −1 al Ataque. El Daño aquí es el modificador del arma (a él se suma la Fuerza, salvo en las ballestas).');
    pinta();
    return c;
  })],
  'f-cuerpo': () => [conDatos(D => consulta('Armas cuerpo a cuerpo: consulta con filtros', armasDe(D).filter(a => !a.proy), false, PIE_CONSULTA))],
  'f-proyectil': () => [conDatos(D => [consulta('Armas de proyectil: consulta con filtros', armasDe(D).filter(a => a.proy), true, PIE_CONSULTA), tensado(D)])],
  'f-clash': () => [quienRompe(), calc('Choque de armas: ¿se rompe el arma?', [{ k: 'h', l: 'Habilidad con el arma (o el escudo)', v: 3, min: 0 }, { k: 'n', l: 'Niveles de daño que le quedan', op: [['1', '1 (lanzas y lanzas de caballería: solo tienen uno)'], ['2', '2 (la mayoría de las armas y los escudos)']], v: '2' },
    { k: 'i', l: 'Arma improvisada (herramienta, cuchillo de cocina…)', chk: true }, { k: 's', l: 'El objeto es Shoddy', chk: true }], v => {
    const ef = v.i ? 15 : 9, n = Number(v.n);
    return { base: v.h, pifia: 0, lineas: [linea('Tirada de rotura:', 'dado de estrés + Habilidad ' + v.h + ' contra Dificultad ' + ef + (v.i ? ' (arma improvisada)' : ' (arma normal)') + '.'),
      nota(v.s ? 'Shoddy: si falla, se destruye de golpe.' : 'Si falla, pierde un nivel de daño; se rompe al perder el último (' + n + (n === 1 ? ' nivel' : ' niveles') + ' de daño).')],
    res: t => (t >= ef ? 'Aguanta: no pierde ningún nivel de daño.' : v.s ? 'Falla: el objeto Shoddy se destruye.' : n <= 1 ? 'Falla: pierde su último nivel de daño y se rompe.' : 'Falla: pierde un nivel de daño (le quedan ' + (n - 1) + ').') };
  }, 'Regla opcional de la p. 138: «Weapon Breakage: stress die + Weapon Ability vs. Ease Factor 9» (15 si es improvisada). Si falla, el objeto pierde un nivel de daño y se rompe al perder el último; la columna Damage Levels de las tablas dice cuántos tiene cada arma. '
    + 'Pulsa «Tirar el dado de estrés» para tirar.')],
  'f-tabla-armaduras': () => [conDatos(D => armadura(D))],
  'f-compleja': () => [conDatos(D => diseno(D))]
};
export { CALC };
