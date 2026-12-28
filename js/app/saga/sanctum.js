/* El sanctum de un magus («Alianzas», cap. VIII «Sanctum», págs. 140–142 del PDF): dónde está, su marca y su antecámara, quién
   puede pasar y cómo, y sus defensas por capas (mundanas, trampas, protecciones de anillo y círculo, objetos mágicos, hechizos).
   Se guarda en la ficha, pj.sanctum = { donde, lugar, marca, nombres, ante, camaras: [{ n, sup, d }], pasan: [{ q, como }], def: [{ n, tipo, capa, efecto, pen }], nota }:
   nombres, los que se añaden a la marca del sanctum; camaras, sus cámaras con su superficie, como en la hoja de Laboratorio del libro (pág. 181).
   «Comprobar un intruso» dice qué defensas lo detienen: la Parma no resiste lo mundano, y la magia ha de superar su Resistencia
   Mágica con la Penetración. Se pinta en la columna izquierda de la pestaña Laboratorio, y los textos del libro (sanctumTextos), al final (laboratory.js). */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { datalist, dbWrite, field, inp, localPut, openModal, sel, stamp, toast } from './core.js';
import { canWrite, numv } from './rules.js';
import { autoGuardado, restaura } from './autoguardado.js';
import { hechCat } from '../info.js';
import { SANCTUM_ANILLO, SANCTUM_APRENDICES, SANCTUM_DEFENDER, SANCTUM_INTRO, SANCTUM_MUNDANAS, SANCTUM_OBJETOS, SANCTUM_TIPOS } from './sanctumlibro.js';

const DONDE = [['', '—'], ['dormitorio', 'Un dormitorio (alianza de Primavera)'], ['cabana', 'Una cabaña o un edificio propio'], ['torre', 'Una torre de la muralla (alianza de Verano)'],
  ['grande', 'Un sanctum grande, con dependencias (alianza de Otoño)'], ['otro', 'Otro sitio']];
const TIPOS_DEF = [['mundana', 'Defensa mundana (puerta, cerrojo, cerradura)'], ['trampa', 'Trampa mundana'], ['anillo', 'Protección de anillo o círculo'], ['objeto', 'Objeto mágico'], ['hechizo', 'Otro hechizo']];
const CAPAS = [[1, '1: alejar a los curiosos y a los sirvientes'], [2, '2: inmovilizar o transformar'], [3, '3: letal']];
const QUIEN = ['Aprendiz', 'Familiar', 'Cónyuge', 'Grog escudo', 'Asistente doméstico', 'Otro magus'];
const magica = t => t === 'anillo' || t === 'objeto' || t === 'hechizo';
const vacio = () => ({ donde: '', lugar: '', marca: true, nombres: '', ante: false, camaras: [], pasan: [], def: [], nota: '' });

/* what one defense does to an intruder: { para, txt } */
function contraIntruso(x, it) {
  if (x.tipo === 'mundana') return { para: !it.magus, txt: it.magus ? 'no le detiene: quien tiene magia no necesita herramientas mundanas; solo hace ruido para avisar a los guardias.' : 'solo le detiene si no puede romperla; al forzarla hace ruido y avisa a los guardias.' };
  if (x.tipo === 'trampa') return it.repele ? { para: false, txt: 'apenas le sirve: sus hechizos repelen las armas mundanas.' } : { para: true, txt: 'le afecta: la Parma Magica no resiste lo mundano, y los hechizos que detectan encantamientos no la ven.' };
  const pen = numv(x.pen);
  if (!it.rm) return { para: true, txt: 'le afecta: no tiene Resistencia Mágica.' };
  return pen > it.res ? { para: true, txt: 'le afecta: Penetración ' + pen + ' contra Resistencia Mágica ' + it.res + '.' } : { para: false, txt: 'no le afecta: Penetración ' + pen + ' contra Resistencia Mágica ' + it.res + '.' };
}

function textos() {
  const sec = (t, ps) => h('details', {}, [h('summary', { text: t })].concat(ps.map(p => h('p', { class: 'fh', text: p }))));
  return h('div', { class: 'sanc-txt' }, [sec('El sanctum y el Código («Alianzas», pág. 140)', SANCTUM_INTRO), sec('Tipos comunes de sancta («Alianzas», pág. 140)', SANCTUM_TIPOS),
    sec('Defender el sanctum («Alianzas», págs. 140–142)', SANCTUM_DEFENDER.concat(SANCTUM_MUNDANAS, SANCTUM_ANILLO, SANCTUM_OBJETOS)), sec('Aprendices: un problema de seguridad («Alianzas», pág. 141)', SANCTUM_APRENDICES)]);
}

