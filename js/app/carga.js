/* La portada no carga lo de la saga (saga/todo.js): se pide aquí cuando hace falta (una página de ayudas, la saga, el buscador),
   con todos sus módulos a la vez. */
import { h } from './base.js';

// (la lista la escribe herramientas/precarga.py --escribir)
const MODULOS = `
/* precarga:inicio */
saga/todo.js
saga/rules.js
saga/core.js
saga/home.js
saga/characters.js
blocks.js
saga/iconosdatos.js
saga/iconosvd.js
saga/reinos.js
saga/seasons.js
creation/rules.js
creation/editor.js
master.js
info.js
libroguia.js
saga/covenant.js
saga/habilidades.js
saga/perfil.js
saga/botonmarca.js
imagenvd.js
saga/homebrew.js
saga/reglasoficiales.js
saga/virtudesjuego.js
saga/visitas.js
saga/hechizoregla.js
saga/deshacer.js
saga/imagenes.js
saga/auras.js
saga/galeria.js
saga/correspondencia.js
saga/revision.js
saga/crepusculopend.js
saga/lanzapend.js
saga/criaturas.js
saga/pnjlugar.js
saga/paquetes.js
saga/agenda.js
saga/mesa.js
saga/actosregla.js
saga/registrotiradas.js
saga/elegiractividad.js
saga/autoguardado.js
saga/grogselegir.js
saga/historial.js
saga/alianzahojas.js
saga/envejecimiento.js
saga/objetivos.js
saga/tarjetalibro.js
saga/informidad.js
saga/resistencia.js
saga/doma.js
saga/lazos.js
saga/magiaasist.js
saga/maleficia.js
saga/magiapropia.js
saga/magiapropiadatos.js
saga/sobreui.js
saga/vistamovil.js
saga/crepusculos.js
saga/crepefectos.js
saga/crepefectoslim.js
saga/milagros.js
saga/fe.js
saga/hechizoasist.js
saga/magiaregla.js
saga/seldibujo.js
saga/aurasel.js
saga/historia.js
saga/saludicono.js
saga/hechizotip.js
saga/combate.js
saga/criaturavd.js
saga/efectosmagicos.js
saga/nuevo.js
saga/criaturaasist.js
saga/confianza.js
saga/analisis.js
saga/pjfile.js
saga/hojapdf.js
saga/equipo.js
saga/rituales.js
saga/asignaroles.js
saga/iconos.js
saga/rutinas.js
saga/library.js
saga/cifras.js
saga/laboratory.js
saga/armeria.js
saga/vispagina.js
saga/alianzactx.js
saga/cronica.js
saga/biblioteca.js
saga/hbview.js
generador.js
saga/presentacion.js
saga/virtudesficha.js
saga/tirador.js
saga/cambiaformas.js
saga/reglaspanel.js
guias.js
generadormagia.js
creation/generos.js
saga/avances.js
saga/tarjetaavance.js
saga/condiciones.js
saga/bibliotecalibro.js
saga/bibaliada.js
saga/labwork.js
saga/mejoralab.js
saga/montalab.js
saga/invitado.js
saga/labveta.js
saga/servicio.js
saga/matrizlab.js
saga/estacion.js
saga/anadir.js
saga/tarjetasel.js
saga/escenas.js
saga/actividades.js
saga/copialibro.js
saga/grupo.js
saga/eligerasgo.js
saga/sobrenatural.js
saga/finanzaslibro.js
saga/alianza.js
saga/rdomisterio.js
creation/vdtab.js
creation/sptab.js
saga/plantillas.js
saga/filtros.js
creation/pestanas.js
saga/desplegable.js
saga/tamanos.js
astro.js
saga/alianzaprincipal.js
saga/partidas.js
saga/asentar.js
saga/tablas.js
saga/viaje.js
saga/correspondenciamaster.js
saga/permisos.js
saga/copias.js
saga/abandonados.js
saga/afecta.js
saga/crepcomun.js
saga/tradiciones.js
dudosos.js
situacion.js
tribunales.js
saga/alianzarecursos.js
saga/mapaalianzas.js
saga/interacciones.js
saga/efectosdur.js
saga/imagenlibro.js
saga/imagenarte.js
saga/mesaquien.js
saga/bestiarioregla.js
saga/criaturaregla.js
saga/criaturareglaf.js
saga/criaturareglai.js
saga/modocombate.js
saga/mesacombate.js
saga/actosoficio.js
saga/actosmisterio.js
saga/actosinvestiga.js
saga/aura.js
saga/gobierno.js
saga/concilio.js
saga/auravis.js
saga/lealtad.js
saga/pasoregla.js
saga/labregla.js
saga/proyectos.js
saga/similar.js
formamaterial.js
saga/textoobjeto.js
saga/libros.js
saga/crepusculo.js
saga/reinosregla.js
saga/magiapropiatrad.js
saga/artespropias.js
saga/crepusculoslim.js
saga/crepdecide.js
saga/criaturadatos.js
saga/criaturadatosf.js
saga/eligehechizo.js
saga/afectaed.js
saga/criaturaasistf.js
saga/criaturaasisti.js
saga/criaturareglad.js
saga/criaturaasistd.js
saga/criaturaasista.js
saga/criaturaelige.js
saga/traspaso.js
saga/menucontexto.js
saga/equipolom.js
saga/reglasalianza.js
saga/laboratoriolibro.js
saga/generadores.js
objetos.js
saga/formaobjeto.js
saga/labasist.js
saga/sanctum.js
saga/labaspectos.js
saga/labplano.js
saga/labplanocas.js
saga/labmenus.js
saga/labcasillas.js
saga/labvistas.js
saga/valoresarma.js
saga/aegis.js
saga/fichaalianza.js
saga/graficasalianza.js
saga/documentos.js
fymselector.js
saga/ventanitas.js
saga/actosbase.js
saga/agencia.js
saga/menciones.js
saga/pasoasist.js
saga/pcedit.js
saga/hojasimp.js
saga/alianzaviabilidad.js
saga/imagenvt.js
saga/iconosdesplegable.js
saga/reglas.js
saga/calendario.js
saga/partidapjs.js
saga/tiradas.js
saga/librosnombres.js
saga/alianzaazar.js
saga/espias.js
saga/hechizossaga.js
objetosalianzas.js
saga/labiconos.js
saga/labplanodibujos.js
saga/sanctumlibro.js
saga/labdibujoscas.js
saga/labmuebles.js
saga/viajeespia.js
saga/agencias.js
/* precarga:fin */
`;

