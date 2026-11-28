/* Leer el texto (y las imágenes) de un documento en el navegador, sin nada de fuera: lo usa el importador de la crónica.
   leerDocumento(file) → { pars: [{ t: texto, h: nivel de título (0 si no lo es) } | { img: Blob }], aviso }
   - .txt, .md: líneas en blanco entre párrafos; «# Título» es un título.
   - .docx (Word) y .odt (LibreOffice): son un ZIP; se descomprime con DecompressionStream y se lee su XML, con los
     títulos (estilos Título/Heading) y las imágenes en su sitio.
   - .doc (Word 97-2003): el archivo compuesto de Microsoft; el texto sale de la tabla de piezas del documento
     (sin títulos ni imágenes).
   - .rtf: sin las órdenes de formato. .html: sus párrafos, títulos e imágenes incrustadas. */

const TXT_EXT = /\.(txt|md|markdown|text)$/i;
const EXTS = ['.txt', '.md', '.doc', '.docx', '.odt', '.rtf', '.html', '.htm'];
const esDocumento = f => /\.(txt|md|markdown|text|doc|docx|odt|rtf|html?)$/i.test(f.name) || /^text\//.test(f.type);
const limpia = s => String(s || '').replace(/[\u0000-\u0008\u000e-\u001f]/g, '').replace(/[ \t ]+/g, ' ').trim();