async function guardaSanctum(id, sc) {
  const ok = await dbWrite(() => S.db.doc('personajes/' + id).update(stamp({ sanctum: sc })), null);
  if (ok) localPut('pj', id, Object.assign({}, S.pj[id], { sanctum: sc }));
  return ok;
}

function openSanctum(id, onDone) {
  const pj = S.pj[id]; if (!pj) return;
  const d = JSON.parse(JSON.stringify(Object.assign(vacio(), pj.sanctum || {})));
  const cat = hechCat(), dlH = datalist('dl-sanc-hech', cat.list.filter(x => x.tec === 'Rego' || x.dur === 'Anillo').map(x => x.n));
  const dlQ = datalist('dl-sanc-quien', QUIEN);
  if (!Array.isArray(d.camaras)) d.camaras = [];
  const pasanBox = h('div'), defBox = h('div'), camBox = h('div');
  const drawCam = () => camBox.replaceChildren(...d.camaras.map((x, i) => h('div', { class: 'fld-row' }, [
    field('Cámara', inp(x.n, v => { x.n = v; }, { placeholder: 'Laboratorio, dormitorio, biblioteca privada…', 'aria-label': 'Cámara del sanctum' })),
    field('Superficie', inp(x.sup, v => { x.sup = v; }, { placeholder: '50 m²', 'aria-label': 'Superficie' })),
    field('Descripción', inp(x.d, v => { x.d = v; }, { 'aria-label': 'Descripción de la cámara' }), null, 'w2'),
    h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la cámara', onclick: () => { d.camaras.splice(i, 1); drawCam(); } }, '×')])));
  const drawPasan = () => pasanBox.replaceChildren(...d.pasan.map((p, i) => h('div', { class: 'fld-row' }, [
    field('Quién', inp(p.q, v => { p.q = v; }, { list: dlQ, autocomplete: 'off', placeholder: 'Aprendiz, familiar…', 'aria-label': 'Quién puede pasar' })),
    field('Cómo pasa las protecciones', inp(p.como, v => { p.como = v; }, { placeholder: 'Lleva un objeto sin saberlo, un tatuaje, solo con el magus…' }), null, 'w2'),
    h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar', onclick: () => { d.pasan.splice(i, 1); drawPasan(); } }, '×')])));
  const drawDef = () => defBox.replaceChildren(...d.def.map((x, i) => {
    const penF = field('Penetración', inp(x.pen, v => { x.pen = v; }, { type: 'number', inputmode: 'numeric', 'aria-label': 'Penetración' }));
    penF.hidden = !magica(x.tipo);
    const efI = inp(x.efecto, v => { x.efecto = v; }, { placeholder: 'Qué hace', 'aria-label': 'Efecto de la defensa' });
    const nI = inp(x.n, v => { x.n = v; }, { list: dlH, autocomplete: 'off', placeholder: 'Puerta de roble, Protección contra los Curiosos…', 'aria-label': 'Defensa' });
    // a spell of the catalogue fills in what it is and what it does
    nI.addEventListener('change', () => {
      const e = (cat.byKey.get(tkey(nI.value)) || [])[0];
      if (!e) return;
      if (!x.tipo || x.tipo === 'mundana') { x.tipo = e.dur === 'Anillo' ? 'anillo' : 'hechizo'; tS.value = x.tipo; penF.hidden = false; }
      if (!x.efecto) { x.efecto = e.n + ' (' + e.tec.slice(0, 2) + e.forma.slice(0, 2) + ' ' + e.nivel + '): ' + String(e.desc || '').split(/(?<=\.)\s/)[0]; efI.value = x.efecto; }
    });
    const tS = sel(TIPOS_DEF, x.tipo || 'mundana', v => { x.tipo = v; penF.hidden = !magica(v); }, { 'aria-label': 'Tipo de defensa' });
    return h('div', { class: 'sanc-def' }, [h('div', { class: 'fld-row' }, [field('Defensa', nI, null, 'w2'), field('Tipo', tS), field('Capa', sel(CAPAS, x.capa || 1, v => { x.capa = Number(v); }, { 'aria-label': 'Capa' }))]),
      h('div', { class: 'fld-row' }, [field('Efecto', efI, null, 'w2'), penF, h('button', { type: 'button', class: 'x', 'aria-label': 'Quitar la defensa', onclick: () => { d.def.splice(i, 1); drawDef(); } }, '×')])]);
  }));
  drawPasan(); drawDef(); drawCam();
  const body = [h('p', { class: 'fh', text: 'El sanctum es el lugar privado del magus: el Código le permite matar a cualquier magus que entre sin su permiso. Debe estar señalizado con su marca y el nombre de su dueño.' }),
    h('div', { class: 'fld-row' }, [field('Dónde está', sel(DONDE, d.donde, v => { d.donde = v; }, { 'aria-label': 'Dónde está el sanctum' })), field('Descripción del lugar', inp(d.lugar, v => { d.lugar = v; }, { placeholder: 'Las dos plantas intermedias de la torre norte…' }), null, 'w2')]),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.marca ? true : null, onchange: ev => { d.marca = ev.target.checked; } }), h('span', { text: 'Está señalizado con la marca del sanctum y el nombre de su dueño' })]),
    field('Nombres añadidos a la marca del sanctum', inp(d.nombres, v => { d.nombres = v; }, { placeholder: 'Otros magi que comparten el sanctum…' })),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: d.ante ? true : null, onchange: ev => { d.ante = ev.target.checked; } }), h('span', { text: 'Tiene antecámara (sala de reuniones, cocina y habitación de invitados, fuera del límite legal del sanctum)' })]),
    h('h3', { class: 'lab-sub', text: 'Cámaras del sanctum' }), camBox,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'lnk', onclick: () => { d.camaras.push({ n: '', sup: '', d: '' }); drawCam(); } }, '+ Añadir una cámara')),
    h('h3', { class: 'lab-sub', text: 'Quién puede pasar' }), pasanBox,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'lnk', onclick: () => { d.pasan.push({ q: '', como: '' }); drawPasan(); } }, '+ Añadir a alguien')),
    h('h3', { class: 'lab-sub', text: 'Defensas' }), h('p', { class: 'fh', text: 'Un sanctum estratificado: protecciones menores en la primera capa, un hechizo para inmovilizar o transformar en la segunda y el letal en la última.' }), defBox,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'lnk', onclick: () => { d.def.push({ n: '', tipo: 'mundana', capa: 1, efecto: '', pen: '' }); drawDef(); } }, '+ Añadir una defensa')),
    field('Nota', h('textarea', { rows: 2, oninput: ev => { d.nota = ev.target.value; } }, d.nota || '')), textos()];
  let auto = null;
  const close = openModal('Sanctum · ' + pj.nombre, body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close.ask() }, 'Cerrar')], () => (auto ? auto.alCerrar() : ''));
  // saved as it changes (autoguardado.js)
  const out = () => ({ donde: d.donde || '', lugar: String(d.lugar || '').trim(), marca: !!d.marca, nombres: String(d.nombres || '').trim(), ante: !!d.ante, nota: String(d.nota || '').trim(),
      camaras: d.camaras.map(x => ({ n: String(x.n || '').trim(), sup: String(x.sup || '').trim(), d: String(x.d || '').trim() })).filter(x => x.n),
      pasan: d.pasan.map(p => ({ q: String(p.q || '').trim(), como: String(p.como || '').trim() })).filter(p => p.q),
      def: d.def.map(x => { const o = { n: String(x.n || '').trim(), tipo: x.tipo || 'mundana', capa: Number(x.capa) || 1, efecto: String(x.efecto || '').trim() }; if (magica(o.tipo) && String(x.pen).trim() !== '') o.pen = Math.round(numv(x.pen)); return o; }).filter(x => x.n)
        .sort((a, b) => a.capa - b.capa) });
  auto = autoGuardado({ caja: [...document.querySelectorAll('.modal')].pop(), foto: () => JSON.stringify(out()), rutas: ['personajes/' + id], cierra: () => close(),
    guardar: async () => { const ok = await guardaSanctum(id, out()); if (ok && onDone) onDone(); return !!ok; },
    recargar: como => { close(); if (S.pj[id]) { openSanctum(id, onDone); restaura([...document.querySelectorAll('.modal')].pop(), como); } } });
}

