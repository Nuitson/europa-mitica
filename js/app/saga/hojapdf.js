/* «Imprimir ficha»: the character on the Ars Magica character sheet (Holocubierta 2013, under licence from Atlas Games;
   expanded and made editable by ArsRolica, 2021), filled in from the web's sheet and opened in a new tab, ready to print.
   It stays editable: what the web does not keep (weapons, armour, height…) can still be written in the PDF viewer.

   data/hoja-arm5.pdf and data/hoja-arm5.json come from herramientas/hoja_pdf.py: the sheet with a single xref table, and which
   field (object number) holds each thing, with the encoding and the letter widths of the fields' font (Times-Roman).
   The values go in an incremental update at the end of the file: each field gets its value (/V) and an appearance drawn
   here (/AP), so every viewer shows it and prints it the same way. */
import { ARTS, fmt, h, norm } from '../base.js';
import { ABIL_CATS, CHARS, S } from './state.js';
import { veAl } from './visitas.js';
import { toast } from './core.js';
import { conConfianza, puntuacion } from './confianza.js';
import { nivelHab, abLvl, artLvl, auraLab, calc, curSeason, entriesOf, habLevel, HER, malusOf, humano, manaArt, manaHab, numv, pjCar, quedaArm, sgn, spellTotal, domLvl, auraOculta } from './rules.js';
import { GENERO_TXT, vdLabel, vdNest } from '../creation/rules.js';
import { combate, equipoDe, ropaTxt } from './equipo.js';
import { spellCat } from '../info.js';
import { tamEf } from './virtudesjuego.js';

let CARGA = null;
function cargar() {
  if (!CARGA) CARGA = Promise.all([
    fetch('data/hoja-arm5.json').then(r => { if (!r.ok) throw new Error('hoja-arm5.json: ' + r.status); return r.json(); }),
    fetch('data/hoja-arm5.pdf').then(r => { if (!r.ok) throw new Error('hoja-arm5.pdf: ' + r.status); return r.arrayBuffer(); })
  ]).catch(e => { CARGA = null; throw e; });
  return CARGA;
}

/* ---------- text in the fields' font */
// what the font lacks: its nearest letter
const SUST = { '↳': '-', '→': '-', '·': '·', ' ': ' ', ' ': ' ', ' ': ' ' };
function codes(J, s) {
  if (!J._code) { J._code = new Map(); J.enc.forEach((u, i) => { if (u && i >= 32 && !J._code.has(u)) J._code.set(u, i); }); }
  const out = [];
  for (const ch0 of String(s).replace(/\t/g, ' ')) {
    const ch = SUST[ch0] || ch0;
    let k = J._code.get(ch.codePointAt(0));
    if (k == null) { const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, ''); if (base.length === 1) k = J._code.get(base.codePointAt(0)); }
    out.push(k == null ? 63 : k);   // «?»
  }
  return out;
}
const ancho = (J, cs, fs) => cs.reduce((s, k) => s + (J.w[k] || 500), 0) * fs / 1000;
const hex = cs => cs.map(k => k.toString(16).padStart(2, '0')).join('');
const n2 = x => String(Math.round(x * 100) / 100);
// greedy wrapping, word by word (a word too long for the line is cut)
function partir(J, texto, fs, maxW) {
  const lines = [];
  String(texto).split('\n').forEach(par => {
    let cur = '';
    par.split(/ +/).forEach(w => {
      const t = cur ? cur + ' ' + w : w;
      if (ancho(J, codes(J, t), fs) <= maxW) { cur = t; return; }
      if (cur) lines.push(cur);
      cur = w;
      while (cur.length > 1 && ancho(J, codes(J, cur), fs) > maxW) {
        let i = cur.length - 1;
        while (i > 1 && ancho(J, codes(J, cur.slice(0, i)), fs) > maxW) i--;
        lines.push(cur.slice(0, i)); cur = cur.slice(i);
      }
    });
    lines.push(cur);
  });
  return lines;
}
const PAD = 2, LH = 1.15;
// words of the spell sheet too long for their narrow boxes (Duration, Target, Range): short forms
const ABREV = { 'concentración': 'Conc.', 'momentáneo': 'Mom.', 'momentánea': 'Mom.', 'diámetro': 'Diám.', 'individual': 'Ind.', 'personal': 'Pers.',
  'habitación': 'Hab.', 'estructura': 'Estr.', 'límite': 'Lím.', 'sentido': 'Sent.', 'círculo': 'Círc.', 'vínculo': 'Vínc.', 'arcano': 'Arc.', 'ocular': 'Ocul.' };
