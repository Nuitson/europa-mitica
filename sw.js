/* Europa Mítica: guarda la web en este navegador para abrirla sin conexión y para que una versión nueva solo descargue lo que cambia.

   Huellas. api/huellas.php da la huella (SHA-1 recortado) de cada archivo de FILES. Cada versión es una caché completa
   («europa-mitica-v…»). Al instalar una, los archivos que la anterior ya tiene con la misma huella se copian de ella (se comprueba
   su contenido, así que vale también para cachés sin huellas) y solo se descargan los demás.

   En la web pública. En cada navegación se piden a la vez index.html y las huellas:
   · si las huellas son las de la copia, esa pestaña se sirve de la copia, sin preguntar al servidor archivo por archivo;
   · si algo ha cambiado (aunque nadie haya subido CACHE), esa pestaña va entera a la red, y en segundo plano se prepara una caché
     nueva (solo se descargan los archivos cambiados) que sustituye a la otra cuando está completa; a las demás pestañas se les
     avisa («nueva-version», gate.js);
   · cada pestaña se queda con su juego de archivos (la caché vieja no se borra mientras la use alguna): no se mezclan versiones.
   Sin huellas (el servidor falla) todo sigue como antes: red primero y la copia si no hay red o tarda.
   En localhost y 127.0.0.1, red primero siempre (ahí se programa).

   El servidor de la saga (api/) nunca se guarda, salvo las imágenes (em-imagenes); libros/ tampoco.
   The hosting tells browsers to keep .js and .css for a month, so every request that goes to the network asks the server
   (cache: 'no-cache', a short 304 when nothing changed).
   Keep FILES in step with the repository: a new module, image or data file goes here too. */