/* ---------- plain text and Markdown */
function deTexto(s) {
  const pars = [];
  String(s).replace(/\r\n?/g, '\n').split(/\n\s*\n/).forEach(b => {
    const l = b.trim();
    if (!l) return;
    const m = l.match(/^(#{1,6})\s+(.+)$/);
    if (m && !m[2].includes('\n')) pars.push({ t: limpia(m[2].replace(/[*_]/g, '')), h: m[1].length });
    else pars.push({ t: limpia(l.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\n/g, ' ')), h: 0 });
  });
  return pars;
}

/* ---------- ZIP (.docx, .odt): the central directory, and each file inflated */
async function inflar(bytes) {
  if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no sabe descomprimir: actualízalo o guarda el documento como .txt');
  const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function zip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let e = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('No es un documento válido (le falta el índice del ZIP)');
  const n = dv.getUint16(e + 10, true);
  let p = dv.getUint32(e + 16, true);
  const files = new Map(), dec = new TextDecoder('utf-8');
  for (let i = 0; i < n; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const metodo = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    files.set(name, { metodo: metodo, csize: csize, local: local });
    p += 46 + nl + xl + cl;
  }
  return {
    has: name => files.has(name),
    names: () => [...files.keys()],
    async bytes(name) {
      const f = files.get(name);
      if (!f) return null;
      const q = f.local, ini = q + 30 + dv.getUint16(q + 26, true) + dv.getUint16(q + 28, true);
      const data = u8.subarray(ini, ini + f.csize);
      return f.metodo === 0 ? data.slice() : inflar(data);
    },
    async text(name) { const b = await this.bytes(name); return b ? dec.decode(b) : null; }
  };
}
const IMG_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };
const mimeDe = n => IMG_MIME[(String(n).split('.').pop() || '').toLowerCase()] || null;
const xml = s => new DOMParser().parseFromString(s, 'application/xml');
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
async function deDocx(buf) {
  const z = zip(buf);
  const doc = await z.text('word/document.xml');
  if (!doc) throw new Error('No es un documento de Word (.docx)');
  // the images: their file by the relation id
  const rels = new Map();
  const r = await z.text('word/_rels/document.xml.rels');
  if (r) [...xml(r).getElementsByTagName('Relationship')].forEach(x => rels.set(x.getAttribute('Id'), x.getAttribute('Target')));
  const D = xml(doc), pars = [];
  const body = D.getElementsByTagNameNS(W, 'body')[0];
  if (!body) return pars;
  const dentro = p => { for (let a = p.parentNode; a; a = a.parentNode) if (a.namespaceURI === W && a.localName === 'p') return true; return false; };
  for (const p of body.getElementsByTagNameNS(W, 'p')) {
    if (dentro(p)) continue;   // a text box inside a paragraph is read with it
    let t = '';
    const imgs = [];
    p.querySelectorAll('*').forEach(el => {
      if (el.namespaceURI === W && el.localName === 't') t += el.textContent;
      else if (el.namespaceURI === W && el.localName === 'tab') t += ' ';
      else if (el.namespaceURI === W && (el.localName === 'br' || el.localName === 'cr')) t += ' ';
      // a picture: a:blip (r:embed) in the new format, v:imagedata (r:id) in the old one
      else if (el.localName === 'blip' || el.localName === 'imagedata') {
        const a = [...el.attributes].find(x => (x.localName === 'embed' || x.localName === 'id') && rels.has(x.value));
        if (a) imgs.push(rels.get(a.value));
      }
    });
    // a heading: its style (Heading 1, Título 1, which a Spanish Word writes «Ttulo1») or its outline level
    const st = p.getElementsByTagNameNS(W, 'pStyle')[0], sv = st ? st.getAttribute('w:val') || '' : '';
    const ol = p.getElementsByTagNameNS(W, 'outlineLvl')[0];
    let hlev = 0;
    const m = sv.match(/(heading|t\w{0,2}tulo)\s*(\d)/i);
    if (m) hlev = Number(m[2]) || 1; else if (/^(title|t\w{0,2}tulo)$/i.test(sv)) hlev = 1; else if (ol && Number(ol.getAttribute('w:val')) < 9) hlev = Number(ol.getAttribute('w:val')) + 1;
    for (const target of imgs) {
      const path = 'word/' + target.replace(/^\/?word\//, '').replace(/^\.\//, '');
      const mime = mimeDe(path), b = mime && await z.bytes(path);
      if (b) pars.push({ img: new Blob([b], { type: mime }) });
    }
    if (limpia(t)) pars.push({ t: limpia(t), h: hlev });
  }
  return pars;
}
const TX = 'urn:oasis:names:tc:opendocument:xmlns:text:1.0', DR = 'urn:oasis:names:tc:opendocument:xmlns:drawing:1.0';
async function deOdt(buf) {
  const z = zip(buf);
  const c = await z.text('content.xml');
  if (!c) throw new Error('No es un documento de LibreOffice (.odt)');
  const D = xml(c), pars = [];
  const texto = el => {
    let t = '';
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) t += n.nodeValue;
      else if (n.namespaceURI === TX && n.localName === 's') t += ' '.repeat(Number(n.getAttributeNS(TX, 'c')) || 1);
      else if (n.namespaceURI === TX && (n.localName === 'tab' || n.localName === 'line-break')) t += ' ';
      else if (n.nodeType === 1 && !(n.namespaceURI === TX && n.localName === 'note')) t += texto(n);
    });
    return t;
  };
  const todos = D.getElementsByTagName('*');
  for (const el of todos) {
    if (el.namespaceURI === DR && el.localName === 'image') {
      const href = [...el.attributes].find(a => a.localName === 'href')?.value || '';
      const mime = mimeDe(href), b = mime && await z.bytes(href);
      if (b) pars.push({ img: new Blob([b], { type: mime }) });
    } else if (el.namespaceURI === TX && (el.localName === 'p' || el.localName === 'h')) {
      // a paragraph inside another (a frame, a note) is read with its own
      if (el.parentNode && el.parentNode.namespaceURI === TX && (el.parentNode.localName === 'p' || el.parentNode.localName === 'h')) continue;
      const t = limpia(texto(el));
      if (t) pars.push({ t: t, h: el.localName === 'h' ? Number(el.getAttributeNS(TX, 'outline-level')) || 1 : 0 });
    }
  }
  return pars;
}