/* the appearance of a field with its text. val: a text, or a list (Virtues, equipment…): one per line when they fit, else
   one after another. A box with printed rules (f.rules: their baselines) writes on them; one without, from the top down.
   Returns { s: the content stream, resto: the lines that did not fit (fixed size only) } */
function apariencia(J, f, val) {
  let fs, lines, resto = [], ys = null;
  const maxW = f.w - 2 * PAD;
  // a list one after another: without the dash of what another one grants
  const cands = Array.isArray(val) ? [[val.join('\n'), 8], [val.map(x => x.replace(/^\s*-\s+/, '')).join(' · '), 6.5]] : [[String(val), 6.5]];
  const txt = cands[0][0];
  if (f.multi) {
    const R = f.rules;
    if (R && R.length && !f.size) {
      const pitch = R.length > 1 ? R[0] - R[1] : 14, top = Math.min(10.5, pitch * 0.78);
      busca: for (const [t, min] of cands) for (let z = top; z >= min - 0.01; z -= 0.5) {
        const L = partir(J, t, z, maxW);
        if (L.length <= R.length) { fs = z; lines = L; ys = R.slice(0, L.length); break busca; }
      }
    }
    if (!ys && f.size) {
      fs = f.size; lines = partir(J, txt, fs, maxW);
      const cab = Math.max(1, Math.floor((f.h - 2 * PAD) / (fs * LH)));
      resto = lines.slice(cab); lines = lines.slice(0, cab);
    } else if (!ys) {
      for (fs = 10; fs > 4; fs -= 0.5) { lines = partir(J, txt, fs, maxW); if (lines.length * fs * LH <= f.h - 2 * PAD) break; }
      lines = partir(J, txt, fs, maxW);
      // still too long at the smallest size: the lines that fit, the last one ending in «…» (the whole text stays in /V)
      const cab = Math.max(1, Math.floor((f.h - 2 * PAD) / (fs * LH)));
      if (lines.length > cab) {
        lines = lines.slice(0, cab);
        let u = lines[cab - 1].replace(/[\s.,;:·—-]+$/, '');
        while (u && ancho(J, codes(J, u + '…'), fs) > maxW) u = u.replace(/\s*\S+$/, '').replace(/[\s.,;:·—-]+$/, '');
        lines[cab - 1] = u + '…';
      }
    }
  } else {
    let t = txt, w1 = ancho(J, codes(J, t), 1);
    if (!f.size && w1 * 5.5 > maxW) {
      t = t.split(' ').map(w => ABREV[w.toLowerCase()] || w).join(' ');
      while (t.length > 2 && ancho(J, codes(J, t), 5.5) > maxW) t = t.replace(/\.$/, '').slice(0, -1) + '.';
      w1 = ancho(J, codes(J, t), 1);
    }
    fs = f.size || Math.min(10, (f.h - 2) * 0.75);
    if (!f.size && w1 * fs > maxW) fs = Math.max(4, maxW / w1);
    lines = [t];
  }
  // on rules, the descenders may reach the bottom edge
  let s = '/Tx BMC\nq\n' + (ys ? '0 0 ' + n2(f.w) + ' ' + n2(f.h) : '1 1 ' + n2(f.w - 2) + ' ' + n2(f.h - 2)) + ' re W n\nBT\n/TiRo ' + n2(fs) + ' Tf\n0 g\n';
  if (f.multi) {
    let y = f.h - PAD - fs * 0.86;
    lines.forEach((L, i) => { s += '1 0 0 1 ' + PAD + ' ' + n2(ys ? ys[i] : y) + ' Tm <' + hex(codes(J, L)) + '> Tj\n'; y -= fs * LH; });
  } else {
    const cs = codes(J, lines[0]), tw = ancho(J, cs, fs);
    const x = f.w < 45 ? Math.max(PAD, (f.w - tw) / 2) : PAD;   // the narrow ones, for figures, centred
    s += '1 0 0 1 ' + n2(x) + ' ' + n2((f.h - fs * 0.66) / 2) + ' Tm <' + hex(cs) + '> Tj\n';
  }
  return { s: s + 'ET\nQ\nEMC\n', resto: resto };
}
// a text string for /V: UTF-16 with its mark, so it keeps every letter
const utf16 = s => '<FEFF' + Array.from(String(s), ch => { const c = ch.codePointAt(0); return c > 0xffff ? ch.split('').map(u => u.charCodeAt(0).toString(16).padStart(4, '0')).join('') : c.toString(16).padStart(4, '0'); }).join('').toUpperCase() + '>';