const CACHE = 'europa-mitica-v749';
const FILES = [
  './',
  'index.html',
  'config.js',
  'css/styles.css',
  'js/gate.js',
  'js/letra.js',
  'js/i18n.js',
  'data/i18n/en.json',
  'data/i18n/es.json',
  'data/i18n/en-inicio.json',
  'data/i18n/en-saga.json',
  'data/i18n/es-hechizos.json',
  'data/i18n/es-armas.json',
  'data/i18n/en-ficha.json',
  'data/i18n/en-ficha2.json',
  'js/cuenta.js',
  'js/app/astro.js',
  'js/app/base.js',
  'js/app/prefs.js',
  'js/app/secciones.js',
  'js/app/favoritos.js',
  'js/app/saga/perfil.js',
  'js/app/guiasalianzas.js',
  'js/app/guiascastas.js',
  'js/app/guiassocietates.js',
  'js/app/blocks.js',
  'js/app/libroguia.js',
  'js/app/librostexto.js',
  'js/app/saga/librotexto.js',
  'js/app/saga/tmcalc_a.js',
  'data/tm-a.json',
  'js/app/saga/tmcalc_b.js',
  'data/tm-b.json',
  'js/app/saga/tmcalc_c.js',
  'data/tm-c.json',
  'js/app/saga/tmcalc_d.js',
  'data/tm-d.json',
  'js/app/saga/tmcalc_e.js',
  'data/tm-e.json',
  'js/app/saga/tmcalc_f.js',
  'data/tm-f.json',
  'js/app/saga/tmcalc_g.js',
  'data/tm-g.json',
  'js/app/saga/rfcalc_a.js',
  'data/rf-a.json',
  'js/app/saga/rfcalc_b.js',
  'data/rf-b.json',
  'js/app/saga/rfcalc_c.js',
  'data/rf-c.json',
  'js/app/saga/rfcalc_d.js',
  'data/rf-d.json',
  'js/app/saga/apcalc_a.js',
  'data/ap-a.json',
  'js/app/saga/apcalc_b.js',
  'data/ap-b.json',
  'js/app/saga/apcalc_c.js',
  'data/ap-c.json',
  'js/app/saga/apcalc_d.js',
  'data/ap-d.json',
  'js/app/saga/ancalc_a.js',
  'js/app/saga/ancalc_b.js',
  'js/app/saga/ancalc_c.js',
  'js/app/saga/ancalc_d.js',
  'js/app/saga/ancalc_e.js',
  'js/app/saga/ancalc_f.js',
  'js/app/saga/ancalc_g.js',
  'js/app/saga/ancalc_h.js',
  'js/app/saga/ancalc_i.js',
  'data/an-a.json',
  'data/an-b.json',
  'data/an-c.json',
  'data/an-d.json',
  'data/an-e.json',
  'data/an-f.json',
  'data/an-g.json',
  'data/an-h.json',
  'data/an-i.json',
  'js/app/saga/hmcalc_a.js',
  'js/app/saga/hmcalc_b.js',
  'js/app/saga/hmcalc_c.js',
  'js/app/saga/hmcalc_d.js',
  'js/app/saga/hmcalc_e.js',
  'js/app/saga/hmcalc_f.js',
  'data/hm-a.json',
  'data/hm-b.json',
  'data/hm-c.json',
  'data/hm-d.json',
  'data/hm-e.json',
  'data/hm-f.json',
  'js/app/saga/rvcalc_a.js',
  'js/app/saga/rvcalc_b.js',
  'js/app/saga/rvcalc_c.js',
  'js/app/saga/rvcalc_d.js',
  'data/rv-a.json',
  'data/rv-b.json',
  'data/rv-c.json',
  'data/rv-d.json',
  'data/ib-a.json',
  'data/ib-b.json',
  'data/ib-c.json',
  'data/ib-d.json',
  'data/ib-e.json',
  'data/ib-f.json',
  'data/ib-g.json',
  'data/ib-h.json',
  'data/ib-i.json',
  'js/app/dudosos.js',
  'js/app/creation/editor.js',
  'js/app/creation/pestanas.js',
  'js/app/creation/rules.js',
  'js/app/creation/vdtab.js',
  'js/app/creation/sptab.js',
  'js/app/creation/generos.js',
  'js/app/info.js',
  'js/app/imagenvd.js',
  'js/app/saga/viaje.js',
  'js/app/saga/correspondenciamaster.js',
  'viaje/index.html',
  'js/app/main.js',
  'js/app/carga.js', 'js/app/saga/todo.js',
  'js/app/saga/historial.js', 'js/app/saga/permisos.js', 'js/app/saga/copias.js', 'js/app/saga/registrotiradas.js', 'js/app/saga/mesa.js', 'js/app/saga/mesaquien.js', 'js/app/saga/tirador.js', 'js/app/saga/mesacombate.js', 'js/app/saga/agenda.js',
  'manifest.json', 'img/app/icono-180.png', 'img/app/icono-192.png', 'img/app/icono-512.png', 'img/app/icono-lleno-512.png',
  'js/app/master.js',
  'js/app/saga/alianza.js',
  'js/app/saga/alianzahojas.js',
  'js/app/saga/alianzaviabilidad.js',
  'js/app/saga/nombreslengua.js', 'js/app/saga/generapj.js',
  'js/app/saga/alianzactx.js',
  'js/app/saga/tarjetalibro.js',
  'js/app/saga/anadir.js',
  'js/app/saga/hechizossaga.js',
  'js/app/saga/eligehechizo.js',
  'js/app/saga/tarjetaavance.js',
  'js/app/saga/eligerasgo.js',
  'js/app/saga/sobrenatural.js',
  'js/app/saga/hechizotip.js',
  'js/app/saga/cifras.js',
  'js/app/saga/condiciones.js',
  'js/app/saga/imagenlibro.js',
  'js/app/saga/imagenvt.js',
  'js/app/saga/deshacer.js',
  'js/app/saga/autoguardado.js',
  'js/app/saga/imagenes.js',
  'js/app/saga/imagenarte.js',
  'js/app/saga/aegis.js',
  'js/app/saga/visitas.js',
  'js/app/saga/auravis.js',
  'js/app/saga/filtros.js',
  'js/app/saga/reglasalianza.js',
  'js/app/saga/graficasalianza.js',
  'js/app/saga/analisis.js',
  'js/app/saga/fichaalianza.js',
  'js/app/saga/vispagina.js',
  'js/app/saga/creadoralianza.js',
  'js/app/saga/finanzaslibro.js',
  'js/app/saga/precios.js',
  'js/app/saga/visfuentes.js',
  'js/app/saga/visreglas.js',
  'js/app/saga/bibliotecalibro.js',
  'js/app/saga/biblioteca.js',
  'js/app/saga/armeria.js',
  'js/app/saga/asignaroles.js',
  'js/app/saga/valoresarma.js',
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
  'js/app/generadormagia.js',
  'js/app/objetos.js',
  'js/app/objetosalianzas.js',
  'js/app/formamaterial.js',
  'js/app/fymselector.js',
  'js/app/saga/generadores.js',
  'js/app/saga/envejecimiento.js',
  'js/app/saga/paquetes.js',
  'js/app/saga/estacion.js',
  'js/app/saga/objetivos.js',
  'js/app/saga/proyectos.js',
  'js/app/saga/agencia.js',
  'js/app/saga/informidad.js',
  'js/app/saga/magiapropia.js',
  'js/app/saga/magiapropiadatos.js',
  'js/app/saga/magiapropiatrad.js',
  'js/app/saga/artespropias.js',
  'js/app/saga/maleficia.js',
  'js/app/saga/milagros.js',
  'js/app/saga/sobreui.js',
  'js/app/saga/vistamovil.js',
  'js/app/saga/combate.js',
  'js/app/saga/resistencia.js',
  'js/app/saga/criaturas.js',
  'js/app/saga/criaturavd.js',
  'js/app/saga/efectosmagicos.js',
  'js/app/saga/efectosdur.js',
  'js/app/saga/afecta.js',
  'js/app/saga/afectaed.js',
  'js/app/saga/lanzapend.js',
  'js/app/saga/grogselegir.js',
  'js/app/saga/alianzaazar.js',
  'js/app/saga/librosnombres.js',
  'js/app/saga/alianzaprincipal.js',
  'js/app/saga/alianzarecursos.js',
  'js/app/saga/interacciones.js',
  'js/app/saga/mapaalianzas.js',
  'js/app/saga/espias.js',
  'js/app/saga/viajeespia.js',
  'js/app/saga/bibaliada.js',
  'js/app/saga/crepusculo.js',
  'js/app/saga/crepusculopend.js',
  'js/app/saga/crepdecide.js',
  'js/app/saga/crepefectos.js',
  'js/app/saga/crepefectoslim.js',
  'js/app/saga/crepusculoslim.js',
  'js/app/saga/auras.js',
  'js/app/saga/tablas.js',
  'js/app/saga/confianza.js',
  'js/app/saga/fe.js',
  'js/app/saga/cambiaformas.js',
  'js/app/saga/tiradas.js',
  'js/app/saga/nuevo.js',
  'js/app/saga/plantillas.js',
  'js/app/saga/virtudesjuego.js',
  'js/app/saga/virtudesficha.js',
  'js/app/saga/magiaregla.js',
  'js/app/saga/magiaasist.js',
  'js/app/saga/crepcomun.js',
  'js/app/saga/crepusculos.js',
  'js/app/saga/labregla.js',
  'js/app/saga/labasist.js',
  'js/app/saga/sanctum.js',
  'js/app/saga/sanctumlibro.js',
  'js/app/saga/rutinas.js',
  'js/app/saga/mejoralab.js', 'js/app/saga/montalab.js', 'js/app/saga/invitado.js', 'js/app/saga/servicio.js', 'js/app/saga/hojasimp.js',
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
  'js/app/saga/traspaso.js',
  'js/app/saga/traspasoia.js',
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
  'js/app/saga/librosreglas.js',
  'js/app/saga/doma.js',
  'js/app/saga/grupo.js',
  'js/app/saga/lazos.js',
  'js/app/saga/actosregla.js',
  'js/app/saga/actosbase.js',
  'js/app/saga/actosoficio.js',
  'js/app/saga/actosmisterio.js',
  'js/app/saga/actosinvestiga.js',
  'js/app/saga/avances.js',
  'js/app/saga/rdomisterio.js',
  'js/app/saga/rmcalc_a.js',
  'js/app/saga/rmcalc_b.js',
  'js/app/saga/rmcalc_c.js',
  'js/app/saga/rmcalc_d.js',
  'js/app/saga/rmcalc_e.js',
  'js/app/saga/lords-of-men.js',
  'js/app/saga/cities-guilds.js',
  'js/app/saga/cgcalc_b.js',
  'js/app/saga/cgcalc_e.js',
  'js/app/saga/lomcalc_a.js',
  'js/app/saga/lomcalc_b.js',
  'js/app/saga/lomcalc_c.js',
  'js/app/saga/lomcalc_d.js',
  'js/app/saga/lomcalc_e.js',
  'js/app/saga/lomcalc_f.js',
  'js/app/saga/bestiariolomb.js',
  'js/app/saga/bestiariocg.js',
  'js/app/saga/equipolom.js',
  'js/app/saga/iconos.js',
  'js/app/saga/iconosdatos.js',
  'js/app/saga/iconosvd.js',
  'js/app/saga/seldibujo.js',
  'js/app/saga/desplegable.js',
  'js/app/saga/menucontexto.js',
  'js/app/saga/iconosdesplegable.js',
  'js/app/saga/tarjetasel.js',
  'js/app/saga/textoobjeto.js',
  'js/app/saga/botonmarca.js',
  'js/app/saga/saludicono.js',
  'js/app/saga/historia.js',
  'js/app/saga/aurasel.js',
  'js/app/saga/reinos.js',
  'js/app/saga/revision.js',
  'js/app/saga/pnjlugar.js',
  'js/app/saga/art-academe.js',
  'js/app/saga/reino-infernal.js',
  'js/app/saga/reino-divino.js',
  'js/app/saga/rdcalc_a.js',
  'js/app/saga/rdcalc_b.js',
  'js/app/saga/rdcalc_c.js',
  'js/app/saga/rdcalc_d.js',
  'js/app/saga/rdcalc_e.js',
  'js/app/saga/rdcalc_f.js',
  'js/app/saga/ricalc_a.js',
  'js/app/saga/ricalc_b.js',
  'js/app/saga/ricalc_c.js',
  'js/app/saga/ricalc_d.js',
  'js/app/saga/ricalc_e.js',
  'js/app/saga/ricalc_f.js',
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
  'js/app/saga/asentar.js',
  'js/app/saga/repartovis.js',
  'js/app/saga/pcedit.js',
  'js/app/saga/cronica.js',
  'js/app/saga/documentos.js',
  'js/app/saga/galeria.js',
  'js/app/saga/partidas.js', 'js/app/saga/partidapjs.js', 'js/app/saga/escenas.js', 'js/app/saga/menciones.js', 'js/app/saga/reglas.js', 'js/app/saga/calendario.js',
  'js/app/saga/presentacion.js',
  'js/app/saga/ventanitas.js',
  'js/app/saga/hojapdf.js',
  'js/app/saga/equipo.js',
  'js/app/saga/reglasoficiales.js',
  'js/app/saga/reglaspanel.js',
  'js/app/estandarte.js',
  'js/app/saga/modocombate.js',
  'js/app/saga/rituales.js',
  'js/app/saga/hbview.js',
  'js/app/saga/home.js',
  'js/app/saga/homebrew.js',
  'js/app/saga/labwork.js',
  'js/app/saga/similar.js',
  'js/app/saga/laboratory.js',
  'js/app/saga/labmenus.js',
  'js/app/saga/labcasillas.js',
  'js/app/saga/labmuebles.js',
  'js/app/saga/labveta.js',
  'js/app/saga/labaspectos.js',
  'js/app/saga/labplano.js',
  'js/app/saga/labvistas.js',
  'js/app/saga/labplanocas.js',
  'js/app/saga/labdibujoscas.js',
  'js/app/saga/labplanodibujos.js',
  'js/app/saga/labiconos.js',
  'js/app/saga/formaobjeto.js',
  'js/app/saga/lab3d.js',
  'js/app/saga/lab3dmodelos.js',
  'js/app/saga/lab3dobjetos.js',
  'js/app/saga/lab3dsitios.js',
  'js/lib/three-lab.js',
  'js/app/saga/library.js',
  'js/app/saga/pjfile.js',
  'js/app/saga/rules.js',
  'js/app/saga/seasons.js',
  'js/app/saga/correspondencia.js',
  'js/app/saga/abandonados.js',
  'js/app/saga/actividades.js',
  'js/app/saga/copialibro.js',
  'js/app/saga/elegiractividad.js',
  'js/app/saga/matrizlab.js',
  'js/app/saga/state.js',
  'js/app/saga/tamanos.js',
  'js/app/search.js',
  'js/app/buscador.js',
  'js/app/tree.js',
  'js/app/views.js',
  'data/alianza.json',
  'data/ayudas.json',
  'data/hechizos.json',
  'data/traspaso.txt',
  'data/grog-paquetes.json',
  'data/iberia.json',
  'data/tradiciones.json',
  'data/provenza.json',
  'data/libros-hecho.json',
  'data/libros-nombres.json',
  'data/bonisagus.json',
  'data/guernicus.json',
  'data/mercere.json',
  'data/tremere.json',
  'data/vd-breve.json',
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
  'data/es/lom-a.json',
  'data/es/lom-b.json',
  'data/es/lom-c.json',
  'data/es/lom-d.json',
  'data/es/lom-e.json',
  'data/es/lom-f.json',
  'data/cg-a.json',
  'data/cg-b.json',
  'data/cg-c.json',
  'data/cg-d.json',
  'data/cg-e.json',
  'data/cg-f.json',
  'data/es/cg-a.json',
  'data/es/cg-b.json',
  'data/es/cg-c.json',
  'data/es/cg-d.json',
  'data/es/cg-e.json',
  'data/es/cg-f.json',
  'data/aa-a.json',
  'data/ri-a.json',
  'data/ri-b.json',
  'data/ri-c.json',
  'data/ri-d.json',
  'data/ri-e.json',
  'data/ri-f.json',
  'data/es/ri-a.json',
  'data/es/ri-b.json',
  'data/es/ri-c.json',
  'data/es/ri-d.json',
  'data/es/ri-e.json',
  'data/es/ri-f.json',
  'data/es/tm-a.json',
  'data/es/tm-b.json',
  'data/es/tm-c.json',
  'data/es/tm-d.json',
  'data/es/tm-e.json',
  'data/es/tm-f.json',
  'data/es/tm-g.json',
  'data/rd-a.json',
  'data/rd-b.json',
  'data/rd-c.json',
  'data/rd-d.json',
  'data/rd-e.json',
  'data/rd-f.json',
  'data/es/rd-a.json',
  'data/es/rd-b.json',
  'data/es/rd-c.json',
  'data/es/rd-d.json',
  'data/es/rd-e.json',
  'data/es/rd-f.json',
  'data/aa-b.json',
  'data/aa-c.json',
  'data/aa-d.json',
  'data/aa-e.json',
  'data/aa-f.json',
  'data/es/aa-a.json',
  'data/es/aa-b.json',
  'data/es/aa-c.json',
  'data/es/aa-d.json',
  'data/es/aa-e.json',
  'data/es/aa-f.json',
  'data/es/dudosos.json',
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
  'img/iconos-magia.svg',
  'img/iconos-hab.svg', 'img/iconos-ui.svg', 'img/emblemas/espada.webp', 'img/emblemas/escudo.webp', 'img/emblemas/reloj.webp', 'img/emblemas/rueda.webp', 'img/emblemas/escenario.webp', 'img/emblemas/telon.webp', 'img/emblemas/cenefa.webp', 'img/emblemas/corona.webp', 'img/emblemas/luna.webp', 'img/emblemas/circulo.svg',
  'img/lab/iconos.webp',
  'img/lab/objetos.webp',
  'img/lab/planta.webp',
  'img/defecto/alianza.svg',
  'img/combate.webp',
  'img/actividades/aprender-hechizo.svg',
  'img/actividades/aprender.svg',
  'img/actividades/aventura.svg',
  'img/actividades/conexion.svg',
  'img/actividades/copiar.svg',
  'img/actividades/crear-lab.svg',
  'img/actividades/descifrar.svg',
  'img/actividades/domar.svg',
  'img/actividades/ensenar.svg',
  'img/actividades/entrenar.svg',
  'img/actividades/entrenarse.svg',
  'img/actividades/escribir.svg',
  'img/actividades/exposicion.svg',
  'img/actividades/extraer.svg',
  'img/actividades/grupo.svg',
  'img/actividades/inventar.svg',
  'img/actividades/lab-otro.svg',
  'img/actividades/mejorar-lab.svg',
  'img/actividades/objetivo.svg',
  'img/actividades/objeto.svg',
  'img/actividades/otra.svg',
  'img/actividades/practicar.svg',
  'img/actividades/rutina-normal.svg',
  'img/actividades/rutina-tempranera.svg',
  'img/actividades/rutina-nocturna.svg',
  'img/actividades/rutina-estimulada.svg',
  'img/actividades/rutina-prolongada.svg',
  'img/actividades/rutina-doble.svg',
  'img/actividades/rutina-triple.svg',
  'img/actividades/seguir.svg',
  'img/actividades/textos.svg',
  'img/actividades/traducir.svg',
  'img/actividades/vis.svg',
  'img/actividades/laboratorio.jpg',
  'img/actividades/scriptorium.jpg',
  'img/actividades/estudio-textos.jpg',
  'img/tribunales/europa.webp',
  'img/tribunales/hibernia.svg',
  'img/tribunales/loch-leglean.svg',
  'img/tribunales/stonehenge.svg',
  'img/tribunales/normandia.svg',
  'img/tribunales/rin.svg',
  'img/tribunales/alpes.svg',
  'img/tribunales/provenza.svg',
  'img/tribunales/iberia.svg',
  'img/tribunales/roma.svg',
  'img/tribunales/tebas.svg',
  'img/tribunales/levante.svg',
  'img/tribunales/transilvania.svg',
  'img/tribunales/novgorod.svg',
  'img/defecto/animal.svg',
  'img/defecto/companero.svg',
  'img/defecto/dinero.svg',
  'img/defecto/especialista.svg',
  'img/defecto/fuente.svg',
  'img/defecto/grog.svg',
  'img/defecto/pj-soldado.svg',
  'img/defecto/pj-capitan.svg',
  'img/defecto/pj-caballero.svg',
  'img/defecto/pj-noble.svg',
  'img/defecto/pj-arquero.svg',
  'img/defecto/pj-viajero.svg',
  'img/defecto/pj-sirviente.svg',
  'img/defecto/pj-cocinero.svg',
  'img/defecto/pj-transportista.svg',
  'img/defecto/pj-jornalero.svg',
  'img/defecto/pj-herrero.svg',
  'img/defecto/pj-artesano.svg',
  'img/defecto/pj-escriba.svg',
  'img/defecto/pj-sanador.svg',
  'img/defecto/pj-erudito.svg',
  'img/defecto/pj-clerigo.svg',
  'img/defecto/pj-mercader.svg',
  'img/defecto/pj-juglar.svg',
  'img/defecto/pj-ladron.svg',
  'img/defecto/pj-vidente.svg',
  'img/defecto/pj-marinero.svg',
  'img/defecto/laboratorio.svg',
  'img/defecto/mago.svg',
  'img/defecto/objeto.svg',
  'img/defecto/otros.svg',
  'img/defecto/posesion.svg',
  'img/defecto/summa.svg',
  'img/defecto/texto.svg',
  'img/defecto/tierra.svg',
  'img/defecto/tractatus.svg',
  'img/defecto/vis.svg',
  'img/vt/arco.svg',
  'img/vt/artilleria.svg',
  'img/vt/aura.svg',
  'img/vt/bosque.svg',
  'img/vt/caballo.svg',
  'img/vt/cadenas.svg',
  'img/vt/calavera.svg',
  'img/vt/camino.svg',
  'img/vt/casa.svg',
  'img/vt/castillo.svg',
  'img/vt/ciudad.svg',
  'img/vt/consejo.svg',
  'img/vt/corona.svg',
  'img/vt/demonio.svg',
  'img/vt/deudas.svg',
  'img/vt/espada.svg',
  'img/vt/fantasma.svg',
  'img/vt/gente.svg',
  'img/vt/hada.svg',
  'img/vt/iglesia.svg',
  'img/vt/isla.svg',
  'img/vt/laurel.svg',
  'img/vt/libro.svg',
  'img/vt/luna.svg',
  'img/vt/maldicion.svg',
  'img/vt/manos.svg',
  'img/vt/monedas.svg',
  'img/vt/monstruo.svg',
  'img/vt/ojo.svg',
  'img/vt/portal.svg',
  'img/vt/puerta.svg',
  'img/vt/regio.svg',
  'img/vt/remolino.svg',
  'img/vt/roca.svg',
  'img/vt/ruinas.svg',
  'img/vt/sello.svg',
  'img/vt/sinaura.svg',
  'img/vt/tiempo.svg',
  'img/vt/tormenta.svg',
  'img/vt/torre.svg',
  'img/vt/vis.svg',
  'img/defecto/mago-bjornaer.svg',
  'img/defecto/mago-bonisagus.svg',
  'img/defecto/mago-criamon.svg',
  'img/defecto/mago-exmiscellanea.svg',
  'img/defecto/mago-flambeau.svg',
  'img/defecto/mago-guernicus.svg',
  'img/defecto/mago-jerbiton.svg',
  'img/defecto/mago-mercere.svg',
  'img/defecto/mago-merinita.svg',
  'img/defecto/mago-sincasa.svg',
  'img/defecto/mago-tremere.svg',
  'img/defecto/mago-tytalus.svg',
  'img/defecto/mago-verditius.svg',
  'img/artes/cr.png',
  'img/artes/in.png',
  'img/artes/mu.png',
  'img/artes/pe.png',
  'img/artes/re.png',
  'img/artes/an.png',
  'img/artes/aq.png',
  'img/artes/au.png',
  'img/artes/co.png',
  'img/artes/he.png',
  'img/artes/ig.png',
  'img/artes/im.png',
  'img/artes/me.png',
  'img/artes/te.png',
  'img/artes/vi.png',
  'img/artes/color/cr.png',
  'img/artes/color/in.png',
  'img/artes/color/mu.png',
  'img/artes/color/pe.png',
  'img/artes/color/re.png',
  'img/artes/color/an.png',
  'img/artes/color/aq.png',
  'img/artes/color/au.png',
  'img/artes/color/co.png',
  'img/artes/color/he.png',
  'img/artes/color/ig.png',
  'img/artes/color/im.png',
  'img/artes/color/me.png',
  'img/artes/color/te.png',
  'img/artes/color/vi.png',
  'img/escudo-iberia.svg',
  'img/escudo-provenza.svg',
  'img/escudo-loch-leglean.svg',
  'img/escudo-rin.svg',
  'img/escudo-roma.svg',
  'img/escudo-tebas.svg',
  'img/escudo-levante.svg',
  'img/escudo-novgorod.svg',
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
const PREFIJO = 'europa-mitica-';
const META = 'em-sw';          // qué caché es la buena y con cuál se sirve cada pestaña
const FUENTES = 'em-fuentes';  // las fuentes no cambian: no se tiran con cada versión
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(self.location.hostname);
const RAIZ = new URL('./', self.location.href);
const URL_HUELLAS = new URL('__huellas.json', RAIZ).href; // (dentro de cada caché: las huellas de lo que guarda)
const url = f => new URL(f, RAIZ).href;

/* ---------- huellas y lo que se recuerda */
async function huellas() {
  try {
    const res = await fetch(url('api/huellas.php'), { cache: 'no-store' });
    const h = res.ok ? await res.json() : null;
    return h && typeof h.v === 'string' && h.f && typeof h.f === 'object' ? h : null;
  } catch (e) { return null; }
}
async function sha(res) {
  const d = await crypto.subtle.digest('SHA-1', await res.arrayBuffer());
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 10);
}
const resumen = f => f ? Object.keys(f).sort().map(k => k + f[k]).join('|') : '';
const iguales = (a, b) => !!a && !!b && resumen(a) === resumen(b);
async function corto(f) { return (await sha(new Response(resumen(f)))).slice(0, 8); }
async function lee(cache, clave) { const r = await (await caches.open(cache)).match(clave); return r ? r.json().catch(() => null) : null; }
async function pon(cache, clave, dato) { await (await caches.open(cache)).put(clave, new Response(JSON.stringify(dato), { headers: { 'Content-Type': 'application/json' } })); }
let actualMem = null;
async function actual() {
  if (actualMem && await caches.has(actualMem.c)) return actualMem;
  let d = await lee(META, url('__actual'));
  if (!d || !(await caches.has(d.c))) d = { c: CACHE };
  const h = await lee(d.c, URL_HUELLAS);
  return (actualMem = { c: d.c, f: h && h.f || null });
}
async function usa(nombre) { actualMem = null; await pon(META, url('__actual'), { c: nombre }); }

