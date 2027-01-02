<?php
/* Pruebas del servidor (api/lib.php), solo desde la línea de órdenes:
     php herramientas/pruebas/servidor.php [ruta/a/lib.php]
   Copia esa lib.php a una carpeta temporal con una configuración propia (una base SQLite nueva), así que nunca toca la base ni la
   configuración de verdad. Siembra sus cuentas y su saga inventadas y llama a atender() como lo haría la web. Sale con 1 si algo falla.
   Las pruebas «de siempre» tienen que pasar también con la lib.php anterior. Necesita pdo_sqlite y mbstring. */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

$lib = $argv[1] ?? __DIR__ . '/../../api/lib.php';
if (!is_file($lib)) { fwrite(STDERR, "No está $lib\n"); exit(2); }
$tmp = sys_get_temp_dir() . '/em-pruebas-' . bin2hex(random_bytes(6));
mkdir($tmp);
copy($lib, "$tmp/lib.php");
file_put_contents("$tmp/config.php", "<?php return ['driver' => 'sqlite', 'file' => __DIR__ . '/pruebas.sqlite', 'correo' => ['modo' => 'archivo', 'archivo' => __DIR__ . '/correo.log']];\n");
ini_set('error_log', "$tmp/errores.log");
register_shutdown_function(function () use ($tmp) { foreach (glob("$tmp/*") as $f) @unlink($f); @rmdir($tmp); });
require "$tmp/lib.php";

/* ---------- ayudas */
$CUENTA = [];
$GRUPO = 'siempre';
$TOTAL = [];
function comprueba(bool $bien, string $que): void {
    global $GRUPO, $TOTAL;
    $TOTAL[$GRUPO] ??= [0, 0];
    $TOTAL[$GRUPO][$bien ? 0 : 1]++;
    if (!$bien || getenv('EM_TODO')) echo ($bien ? '  bien   ' : '  FALLA  ') . "[$GRUPO] $que\n";
}
function obj($x) { return json_decode(json_encode($x)); }
function llama(string $quien, string $accion, array $p = []): array {
    global $CUENTA, $SAGA;
    $r = atender($p + ['accion' => $accion, 'token' => $CUENTA[$quien]['token'] ?? '', 'saga' => $SAGA ?? '']);
    return $r instanceof Crudo ? (array) json_decode($r->json, true) : $r;
}
function poner(string $ruta, array $datos = [], array $mas = []): stdClass { return obj(['op' => 'set', 'ruta' => $ruta, 'datos' => (object) $datos] + $mas); }
function cambiar(string $ruta, array $datos): stdClass { return obj(['op' => 'update', 'ruta' => $ruta, 'datos' => (object) $datos]); }
function borrar(string $ruta): stdClass { return obj(['op' => 'delete', 'ruta' => $ruta]); }
function escribe(string $quien, stdClass ...$ops): array { return llama($quien, 'escribir', ['ops' => $ops]); }
function bien(array $r): bool { return ($r['ok'] ?? false) === true; }
function falla(array $r, string $codigo = 'permiso'): bool { return ($r['error'] ?? '') === $codigo; }
function doc(string $ruta): ?array {
    global $SAGA;
    $d = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$SAGA, $ruta])->fetchColumn();
    return $d === false ? null : json_decode((string) $d, true);
}
function autor(string $ruta): ?string {
    global $SAGA;
    $a = consulta('SELECT autor FROM docs WHERE saga = ? AND ruta = ?', [$SAGA, $ruta])->fetchColumn();
    return $a === false ? null : (string) $a;
}
function lee(string $quien, array $p = []): array { return llama($quien, 'leer', $p)['docs'] ?? []; }
function permisos(array $p): void { escribe('master', cambiar('saga/estado', ['permisos' => (object) $p])); }
function uid(string $quien): string { global $CUENTA; return $CUENTA[$quien]['id']; }
function grupo(string $nombre, callable $f): void {
    global $GRUPO;
    $GRUPO = $nombre;
    try { $f(); } catch (Throwable $e) { comprueba(false, 'se ha parado: ' . $e->getMessage()); }
}

/* ---------- las cuentas y la saga */
$SAGA = '';
grupo('siempre', function () {
    global $CUENTA, $SAGA;
    foreach (['master', 'ana', 'beto', 'fuera'] as $u) {
        $r = llama($u, 'registrar', ['usuario' => $u . 'x', 'nombre' => ucfirst($u), 'email' => "$u@example.invalid", 'password' => 'una-clave-de-prueba']);
        comprueba(isset($r['token']), "registrar $u");
        $CUENTA[$u] = ['token' => $r['token'], 'id' => $r['perfil']['id']];
    }
    comprueba(isset(llama('ana', 'entrar', ['usuario' => 'anax', 'password' => 'una-clave-de-prueba'])['token']), 'entrar');
    comprueba(falla(llama('ana', 'entrar', ['usuario' => 'anax', 'password' => 'otra-distinta']), 'login'), 'contraseña mala');
    comprueba(falla(llama('ana', 'perfil', ['token' => 'mal.mal']), 'sesion'), 'token falso');
    $r = llama('master', 'crear', ['nombre' => 'Saga inventada', 'alianza' => 'Torre de prueba', 'anio' => 1220, 'est' => 2]);
    $SAGA = $r['saga']['id'];
    comprueba($r['rol'] === 'master', 'crear saga');
    $codigo = llama('master', 'invitacion')['codigo'];
    foreach (['ana', 'beto'] as $u) comprueba((llama($u, 'unirse', ['codigo' => $codigo])['rol'] ?? '') === 'jugador', "$u entra como jugador");
    comprueba((llama('ana', 'info')['rol'] ?? '') === 'jugador', 'rol de jugador');
    comprueba(falla(llama('fuera', 'leer'), 'saga'), 'quien no es miembro no lee');
    comprueba(falla(llama('ana', 'exportar')), 'un jugador no exporta');
    comprueba(falla(llama('ana', 'eliminarSaga')), 'un jugador no elimina la saga');
});