/* ---------- the PDF: the original bytes and an incremental update with the fields filled in.
   vals: Map(object number → text, or a list of lines); trasfondo: [object numbers] that share one long text, page after page */
function rellenar(J, u8, vals, trasfondo) {
  const txt = new TextDecoder('latin1').decode(u8);   // one character per byte: offsets are the same
  const sx = parseInt(txt.slice(txt.lastIndexOf('startxref') + 9).trim(), 10);
  const xm = /^xref\s+(\d+)\s+(\d+)\s*/.exec(txt.slice(sx, sx + 40));
  if (!xm || xm[1] !== '0') throw new Error('la hoja no tiene la tabla xref esperada');
  const nObj = +xm[2], e0 = sx + xm[0].length;
  const off = n => (n < nObj && txt[e0 + 20 * n + 17] === 'n' ? parseInt(txt.substr(e0 + 20 * n, 10), 10) : -1);
  const tr = txt.slice(e0 + 20 * nObj, e0 + 20 * nObj + 400);
  const root = /\/Root\s+(\d+\s+\d+\s+R)/.exec(tr)[1], info = /\/Info\s+(\d+\s+\d+\s+R)/.exec(tr), id = /\/ID\s*(\[[^\]]*\])/.exec(tr);
  const campo = n => {
    const o = off(n);
    if (o < 0) throw new Error('falta el campo ' + n);
    const t = txt.slice(o, txt.indexOf('endobj', o)), d = t.slice(t.indexOf('<<'), t.lastIndexOf('>>') + 2);
    const r = /\/Rect\s*\[([^\]]+)\]/.exec(d)[1].trim().split(/\s+/).map(Number);
    const da = /\/DA\s*\(([^)]*)\)/.exec(d), sz = da && /([\d.]+)\s+Tf/.exec(da[1]);
    return { d: d, rules: (J.renglones || {})[n] || null, w: Math.abs(r[2] - r[0]), h: Math.abs(r[3] - r[1]), multi: !!(numv((/\/Ff\s+(\d+)/.exec(d) || [])[1]) & 4096), size: sz ? +sz[1] : 0 };
  };
  // the long text: as many lines as fit in each page's field, the rest in the next one
  const todo = new Map(vals);
  if (trasfondo && trasfondo.texto) {
    let resto = String(trasfondo.texto);
    trasfondo.campos.forEach(n => {
      if (!resto) return;
      const f = campo(n), lines = partir(J, resto, f.size || 10, f.w - 2 * PAD), cab = Math.max(1, Math.floor((f.h - 2 * PAD) / ((f.size || 10) * LH)));
      todo.set(n, lines.slice(0, cab).join('\n'));
      resto = lines.slice(cab).join('\n');
    });
  }
  let pos = u8.length, next = nObj;
  const parts = [], xref = [];
  const put = s => { parts.push(s); pos += s.length; };
  if (u8[u8.length - 1] !== 10) put('\n');
  todo.forEach((val, n) => {
    if (val == null || (Array.isArray(val) ? !val.length : String(val).trim() === '')) return;
    const f = campo(n), ap = apariencia(J, f, Array.isArray(val) ? val : String(val)), apN = next++;
    if (Array.isArray(val)) val = val.join('\n');
    const d = f.d.replace(/\/AP\s*<<[^>]*>>/, '').replace(/\/V\s*(\((?:\\.|[^\\)])*\)|<[^>]*>)/, '');
    xref.push([n, pos]); put(n + ' 0 obj\n' + d.slice(0, -2) + '/V' + utf16(val) + '/AP<</N ' + apN + ' 0 R>>>>\nendobj\n');
    xref.push([apN, pos]); put(apN + ' 0 obj\n<</Type/XObject/Subtype/Form/BBox[0 0 ' + n2(f.w) + ' ' + n2(f.h) + ']/Resources<</Font<</TiRo ' + J.font + ' 0 R>>>>/Length ' + ap.s.length + '>>\nstream\n' + ap.s + '\nendstream\nendobj\n');
  });
  xref.sort((a, b) => a[0] - b[0]);
  const at = pos;
  let x = 'xref\n';
  for (let i = 0; i < xref.length;) {
    let j = i;
    while (j + 1 < xref.length && xref[j + 1][0] === xref[j][0] + 1) j++;
    x += xref[i][0] + ' ' + (j - i + 1) + '\n' + xref.slice(i, j + 1).map(([, o]) => String(o).padStart(10, '0') + ' 00000 n\r\n').join('');
    i = j + 1;
  }
  put(x + 'trailer\n<</Size ' + next + '/Root ' + root + (info ? '/Info ' + info[1] : '') + (id ? '/ID' + id[1] : '') + '/Prev ' + sx + '>>\nstartxref\n' + at + '\n%%EOF\n');
  return new Blob([u8, new TextEncoder().encode(parts.join(''))], { type: 'application/pdf' });
}

