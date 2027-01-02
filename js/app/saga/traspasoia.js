/* «Traer fichas con una IA» (#traspaso), en Ayudas de juego: el archivo de instrucciones para cada IA (data/traspaso.txt con los nombres que
   conoce la web y la forma de entregar de esa IA) y, con sesión, el sitio donde se deja el JSON que devuelve (saga/traspaso.js lo lee y lo revisa).
   Lo que se dice de cada IA (archivos, Drive) sale de sus páginas de ayuda, miradas en diciembre de 2026. */
import { h, load, store } from '../base.js';
import { page } from '../views.js';
import { vdIndex } from '../creation/rules.js';
import { ABIL_CATS, ABIL_STD, CASAS } from './state.js';
import { toast } from './core.js';
import { canWrite } from './rules.js';
import { crearPj, leerArchivo, textosDe } from './pjfile.js';
import { leeFichas, revisa } from './traspaso.js';

const ARCHIVO = 'fichas-europa-mitica.json';
const BLOQUE = 'Si no puedes crear archivos, pon el JSON entero en un solo bloque de código, sin nada más dentro, para copiarlo y pegarlo en la web.';
const IAS = [
  { k: 'chatgpt', n: 'ChatGPT', url: 'https://chatgpt.com/',
    entrega: 'Crea el archivo «' + ARCHIVO + '» con tu herramienta de código, comprueba con Python que se lee como JSON y da el enlace para descargarlo. ' + BLOQUE,
    pasos: ['Sube este archivo y las fichas al chat, y envíalo.', 'Descarga el ' + ARCHIVO + ' que te da.'],
    drive: ['Con Google Drive conectado (Configuración → Aplicaciones), pégale el enlace de la carpeta. Depende del plan.', 'Sin conectar: descarga la carpeta de Drive y sube los archivos.', 'Un documento de Google no se sube tal cual: descárgalo antes en PDF, Word o Excel.', 'Con cuenta gratuita se suben pocos archivos al día: junta varias fichas en un PDF.'] },
  { k: 'gemini', n: 'Gemini', url: 'https://gemini.google.com/',
    entrega: 'Si puedes crear un archivo descargable, crea «' + ARCHIVO + '». ' + BLOQUE,
    pasos: ['Sube este archivo y las fichas (hasta 10 cada vez), y envíalo.', 'Copia el bloque de código que te da y pégalo abajo.'],
    drive: ['Pulsa «Añadir archivos → Drive» y elige las fichas. Pide tener conectado Google Workspace en Gemini.', 'Si son más de 10, hazlo por tandas: abajo se importan todas juntas.'] },
  { k: 'claude', n: 'Claude', url: 'https://claude.ai/',
    entrega: 'Crea el archivo «' + ARCHIVO + '» para descargar, comprobando antes que se lee como JSON, y no lo repitas en el mensaje. ' + BLOQUE,
    pasos: ['Sube este archivo y las fichas al chat, y envíalo.', 'Descarga el ' + ARCHIVO + ' que te da.'],
    drive: ['Con el conector de Google Drive activado en el chat, pégale el enlace de la carpeta.', 'De Drive solo lee el texto: las fichas escaneadas o en foto, súbelas al chat.', 'Para leer Excel hace falta tener activada la creación de archivos (Ajustes).'] },
  { k: 'copilot', n: 'Copilot', url: 'https://copilot.microsoft.com/',
    entrega: 'Si puedes crear un archivo descargable, crea «' + ARCHIVO + '». ' + BLOQUE,
    pasos: ['Sube este archivo y las fichas (hasta 20 por conversación), y envíalo.', 'Copia el bloque de código que te da y pégalo abajo.'],
    drive: ['Con el conector de Google Drive activado (cuentas personales), dile qué carpeta es.', 'Sin él: descarga la carpeta de Drive y sube los archivos.'] },
  { k: 'otra', n: 'Otra IA', de: 'cualquier asistente de IA', url: '',
    entrega: 'Si puedes crear un archivo descargable, crea «' + ARCHIVO + '». ' + BLOQUE,
    pasos: ['Sube este archivo y las fichas. Si no admite archivos, pega las instrucciones y el texto de la ficha.', 'Descarga el archivo o copia el bloque de código que te da.'],
    drive: ['Si no abre enlaces de Drive, descarga la carpeta y sube los archivos.', 'Vale para Perplexity, Grok, DeepSeek, Mistral, Meta AI… Las que no ven imágenes no leen fichas escaneadas.'] }
];
const FORMATOS = ['PDF', 'Foto o escaneo', 'Excel', 'Google Sheets', 'Word', 'Texto', 'Foundry, Roll20…', 'Carpeta de Drive'];

