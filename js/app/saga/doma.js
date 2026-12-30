/* Domar una criatura, una actividad de la estación (avance/{id}.dom), con las reglas de «Reinos de Poder: La Magia» («Entrenar criaturas», págs. 98-101):
   - domar: cada estación se acumulan puntos hasta superar el Poder de la criatura (una bestia mundana: 1 + 2 × su Confianza). Un adiestrador mundano suma
     Inteligencia + Manejo de animales − Poder; un magus, su Total de Laboratorio de Rego (Forma) + Manejo de animales − Poder; un maestro de las criaturas,
     su Poder (o Conocimiento Mágico) + Manejo de animales − Poder. Solo valen las estaciones seguidas. Con la nueva regla oficial «Domar criaturas» de
     «Lords of Men» (pág. 51) encendida, el adiestrador mundano no resta nada con una bestia mundana.
   - lealtad: una estación con un animal que le es leal sube su Leal +1, hasta +3; ganar: el animal pasa a ser leal a otro personaje, o a él.
   avance.dom: { que: 'domar', proyecto, cria (su ficha, o ''), n, mund, conf, poder, forma, modo: 'mundano' | 'mago' | 'maestro', texto, textoNv, otros, propio, misma,
   cant, puntos, acumulado, total, leal, fin } o { que: 'lealtad' | 'ganar', doma (cuál: su clave en domasHasta), n, para, fin }.
   Lo domado no se escribe en ningún otro sitio: sale de las estaciones (domasHasta), así que cambiar o borrar una lo rehace. */
import { h } from '../base.js';
import { S, tkey } from './state.js';
import { field, inp, sel } from './core.js';
import { curSeason, habLevel, labTotal, numv, pjCar, skey, sname, sprev } from './rules.js';
import { reglaOf } from './reglasoficiales.js';
import { conSigno, tarjetaPuntos } from './tarjetaavance.js';

const TIPO_DOMA = 'Domar una criatura';
const FORMAS = ['Animal', 'Aquam', 'Auram', 'Corpus', 'Herbam', 'Ignem', 'Imaginem', 'Mentem', 'Terram', 'Vim'];
const MA = 'Manejo de animales';
const TXT = ['La doma se completa cuando los puntos acumulados superan el Poder de la criatura. Las bestias mundanas tienen, solo para esto, un Poder de 1 + 2 × su Puntuación de Confianza.',
  'Los puntos solo se acumulan en estaciones consecutivas (si hace otra cosa entre medias, se pierden) y no pasan de un adiestrador a otro. Tiene que tratar a diario con la criatura durante toda la estación. Solo se doman las que tienen Astucia.',
  'Si en una sola estación le sobran puntos, puede repartirlos entre varias criaturas de la misma especie: las adicionales, hasta su puntuación en Manejo de animales.',
  'Para un magus es una actividad de laboratorio, con la criatura alojada en él. Suma su Manejo de animales y +1 por cada 5 niveles de un Texto de Laboratorio de otra doma de la misma Forma. Y puede replicar el texto de una criatura de la misma especie en una estación, si su Total llega al nivel del texto y el Poder de la criatura no lo pasa.',
  'Una vez domada, tiene el Rasgo Leal +0 hacia quien la domó. Cada estación más con ella lo sube +1, hasta +3, o cambia a quién es leal.'];
const fh = t => h('p', { class: 'fh', text: t });
const sL = n => (n < 0 ? '−' : '+') + Math.abs(n);   // (Leal +0)
const nombre = id => (S.pj[id] && S.pj[id].nombre) || 'Alguien';
const nombresVd = pj => (pj.virtudes || []).concat(pj.defectos || []).map(x => tkey(typeof x === 'string' ? x : x.n || ''));
const esMago = pj => /^(Magus|Maga|Aprendiz)$/.test((pj && pj.tipo) || '');
const esMaestro = pj => nombresVd(pj).some(n => /^(senor|senora|amo|ama)-de-(las-)?criaturas/.test(n.replace(/\s+/g, '-')));
/* the Gift's penalty with a mundane beast (it is a social activity): none with the Quiet Gift or for who is Inoffensive to Animals */
function penDon(pj) {
  const L = nombresVd(pj).map(n => n.replace(/\s+/g, '-'));
  if (!(esMago(pj) || L.some(n => /^(el-)?don$/.test(n))) || L.some(n => /silencioso|^inofensiv[oa]-para-los-animales/.test(n))) return 0;
  return L.some(n => /estridente/.test(n)) ? -6 : -3;
}
const lealDe = c => { const m = /\bLeal\b[^,;+\-−\d]*([+\-−]\s*\d+)/i.exec(String((c && c.rasgos) || '')); return m ? numv(m[1].replace('−', '-').replace(/\s/g, '')) : 0; };

