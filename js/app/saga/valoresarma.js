/* Los valores de un arma, un escudo o una armadura de la armería: el desplegable con las mundanas (el libro básico, «Alianzas» y Lords of
   Men), que pone los básicos, y sus cifras, que se pueden mejorar. Lo usan el editor de la armería (armeria.js) y la actividad «crear un
   objeto mágico» (actividades.js); quien equipa la pieza tiene esos valores (equipo.js, conArsenal). */
import { h, norm } from '../base.js';
import { field, inp, sel } from './core.js';
import { basesArs, CAMPOS_ST, claseArs, HABS, stBase, stDe } from './equipo.js';

/* ---------- the figures of a weapon, shield or armour */
const cifra = v => (v === '' || v == null ? '—' : String(v).replace('-', '−'));
function stTxt(x) {
  const st = stDe(x);
  return st ? CAMPOS_ST[claseArs(x.tipo)].filter(([k]) => !((k === 'alc' || k === 'fue') && (st[k] === '' || st[k] == null))).map(([k, t]) => (k === 'hab' ? st.hab : t + ' ' + cifra(st[k]))).join(' · ') : '';
}
/* which one it is, from the tables (it fills the basic figures), and its figures, which can be bettered; it follows the kind (.ve) */
function campoValores(d, ponNombre) {
  const caja = h('div');
  const pon = (base, cob) => {
    const clase = claseArs(d.tipo);
    const b = stBase(clase, base, cob);
    if (b) { d.base = base; d.cob = b.cob || ''; d.st = Object.assign({}, b); ['coste', 'cob', 'cobs'].forEach(k => { delete d.st[k]; }); } else { d.base = ''; d.st = base ? d.st || {} : null; if (clase === 'armadura' && base) d.cob = d.cob || 'Parcial'; }
  };
  const pinta = () => {
    const clase = claseArs(d.tipo);
    caja.innerHTML = '';
    if (!clase) return;
    const que = { arma: 'Arma', escudo: 'Escudo', armadura: 'Armadura' }[clase], una = clase === 'escudo' ? 'Otro' : 'Otra';
    const val = d.st ? d.base || '*' : '', basico = d.st && d.base ? stBase(clase, d.base, d.cob) : null;
    const op = n => h('option', { value: n, selected: n === val ? true : null }, n);
    const s = h('select', { 'data-k': 'base' }, [h('option', { value: '' }, '— Elige cuál es —')].concat(basesArs(clase).flatMap(([t, L]) => (t ? [h('optgroup', { label: t }, L.map(op))] : L.map(op))),
      [h('option', { value: '*', selected: val === '*' ? true : null }, una + ' (sus valores a mano)')]));
    const otra = k => { pinta(); const c = caja.querySelector('[data-k="' + k + '"]'); if (c) c.focus(); };
    s.addEventListener('change', () => { const v = s.value; pon(v, d.cob); if (v && v !== '*') ponNombre(v); otra('base'); });
    const cob = clase === 'armadura' && d.st ? sel(['Parcial', 'Completa'], d.cob || 'Parcial', v => { if (basico) pon(d.base, v); else d.cob = v; otra('cob'); }, { 'data-k': 'cob', disabled: basico && basico.cobs === 1 ? true : null }) : null;
    caja.appendChild(cob ? h('div', { class: 'fld-row' }, [field(que, s), field('Cobertura', cob, basico && basico.cobs === 1 ? 'Solo existe así.' : null)]) : field(que, s, d.st ? null : 'Elige su versión mundana: quien la equipe tendrá sus valores.'));
    if (!d.st) return;
    const dif = h('p', { class: 'fh', role: 'status' });
    const vuelve = h('button', { type: 'button', class: 'btn ghost', onclick: () => { pon(d.base, d.cob); otra('base'); } }, 'Volver a los valores básicos');
    const compara = () => {
      const st = stDe(d), L = basico ? CAMPOS_ST[clase].filter(([k]) => String(st[k] == null ? '' : st[k]) !== String(basico[k] == null ? '' : basico[k])) : [];
      dif.textContent = !basico ? 'Quien ' + (clase === 'escudo' ? 'lo' : 'la') + ' equipe tendrá estos valores.' : L.length ? 'Cambia respecto a la versión mundana: ' + L.map(([k, t]) => t + ' ' + cifra(basico[k]) + ' → ' + cifra(st[k])).join(', ') + '.'
        : 'Son los valores básicos. Si es mejor que ' + (clase === 'escudo' ? 'uno corriente' : 'una corriente') + ', cámbialos aquí: son los que tendrá quien ' + (clase === 'escudo' ? 'lo' : 'la') + ' equipe.';
      vuelve.style.display = L.length ? '' : 'none';
    };
    caja.appendChild(h('div', { class: 'eq-stats-in' }, CAMPOS_ST[clase].map(([k, t]) => field(t, k === 'hab' ? sel(HABS, d.st.hab || 'Un arma', v => { d.st.hab = v; compara(); })
      : inp(d.st[k] == null ? '' : d.st[k], v => { d.st[k] = v; compara(); }, k === 'alc' ? { class: 'eq-n' } : { class: 'eq-n', type: 'number', step: '1', inputmode: 'numeric', min: k === 'peso' || k === 'prot' ? '0' : null })))));
    caja.append(dif, vuelve);
    compara();
  };
  /* the name says which one it is («Espada corta de hierro»): its basic figures, while nobody has chosen */
  caja.deNombre = n => {
    const clase = claseArs(d.tipo), lim = t => ' ' + norm(String(t || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ', t = lim(n);
    if (!clase || d.st) return;
    const b = basesArs(clase)[0][1].filter(x => t.includes(lim(x))).sort((a, z) => z.length - a.length)[0];
    if (b) { pon(b, d.cob); pinta(); }
  };
  let antes = claseArs(d.tipo);
  caja.ve = () => { const c = claseArs(d.tipo); if (c === antes) return; antes = c; d.base = ''; d.cob = ''; d.st = null; pinta(); };
  pinta();
  return caja;
}
/* what the document keeps of them */
const guardaValores = d => (stDe(d) ? Object.assign({ base: d.base || '', st: stDe(d) }, claseArs(d.tipo) === 'armadura' ? { cob: d.cob || 'Parcial' } : {}) : null);

export { campoValores, guardaValores, stTxt };
