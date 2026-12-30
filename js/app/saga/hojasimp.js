/* Las hojas de registro de «Alianzas» («Ayudas para el Juego», págs. 173–183 del PDF), rellenas con lo que tiene la web y
   abiertas en una pestaña nueva, listas para imprimir: la Ficha de la Alianza (4 hojas), la Biblioteca (3), el Laboratorio de un magus (2), el Registro de la Vis y el Resumen Anual.
   Cada hoja va con los apartados y las columnas de la del libro; lo que la web no guarda queda en blanco, para escribirlo a mano,
   y las tablas llevan filas vacías de sobra. La pestaña no lleva scripts (la web no los permite en línea): el botón
   «Imprimir» lo conecta este módulo. */
import { ARTS } from '../base.js';
import { magnitudDe, permanentes } from './aegis.js';
import { CAT_OF, S, SEASONS, tkey } from './state.js';
import { toast } from './core.js';
import { regioTxt } from './alianzactx.js';
import { ARM_MAGICOS, auraOculta, calendarioAlianza, curSeason, labDe, numv, quedaArm, AURA_TIPOS, sagaSede, sgn, sname, visAnual, visEstTxt } from './rules.js';

/* ---------- the page */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sg = n => (numv(n) > 0 ? '+' : numv(n) < 0 ? '−' : '') + Math.abs(numv(n));
const num = x => { const v = Math.round(numv(x) * 100) / 100; return (v < 0 ? '−' : '') + String(Math.abs(v)).replace('.', ','); };
const CSS = `@page { size: A4; margin: 10mm 11mm; }
* { box-sizing: border-box; }
body { margin: 0; background: #e6dfd0; font: 11pt/1.3 "EB Garamond", Garamond, Georgia, serif; color: #1a120d; }
.barra { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 10px 16px; background: #2b211b; color: #f3ead8; font: 14px/1.3 system-ui, sans-serif; }
.barra button { font: inherit; padding: 7px 16px; border: 0; border-radius: 6px; background: #85200c; color: #fff; cursor: pointer; }
.hoja { display: flex; flex-direction: column; width: 210mm; min-height: 297mm; margin: 14px auto; padding: 10mm 11mm; background: #fff; box-shadow: 0 1px 8px rgba(0,0,0,.3); }
@media print { body { background: #fff; } .barra { display: none; } .hoja { width: auto; min-height: 0; margin: 0; padding: 0; box-shadow: none; break-after: page; } .hoja:last-child { break-after: auto; } }
.cab { display: flex; justify-content: space-between; align-items: baseline; gap: 10mm; margin-bottom: 3mm; border-bottom: 1.5pt solid #85200c; }
.cab h1 { margin: 0; font: 400 22pt/1.15 "Quintessential", "EB Garamond", Georgia, serif; color: #85200c; }
.cab span { font-style: italic; color: #5e4f42; white-space: nowrap; }
.pie { margin-top: auto; padding-top: 3mm; font-size: 7.5pt; color: #5e4f42; text-align: center; }
h2 { margin: 3.5mm 0 1.2mm; font: 600 12pt/1.2 "EB Garamond", Georgia, serif; font-variant: small-caps; letter-spacing: .04em; color: #85200c; }
.kvs { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 8mm; }
.kvs.tres { grid-template-columns: 1fr 1fr 1fr; }
.kv { display: flex; gap: 2mm; align-items: baseline; min-height: 6.2mm; border-bottom: .5pt solid #9b8a6f; }
.kv.ancho { grid-column: 1 / -1; }
.kv > span { font-variant: small-caps; color: #3f3128; white-space: nowrap; }
.kv > b { flex: 1; font-weight: 500; }
table { width: 100%; margin: 0 0 2.5mm; border-collapse: collapse; }
th, td { padding: .7mm 1.5mm; border: .5pt solid #9b8a6f; font-size: 9.5pt; text-align: left; vertical-align: top; }
th { background: #efe7d6; font-weight: 600; font-variant: small-caps; }
th:first-child { color: #85200c; font-size: 10.5pt; }
tr { break-inside: avoid; }
td { height: 6.2mm; }
td.n, th.n { width: 14mm; text-align: center; }
td.m, th.m { width: 24mm; }
td.t, th.t { width: 34mm; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; align-items: start; }
.cols td, .cols th { font-size: 8.5pt; padding: .5mm 1.2mm; }
.cols td { height: 5.2mm; }
.cal { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin-bottom: 2.5mm; }
.cal div { min-height: 21mm; padding: 1.5mm 2mm; border: .5pt solid #9b8a6f; }
.cal b { display: block; font-variant: small-caps; color: #85200c; }
.cal ul { margin: .5mm 0 0; padding-left: 4mm; font-size: 9.5pt; }
.plano { display: flex; align-items: center; justify-content: center; height: 105mm; margin-bottom: 2.5mm; border: .5pt solid #9b8a6f; }
.plano img { width: 100%; height: 100%; object-fit: contain; }
.plano svg { flex: 1 1 0; min-width: 0; height: 100%; }
.plano ol { flex: 0 0 78mm; box-sizing: border-box; max-height: 100%; margin: 0; padding: 0 1mm 0 6mm; columns: 2; column-gap: 6mm; font-size: 7.5pt; line-height: 1.25; }
.nota { margin: 0 0 2mm; font-size: 8.5pt; font-style: italic; color: #5e4f42; }`;
const FUENTES = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
  + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Quintessential&display=swap">';