/* ---------- lo que ya había */
grupo('siempre', function () {
    comprueba(bien(escribe('ana', poner('personajes/pana', ['nombre' => 'Aldara de Prueba', 'tipo' => 'Magus']))), 'un jugador crea su personaje');
    comprueba(bien(escribe('beto', poner('personajes/pbeto', ['nombre' => 'Bruno', 'tipo' => 'Magus']))), 'otro jugador crea el suyo');
    comprueba(bien(escribe('master', poner('personajes/ppnj', ['nombre' => 'Secreto', 'publicado' => false]), poner('personajes/pgrog', ['nombre' => 'Grog', 'tipo' => 'Grog', 'reserva' => true]))), 'el máster crea un PNJ y un grog');
    comprueba(autor('personajes/pana') === uid('ana'), 'queda a su nombre');
    comprueba(falla(escribe('ana', cambiar('personajes/pbeto', ['nombre' => 'x']))), 'no cambia el personaje de otro');
    comprueba(falla(escribe('ana', borrar('personajes/pbeto'))), 'no borra el personaje de otro');
    comprueba(bien(escribe('ana', cambiar('personajes/pgrog', ['nota' => 'x']))), 'sí un grog de reserva');
    comprueba(!isset(lee('ana')['personajes/ppnj']) && isset(lee('master')['personajes/ppnj']), 'el PNJ sin publicar no llega a los jugadores');
    escribe('master', cambiar('personajes/pana', ['cerrada' => true, 'cifras' => ['Bruno']]));
    escribe('ana', cambiar('personajes/pana', ['cerrada' => false, 'cifras' => ['todos']]));
    comprueba(doc('personajes/pana')['cerrada'] === true, 'el jugador no reabre su ficha cerrada');
    comprueba(doc('personajes/pana')['cifras'] === ['Bruno'], 'el jugador no cambia las cifras');
    comprueba(bien(escribe('ana', poner('avance/pana--1220-2', ['pj' => 'pana', 'tipo' => 'Exposición']))), 'su estación');
    comprueba(falla(escribe('beto', poner('avance/pana--1220-2', ['pj' => 'pana', 'tipo' => 'Práctica']))), 'no la de otro');

    comprueba(bien(escribe('master', poner('partidas/s1', ['n' => 'Emboscada']), poner('plantillas/a', []), poner('lugares/l', []))), 'el máster prepara partida, plantilla y lugar');
    $d = lee('ana');
    comprueba(!isset($d['partidas/s1']) && !isset($d['lugares/l']), 'partidas y lugares no llegan a los jugadores');
    comprueba(falla(escribe('ana', poner('partidas/s2', []))) && falla(escribe('ana', poner('plantillas/b', []))) && falla(escribe('ana', poner('lugares/m', []))), 'un jugador no las crea');
    escribe('master', poner('secretos/s1', ['para' => 'anax', 'texto' => 'oculto']));
    comprueba(isset(lee('ana')['secretos/s1']) && !isset(lee('beto')['secretos/s1']), 'el secreto solo llega a quien va');
    comprueba(falla(escribe('beto', cambiar('secretos/s1', ['texto' => 'x']))), 'otro no lo cambia');

    escribe('master', cambiar('saga/estado', ['aura' => 4, 'ficha' => (object) ['gob' => (object) ['miembros' => [['id' => 'm1', 'cuenta' => 'anax', 'estado' => 'pleno']]]]]));
    escribe('master', poner('concilio/c1', ['abierta' => true, 'props' => [['id' => 'p1', 'estado' => 'abierta']]]));
    comprueba(bien(escribe('ana', poner('votos/c1--p1--m1', ['voto' => 'si', 'secreto' => true]))), 'vota por su miembro');
    comprueba(!isset(lee('beto')['votos/c1--p1--m1']), 'el voto secreto no lo ven los demás');
    comprueba(falla(escribe('beto', poner('votos/c1--p1--m1', ['voto' => 'no']))), 'nadie vota por el miembro de otro');
    comprueba(falla(escribe('ana', poner('concilio/c2', []))), 'un jugador no convoca');
    escribe('ana', cambiar('saga/estado', ['anio' => 1300, 'est' => 4, 'aura' => 9]));
    $e = doc('saga/estado');
    comprueba($e['anio'] === 1220 && $e['est'] === 2 && $e['aura'] === 4, 'un jugador no cambia año, estación ni aura');
    comprueba(falla(escribe('ana', borrar('saga/estado'))), 'ni borra el estado');

    $t = llama('master', 'leer')['ts']['personajes/pana'];
    comprueba(bien(escribe('ana', obj(['op' => 'update', 'ruta' => 'personajes/pana', 'datos' => ['nota' => 'a'], 'si' => $t]))), 'guarda sobre la versión que tenía');
    comprueba(falla(escribe('ana', obj(['op' => 'update', 'ruta' => 'personajes/pana', 'datos' => ['nota' => 'b'], 'si' => 1])), 'conflicto'), 'conflicto de versiones');
});