/* ---------- cada pestaña con su juego: { c: caché, red: va a la red, d: resumen de lo que está viendo, t } */
const pins = new Map();
async function fija(id, pin) {
  if (!id) return;
  pin.t = Date.now();
  pins.set(id, pin);
  await pon(META, url('__pin/' + id), pin);
}
async function pinDe(id) {
  if (!id) return null;
  if (pins.has(id)) return pins.get(id);
  const p = await lee(META, url('__pin/' + id));
  if (p) pins.set(id, p);
  return p;
}
/* borra las cachés viejas que ya no usa ninguna pestaña abierta */
async function limpia() {
  const vivas = new Set((await self.clients.matchAll({ includeUncontrolled: true, type: 'all' })).map(c => c.id));
  const meta = await caches.open(META), usadas = new Set([(await actual()).c, construyendo]);
  for (const req of await meta.keys()) {
    const id = req.url.split('__pin/')[1];
    if (!id) continue;
    const p = await lee(META, req.url);
    if (p && (vivas.has(id) || Date.now() - p.t < 60000)) usadas.add(p.c);
    else { await meta.delete(req); pins.delete(id); }
  }
  // (las de una versión posterior no se tocan: la estará instalando su sw.js)
  const num = k => Number((/-v(\d+)/.exec(k) || [])[1]) || 0;
  await Promise.all((await caches.keys()).filter(k => k.startsWith(PREFIJO) && num(k) <= num(CACHE) && !usadas.has(k)).map(k => caches.delete(k)));
}
async function avisa(digest) {
  for (const c of await self.clients.matchAll({ type: 'window' })) {
    const p = await pinDe(c.id);
    if (!p || !digest || p.d !== digest) c.postMessage({ tipo: 'nueva-version' });
  }
}