let PLANTILLA = null;
const plantilla = async () => {
  if (PLANTILLA) return PLANTILLA;
  const r = await fetch('data/traspaso.txt');
  if (!r.ok) throw new Error('traspaso');
  PLANTILLA = await r.text();
  return PLANTILLA;
};
// los nombres del libro básico, una vez cada uno
function nombres(clase) {
  const vistos = new Set();
  return vdIndex().core.filter(e => e.clase === clase && !vistos.has(e.dk) && vistos.add(e.dk)).map(e => e.n + (e.en && e.en !== e.n ? ' = ' + e.en : '')).join('; ');
}
async function archivoPara(ia) {
  const cats = ABIL_CATS.filter(c => c !== 'Reputaciones');
  const V = { IA: ia.de || ia.n, ENTREGA: ia.entrega, CATEGORIAS: cats.join(', '), CASAS: CASAS.join(', '),
    HABILIDADES: cats.filter(c => ABIL_STD[c] && !/^(Manufacturas|Profesiones)$/.test(c)).map(c => ABIL_STD[c].join(', ')).join(', '), VIRTUDES: nombres('virtud'), DEFECTOS: nombres('defecto') };
  return (await plantilla()).replace(/\r/g, '').replace(/\{\{([A-Z]+)\}\}/g, (m, k) => (k in V ? V[k] : m)).replace(/\n/g, '\r\n');
}
async function descarga(ia) {
  try {
    const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + await archivoPara(ia)], { type: 'text/plain;charset=utf-8' })), download: 'europa-mitica-instrucciones-' + ia.k + '.txt' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { toast('No se ha podido preparar el archivo. Revisa la conexión.'); }
}
async function copia(ia) {
  try { await navigator.clipboard.writeText(await archivoPara(ia)); toast('Instrucciones copiadas: pégalas en ' + (ia.k === 'otra' ? 'la IA' : ia.n) + '.'); } catch (e) { toast('No se ha podido copiar. Descarga el archivo.'); }
}

function eligeIa() {
  const K = 'traspaso:ia';
  let sel = IAS.find(x => x.k === load(K)) || IAS[0];
  const panel = h('div', { class: 'tr-ia', id: 'tr-ia', 'aria-live': 'polite' }), barra = h('div', { class: 'tr-ias', role: 'group', 'aria-label': 'Qué IA usas' });
  const pinta = () => {
    barra.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === sel.k)));
    const ia = sel;
    panel.replaceChildren(...[
      h('div', { class: 'tr-acc' }, [h('button', { type: 'button', class: 'btn', onclick: () => descarga(ia) }, 'Descargar archivo para ' + (ia.k === 'otra' ? 'otra IA' : ia.n)),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => copia(ia) }, 'Copiar el texto'),
        ia.url ? h('a', { class: 'btn ghost', href: ia.url, target: '_blank', rel: 'noopener noreferrer' }, 'Abrir ' + ia.n + ' ↗') : null].filter(Boolean)),
      h('ol', { class: 'tr-pasos' }, ia.pasos.map(t => h('li', { text: t }))),
      h('details', { class: 'tr-d' }, [h('summary', { text: 'Fichas en Drive y límites' }), h('ul', null, ia.drive.map(t => h('li', { text: t })))])]);
  };
  barra.append(...IAS.map(x => h('button', { type: 'button', class: 'seg', 'data-k': x.k, 'aria-controls': 'tr-ia', onclick: () => { sel = x; store(K, x.k); pinta(); } }, x.n)));
  pinta();
  return [barra, panel];
}

