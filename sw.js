/* Europa Mítica: keeps the page in this browser so the game aids open without a connection.
   Network first: online, every file comes fresh from the server (and refreshes the copy); offline, or when the network
   takes too long, the copy answers. The saga's server (api/api.php) is never cached: its data stay live, and writes
   (POST) never reach this worker.
   The hosting tells browsers to keep .js and .css for a month (Cache-Control: max-age=2592000), so «fresh from the
   server» has to say so: every request asks the server (cache: 'no-cache', a short 304 when nothing changed), and a new
   version fetches all its files again (cache: 'reload'). When a new version replaces an older one, the open tabs
   reload once, so they stop running the old files.
   Keep FILES in step with the repository: a new module, image or data file goes here too. */
const CACHE = 'europa-mitica-v305';
const FILES = [
  './',
  'index.html',
  'config.js',
  'css/styles.css',
  'js/gate.js',
  'js/cuenta.js',
  'js/app/astro.js',
  'js/app/base.js',
  'js/app/guiasalianzas.js',
  'js/app/guiascastas.js',
  'js/app/guiassocietates.js',
  'js/app/blocks.js',
  'js/app/creation/editor.js',
  'js/app/creation/rules.js',
  'js/app/creation/vdtab.js',
  'js/app/creation/sptab.js',
  'js/app/creation/generos.js',
  'js/app/info.js',
  'js/app/main.js',
  'js/app/master.js',
  'js/app/saga/alianza.js',
  'js/app/saga/alianzahojas.js',
  'js/app/saga/finanzaslibro.js',
  'js/app/saga/precios.js',
  'js/app/saga/visfuentes.js',
  'js/app/saga/visreglas.js',
  'js/app/saga/bibliotecalibro.js',
  'js/app/saga/biblioteca.js',
  'js/app/saga/lealtad.js',
  'js/app/saga/gobierno.js',
  'js/app/saga/concilio.js',
  'js/app/saga/characters.js',
  'js/app/saga/core.js',
  'js/app/tribunales.js',
  'js/app/situacion.js',
  'js/app/saga/covenant.js',
  'js/app/saga/libros.js',
  'js/app/saga/bibliotecaiberia.js',
  'js/app/guias.js',
  'js/app/generador.js',
  'js/app/objetos.js',
  'js/app/objetosalianzas.js',
  'js/app/formamaterial.js',
  'js/app/saga/generadores.js',
  'js/app/saga/envejecimiento.js',
  'js/app/saga/estacion.js',
  'js/app/saga/objetivos.js',
  'js/app/saga/proyectos.js',
  'js/app/saga/agencia.js',
  'js/app/saga/informidad.js',
  'js/app/saga/combate.js',
  'js/app/saga/resistencia.js',
  'js/app/saga/criaturas.js',
  'js/app/saga/criaturavd.js',
  'js/app/saga/efectosmagicos.js',
  'js/app/saga/efectosdur.js',
  'js/app/saga/alianzaazar.js',
  'js/app/saga/librosnombres.js',
  'js/app/saga/auras.js',
  'js/app/saga/tablas.js',
  'js/app/saga/confianza.js',
  'js/app/saga/tiradas.js',
  'js/app/saga/nuevo.js',
  'js/app/saga/plantillas.js',
  'js/app/saga/virtudesjuego.js',
  'js/app/saga/virtudesficha.js',
  'js/app/saga/magiaregla.js',
  'js/app/saga/magiaasist.js',
  'js/app/saga/labregla.js',
  'js/app/saga/labasist.js',
  'js/app/saga/sanctum.js',
  'js/app/saga/sanctumlibro.js',
  'js/app/saga/rutinas.js',
  'js/app/saga/mejoralab.js', 'js/app/saga/hojasimp.js',
  'js/app/saga/laboratoriolibro.js',
  'js/app/saga/hechizoregla.js',
  'js/app/saga/hechizoasist.js',
  'js/app/saga/pasoregla.js',
  'js/app/saga/pasoasist.js',
  'js/app/saga/reinosregla.js',
  'js/app/saga/reinosasist.js',
  'js/app/saga/bestiarioregla.js',
  'js/app/saga/bestiariodatos.js',
  'js/app/saga/bestiariomagia.js',
  'js/app/saga/bestiariofeerico.js',
  'js/app/saga/bestiariodivino.js',
  'js/app/saga/bestiarioinfernal.js',
  'js/app/saga/bestiariocultos.js',
  'js/app/saga/bestiariocastas.js',
  'js/app/saga/bestiariotytalus.js',
  'js/app/saga/bestiarioexmiscellanea.js',
  'js/app/saga/bestiarioiberia.js',
  'js/app/saga/bestiarioprovenza.js',
  'js/app/saga/bestiariohabitat.js',
  'js/app/saga/bestiarioasist.js',
  'js/app/saga/tradiciones.js',
  'js/app/saga/magiaprovenza.js',
  'js/app/saga/bonisagus.js',
  'js/app/saga/orden.js',
  'js/app/saga/nohermetica.js',
  'js/app/saga/guernicus.js',
  'js/app/saga/mercere.js',
  'js/app/saga/tremere.js',
  'js/app/saga/casas.js',
  'js/app/saga/flambeau.js',
  'js/app/saga/reino-magico.js',
  'js/app/saga/rmcalc_a.js',
  'js/app/saga/rmcalc_b.js',
  'js/app/saga/rmcalc_c.js',
  'js/app/saga/rmcalc_d.js',
  'js/app/saga/rmcalc_e.js',
  'js/app/saga/lords-of-men.js',
  'js/app/saga/lomcalc_a.js',
  'js/app/saga/lomcalc_b.js',
  'js/app/saga/lomcalc_c.js',
  'js/app/saga/lomcalc_d.js',
  'js/app/saga/lomcalc_e.js',
  'js/app/saga/lomcalc_f.js',
  'js/app/saga/bestiariolomb.js',
  'js/app/saga/equipolom.js',
  'js/app/saga/art-academe.js',
  'js/app/saga/aacalc_a.js',
  'js/app/saga/aacalc_b.js',
  'js/app/saga/aacalc_c.js',
  'js/app/saga/aacalc_d.js',
  'js/app/saga/aacalc_e.js',
  'js/app/saga/aacalc_f.js',
  'js/app/saga/bestiarioaaa.js',
  'js/app/saga/bestiarioaab.js',
  'js/app/saga/bestiarioaad.js',
  'js/app/saga/bestiarioaae.js',
  'js/app/saga/bestiarioaaf.js',
  'js/app/saga/misterios.js',
  'js/app/saga/bjornaer.js',
  'js/app/saga/criamon.js',
  'js/app/saga/merinita.js',
  'js/app/saga/verditius.js',
  'js/app/saga/jerbiton.js',
  'js/app/saga/tytalus.js',
  'js/app/saga/exmiscellanea.js',
  'js/app/saga/agencias.js',
  'js/app/saga/criaturaregla.js',
  'js/app/saga/criaturadatos.js',
  'js/app/saga/criaturaasist.js',
  'js/app/saga/criaturareglaf.js',
  'js/app/saga/criaturadatosf.js',
  'js/app/saga/criaturaasistf.js',
  'js/app/saga/criaturareglai.js',
  'js/app/saga/criaturaasisti.js',
  'js/app/saga/criaturareglad.js',
  'js/app/saga/criaturaasistd.js',
  'js/app/saga/criaturaasista.js',
  'js/app/saga/criaturaelige.js',
  'js/app/saga/habilidades.js',
  'data/habilidades.json', 'data/laboratorio.json', 'data/formulas.json',
  'data/plantillas.json',
  'js/app/efectos.js',
  'js/app/saga/aura.js',
  'js/app/saga/pcedit.js',
  'js/app/saga/cronica.js',
  'js/app/saga/documentos.js',
  'js/app/saga/galeria.js',
  'js/app/saga/partidas.js', 'js/app/saga/escenas.js', 'js/app/saga/menciones.js', 'js/app/saga/reglas.js', 'js/app/saga/calendario.js',
  'js/app/saga/presentacion.js',
  'js/app/saga/hojapdf.js',
  'js/app/saga/equipo.js',
  'js/app/saga/rituales.js',
  'js/app/saga/hbview.js',
  'js/app/saga/home.js',
  'js/app/saga/homebrew.js',
  'js/app/saga/labwork.js',
  'js/app/saga/library.js',
  'js/app/saga/pjfile.js',
  'js/app/saga/rules.js',
  'js/app/saga/seasons.js',
  'js/app/saga/actividades.js',
  'js/app/saga/matrizlab.js',
  'js/app/saga/state.js',
  'js/app/search.js',
  'js/app/tree.js',
  'js/app/views.js',
  'data/alianza.json',
  'data/ayudas.json',
  'data/hechizos.json',
  'data/iberia.json',
  'data/tradiciones.json',
  'data/provenza.json',
  'data/libros-hecho.json',
  'data/libros-nombres.json',
  'data/bonisagus.json',
  'data/guernicus.json',
  'data/mercere.json',
  'data/tremere.json',
  'data/historia.json',
  'data/flambeau.json',
  'data/rm-a.json',
  'data/rm-b.json',
  'data/rm-c.json',
  'data/rm-d.json',
  'data/rm-e.json',
  'data/lom-a.json',
  'data/lom-b.json',
  'data/lom-c.json',
  'data/lom-d.json',
  'data/lom-e.json',
  'data/lom-f.json',
  'data/aa-a.json',
  'data/aa-b.json',
  'data/aa-c.json',
  'data/aa-d.json',
  'data/aa-e.json',
  'data/aa-f.json',
  'data/misterios.json',
  'data/bjornaer.json',
  'data/criamon.json',
  'data/merinita.json',
  'data/verditius.json',
  'data/jerbiton.json',
  'data/tytalus.json',
  'data/exmiscellanea.json',
  'data/agencias.json',
  'data/biblioteca-iberia.json',
  'data/imagenes.json',
  'data/libros.json',
  'data/homebrew/index.json', // each group's file is kept the first time it is opened
  // data/astro.json (600 KB, only the master's screen uses it) is kept the first time it is opened
  'img/escudo-iberia.svg',
  'img/escudo-provenza.svg',
  'img/i0.webp',
  'img/i1.webp',
  'img/i2.webp',
  'img/i3.webp',
  'img/i4.webp',
  'img/i5.webp',
  'img/i6.webp',
  'img/i7.webp',
  'img/i8.webp',
  'img/i9.webp',
  'img/i10.webp',
  'img/i11.webp',
  'img/i12.webp',
  'img/i13.webp',
  'img/i14.webp'
];
const FONTS = /^(fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
const TIMEOUT = 4000; // after this, answer from the copy and let the network refresh it in the background

self.addEventListener('install', e => {
  // one missing file must not leave the whole site without a copy; each comes from the server, not the browser's cache
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const viejas = (await caches.keys()).filter(k => k.startsWith('europa-mitica-') && k !== CACHE);
    await Promise.all(viejas.map(k => caches.delete(k)));
    await self.clients.claim();
    // an update, not the first visit: the open tabs still run the old files
    if (viejas.length) (await self.clients.matchAll({ type: 'window' })).forEach(c => { if (c.navigate) c.navigate(c.url).catch(() => null); });
  })());
});

async function fromNetwork(req, cache) {
  const res = await fetch(req, { cache: 'no-cache' });
  if (res.ok || res.type === 'opaque') await cache.put(req, res.clone());
  return res;
}
async function networkFirst(e) {
  const req = e.request, cache = await caches.open(CACHE);
  const net = fromNetwork(req, cache);
  e.waitUntil(net.catch(() => null)); // a late answer still refreshes the copy
  const late = new Promise(ok => setTimeout(ok, TIMEOUT, null));
  try {
    const res = await Promise.race([net, late]);
    if (res) return res;
  } catch (err) { /* offline: the copy answers */ }
  const copy = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
  return copy || net; // no copy: wait for the network after all, or its error
}
async function cacheFirst(e) {
  const cache = await caches.open(CACHE);
  return (await cache.match(e.request)) || fromNetwork(e.request, cache);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin && /\/libros\//.test(url.pathname)) return; // the books' PDFs are big: the browser fetches them itself, never kept here
  if (url.origin === location.origin) e.respondWith(networkFirst(e));
  else if (FONTS.test(url.hostname)) e.respondWith(cacheFirst(e)); // a font's address never changes its content
});