/* ---------- permisos por secciones */
grupo('permisos', function () {
    $secciones = ['libros' => 'biblioteca', 'textos' => 'biblioteca', 'armeria' => 'armeria', 'vis' => 'vis', 'tesoreria' => 'tesoreria',
        'cronica' => 'cronica', 'laboratorios' => 'laboratorios', 'virtudes' => 'virtudes', 'alianzas' => 'alianzas'];
    $n = 0;
    $avance = poner('avance/pana--1230-1', ['pj' => 'pana']);
    foreach ($secciones as $col => $sec) {
        foreach ($col === 'alianzas' ? ['todo', 'no'] : ['todo', 'suyo', 'no'] as $nivel) {
            permisos([$sec => $nivel]);
            $k = function () use ($col, &$n) { return $col . '/k' . (++$n); };
            $es = fn(array $r, bool $debe, string $que) => comprueba($debe ? bien($r) : falla($r), "$col «{$nivel}»: $que" . ($debe ? '' : ' (no)') . (($r['error'] ?? '') ? ' → ' . $r['error'] : ''));
            $todo = $nivel === 'todo'; $enlaza = $col !== 'alianzas';
            // crear
            $es(escribe('ana', poner($k(), ['n' => 'nuevo'])), $nivel !== 'no', 'crear');
            $es(escribe('ana', poner($k(), ['n' => 'mío', 'pj' => 'pana'])), $todo || ($enlaza), 'crear para su personaje');
            // lo que creó (sin enlace)
            $mio = $k(); $mio2 = $k();
            consulta('INSERT INTO docs (saga, ruta, actualizado, autor, datos) VALUES (?, ?, 1, ?, ?), (?, ?, 1, ?, ?)', [$GLOBALS['SAGA'], $mio, uid('ana'), '{"n":1}', $GLOBALS['SAGA'], $mio2, uid('ana'), '{"n":1}']);
            $es(escribe('ana', cambiar($mio, ['n' => 2])), $nivel !== 'no', 'cambiar lo que creó');
            $es(escribe('ana', borrar($mio2)), $nivel !== 'no', 'borrar lo que creó');
            // de su personaje, creado por el máster
            $enl = $k(); $enl2 = $k();
            escribe('master', poner($enl, ['pj' => 'pana']), poner($enl2, ['auto' => 'estudio-pana--1220-1']));
            $es(escribe('ana', cambiar($enl, ['n' => 2])), $todo || $enlaza, 'cambiar lo de su personaje');
            $es(escribe('ana', borrar($enl2)), $todo || $enlaza, 'borrar lo de su personaje');
            // ajeno
            $aj = $k();
            escribe('master', poner($aj, ['pj' => 'pbeto']));
            $es(escribe('ana', cambiar($aj, ['n' => 2])), $todo, 'cambiar lo ajeno');
            $es(escribe('ana', poner($aj, ['pj' => 'pana'])), $todo, 'quedarse con lo ajeno');
            $es(escribe('ana', borrar($aj)), $todo, 'borrar lo ajeno');
            // con una estación suya en el mismo envío
            escribe('master', poner($aj, ['pj' => 'pbeto']));
            $es(escribe('ana', $avance, poner($k(), ['n' => 'x']), cambiar($aj, ['n' => 3])), true, 'crear y cambiar con su estación');
            $es(escribe('ana', borrar('avance/pana--1230-1'), borrar($aj)), true, 'borrar al borrar su estación');
            escribe('master', poner($aj, []));
            $es(escribe('ana', borrar('avance/pana--1299-4'), borrar($aj)), $todo, 'borrar una estación que no existe no abre nada');
            escribe('master', poner($aj, ['pj' => 'pbeto']));
            $es(escribe('ana', poner('avance/pgrog--1230-1', ['pj' => 'pgrog']), cambiar($aj, ['n' => 4])), true, 'la estación de un grog de reserva también vale');
            comprueba(bien(escribe('master', poner($k(), ['n' => 1]))), "$col «{$nivel}»: el máster siempre");
        }
        permisos([]);
    }
    // de serie
    escribe('master', poner('virtudes/aj', ['n' => 'ajena']), poner('alianzas/aj', ['n' => 'otra']), poner('vis/aj', []));
    comprueba(falla(escribe('ana', cambiar('virtudes/aj', ['n' => 'x']))) && bien(escribe('ana', poner('virtudes/nueva', ['n' => 'x']))), 'de serie, virtudes: «suyo»');
    comprueba(falla(escribe('ana', cambiar('alianzas/aj', ['n' => 'x']))) && falla(escribe('ana', poner('alianzas/mia', []))), 'de serie, alianzas: «no»');
    comprueba(bien(escribe('ana', cambiar('vis/aj', ['n' => 'x']))), 'de serie, vis: «todo»');
    comprueba(($r = escribe('ana', cambiar('alianzas/aj', ['n' => 'x'])))['mensaje'] === 'El máster no deja cambiar esta sección.', 'el mensaje');
    // laboratorio libre y armería
    permisos(['laboratorios' => 'no', 'armeria' => 'no', 'vis' => 'no']);
    escribe('master', poner('laboratorios/libre', ['n' => 'L', 'dueno' => '']), poner('laboratorios/deb', ['n' => 'B', 'dueno' => 'pbeto']), poner('armeria/espada', ['n' => 'Espada', 'donde' => 'En la armería']), poner('armeria/de-bruno', ['donde' => 'Bruno']));
    comprueba(bien(escribe('ana', poner('laboratorios/libre', ['n' => 'L', 'dueno' => 'pana']))), 'toma un laboratorio libre');
    comprueba(bien(escribe('ana', poner('laboratorios/libre', ['n' => 'L', 'dueno' => '', 'previo' => 'pana']))), 'y lo deja');
    comprueba(falla(escribe('ana', poner('laboratorios/deb', ['n' => 'B', 'dueno' => 'pana']))), 'no el de otro');
    comprueba(bien(escribe('ana', cambiar('armeria/espada', ['donde' => 'Aldara de Prueba', 'actualizado' => 5]))), 'coge un arma de la armería');
    comprueba(bien(escribe('ana', cambiar('armeria/espada', ['donde' => 'En la armería']))), 'y la devuelve');
    comprueba(falla(escribe('ana', cambiar('armeria/espada', ['donde' => 'Aldara de Prueba', 'n' => 'Otra']))), 'al cogerla no cambia nada más');
    comprueba(falla(escribe('ana', cambiar('armeria/de-bruno', ['donde' => 'Aldara de Prueba']))), 'no lo que lleva otro');
    // una estación entera, como la guarda la web, y deshacerla
    $est = [poner('avance/pana--1240-1', ['pj' => 'pana']), poner('vis/v1', ['auto' => 'estudio-pana--1240-1']), poner('tesoreria/t1', ['auto' => 'libro-pana--1240-1']),
        poner('libros/esc-pana--1240-1', []), poner('armeria/obj-pana--1240-1', ['pj' => 'pana']), poner('laboratorios/nl', ['dueno' => 'pana']), cambiar('alianzas/aj', ['rec' => (object) []]), cambiar('personajes/pana', ['nota' => 'z'])];
    permisos(array_fill_keys(['biblioteca', 'armeria', 'vis', 'tesoreria', 'cronica', 'laboratorios', 'virtudes', 'alianzas'], 'no'));
    comprueba(bien(escribe('ana', ...$est)), 'con todo en «no», guarda una estación completa');
    comprueba(bien(escribe('ana', borrar('avance/pana--1240-1'), borrar('vis/v1'), borrar('tesoreria/t1'), borrar('libros/esc-pana--1240-1'), borrar('armeria/obj-pana--1240-1'), borrar('laboratorios/nl'))), 'la borra');
    comprueba(bien(escribe('ana', ...array_slice($est, 0, 6))), 'y la deshace');
    permisos([]);
});