function importa() {
  const rev = h('div', { 'aria-live': 'polite' });
  const lee = async textos => {
    if (!canWrite()) { toast('No tienes permiso para crear personajes en esta saga.'); return; }
    if (!textos.length) return;
    rev.replaceChildren(h('p', { class: 'note', text: 'Leyendo…' }));
    const r = await leeFichas(textos, leerArchivo);
    rev.replaceChildren(revisa(r, { crear: (x, pnj, lugar) => crearPj(x, pnj, true, lugar) }));
    rev.scrollIntoView({ block: 'nearest' });
  };
  const file = h('input', { type: 'file', accept: 'application/json,.json,.txt,text/plain', multiple: true, hidden: true, 'aria-label': 'Archivos JSON de la IA' });
  file.addEventListener('change', async () => { const L = [...file.files]; file.value = ''; lee(await textosDe(L)); });
  const zona = h('button', { type: 'button', class: 'tr-zona', onclick: () => file.click() }, [h('b', { text: 'Suelta aquí el JSON' }), h('span', { text: 'o pulsa para elegirlo. Pueden ser varios.' })]);
  ['dragenter', 'dragover'].forEach(k => zona.addEventListener(k, ev => { ev.preventDefault(); zona.classList.add('encima'); }));
  ['dragleave', 'drop'].forEach(k => zona.addEventListener(k, () => zona.classList.remove('encima')));
  zona.addEventListener('drop', async ev => { ev.preventDefault(); lee(await textosDe([...ev.dataTransfer.files])); });
  const ta = h('textarea', { rows: 6, id: 'tr-pega', placeholder: '{ "formato": "europa-mitica/traspaso/1", …', spellcheck: 'false' });
  const pega = h('details', { class: 'tr-d' }, [h('summary', { text: 'Pegar el texto' }), h('label', { for: 'tr-pega', class: 'fh', text: 'La respuesta de la IA, entera: la web busca dentro el JSON.' }), ta,
    h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      if (!ta.value.trim()) { toast('Pega antes la respuesta de la IA.'); ta.focus(); return; }
      lee([{ n: '', t: ta.value }]);
    } }, 'Leer')]);
  return [zona, file, pega, rev];
}

function viewTraspaso() {
  page.innerHTML = '';
  document.title = 'Traer fichas con una IA — Europa Mítica';
  const invitado = !!window.EM_WEB.guest, paso = (n, t, L) => h('section', { class: 'tr-sec' }, [h('h2', { class: 'm-h' }, [h('span', { class: 'tr-num', 'aria-hidden': 'true', text: n }), t]), ...L]);
  page.append(h('h1', { class: 'doc-title', text: 'Traer fichas con una IA' }),
    h('p', { class: 'doc-blurb', text: 'Pasa a la web fichas de Ars Magica que tengas en otro formato, oficiales o hechas por aficionados.' }),
    h('ul', { class: 'tr-formatos', 'aria-label': 'Formatos que valen' }, FORMATOS.map(t => h('li', { class: 'tr-chip', text: t }))),
    h('div', { class: 'tr' }, [
      paso('1', 'Dale las instrucciones a tu IA', [...eligeIa(), h('p', { class: 'fh', text: 'Lo que subas a una IA lo recibe la empresa que la lleva.' })]),
      paso('2', 'Importa lo que te devuelve', invitado ? [h('p', { class: 'note', text: 'Entra con tu cuenta y abre tu saga para importarlas.' })] : importa())]));
  return Promise.resolve();
}

export { archivoPara, IAS, viewTraspaso };