const sagaN = () => ((window.EM_WEB && window.EM_WEB.saga) || {}).nombre || '';

// a label and its value, on a line to write on
const kv = (l, v, cls) => '<div class="kv' + (cls ? ' ' + cls : '') + '"><span>' + esc(l) + ':</span><b>' + esc(v) + '</b></div>';
/* a table as the book's: the first heading is the section's name; cols: [[name, class]]; rows: [cells] (text); at least «min» rows,
   the rest empty to write on */
function tabla(cols, rows, min) {
  const n = Math.max(rows.length, min || 0), cl = i => (cols[i][1] ? ' class="' + cols[i][1] + '"' : '');
  let s = '<table><thead><tr>' + cols.map((c, i) => '<th' + cl(i) + '>' + esc(c[0]) + '</th>').join('') + '</tr></thead><tbody>';
  for (let i = 0; i < n; i++) s += '<tr>' + cols.map((c, j) => '<td' + cl(j) + '>' + esc(rows[i] ? rows[i][j] : '') + '</td>').join('') + '</tr>';
  return s + '</tbody></table>';
}
const h2 = t => '<h2>' + esc(t) + '</h2>';
// one sheet: its title, «1 de 4», what goes in it (html) and the book's page
const hoja = (tit, de, cuerpo, pag) => '<section class="hoja"><div class="cab"><h1>' + esc(tit) + '</h1>' + (de ? '<span>' + esc(de) + '</span>' : '') + '</div>'
  + cuerpo + '<div class="pie">' + esc(['Hoja de «Alianzas» (Ayudas para el Juego, pág. ' + pag + ')', sagaN() ? 'Saga ' + sagaN() : '', 'Europa Mítica, ' + new Date().toLocaleDateString('es-ES')].filter(Boolean).join(' · ')) + '</div></section>';

/* the tab: opened with the click (later, the browser would block it), and written when the sheets are ready */
function abrir(titulo, hacer) {
  const win = window.open('', '_blank');
  if (!win) { toast('El navegador no ha dejado abrir la pestaña: permite las ventanas emergentes de esta web.'); return; }
  try { win.document.title = titulo; win.document.body.textContent = 'Preparando ' + titulo + '…'; } catch (e) { /* not ours */ }
  Promise.resolve().then(hacer).then(hojas => {
    if (win.closed) return;
    const d = win.document;
    d.open();
    d.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>' + esc(titulo) + '</title>' + FUENTES + '<style>' + CSS + '</style></head><body>'
      + '<div class="barra"><button type="button" id="imp">Imprimir</button><span>' + esc(titulo) + ': ' + hojas.length + (hojas.length === 1 ? ' hoja' : ' hojas') + ' en A4. Lo que la web no guarda queda en blanco para escribirlo a mano.</span></div>'
      + hojas.join('') + '</body></html>');
    d.close();
    d.getElementById('imp').addEventListener('click', () => win.print());
  }).catch(e => {
    if (!win.closed) win.close();
    toast('No se han podido preparar las hojas: ' + (e && e.message || e));
  });
}

/* ---------- Ficha de la Alianza (págs. 173–176) */
// the categories of the Build Points in the sheet, and the names they have in the web's distribution
const PC_CATS = [['Biblioteca', /^(biblioteca|libros)/], ['Textos de Laboratorio', /^textos/], ['Vis', /^(vis|fuentes de vis|reservas de vis)/], ['Objetos Encantados', /^objetos/],
  ['Especialistas', /^especialistas/], ['Laboratorios', /^laboratorios?/], ['Dinero', /^(dinero|riqueza|tesor)/]];
const minus = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ARM_ARMAS = ['Arma', 'Armadura', 'Escudo', 'Munición'];
const armeria = tipos => Object.keys(S.arm || {}).map(id => S.arm[id]).filter(x => x && x.n && quedaArm(x) && tipos.includes(x.tipo || 'Otro')).sort((a, b) => String(a.n).localeCompare(String(b.n), 'es'));