/* ---------- saga/estado */
grupo('estado', function () {
    escribe('master', cambiar('saga/estado', ['visNivel' => 'poca', 'contabilidad' => 'simple', 'reglasOf' => (object) ['a' => true], 'permisos' => (object) ['vis' => 'suyo'],
        'ficha' => (object) ['v' => 2, 'lugar' => 'Aquí', 'fin' => (object) ['visf' => [['n' => 'Fuente vieja']]]]]));
    $intento = ['anio' => 1, 'visNivel' => 'mucha', 'contabilidad' => 'no', 'reglasOf' => (object) [], 'permisos' => (object) ['ficha' => 'todo'], 'nuevo' => 1];
    $e0 = doc('saga/estado');
    $r = escribe('ana', cambiar('saga/estado', $intento + ['ficha' => (object) ['lugar' => 'Allí']]));
    $e = doc('saga/estado');
    comprueba(bien($r) && $e['anio'] === $e0['anio'] && $e['visNivel'] === 'poca' && $e['contabilidad'] === 'simple' && $e['reglasOf'] === ['a' => true] && !isset($e['nuevo']), 'el jugador no cambia opciones');
    comprueba($e['permisos'] === ['vis' => 'suyo'], 'ni los permisos');
    comprueba($e['ficha'] === $e0['ficha'], 'ni la ficha de la alianza (de serie)');
    $mas = function () { $f = obj(doc('saga/estado')['ficha']); $f->fin->visf[] = (object) ['n' => 'Fuente nueva']; return $f; };
    $f = $mas(); $f->lugar = 'Cambiado';
    $r = escribe('ana', cambiar('saga/estado', ['ficha' => $f]));
    $e = doc('saga/estado');
    comprueba(bien($r) && array_column($e['ficha']['fin']['visf'], 'n') === ['Fuente vieja', 'Fuente nueva'] && $e['ficha']['lugar'] === 'Aquí', 'añade una fuente de vis y nada más');
    $f = obj(doc('saga/estado')['ficha']); array_pop($f->fin->visf); $f->lugar = 'Cambiado';
    escribe('ana', cambiar('saga/estado', ['ficha' => $f]));
    $e = doc('saga/estado');
    comprueba(array_column($e['ficha']['fin']['visf'], 'n') === ['Fuente vieja'] && $e['ficha']['lugar'] === 'Aquí', 'y puede deshacerlo');
    escribe('ana', cambiar('saga/estado', ['ficha' => $mas()]));
    permisos(['fuentes' => 'no']);
    comprueba(falla(escribe('ana', cambiar('saga/estado', ['ficha' => $mas()]))) && count(doc('saga/estado')['ficha']['fin']['visf']) === 2, 'con «fuentes» en «no», no');
    permisos(['ficha' => 'todo', 'fuentes' => 'no']);
    $f = $mas(); $f->lugar = 'Cambiado'; $f->gob = (object) ['miembros' => [['id' => 'm9', 'cuenta' => 'anax', 'estado' => 'pleno']]];
    escribe('ana', cambiar('saga/estado', ['ficha' => $f, 'anio' => 5]));
    $e = doc('saga/estado');
    comprueba($e['ficha']['lugar'] === 'Cambiado' && $e['anio'] === $e0['anio'], 'con «ficha» en «todo» cambia la ficha');
    comprueba(!isset($e['ficha']['gob']['miembros'][0]['cuenta']), 'sin tocar quién vota');
    permisos([]);
    escribe('master', cambiar('saga/estado', ['ficha' => null]));
    escribe('ana', cambiar('saga/estado', ['ficha' => (object) ['lugar' => 'Del archivo', 'fin' => (object) ['visf' => [['n' => 'Primera']]]]]));
    comprueba((doc('saga/estado')['ficha']['lugar'] ?? '') === 'Del archivo', 'sin ficha guardada, la fuente guarda la que se ve');
});

/* ---------- copias */
grupo('copias', function () {
    global $SAGA;
    $img = 'retratos/imagen0000001';
    escribe('master', poner($img, ['data' => 'data:image/png;base64,AAAA']), cambiar('personajes/pana', ['retrato' => (object) ['id' => $img], 'nota' => 'antes']), poner('tiradas/t1', ['n' => 'x']), poner('mesa/combate', ['on' => true]));
    consulta('DELETE FROM copias WHERE saga = ?', [$SAGA]);
    escribe('ana', cambiar('personajes/pana', ['nota' => 'después']));
    escribe('ana', cambiar('personajes/pana', ['nota' => 'y más']));
    $l = llama('master', 'copias')['copias'] ?? [];
    comprueba(count($l) === 1 && $l[0]['motivo'] === 'diaria' && $l[0]['docs'] > 5 && $l[0]['bytes'] > 0, 'una copia al día');
    $id = $l[0]['id'];
    $c = llama('master', 'bajarCopia', ['id' => $id]);
    comprueba(($c['formato'] ?? '') === 'europa-mitica/1' && ($c['docs']['personajes/pana']['nota'] ?? '') === 'antes', 'la copia es de antes del cambio');
    comprueba(isset($c['docs'][$img]['data']) && !isset($c['docs']['tiradas/t1']) && !isset($c['docs']['mesa/combate']), 'con sus imágenes, sin tiradas ni mesa');
    foreach (['copias', 'crearCopia', 'restaurarCopia', 'bajarCopia'] as $a) comprueba(falla(llama('ana', $a, ['id' => $id])), "un jugador no: $a");

    escribe('master', borrar($img), borrar('personajes/pana'), poner('cronica/despues', []), poner('retratos/imagen0000002', ['data' => 'x']));
    $r = llama('master', 'restaurarCopia', ['id' => $id]);
    comprueba(bien($r) && $r['n'] > 5, 'restaurar');
    comprueba((doc('personajes/pana')['nota'] ?? '') === 'antes' && autor('personajes/pana') === uid('ana') && doc('cronica/despues') === null, 'vuelven documentos y autores');
    comprueba(isset(doc($img)['data']), 'vuelve la imagen de la papelera');
    comprueba(doc('retratos/imagen0000002') !== null && doc('tiradas/t1') !== null && doc('mesa/combate') !== null, 'imágenes, tiradas y mesa de ahora se quedan');
    comprueba(in_array('antes de restaurar', array_column(llama('master', 'copias')['copias'], 'motivo'), true), 'antes guarda otra copia');
    comprueba(falla(llama('master', 'restaurarCopia', ['id' => 5]), 'no_encontrado'), 'una copia que no está');

    // diez días más de copias de otros días y muchas a mano
    for ($i = 1; $i <= 20; $i++) {
        $t = ahora() - $i * 86400000;
        consulta("INSERT INTO copias (saga, id, creada, motivo, bytes, docs, datos) VALUES (?, ?, ?, 'diaria', 2, 0, '{}')", [$SAGA, $t * 1000, $t]);
    }
    consulta("DELETE FROM copias WHERE saga = ? AND motivo = 'diaria' AND creada > ?", [$SAGA, ahora() - 3600000]);
    escribe('master', cambiar('personajes/pana', ['nota' => 'otro día']));
    for ($i = 0; $i < 9; $i++) comprueba(bien(llama('master', 'crearCopia')), "copia a mano $i");
    $m = array_count_values(array_column(llama('master', 'copias')['copias'], 'motivo'));
    comprueba(($m['diaria'] ?? 0) === 14 && array_sum($m) - $m['diaria'] === 6, 'quedan 14 diarias y 6 de las otras: ' . json_encode($m));

    consulta('DELETE FROM copias WHERE saga = ?', [$SAGA]);
    // (decoded as objects, so that an empty {} stays {})
    $todo = json_decode(atender(['accion' => 'exportar', 'token' => $GLOBALS['CUENTA']['master']['token'], 'saga' => $SAGA])->json);
    comprueba(bien(llama('master', 'importar', ['docs' => $todo->docs, 'reemplazar' => true])), 'importar reemplazando');
    comprueba(in_array('antes de importar', array_column(llama('master', 'copias')['copias'], 'motivo'), true), 'importar reemplazando copia antes');
    llama('master', 'importar', ['docs' => (object) ['saga/estado' => $todo->docs->{'saga/estado'}], 'reemplazar' => true]);
    comprueba(doc($img) === null, 'importar quita la imagen');
    $antes = array_values(array_filter(llama('master', 'copias')['copias'], fn($c) => $c['motivo'] === 'antes de importar'));
    llama('master', 'restaurarCopia', ['id' => $antes[0]['id'] ?? 0]);
    comprueba(isset(doc($img)['data']) && doc('personajes/pana') !== null, 'y la copia la recupera');
});