function openIntruso(id) {
  const pj = S.pj[id], sc = (pj && pj.sanctum) || vacio();
  const it = { rm: true, res: 0, magus: true, repele: false }, out = h('div', { 'aria-live': 'polite' });
  const pinta = () => {
    if (!sc.def.length) { out.replaceChildren(h('p', { class: 'note', text: 'El sanctum no tiene defensas apuntadas.' })); return; }
    const rows = sc.def.map(x => ({ x, r: contraIntruso(x, it) }));
    const para = rows.find(y => y.r.para);
    out.replaceChildren(h('ul', { class: 'ef-list' }, rows.map(({ x, r }) => h('li', { class: r.para ? 'ok' : '' }, [h('b', { text: 'Capa ' + x.capa + ' · ' + x.n }), ': ' + r.txt + (x.efecto ? ' (' + x.efecto + ')' : '')]))),
      h('p', { class: 'note', text: para ? 'La primera que lo detiene: «' + para.x.n + '» (capa ' + para.x.capa + ').' : 'Ninguna defensa lo detiene.' }));
  };
  const resF = field('Resistencia Mágica', inp(it.res, v => { it.res = numv(v); pinta(); }, { type: 'number', inputmode: 'numeric', 'aria-label': 'Resistencia Mágica del intruso' }), 'Parma Magica × 5 + Forma, o la del ser');
  const body = [h('p', { class: 'fh', text: 'Qué defensas del sanctum detienen a un intruso. Los dispositivos no mágicos no los resiste la Parma Magica; los hechizos y los objetos han de superar su Resistencia Mágica con su Penetración.' }),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { it.rm = ev.target.checked; resF.hidden = !it.rm; pinta(); } }), h('span', { text: 'Tiene Resistencia Mágica (Parma Magica o la de un ser mágico)' })]), resF,
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: true, onchange: ev => { it.magus = ev.target.checked; pinta(); } }), h('span', { text: 'Tiene magia: no necesita herramientas mundanas para pasar una puerta' })]),
    h('label', { class: 'chk' }, [h('input', { type: 'checkbox', onchange: ev => { it.repele = ev.target.checked; pinta(); } }), h('span', { text: 'Lleva un hechizo que repele las armas mundanas' })]), out];
  pinta();
  const close = openModal('Comprobar un intruso · ' + (pj ? pj.nombre : ''), body, [h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar')]);
}

/* the book's texts at the end of the Laboratory tab */
const sanctumTextos = () => { const t = textos(); t.prepend(h('h3', { text: 'El sanctum en «Alianzas»' })); return t; };

/* the section of the Laboratory tab */
function sanctumSec(content, id, pj, redraw) {
  const sc = pj.sanctum, mio = canWrite();
  content.appendChild(h('h2', { class: 'sh-h', text: 'Sanctum' }));
  if (!sc) content.appendChild(h('p', { class: 'note', text: 'Sin apuntar: dónde está, quién puede pasar y sus defensas.' }));
  else {
    const lin = [];
    const dn = (DONDE.find(x => x[0] === sc.donde) || ['', ''])[1];
    if (dn || sc.lugar) lin.push([dn, sc.lugar].filter(Boolean).join(': ') + '.');
    lin.push((sc.marca ? 'Señalizado con su marca' + (sc.nombres ? ', con ' + sc.nombres : '') : 'Sin la marca del sanctum (el Código exige señalizarlo)') + (sc.ante ? '; con antecámara.' : '.'));
    content.appendChild(h('p', { text: lin.join(' ') }));
    if ((sc.camaras || []).length) content.appendChild(h('p', { class: 'fh', text: 'Cámaras: ' + sc.camaras.map(x => x.n + (x.sup ? ' (' + x.sup + ')' : '') + (x.d ? ': ' + x.d : '')).join('; ') + '.' }));
    if ((sc.pasan || []).length) content.appendChild(h('p', { class: 'fh', text: 'Pueden pasar: ' + sc.pasan.map(p => p.q + (p.como ? ' (' + p.como + ')' : '')).join('; ') + '.' }));
    if ((sc.def || []).length) content.appendChild(h('ul', { class: 'lab-ef-l' }, sc.def.map(x => h('li', null, [h('b', { text: 'Capa ' + x.capa + ' · ' + x.n }), ' ' + (TIPOS_DEF.find(t => t[0] === x.tipo) || ['', ''])[1].toLowerCase() + (x.pen != null ? ', Penetración ' + x.pen : '') + (x.efecto ? ': ' + x.efecto : '')]))));
    else content.appendChild(h('p', { class: 'fh', text: 'Sin defensas apuntadas.' }));
    if (sc.nota) content.appendChild(h('p', { class: 'fh', text: sc.nota }));
  }
  const acts = [];
  if (mio) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => openSanctum(id, redraw) }, sc ? 'Editar el sanctum' : 'Apuntar el sanctum'));
  if (sc && (sc.def || []).length) acts.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => openIntruso(id) }, 'Comprobar un intruso'));
  if (acts.length) content.appendChild(h('div', { class: 'actions' }, acts));
}

export { contraIntruso, DONDE, openIntruso, openSanctum, sanctumSec, sanctumTextos };