async function hojasFicha() {
  const [{ fichaImprimir }, AH, G] = await Promise.all([import('./alianza.js'), import('./alianzahojas.js'), import('./gobierno.js')]);
  const { f, niv, vt, vtE, pc } = await fichaImprimir();
  const { sagaCov, sagaTrib, tribName } = await import('./covenant.js');
  const c = sagaCov(), [ca, ce] = curSeason(), hab = AH.calcHab(f), vida = AH.nivelVida(f), fin = AH.calcFin(f, hab, vtE);
  const m = f.hab.mods;
  // 1 of 4: the covenant, its Reputations, its Build Points and its Boons and Hooks
  const pcDe = re => pc.filter(x => re.test(minus(x.cat)));
  const usados = new Set();
  const pcRows = PC_CATS.map(([n, re]) => { const L = pcDe(re); L.forEach(x => usados.add(x)); return [n, L.length ? String(L.reduce((t, x) => t + x.pts, 0)) : '', '', L.map(x => x.L.join(', ')).join('; ')]; })
    .concat(pc.filter(x => !usados.has(x)).map(x => [x.cat, String(x.pts), '', x.L.join(', ')]));
  const p1 = '<div class="kvs">' + kv('Nombre de la alianza', c.n) + kv('Tipo de Aura (nivel)', auraOculta(true) ? '' : AURA_TIPOS.find(x => x[0] === sagaSede().tipo)[1] + ' (' + sagaSede().nivel + ')')
    + kv('Narrador', '') + kv('Niveles de la Regio', regioTxt(f.aura.regio))
    + kv('Saga', sagaN()) + kv('Modificador de las Condiciones de Vida de los Magi', sg(vida.magi.mod))
    + kv('Tipo de Saga', '') + kv('Mundanos', 'compañeros ' + sg(vida.comp.mod) + ', grogs ' + sg(vida.grogs.mod))
    + kv('Año de Fundación (año actual)', (f.fundada || '') + ' (' + sname(ca, ce) + ')') + kv('Aegis de la Alianza', f.aegis || '') + kv('Hechizos permanentes', permanentes(f).map(x => x.n + ' (nivel ' + x.nivel + ', ' + magnitudDe(x.nivel) + ' ' + (magnitudDe(x.nivel) === 1 ? 'peón' : 'peones') + ' al año)').join('; '))
    + kv('Estación', f.estacion || '') + kv('Tribunal', tribName(sagaTrib()).replace(/^(el|los) /, '')) + '</div>'
    + h2('Reputaciones') + tabla([['Reputaciones'], ['Valor', 'n'], ['Notas']], f.reputaciones.map(r => (Array.isArray(r) ? [r[0], r[1], r.slice(2).join(' · ')] : [String(r), '', ''])), 4)
    + h2('Puntos de Construcción: ' + niv.tot + ' en total (nivel de poder ' + niv.n[0].toLowerCase() + ')')
    + tabla([['Puntos de Construcción'], ['Iniciales', 'n'], ['Actuales', 'n'], ['Notas']], pcRows, 7)
    + h2('Ventajas y Trabas') + tabla([['Nombre'], ['Tipo', 't'], ['Notas']], vt.map(x => [x.n, x.tipo, x.nota]), 12);
  // 2 of 4: the government and the inhabitants with their loyalty
  const gente = gs => f.hab.personas.filter(p => gs.includes(p.g));
  const grupoN = g => (AH.GRUPOS.find(x => x[0] === g) || ['', ''])[1];
  const notas = p => [p.nac ? 'nacido en ' + p.nac : '', p.llegada ? 'llega en ' + p.llegada : '', p.ocu, p.obj, p.nota].filter(x => String(x || '').trim()).join('; ');
  const forma = G.FORMA[f.gob.forma];
  const p2 = '<div class="kvs">' + kv('Forma de Gobierno', forma ? forma[1] : '') + kv('Condiciones de Vida', sg(m.cv))
    + kv('Puntos de Lealtad Base (debido a los Magi)', sg(hab.base)) + kv('Equipo', sg(m.equipo))
    + kv('Puntos de Lealtad Actuales', sg(hab.puntos)) + kv('Dinero', sg(m.finanzas) + (m.pension ? ' (y pensión, ' + sg(hab.pension) + ')' : ''))
    + kv('Puntuación de Lealtad Predominante', hab.consejo ? sg(hab.pred) : '') + kv('Especialistas', hab.esp.length ? sg(hab.espPts) + ' (' + hab.esp.map(x => x.n + ': ' + x.quien).join(', ') + ')' : '') + '</div>'
    + '<p class="nota">Modificadores Circunstanciales a la Lealtad por las Condiciones de Vida, el Equipo, el Dinero y los Especialistas. Familiaridad: ' + sg(hab.familiaridad) + '.</p>'
    + tabla([['Magi'], ['Lealtad', 'n'], ['Puntos', 'n'], ['Tipo de don', 'm'], ['Notas (Año de nacimiento, títulos, responsabilidades...)']],
      gente(['consejo']).map(p => [p.n, '', String(AH.ptsDe(f, p)), (AH.DONES.find(x => x[0] === (p.don || '')) || AH.DONES[0])[1], notas(p)]), 6)
    + tabla([['Compañeros'], ['Lealtad', 'n'], ['Puntos', 'n'], ['Notas (Año de nacimiento, descripción de su trabajo, habilidades...)']], gente(['companeros']).map(p => [p.n, '', String(AH.ptsDe(f, p)), notas(p)]), 4)
    + tabla([['Especialistas'], ['Lealtad', 'n'], ['Puntos', 'n'], ['Notas (Año de nacimiento, descripción de su trabajo, habilidades...)']],
      gente(['aprendices', 'especialistas', 'artesanos']).map(p => [p.n, '', String(AH.ptsDe(f, p)), [grupoN(p.g), notas(p)].filter(Boolean).join('; ')]), 5)
    + tabla([['Habitantes'], ['Lealtad', 'n'], ['Puntos', 'n'], ['Notas (Año de nacimiento, descripción de su trabajo, habilidades...)']],
      gente(['turba', 'jornaleros', 'sirvientes', 'transportistas', 'dependientes', 'fuentes', 'nodep']).map(p => [p.n, '', String(AH.ptsDe(f, p)), [grupoN(p.g), notas(p)].filter(Boolean).join('; ')]), 8)
    + tabla([['Caballos y Ganado'], ['Puntos', 'n'], ['Notas (Año de nacimiento, cantidad, descripción...)']], gente(['animales']).map(p => [p.n, String(AH.ptsDe(f, p)), notas(p)]), 3);
  // 3 of 4: lands, enchanted and mundane items, weapons and armour
  const armas = [];
  AH.ARMAS.forEach(([k, n, pts]) => pts.forEach((v, i) => { const cant = numv((f.fin.armas[k] || [])[i]); if (v && cant) armas.push([n + ' (' + AH.CALIDAD[i].toLowerCase() + ')', String(v * cant), '', String(cant), v + (v === 1 ? ' punto' : ' puntos') + ' cada uno']); }));
  armeria(ARM_ARMAS).forEach(x => armas.push([x.n, '', '', String(x.cant == null || x.cant === '' ? 1 : x.cant), [x.tipo, x.donde, x.nota].filter(Boolean).join('; ')]));
  const p3 = tabla([['Tierras y Posesiones'], ['Notas (Localización, dimensiones, habitantes...)']], f.tierras.map(r => [r[0], [r[1], r[2] ? 'habitantes: ' + r[2] : '', r[3]].filter(Boolean).join('; ')]), 6)
    + tabla([['Objetos Mágicos'], ['Creador', 'm'], ['Año', 'n'], ['Artes', 'n'], ['Nv.', 'n'], ['A/D/O', 'n'], ['Usos', 'n'], ['Efectos y Descripción']],
      armeria(ARM_MAGICOS).map(x => [x.n, '', '', '', x.nivel ? String(x.nivel) : '', '', '', [x.nota, x.donde && x.donde !== 'En la armería' ? 'Lo lleva ' + x.donde : ''].filter(Boolean).join(' ')]), 10)
    + tabla([['Objetos Mundanos'], ['Notas (Cantidad, descripción...)']], armeria(['Equipo', 'Otro']).map(x => [x.n, [numv(x.cant) > 1 ? x.cant + ' unidades' : '', x.donde, x.nota].filter(Boolean).join('; ')]), 8)
    + tabla([['Armas y Armaduras'], ['Puntos', 'n'], ['Coste', 'n'], ['Cantidad', 'n'], ['Notas']], armas, 8);
  // 4 of 4: the calendar and the money
  const cal = calendarioAlianza(), orden = [3, 4, 1, 2];   // the sheet starts in Autumn
  const p4 = h2('Calendario') + '<div class="cal">' + orden.map(e => '<div><b>' + esc(SEASONS[e - 1]) + '</b><ul>' + cal[e - 1].map(t => '<li>' + esc(t) + '</li>').join('') + '</ul></div>').join('') + '</div>'
    + tabla([['Fuentes de ingresos'], ['Tipo', 'm'], ['Ingresos', 'n'], ['Notas (Descripción...)']], f.fin.fuentes.map(x => [x.n, [x.tipo, x.clase].filter(Boolean).join(', '), num(x.libras), x.det || '']), 3)
    + '<div class="cols"><div>' + tabla([['Gastos Anuales'], ['Gastos', 'n'], ['Notas']], fin.gastos.map(g => [g[0], num(g[3]), g[1]]), 0) + '</div><div>'
    + tabla([['Resumen de reglas'], ['(Límite al Ahorro de Costes)']], RESUMEN_GASTOS, 0)
    + tabla([['Ahorro de Costes'], ['Resumen']], RESUMEN_AHORRO, 0) + '</div></div>'
    + tabla([['Ahorro de Costes'], ['Cantidad', 'n'], ['Ahorro', 'n'], ['Notas']], fin.ahorro.map(a => [a[0], '', num(a[2]), a[1]]), 2)
    + h2('Riqueza') + '<div class="kvs">' + kv('Puntos de Habitantes', String(hab.ph)) + kv('Ingresos Totales', num(fin.ingresos) + ' libras')
    + kv('Puntos de Laboratorios', num(fin.plab)) + kv('Gastos (Antes del Ahorro de Costes)', num(fin.bruto) + ' libras')
    + kv('Puntos de Armas y Armaduras', num(fin.parmas)) + kv('Ahorro de Costes', num(fin.ahorrado) + ' libras')
    + kv('Balance', num(fin.balance) + ' libras al año') + kv('Gasto Final', num(fin.total) + ' libras') + '</div>';
  return [hoja('Ficha de la Alianza', '1 de 4', p1, 173), hoja('Ficha de la Alianza', '2 de 4', p2, 174), hoja('Ficha de la Alianza', '3 de 4', p3, 175), hoja('Ficha de la Alianza', '4 de 4', p4, 176)];
}
// the summary of the rules in the sheet (pág. 176), as the book gives it
const RESUMEN_GASTOS = [['Armas y Armaduras', '1 libra por cada 320 puntos (50%)'], ['Consumibles', '2 libras por 10 puntos de Habitantes (20%)'], ['Edificios', '1 libra por 10 puntos de Habitantes (50%)'],
  ['Inflación', 'incrementa anualmente'], ['Laboratorios', '1 libra por cada 10 puntos de Laboratorios (20%)'], ['Materiales de Escritura', '1 libra por Magus y especialista librero (50%)'],
  ['Provisiones', '5 libras por 10 puntos de Habitantes (20%)'], ['Salarios', '2 libras por cada 10 puntos de Habitantes'], ['Títulos', 'deudas y tasas']];