/* ---------- historial */
grupo('historial', function () {
    global $SAGA;
    $r = 'personajes/phist';
    $n = fn() => count(llama('ana', 'historial', ['ruta' => $r])['versiones'] ?? []);
    $viejo = fn() => consulta('UPDATE historial SET t = t - 700000 WHERE saga = ? AND ruta = ?', [$SAGA, $r]);
    escribe('ana', poner($r, ['nombre' => 'Histórico', 'v' => 0]));
    comprueba($n() === 0, 'crear no apunta');
    escribe('ana', cambiar($r, ['v' => 1]));
    escribe('ana', cambiar($r, ['v' => 2]));
    comprueba($n() === 1, 'los guardados seguidos se juntan');
    escribe('master', cambiar($r, ['v' => 3]));
    comprueba($n() === 2, 'otra cuenta, otra versión');
    $viejo(); escribe('master', cambiar($r, ['v' => 4]));
    comprueba($n() === 3, 'pasados 10 minutos, otra');
    for ($i = 5; $i < 40; $i++) { $viejo(); escribe('ana', cambiar($r, ['v' => $i])); }
    $l = llama('ana', 'historial', ['ruta' => $r])['versiones'];
    comprueba(count($l) === 25, 'como mucho 25');
    comprueba($l[0]['id'] > $l[1]['id'] && $l[0]['quien'] === 'Ana' && $l[0]['bytes'] > 0, 'de la más nueva a la más vieja, con quién');
    $v = llama('ana', 'version', ['ruta' => $r, 'id' => $l[0]['id']]);
    comprueba(($v['datos']['v'] ?? null) === 38, 'la versión es la ficha de antes');
    comprueba(falla(llama('beto', 'historial', ['ruta' => $r])) && falla(llama('beto', 'version', ['ruta' => $r, 'id' => $l[0]['id']])), 'otro jugador no lo ve');
    comprueba(isset(llama('master', 'historial', ['ruta' => $r])['versiones']), 'el máster sí');
    comprueba(falla(llama('ana', 'historial')), 'un jugador no ve las borradas');
    escribe('ana', poner('avance/phist--1220-primavera', ['pj' => 'phist', 'px' => 5]));
    escribe('ana', poner('avance/phist--1220-verano', ['pj' => 'phist', 'px' => 7]));
    escribe('master', poner('avance/phist2--1220-verano', ['pj' => 'phist2', 'px' => 9]));
    escribe('master', borrar('avance/phist2--1220-verano'));
    comprueba(!isset(llama('master', 'version', ['ruta' => $r, 'id' => $l[0]['id']])['estaciones']), 'una ficha que sigue ahí no trae estaciones');
    escribe('ana', borrar('avance/phist--1220-primavera'), borrar('avance/phist--1220-verano'), borrar($r));
    $b = llama('master', 'historial')['borradas'] ?? [];
    comprueba(!preg_grep('#^avance/#', array_column($b, 'ruta')), 'las estaciones borradas no salen como fichas');
    $x = array_values(array_filter($b, fn($x) => $x['ruta'] === $r))[0] ?? null;
    comprueba($x && $x['nombre'] === 'Histórico' && $x['quien'] === 'Ana', 'la ficha borrada sale en la lista');
    $v = llama('master', 'version', ['ruta' => $r, 'id' => $x['id']]);
    comprueba(($v['datos']['v'] ?? null) === 39, 'con lo último que tenía');
    comprueba(count($v['estaciones'] ?? []) === 2 && ($v['estaciones']['avance/phist--1220-verano']['px'] ?? null) === 7, 'y con sus estaciones, solo las suyas');
    comprueba(bien(escribe('master', poner($r, $v['datos']))) && doc($r)['v'] === 39, 'se restaura escribiéndola');
    comprueba(in_array('phist', llama('ana', 'mios')['mios'], true), 'y sigue siendo de su jugador');
    escribe('ana', poner('cronica/suya', ['titulo' => 'x']));
    $m = llama('ana', 'mios')['suyo'] ?? [];
    comprueba(in_array('cronica/suya', $m, true) && !preg_grep('#^personajes/#', $m), '«mios» dice lo que ha escrito cada cuenta');
    escribe('master', borrar('cronica/suya'));
    escribe('master', poner('retratos/imagen0000009', ['data' => 'x']), cambiar($r, ['retrato' => (object) ['id' => 'retratos/imagen0000009']]));
    $con = obj(doc($r));
    escribe('master', borrar('retratos/imagen0000009'), cambiar($r, ['retrato' => null]));
    escribe('master', poner($r, (array) $con));
    comprueba(doc('retratos/imagen0000009') !== null, 'al volver a una versión vuelve su retrato');
});