/* ---------- construir una caché: copia de «vieja» lo que no ha cambiado y descarga lo demás.
   Devuelve si todo está y coincide con las huellas; lanza si la red falla y «todo» pide el juego completo */
async function construye(nombre, lista, f, vieja, todo) {
  const nueva = await caches.open(nombre), antes = vieja && vieja !== nombre ? await caches.open(vieja) : null;
  let bien = true, i = 0;
  const uno = async nom => {
    const esperada = f && f[nom];
    if (antes && esperada) {
      const copia = await antes.match(url(nom));
      if (copia && await sha(copia.clone()) === esperada) { await nueva.put(url(nom), copia); return; }
    }
    let res = null;
    try { res = await fetch(url(nom), { cache: 'no-cache' }); } catch (e) { res = null; }
    if (!res || !res.ok) {
      // un archivo que no está en las huellas no existe en el servidor: como antes, se sigue sin él
      if (todo && f && esperada) throw new Error('sin ' + nom);
      bien = false;
      return;
    }
    if (esperada && await sha(res.clone()) !== esperada) bien = false;
    await nueva.put(url(nom), res);
  };
  const obrero = async () => { while (i < lista.length) await uno(lista[i++]); };
  await Promise.all(Array.from({ length: 8 }, obrero));
  return bien;
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const h = await huellas();
    const habia = (await caches.keys()).filter(k => k.startsWith(PREFIJO) && k !== CACHE);
    const meta = await lee(META, url('__actual'));
    const vieja = meta && habia.includes(meta.c) ? meta.c : habia[habia.length - 1];
    // al actualizar, si la red falla a medias no se instala (se reintenta en otra visita) y la versión anterior sigue entera
    const bien = await construye(CACHE, FILES, h && h.f, vieja, !!vieja);
    // solo con un juego completo y comprobado se sirve de la copia; si no, red primero
    const c = await caches.open(CACHE);
    if (h && bien && h.v === CACHE) await pon(CACHE, URL_HUELLAS, { f: h.f });
    else await c.delete(URL_HUELLAS);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const viejas = (await caches.keys()).filter(k => k.startsWith(PREFIJO) && k !== CACHE);
    await usa(CACHE);
    await self.clients.claim();
    // an update, not the first visit: the open tabs still run the old files; they are told (gate.js shows «Hay una versión nueva»), not
    // reloaded by force, so nobody loses what they are writing
    if (viejas.length) { const a = await actual(); await avisa(a.f ? await corto(a.f) : ''); }
    await limpia();
  })());
});