const RESUMEN_AHORRO = [['Artesanos (comunes)', '1 + (Hab./2) libras por pers.'], ['Artesanos (raros)', '(Hab.) libras por pers.'], ['Jornaleros', '1 libra por pers.'], ['Objetos Mágicos', '1 libra por magnitud']];

const imprimirFicha = () => abrir('Ficha de la Alianza', hojasFicha);

/* ---------- Biblioteca (págs. 177–179): the books of Arts and arcane or supernatural Abilities are the magical ones; the rest, mundane */
const magico = tema => ARTS.includes(String(tema || '').trim()) || ['Arcanas', 'Sobrenaturales'].includes(CAT_OF[tkey(tema)]);
const notasLibro = x => [x.tipo, x.obra ? 'Obra Maestra' : '', x.autor, x.idioma, x.nota].filter(y => String(y || '').trim()).join('; ');
const FILAS_HOJA = 39;   // the empty rows a whole sheet of a list has
async function hojasBiblioteca() {
  const [{ libros }, { tefo, txList }] = await Promise.all([import('./libros.js'), import('./library.js')]);
  const L = libros(), nv = x => (x.tipo === 'Summa' || x.tipo === 'Tableta' ? String(x.nivel || '') : '');
  const mag = L.filter(x => magico(x.tema)), mun = L.filter(x => !magico(x.tema));
  const tx = txList().filter(t => t && t.n).sort((a, b) => String(tefo(a)).localeCompare(String(tefo(b))) || numv(a.nivel) - numv(b.nivel));
  const ado = t => [t.alc, t.dur, t.obj].filter(Boolean).join('/');
  return [
    hoja('Biblioteca', '1 de 3', tabla([['Libros Mágicos'], ['Artes/Habil.', 'm'], ['Nv.', 'n'], ['Calidad', 'n'], ['Notas (Autor, año, descripción...)']],
      mag.map(x => [x.n, x.tema, nv(x), String(x.calidad || ''), notasLibro(x)]), FILAS_HOJA), 177),
    hoja('Biblioteca', '2 de 3', tabla([['Textos de Laboratorio'], ['Artes', 'n'], ['Nv.', 'n'], ['A/D/O', 'm'], ['Notas (Autor, año, descripción...)']],
      tx.map(t => [t.n, tefo(t), String(t.nivel || ''), ado(t), [t.ritual ? 'Ritual' : '', t.autor, t.idioma, (t.agotado || []).length ? 'agotado por ' + t.agotado.join(', ') : ''].filter(Boolean).join('; ')]), FILAS_HOJA), 178),
    hoja('Biblioteca', '3 de 3', tabla([['Libros Mundanos'], ['Habilidad', 'm'], ['Nv.', 'n'], ['Calidad', 'n'], ['Notas (Autor, año, descripción...)']],
      mun.map(x => [x.n, x.tema, nv(x), String(x.calidad || ''), notasLibro(x)]), FILAS_HOJA), 179)];
}
const imprimirBiblioteca = () => abrir('Biblioteca', hojasBiblioteca);