/* ---------- tiradas, mesa, calendario */
grupo('mesa', function () {
    global $SAGA;
    consulta("DELETE FROM docs WHERE saga = ? AND (ruta LIKE 'tiradas/%' OR ruta LIKE 'mesa/%')", [$SAGA]);
    comprueba(bien(escribe('ana', poner('tiradas/a1', ['n' => 'Percepción', 'total' => 9, 'uid' => 'otro', 'quien' => 'Otro', 't' => 1]))), 'un jugador tira');
    $d = doc('tiradas/a1');
    comprueba($d['uid'] === uid('ana') && $d['quien'] === 'Ana' && $d['t'] > 1e12, 'el servidor pone quién y cuándo');
    escribe('ana', poner('tiradas/a2', ['n' => 'oculta', 'oculta' => true]));
    escribe('master', poner('tiradas/a3', ['n' => 'del máster', 'oculta' => true]));
    comprueba(isset(lee('ana')['tiradas/a2']) && isset(lee('master')['tiradas/a2']) && !isset(lee('beto')['tiradas/a2']) && !isset(lee('ana')['tiradas/a3']), 'las ocultas: máster y autor');
    comprueba(!in_array('tiradas/a3', llama('ana', 'leer', ['desde' => 1])['rutas'], true) && !isset(llama('beto', 'leer', ['solo' => ['tiradas/a2']])['docs']['tiradas/a2']), 'ni en la lista ni pidiéndola');
    comprueba(falla(escribe('ana', cambiar('tiradas/a1', ['total' => 20]))) && falla(escribe('master', poner('tiradas/a1', ['total' => 20]))), 'no se cambian');
    comprueba(falla(escribe('ana', borrar('tiradas/a1'))) && bien(escribe('master', borrar('tiradas/a1'))), 'las borra el máster');
    $ops = [];
    for ($i = 0; $i < 205; $i++) $ops[] = poner(sprintf('tiradas/b%04d', $i), ['n' => 'x']);
    escribe('beto', ...$ops);
    $n = (int) consulta("SELECT COUNT(*) FROM docs WHERE saga = ? AND ruta LIKE 'tiradas/%'", [$SAGA])->fetchColumn();
    comprueba($n === 200 && doc('tiradas/b0204') !== null && doc('tiradas/b0000') === null, "quedan las 200 últimas ($n)");

    comprueba(bien(escribe('master', poner('mesa/combate', ['on' => true]))), 'el máster lleva el combate');
    comprueba(falla(escribe('ana', cambiar('mesa/combate', ['asalto' => 9]))) && falla(escribe('ana', borrar('mesa/combate'))), 'un jugador no');
    comprueba(bien(escribe('ana', poner('mesa/pj-pana', ['listo' => true, 'pj' => 'pbeto']))) && doc('mesa/pj-pana')['pj'] === 'pana', 'declara por su personaje');
    comprueba(falla(escribe('ana', poner('mesa/pj-pbeto', []))) && falla(escribe('ana', poner('mesa/otra', []))), 'no por el de otro');
    comprueba(bien(escribe('beto', poner('mesa/pj-pgrog', []))) && bien(escribe('master', poner('mesa/pj-pana', []))), 'grog de reserva y máster');
    comprueba(isset(lee('beto')['mesa/combate']), 'todos leen la mesa');

    $ja = 'mesa/j-' . uid('ana');
    comprueba(bien(escribe('ana', poner($ja, ['pj' => 'pana', 'par' => 's1', 'quien' => 'Otro', 'uid' => 'otro']))), 'elige a quién lleva');
    comprueba(doc($ja)['quien'] === 'Ana' && doc($ja)['uid'] === uid('ana'), 'quién lo pone el servidor');
    comprueba(falla(escribe('ana', poner($ja, ['pj' => 'pbeto', 'par' => 's1']))) && falla(escribe('ana', poner($ja, ['par' => 's1']))), 'no el personaje de otro ni ninguno');
    comprueba(falla(escribe('beto', poner($ja, ['pj' => 'pbeto']))) && falla(escribe('beto', borrar($ja))), 'no escribe la de otro');
    comprueba(bien(escribe('beto', poner('mesa/j-' . uid('beto'), ['pj' => 'pgrog', 'par' => 's1']))), 'un grog de reserva sí');
    comprueba(isset(lee('beto')[$ja]) && bien(escribe('ana', borrar($ja))), 'todos la leen; la suya la borra');

    comprueba(bien(escribe('master', poner('sesiones/s1', ['n' => 'Sesión 1', 'par' => 's1', 'estado' => 'prevista']))), 'el máster pone una sesión');
    comprueba(falla(escribe('ana', poner('sesiones/s2', []))) && falla(escribe('ana', cambiar('sesiones/s1', ['n' => 'x']))) && falla(escribe('ana', borrar('sesiones/s1'))), 'un jugador no');
    $a = lee('ana');
    comprueba(($a['sesiones/s1']['n'] ?? '') === 'Sesión 1' && !isset($a['sesiones/s1']['par']), 'sin «par» para los jugadores');
    comprueba(!isset(llama('ana', 'leer', ['solo' => ['sesiones/s1']])['docs']['sesiones/s1']['par']) && isset(lee('master')['sesiones/s1']['par']), 'ni pidiéndola; el máster sí');
    $ma = 'asistencia/s1--' . uid('ana');
    comprueba(bien(escribe('ana', poner($ma, ['r' => 'si', 'quien' => 'Otro']))) && doc($ma)['quien'] === 'Ana', 'su asistencia, con su nombre');
    comprueba(falla(escribe('beto', cambiar($ma, ['r' => 'no']))) && falla(escribe('beto', borrar($ma))), 'no la de otro');
    comprueba(bien(escribe('master', poner($ma, ['r' => 'quiza']))) && doc($ma)['quien'] === 'Ana', 'el máster la apunta');
    comprueba(falla(escribe('master', poner('asistencia/s1--nadie', ['r' => 'si'])), 'usuario'), 'de una cuenta que no existe, no');
    comprueba(!array_filter(llama('ana', 'contenido')['items'], fn($i) => preg_match('#^(tiradas|mesa|sesiones|asistencia)/#', $i['ruta'])), 'no salen en «Mis creaciones»');
});

/* ---------- las notas de los jugadores */
grupo('notas', function () {
    $r = 'pnotas/n1';
    $ve = fn(string $quien) => isset(lee($quien)[$r]);
    comprueba(bien(escribe('ana', poner($r, ['par' => 's1', 'ref' => 'x', 'texto' => 'secreta', 'oculta' => true, 'autor' => uid('beto'), 'nombre' => 'Beto']))), 'un jugador escribe una nota oculta');
    comprueba(doc($r)['autor'] === uid('ana') && doc($r)['nombre'] === 'Ana', 'la firma la pone el servidor');
    comprueba($ve('ana') && $ve('master') && !$ve('beto'), 'oculta: la ven su autor y el máster');
    comprueba(!in_array($r, llama('beto', 'leer', ['desde' => 1])['rutas'], true) && !isset(llama('beto', 'leer', ['desde' => 1])['docs'][$r]) && !isset(llama('beto', 'leer', ['solo' => [$r]])['docs'][$r]), 'ni en la lista ni pidiéndola');
    comprueba(in_array($r, llama('ana', 'leer', ['desde' => 1])['rutas'], true), 'en la lista de su autor sí');
    comprueba(falla(escribe('beto', cambiar($r, ['oculta' => false]))) && falla(escribe('beto', borrar($r))), 'otro no la cambia ni la borra');
    comprueba(bien(escribe('ana', cambiar($r, ['oculta' => false, 'autor' => uid('beto'), 'nombre' => 'Beto']))) && $ve('beto'), 'al hacerla pública la ve otro');
    comprueba(doc($r)['autor'] === uid('ana') && doc($r)['nombre'] === 'Ana', 'al cambiarla no se cambia la firma');
    escribe('ana', cambiar($r, ['oculta' => true]));
    $d = doc($r);
    comprueba(bien(escribe('master', borrar($r))) && bien(escribe('master', poner($r, $d))), 'el máster la borra y la repone');
    comprueba(autor($r) === uid('ana') && $ve('ana') && !$ve('beto'), 'sigue siendo de quien la escribió, y oculta');
    comprueba(bien(escribe('ana', borrar($r))), 'y la borra su autor');
});

