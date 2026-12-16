/* Las pantallas de la cuenta: entrar, crear una cuenta, recuperar la contraseña y «Mi zona» (sagas, creaciones y perfil).
   js/gate.js lo carga cuando hace falta y le pasa sus utilidades (ctx): el servidor, la pantalla de entrada y cómo abrir una saga. */
import { mapaTribunales, TRIB_INFO, TRIBUNALES } from './app/tribunales.js';
import { detalleSituacion, RECURSOS } from './app/situacion.js';

const SEASONS = ['Primavera', 'Verano', 'Otoño', 'Invierno'];

function crear(ctx) {
  const { el, api, showGate, busy, errBox, showErr, lsGet, lsSet, avatar } = ctx;

  /* ---------- piezas comunes */
  const fld = (id, label, input, hint) => el('div', { class: 'gate-fld' }, [el('label', { for: id, class: 'gate-lab', text: label }), input, hint ? el('span', { class: 'gate-hint', text: hint }) : null]);
  const campo = (id, tipo, extra) => el('input', Object.assign({ id: id, type: tipo, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }, extra || {}));
  function claveConOjo(id, auto, label, hint) {
    const i = campo(id, 'password', { autocomplete: auto });
    const ver = el('button', { type: 'button', class: 'gate-eye', 'aria-pressed': 'false', text: 'Ver' });
    ver.addEventListener('click', () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; ver.textContent = on ? 'Ocultar' : 'Ver'; ver.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    return { input: i, box: fld(id, label, el('div', { class: 'gate-code' }, [i, ver]), hint) };
  }
  function aviso() {
    const m = lsGet(ctx.K_MSG, true);
    lsSet(ctx.K_MSG, null, true);
    return m ? el('p', { class: 'gate-note', role: 'status', text: m }) : null;
  }
  /* un botón que manda un formulario: lo bloquea mientras espera y muestra el error si lo hay */
  function enviar(form, boton, err, texto, trabajo) {
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      showErr(err, '');
      const antes = boton.textContent;
      boton.disabled = true; boton.textContent = texto;
      try { await trabajo(); }
      catch (e) {
        boton.disabled = false; boton.textContent = antes;
        showErr(err, e.message);
        if (e.code === 'unavailable') { const o = ctx.offlineButton(e); if (o && !err.parentNode.querySelector('.glink[data-off]')) { o.setAttribute('data-off', '1'); err.insertAdjacentElement('afterend', o); } }
      }
    });
  }
  const abrir = (ses, remember, r) => { ctx.putSession({ token: r.token }, remember); ses.token = r.token; ses.perfil = r.perfil; ctx.continuar(ses); };

  /* ================================================================== entrar, crear cuenta, recuperar */
  function auth(opts) {
    opts = opts || {};
    if (opts.recuperar) return nuevaClave(opts.recuperar);
    entrar(opts.nota);
  }

  function entrar(nota) {
    const err = errBox();
    const u = campo('a-usuario', 'text', { autocomplete: 'username', autofocus: true });
    const c = claveConOjo('a-clave', 'current-password', 'Contraseña');
    const rem = el('input', { type: 'checkbox', id: 'a-rem', checked: true });
    const go = el('button', { type: 'submit', class: 'gbtn', text: 'Entrar' });
    const nueva = el('button', { type: 'button', class: 'glink', text: 'Crear una cuenta', onclick: () => registro() });
    const olvido = el('button', { type: 'button', class: 'glink', text: 'He olvidado mi contraseña', onclick: () => recuperar() });
    const invitado = el('button', { type: 'button', class: 'glink', text: 'Seguir como invitado', onclick: () => ctx.invitado() });
    const n = aviso() || (nota ? el('p', { class: 'gate-note', role: 'status', text: nota }) : null);
    const form = el('form', { class: 'gate-form', novalidate: true }, [
      el('h2', { class: 'gate-h', text: 'Entrar' }), n,
      fld('a-usuario', 'Usuario o correo', u), c.box,
      el('label', { class: 'gate-chk', for: 'a-rem' }, [rem, ' Recordarme en este navegador']),
      err, el('div', { class: 'gate-act' }, [go, nueva, olvido, invitado])]);
    enviar(form, go, err, 'Comprobando…', async () => {
      if (!u.value.trim()) { u.focus(); throw new Error('Escribe tu usuario o tu correo.'); }
      if (!c.input.value) { c.input.focus(); throw new Error('Escribe tu contraseña.'); }
      abrir({}, rem.checked, await api('entrar', { usuario: u.value, password: c.input.value }));
    });
    showGate([form]);
  }

  function registro() {
    const err = errBox();
    const u = campo('r-usuario', 'text', { autocomplete: 'username', autofocus: true, maxlength: '30' });
    const nombre = campo('r-nombre', 'text', { autocomplete: 'name', maxlength: '60', autocapitalize: 'words', spellcheck: 'true' });
    const email = campo('r-email', 'email', { autocomplete: 'email', maxlength: '120' });
    const c1 = claveConOjo('r-clave', 'new-password', 'Contraseña', 'Al menos 8 caracteres.');
    const c2 = claveConOjo('r-clave2', 'new-password', 'Repite la contraseña');
    const rem = el('input', { type: 'checkbox', id: 'r-rem', checked: true });
    const go = el('button', { type: 'submit', class: 'gbtn', text: 'Crear la cuenta' });
    const back = el('button', { type: 'button', class: 'glink', text: 'Ya tengo cuenta', onclick: () => entrar() });
    const form = el('form', { class: 'gate-form', novalidate: true }, [
      el('h2', { class: 'gate-h', text: 'Crear una cuenta' }),
      fld('r-usuario', 'Usuario', u, 'Para entrar y para que el máster te añada a su saga. Letras sin tilde, números, punto, guion o guion bajo.'),
      fld('r-nombre', 'Nombre que se verá', nombre, 'Opcional: si lo dejas vacío, se usa el usuario.'),
      fld('r-email', 'Correo', email, 'Solo para recuperar la contraseña.'),
      c1.box, c2.box,
      el('label', { class: 'gate-chk', for: 'r-rem' }, [rem, ' Recordarme en este navegador']),
      err, el('div', { class: 'gate-act' }, [go, back])]);
    enviar(form, go, err, 'Creando la cuenta…', async () => {
      if (c1.input.value !== c2.input.value) { c2.input.focus(); throw new Error('Las dos contraseñas tienen que ser iguales.'); }
      abrir({}, rem.checked, await api('registrar', { usuario: u.value, nombre: nombre.value, email: email.value, password: c1.input.value }));
    });
    showGate([form]);
  }

  function recuperar() {
    const err = errBox();
    const email = campo('c-email', 'email', { autocomplete: 'email', autofocus: true });
    const go = el('button', { type: 'submit', class: 'gbtn', text: 'Enviar el enlace' });
    const back = el('button', { type: 'button', class: 'glink', text: 'Volver', onclick: () => entrar() });
    const form = el('form', { class: 'gate-form', novalidate: true }, [
      el('h2', { class: 'gate-h', text: 'Recuperar la contraseña' }),
      el('p', { class: 'gate-hint', text: 'Escribe el correo de tu cuenta y te mandamos un enlace para elegir una contraseña nueva. Vale una hora.' }),
      fld('c-email', 'Correo', email), err, el('div', { class: 'gate-act' }, [go, back])]);
    enviar(form, go, err, 'Enviando…', async () => {
      await api('recuperar', { email: email.value });
      showGate([el('div', { class: 'gate-form' }, [el('h2', { class: 'gate-h', text: 'Revisa tu correo' }),
        el('p', { class: 'gate-hint', text: 'Si hay una cuenta con ese correo, te hemos mandado un enlace. Puede tardar un par de minutos; mira también en el correo no deseado.' }),
        el('div', { class: 'gate-act' }, [el('button', { type: 'button', class: 'gbtn', text: 'Volver a entrar', onclick: () => entrar() })])])]);
    });
    showGate([form]);
  }

  /* se llega con el enlace del correo (#recuperar=…) */
  function nuevaClave(codigo) {
    const err = errBox();
    const c1 = claveConOjo('n-clave', 'new-password', 'Contraseña nueva', 'Al menos 8 caracteres.');
    const c2 = claveConOjo('n-clave2', 'new-password', 'Repite la contraseña');
    const go = el('button', { type: 'submit', class: 'gbtn', text: 'Cambiar la contraseña' });
    const back = el('button', { type: 'button', class: 'glink', text: 'Cancelar', onclick: () => { history.replaceState(null, '', location.pathname + location.search); entrar(); } });
    const form = el('form', { class: 'gate-form', novalidate: true }, [
      el('h2', { class: 'gate-h', text: 'Elige una contraseña nueva' }), c1.box, c2.box, err, el('div', { class: 'gate-act' }, [go, back])]);
    enviar(form, go, err, 'Cambiando…', async () => {
      if (c1.input.value !== c2.input.value) { c2.input.focus(); throw new Error('Las dos contraseñas tienen que ser iguales.'); }
      await api('restablecer', { codigo: codigo, password: c1.input.value });
      history.replaceState(null, '', location.pathname + location.search);
      entrar('Contraseña cambiada. Entra con la nueva.');
    });
    showGate([form]);
  }

  /* ================================================================== Mi zona */
  /* una foto cuadrada de 256 px, en WebP (o JPEG): pesa unos 15 KB, lo que el servidor admite de sobra */
  async function reducir(file, px) {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('No he podido leer esa imagen. Prueba con una foto JPG, PNG o WebP.'); }
    const lado = Math.min(bmp.width, bmp.height);
    const c = document.createElement('canvas');
    c.width = c.height = px;
    c.getContext('2d').drawImage(bmp, (bmp.width - lado) / 2, (bmp.height - lado) / 2, lado, lado, 0, 0, px, px);
    let url = c.toDataURL('image/webp', 0.85);
    if (url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/jpeg', 0.85);
    return url;
  }

  function zona(ses) {
    let tab = 'sagas';
    let creaciones = null;                       // la lista de «Mis creaciones», cuando se ha cargado
    const panel = el('div', { class: 'zona-panel', role: 'tabpanel' });
    const cab = el('div', { class: 'zona-cab' });
    const tabs = el('div', { class: 'zona-tabs', role: 'tablist' });
    const notice = aviso();
    const estado = el('p', { class: 'gate-hint', role: 'status' });   // los avisos de «Mi perfil»: sobreviven a repintar el panel
    const dice = t => { estado.textContent = t; };
    const TABS = [['sagas', 'Mis sagas'], ['creaciones', 'Mis creaciones'], ['perfil', 'Mi perfil']];
    // «Mis creaciones», by section; the hidden ones are remembered in this browser
    const SEC_CREA = [['sagas', 'Sagas de las que eres máster'], ['personajes', 'Personajes'], ['hechizos', 'Hechizos'], ['libros', 'Libros estudiados'], ['estaciones', 'Actividades de estación'], ['dinero', 'Vis y tesorería']];
    const K_OCULTOS = 'em:crea-ocultos';

    function pintaCab() {
      const p = ses.perfil;
      cab.innerHTML = '';
      cab.appendChild(avatar(p, 64));
      cab.appendChild(el('div', { class: 'zona-quien' }, [el('h2', { class: 'gate-h', text: p.nombre }), el('span', { class: 'gate-hint', text: '@' + p.usuario })]));
      cab.appendChild(el('button', { type: 'button', class: 'glink', text: 'Cerrar sesión', onclick: () => ctx.salir() }));
    }
    function pintaTabs() {
      tabs.innerHTML = '';
      TABS.forEach(([id, label]) => tabs.appendChild(el('button', { type: 'button', role: 'tab', class: 'zona-tab', 'aria-selected': tab === id ? 'true' : 'false', text: label, onclick: () => { tab = id; dice(''); pintaTabs(); pinta(); } })));
    }
    function pinta() {
      panel.innerHTML = '';
      if (tab === 'sagas') pSagas(); else if (tab === 'creaciones') pCreaciones(); else pPerfil();
    }

    /* ---------- mis sagas */
    function pSagas() {
      const p = ses.perfil;
      if (!p.sagas.length) panel.appendChild(el('p', { class: 'gate-hint', text: 'Todavía no estás en ninguna saga. Si el máster te ha mandado un enlace o un código de invitación, úsalo; si no, pídele que te añada con tu usuario: @' + p.usuario + '.' }));
      p.sagas.forEach(s => panel.appendChild(el('div', { class: 'saga-card' }, [
        el('div', { class: 'saga-card-t' }, [el('b', { text: s.nombre }), s.alianza ? el('small', { text: 'Alianza ' + s.alianza }) : null]),
        el('span', { class: 'chip' + (s.rol === 'master' ? ' chip-master' : ''), text: s.rol === 'master' ? 'Máster' : 'Jugador' }),
        el('button', { type: 'button', class: 'gbtn', text: 'Entrar', onclick: () => ctx.openSaga(ses, s.id) })])));
      panel.appendChild(el('div', { class: 'gate-act' }, [
        el('button', { type: 'button', class: p.sagas.length ? 'glink' : 'gbtn', text: 'Unirme a una saga con un código', onclick: pUnirse }),
        p.creaSagas ? el('button', { type: 'button', class: 'glink', text: 'Crear una saga nueva', onclick: pNueva }) : null]));
    }

    /* el código de invitación que da el máster (o el que trae su enlace, #unirse=…, que entra solo: js/gate.js) */
    function pUnirse() {
      panel.innerHTML = '';
      const err = errBox();
      const cod = campo('u-codigo', 'text', { placeholder: 'ABCD-EFGH', autofocus: true, maxlength: '24', autocapitalize: 'characters' });
      const go = el('button', { type: 'submit', class: 'gbtn', text: 'Unirme' });
      const back = el('button', { type: 'button', class: 'glink', text: 'Volver', onclick: pinta });
      const form = el('form', { class: 'gate-form gate-plain', novalidate: true }, [
        el('h3', { class: 'gate-h2', text: 'Unirme a una saga' }),
        el('p', { class: 'gate-hint', text: 'Escribe el código de invitación que te ha dado el máster: entrarás en su saga como jugador.' }),
        fld('u-codigo', 'Código de invitación', cod), err, el('div', { class: 'gate-act' }, [go, back])]);
      enviar(form, go, err, 'Entrando…', async () => {
        if (!cod.value.trim()) { cod.focus(); throw new Error('Escribe el código que te ha dado el máster.'); }
        const r = await api('unirse', { token: ses.token, codigo: cod.value });
        ses.perfil = r.perfil;
        ctx.openSaga(ses, r.saga.id);
      });
      panel.appendChild(form);
    }

    function pNueva() {
      panel.innerHTML = '';
      const err = errBox();
      const nombre = campo('s-nombre', 'text', { placeholder: 'Saga de …', autofocus: true, maxlength: '80', spellcheck: 'true' });
      const alianza = campo('s-alianza', 'text', { placeholder: 'Nombre de la alianza', maxlength: '60', spellcheck: 'true' });
      const est = el('select', { id: 's-est', 'aria-label': 'Estación' }, SEASONS.map((s, i) => el('option', { value: String(i + 1), text: s })));
      const anio = el('input', { id: 's-anio', type: 'number', min: '600', max: '1600', value: '1220', inputmode: 'numeric', 'aria-label': 'Año' });
      const aura = el('input', { id: 's-aura', type: 'number', min: '0', max: '10', value: '3', inputmode: 'numeric' });
      // a ready-made covenant: one of the example situations of «Alianzas» (in the order of data/alianza.json) and the core
      // book's resources; it is made the first time the master opens the covenant's sheet (saga/alianza.js)
      const SITS = ['Agentes Quaesitoriales', 'Alianza Itinerante', 'Aventurera', 'Campamento Militar', 'Dedicada', 'Eclesiástica', 'Expedicionaria', 'Localización Poderosa',
        'Lugar de Adoración', 'Mercado Hermético', 'Pleno Verano', 'Poder Otoñal', 'Primavera en la Arboleda', 'Reliquia Romana', 'Ruinas Invernales', 'Señor Mundano', 'Superviviente', 'Urbana'];
      const sit = el('select', { id: 's-sit' }, [el('option', { value: '', text: 'Ninguna: la crearé yo' })].concat(SITS.map((n, i) => el('option', { value: String(i), text: n }))));
      const niv = el('select', { id: 's-niv', 'aria-label': 'Recursos de la alianza' }, [['debil', 'Débil (200 puntos)'], ['media', 'Media (800 puntos)'], ['poderosa', 'Poderosa (2000 puntos)'], ['', 'Sin recursos']]
        .map(([v, t]) => el('option', { value: v, text: t })));
      // how much vis the saga has («Alianzas», pág. 98; js/app/saga/rules.js, VIS_NIVELES and VIS_NIVEL_TXT): the master changes it later in «Opciones»
      const VIS = [['poca', 'Poca vis', 'El vis escasea y vale mucho: cada fuente de vis da la mitad que en una saga normal (1, 2 o 4 peones al año, según lo productiva que sea).'],
        ['moderada', 'Vis moderada', 'Lo habitual: cada fuente de vis da 2, 4 u 8 peones al año, según lo productiva que sea.'],
        ['mucha', 'Mucha vis', 'El vis abunda: cada fuente de vis da el doble que en una saga normal (4, 8 o 16 peones al año, según lo productiva que sea).']];
      const vis = el('select', { id: 's-vis' }, VIS.map(([v, t]) => el('option', { value: v, text: t })));
      vis.value = 'moderada';
      const visTxt = el('span', { class: 'gate-hint' });
      const pintaVis = () => { visTxt.textContent = VIS.find(x => x[0] === vis.value)[2] + ' Se cambia luego en «Opciones».'; };
      vis.addEventListener('change', pintaVis);
      pintaVis();
      // the tribunal of the covenant, with its description and its place on a sketch of Europe
      const trib = el('select', { id: 's-trib', 'aria-label': 'Tribunal' }, TRIBUNALES.map(([k, n]) => el('option', { value: k, text: n.replace(/^(el|los) /, '').replace(/^./, c => c.toUpperCase()) })));
      trib.value = 'iberia';
      const tribTxt = el('p', { class: 'gate-hint trib-txt' });
      const mapa = mapaTribunales(trib.value, k => { trib.value = k; pintaTrib(); });
      function pintaTrib() { tribTxt.textContent = TRIB_INFO[trib.value][0]; mapa.set(trib.value); }
      trib.addEventListener('change', pintaTrib);
      pintaTrib();
      // what the chosen situation and resources bring, before choosing: its description, its Advantages and Hindrances and their points
      const sitDet = el('div', { class: 'sit-box', 'aria-live': 'polite' });
      let alianzaDat = null;
      async function pintaSit() {
        sitDet.innerHTML = '';
        const rec = el('p', { class: 'fh', text: RECURSOS[niv.value] || RECURSOS[''] });
        if (sit.value === '') { sitDet.appendChild(detalleSituacion(null)); sitDet.appendChild(rec); return; }
        try {
          if (!alianzaDat) alianzaDat = await (await fetch('data/alianza.json')).json();
          sitDet.innerHTML = '';
          sitDet.appendChild(detalleSituacion(alianzaDat.situaciones[Number(sit.value)], alianzaDat));
        } catch (e) { sitDet.appendChild(el('p', { class: 'fh', text: 'No se han podido cargar los detalles de la situación.' })); }
        sitDet.appendChild(rec);
      }
      // with resources: whether the master makes the books and spells or they come at random (js/app/saga/alianzaazar.js)
      const lib = el('select', { id: 's-lib', 'aria-label': 'Libros y hechizos' }, [['', '— Elige —'], ['crear', 'Los creo yo'], ['azar', 'Al azar']].map(([v, t]) => el('option', { value: v, text: t })));
      const libTxt = el('p', { class: 'gate-hint', text: 'Los creo yo: quedan las filas de los recursos para crear o elegir cada libro y cada texto en la ficha de la alianza. Al azar: la web crea los libros con Artes y Habilidades al azar y elige hechizos del catálogo hasta sumar los niveles.' });
      const libBox = el('div', null, [fld('s-lib', 'Libros y hechizos', lib), libTxt]);
      const pintaLib = () => { libBox.hidden = !niv.value; };
      niv.addEventListener('change', pintaLib); pintaLib();
      sit.addEventListener('change', pintaSit); niv.addEventListener('change', pintaSit);
      pintaSit();
      const go = el('button', { type: 'submit', class: 'gbtn', text: 'Crear la saga' });
      const back = el('button', { type: 'button', class: 'glink', text: 'Volver', onclick: pinta });
      const form = el('form', { class: 'gate-form gate-plain', novalidate: true }, [
        el('h3', { class: 'gate-h2', text: 'Saga nueva' }),
        el('p', { class: 'gate-hint', text: 'Serás su máster. Para que entren los jugadores, mándales el enlace de invitación que tendrás en la pantalla del máster.' }),
        fld('s-nombre', 'Nombre de la saga', nombre), fld('s-alianza', 'Alianza', alianza),
        el('div', { class: 'gate-row' }, [
          el('div', { class: 'gate-fld' }, [el('span', { class: 'gate-lab', text: 'Primera estación' }), el('div', { class: 'gate-pair' }, [est, anio])]),
          fld('s-aura', 'Aura de la alianza', aura)]),
        el('div', { class: 'gate-fld' }, [el('label', { for: 's-vis', class: 'gate-lab', text: 'Vis de la saga' }), vis, visTxt]),
        fld('s-trib', 'Tribunal de la alianza', trib), el('div', { class: 'trib-box' }, [mapa.el, tribTxt]),
        el('div', { class: 'gate-row' }, [fld('s-sit', 'Alianza pregenerada', sit), fld('s-niv', 'Recursos', niv)]),
        libBox, sitDet,
        el('p', { class: 'gate-hint', text: 'Si eliges una, la alianza empieza con las Ventajas y Trabas de esa situación de «Alianzas» y los recursos del libro básico, y luego la cambias a tu gusto en su ficha.' }),
        err, el('div', { class: 'gate-act' }, [go, back])]);
      enviar(form, go, err, 'Creando…', async () => {
        if (nombre.value.trim().length < 3) { nombre.focus(); throw new Error('Ponle un nombre a la saga.'); }
        if (niv.value && !lib.value) { lib.focus(); throw new Error('Elige si creas tú los libros y los hechizos o te los da la web al azar.'); }
        const r = await api('crear', { token: ses.token, nombre: nombre.value, alianza: alianza.value, est: Number(est.value), anio: Number(anio.value), aura: Number(aura.value), tribunal: trib.value, vis: vis.value });
        ses.perfil = r.perfil;
        if (sit.value !== '' || niv.value) {
          try { sessionStorage.setItem('em:pregen', JSON.stringify({ saga: r.saga.id, sit: sit.value, nivel: niv.value, libros: niv.value ? lib.value : '', estacion: SEASONS[Number(est.value) - 1] })); } catch (e) { /* without storage it is made from its sheet */ }
          location.hash = '#alianza--propia';
        }
        ctx.openSaga(ses, r.saga.id);
      });
      panel.appendChild(form);
    }

    /* ---------- mis creaciones: lo que has escrito, repartido por clases, con la saga a la que pertenece */
    function pCreaciones() {
      if (!creaciones) {
        panel.appendChild(el('p', { class: 'gate-busy', role: 'status', text: 'Buscando lo que has creado…' }));
        api('contenido', { token: ses.token }).then(r => { creaciones = r.items; if (tab === 'creaciones') { panel.innerHTML = ''; pCreaciones(); } },
          e => { if (tab === 'creaciones') { panel.innerHTML = ''; panel.appendChild(el('p', { class: 'gate-err', role: 'alert', text: e.message })); } });
        return;
      }
      const sagaDe = {};
      ses.perfil.sagas.forEach(s => { sagaDe[s.id] = s.nombre; });
      let filtro = '';
      const lista = el('div', { class: 'crea' });
      const abrirItem = (it, hash) => { location.hash = hash || ''; ctx.openSaga(ses, it.saga); };
      const nombrePj = (it, id) => { const m = creaciones.find(x => x.saga === it.saga && x.ruta === 'personajes/' + id); return m && m.datos && m.datos.nombre ? m.datos.nombre : id; };
      const est = d => (d.est ? SEASONS[Number(d.est) - 1] + ' de ' + d.anio : '');
      const ocultos = () => String(lsGet(K_OCULTOS) || '').split(',').filter(Boolean);
      const guardaOcultos = l => lsSet(K_OCULTOS, l.length ? l.join(',') : null);
      const todas = el('button', { type: 'button', class: 'glink', onclick: () => {
        guardaOcultos(SEC_CREA.every(([k]) => ocultos().includes(k)) ? [] : SEC_CREA.map(([k]) => k));
        pintaLista();
      } });
      /* a saga you are master of: enter it, or delete it for ever after writing ELIMINAR */
      function filaSaga(x) {
        const sg = x.saga, fila = el('div', { class: 'crea-row' });
        const caja = el('div', { class: 'crea-del', hidden: true });
        const abre = () => {
          caja.hidden = false; borrar.hidden = true;
          caja.replaceChildren(el('p', { class: 'gate-busy', role: 'status', text: 'Mirando lo que contiene…' }));
          api('resumenSaga', { token: ses.token, saga: sg.id }).then(r => {
            const docs = r.docs || {}, n = Object.values(docs).reduce((a, b) => a + b, 0), pj = docs.personajes || 0;
            const err = errBox();
            const nom = campo('del-' + sg.id, 'text', { placeholder: 'ELIMINAR', autocapitalize: 'characters' });
            const go = el('button', { type: 'button', class: 'gbtn danger', text: 'Eliminar para siempre', disabled: true });
            nom.addEventListener('input', () => { go.disabled = nom.value.trim() !== 'ELIMINAR'; });
            go.addEventListener('click', async () => {
              go.disabled = true; showErr(err, '');
              try {
                await api('eliminarSaga', { token: ses.token, saga: sg.id });
                ses.perfil = (await api('perfil', { token: ses.token })).perfil;
                creaciones = creaciones.filter(it => it.saga !== sg.id);
                if (filtro === sg.id) filtro = '';
                dice('La ' + sg.nombre + ' se ha eliminado.');
                pinta();
              } catch (e) { showErr(err, e.message || 'No se ha podido eliminar la saga.'); go.disabled = false; }
            });
            caja.replaceChildren(
              el('p', { class: 'gate-err', text: 'El borrado es permanente y no se puede deshacer: ni tú ni nadie podrá recuperarla desde la web.' }),
              el('p', { class: 'gate-hint', text: 'Se borra todo lo que tiene: ' + pj + (pj === 1 ? ' personaje' : ' personajes') + ' y ' + (n - pj) + ' documentos más (estaciones, vis, tesorería, crónica, partidas…)' +
                (r.hojas ? ', ' + r.hojas + (r.hojas === 1 ? ' hoja de cálculo' : ' hojas de cálculo') : '') + ' y la pertenencia de ' + r.miembros + (r.miembros === 1 ? ' persona' : ' personas') +
                ' (sus cuentas no se borran). Si quieres conservar algo, entra antes y descarga una copia en la pantalla del máster.' }),
              fld('del-' + sg.id, 'Para confirmar, escribe ELIMINAR', nom), err,
              el('div', { class: 'gate-act' }, [go, el('button', { type: 'button', class: 'glink', text: 'Cancelar', onclick: () => { caja.hidden = true; borrar.hidden = false; } })]));
            nom.focus();
          }, e => { caja.replaceChildren(el('p', { class: 'gate-err', role: 'alert', text: e.message })); borrar.hidden = false; });
        };
        const borrar = el('button', { type: 'button', class: 'glink danger', text: 'Eliminar', onclick: abre });
        fila.append(el('div', { class: 'crea-t' }, [el('b', { text: x.titulo }), x.detalle ? el('small', { text: x.detalle }) : null]),
          el('span', { class: 'chip chip-master', text: 'Máster' }),
          el('button', { type: 'button', class: 'glink', text: 'Entrar', onclick: () => ctx.openSaga(ses, sg.id) }), borrar);
        return el('div', { class: 'crea-saga' }, [fila, caja]);
      }
      function pintaLista() {
        lista.innerHTML = '';
        const its = creaciones.filter(it => !filtro || it.saga === filtro);
        const grupos = { sagas: [], personajes: [], hechizos: [], libros: [], estaciones: [], dinero: [] };
        // the sagas you are master of: the only ones you can delete
        ses.perfil.sagas.filter(sg => sg.rol === 'master' && (!filtro || sg.id === filtro)).forEach(sg => grupos.sagas.push({ saga: sg, titulo: sg.nombre,
          detalle: sg.alianza ? 'Alianza ' + sg.alianza : '' }));
        its.forEach(it => {
          const d = it.datos || {}, id = it.ruta.split('/')[1];
          if (it.ruta.startsWith('personajes/')) {
            grupos.personajes.push({ it, titulo: d.nombre || id, detalle: [d.tipo, d.casa, d.concepto].filter(Boolean).join(' · '), hash: '#pj--' + id });
            (Array.isArray(d.hechizos) ? d.hechizos : []).forEach(x => grupos.hechizos.push({ it, titulo: x.n || 'Hechizo sin nombre',
              detalle: [[x.tec, x.forma].filter(Boolean).join(' '), x.nivel ? 'nivel ' + x.nivel : '', x.alc, x.dur, x.obj, 'de ' + (d.nombre || id)].filter(Boolean).join(' · '), hash: '#pj--' + id, orden: it.actualizado }));
          } else if (it.ruta.startsWith('avance/')) {
            const libro = /^Estudio: (summa|tractatus)/i.test(d.tipo || '');
            (libro ? grupos.libros : grupos.estaciones).push({ it, titulo: libro ? (d.nota || d.actividad || 'Libro sin título') : (d.tipo || d.actividad || 'Actividad'),
              detalle: [nombrePj(it, d.pj), est(d), libro ? d.tipo : ''].filter(Boolean).join(' · '), hash: '#pj--' + d.pj });
          } else if (it.ruta.startsWith('vis/')) {
            grupos.dinero.push({ it, titulo: 'Vis · ' + (d.tipo || 'Movimiento'), detalle: [est(d), d.nota].filter(Boolean).join(' · '), hash: '#estaciones' });
          } else if (it.ruta.startsWith('tesoreria/')) {
            grupos.dinero.push({ it, titulo: d.concepto || 'Movimiento', detalle: [est(d), d.libras != null ? d.libras + ' libras' : ''].filter(Boolean).join(' · '), hash: '#estaciones' });
          }
        });
        let total = 0;
        SEC_CREA.forEach(([k, t]) => {
          const g = grupos[k];
          if (!g.length) return;
          total += g.length;
          // each section shows or hides with its button; what is hidden is remembered in this browser
          const oculto = ocultos().includes(k);
          const caja = el('div', { class: 'crea-sec', id: 'crea-' + k, hidden: oculto ? true : null });
          lista.appendChild(el('div', { class: 'crea-h' }, [el('h3', { class: 'gate-h2', text: t + ' (' + g.length + ')' }),
            el('button', { type: 'button', class: 'glink', 'aria-expanded': String(!oculto), 'aria-controls': caja.id, text: oculto ? 'Mostrar' : 'Ocultar',
              onclick: () => { const o = ocultos().filter(x => x !== k); if (!oculto) o.push(k); guardaOcultos(o); pintaLista(); } })]));
          lista.appendChild(caja);
          g.forEach(x => caja.appendChild(x.saga ? filaSaga(x) : el('div', { class: 'crea-row' }, [
            el('div', { class: 'crea-t' }, [el('b', { text: x.titulo }), x.detalle ? el('small', { text: x.detalle }) : null]),
            el('span', { class: 'chip', text: sagaDe[x.it.saga] || x.it.sagaNombre }),
            el('button', { type: 'button', class: 'glink', text: 'Abrir', onclick: () => abrirItem(x.it, x.hash) })])));
        });
        todas.textContent = SEC_CREA.every(([k]) => ocultos().includes(k)) ? 'Mostrar todos los apartados' : 'Ocultar todos los apartados';
        if (!total) lista.appendChild(el('p', { class: 'gate-hint', text: creaciones.length ? 'No hay nada de esa saga.' : 'Todavía no has creado nada. Lo que escribas en una saga (personajes, estaciones, movimientos de vis y de tesorería) aparecerá aquí, con la saga a la que pertenece.' }));
      }
      if (ses.perfil.sagas.length > 1) {
        const sel = el('select', { id: 'z-filtro', 'aria-label': 'Filtrar por saga' }, [el('option', { value: '', text: 'Todas mis sagas' })].concat(ses.perfil.sagas.map(s => el('option', { value: s.id, text: s.nombre }))));
        sel.addEventListener('change', () => { filtro = sel.value; pintaLista(); });
        panel.appendChild(el('div', { class: 'gate-act' }, [sel, el('button', { type: 'button', class: 'glink', text: 'Actualizar', onclick: () => { creaciones = null; pinta(); } }), todas]));
      } else panel.appendChild(el('div', { class: 'gate-act' }, [el('button', { type: 'button', class: 'glink', text: 'Actualizar', onclick: () => { creaciones = null; pinta(); } }), todas]));
      panel.appendChild(lista);
      panel.appendChild(estado);
      pintaLista();
    }

    /* ---------- mi perfil: imagen, nombre y correo, contraseña y sesiones */
    function pPerfil() {
      const p = ses.perfil;
      const guardar = async (datos, msg) => {
        try { ses.perfil = (await api('actualizarPerfil', Object.assign({ token: ses.token }, datos))).perfil; pintaCab(); dice(msg); pinta(); return true; }
        catch (e) { dice(e.message); return false; }
      };
      // imagen
      const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', id: 'z-img', hidden: true });
      file.addEventListener('change', async () => {
        const f = file.files && file.files[0];
        file.value = '';
        if (!f) return;
        try { await guardar({ avatar: await reducir(f, 256) }, 'Imagen cambiada.'); } catch (e) { dice(e.message); }
      });
      const imagen = el('div', { class: 'zona-img' }, [avatar(p, 96), el('div', { class: 'gate-act' }, [
        el('button', { type: 'button', class: 'gbtn', text: p.avatar ? 'Cambiar la imagen' : 'Poner una imagen', onclick: () => file.click() }), file,
        p.avatar ? el('button', { type: 'button', class: 'glink', text: 'Quitar', onclick: () => guardar({ avatar: '' }, 'Imagen quitada.') }) : null])]);
      // nombre y correo
      const nombre = campo('p-nombre', 'text', { value: p.nombre, maxlength: '60', autocomplete: 'name', spellcheck: 'true' });
      const email = campo('p-email', 'email', { value: p.email, maxlength: '120', autocomplete: 'email' });
      const datos = el('form', { class: 'gate-form gate-plain', novalidate: true }, [
        el('h3', { class: 'gate-h2', text: 'Mis datos' }), fld('p-nombre', 'Nombre que se verá', nombre), fld('p-email', 'Correo', email, 'Para recuperar la contraseña.'),
        el('div', { class: 'gate-act' }, [el('button', { type: 'submit', class: 'gbtn', text: 'Guardar' })])]);
      datos.addEventListener('submit', ev => { ev.preventDefault(); guardar({ nombre: nombre.value, email: email.value }, 'Datos guardados.'); });
      // contraseña
      const errC = errBox();
      const c0 = claveConOjo('p-actual', 'current-password', 'Contraseña actual');
      const c1 = claveConOjo('p-nueva', 'new-password', 'Contraseña nueva', 'Al menos 8 caracteres.');
      const c2 = claveConOjo('p-nueva2', 'new-password', 'Repite la contraseña nueva');
      const goC = el('button', { type: 'submit', class: 'gbtn', text: 'Cambiar la contraseña' });
      const clave = el('form', { class: 'gate-form gate-plain', novalidate: true }, [el('h3', { class: 'gate-h2', text: 'Contraseña' }), c0.box, c1.box, c2.box, errC, el('div', { class: 'gate-act' }, [goC])]);
      enviar(clave, goC, errC, 'Cambiando…', async () => {
        if (c1.input.value !== c2.input.value) { c2.input.focus(); throw new Error('Las dos contraseñas nuevas tienen que ser iguales.'); }
        const r = await api('cambiarPassword', { token: ses.token, actual: c0.input.value, nueva: c1.input.value });
        ctx.putSession({ token: r.token }, !!lsGet('em:sesion'));
        ses.token = r.token;
        clave.reset(); goC.disabled = false; goC.textContent = 'Cambiar la contraseña';
        dice('Contraseña cambiada. En los demás dispositivos tendrás que entrar de nuevo.');
      });
      // sesiones
      const cerrar = el('button', { type: 'button', class: 'glink', text: 'Cerrar sesión en todos los dispositivos', onclick: async () => {
        try { const r = await api('cerrarSesiones', { token: ses.token }); ctx.putSession({ token: r.token }, !!lsGet('em:sesion')); ses.token = r.token; dice('Se ha cerrado la sesión en los demás dispositivos.'); }
        catch (e) { dice(e.message); }
      } });
      [imagen, datos, clave].forEach(f => panel.appendChild(f));
      panel.appendChild(el('div', { class: 'gate-act' }, [cerrar]));
      panel.appendChild(estado);
    }

    pintaCab(); pintaTabs(); pinta();
    showGate([notice, cab, tabs, panel]);
    const card = document.querySelector('#gate .gate-card');
    if (card) card.classList.add('zona');
  }

  return { auth: auth, zona: zona };
}

export { crear };