/* ---------- Registro de la Vis (pág. 182): the sources of the Finances sheet and the stocks, the sum of the vis movements by Art */
const ABR = { Creo: 'Cr', Intellego: 'In', Muto: 'Mu', Perdo: 'Pe', Rego: 'Re', Animal: 'An', Aquam: 'Aq', Auram: 'Au', Corpus: 'Co', Herbam: 'He', Ignem: 'Ig', Imaginem: 'Im', Mentem: 'Me', Terram: 'Te', Vim: 'Vi' };
async function hojasVis() {
  const { fichaDe } = await import('./alianza.js');
  const f = fichaDe(), res = {};
  Object.values(S.vis || {}).forEach(v => Object.entries((v && v.v) || {}).forEach(([art, n]) => { res[art] = (res[art] || 0) + numv(n); }));
  const total = Object.values(res).reduce((t, n) => t + n, 0);
  const fuentes = f.fin.visf.map(x => [x.n, x.arte || '', String(visAnual(x, f.fin)), visEstTxt(x), [x.prod ? 'productividad ' + x.prod : '', x.lib ? 'fuente de «Alianzas»' : ''].filter(Boolean).join('; ')]);
  const otras = Object.keys(res).filter(a => !ARTS.includes(a) && res[a]);
  return [hoja('Registro de la Vis', '', tabla([['Fuentes de Vis'], ['Arte(s)', 'm'], ['Peones', 'n'], ['Momento de Recolección', 't'], ['Notas']], fuentes, 10)
    + h2('Reservas de Vis') + tabla([['Arte'], ['Peones', 'n'], ['Notas (Forma física, método de acumulación...)']],
      ARTS.map(a => [a + ' (' + ABR[a] + ')', res[a] ? String(res[a]) : '', '']).concat(otras.map(a => [a, String(res[a]), ''])).concat([['Peones totales', String(total), 'Lo que suman los movimientos de vis apuntados en la web']]), 0), 182)];
}
const imprimirVis = () => abrir('Registro de la Vis', hojasVis);