/* ---------- .doc (Word 97-2003): the compound file, its WordDocument and table streams, and the piece table */
function cfb(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  if (dv.getUint32(0, true) !== 0xE011CFD0 || dv.getUint32(4, true) !== 0xE11AB1A1) throw new Error('No es un documento de Word (.doc)');
  const ss = 1 << dv.getUint16(0x1E, true), mss = 1 << dv.getUint16(0x20, true);
  const nFat = dv.getUint32(0x2C, true), dir0 = dv.getUint32(0x30, true), cutoff = dv.getUint32(0x38, true);
  const mfat0 = dv.getUint32(0x3C, true), difat0 = dv.getUint32(0x44, true), nDifat = dv.getUint32(0x48, true);
  const off = s => (s + 1) * ss;
  const fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(0x4C + i * 4, true));
  let d = difat0;
  for (let k = 0; k < nDifat && fatSecs.length < nFat && d < 0xFFFFFFFA; k++) {
    for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(off(d) + i * 4, true));
    d = dv.getUint32(off(d) + ss - 4, true);
  }
  const fat = [];
  fatSecs.forEach(s => { for (let i = 0; i < ss / 4; i++) fat.push(dv.getUint32(off(s) + i * 4, true)); });
  const cadena = (s, t) => { const out = []; let g = 0; while (s < 0xFFFFFFFA && s < t.length && g++ < 1e6) { out.push(s); s = t[s]; } return out; };
  const leer = (start, size) => {
    const out = new Uint8Array(size);
    let p = 0;
    for (const s of cadena(start, fat)) { const n = Math.min(ss, size - p); if (n <= 0) break; out.set(u8.subarray(off(s), off(s) + n), p); p += n; }
    return out;
  };
  const secsDir = cadena(dir0, fat), dir = new Uint8Array(secsDir.length * ss);
  secsDir.forEach((s, i) => dir.set(u8.subarray(off(s), off(s) + ss), i * ss));
  const ddv = new DataView(dir.buffer), entradas = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const nl = ddv.getUint16(o + 0x40, true);
    if (!nl) continue;
    let name = '';
    for (let i = 0; i < nl - 2; i += 2) name += String.fromCharCode(ddv.getUint16(o + i, true));
    entradas.push({ name: name, type: dir[o + 0x42], start: ddv.getUint32(o + 0x74, true), size: ddv.getUint32(o + 0x78, true) });
  }
  const root = entradas.find(e => e.type === 5);
  const mini = root ? leer(root.start, root.size) : new Uint8Array(0);
  const mfat = [];
  cadena(mfat0, fat).forEach(s => { for (let i = 0; i < ss / 4; i++) mfat.push(dv.getUint32(off(s) + i * 4, true)); });
  const leerMini = (start, size) => {
    const out = new Uint8Array(size);
    let p = 0;
    for (const s of cadena(start, mfat)) { const n = Math.min(mss, size - p); if (n <= 0) break; out.set(mini.subarray(s * mss, s * mss + n), p); p += n; }
    return out;
  };
  return name => {
    const e = entradas.find(x => x.name === name && x.type === 2);
    if (!e) return null;
    return e.size < cutoff ? leerMini(e.start, e.size) : leer(e.start, e.size);
  };
}
function deDoc(buf) {
  const stream = cfb(buf);
  const wd = stream('WordDocument');
  if (!wd) throw new Error('No es un documento de Word (.doc)');
  const w = new DataView(wd.buffer);
  if (w.getUint16(0, true) !== 0xA5EC) throw new Error('No es un documento de Word 97 o posterior');
  const flags = w.getUint16(0x0A, true);
  if (flags & 0x0100) throw new Error('El documento está protegido con contraseña');
  const tbl = stream(flags & 0x0200 ? '1Table' : '0Table');
  if (!tbl) throw new Error('No se encuentra el texto del documento');
  const tv = new DataView(tbl.buffer);
  const ccpText = w.getUint32(0x4C, true), fcClx = w.getUint32(0x01A2, true), lcbClx = w.getUint32(0x01A6, true);
  const cp1252 = new TextDecoder('windows-1252'), utf16 = new TextDecoder('utf-16le');
  let i = fcClx, texto = '';
  while (i < fcClx + lcbClx) {
    if (tbl[i] === 1) { i += 3 + tv.getUint16(i + 1, true); continue; }
    if (tbl[i] !== 2) break;
    const lcb = tv.getUint32(i + 1, true), p = i + 5, n = (lcb - 4) / 12;
    for (let k = 0; k < n; k++) {
      const cp0 = tv.getUint32(p + k * 4, true), cp1 = tv.getUint32(p + (k + 1) * 4, true);
      if (cp0 >= ccpText) break;
      const len = Math.min(cp1, ccpText) - cp0;
      let fc = tv.getUint32(p + (n + 1) * 4 + k * 8 + 2, true);
      const comprimido = (fc & 0x40000000) !== 0;
      fc &= 0x3FFFFFFF;
      texto += comprimido ? cp1252.decode(wd.subarray(fc / 2, fc / 2 + len)) : utf16.decode(wd.subarray(fc, fc + len * 2));
    }
    break;
  }
  // the fields: their code is left out and their result kept; the special characters, as spaces or paragraphs
  let out = '';
  const pila = [];
  for (const ch of texto) {
    if (ch === '\u0013') { pila.push('codigo'); continue; }
    if (ch === '\u0014') { if (pila.length) pila[pila.length - 1] = 'resultado'; continue; }
    if (ch === '\u0015') { pila.pop(); continue; }
    if (pila.some(x => x === 'codigo')) continue;
    out += ch === '\r' || ch === '\u000c' ? '\n\n' : ch === '\u000b' || ch === '\u0007' ? ' ' : ch;
  }
  return out.split(/\n\s*\n/).map(limpia).filter(Boolean).map(t => ({ t: t, h: 0 }));
}

