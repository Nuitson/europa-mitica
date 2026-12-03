/* El detalle de una situación de ejemplo de «Alianzas» (data/alianza.json), o de una alianza homebrew de los blogs con el mismo
   formato (data/homebrew/alianzas-pregeneradas.json): su descripción, sus Ventajas y Trabas con el valor de cada una y el balance
   de puntos; las homebrew, además, de dónde sale cada parte y el agradecimiento a cada blog (lo que les falta va aparte, en herramientas/alianzas-homebrew-lo-que-falta.md). Sin dependencias: lo usan la creación de sagas (js/cuenta.js) y la ventana «Alianza pregenerada»
   (saga/alianza.js), para que se vea qué trae cada una antes de elegirla. */
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const PTS = { Mayor: 3, Menor: 1 };

/* sit: una entrada de situaciones; dat: el archivo entero (para buscar cada Ventaja y Traba por su id) */
function detalleSituacion(sit, dat) {
  const root = mk('div', 'sit-det');
  if (!sit) { root.appendChild(mk('p', 'fh', 'Sin situación: la alianza empieza sin Ventajas ni Trabas y las eliges tú en su ficha.')); return root; }
  const porId = {};
  (dat.vt || []).forEach(v => { porId[v.id] = v; });
  root.appendChild(mk('p', 'sit-d', sit.d));
  const v = [], t = [], g = [];
  let pv = 0, pt = 0;
  (sit.vt || []).forEach(x => {
    const e = porId[x.id] || { n: x.id, tipo: x.tipo || '', valor: x.valor || '' };
    const tipo = x.tipo || e.tipo, valor = x.valor || e.valor, n = x.x || 1;
    const li = mk('li', null, e.n + (n > 1 ? ' ×' + n : '') + (x.nota ? ' (' + x.nota + ')' : '') + (valor && tipo !== 'Gratuita' ? ' · ' + valor : ''));
    if (e.r) li.title = e.r;
    if (tipo === 'Ventaja') { v.push(li); pv += (PTS[valor] || 0) * n; }
    else if (tipo === 'Traba') { t.push(li); pt += (PTS[valor] || 0) * n; }
    else g.push(li);
  });
  const col = (titulo, lis, pts) => {
    const c = mk('div', 'sit-col');
    c.appendChild(mk('b', null, titulo + (pts != null ? ' · ' + pts + ' puntos' : '')));
    const ul = mk('ul'); lis.forEach(l => ul.appendChild(l));
    c.appendChild(lis.length ? ul : mk('p', 'fh', 'Ninguna.'));
    return c;
  };
  const cols = mk('div', 'sit-cols');
  cols.appendChild(col('Ventajas', v, pv));
  cols.appendChild(col('Trabas', t, pt));
  root.appendChild(cols);
  if (g.length) root.appendChild(col('Elecciones gratuitas', g, null));
  if (sit.p) root.appendChild(mk('p', 'fh', 'De «Alianzas», pág. ' + sit.p + '. Pasa el ratón por cada una para ver su resumen.'));
  if (sit.fuentes) homebrew(root, sit);
  return root;
}

/* a blog covenant (data/homebrew/alianzas-pregeneradas.json): its data and where each part comes from */
function homebrew(root, sit) {
  const datos = [sit.tribunal ? 'Tribunal: ' + sit.tribunal : '', sit.fundada ? 'fundada en ' + sit.fundada : '', sit.estacion ? 'estación: ' + sit.estacion : '', sit.lugar || '']
    .filter(Boolean).join(' · ');
  if (datos) root.appendChild(mk('p', 'fh', datos + '.'));
  const autores = new Intl.ListFormat('es').format([...new Set(sit.fuentes.map(x => x.a))]);
  const src = mk('p', 'fh sit-hb', 'Homebrew: ' + sit.serie + ', de ' + autores + '. Partes: ');
  sit.fuentes.forEach((x, i) => {
    if (i) src.appendChild(document.createTextNode(' · '));
    const a = mk('a', null, x.p);
    a.href = x.url; a.target = '_blank'; a.rel = 'noopener'; a.title = x.n + ' (' + x.a + ', ' + x.b + ')';
    src.appendChild(a);
  });
  src.appendChild(document.createTextNode('.'));
  root.appendChild(src);
  root.appendChild(gracias(sit.fuentes));
}
/* the thanks to every author, with a link to their blog, as hbThanks in info.js does it (this file has no dependencies):
   «Gracias a A, de su blog, a B, de su blog, y a C, de su blog, por crear y compartir esta alianza…» */
function gracias(fuentes) {
  const p = mk('p', 'hb-thanks'), vistos = new Set(), txt = t => p.appendChild(document.createTextNode(t));
  const gente = fuentes.filter(x => x.a && !vistos.has(x.a) && vistos.add(x.a));
  let open = false; // the last thing written is an aside (the blog) still to close
  txt('Gracias a ');
  gente.forEach((x, i) => {
    if (i) txt((open ? ', ' : i === gente.length - 1 ? ' ' : ', ') + (i === gente.length - 1 ? 'y a ' : 'a '));
    open = false;
    p.appendChild(mk('b', null, x.a));
    if (!x.b) return;
    let site = '';
    try { site = x.url ? new URL(x.url).origin + '/' : ''; } catch (e) { site = ''; }
    txt(', de ');
    if (site) { const a = mk('a', null, x.b); a.href = site; a.target = '_blank'; a.rel = 'noopener'; p.appendChild(a); } else txt(x.b);
    open = true;
  });
  txt((open ? ', ' : ' ') + 'por crear y compartir esta alianza con la comunidad de Ars Magica.');
  return p;
}

/* lo que trae cada nivel de recursos (los del libro básico) */
const RECURSOS = {
  debil: 'Recursos débiles: 200 puntos de construcción (poder bajo).',
  media: 'Recursos medios: 800 puntos de construcción (poder medio).',
  poderosa: 'Recursos poderosos: 2000 puntos de construcción (poder alto).',
  '': 'Sin recursos: el reparto de puntos de construcción queda vacío.'
};

export { detalleSituacion, RECURSOS };