/* ---------- Laboratorio (págs. 180–181): the magus's laboratory, with its calculation, and his sanctum */
// what each Characteristic does in his work, as the Laboratory tab says it (laboratory.js)
function efectoCar(k, v, c) {
  if (k === 'Tamaño') return c && c.puntos ? 'Ocupado ' + c.puntos.ocupado + '; ' + c.puntos.neto + ' puntos de Virtudes y Defectos, de ' + c.puntos.limite + ' que caben (Tamaño + Perfeccionamiento)' : '';
  if (!v) return '';
  return { 'Calidad General': 'a todos sus Totales de Laboratorio (no al enseñar ni al escribir)', 'Seguridad': v > 0 ? v + ' dado(s) de pifia menos en el laboratorio' : 'laboratorio inseguro: cada estación, un dado simple ≤ ' + -v + ' da un percance',
    'Salubridad': 'a las tiradas de recuperación; ' + sgn(Math.floor(v / 2)) + ' a las Condiciones de Vida si pasa allí medio año', 'Informidad': v > 0 ? 'cada estación, un dado simple ≤ ' + v + ' tuerce lo que salga de su trabajo' : '',
    'Estética': Math.abs(v) * 5 + ' puntos de experiencia en una Reputación apropiada', 'Mantenimiento': 'cambia su coste de construcción y anual', 'Perfeccionamiento': 'da sitio a más Virtudes; quien no lo montó ha de adueñarse de él' }[k] || '';
}
async function hojasLab(pjId) {
  const [L, { DONDE }] = await Promise.all([import('./laboratory.js'), import('./sanctum.js')]);
  const D = L.labData() || await fetch('data/laboratorio.json').then(r => { if (!r.ok) throw new Error('laboratorio.json: ' + r.status); return r.json(); });
  const pj = S.pj[pjId] || {}, lab = labDe(pjId), sc = pj.sanctum || {}, c = lab ? L.labCalc(lab, D) : null, car = c ? c.car : {};
  const vdDe = x => { const d = D.vd.find(v => v.n === x.n); return d && L.efectivo(d, x, D); };
  const o = x => x.por && ((lab && lab.obj) || []).find(z => z.id === x.por);
  const vd = ((lab && lab.vd) || []).map(x => { const d = vdDe(x);
    return [x.n, d ? L.tipoTxt(d) : '', [d ? L.efectoTxt(d) : '', o(x) ? 'por ' + (o(x).n || 'un objeto') + ', sin ocupar sitio' : '', x.dist ? 'Distintivo: ' + x.dist : '', (x.sel || []).filter(Boolean).length ? 'Especialización: ' + x.sel.filter(Boolean).join(', ') : '', x.nota].filter(Boolean).join('; ')]; });
  const esp = Object.entries((c && c.esp) || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => [(D.actividades.includes(k) ? 'Actividad: ' : 'Arte: ') + k, sgn(v), '']);
  const rasgos = String((lab && lab.rasgos) || '').split(/[,;]/).map(t => t.trim()).filter(Boolean).map(t => { const m = /^(.*?)\s*([+\-−]\s*\d+)$/.exec(t); return m ? [m[1], m[2].replace(/\s/g, ''), ''] : [t, '', '']; });
  const dist = ((lab && lab.vd) || []).filter(x => /^Distintivo/.test(x.n)).map(x => [x.dist || x.n, (x.sel || []).filter(Boolean).join(', '), '', [x.n, x.nota].filter(Boolean).join('; ')]);
  const donde = [(DONDE.find(x => x[0] === sc.donde) || ['', ''])[1], sc.lugar].filter(Boolean).join(': ');
  const p1 = '<div class="kvs">' + kv('Propietario', pj.nombre || '') + kv('Laboratorio', lab ? lab.n || '' : 'Sin laboratorio asignado (uno estándar)')
    + kv('Localización/Edificio', donde) + kv('Puntos', c ? c.puntos.virtudes + ' de Virtudes − ' + c.puntos.defectos + ' de Defectos = ' + c.puntos.neto : '')
    + kv('Nombres añadidos a la Marca de Sanctum', sc.nombres || '', 'ancho') + '</div>'
    + h2('Características') + tabla([['Característica'], ['Puntuación', 'n'], ['Descripción']], D.car.map(k => [k, k === 'Tamaño' ? String(lab ? numv(lab.tam) : 0) : k === 'Perfeccionamiento' ? String(lab ? numv(lab.perf) : 0) : sgn(numv(car[k])), efectoCar(k, numv(car[k]), c)]), 0)
    + tabla([['Virtudes y Defectos'], ['Tipo', 't'], ['Notas']], vd, 10)
    + '<div class="cols"><div>' + tabla([['Especializaciones'], ['Puntos', 'n'], ['Notas']], esp, 6) + '</div><div>' + tabla([['Rasgos de Personalidad'], ['Puntos', 'n'], ['Notas']], rasgos, 6) + '</div></div>'
    + tabla([['Distintivos'], ['Especialización', 't'], ['Bono', 'n'], ['Notas (Localización, descripción...)']], dist, 3)
    + '<div class="kvs">' + kv('Foco', (lab && lab.foco) || '', 'ancho') + '</div>';
  // the plan uploaded or, without one, the scheme drawn from what the laboratory has
  const src = lab && L.planoSrc(lab), esq = src ? null : (await import('./labplano.js')).modeloLab(lab, D, sc);
  const p2 = tabla([['Cámaras del Sanctum'], ['Superficie', 'm'], ['Descripción']], lab && Array.isArray(lab.camaras) ? lab.camaras.map(x => [x.n, x.sup ? x.sup + ' m²' : '', x.d]) : (sc.camaras || []).map(x => [x.n, x.sup, x.d]), 6)
    + h2('Plano del Laboratorio') + '<div class="plano">' + (src ? '<img src="' + esc(src) + '" alt="Plano del laboratorio">' : esq.svg + '<ol>' + esq.leyenda.map(x => '<li>' + esc(x.nom) + '</li>').join('') + '</ol>') + '</div>'
    + tabla([['Objetos Mágicos'], ['Efecto', 't'], ['Artes', 'n'], ['Nv.', 'n'], ['A/D/O', 'n'], ['Usos', 'n'], ['Beneficios/Descripción']],
      ((lab && lab.obj) || []).filter(x => x && x.n).map(x => [x.n, [x.vd ? 'Da ' + x.vd : '', L.modsTxt(x.car), L.modsTxt(x.esp), x.tipo === 'hechizo' ? (x.pena === 'Seguridad' ? '−1 Seguridad' : '+1 Informidad') : ''].filter(Boolean).join('; '),
        x.artes || '', x.nivel ? String(x.nivel) : '', '', '', [x.tipo === 'ritual' ? 'Hechizo Ritual' : x.tipo === 'hechizo' ? 'Hechizo no Ritual' : '', x.nota].filter(Boolean).join('; ')]), 8);
  return [hoja('Laboratorio', '1 de 2', p1, 180), hoja('Laboratorio', '2 de 2', p2, 181)];
}
const imprimirLab = pjId => abrir('Laboratorio de ' + ((S.pj[pjId] || {}).nombre || 'magus'), () => hojasLab(pjId));