/* ---------- .rtf: its text, without the formatting */
const RTF_FUERA = new Set(['fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'header', 'footer', 'headerl', 'headerr', 'footerl', 'footerr', 'object', 'themedata',
  'colorschememapping', 'datastore', 'xmlnstbl', 'listtable', 'listoverridetable', 'rsidtbl', 'generator', 'latentstyles', 'filetbl', 'revtbl', 'footnote', 'fldinst']);
function deRtf(s) {
  const cp = new TextDecoder('windows-1252');
  const pars = [];
  let cur = '', nivel = 0, i = 0, salto = 0;
  // a paragraph ends: its text, as a heading if its outline level says so
  const fin = () => { const t = limpia(cur); if (t) pars.push({ t: t, h: nivel }); cur = ''; };
  // a picture ({\pict … \pngblip or \jpegblip … hex}): its bytes, in its place
  const pinta = x => {
    if (!x.tipo || !x.hex.length) return;
    const hex = x.hex.join('').replace(/[^0-9a-fA-F]/g, ''), b = new Uint8Array(hex.length >> 1);
    for (let k = 0; k < b.length; k++) b[k] = parseInt(hex.substr(k * 2, 2), 16);
    fin();
    pars.push({ img: new Blob([b], { type: x.tipo }) });
  };
  const pila = [{ fuera: false, uc: 1, pict: null }];
  const top = () => pila[pila.length - 1];
  while (i < s.length) {
    const c = s[i];
    if (c === '{') { pila.push({ fuera: top().fuera, uc: top().uc, pict: null, dentro: top().pict || top().dentro || null }); i++; continue; }
    if (c === '}') { const x = pila.length > 1 ? pila.pop() : null; if (x && x.pict) pinta(x.pict); i++; continue; }
    if (c === '\\') {
      const n = s[i + 1];
      if (n === '\\' || n === '{' || n === '}') { if (!top().fuera) cur += n; i += 2; continue; }
      if (n === '*') { top().fuera = true; i += 2; continue; }
      if (n === "'") { const b = parseInt(s.substr(i + 2, 2), 16); if (salto) salto--; else if (!top().fuera && isFinite(b)) cur += cp.decode(Uint8Array.of(b)); i += 4; continue; }
      if (n === '~') { if (!top().fuera) cur += ' '; i += 2; continue; }
      if (n === '-' || n === '_') { i += 2; continue; }
      if (n === '\n' || n === '\r') { if (!top().fuera) fin(); i += 2; continue; }
      const m = /^([a-zA-Z]+)(-?\d+)? ?/.exec(s.slice(i + 1, i + 40));
      if (!m) { i += 2; continue; }
      const w = m[1], num = m[2] != null ? Number(m[2]) : null;
      i += 1 + m[0].length;
      if (w === 'pict') { top().pict = { tipo: null, hex: [] }; top().fuera = true; continue; }
      if (top().pict && (w === 'pngblip' || w === 'jpegblip')) { top().pict.tipo = w === 'pngblip' ? 'image/png' : 'image/jpeg'; continue; }
      if (RTF_FUERA.has(w)) { top().fuera = true; continue; }
      if (top().fuera) continue;
      if (w === 'par' || w === 'sect' || w === 'page') fin();
      else if (w === 'pard') nivel = 0;
      else if (w === 'outlinelevel' && num != null && num < 9) nivel = num + 1;
      else if (w === 'line' || w === 'tab' || w === 'cell') cur += ' ';
      else if (w === 'uc' && num != null) top().uc = num;
      else if (w === 'u' && num != null) { cur += String.fromCharCode(num < 0 ? num + 65536 : num); salto = top().uc; }
      else if (w === 'emdash') cur += '—'; else if (w === 'endash') cur += '–';
      else if (w === 'lquote') cur += '‘'; else if (w === 'rquote') cur += '’'; else if (w === 'ldblquote') cur += '“'; else if (w === 'rdblquote') cur += '”';
      continue;
    }
    if (c === '\r' || c === '\n') { i++; continue; }
    if (top().pict) { top().pict.hex.push(c); i++; continue; }
    if (salto) { salto--; i++; continue; }
    if (!top().fuera) cur += c;
    i++;
  }
  fin();
  return pars;
}