let M = null, espera = null, pedidos = false;
const cargada = () => M;

function precarga(rutas) {
  rutas.forEach(p => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = new URL(p, import.meta.url).href; document.head.appendChild(l); });
}
// un módulo que falla no se vuelve a pedir en la misma página: hay que recargarla
function aviso() {
  if (document.querySelector('.aviso-carga')) return;
  document.body.appendChild(h('div', { class: 'aviso-version aviso-carga', role: 'alert' }, [
    'No se ha podido cargar una parte de la web. Comprueba la conexión. ',
    h('button', { type: 'button', onclick: () => location.reload() }, 'Reintentar')]));
}
/* carga lo de la saga (una sola vez) y la arranca; extra: módulos de la página a la que se va, para pedirlos a la vez */
function cargaSaga(extra) {
  if (extra) precarga(extra);
  if (M) return Promise.resolve(M);
  if (!pedidos) { pedidos = true; precarga(MODULOS.split(/\s+/).filter(p => p && !p.startsWith('/*') && p.endsWith('.js'))); }
  if (!espera) espera = import('./saga/todo.js').then(m => {
    M = m;
    try { m.home.renderSagaSide(); m.core.sagaInit(); } catch (e) { console.error(e); }
    return m;
  }, e => { console.error(e); espera = null; aviso(); throw e; });
  return espera;
}

export { cargada, cargaSaga };