/* ---------- Resumen Anual (pág. 183): the tab «Resumen anual» of that year (alianzahojas.js, resumenDe). The web keeps the loyalty as it is
   now: the points at the start and the end of the year, and the Prevailing Loyalty Score, only for the current year */
async function hojasResumen(a) {
  const [{ fichaDe }, AH, { contabilidad, lsd }, { MOD_INGRESOS }] = await Promise.all([import('./alianza.js'), import('./alianzahojas.js'), import('./seasons.js'), import('./finanzaslibro.js')]);
  const f = fichaDe(), R = AH.resumenDe(f, a), hab = R.hab;
  const lib = x => (contabilidad() === 'compleja' ? lsd(x) : num(x) + ' libras');
  const fin = R.actual && hab.consejo ? hab.puntos : null;
  const ini = fin == null ? null : fin - R.ganados + R.perdidos - (R.familiaridad || 0) - R.fiesta;
  const mods = R.mods.map(x => (x.n || 'Fuente') + ': ' + ((MOD_INGRESOS.find(m => m[0] === x.k) || [])[1] || x.k || '') + (x.mult ? ' (×' + String(x.mult).replace('.', ',') + ')' : '')).join('; ');
  const gastos = R.del.filter(m => m.libras < 0).map(m => [(m.est ? SEASONS[m.est - 1] + ': ' : '') + (m.concepto || m.cat || m.tipo || ''), lib(-m.libras)]);
  const cuerpo = '<div class="kvs">' + kv('Año', String(a)) + kv('Alianza', ((await import('./covenant.js')).sagaCov() || {}).n || '') + '</div>'
    + h2('Habitantes') + '<div class="kvs">'
    + kv('Puntos de Lealtad (Principios de Año)', ini == null ? '' : sg(ini)) + kv('Puntos de Lealtad (Finales de Año)', fin == null ? '' : sg(fin))
    + kv('Puntuación de Lealtad Predominante', fin == null ? '' : sg(hab.pred)) + kv('Puntos de Lealtad Perdidos', R.perdidos ? String(R.perdidos) : '')
    + kv('Puntos de Lealtad Ganados', R.ganados + R.fiesta ? String(R.ganados + R.fiesta) : '') + kv('Partidas / Muertes', '')
    + kv('Familiaridad Ganada', R.familiaridad == null ? '' : String(R.familiaridad)) + kv('Llegadas / Nacimientos', R.nacen.join(', ')) + '</div>'
    + (R.cambios.length ? '<p class="nota">Ventajas y Trabas: ' + esc(R.cambios.map(x => (x.q === 'pierde' ? 'pierde ' : 'gana ') + x.n + ' (' + SEASONS[(numv(x.e) || 1) - 1].toLowerCase() + ')').join(' · ')) + '.</p>' : '')
    + h2('Riqueza') + '<div class="cols"><div><div class="kvs" style="grid-template-columns:1fr">'
    + kv('Tesorería (inicio de Año)', lib(R.ini)) + kv('Ingresos Totales', lib(R.entra)) + kv('Mod. a los Ingresos', mods) + kv('Gastos Totales', lib(R.sale))
    + kv('Inflación', R.inflacion == null ? '' : lib(R.inflacion)) + kv('Superávit/Déficit', (R.mov < 0 ? 'déficit de ' : 'superávit de ') + lib(Math.abs(R.mov))) + kv('Tesorería (final de Año)', lib(R.ini + R.mov)) + '</div></div><div>'
    + tabla([['Gastos Fijos y Gastos Varios'], ['Libras', 'm']], gastos, 7).replace('</tbody>', '<tr><th>Total Gastos</th><th class="m">' + esc(lib(R.sale)) + '</th></tr></tbody>') + '</div></div>'
    + tabla([['Estación', 'm'], ['Notas (Descripción del evento, personajes implicados...)']], R.cro.map(x => [SEASONS[(numv(x.est) || 1) - 1], (x.titulo ? x.titulo + (x.texto ? ': ' : '') : '') + String(x.texto || '').replace(/\s+/g, ' ').slice(0, 400) + (String(x.texto || '').length > 400 ? '…' : '')]), 8)
      .replace('<table>', '<h2>Eventos y Aventuras</h2><table>')
    + h2('Actividades Estacionales') + tabla([['Personaje']].concat(SEASONS.map(e => [e])), R.act, 8);
  return [hoja('Resumen Anual', 'Año ' + a, cuerpo, 183)];
}
const imprimirResumen = a => abrir('Resumen Anual de ' + a, () => hojasResumen(numv(a) || curSeason()[0]));

export { abrir, esc, hoja, h2, imprimirBiblioteca, imprimirFicha, imprimirLab, imprimirResumen, imprimirVis, kv, tabla };