/* ---------- animales domados: los lleva el jugador del personaje al que son leales */
grupo('doma', function () {
    escribe('master', cambiar('saga/estado', ['anio' => 1250, 'est' => 2]), poner('personajes/plobo', ['nombre' => 'Lobo', 'tipo' => 'Criatura']),
        poner('personajes/poculto', ['nombre' => 'Sombra', 'tipo' => 'Criatura', 'publicado' => false]));
    $doma = fn(string $pj, int $anio, int $est, array $dom) => poner("avance/$pj--$anio-$est", ['pj' => $pj, 'anio' => $anio, 'est' => $est, 'dom' => (object) $dom]);
    $domar = fn(string $cria, bool $fin = true) => ['que' => 'domar', 'proyecto' => "d-$cria", 'cria' => $cria, 'fin' => $fin];
    $toca = fn(string $quien, string $cria = 'plobo') => bien(escribe($quien, cambiar("personajes/$cria", ['nota' => "de $quien"])));
    comprueba(!$toca('ana') && !$toca('beto'), 'un animal sin domar no lo toca ningún jugador');
    escribe('ana', $doma('pana', 1249, 4, $domar('plobo', false)));
    comprueba(!$toca('ana'), 'ni con la doma sin terminar');
    escribe('ana', $doma('pana', 1250, 2, $domar('plobo')));
    comprueba(!$toca('ana'), 'ni si termina en la estación en curso');
    comprueba(bien(escribe('ana', $doma('pana', 1250, 1, $domar('plobo')))) && $toca('ana'), 'domado: su jugador lo cambia');
    comprueba(!$toca('beto') && falla(escribe('beto', poner('avance/plobo--1250-2', ['pj' => 'plobo']))), 'otro jugador no, ni sus estaciones');
    comprueba(bien(escribe('ana', poner('avance/plobo--1250-2', ['pj' => 'plobo']))) && bien(escribe('ana', borrar('avance/plobo--1250-2'))), 'escribe y borra su estación');
    comprueba(bien(escribe('ana', poner('mesa/pj-plobo', []))), 'y declara por él en la mesa');
    comprueba(falla(escribe('ana', borrar('personajes/plobo'))), 'no lo borra');
    $d = doc('personajes/plobo');
    comprueba(bien(escribe('ana', poner('personajes/plobo', ['nota' => 'entera'] + $d))), 'guarda la ficha entera');
    foreach (['tipo' => 'Magus', 'publicado' => false, 'pnj' => true] as $k => $v)
        comprueba(falla(escribe('ana', cambiar('personajes/plobo', [$k => $v]))) && falla(escribe('ana', poner('personajes/plobo', [$k => $v] + $d))), "no cambia «{$k}»");
    comprueba(falla(escribe('ana', poner('personajes/plobo', ['nombre' => 'Lobo']))), 'ni quita «tipo»');
    comprueba(autor('personajes/plobo') === uid('master') && doc('personajes/plobo')['tipo'] === 'Criatura', 'sigue siendo del máster y criatura');

    escribe('ana', $doma('pana', 1250, 2, ['que' => 'ganar', 'doma' => 'c-plobo', 'para' => 'pbeto', 'fin' => true]));
    comprueba($toca('ana') && !$toca('beto'), '«ganar» de la estación en curso todavía no cuenta');
    escribe('master', cambiar('saga/estado', ['est' => 3]));
    comprueba($toca('beto') && !$toca('ana'), '«ganar»: pasa al otro');
    escribe('ana', borrar('avance/pana--1250-2'));
    comprueba($toca('ana') && !$toca('beto'), 'al borrar esa estación vuelve');
    escribe('ana', borrar('avance/pana--1250-1'), borrar('avance/pana--1249-4'));
    comprueba(!$toca('ana'), 'al borrar la estación de la doma, deja de llevarlo');

    comprueba(bien(escribe('ana', $doma('pana', 1250, 1, $domar('pbeto')))), 'apunta como «cria» el magus de otro');
    comprueba(!$toca('ana', 'pbeto') && falla(escribe('ana', poner('avance/pbeto--1250-1', ['pj' => 'pbeto']))), 'y eso no le da nada');
    escribe('ana', $doma('pana', 1250, 1, $domar('poculto')));
    comprueba(!$toca('ana', 'poculto'), 'una criatura sin publicar, tampoco');
    escribe('master', $doma('pgrog', 1250, 1, $domar('plobo')));
    comprueba($toca('ana') && $toca('beto'), 'leal a un grog de reserva: cualquiera');

    // la doma directa del máster (saga/estado.lazos.domas): estación en curso, 1250-3
    escribe('master', borrar('avance/pgrog--1250-1'), borrar('avance/pana--1250-1'));
    $lazos = fn(string $por, int $est) => ['lazos' => (object) ['domas' => (object) ['plobo' => (object) ['por' => $por, 'leal' => 0, 'anio' => 1250, 'est' => $est]]]];
    comprueba(!$toca('ana'), 'sin doma, no lo toca');
    escribe('ana', cambiar('saga/estado', $lazos('pana', 3)));
    comprueba(!isset(doc('saga/estado')['lazos']) && !$toca('ana'), 'un jugador no escribe la doma directa (saga/estado queda como estaba)');
    escribe('master', cambiar('saga/estado', $lazos('pana', 3)));
    comprueba($toca('ana') && !$toca('beto'), 'directa: cuenta en la misma estación');
    escribe('ana', $doma('pana', 1250, 2, $domar('plobo')));
    escribe('master', cambiar('saga/estado', $lazos('', 3)));
    comprueba(!$toca('ana'), 'directa con «por» vacío: lo suelta aunque hubiera doma por estación');
    escribe('master', cambiar('saga/estado', $lazos('pana', 3)));
    escribe('ana', $doma('pana', 1250, 3, ['que' => 'ganar', 'doma' => 'c-plobo', 'para' => 'pbeto', 'fin' => true]));
    comprueba($toca('ana') && !$toca('beto'), '«ganar» de la estación en curso todavía no la cambia');
    escribe('master', cambiar('saga/estado', ['est' => 4]));
    comprueba($toca('beto') && !$toca('ana'), 'una estación «ganar» posterior manda sobre la directa');
    escribe('ana', borrar('avance/pana--1250-2'), borrar('avance/pana--1250-3'));
    escribe('master', cambiar('saga/estado', ['est' => 3, 'lazos' => (object) ['domas' => [], 'grupos' => []]]));
    comprueba(!$toca('ana') && !$toca('beto'), 'sin domas directas (lista vacía), nadie');
});