/* what has been tamed before the season k (skey), without the entry «sin»: Map key → { k, cria, n, cant, domador, por (who it is loyal to), leal, anio, est } */
function domasHasta(k, sin) {
  const out = new Map();
  Object.keys(S.av).map(id => [id, S.av[id]]).filter(([id, x]) => id !== sin && x && x.dom && x.dom.fin && S.pj[x.pj] && skey(x.anio, x.est) < k)
    .sort((a, b) => skey(a[1].anio, a[1].est) - skey(b[1].anio, b[1].est)).forEach(([, x]) => {
      const o = x.dom;
      if (o.que === 'domar') { const c = o.cria ? 'c-' + o.cria : 'p-' + o.proyecto; out.set(c, { k: c, cria: o.cria || '', n: (S.pj[o.cria] && S.pj[o.cria].nombre) || o.n, cant: numv(o.cant) || 1, domador: x.pj, por: x.pj, leal: numv(o.leal), anio: Number(x.anio), est: Number(x.est) }); return; }
      const y = out.get(o.doma);
      if (!y) return;
      if (o.que === 'ganar') { if (S.pj[o.para]) y.por = o.para; } else if (y.por === x.pj && y.leal < 3) y.leal++;
    });
  return out;
}
const ahora = () => domasHasta(skey(...curSeason()));
const domaDeCria = id => ahora().get('c-' + id) || null;
const nCant = y => y.n + (y.cant > 1 ? ' (' + y.cant + ')' : '');
/* the section of a character's sheet with the animals that are loyal to it; null without any */
function domadasDe(pjId) {
  const L = [...ahora().values()].filter(y => y.por === pjId);
  return L.length ? h('section', { class: 'sh-sec av-domas', 'aria-labelledby': 'av-domas' }, [h('h3', { class: 'reglas-h', id: 'av-domas', text: 'Animales domados' }),
    h('ul', { class: 'ef-list' }, L.map(y => h('li', null, [y.cria && S.pj[y.cria] ? h('a', { href: '#pj--' + y.cria, text: nCant(y) }) : h('b', { text: nCant(y) }), ': Leal ' + (sL(y.leal)) + '. ' + (y.domador === pjId ? 'Domado en ' : 'Lo domó ' + nombre(y.domador) + ' en ') + sname(y.anio, y.est).toLowerCase() + '.'])))]) : null;
}