/* ---------- what goes in each field */
const num = v => (v < 0 ? '−' + Math.abs(v) : String(v));
function valores(J, pj, id) {
  pj = humano(pj);   // on paper, the character's own shape
  const c = calc(pj, entriesOf(id)), [ca] = curSeason(), saga = (window.EM_WEB && window.EM_WEB.saga) || {};
  const F = J.campos, V = new Map();
  const put = (n, v) => {
    if (n == null || v == null) return;
    if (Array.isArray(v)) { v = v.map(x => String(x).trim()).filter(Boolean); if (v.length) V.set(n, v); return; }
    if (String(v).trim() !== '') V.set(n, String(v).trim());
  };
  const car = pjCar(pj), ch = n => numv(car[n]), hl = n => habLevel(c, n);
  // page 1: the character
  put(F.personaje, pj.nombre); put(F.jugador, pj.jugador); put(F.saga, saga.nombre); put(F.anio, ca);
  put(F.casa, pj.casa); put(F.alianza, saga.alianza);
  const nac = parseInt(pj.nacimiento, 10);
  if (nac && ca >= nac) put(F.edad, ca - nac);
  put(F.nacimiento, pj.nacimiento);
  put(F.tam, num(tamEf(pj)));
  put(F.confianza, conConfianza(pj) ? num(puntuacion(pj).v) : pj.confianza != null && pj.confianza !== '' ? num(numv(pj.confianza)) : '');
  put(F.informidad, abLvl(c.inf) + (c.inf ? ' (' + fmt(c.inf) + ')' : ''));
  put(F.efEdad, pj.aparenta);
  put(F.sexo, GENERO_TXT[pj.genero]);
  put(F.lugar, pj.creacion && pj.creacion.tierra);
  put(F.titulo, pj.tipo);
  put(F.impronta, pj.impronta);
  CHARS.forEach((n, i) => { if (J.car[i]) put(J.car[i][1], num(ch(n))); });
  // Virtues and Flaws, with what each grants under it and the player's note
  const tree = vdNest(pj);
  const vd = col => tree[col].map(it => {
    const x = it.x, det = String(x.detalle || '').trim(), val = [String(x.valor || '').toLowerCase(), it.clase !== col ? it.clase : ''].filter(Boolean).join(', ');
    return (it.depth ? '   '.repeat(it.depth - 1) + '- ' : '') + vdLabel(x, pj.genero) + (val ? ' (' + val + ')' : '') + (det ? ': ' + det : '');
  });
  put(F.virtudes, vd('virtud')); put(F.defectos, vd('defecto'));
  // Abilities, by category; the Reputations go to their own table
  const cat = x => { const i = ABIL_CATS.indexOf(x.cat); return i < 0 ? 99 : i; };
  const habs = c.hab.filter(x => x.xp > 0 && x.cat !== 'Reputaciones').sort((a, b) => cat(a) - cat(b) || a.n.localeCompare(b.n, 'es'));
  // a table's rows; when the list is longer, the last row says how many more there are (in column «col», the name's)
  const filas = (rows, list, fill, col) => list.forEach((x, i) => {
    if (i >= rows.length) return;
    if (i === rows.length - 1 && list.length > rows.length) { put(rows[i][col || 0], 'y ' + (list.length - i) + ' más: ver la web'); return; }
    fill(rows[i], x);
  });
  filas(J.hab, habs, (r, x) => { put(r[0], fmt(x.xp)); put(r[1], x.n); put(r[2], x.esp); put(r[3], nivelHab(x.n, x.xp, c.hab) + manaHab(c, x.n)); }, 1);
  // page 2: Personality, Reputations, wounds, equipment
  filas(J.pers, (pj.personalidad || []).filter(t => t && String(t.n || '').trim()), (r, t) => { put(r[0], t.n); put(r[1], sgn(numv(t.v))); });
  filas(J.rep, c.hab.filter(x => x.xp > 0 && x.cat === 'Reputaciones'), (r, x) => { put(r[0], x.n); put(r[1], x.esp); put(r[2], abLvl(x.xp)); });
  const rr = Math.max(1, 5 + tamEf(pj)), rg = [[1, rr], [rr + 1, 2 * rr], [2 * rr + 1, 3 * rr], [3 * rr + 1, 4 * rr], [4 * rr + 1, null]];
  put(F.heridas, 'Por daño, con Tamaño ' + num(tamEf(pj)) + ': ' + HER.map(([, n, p], i) => n + ' ' + (rg[i][1] == null ? rg[i][0] + '+' : rg[i][0] + '–' + rg[i][1]) + (p ? ' (' + num(p) + ')' : '')).join(' · ') + '.');
  // the Equipo tab (saga/equipo.js): weapons with their totals, armour, soak, load, and what else they carry
  const eq = equipoDe(pj), cb = combate(pj, c, eq), Fc = cb.car;
  if (J.armas) filas(J.armas, cb.armas, (r, a) => {
    const w = a.w;
    if (w.libro) { [w.t, '', '', '', a.ini, '', a.hab, '', a.ata, '', a.hab, '', a.def, '', '', a.dan, '', ''].forEach((v, i) => put(r[i], typeof v === 'number' ? num(v) : v == null ? '—' : v)); return; }   // (of a creature, only its totals)
    [w.n || w.t, Fc('Rapidez'), w.ini, cb.carga, a.ini, Fc('Destreza'), a.hab, w.ata, a.ata, Fc('Rapidez'), a.hab, w.def + a.escudo, a.def, Fc('Fuerza'), w.dan, a.dan, w.peso, w.alc]
      .forEach((v, i) => put(r[i], typeof v === 'number' ? num(v) : v));
  });
  if (eq.armadura) { put(F.armadura, [eq.armadura.n || eq.armadura.t, eq.armadura.n && eq.armadura.t ? eq.armadura.t : '', eq.armadura.cob.toLowerCase(), 'protección ' + eq.armadura.prot, eq.armadura.mag].filter(Boolean).join(', ')); put(F.pesoArm, eq.armadura.peso); }
  put(F.aguante, num(cb.soak));
  if (cb.peso) put(F.carga, cb.peso + (cb.carga ? ' (carga ' + cb.carga + ')' : ''));
  const quien = norm(String(pj.nombre || '').split(/\s+/)[0] || '');
  const lleva = quien.length >= 3 ? Object.values(S.arm || {}).filter(x => x && x.n && quedaArm(x) && norm(x.donde || '').split(/[^a-z0-9]+/).includes(quien)) : [];
  const di = eq.dinero, bolsa = [di.l ? di.l + ' libras' : '', di.s ? di.s + ' sueldos' : '', di.d ? di.d + ' dineros' : ''].filter(Boolean).join(', ');
  put(F.equipo, [eq.escudo ? 'Escudo: ' + (eq.escudo.n || eq.escudo.t) + ' (Def ' + num(eq.escudo.def) + ')' : '']
    .concat(eq.mochila.map(x => x.n + (x.cant > 1 ? ' (×' + x.cant + ')' : '') + (x.d ? ': ' + x.d : '')))
    .concat(lleva.map(x => x.n + (x.cant !== '' && x.cant != null && numv(x.cant) !== 1 ? ' (×' + numv(x.cant) + ')' : '') + ' (armería)'))
    .concat([bolsa ? 'Bolsa: ' + bolsa : '', ropaTxt(eq.ropa)]));
  // page 3: the magus
  if (ARTS.some(a => c.arts[a] > 0) || /^(Magus|Maga|Aprendiz)$/.test(pj.tipo || '')) {
    put(F.casaM, pj.casa); put(F.alianzaM, saga.alianza);
    ARTS.forEach(a => { const r = J.artes[a]; if (!r) return; put(r[0], fmt(c.arts[a])); put(r[1], artLvl(c.arts[a]) + manaArt(c, a)); });
    const int = ch('Inteligencia'), per = ch('Percepción'), vit = ch('Vitalidad'), rap = ch('Rapidez');
    const tm = hl('Teoría Mágica'), prec = hl('Precisión'), aten = hl('Atención'), conc = hl('Concentración'), parma = hl('Parma Mágica'), labS = auraLab(c, id), aura = labS.v, tapada = labS.al ? !veAl(labS.al, 'aura') : auraOculta(true);   // (hidden: its boxes stay blank)
    [[F.labInt, int], [F.labTeo, tm], [F.labAura, tapada ? null : aura], [F.labTot, tapada ? null : int + tm + aura], [F.visLim, tm * 2],
      [F.rapRap, rap], [F.rapPrec, prec], [F.rapTot, rap + prec], [F.efPer, per], [F.efAten, aten], [F.efTot, per + aten],
      [F.apPer, per], [F.apPrec, prec], [F.apTot, per + prec], [F.coVit, vit], [F.coConc, conc], [F.coTot, vit + conc],
      [F.parma, parma], [F.resTot, parma * 5], [F.muInt, int], [F.muPrec, prec], [F.muTot, int + prec]].forEach(([n, v]) => { if (v != null) put(n, num(v)); });
    const vis = Object.entries(pj.vis || {}).map(([a, n]) => [a, Math.max(0, Math.round(numv(n)))]).filter(([a, n]) => ARTS.includes(a) && n);
    filas(J.vis, vis, (r, [a, n]) => { put(r[0], a); put(r[1], n); });
    // spells: the Bonus is the Casting Total without aura, wounds or fatigue; the Notes box, the sheet's note and then
    // the description (the one written for the saga, else the catalogue's, as in the card the web opens: info.js)
    const descDe = s => { const cat = spellCat(s); return String(String(s.desc || '').trim() || (cat && cat.desc) || '').replace(/\s+/g, ' ').trim(); };
    filas(J.hz, (pj.hechizos || []).filter(s => s && String(s.n || '').trim()), (r, s) => {
      const tot = spellTotal(pj, c, s, 0, false), m = domLvl(c, s);
      put(r[0], s.n); put(r[1], s.forma); put(r[2], s.tec); put(r[3], s.nivel); put(r[4], tot == null ? '' : num(tot - malusOf(pj)));
      put(r[5], s.alc); put(r[6], s.dur); put(r[7], s.obj); put(r[9], m ? 'Maestría ' + m : '');
      put(r[10], [String(s.nota || '').trim(), descDe(s)].filter(Boolean).join(' · '));
    });
  }
  return V;
}

/* the button: the window opens with the click (opened later, the browser would block it) and receives the PDF when it is ready */
async function imprimirHoja(id) {
  const pj = S.pj[id];
  if (!pj) return;
  const win = window.open('', '_blank');
  if (win) try { win.document.title = 'Hoja de ' + (pj.nombre || 'personaje'); win.document.body.textContent = 'Preparando la hoja de ' + (pj.nombre || 'personaje') + '…'; } catch (e) { /* not ours to write */ }
  try {
    const [J, buf] = await cargar();
    const texto = [pj.concepto, pj.notas].map(t => String(t || '').trim()).filter(Boolean).join('\n\n');
    const blob = rellenar(J, new Uint8Array(buf), valores(J, pj, id), { campos: J.tras, texto: texto });
    const url = URL.createObjectURL(blob);
    if (win && !win.closed) win.location.href = url;
    else {
      const a = h('a', { href: url, download: (pj.nombre || 'personaje') + ' - hoja de personaje.pdf' });
      document.body.appendChild(a); a.click(); a.remove();
    }
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) {
    if (win && !win.closed) win.close();
    toast('No se ha podido preparar la hoja: ' + (e && e.message || e));
  }
}

export { imprimirHoja, rellenar, valores, cargar };