/* ---------- «Ver como jugador» */
grupo('vista', function () {
    global $SAGA;
    escribe('ana', poner('personajes/voculto', ['nombre' => 'Sin publicar de Ana', 'publicado' => false]), poner('pnotas/vana', ['oculta' => true]));
    escribe('beto', poner('personajes/voculto2', ['nombre' => 'Sin publicar de Beto', 'publicado' => false]), poner('tiradas/vbeto', ['n' => 'x', 'oculta' => true]));
    escribe('master', poner('secretos/vana', ['para' => 'anax']), poner('secretos/vbeto', ['para' => 'betox']), poner('partidas/vp', ['n' => 'x']), poner('lugares/vl', []), poner('personajes/vpnj', ['publicado' => false]));
    $como = fn(string $quien, string $accion, string $vista, array $p = []) => llama($quien, $accion, $p + ['vista' => $vista]);
    $sin = function (array $r) { unset($r['ahora']); return $r; };
    $ana = uid('ana');

    $i = $como('master', 'info', $ana);
    comprueba(($i['rol'] ?? '') === 'jugador' && ($i['vista'] ?? null) === ['id' => $ana, 'usuario' => 'anax', 'nombre' => 'Ana', 'avatar' => null], 'info: rol de jugador y de quién, sin correo ni contraseña');
    comprueba(!isset(llama('master', 'info')['vista']) && llama('master', 'info')['rol'] === 'master' && !isset(llama('ana', 'info')['vista']), 'sin vista, como siempre');
    foreach ([[], ['desde' => 1]] as $p) comprueba($sin($como('master', 'leer', $ana, $p)) === $sin(llama('ana', 'leer', $p)), 'leer: lo mismo que el jugador ' . json_encode($p));
    comprueba($como('master', 'mios', $ana) === llama('ana', 'mios'), 'mios: lo mismo que el jugador');
    $d = $como('master', 'leer', $ana)['docs'];
    comprueba(isset($d['personajes/voculto'], $d['secretos/vana'], $d['pnotas/vana']), 've lo suyo');
    comprueba(!array_intersect(array_keys($d), ['secretos/vbeto', 'partidas/vp', 'lugares/vl', 'personajes/vpnj', 'personajes/voculto2', 'tiradas/vbeto']), 'ni secretos ajenos, partidas, lugares ni lo oculto');
    comprueba($como('master', 'miembros', $ana) === llama('ana', 'miembros') && $como('master', 'archivo', $ana) === llama('ana', 'archivo'), 'miembros y archivo');
    comprueba(falla($como('master', 'historial', $ana, ['ruta' => 'personajes/voculto2'])) && falla($como('master', 'historial', $ana)), 'historial: como el jugador');

    $estado = fn() => [consulta('SELECT ruta, autor, datos FROM docs WHERE saga = ? ORDER BY ruta', [$SAGA])->fetchAll(PDO::FETCH_ASSOC), consulta('SELECT usuario, rol FROM miembros WHERE saga = ? ORDER BY usuario', [$SAGA])->fetchAll(PDO::FETCH_ASSOC)];
    $antes = $estado();
    comprueba(falla($como('master', 'escribir', $ana, ['ops' => [poner('cronica/vista', [])]]), 'vista'), 'no escribe');
    comprueba(falla($como('master', 'exportar', $ana), 'vista'), 'no exporta');
    comprueba(falla($como('master', 'quitarMiembro', $ana, ['usuario' => 'betox']), 'vista'), 'no quita miembros');
    comprueba(falla($como('master', 'inventada', $ana), 'accion'), 'una acción que no existe sigue sin existir');
    comprueba($estado() === $antes, 'y nada ha cambiado');

    comprueba(falla($como('ana', 'leer', uid('beto'))) && falla($como('ana', 'info', uid('beto'))) && falla($como('ana', 'leer', '-')), 'un jugador no ve como otro');
    comprueba(falla($como('fuera', 'leer', $ana), 'saga'), 'quien no es miembro, tampoco');
    comprueba(falla($como('master', 'info', uid('master')), 'vista_fuera'), 'no como un máster');
    comprueba(falla($como('master', 'leer', uid('fuera')), 'vista_fuera') && falla($como('master', 'leer', 'no-existe'), 'vista_fuera'), 'ni como alguien de fuera');

    $i = $como('master', 'info', '-');
    comprueba(($i['rol'] ?? '') === 'jugador' && ($i['vista']['id'] ?? '') === '-' && $i['vista']['nombre'] === 'Jugador', '«-»: un jugador cualquiera');
    $d = $como('master', 'leer', '-')['docs'] ?? [];
    comprueba(isset($d['saga/estado']) && !array_intersect(array_keys($d), ['secretos/vana', 'secretos/vbeto', 'partidas/vp', 'personajes/voculto', 'personajes/voculto2', 'pnotas/vana', 'tiradas/vbeto']), '«-»: solo lo de todos');
    comprueba(($como('master', 'mios', '-')['mios'] ?? null) === [], '«-»: sin personajes');
});

/* ---------- preferencias de la cuenta */
grupo('preferencias', function () {
    $r = llama('ana', 'preferencias');
    comprueba(array_key_exists('datos', $r) && $r['datos'] === null && $r['actualizado'] === 0, 'sin guardar: nada');
    $datos = obj(['alEntrar' => 'saga', 'indice' => ['saga' => ['ocultas' => ['agenda']]], 'pliegues' => ['pjs' => '0'], 'otraCosa' => 'x']);
    comprueba(bien(llama('ana', 'preferencias', ['datos' => $datos])), 'guardar las suyas');
    $r = llama('ana', 'preferencias');
    comprueba($r['datos']->alEntrar === 'saga' && $r['datos']->indice->saga->ocultas === ['agenda'] && $r['actualizado'] > 0, 'y leerlas');
    comprueba(!isset($r['datos']->otraCosa), 'solo los apartados conocidos');
    comprueba(llama('beto', 'preferencias')['datos'] === null, 'otra cuenta no las ve');
    comprueba(falla(llama('ana', 'preferencias', ['datos' => 'texto']), 'peticion') && falla(llama('ana', 'preferencias', ['datos' => [1]]), 'peticion'), 'tiene que ser un objeto');
    comprueba(falla(llama('ana', 'preferencias', ['datos' => obj(['favoritos' => str_repeat('a', MAX_PREFS)])]), 'grande'), 'con un tamaño máximo');
    comprueba(falla(llama('master', 'preferencias', ['datos' => $datos, 'vista' => uid('ana')]), 'vista'), 'con «vista» no se escribe');
    comprueba(falla(llama('nadie', 'preferencias'), 'sesion'), 'sin sesión, nada');
});

/* ---------- eliminar */
grupo('eliminar', function () {
    global $SAGA;
    llama('master', 'crearCopia');
    comprueba(bien(llama('master', 'eliminarSaga')), 'eliminar la saga');
    foreach (['docs', 'miembros', 'papelera', 'copias', 'historial'] as $t)
        comprueba((int) consulta("SELECT COUNT(*) FROM $t WHERE saga = ?", [$SAGA])->fetchColumn() === 0, "vacía $t");
});

echo "\n$lib\n";
$mal = 0;
foreach ($TOTAL as $g => [$si, $no]) { echo sprintf("  %-10s %4d bien, %d fallan\n", $g, $si, $no); $mal += $no; }
echo '  total      ' . array_sum(array_column($TOTAL, 0)) . " bien, $mal fallan\n";
exit($mal ? 1 : 0);