/* el servidor tiene algo distinto de la copia: se prepara aparte y se cambia entera cuando está completa */
let preparando = null, construyendo = null;
function actualiza(h) {
  if (!h || preparando) return preparando || Promise.resolve();
  return (preparando = (async () => {
    // (un sw.js nuevo en el servidor: que lo instale él)
    if (h.v !== CACHE) { await self.registration.update().catch(() => null); return; }
    const a = await actual();
    if (iguales(h.f, a.f)) return;
    const digest = await corto(h.f), nombre = CACHE + '-' + digest;
    construyendo = nombre;
    try {
      if (await construye(nombre, Object.keys(h.f), h.f, a.c, true)) {
        await pon(nombre, URL_HUELLAS, { f: h.f });
        await usa(nombre);
        await avisa(digest);
        await limpia();
      } else await caches.delete(nombre);
    } catch (e) { await caches.delete(nombre); }
  })().finally(() => { preparando = null; construyendo = null; }));
}

/* ---------- servir */
/* red primero; escribe: la respuesta refresca la copia (nunca en una caché con huellas lo que ellas cubren) */
async function redPrimero(e, cache, escribe, copiaDe) {
  const req = e.request;
  const net = fetch(req, { cache: 'no-cache' }).then(async res => { if (res.ok && escribe) await cache.put(req, res.clone()); return res; });
  e.waitUntil(net.catch(() => null)); // a late answer still refreshes the copy
  const late = new Promise(ok => setTimeout(ok, TIMEOUT, null));
  try {
    const res = await Promise.race([net, late]);
    if (res) return res;
  } catch (err) { /* offline: the copy answers */ }
  return (await copiaDe()) || net; // no copy: wait for the network after all, or its error
}
const clave = u => { const r = u.pathname.slice(RAIZ.pathname.length); return r === '' ? './' : decodeURIComponent(r); };