/* the panel of the season's window: { draw(box), collect(), hay() } */
function domaPanel(d, pj, pjId, base, origId, hooks) {
  const a = () => Number(d.anio), e = () => Number(d.est), ma = habLevel(base, MA), int = numv(pjCar(pj).Inteligencia);
  const antes = () => domasHasta(skey(a(), e()), origId);
  /* the taming the season before left unfinished, with the points of the seasons in a row */
  function abierta() {
    let [y, s] = sprev(a(), e()), x = S.av[pjId + '--' + y + '-' + s];
    if (!x || !x.dom || x.dom.que !== 'domar' || x.dom.fin) return null;
    const o = Object.assign({}, x.dom, { acc: 0, estaciones: 0 });
    while (x && x.dom && x.dom.proyecto === o.proyecto) { o.acc += numv(x.dom.puntos); o.estaciones++; [y, s] = sprev(y, s); x = S.av[pjId + '--' + y + '-' + s]; }
    return o;
  }
  const modos = () => [['mundano', 'Como adiestrador mundano']].concat(esMago(pj) ? [['mago', 'En el laboratorio, con magia Hermética']] : [], esMaestro(pj) ? [['maestro', 'Como maestro de las criaturas']] : []);
  const criaturas = () => Object.keys(S.pj).filter(id => S.pj[id].tipo === 'Criatura' && S.pj[id].activo !== false).sort((x, y) => nombre(x).localeCompare(nombre(y), 'es'));
  /* the figures of the creature: from its sheet, from the taming that goes on or from what is written */
  function criatura() {
    const w = d.dom, ab = w.proyecto ? abierta() : null, sigue = ab && ab.proyecto === w.proyecto ? ab : null;
    if (sigue) return { sigue, cria: sigue.cria || '', n: sigue.n, mund: !!sigue.mund, conf: numv(sigue.conf), poder: numv(sigue.poder), forma: sigue.forma || 'Animal', leal: numv(sigue.leal), av: [] };
    const p = w.cria && S.pj[w.cria];
    if (p) {
      const c = p.criatura || {}, poder = Math.max(0, numv(c.poder));
      return { cria: w.cria, n: p.nombre, mund: !poder, conf: Math.max(0, parseInt(c.confianza, 10) || 0), poder, forma: FORMAS.includes(c.forma) ? c.forma : 'Animal', leal: lealDe(c), av: c.animal ? [] : ['En su ficha tiene Inteligencia, no Astucia: solo se doman las criaturas con Astucia. Que lo decida el máster.'] };
    }
    return { cria: '', n: String(w.n || '').trim(), mund: w.mund !== false, conf: Math.max(0, numv(w.conf)), poder: Math.max(0, numv(w.poder)), forma: FORMAS.includes(w.forma) ? w.forma : 'Animal', leal: 0, av: [] };
  }
  function calcula() {
    const w = d.dom, c = criatura(), P = c.mund ? 1 + 2 * c.conf : c.poder, lin = [], av = [], req = [], mal = S.owner !== true ? c.av.slice() : [], forma = c.mund ? 'Animal' : c.forma;
    if (!modos().some(m => m[0] === w.modo)) w.modo = esMago(pj) ? 'mago' : modos()[modos().length - 1][0];
    const lom = c.mund && w.modo === 'mundano' && reglaOf('lom-domar'), don = c.mund && !lom ? penDon(pj) : 0, mas = [], otros = numv(w.otros);
    const nv = Math.max(0, numv(w.textoNv));
    let replica = false;
    if (w.modo === 'mago') {
      const L = labTotal(pj, base, 'Rego', forma, { pjId: pjId }).total;
      mas.push(['Total de Laboratorio de Rego ' + forma, L], [MA, ma]);
      if (w.texto === 'guia' && nv) mas.push(['Texto de Laboratorio de nivel ' + nv, Math.floor(nv / 5)]);
      if (w.texto === 'replica') {
        replica = nv > 0 && L >= nv && P <= nv;
        if (!nv) req.push('Escribe el nivel del Texto de Laboratorio que replica.');
        else if (L < nv) req.push('Para replicar el texto, su Total de Laboratorio (' + L + ') tiene que llegar al nivel del texto (' + nv + ').');
        else if (P > nv) req.push('El Poder de la criatura (' + P + ') pasa del nivel del texto (' + nv + ').');
      }
    } else if (w.modo === 'maestro') {
      const propio = Math.max(0, numv(w.propio)) * (w.misma ? 2 : 1), cm = habLevel(base, 'Con. mágico');
      mas.push(propio > cm ? ['su Poder' + (w.misma ? ' (doble: misma Forma)' : ''), propio] : ['Conocimiento Mágico', cm], [MA, ma]);
    } else mas.push(['Inteligencia', int], [MA, ma]);
    if (w.modo === 'mundano' && ma <= 0) mal.push('Hace falta la Habilidad Manejo de animales.');
    if (otros) mas.push(['otros bonos', otros]);
    if (!lom) mas.push([c.mund ? 'Poder efectivo' : 'Poder de la criatura', -P]);
    if (don) mas.push(['El Don', don]);
    const bruto = mas.reduce((s, x) => s + x[1], 0), meses = Math.max(0, Math.min(3, Number(hooks.meses()) || 0)), pts = meses && bruto > 0 ? Math.floor(bruto * (3 - meses) / 3) : bruto;
    const acc = (c.sigue ? c.sigue.acc : 0) + Math.max(0, pts), fin = replica ? meses < 3 : acc > P;
    // (it ends when the points go past its Power: one more than it)
    const carta = replica ? null : tarjetaPuntos({ titulo: 'Doma de ' + (c.n || 'la criatura'), antes: c.sigue ? c.sigue.acc : 0, gana: Math.max(0, pts), total: P + 1, mal: pts <= 0,
      filas: mas.map(([l, v], i) => [l, i ? conSigno(v) : v]).concat(pts !== bruto ? [[meses === 1 ? 'Un mes perdido' : meses + ' meses perdidos', conSigno(pts - bruto)]] : []),
      meta: 'Tiene que superar ' + P + (c.mund ? ': bestia mundana, 1 + 2 × Confianza ' + c.conf : ', el Poder de la criatura') });
    if (replica) lin.push('Replica el Texto de Laboratorio de la misma especie: la doma en esta estación.');
    else {
      if (lom) lin.push('Con la regla de «Lords of Men» (p. 51), no se resta el Poder efectivo.');
      if (bruto <= 0) req.push('Con ' + bruto + ' puntos por estación no la puede domar.');
      else if (pts <= 0) av.push('Con los meses perdidos no acumula ningún punto.');
    }
    // points to spare in a single season: several of the same species
    const max = !replica && !c.sigue && !c.cria && pts > P ? Math.min(1 + ma, Math.floor(pts / (P + 1))) : 1;
    if (!c.n) req.unshift('Escribe qué criatura es.');
    else if (!c.mund && !c.poder) req.unshift('Escribe el Poder de la criatura.');
    if (!c.sigue && c.cria && antes().has('c-' + c.cria)) req.push(c.n + ' ya está domada.');
    const cant = Math.max(1, Math.min(max, numv(w.cant) || 1));
    return { carta, c, P, pts: Math.max(0, pts), acc, fin, max, cant, lin, av: (S.owner !== true ? [] : c.av).concat(av), mal, req, falta: Math.max(0, P + 1 - acc) };
  }
  function drawDomar(box) {
    const w = d.dom, ab = abierta(), res = h('div', { 'aria-live': 'polite' }), cuantas = h('div');
    if (w.proyecto && !(ab && ab.proyecto === w.proyecto)) w.nuevo = true;   // (its first season, opened again)
    const upd = () => {
      const r = calcula(), n = r.c.n || 'la criatura';
      cuantas.replaceChildren(...(r.max > 1 ? [field('Cuántas doma', sel(Array.from({ length: r.max }, (z, i) => [String(i + 1), i ? (i + 1) + ' de la misma especie' : 'Una']), String(r.cant), v => { w.cant = Number(v); upd(); }), 'Le sobran puntos: caben hasta ' + r.max + '.')] : []));
      const av = r.req.concat(r.mal, r.av);
      res.replaceChildren(...[r.carta].filter(Boolean), ...r.lin.map(fh), ...[av.length ? h('ul', { class: 'lab-warn' }, av.map(t => h('li', { text: t }))) : null,
        r.req.length ? null : h('p', { class: 'lab-ok', text: r.fin ? 'Termina de domar a ' + n + (r.cant > 1 ? ' (' + r.cant + ')' : '') + ': gana el Rasgo Leal ' + sL(r.c.leal) + ' hacia ' + pj.nombre + '.' + (w.modo === 'mago' && w.texto !== 'replica' ? ' La doma deja un Texto de Laboratorio de nivel ' + r.P + '.' : '')
          : 'Tiene que seguir la estación siguiente, o los pierde.' })].filter(Boolean));
    };
    const num = (l, k, hint, attrs) => field(l, inp(w[k] == null ? '' : w[k], v => { w[k] = v; upd(); }, Object.assign({ type: 'number', inputmode: 'numeric' }, attrs || {})), hint);
    const L = criaturas(), sig = ab && ab.proyecto === w.proyecto, redraw = () => pinta(box);
    box.appendChild(field('Criatura', sel((ab ? [['+' + ab.proyecto, 'Continuar con «' + ab.n + '» · lleva ' + ab.acc + ', tiene que superar ' + ab.total]] : []).concat(L.map(id => [id, nombre(id)]), [['', 'Otra, sin ficha en la saga']]), sig ? '+' + ab.proyecto : w.cria, v => {
      if (v[0] === '+') { w.proyecto = v.slice(1); w.modo = ab.modo || w.modo; } else { w.proyecto = ''; w.cria = v; }
      redraw();
    }), null, 'req'));
    if (!sig && !(w.cria && S.pj[w.cria])) {
      box.appendChild(h('div', { class: 'fld-row' }, [field('Cuál es', inp(w.n, v => { w.n = v; upd(); }, { placeholder: 'Un lobo del Moncayo, un halcón…' }), null, 'req'),
        field('Qué es', sel([['m', 'Una bestia mundana'], ['p', 'Una criatura con Poder']], w.mund === false ? 'p' : 'm', v => { w.mund = v === 'm'; redraw(); }))]));
      box.appendChild(w.mund === false ? h('div', { class: 'fld-row' }, [num('Su Poder', 'poder', null, { min: '1' }), field('Su Forma', sel(FORMAS, w.forma || 'Animal', v => { w.forma = v; upd(); }))])
        : num('Su Puntuación de Confianza', 'conf', 'Las del Bestiario la traen; muchas tienen 0.', { min: '0' }));
    }
    if (modos().length > 1) { calcula(); box.appendChild(field('Cómo la doma', sel(modos(), w.modo, v => { w.modo = v; redraw(); }))); } else calcula();
    if (w.modo === 'mago') box.appendChild(h('div', { class: 'fld-row' }, [field('Texto de Laboratorio de otra doma', sel([['', 'Ninguno'], ['guia', 'De la misma Forma, como guía'], ['replica', 'De la misma especie, para replicarlo']], w.texto || '', v => { w.texto = v; redraw(); })),
      w.texto ? num('Nivel del texto', 'textoNv', null, { min: '1' }) : num('Otros bonos al Total', 'otros')]));
    if (w.modo === 'maestro') box.appendChild(h('div', { class: 'fld-row' }, [num('Poder de ' + pj.nombre, 'propio', 'Si no tiene, cuenta su Conocimiento Mágico.', { min: '0' }),
      h('label', { class: 'chk' }, [h('input', { type: 'checkbox', checked: w.misma ? true : null, onchange: ev => { w.misma = ev.target.checked; upd(); } }), h('span', { text: 'Su Poder es de la misma Forma que la criatura' })])]));
    box.append(cuantas, res);
    upd();
  }
  /* a season more with an animal already tamed. A magus who tamed it himself has its Lab Text, that does without the Ability */
  const conTexto = y => { const x = Object.values(S.av).find(z => z && z.pj === pjId && z.dom && z.dom.que === 'domar' && z.dom.fin && z.dom.modo === 'mago' && (z.dom.cria ? 'c-' + z.dom.cria : 'p-' + z.dom.proyecto) === y.k);
    return !!x && labTotal(pj, base, 'Rego', x.dom.mund ? 'Animal' : x.dom.forma || 'Animal', { pjId: pjId }).total >= numv(x.dom.total); };
  const elegibles = que => [...antes().values()].filter(y => (que === 'lealtad' ? y.por === pjId && y.leal < 3 : true) && (ma > 0 || conTexto(y)));
  function drawMas(box) {
    const w = d.dom, L = elegibles(w.que);
    if (!L.length) { w.doma = ''; box.appendChild(h('p', { class: 'note', text: ma <= 0 ? 'Hace falta la Habilidad Manejo de animales.' : w.que === 'lealtad' ? 'No hay ningún animal domado que le sea leal y pueda subir (el máximo es +3).' : 'Todavía no hay ningún animal domado.' })); return; }
    if (!L.some(y => y.k === w.doma)) w.doma = L[0].k;
    const res = h('p', { class: 'lab-ok', 'aria-live': 'polite' }), y = () => L.find(x => x.k === w.doma);
    const gente = Object.keys(S.pj).filter(id => S.pj[id].tipo !== 'Criatura' && S.pj[id].activo !== false && id !== y().por).sort((p, q) => (p === pjId ? -1 : q === pjId ? 1 : nombre(p).localeCompare(nombre(q), 'es')));
    if (w.que === 'ganar' && !gente.includes(w.para)) w.para = gente[0] || '';
    const upd = () => { res.textContent = w.que === 'lealtad' ? 'Al terminar la estación, su Leal sube a ' + sL(y().leal + 1) + '.' : 'Al terminar la estación, ' + nCant(y()) + ' es leal a ' + nombre(w.para) + ' (Leal ' + sL(y().leal) + ')' + (w.para !== pjId ? ', que tiene que estar presente toda la estación' : '') + '.'; };
    box.appendChild(h('div', { class: 'fld-row' }, [field('Animal', sel(L.map(x => [x.k, nCant(x) + ' · Leal ' + sL(x.leal) + ' a ' + nombre(x.por)]), w.doma, v => { w.doma = v; pinta(box); })),
      w.que === 'ganar' ? field('Pasa a ser leal a', sel(gente.map(id => [id, nombre(id)]), w.para, v => { w.para = v; upd(); })) : h('span')]));
    box.appendChild(res);
    upd();
  }
  function pinta(box) {
    const w = d.dom;
    box.replaceChildren(field('Qué hace', sel([['domar', 'Domar a una criatura'], ['lealtad', 'Hacer más leal a un animal domado'], ['ganar', 'Cambiar a quién es leal un animal domado']], w.que, v => { w.que = v; pinta(box); })));
    if (w.que === 'domar') drawDomar(box); else drawMas(box);
    box.appendChild(h('details', {}, [h('summary', { text: 'Domar criaturas («Reinos de Poder: La Magia», págs. 98-101)' })].concat(TXT.map(fh))));
  }
  function draw(box) {
    if (!d.dom) { const ab = abierta(); d.dom = ab ? { que: 'domar', proyecto: ab.proyecto, modo: ab.modo } : {}; }
    d.dom = Object.assign({ que: 'domar', proyecto: '', cria: '', n: '', mund: true, conf: 0, poder: '', forma: 'Animal', modo: '', texto: '', textoNv: '', otros: '', cant: 1, doma: '', para: '' }, d.dom);
    pinta(box);
  }
  function collect() {
    const w = d.dom;
    if (w.que !== 'domar') {
      const y = elegibles(w.que).find(x => x.k === w.doma);
      if (!y) return { error: 'Elige el animal domado.' };
      if (w.que === 'ganar' && !S.pj[w.para]) return { error: 'Elige a quién va a ser leal.' };
      return { out: { dom: Object.assign({ que: w.que, doma: y.k, n: nCant(y), fin: true }, w.que === 'ganar' ? { para: w.para } : { leal: y.leal + 1 }) }, add: [] };
    }
    const r = calcula(), c = r.c;
    if (r.req.length) return { error: r.req[0] };
    const o = { que: 'domar', proyecto: w.proyecto || 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cria: c.cria, n: c.n, mund: c.mund, forma: c.mund ? 'Animal' : c.forma, modo: w.modo, puntos: r.pts, acumulado: r.acc, total: r.P, leal: c.leal, fin: r.fin };
    if (c.mund) o.conf = c.conf; else o.poder = c.poder;
    if (w.modo === 'mago' && w.texto) { o.texto = w.texto; o.textoNv = Math.max(0, numv(w.textoNv)); }
    if (w.modo === 'mago' && numv(w.otros)) o.otros = numv(w.otros);
    if (w.modo === 'maestro' && numv(w.propio)) { o.propio = numv(w.propio); if (w.misma) o.misma = true; }
    if (r.fin && r.cant > 1) o.cant = r.cant;
    return { out: { dom: o }, add: [], mal: r.mal };
  }
  /* the card's line (elegiractividad.js) */
  function hay() {
    const ab = abierta();
    return { sigue: ab, txt: ab ? '«' + ab.n + '»: lleva ' + ab.acc + ', tiene que superar ' + ab.total : esMago(pj) || ma > 0 ? MA + ' ' + ma : '', no: esMago(pj) || esMaestro(pj) || ma > 0 ? '' : 'Hace falta la Habilidad Manejo de animales.' };
  }
  return { draw, collect, hay };
}
/* one line for the foot of the window and the description */
const domaTxt = (o, corto) => (o.que === 'domar' ? (corto ? 'Domar a ' + o.n : o.fin ? 'termina de domar a ' + o.n + (o.cant > 1 ? ' (' + o.cant + ')' : '') : o.n + ': lleva ' + o.acumulado + ', tiene que superar ' + o.total)
  : o.que === 'lealtad' ? (corto ? 'Hacer más leal a ' + o.n : o.n + ' sube a Leal ' + sL(o.leal)) : corto ? 'Pasar la lealtad de ' + o.n + ' a ' + nombre(o.para) : o.n + ' pasa a ser leal a ' + nombre(o.para));

export { domadasDe, domaDeCria, domaPanel, domasHasta, domaTxt, penDon, TIPO_DOMA };