/* ---------- .html: its paragraphs, headings and embedded images */
// a web page in the charset it says (Word saves them in windows-1252)
function textoHtml(buf) {
  const cab = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 4096)));
  const m = cab.match(/charset\s*=\s*["']?([\w-]+)/i);
  try { return new TextDecoder(m ? m[1].toLowerCase() : 'utf-8').decode(buf); } catch (e) { return new TextDecoder('utf-8').decode(buf); }
}
function deHtml(s) {
  const D = new DOMParser().parseFromString(s, 'text/html'), pars = [];
  D.querySelectorAll('script, style, noscript, template').forEach(x => x.remove());
  const bloques = 'p, li, blockquote, pre, h1, h2, h3, h4, h5, h6, td, dt, dd, img';
  const todos = [...D.body.querySelectorAll(bloques)];
  todos.forEach(el => {
    if (el.tagName === 'IMG') {
      const src = el.getAttribute('src') || '';
      const m = src.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/);
      if (m) { const bin = atob(m[2]), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); pars.push({ img: new Blob([b], { type: m[1] }) }); }
      return;
    }
    if (el.parentElement && el.parentElement.closest(bloques.replace(', img', ''))) return;   // already in its block
    const t = limpia(String(el.textContent || '').replace(/\s+/g, ' '));
    if (t) pars.push({ t: t, h: /^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0 });
  });
  if (!pars.some(p => p.t)) deTexto(D.body.textContent || '').forEach(p => pars.push(p));
  return pars;
}

async function leerDocumento(file) {
  const n = file.name || '';
  if (/\.docx$/i.test(n)) return { pars: await deDocx(await file.arrayBuffer()) };
  if (/\.odt$/i.test(n)) return { pars: await deOdt(await file.arrayBuffer()) };
  if (/\.doc$/i.test(n)) return { pars: deDoc(await file.arrayBuffer()), aviso: 'de un .doc no salen las imágenes: súbelas en su entrada' };
  if (/\.rtf$/i.test(n)) return { pars: deRtf(new TextDecoder('windows-1252').decode(await file.arrayBuffer())) };
  if (/\.html?$/i.test(n)) {
    const s = textoHtml(await file.arrayBuffer()), pars = deHtml(s);
    // the pictures of a saved page are files apart: they are uploaded in the second step
    const fuera = /<img\b[^>]*\bsrc\s*=\s*["']?(?!data:)/i.test(s) || /<v:imagedata\b/i.test(s);
    return { pars: pars, aviso: fuera && !pars.some(p => p.img) ? 'las imágenes de una página web van en su carpeta: súbelas en «2. Las imágenes»' : null };
  }
  if (TXT_EXT.test(n) || /^text\//.test(file.type)) return { pars: deTexto(await file.text()) };
  throw new Error('Ese formato no se puede leer');
}

export { EXTS, esDocumento, leerDocumento };