async function archivo(e, u) {
  const pin = await pinDe(e.clientId), a = await actual();
  const nombre = pin && await caches.has(pin.c) ? pin.c : a.c;
  const cache = await caches.open(nombre);
  const f = nombre === a.c ? a.f : ((await lee(nombre, URL_HUELLAS)) || {}).f;
  const cubierto = !!(f && f[clave(u)]);
  const copia = () => cache.match(e.request, { ignoreSearch: true });
  // (sin pestaña conocida, red primero)
  if (!LOCAL && cubierto && pin && !pin.red) return (await copia()) || fetch(e.request, { cache: 'no-cache' });
  return redPrimero(e, cache, !cubierto || LOCAL, copia);
}

async function navega(e, u) {
  e.waitUntil(limpia().catch(() => null));
  const a = await actual(), cache = await caches.open(a.c), id = e.resultingClientId;
  const copia = async () => (await cache.match(e.request, { ignoreSearch: true })) || cache.match(url('index.html'));
  const digest = a.f ? await corto(a.f) : '';
  if (LOCAL) { await fija(id, { c: a.c, red: true, d: digest }); return redPrimero(e, cache, true, copia); }

  const net = fetch(e.request, { cache: 'no-cache' }).then(r => r, () => null);
  const hp = huellas();
  const tarde = ms => new Promise(ok => setTimeout(ok, ms, 'tarde'));
  const deCopia = async () => { await fija(id, { c: a.c, red: false, d: digest }); return copia(); };
  const res = await Promise.race([net, tarde(TIMEOUT)]);

  // sin huellas guardadas: como antes (y si ahora hay huellas, se prepara una copia comprobada)
  if (!a.f) {
    await fija(id, { c: a.c, red: true, d: '' });
    e.waitUntil(hp.then(actualiza));
    if (res && res !== 'tarde') { if (res.ok) e.waitUntil(cache.put(e.request, res.clone())); return res; }
    return (await copia()) || (await net) || Response.error();
  }
  // sin red, lenta o con error: la copia entera
  if (!res || res === 'tarde' || !res.ok) {
    e.waitUntil(hp.then(actualiza));
    return (await deCopia()) || (await net) || Response.error();
  }
  const h = await Promise.race([hp, tarde(2500)]);
  if (h === 'tarde') { e.waitUntil(hp.then(actualiza)); return (await deCopia()) || res; }
  if (h && iguales(h.f, a.f)) return (await deCopia()) || res;
  // ha cambiado algo (o las huellas fallan): esta pestaña, entera de la red
  await fija(id, { c: a.c, red: true, d: h ? await corto(h.f) : '' });
  if (h) e.waitUntil(actualiza(h));
  return res;
}
async function fuente(e) {
  const cache = await caches.open(FUENTES);
  const copy = await cache.match(e.request);
  if (copy) return copy;
  const res = await fetch(e.request);
  if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(e.request, res.clone()).catch(() => null));
  return res;
}
// the saga's images (api/imagen.php?…): an address names one upload, which never changes; kept in their own cache, which a new
// version of the web does not empty, and looked up by the whole address (never another image's)
const IMAGENES = 'em-imagenes';
async function imagen(e) {
  const cache = await caches.open(IMAGENES);
  const copy = await cache.match(e.request);
  if (copy) return copy;
  const res = await fetch(e.request);
  if (res.ok) e.waitUntil(cache.put(e.request, res.clone()).catch(() => null));
  return res;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    if (/\/libros\//.test(u.pathname)) return; // the books' PDFs are big: the browser fetches them itself, never kept here
    if (/\/api\/imagen\.php$/.test(u.pathname)) e.respondWith(imagen(e));
    else if (/\/api\//.test(u.pathname)) return; // la saga, siempre en vivo
    else if (e.request.mode === 'navigate') e.respondWith(navega(e, u));
    else e.respondWith(archivo(e, u));
  } else if (FONTS.test(u.hostname)) e.respondWith(fuente(e)); // a font's address never changes its content
});
