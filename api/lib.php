<?php
/* Europa Mítica · servidor de la web (PHP + MySQL/SQLite).
   Cuentas de usuario (contraseña, perfil, avatar), pertenencia a sagas (máster o jugador) y los datos de cada saga.
   Cada saga es un conjunto de «documentos» (ruta → JSON): personajes/…, avance/…, vis/…, tesoreria/…, retratos/…, virtudes/…, textos/…, libros/…, armeria/…, cronica/…, alianzas/…, laboratorios/…, tiradas/…, mesa/…, sesiones/…, asistencia/… y saga/estado.
   Los JSON se guardan y se devuelven tal cual (sin decodificar siempre), para que un objeto vacío {} no se convierta en una lista []. */
declare(strict_types=1);

const VERSION = '2026-11-27';
const ESQUEMA = '8';
/* las claves de los tribunales (las mismas que js/app/tribunales.js) */
const TRIBUNALES = ['hibernia', 'loch-leglean', 'stonehenge', 'normandia', 'rin', 'alpes', 'provenza', 'iberia', 'roma', 'tebas', 'levante', 'transilvania', 'novgorod'];
/* las sagas que puede llevar como máster una cuenta que no es administradora */
const MAX_SAGAS = 5;
const DIAS_SESION = 120;
const MAX_DOC = 2500000;        // un retrato reducido cabe de sobra
const MAX_AVATAR = 200000;      // caracteres del avatar (la web lo reduce a 256 px)
const MAX_PREFS = 60000;        // las preferencias de una cuenta (índice, favoritos, pliegues…), en bytes de JSON
const RUTA_OK = '#^(personajes|avance|vis|tesoreria|retratos|virtudes|textos|libros|armeria|cronica|alianzas|laboratorios|partidas|pnotas|espias|plantillas|lugares|secretos|concilio|votos|tiradas|mesa|sesiones|asistencia)/[A-Za-z0-9_.\-]{1,120}$|^saga/estado$#';
const JSON_OUT = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;
/* permisos de los jugadores por secciones (saga/estado → permisos); lo que falta, como aquí. «fuentes», «ficha» y «alianzas»: solo todo o no */
const PERMISOS_SERIE = ['biblioteca' => 'todo', 'armeria' => 'todo', 'vis' => 'todo', 'tesoreria' => 'todo', 'cronica' => 'todo',
    'laboratorios' => 'todo', 'virtudes' => 'suyo', 'fuentes' => 'todo', 'ficha' => 'no', 'alianzas' => 'no'];
const SECCION_DE = ['libros' => 'biblioteca', 'textos' => 'biblioteca', 'armeria' => 'armeria', 'vis' => 'vis', 'tesoreria' => 'tesoreria',
    'cronica' => 'cronica', 'laboratorios' => 'laboratorios', 'virtudes' => 'virtudes', 'alianzas' => 'alianzas'];
const TXT_PERMISO = 'El máster no deja cambiar esta sección.';
/* cuánto se guarda: copias diarias y de las otras, versiones por ficha, tiradas e imágenes borradas (días) */
const COPIAS_DIARIAS = 14;
const COPIAS_OTRAS = 6;
const MAX_VERSIONES = 25;
const MAX_TIRADAS = 200;
const DIAS_PAPELERA = 16;

/* ============================================================== utilidades */
class Fallo extends Exception {
    public string $codigo;
    public function __construct(string $codigo, string $mensaje) { parent::__construct($mensaje); $this->codigo = $codigo; }
}
/* una respuesta que ya es JSON */
class Crudo { public function __construct(public string $json) {} }

function ahora(): int { return (int) round(microtime(true) * 1000); }
function ip(): string { return (string) ($_SERVER['REMOTE_ADDR'] ?? 'cli'); }

function config(): array {
    static $c = null;
    if ($c === null) {
        $f = __DIR__ . '/config.php';
        if (!is_file($f)) throw new Fallo('config', 'Falta api/config.php: copia config.ejemplo.php y rellénalo.');
        $c = require $f;
    }
    return $c;
}

function driver(): string { return config()['driver'] ?? 'mysql'; }

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config();
    $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
    if (driver() === 'sqlite') {
        $nuevo = new PDO('sqlite:' . $c['file'], null, null, $opts);
        // sin WAL: el .sqlite es un único archivo completo, que es lo que se sube a git
        $nuevo->exec('PRAGMA journal_mode=DELETE; PRAGMA busy_timeout=20000;');
    } else {
        $opts[PDO::ATTR_EMULATE_PREPARES] = false;
        $nuevo = new PDO('mysql:host=' . ($c['host'] ?? 'localhost') . ';dbname=' . $c['db'] . ';charset=utf8mb4', $c['user'], $c['pass'], $opts);
    }
    $pdo = $nuevo;
    asegurarEsquema();
    return $pdo;
}

function consulta(string $sql, array $args = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($args);
    return $st;
}

/* varias escrituras como una sola: o entran todas o ninguna, y nadie más escribe mientras tanto */
function transaccion(callable $f) {
    $db = db();
    $sqlite = driver() === 'sqlite';
    if ($sqlite) $db->exec('BEGIN IMMEDIATE'); else $db->beginTransaction();
    try {
        $r = $f();
        if ($sqlite) $db->exec('COMMIT'); else $db->commit();
        return $r;
    } catch (Throwable $e) {
        try { if ($sqlite) $db->exec('ROLLBACK'); else $db->rollBack(); } catch (Throwable $x) { /* ya cerrada */ }
        throw $e;
    }
}

/* ============================================================== esquema */
function tieneColumna(string $tabla, string $col): bool {
    if (driver() === 'sqlite') {
        foreach (db()->query("PRAGMA table_info($tabla)") as $c) if ($c['name'] === $col) return true;
        return false;
    }
    return (bool) db()->query("SHOW COLUMNS FROM $tabla LIKE '$col'")->fetch();
}

function crearTablas(): void {
    $mysql = driver() === 'mysql';
    $fin = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
    $bin = $mysql ? ' CHARACTER SET utf8mb4 COLLATE utf8mb4_bin' : '';
    $db = db();
    $db->exec('CREATE TABLE IF NOT EXISTS usuarios (
        id VARCHAR(20) NOT NULL PRIMARY KEY,
        usuario VARCHAR(30) NOT NULL,
        nombre VARCHAR(60) NOT NULL,
        email VARCHAR(120) NOT NULL,
        hash VARCHAR(100) NOT NULL,
        avatar MEDIUMTEXT NULL,
        crea_sagas INT NOT NULL DEFAULT 0,
        admin INT NOT NULL DEFAULT 0,
        gen INT NOT NULL DEFAULT 1,
        creado BIGINT NOT NULL,
        UNIQUE (usuario),
        UNIQUE (email)
    )' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS sagas (
        id VARCHAR(40) NOT NULL PRIMARY KEY,
        nombre VARCHAR(120) NOT NULL,
        alianza VARCHAR(80) NOT NULL DEFAULT \'\',
        anio INT NOT NULL, est INT NOT NULL, aura INT NOT NULL,
        rev VARCHAR(20) NOT NULL DEFAULT \'1\',
        archivo_rev VARCHAR(20) NULL,
        invitacion VARCHAR(20) NULL,
        creada BIGINT NOT NULL
    )' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS miembros (
        saga VARCHAR(40) NOT NULL,
        usuario VARCHAR(20) NOT NULL,
        rol VARCHAR(10) NOT NULL,
        desde BIGINT NOT NULL,
        PRIMARY KEY (saga, usuario)
    )' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS docs (
        saga VARCHAR(40) NOT NULL,
        ruta VARCHAR(150)' . $bin . ' NOT NULL,
        actualizado BIGINT NOT NULL,
        autor VARCHAR(20) NULL,
        datos LONGTEXT NOT NULL,
        PRIMARY KEY (saga, ruta)
    )' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS archivos (saga VARCHAR(40) NOT NULL PRIMARY KEY, datos LONGTEXT NOT NULL)' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS recuperaciones (hash VARCHAR(64) NOT NULL PRIMARY KEY, usuario VARCHAR(20) NOT NULL, expira BIGINT NOT NULL)' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS ajustes (clave VARCHAR(40) NOT NULL PRIMARY KEY, valor TEXT NOT NULL)' . $fin);
    $db->exec('CREATE TABLE IF NOT EXISTS fallos (clave VARCHAR(80) NOT NULL PRIMARY KEY, n INT NOT NULL, hasta BIGINT NOT NULL)' . $fin);
    // images deleted in the last DIAS_PAPELERA days, so that «Deshacer» or a restored copy can bring them back (the page only has their address, not their bytes)
    $db->exec('CREATE TABLE IF NOT EXISTS papelera (saga VARCHAR(40) NOT NULL, ruta VARCHAR(150)' . $bin . ' NOT NULL, borrado BIGINT NOT NULL, datos LONGTEXT NOT NULL, PRIMARY KEY (saga, ruta))' . $fin);
    // copias de la saga e historial de fichas (id: el momento en ms × 1000, creciente)
    $db->exec('CREATE TABLE IF NOT EXISTS copias (saga VARCHAR(40) NOT NULL, id BIGINT NOT NULL, creada BIGINT NOT NULL, motivo VARCHAR(30) NOT NULL, bytes BIGINT NOT NULL, docs INT NOT NULL, datos LONGTEXT NOT NULL, PRIMARY KEY (saga, id))' . $fin);
    // (ruta, 140: the longest is personajes/ and 120 more, and the key stays within what an old MySQL takes)
    $db->exec('CREATE TABLE IF NOT EXISTS historial (saga VARCHAR(40) NOT NULL, ruta VARCHAR(140)' . $bin . ' NOT NULL, id BIGINT NOT NULL, t BIGINT NOT NULL, usuario VARCHAR(20) NOT NULL, autor VARCHAR(20) NULL, datos LONGTEXT NOT NULL, PRIMARY KEY (saga, ruta, id))' . $fin);
    // (esquema 8) lo que cada cuenta elige sobre cómo moverse por la web (js/app/prefs.js), en su tabla: así usuarios no cambia
    $db->exec('CREATE TABLE IF NOT EXISTS preferencias (usuario VARCHAR(20) NOT NULL PRIMARY KEY, actualizado BIGINT NOT NULL, datos MEDIUMTEXT NOT NULL)' . $fin);
    // de la versión con códigos de saga a la de cuentas
    if (!tieneColumna('docs', 'autor')) $db->exec('ALTER TABLE docs ADD COLUMN autor VARCHAR(20) NULL');
    if (!tieneColumna('usuarios', 'admin')) $db->exec('ALTER TABLE usuarios ADD COLUMN admin INT NOT NULL DEFAULT 0');
    foreach (['hj', 'hm', 'gen'] as $col) if (tieneColumna('sagas', $col)) $db->exec("ALTER TABLE sagas DROP COLUMN $col");
    // el código de invitación de cada saga: las que ya había reciben uno
    if (!tieneColumna('sagas', 'invitacion')) $db->exec('ALTER TABLE sagas ADD COLUMN invitacion VARCHAR(20) NULL');
    foreach (consulta('SELECT id FROM sagas WHERE invitacion IS NULL')->fetchAll(PDO::FETCH_COLUMN) as $id) consulta('UPDATE sagas SET invitacion = ? WHERE id = ?', [nuevoCodigoInvitacion(), $id]);
    $db->exec("DELETE FROM ajustes WHERE clave = 'crear'");
    // esquema 5: todas las cuentas pueden crear sagas (con un máximo por cuenta); crea_sagas pasa a ser un bloqueo que se puede quitar a mano
    if ((int) (ajuste('esquema') ?? 0) < 5) $db->exec('UPDATE usuarios SET crea_sagas = 1');
    ponerAjuste('esquema', ESQUEMA);
}

function asegurarEsquema(): void {
    try { $v = consulta("SELECT valor FROM ajustes WHERE clave = 'esquema'")->fetchColumn(); } catch (Throwable $e) { $v = false; }
    if ($v !== ESQUEMA) crearTablas();
}

function ajuste(string $clave): ?string {
    $v = consulta('SELECT valor FROM ajustes WHERE clave = ?', [$clave])->fetchColumn();
    return $v === false ? null : (string) $v;
}
function ponerAjuste(string $clave, string $valor): void {
    consulta('REPLACE INTO ajustes (clave, valor) VALUES (?, ?)', [$clave, $valor]);
}

/* ============================================================== sesiones y freno de intentos */
function secreto(): string {
    $s = ajuste('secreto');
    if ($s === null) { $s = bin2hex(random_bytes(32)); ponerAjuste('secreto', $s); }
    return $s;
}
function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function deb64u(string $s): string { return (string) base64_decode(strtr($s, '-_', '+/')); }
function firmar(string $t): string { return b64u(hash_hmac('sha256', $t, secreto(), true)); }

function token(array $u): string {
    $d = b64u(json_encode(['u' => $u['id'], 'g' => (int) $u['gen'], 'e' => ahora() + DIAS_SESION * 86400000]));
    return $d . '.' . firmar($d);
}

/* la cuenta de esa sesión, o falla */
function sesion($token): array {
    $partes = explode('.', (string) $token);
    if (count($partes) !== 2 || !hash_equals(firmar($partes[0]), $partes[1])) throw new Fallo('sesion', 'La sesión no es válida. Vuelve a entrar.');
    $d = json_decode(deb64u($partes[0]), true);
    if (!is_array($d) || empty($d['e']) || $d['e'] < ahora()) throw new Fallo('sesion', 'La sesión ha caducado. Vuelve a entrar.');
    $u = usuarioPorId((string) ($d['u'] ?? ''));
    if (!$u || (int) $u['gen'] !== (int) ($d['g'] ?? 0)) throw new Fallo('sesion', 'La sesión ha caducado. Vuelve a entrar.');
    return $u;
}

/* cuenta un intento ANTES de hacerlo, de una vez (así muchas peticiones a la vez no se cuelan entre la lectura y la escritura), y
   corta si ya van $max en la ventana; devuelve un cierre que se llama si el intento falla (si $frenar, hace esperar un poco al que
   adivina). La clave va resumida (cabe en la columna aunque sea un correo largo); de vez en cuando se borran las viejas */
function freno(string $clave, int $max = 25, int $ventana = 900000, bool $frenar = true): callable {
    $k = substr($clave, 0, strpos($clave, ':') ?: 0) . ':' . sha1($clave);
    $t = ahora();
    if (driver() === 'sqlite') {
        consulta('INSERT INTO fallos (clave, n, hasta) VALUES (?, 1, ?) ON CONFLICT(clave) DO UPDATE SET n = CASE WHEN hasta > ? THEN n + 1 ELSE 1 END, hasta = excluded.hasta', [$k, $t + $ventana, $t]);
    } else {
        consulta('INSERT INTO fallos (clave, n, hasta) VALUES (?, 1, ?) ON DUPLICATE KEY UPDATE n = IF(hasta > ?, n + 1, 1), hasta = VALUES(hasta)', [$k, $t + $ventana, $t]);
    }
    if (random_int(1, 100) === 1) consulta('DELETE FROM fallos WHERE hasta < ?', [$t]);
    $n = (int) consulta('SELECT n FROM fallos WHERE clave = ?', [$k])->fetchColumn();
    if ($n > $max) throw new Fallo('freno', 'Demasiados intentos. Espera un rato y vuelve a probar.');
    return function () use ($frenar) { if ($frenar) usleep(600000); };
}

/* ============================================================== cuentas */
function usuarioPorId(string $id): ?array {
    $u = consulta('SELECT * FROM usuarios WHERE id = ?', [$id])->fetch();
    return $u ?: null;
}
function usuarioPorNombre(string $nombre): ?array {
    $u = consulta('SELECT * FROM usuarios WHERE usuario = ?', [mb_strtolower(trim($nombre))])->fetch();
    return $u ?: null;
}
function usuarioPorEmail(string $email): ?array {
    $u = consulta('SELECT * FROM usuarios WHERE email = ?', [mb_strtolower(trim($email))])->fetch();
    return $u ?: null;
}

function validarUsuario(string $s): string {
    $s = mb_strtolower(trim($s));
    if (!preg_match('/^[a-z0-9][a-z0-9_.\-]{2,29}$/', $s)) throw new Fallo('usuario', 'El usuario debe tener de 3 a 30 caracteres: letras sin tilde, números, punto, guion o guion bajo.');
    return $s;
}
function validarEmail(string $s): string {
    $s = mb_strtolower(trim($s));
    if (mb_strlen($s) > 120 || !filter_var($s, FILTER_VALIDATE_EMAIL)) throw new Fallo('email', 'Ese correo no parece válido.');
    return $s;
}
function validarNombre(string $s): string {
    $s = trim((string) preg_replace('/\s+/', ' ', $s));
    if (mb_strlen($s) < 1 || mb_strlen($s) > 60) throw new Fallo('nombre', 'El nombre debe tener de 1 a 60 caracteres.');
    return $s;
}
function validarPassword(string $s): string {
    if (mb_strlen($s) < 8) throw new Fallo('password', 'La contraseña debe tener al menos 8 caracteres.');
    if (strlen($s) > 200) throw new Fallo('password', 'La contraseña es demasiado larga.');
    return $s;
}

/* data:image/…;base64,… de un tamaño razonable, y que de verdad sea esa imagen (un SVG podría llevar scripts: no se admite) */
function validarAvatar(string $s): string {
    if (strlen($s) > MAX_AVATAR || !preg_match('#^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*)$#', $s, $m)) throw new Fallo('avatar', 'La imagen no es válida o es demasiado grande.');
    $info = @getimagesizefromstring((string) base64_decode($m[2], true));
    if (!$info || $info['mime'] !== 'image/' . $m[1] || $info[0] > 1024 || $info[1] > 1024) throw new Fallo('avatar', 'La imagen no es válida o es demasiado grande.');
    return $s;
}

function nuevoId(string $prefijo): string {
    $a = 'abcdefghijklmnopqrstuvwxyz0123456789'; $s = $prefijo;
    for ($i = 0; $i < 12; $i++) $s .= $a[random_int(0, 35)];
    return $s;
}

function registrar(array $p): array {
    $anotar = freno('registro:' . ip(), 20, 3600000, false);
    $usuario = validarUsuario((string) ($p['usuario'] ?? ''));
    $nombre = validarNombre((string) (($p['nombre'] ?? '') ?: $usuario));
    $email = validarEmail((string) ($p['email'] ?? ''));
    $pass = validarPassword((string) ($p['password'] ?? ''));
    $u = transaccion(function () use ($usuario, $nombre, $email, $pass) {
        if (usuarioPorNombre($usuario)) throw new Fallo('usuario', 'Ese usuario ya existe.');
        if (usuarioPorEmail($email)) throw new Fallo('email', 'Ese correo ya tiene una cuenta.');
        $id = nuevoId('u');
        consulta('INSERT INTO usuarios (id, usuario, nombre, email, hash, crea_sagas, gen, creado) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
            [$id, $usuario, $nombre, $email, password_hash($pass, PASSWORD_DEFAULT), 1, ahora()]);
        return usuarioPorId($id);
    });
    $anotar();
    return ['token' => token($u), 'perfil' => perfil($u)];
}

function entrar(array $p): array {
    $id = mb_strtolower(trim((string) ($p['usuario'] ?? '')));
    // (by account from this address, and a much higher limit by account alone: someone guessing cannot lock another out so easily)
    $anotarIp = freno('ip:' . ip(), 100);
    $anotarUsuario = freno('login:' . $id . '|' . ip(), 15);
    $anotarCuenta = freno('cuenta:' . $id, 200);
    $u = str_contains($id, '@') ? usuarioPorEmail($id) : usuarioPorNombre($id);
    // con o sin cuenta se calcula un hash: así no se nota por el tiempo si el usuario existe
    static $falso = null;
    $ok = password_verify((string) ($p['password'] ?? ''), $u ? $u['hash'] : ($falso ??= password_hash(bin2hex(random_bytes(8)), PASSWORD_DEFAULT)));
    if (!$u || !$ok) { $anotarIp(); $anotarUsuario(); $anotarCuenta(); throw new Fallo('login', 'Usuario o contraseña incorrectos.'); }
    return ['token' => token($u), 'perfil' => perfil($u)];
}

function sagasDe(string $uid, bool $admin = false): array {
    // un administrador ve todas las sagas, con el rol de máster (o el suyo, si es más alto: no lo hay)
    $l = $admin ? consulta("SELECT id, nombre, alianza, 'master' AS rol FROM sagas")->fetchAll()
        : consulta('SELECT s.id, s.nombre, s.alianza, m.rol FROM miembros m JOIN sagas s ON s.id = m.saga WHERE m.usuario = ?', [$uid])->fetchAll();
    // (la alianza principal, si el máster la ha cambiado: saga/estado → alianza)
    foreach ($l as &$s) {
        $e = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$s['id']])->fetchColumn());
        if ($e instanceof stdClass && is_string($e->alianza ?? null) && $e->alianza !== '') $s['alianza'] = $e->alianza;
    }
    unset($s);
    usort($l, fn($a, $b) => strcmp(mb_strtolower($a['nombre']), mb_strtolower($b['nombre'])));
    return $l;
}

/* cuántas sagas lleva como máster; un administrador no tiene máximo */
function sagasComoMaster(string $uid): int { return (int) consulta("SELECT COUNT(*) FROM miembros WHERE usuario = ? AND rol = 'master'", [$uid])->fetchColumn(); }
function puedeCrearSagas(array $u): bool { return (bool) $u['admin'] || ((bool) $u['crea_sagas'] && sagasComoMaster($u['id']) < MAX_SAGAS); }

function perfil(array $u): array {
    return ['id' => $u['id'], 'usuario' => $u['usuario'], 'nombre' => $u['nombre'], 'email' => $u['email'], 'avatar' => $u['avatar'] ?: null,
        'creaSagas' => puedeCrearSagas($u), 'maxSagas' => MAX_SAGAS, 'admin' => (bool) $u['admin'], 'sagas' => sagasDe($u['id'], (bool) $u['admin'])];
}

function actualizarPerfil(array $u, array $p): array {
    if (array_key_exists('nombre', $p)) consulta('UPDATE usuarios SET nombre = ? WHERE id = ?', [validarNombre((string) $p['nombre']), $u['id']]);
    if (array_key_exists('email', $p)) {
        $e = validarEmail((string) $p['email']);
        $otro = usuarioPorEmail($e);
        if ($otro && $otro['id'] !== $u['id']) throw new Fallo('email', 'Ese correo ya tiene una cuenta.');
        consulta('UPDATE usuarios SET email = ? WHERE id = ?', [$e, $u['id']]);
    }
    if (array_key_exists('avatar', $p)) {
        $a = (string) $p['avatar'];
        consulta('UPDATE usuarios SET avatar = ? WHERE id = ?', [$a === '' ? null : validarAvatar($a), $u['id']]);
    }
    return ['perfil' => perfil(usuarioPorId($u['id']))];
}

/* las preferencias de la propia cuenta, y de ninguna otra: sin «datos», las lee; con «datos» (un objeto), las guarda. Solo se
   guardan los apartados conocidos. Con «vista» no se escribe */
function preferencias(array $u, array $p): array {
    if (array_key_exists('datos', $p)) {
        if (conVista($p)) throw new Fallo('vista', 'Estás viendo la saga como un jugador: no se guarda nada.');
        if (!($p['datos'] instanceof stdClass)) throw new Fallo('peticion', 'Preferencias no válidas.');
        $limpio = (object) array_intersect_key((array) $p['datos'], array_flip(['indice', 'alEntrar', 'favoritos', 'pliegues', 'ultimo']));
        $json = json_encode($limpio, JSON_OUT, 8);
        if ($json === false) throw new Fallo('peticion', 'Preferencias no válidas.');
        if (strlen($json) > MAX_PREFS) throw new Fallo('grande', 'Las preferencias ocupan demasiado.');
        $t = ahora();
        consulta('REPLACE INTO preferencias (usuario, actualizado, datos) VALUES (?, ?, ?)', [$u['id'], $t, $json]);
        return ['ok' => true, 'actualizado' => $t];
    }
    $f = consulta('SELECT actualizado, datos FROM preferencias WHERE usuario = ?', [$u['id']])->fetch();
    return ['datos' => $f ? json_decode($f['datos']) : null, 'actualizado' => $f ? (int) $f['actualizado'] : 0];
}

/* cambiar la contraseña (o cerrar todas las sesiones) invalida los tokens de los demás dispositivos; este recibe uno nuevo */
function cambiarPassword(array $u, array $p): array {
    $anotar = freno('pass:' . $u['id']);
    if (!password_verify((string) ($p['actual'] ?? ''), $u['hash'])) { $anotar(); throw new Fallo('login', 'La contraseña actual no es correcta.'); }
    $nueva = validarPassword((string) ($p['nueva'] ?? ''));
    consulta('UPDATE usuarios SET hash = ?, gen = gen + 1 WHERE id = ?', [password_hash($nueva, PASSWORD_DEFAULT), $u['id']]);
    return ['ok' => true, 'token' => token(usuarioPorId($u['id']))];
}
function cerrarSesiones(array $u): array {
    consulta('UPDATE usuarios SET gen = gen + 1 WHERE id = ?', [$u['id']]);
    return ['ok' => true, 'token' => token(usuarioPorId($u['id']))];
}

/* ---------- recuperar la contraseña por correo */
/* envío por SMTP con usuario y contraseña (config.php → correo: modo 'smtp', host, puerto, seguridad 'ssl' | 'tls' | 'ninguna', usuario, clave, desde).
   Es lo que entrega de verdad en un hosting donde mail() no sale: el correo lo manda un buzón real del dominio. Devuelve null si ha ido bien o el motivo del fallo */
function smtpEnviar(array $c, string $a, string $asunto, string $texto, string $desde): ?string {
    $host = (string) ($c['host'] ?? 'localhost');
    $seg = (string) ($c['seguridad'] ?? 'tls');
    $puerto = (int) ($c['puerto'] ?? ($seg === 'ssl' ? 465 : ($seg === 'tls' ? 587 : 25)));
    $f = @stream_socket_client(($seg === 'ssl' ? 'ssl://' : 'tcp://') . $host . ':' . $puerto, $en, $es, 15);
    if (!$f) return "no conecta con $host:$puerto ($es)";
    stream_set_timeout($f, 15);
    $leer = function () use ($f): array {   // una respuesta SMTP, que puede ir en varias líneas «250-…» y acaba en «250 …»
        $t = '';
        while (($l = fgets($f, 1024)) !== false) { $t .= $l; if (strlen($l) < 4 || $l[3] !== '-') break; }
        return [(int) substr($t, 0, 3), $t];
    };
    $cmd = function (string $x, array $ok) use ($f, $leer): ?string {
        fwrite($f, $x . "\r\n");
        [$n, $t] = $leer();
        return in_array($n, $ok, true) ? null : trim($t);
    };
    try {
        [$n, $t] = $leer();
        if ($n !== 220) return 'saludo inesperado: ' . trim($t);
        $yo = preg_replace('/^www\./', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost'));
        if ($e = $cmd("EHLO $yo", [250])) return $e;
        if ($seg === 'tls') {
            if ($e = $cmd('STARTTLS', [220])) return $e;
            if (!@stream_socket_enable_crypto($f, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) return 'no se pudo cifrar la conexión (STARTTLS)';
            if ($e = $cmd("EHLO $yo", [250])) return $e;
        }
        if (!empty($c['usuario'])) {
            if ($e = $cmd('AUTH LOGIN', [334])) return $e;
            if ($e = $cmd(base64_encode((string) $c['usuario']), [334])) return $e;
            if ($e = $cmd(base64_encode((string) ($c['clave'] ?? '')), [235])) return 'usuario o contraseña del correo rechazados: ' . $e;
        }
        if ($e = $cmd("MAIL FROM:<$desde>", [250])) return $e;
        if ($e = $cmd("RCPT TO:<$a>", [250, 251])) return $e;
        if ($e = $cmd('DATA', [354])) return $e;
        $msg = "From: " . mb_encode_mimeheader('Europa Mítica', 'UTF-8') . " <$desde>\r\nTo: <$a>\r\nSubject: " . mb_encode_mimeheader($asunto, 'UTF-8') . "\r\nDate: " . date('r')
            . "\r\nMessage-ID: <" . bin2hex(random_bytes(12)) . "@" . $yo . ">\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
            . chunk_split(base64_encode($texto), 76, "\r\n");
        fwrite($f, $msg . "\r\n.\r\n");
        [$n, $t] = $leer();
        if ($n !== 250) return 'el servidor no aceptó el mensaje: ' . trim($t);
        $cmd('QUIT', [221]);
        return null;
    } finally { fclose($f); }
}

function enviarCorreo(string $a, string $asunto, string $texto): void {
    $c = config()['correo'] ?? [];
    if (($c['modo'] ?? 'mail') === 'archivo') {
        file_put_contents($c['archivo'] ?? (__DIR__ . '/../datos/correo.log'), "=== " . date('c') . " · para $a · $asunto\n$texto\n\n", FILE_APPEND);
        return;
    }
    $desde = $c['desde'] ?? ('no-responder@' . preg_replace('/^www\./', '', (string) ($_SERVER['HTTP_HOST'] ?? 'localhost')));
    if (($c['modo'] ?? 'mail') === 'smtp') {
        $fallo = smtpEnviar($c, $a, $asunto, $texto, $desde);
        if ($fallo !== null) error_log("Europa Mítica: no se pudo enviar el correo a $a por SMTP: $fallo");
        return;
    }
    $cab = "From: Europa Mítica <$desde>\r\nContent-Type: text/plain; charset=UTF-8\r\nMIME-Version: 1.0";
    if (!@mail($a, mb_encode_mimeheader($asunto, 'UTF-8'), $texto, $cab)) error_log("Europa Mítica: no se pudo enviar el correo a $a");
}

function urlBase(): string {
    $c = config();
    if (!empty($c['url'])) return rtrim((string) $c['url'], '/');
    // (without it in config.php, the address the request names is used only if it is one of the web's own: a link in an email must never
    // point where someone else asked)
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $propios = array_map('strtolower', (array) ($c['hosts'] ?? ['conciliodearazas.com', 'www.conciliodearazas.com']));
    if (!in_array($host, $propios, true) && !preg_match('/^(localhost|127\.0\.0\.1)(:\d+)?$/', $host)) throw new Fallo('config', 'Falta la dirección de la web en config.php («url»).');
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $dir = rtrim(str_replace('\\', '/', dirname(dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/api/api.php')))), '/');
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $dir;
}

function recuperar(array $p): array {
    $anotarIp = freno('recuperar:' . ip(), 10, 3600000, false);
    $email = mb_strtolower(trim((string) ($p['email'] ?? '')));
    $anotarIp();
    $u = filter_var($email, FILTER_VALIDATE_EMAIL) ? usuarioPorEmail($email) : null;
    if ($u) {
        $codigo = bin2hex(random_bytes(32));
        consulta('DELETE FROM recuperaciones WHERE usuario = ?', [$u['id']]);
        consulta('INSERT INTO recuperaciones (hash, usuario, expira) VALUES (?, ?, ?)', [hash('sha256', $codigo), $u['id'], ahora() + 3600000]);
        enviarCorreo($u['email'], 'Recuperar tu contraseña de Europa Mítica',
            "Hola, {$u['nombre']}:\n\nHas pedido cambiar la contraseña de tu cuenta ({$u['usuario']}). Abre este enlace en la próxima hora:\n\n"
            . urlBase() . "/#recuperar=$codigo\n\nSi no has sido tú, ignora este mensaje: tu contraseña no cambia.\n");
    }
    return ['ok' => true];   // la misma respuesta con o sin cuenta
}

function restablecer(array $p): array {
    $anotar = freno('restablecer:' . ip(), 20);
    $r = consulta('SELECT usuario, expira FROM recuperaciones WHERE hash = ?', [hash('sha256', (string) ($p['codigo'] ?? ''))])->fetch();
    if (!$r || (int) $r['expira'] < ahora()) { $anotar(); throw new Fallo('codigo', 'Ese enlace ya no vale. Pide otro.'); }
    $nueva = validarPassword((string) ($p['password'] ?? ''));
    consulta('UPDATE usuarios SET hash = ?, gen = gen + 1 WHERE id = ?', [password_hash($nueva, PASSWORD_DEFAULT), $r['usuario']]);
    consulta('DELETE FROM recuperaciones WHERE usuario = ?', [$r['usuario']]);
    return ['ok' => true];
}

/* ============================================================== sagas y miembros */
function sagaPorId(string $id): ?array {
    $s = consulta('SELECT * FROM sagas WHERE id = ?', [$id])->fetch();
    return $s ?: null;
}

function rolEn(string $saga, string $uid): ?string {
    $r = consulta('SELECT rol FROM miembros WHERE saga = ? AND usuario = ?', [$saga, $uid])->fetchColumn();
    return $r === false ? null : (string) $r;
}

/* «Ver como jugador»: con «vista» (el id de un jugador de la saga, o «-»: uno cualquiera, sin personajes), un máster recibe lo
   mismo que ese jugador, y solo puede pedir estas acciones, que no cambian nada */
const ACCIONES_VISTA = ['info', 'leer', 'mios', 'miembros', 'archivo', 'historial', 'version'];
function conVista(array $p): bool { return is_string($p['vista'] ?? null) && $p['vista'] !== ''; }

/* [la saga, el rol de esta cuenta en ella, la cuenta] o falla; con «vista», el rol y la cuenta son los del jugador visto */
function acceso(array $p, ?string $rolMinimo = null): array {
    $u = sesion($p['token'] ?? '');
    $saga = sagaPorId((string) ($p['saga'] ?? ''));
    $rol = $saga ? rolEn($saga['id'], $u['id']) : null;
    if ($saga && !$rol && $u['admin']) $rol = 'master';   // el administrador entra en cualquier saga como máster
    if (!$saga || !$rol) throw new Fallo('saga', 'No tienes acceso a esa saga.');
    if (conVista($p)) {
        if ($rol !== 'master') throw new Fallo('permiso', 'Solo el máster puede ver la saga como un jugador.');
        if (!in_array($p['accion'] ?? '', ACCIONES_VISTA, true)) throw new Fallo('vista', 'Estás viendo la saga como un jugador: no se guarda nada.');
        if ($p['vista'] === '-') $u = ['id' => '-', 'usuario' => '', 'nombre' => 'Jugador', 'avatar' => null, 'admin' => 0];
        else {
            $u = rolEn($saga['id'], $p['vista']) === 'jugador' ? usuarioPorId($p['vista']) : null;
            if (!$u) throw new Fallo('vista_fuera', 'Esa cuenta ya no es jugadora de la saga.');
        }
        $rol = 'jugador';
    }
    if ($rolMinimo === 'master' && $rol !== 'master') throw new Fallo('permiso', 'Solo el máster puede hacer esto.');
    return [$saga, $rol, $u];
}

function publica(array $s): array {
    return ['id' => $s['id'], 'nombre' => $s['nombre'], 'alianza' => $s['alianza'], 'anio' => (int) $s['anio'],
        'est' => (int) $s['est'], 'aura' => (int) $s['aura'], 'archivo' => $s['archivo_rev'] ?: null];
}

function idDe(string $nombre): string {
    $b = strtr(mb_strtolower($nombre), ['á' => 'a', 'à' => 'a', 'ä' => 'a', 'â' => 'a', 'é' => 'e', 'è' => 'e', 'ë' => 'e', 'ê' => 'e',
        'í' => 'i', 'ì' => 'i', 'ï' => 'i', 'î' => 'i', 'ó' => 'o', 'ò' => 'o', 'ö' => 'o', 'ô' => 'o', 'ú' => 'u', 'ù' => 'u', 'ü' => 'u', 'û' => 'u',
        'ñ' => 'n', 'ç' => 'c']);
    $b = preg_replace('/^saga\s+(del?\s+)?/', '', $b);
    $b = trim((string) preg_replace('/[^a-z0-9]+/', '-', $b), '-');
    $b = substr($b, 0, 30) ?: 'saga';
    $id = $b; $n = 2;
    while (sagaPorId($id)) $id = $b . '-' . $n++;
    return $id;
}

/* crea la saga con su estado inicial y su primer máster; la usan «crear» y las herramientas de línea de órdenes */
function nuevaSaga(string $nombre, string $alianza, int $anio, int $est, int $aura, string $masterId, string $tribunal = '', string $vis = ''): array {
    return transaccion(function () use ($nombre, $alianza, $anio, $est, $aura, $masterId, $tribunal, $vis) {
        $id = idDe($nombre);
        consulta('INSERT INTO sagas (id, nombre, alianza, anio, est, aura, rev, invitacion, creada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$id, $nombre, $alianza, $anio, $est, $aura, (string) ahora(), nuevoCodigoInvitacion(), ahora()]);
        consulta('INSERT INTO miembros (saga, usuario, rol, desde) VALUES (?, ?, \'master\', ?)', [$id, $masterId, ahora()]);
        guardarDoc($id, 'saga/estado', json_encode(array_merge(['anio' => $anio, 'est' => $est, 'aura' => $aura], $tribunal !== '' ? ['tribunal' => $tribunal] : [], $vis !== '' ? ['visNivel' => $vis] : [], ['actualizado' => ahora()]), JSON_OUT), ahora(), $masterId);
        return sagaPorId($id);
    });
}

function crear(array $u, array $p): array {
    if (!$u['admin'] && !$u['crea_sagas']) throw new Fallo('permiso', 'Tu cuenta no puede crear sagas. Pídeselo a quien administra la web.');
    if (!puedeCrearSagas($u)) throw new Fallo('limite', 'Ya llevas ' . MAX_SAGAS . ' sagas como máster, que es el máximo por cuenta. Pásale el máster de alguna a otra persona o elimínala.');
    $nombre = trim((string) preg_replace('/\s+/', ' ', (string) ($p['nombre'] ?? '')));
    if (mb_strlen($nombre) < 3) throw new Fallo('nombre', 'Ponle un nombre a la saga.');
    $nombre = mb_substr($nombre, 0, 80);
    foreach (consulta('SELECT nombre FROM sagas')->fetchAll() as $s) if (mb_strtolower($s['nombre']) === mb_strtolower($nombre)) throw new Fallo('nombre', 'Ya hay una saga con ese nombre.');
    $alianza = mb_substr(trim((string) ($p['alianza'] ?? '')), 0, 60);
    $anio = (int) ($p['anio'] ?? 0) ?: 1220;
    $est = min(4, max(1, (int) ($p['est'] ?? 0) ?: 1));
    $tribunal = (string) ($p['tribunal'] ?? '');
    if (!in_array($tribunal, TRIBUNALES, true)) $tribunal = '';
    // how much vis the saga has («Alianzas», pág. 98): the productivity of the covenant's vis sources (js/app/saga/rules.js, VIS_PROD)
    $vis = (string) ($p['vis'] ?? '');
    if (!in_array($vis, ['poca', 'moderada', 'mucha'], true)) $vis = '';
    $saga = nuevaSaga($nombre, $alianza, $anio, $est, (int) ($p['aura'] ?? 0), $u['id'], $tribunal, $vis);
    return ['saga' => publica($saga), 'rol' => 'master', 'perfil' => perfil(usuarioPorId($u['id']))];
}

function miembros(array $saga): array {
    $l = consulta('SELECT u.id, u.usuario, u.nombre, u.avatar, m.rol FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.saga = ?', [$saga['id']])->fetchAll();
    usort($l, fn($a, $b) => [$a['rol'] === 'master' ? 0 : 1, mb_strtolower($a['nombre'])] <=> [$b['rol'] === 'master' ? 0 : 1, mb_strtolower($b['nombre'])]);
    return ['miembros' => array_map(fn($m) => ['id' => $m['id'], 'usuario' => $m['usuario'], 'nombre' => $m['nombre'], 'avatar' => $m['avatar'] ?: null, 'rol' => $m['rol']], $l)];
}

function rolValido($r): string {
    if ($r !== 'master' && $r !== 'jugador') throw new Fallo('peticion', 'El rol tiene que ser máster o jugador.');
    return $r;
}

function anadirMiembro(array $saga, array $p): array {
    $rol = rolValido($p['rol'] ?? 'jugador');
    $objetivo = usuarioPorNombre((string) ($p['usuario'] ?? ''));
    if (!$objetivo) throw new Fallo('usuario', 'No hay ninguna cuenta con ese usuario.');
    if (rolEn($saga['id'], $objetivo['id'])) throw new Fallo('usuario', 'Ya está en la saga.');
    consulta('INSERT INTO miembros (saga, usuario, rol, desde) VALUES (?, ?, ?, ?)', [$saga['id'], $objetivo['id'], $rol, ahora()]);
    return miembros($saga);
}

function numMasters(string $saga): int { return (int) consulta("SELECT COUNT(*) FROM miembros WHERE saga = ? AND rol = 'master'", [$saga])->fetchColumn(); }

function cambiarRol(array $saga, array $p): array {
    $rol = rolValido($p['rol'] ?? null);
    $o = usuarioPorNombre((string) ($p['usuario'] ?? ''));
    $actual = $o ? rolEn($saga['id'], $o['id']) : null;
    if (!$actual) throw new Fallo('usuario', 'Esa cuenta no está en la saga.');
    if ($actual === 'master' && $rol !== 'master' && numMasters($saga['id']) < 2) throw new Fallo('master', 'La saga necesita al menos un máster.');
    consulta('UPDATE miembros SET rol = ? WHERE saga = ? AND usuario = ?', [$rol, $saga['id'], $o['id']]);
    return miembros($saga);
}

/* el máster saca a cualquiera; cada uno puede salir él mismo (la saga no puede quedarse sin máster) */
function quitarMiembro(array $saga, string $rolPropio, array $u, array $p): array {
    $o = usuarioPorNombre((string) ($p['usuario'] ?? ''));
    $actual = $o ? rolEn($saga['id'], $o['id']) : null;
    if (!$actual) throw new Fallo('usuario', 'Esa cuenta no está en la saga.');
    if ($o['id'] !== $u['id'] && $rolPropio !== 'master') throw new Fallo('permiso', 'Solo el máster puede sacar a otros de la saga.');
    if ($actual === 'master' && numMasters($saga['id']) < 2) throw new Fallo('master', 'La saga necesita al menos un máster.');
    consulta('DELETE FROM miembros WHERE saga = ? AND usuario = ?', [$saga['id'], $o['id']]);
    return $o['id'] === $u['id'] ? ['ok' => true, 'perfil' => perfil($u)] : miembros($saga);
}

/* ---------- el código de invitación: quien lo tiene entra en la saga como jugador, con su propia cuenta.
   Son 8 caracteres sin los que se confunden (0, O, 1, I, L) y se enseñan como ABCD-EFGH. Solo lo ven los másteres, que
   pueden cambiarlo (el anterior deja de valer). Probar códigos a ciegas está frenado, por cuenta y por dirección. */
const INVITACION_LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function nuevoCodigoInvitacion(): string {
    do {
        $c = '';
        for ($i = 0; $i < 8; $i++) $c .= INVITACION_LETRAS[random_int(0, strlen(INVITACION_LETRAS) - 1)];
    } while (consulta('SELECT 1 FROM sagas WHERE invitacion = ?', [$c])->fetchColumn() !== false);
    return $c;
}

function invitacion(array $saga): array {
    $c = (string) ($saga['invitacion'] ?? '');
    if ($c === '') { $c = nuevoCodigoInvitacion(); consulta('UPDATE sagas SET invitacion = ? WHERE id = ?', [$c, $saga['id']]); }
    return ['codigo' => $c];
}

function nuevaInvitacion(array $saga): array {
    $c = nuevoCodigoInvitacion();
    consulta('UPDATE sagas SET invitacion = ? WHERE id = ?', [$c, $saga['id']]);
    return ['codigo' => $c];
}

/* entrar en una saga con su código: como jugador (quien ya estaba en ella se queda con su rol) */
function unirse(array $u, array $p): array {
    $anotarIp = freno('unirse:' . ip());
    $anotarCuenta = freno('unirse:' . $u['id'], 10);
    $c = (string) preg_replace('/[^A-Z0-9]/', '', strtoupper((string) ($p['codigo'] ?? '')));
    $saga = strlen($c) === 8 ? consulta('SELECT * FROM sagas WHERE invitacion = ?', [$c])->fetch() : false;
    if (!$saga) { $anotarIp(); $anotarCuenta(); throw new Fallo('invitacion', 'Ese código de invitación no vale: revisa que esté bien copiado o pide al máster el de ahora.'); }
    $rol = transaccion(function () use ($saga, $u) {
        bloquear($saga['id']);
        $r = rolEn($saga['id'], $u['id']);
        if ($r) return $r;
        consulta('INSERT INTO miembros (saga, usuario, rol, desde) VALUES (?, ?, \'jugador\', ?)', [$saga['id'], $u['id'], ahora()]);
        return 'jugador';
    });
    return ['saga' => publica($saga), 'rol' => $rol, 'perfil' => perfil(usuarioPorId($u['id']))];
}

/* el máster dice de quién es un personaje (null: de nadie): así sale en «Mis creaciones» de esa cuenta */
function asignar(array $saga, array $p): array {
    $ruta = (string) ($p['ruta'] ?? '');
    if (!str_starts_with($ruta, 'personajes/') || !preg_match(RUTA_OK, $ruta)) throw new Fallo('ruta', 'Solo se asignan personajes.');
    $uid = $o = null;
    if (!empty($p['usuario'])) {
        $o = usuarioPorNombre((string) $p['usuario']);
        if (!$o || !rolEn($saga['id'], $o['id'])) throw new Fallo('usuario', 'Esa cuenta no está en la saga.');
        $uid = $o['id'];
    }
    if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn() === false) throw new Fallo('no_encontrado', 'No existe ' . $ruta);
    // (a new version and a new revision: the pages of the saga read it again, and its new player gets it if it was hidden from them)
    transaccion(function () use ($saga, $uid, $ruta, $o) {
        bloquear($saga['id']);
        consulta('UPDATE docs SET autor = ?, actualizado = ? WHERE saga = ? AND ruta = ?', [$uid, ahora(), $saga['id'], $ruta]);
        if ($uid !== null) destapaGrog($saga['id'], $ruta, (string) ($o['nombre'] ?? ''));   // (a grog waiting to be chosen: given by the master, it is chosen)
        subirRev($saga['id']);
    });
    return ['ok' => true];
}

/* los grogs que la alianza genera (js/app/saga/grogselegir.js): con «porElegir» y sin publicar, su ficha no la recibe ningún jugador,
   que solo sabe quiénes son (grogsPorElegir), hasta que uno elige el suyo para jugarlo (elegirGrog) o el máster se lo asigna */
function porElegir(?string $json): bool {
    $d = json_decode((string) $json);
    return $d instanceof stdClass && ($d->porElegir ?? null) === true && ($d->publicado ?? null) === false;
}
/* ya tiene quien lo lleve: se publica, con el nombre de su jugador. false si no estaba por elegir */
function destapaGrog(string $saga, string $ruta, string $jugador): bool {
    $j = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
    if ($j === false || !porElegir($j)) return false;
    $d = json_decode($j);
    unset($d->porElegir);
    $d->publicado = true;
    $d->jugador = $jugador;
    guardarDoc($saga, $ruta, json_encode($d, JSON_OUT), ahora());
    return true;
}
/* de cada uno, solo con lo que se elige: el nombre, el papel, el género y el año en que nació; por nombre */
function grogsPorElegir(string $saga): array {
    $l = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'personajes/%' AND datos LIKE ?", [$saga, '%"porElegir":true%']) as $f) {
        if (!porElegir($f['datos'])) continue;
        $d = json_decode($f['datos']);
        $l[] = ['id' => substr($f['ruta'], 11), 'n' => (string) ($d->nombre ?? ''), 'papel' => (string) ($d->concepto ?? ''), 'genero' => (string) ($d->genero ?? ''), 'nacimiento' => $d->nacimiento ?? null];
    }
    usort($l, fn($a, $b) => strcmp($a['n'], $b['n']));
    return $l;
}
/* un jugador elige uno para jugarlo: desde ahora es suyo y lo ve toda la saga; si dos lo quieren a la vez, es del primero */
function elegirGrog(array $saga, array $u, array $p): array {
    $id = (string) ($p['id'] ?? '');
    $ruta = 'personajes/' . $id;
    if ($id === '' || !preg_match(RUTA_OK, $ruta)) throw new Fallo('ruta', 'Ese grog no es válido.');
    return transaccion(function () use ($saga, $u, $ruta) {
        bloquear($saga['id']);
        if (!destapaGrog($saga['id'], $ruta, (string) $u['nombre'])) throw new Fallo('elegido', 'Ese grog ya no está por elegir: puede que otro jugador lo acabe de elegir.');
        consulta('UPDATE docs SET autor = ? WHERE saga = ? AND ruta = ?', [$u['id'], $saga['id'], $ruta]);
        return ['ok' => true, 'rev' => subirRev($saga['id'])];
    });
}

/* quién es el autor de cada personaje de la saga: {ruta: usuario} */
function autores(array $saga): array {
    $o = new stdClass();
    foreach (consulta("SELECT d.ruta, u.usuario FROM docs d JOIN usuarios u ON u.id = d.autor WHERE d.saga = ? AND d.ruta LIKE 'personajes/%'", [$saga['id']]) as $f) $o->{$f['ruta']} = $f['usuario'];
    return ['autores' => $o];
}

/* lo que ha creado esta cuenta en todas sus sagas: los documentos suyos, tal cual (la web los reparte en secciones) */
function contenido(array $u): Crudo {
    $trozos = [];
    $st = consulta("SELECT d.saga, s.nombre, d.ruta, d.actualizado, d.datos FROM docs d JOIN sagas s ON s.id = d.saga JOIN miembros m ON m.saga = d.saga AND m.usuario = d.autor
        WHERE d.autor = ? AND d.ruta NOT LIKE 'retratos/%' AND d.ruta <> 'saga/estado'
        AND d.ruta NOT LIKE 'tiradas/%' AND d.ruta NOT LIKE 'mesa/%' AND d.ruta NOT LIKE 'sesiones/%' AND d.ruta NOT LIKE 'asistencia/%' ORDER BY d.actualizado DESC", [$u['id']]);
    foreach ($st as $f) {
        $trozos[] = '{"saga":' . json_encode($f['saga']) . ',"sagaNombre":' . json_encode($f['nombre'], JSON_OUT) . ',"ruta":' . json_encode($f['ruta'], JSON_OUT)
            . ',"actualizado":' . (int) $f['actualizado'] . ',"datos":' . $f['datos'] . '}';
    }
    return new Crudo('{"items":[' . implode(',', $trozos) . ']}');
}

/* ============================================================== documentos de las sagas */
/* el autor es quien lo creó y no cambia al editarlo; ($autor solo cuenta si el documento es nuevo) */
/* images are not sent with the rest: the page gets {k: signature} and asks for each one (imagen.php) only when it shows it */
const SQL_DATOS = "CASE WHEN ruta LIKE 'retratos/%' THEN '' ELSE datos END AS datos";
function firmaImagen(string $saga, string $ruta): string {
    static $sec = null;
    if ($sec === null) $sec = secreto();
    return substr(b64u(hash_hmac('sha256', 'img|' . $saga . '|' . $ruta, $sec, true)), 0, 24);
}
function trozoDoc(string $saga, array $f): string {
    $d = str_starts_with($f['ruta'], 'retratos/') ? json_encode(['k' => firmaImagen($saga, $f['ruta'])]) : $f['datos'];
    return json_encode($f['ruta'], JSON_OUT) . ':' . $d;
}

function guardarDoc(string $saga, string $ruta, string $json, int $t, ?string $autor = null): void {
    if (strlen($json) > MAX_DOC) throw new Fallo('grande', 'Ese documento es demasiado grande para guardarlo.');
    if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn() !== false) {
        consulta('UPDATE docs SET actualizado = ?, datos = ? WHERE saga = ? AND ruta = ?', [$t, $json, $saga, $ruta]);
    } else {
        consulta('INSERT INTO docs (saga, ruta, actualizado, autor, datos) VALUES (?, ?, ?, ?, ?)', [$saga, $ruta, $t, $autor, $json]);
    }
}

/* sube la revisión de la saga: los navegadores la comparan para saber si hay algo nuevo */
function subirRev(string $id): string {
    $v = (string) max(ahora(), (int) consulta('SELECT rev FROM sagas WHERE id = ?', [$id])->fetchColumn() + 1);
    consulta('UPDATE sagas SET rev = ? WHERE id = ?', [$v, $id]);
    return $v;
}

/* bloquea la fila de la saga hasta el final de la transacción (en SQLite ya lo hace BEGIN IMMEDIATE) */
function bloquear(string $id): void {
    if (driver() === 'mysql') consulta('SELECT id FROM sagas WHERE id = ? FOR UPDATE', [$id]);
}

/* leer: si el navegador ya tiene esta revisión, no se manda nada; si no, los documentos cambiados desde «desde» y la lista de rutas */
/* the characters not yet published ("publicado":false) that a player may not see: everyone's but their own, and the grogs still to be chosen, whoever made them.
   {id: true}; the master (and an administrator) sees them all */
function ocultosPara(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    // (LIKE only narrows it down: «publicado»:false is looked for at the top of the document, not in a note that happens to say it)
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta LIKE 'personajes/%' AND datos LIKE ?", [$saga, '%"publicado":false%']) as $f) {
        if ($f['autor'] === $uid && !porElegir($f['datos'])) continue;
        $d = json_decode((string) $f['datos']);
        if ($d instanceof stdClass && ($d->publicado ?? null) === false) $o[substr($f['ruta'], 11)] = true;
    }
    return $o;
}
/* whether a document belongs to a hidden character: its sheet or one of its seasons (avance/{pj}--{año}-{estación}) */
function deOculto(string $ruta, array $ocultos): bool {
    if (!$ocultos) return false;
    if (str_starts_with($ruta, 'personajes/')) return isset($ocultos[substr($ruta, 11)]);
    if (str_starts_with($ruta, 'espias/')) return isset($ocultos[substr($ruta, 7)]);
    if (str_starts_with($ruta, 'avance/') && ($i = strrpos($ruta, '--')) !== false) return isset($ocultos[substr($ruta, 7, $i - 7)]);
    return false;
}

/* las partidas (partidas/{id}, la galería de la sesión): de quien las prepara (autor) y de los másteres a los que les da
   permiso (ver: [usuario…]). Nadie más las recibe, tampoco los jugadores: ven lo que el máster pone en la galería (saga/estado).
   {ruta: true} de las que esta cuenta no ve */
function partidaVer(?string $json): array {
    $d = json_decode((string) $json);
    return isset($d->ver) && is_array($d->ver) ? array_values(array_map('strval', $d->ver)) : [];
}
function partidasOcultas(string $saga, string $rol, string $uid): array {
    $usuario = $rol === 'master' ? (string) ((usuarioPorId($uid) ?? [])['usuario'] ?? '') : '';
    $o = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta LIKE 'partidas/%'", [$saga]) as $f) {
        if ($rol === 'master' && ($f['autor'] === $uid || ($usuario !== '' && in_array($usuario, partidaVer($f['datos']), true)))) continue;
        $o[$f['ruta']] = true;
    }
    return $o;
}

/* los secretos del máster (secretos/{id}, como la Traba Desconocida de la alianza): solo los ven los másteres y el jugador
   al que van (para: su usuario). {ruta: true} de los que esta cuenta no ve */
function secretoPara(?string $json): string {
    $d = json_decode((string) $json);
    return isset($d->para) && is_string($d->para) ? $d->para : '';
}
function secretosOcultos(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $usuario = (string) ((usuarioPorId($uid) ?? [])['usuario'] ?? '');
    $o = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'secretos/%'", [$saga]) as $f)
        if ($usuario === '' || secretoPara($f['datos']) !== $usuario) $o[$f['ruta']] = true;
    return $o;
}

/* los lugares de la saga (lugares/{id}): los que los másteres guardan de sus partidas para volver a usarlos. Solo los ven los
   másteres: los jugadores ven lo que se les muestra en la galería */
function lugaresOcultos(string $saga, string $rol): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta FROM docs WHERE saga = ? AND ruta LIKE 'lugares/%'", [$saga]) as $f) $o[$f['ruta']] = true;
    return $o;
}

/* los votos secretos de las reuniones del concilio (votos/, con secreto): solo los ven los másteres y quien los emitió */
function votosOcultos(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta LIKE 'votos/%'", [$saga]) as $f) {
        $d = json_decode((string) $f['datos']);
        if ($d && !empty($d->secreto) && $f['autor'] !== $uid) $o[$f['ruta']] = true;
    }
    return $o;
}

/* un jugador vota en una reunión del concilio (votos/{reunión}--{propuesta}--{miembro}) solo por un miembro de la alianza que
   puede votar (ni censurado, ni expulsado, ni Invitado Protegido) y que lleva su cuenta, o que le ha delegado su sigil en esa
   reunión; y solo mientras la reunión y la propuesta están abiertas */
function votoPermitido(array $saga, array $u, string $ruta): array {
    if (!preg_match('#^votos/([A-Za-z0-9_.\-]+)--([A-Za-z0-9_.\-]+)--([A-Za-z0-9_.\-]+)$#', $ruta, $m)) throw new Fallo('ruta', 'Ese voto no es válido.');
    [, $acta, $prop, $mid] = $m;
    $a = json_decode((string) consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], 'concilio/' . $acta])->fetchColumn());
    if (!$a || empty($a->abierta)) throw new Fallo('permiso', 'Esa reunión del concilio no está abierta.');
    $abierta = false;
    foreach (($a->props ?? []) as $pr) if (($pr->id ?? '') === $prop && ($pr->estado ?? 'abierta') === 'abierta') $abierta = true;
    if (!$abierta) throw new Fallo('permiso', 'Esa propuesta ya no se vota.');
    $e = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$saga['id']])->fetchColumn());
    $ms = [];
    foreach (($e->ficha->gob->miembros ?? []) as $x) if (isset($x->id)) $ms[(string) $x->id] = $x;
    $vota = fn($x) => $x && empty($x->expulsado) && empty($x->censura) && in_array($x->estado ?? 'pleno', ['pleno', 'prueba'], true);
    $yo = (string) $u['usuario'];
    $suyo = fn($x) => $x && $yo !== '' && (string) ($x->cuenta ?? '') === $yo;
    $x = $ms[$mid] ?? null;
    if (!$vota($x)) throw new Fallo('permiso', 'Ese miembro no puede votar.');
    $del = isset($a->delega->$mid) ? ($ms[(string) $a->delega->$mid] ?? null) : null;
    if (!$suyo($x) && !$suyo($del)) throw new Fallo('permiso', 'Solo votas por los miembros que llevas o que te han delegado su sigil.');
    return [$acta, $prop, $mid];
}

/* lo que un mago guarda en secreto (uso: 'secreto'; js/app/saga/actividades.js): un objeto o una Conexión Arcana de la armería
   (armeria/{id}, con pj: su mago) y la estación en que lo hizo (avance/{id}.obj o .ca). Solo lo ven su jugador y los másteres */
function esSecretoAjeno(string $saga, string $uid, ?string $json): bool {
    $d = json_decode((string) $json);
    if (!($d instanceof stdClass) || ($d->uso ?? '') !== 'secreto') return false;
    $f = isset($d->pj) && is_string($d->pj) ? personajeDe($saga, $d->pj) : null;
    return !$f || $f['autor'] !== $uid;
}
function armeriaOculta(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'armeria/%' AND datos LIKE ?", [$saga, '%secreto%'])->fetchAll() as $f)
        if (esSecretoAjeno($saga, $uid, $f['datos'])) $o[$f['ruta']] = true;
    return $o;
}
/* las estaciones que los demás reciben sin decir qué se hizo: las del secreto y las otras del mismo objeto (obj.proyecto). {ruta: true} */
function estacionesReservadas(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'avance/%' AND datos LIKE ?", [$saga, '%secreto%'])->fetchAll() as $f) {
        $d = json_decode((string) $f['datos']);
        if (!($d instanceof stdClass) || (($d->obj->uso ?? '') !== 'secreto' && ($d->ca->uso ?? '') !== 'secreto')) continue;
        $pj = substr($f['ruta'], 7, (int) strrpos($f['ruta'], '--') - 7);
        if ((personajeDe($saga, $pj)['autor'] ?? null) === $uid) continue;
        $o[$f['ruta']] = true;
        $proy = ($d->obj->uso ?? '') === 'secreto' ? (string) ($d->obj->proyecto ?? '') : '';
        if ($proy === '') continue;
        foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'avance/%' AND datos LIKE ?", [$saga, '%' . $proy . '%'])->fetchAll() as $g)
            if (str_starts_with($g['ruta'], 'avance/' . $pj . '--') && (json_decode((string) $g['datos'])->obj->proyecto ?? '') === $proy) $o[$g['ruta']] = true;
    }
    return $o;
}
function sinSecreto(string $json): string {
    $d = json_decode($json);
    unset($d->obj, $d->ca, $d->nota);
    $d->actividad = 'Trabajo de laboratorio reservado';
    $d->reservado = true;
    return json_encode($d, JSON_OUT);
}

/* las tiradas ocultas («oculta») solo las reciben los másteres y quien las hizo. {ruta: true} */
function tiradasOcultas(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta >= 'tiradas/' AND ruta < 'tiradas0' AND datos LIKE ?", [$saga, '%"oculta":true%']) as $f)
        if ($f['autor'] !== $uid && (json_decode((string) $f['datos'])->oculta ?? false) === true) $o[$f['ruta']] = true;
    return $o;
}
/* las notas ocultas («oculta») solo las reciben los másteres y quien las escribió. {ruta: true} */
function notasOcultas(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta >= 'pnotas/' AND ruta < 'pnotas0' AND datos LIKE ?", [$saga, '%"oculta":true%']) as $f) {
        $d = json_decode((string) $f['datos']);
        if (($d->oculta ?? false) === true && $f['autor'] !== $uid && ($d->autor ?? null) !== $uid) $o[$f['ruta']] = true;
    }
    return $o;
}
/* las redes de espías (espias/{personaje}, js/app/saga/espias.js) solo las reciben los másteres y el jugador de ese personaje. {ruta: true} */
function espiasOcultas(string $saga, string $rol, string $uid): array {
    if ($rol === 'master') return [];
    $o = [];
    foreach (consulta("SELECT ruta FROM docs WHERE saga = ? AND ruta LIKE 'espias/%'", [$saga])->fetchAll() as $f)
        if ((personajeDe($saga, substr($f['ruta'], 7))['autor'] ?? null) !== $uid) $o[$f['ruta']] = true;
    return $o;
}
/* un jugador no toca lo que pone el máster en un intento (ef, cent, tarea, res); con la respuesta o la dificultad puestas, solo si es
   público y su nota; y no quita un intento ya respondido. $actual: lo guardado (false si es nuevo); $datos: cómo lo deja */
function intentosPorK($lista): array {
    $o = [];
    foreach (is_array($lista) ? $lista : [] as $x)
        if ($x instanceof stdClass && is_scalar($x->k ?? null) && (string) $x->k !== '' && !isset($o['k' . $x->k])) $o['k' . $x->k] = $x;
    return $o;
}
function espiasIntactas($actual, stdClass $datos): stdClass {
    $antes = intentosPorK($actual === false ? [] : (json_decode((string) $actual)->intentos ?? []));
    $datos->agentes = array_values(array_filter(is_array($datos->agentes ?? null) ? $datos->agentes : [], fn($x) => $x instanceof stdClass));
    $del = ['ef', 'cent', 'tarea', 'res'];
    $o = [];
    foreach (intentosPorK($datos->intentos ?? []) as $k => $n) {
        $a = $antes[$k] ?? null;
        if ($a && (isset($a->res) || isset($a->ef))) {
            $x = clone $a;
            foreach (['pub', 'nota'] as $c) if (property_exists($n, $c)) $x->$c = $n->$c;
        } else {
            $x = clone $n;
            foreach ($del as $c) unset($x->$c);
            if ($a) foreach ($del as $c) if (property_exists($a, $c)) $x->$c = $a->$c;
        }
        $o[$k] = $x;
    }
    foreach ($antes as $k => $a) if (isset($a->res) && !isset($o[$k])) $o[$k] = $a;
    $datos->intentos = array_values($o);
    return $datos;
}
/* las alianzas donde cambia lo que se ve por una red de espías: [id: true] */
function espiasAbre($json): array {
    $o = [];
    foreach (intentosPorK(json_decode((string) $json)->intentos ?? []) as $i)
        if (($i->res ?? '') === 'si' && is_string($i->al ?? null) && is_string($i->parte ?? null)) $o[$i->al . '|' . $i->parte . '|' . (empty($i->pub) ? 0 : 1)] = $i->al;
    return $o;
}
/* a session of the calendar reaches the players without its game (par), which is the master's */
function sinPartida(string $json): string {
    $d = json_decode($json);
    if (!($d instanceof stdClass)) return $json;
    unset($d->par);
    return json_encode($d, JSON_OUT);
}

/* ---------- the other covenants (alianzas/{id}): a player only gets the basics and what the master has revealed (.ver = { key: true }).
   What the keys are: js/app/saga/visitas.js (VISION). Their Build Points are never sent. A player's write of one of these documents is made
   over what they see and put back together with what they do not (juntaVelada) */
const VISION = ['ficha', 'ventajas', 'trabas', 'tierras', 'habitantes', 'aura', 'sob', 'tesoreria', 'gobierno', 'biblioteca'];
/* what is needed of the account, once per request: its characters, the laboratories' owners and the characters that are not PNJ */
function ctxVela(string $saga, string $uid): array {
    $c = ['suyos' => [], 'labs' => [], 'pj' => [], 'esp' => []];
    $hay = $redes = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND (ruta LIKE 'personajes/%' OR ruta LIKE 'laboratorios/%' OR ruta LIKE 'espias/%')", [$saga]) as $f) {
        $d = json_decode((string) $f['datos']);
        if (!($d instanceof stdClass)) continue;
        [$col, $id] = explode('/', $f['ruta'], 2);
        if ($col === 'laboratorios') { $c['labs'][$id] = (string) ($d->dueno ?? ''); continue; }
        if ($col === 'espias') { $redes[$id] = $d; continue; }
        if (($d->publicado ?? null) !== false || $f['autor'] === $uid) $hay[$id] = true;
        if (empty($d->pnj)) $c['pj'][$id] = true;
        if ($f['autor'] === $uid) $c['suyos'][$id] = ['nombre' => trim((string) ($d->nombre ?? ''))];
    }
    // (what has been found out by spying: by their own characters, and what others have made public)
    foreach ($redes as $pj => $d) {
        if (!isset($hay[$pj])) continue;
        foreach (intentosPorK($d->intentos ?? []) as $i)
            if (($i->res ?? '') === 'si' && (isset($c['suyos'][$pj]) || !empty($i->pub)) && is_string($i->al ?? null) && is_string($i->parte ?? null)) $c['esp'][$i->al][$i->parte] = true;
    }
    return $c;
}
/* the keys this account sees: all of them if one of its characters is in its «Habitantes» (not by the place
   written in the sheet: its player writes it) */
function alianzaVe(stdClass $doc, array $suyos, array $espiado = []): array {
    foreach ((array) ($doc->ficha->hab->personas ?? []) as $p)
        if (isset($p->pj) && is_string($p->pj) && isset($suyos[$p->pj])) return VISION;
    $ve = [];
    foreach (VISION as $k) {
        $si = !empty($doc->ver->$k) || isset($espiado[$k]) || (($k === 'ventajas' || $k === 'trabas') && !empty($doc->ver->vt));   // (vt: the old single part)
        if ($k === 'biblioteca') foreach (array_keys($suyos) as $pj) $si = $si || !empty($doc->inter->$pj->bib);
        if ($si) $ve[] = $k;
    }
    return $ve;
}
/* the part («ventajas» or «trabas»; the free choices go with the first) of a Boon or Hook, as tipoDe in js/app/saga/alianza.js: its own
   kind, else the one of the book's catalogue; the Unknown Hook is a Hook. null if it cannot be told (then it is only sent with both) */
function parteVT($p, bool $catalogo = true): ?string {
    static $cat = null;
    if (!($p instanceof stdClass)) return null;
    if (!empty($p->oculta) || !empty($p->desc)) return 'trabas';
    $t = $p->tipo ?? null;
    if (!$t && $catalogo && is_string($p->id ?? null)) {
        if ($cat === null) {
            $cat = [];
            foreach (json_decode((string) @file_get_contents(__DIR__ . '/../data/alianza.json'))->vt ?? [] as $e) $cat[$e->id] = $e->tipo;
        }
        $t = $cat[$p->id] ?? null;
    }
    return $t === 'Traba' ? 'trabas' : ($t === 'Ventaja' || $t === 'Gratuita' ? 'ventajas' : null);
}
function copiaCampos(stdClass $de, stdClass $a, array $campos): void {
    foreach ($campos as $k) if (property_exists($de, $k)) $a->$k = $de->$k;
}
/* the copy this account gets, by white list (what is not here is not sent), with the keys seen in «ve» */
function velaAlianza(stdClass $doc, array $ctx, string $id): stdClass {
    $suyos = $ctx['suyos'];
    $ve = alianzaVe($doc, $suyos, $ctx['esp'][$id] ?? []);
    $si = array_fill_keys($ve, true);
    $o = new stdClass();
    copiaCampos($doc, $o, ['n', 'tribunal', 'relacion', 'estadoAl', 'ruinas', 'inter', 'comercio', 'deAl', 'actualizado', 'por', 'creado']);
    if (isset($si['ficha'])) copiaCampos($doc, $o, ['porque', 'etiquetas', 'fundada', 'estacion', 'notas']);
    if (isset($si['habitantes'])) copiaCampos($doc, $o, ['magi', 'nmagi']);
    if (isset($si['biblioteca'])) copiaCampos($doc, $o, ['biblioteca']);
    $f = ($doc->ficha ?? null) instanceof stdClass ? $doc->ficha : null;
    $rec = ($doc->rec ?? null) instanceof stdClass ? $doc->rec : null;
    // (what the rules need for a visitor, or for who has a laboratory there)
    $filas = array_merge((array) ($rec->pc ?? []), (array) ($f->pc ?? []));
    $vis = false;
    foreach (array_keys($suyos) as $pj) $vis = $vis || !empty($doc->inter->$pj->visita) || !empty($doc->inter->$pj->lab);
    foreach ($filas as $r) {
        $ref = is_array($r) ? (string) ($r[3] ?? '') : '';
        if (str_starts_with($ref, 'lab:') && isset($suyos[$ctx['labs'][substr($ref, 4)] ?? ''])) $vis = true;
    }
    if (isset($si['aura']) || $vis) copiaCampos($doc, $o, ['aura']);
    if ($f) {
        $g = new stdClass();
        copiaCampos($f, $g, ['v']);
        if (isset($si['ficha'])) copiaCampos($f, $g, ['lugar', 'coords', 'mapa', 'fundada', 'estacion', 'notas', 'reputaciones', 'cal']);
        if (isset($si['ventajas']) || isset($si['trabas'])) {
            $todo = isset($si['ventajas']) && isset($si['trabas']);
            // (what mixes both kinds and cannot be split, only with both)
            copiaCampos($f, $g, $todo ? ['vt', 'vtHist', 'enJuego', 'tiempo'] : ['vt', 'vtHist']);
            if (!$todo) {
                if (is_array($g->vt ?? null)) $g->vt = array_values(array_filter($g->vt, fn($p) => isset($si[(string) parteVT($p)])));
                if (is_array($g->vtHist ?? null)) $g->vtHist = array_values(array_filter($g->vtHist, fn($p) => isset($si[(string) parteVT($p, false)])));
            }
            if (is_array($g->vt ?? null)) $g->vt = array_map(fn($p) => $p instanceof stdClass && !empty($p->desc) ? (object) ['oculta' => true] : $p, $g->vt);
        }
        if (isset($si['tierras'])) copiaCampos($f, $g, ['tierras']);
        if (isset($si['habitantes'])) copiaCampos($f, $g, ['hab']);
        elseif (is_array($f->hab->personas ?? null)) {
            $L = [];
            foreach ($f->hab->personas as $p) if (isset($p->pj) && is_string($p->pj) && isset($ctx['pj'][$p->pj])) {
                $x = new stdClass(); copiaCampos($p, $x, ['g', 'n', 'pj']); $L[] = $x;
            }
            $g->hab = (object) ['personas' => $L];
        }
        if (isset($si['aura']) || $vis) copiaCampos($f, $g, ['aura']);
        if (isset($si['sob']) || $vis) copiaCampos($f, $g, ['aegis', 'visres']);
        if (isset($si['sob'])) copiaCampos($f, $g, ['perm']);
        if (isset($si['gobierno'])) copiaCampos($f, $g, ['gob']);
        if (($f->fin ?? null) instanceof stdClass) {
            $fin = new stdClass();
            if (isset($si['tesoreria'])) foreach ((array) $f->fin as $k => $v) if (!in_array($k, ['labs', 'visf', 'visNivel'], true)) $fin->$k = $v;
            if (isset($si['tierras'])) copiaCampos($f->fin, $fin, ['labs']);
            if (isset($si['sob'])) copiaCampos($f->fin, $fin, ['visf', 'visNivel']);
            if ((array) $fin) $g->fin = $fin;
        }
        if (isset($si['tesoreria'])) copiaCampos($f, $g, ['tes']);
        elseif ($vis && is_array($f->tes->hist ?? null)) {
            // (what their own characters have spent there)
            $L = array_values(array_filter($f->tes->hist, function ($t) use ($suyos) {
                foreach ($suyos as $x) if ($x['nombre'] !== '' && str_contains((string) ($t->n ?? ''), '(' . $x['nombre'] . ')')) return true;
                return false;
            }));
            $g->tes = (object) ['hist' => $L];
        }
        if (($f->imgs ?? null) instanceof stdClass) {
            if (isset($si['tierras']) || isset($si['sob']) || isset($si['tesoreria']) || isset($si['biblioteca'])) $g->imgs = $f->imgs;
            elseif (isset($f->imgs->alianza)) $g->imgs = (object) ['alianza' => $f->imgs->alianza];
        }
        $o->ficha = $g;
    }
    if ($rec) {
        $r = new stdClass();
        if (is_array($rec->pc ?? null)) {
            $r->pc = [];
            foreach ($rec->pc as $fila) {
                if (!is_array($fila)) continue;
                $cat = trim((string) ($fila[0] ?? ''));
                $k = match ($cat) { 'Biblioteca', 'Textos de laboratorio' => 'biblioteca', 'Vis', 'Objetos encantados' => 'sob', 'Especialistas', 'Personal' => 'habitantes', default => 'tesoreria' };
                if (!isset($si[$k]) && !preg_match('/^(sin)?lab:/', (string) ($fila[3] ?? ''))) continue;
                if (count($fila) > 2) $fila[2] = '';
                $r->pc[] = $fila;
            }
        }
        foreach (['libros' => 'biblioteca', 'textos' => 'biblioteca', 'objetos' => 'sob'] as $c => $k) {
            if (!is_array($rec->$c ?? null)) continue;
            // (and what their characters did there serving it: servicio.js)
            $r->$c = isset($si[$k]) ? $rec->$c : array_values(array_filter($rec->$c, function ($x) use ($suyos) {
                foreach (array_keys($suyos) as $pj) if (str_starts_with((string) ($x->k ?? ''), 'serv-' . $pj . '-')) return true;
                return false;
            }));
        }
        $o->rec = $r;
    }
    $o->ve = $ve;
    return $o;
}
/* a player's write over a covenant, three ways: $real (stored), $base (what they were sent) and $nuevo (what they make of it).
   What they do not see stays as it is; of what they see, their changes */
function juntaVelada($real, $base, $nuevo, string $clave = '') {
    if (mismoDato($nuevo, $base)) return $real;
    if ($base !== null && mismoDato($base, $real)) return $nuevo;
    if ($real instanceof stdClass && $nuevo instanceof stdClass) {
        $b = $base instanceof stdClass ? $base : new stdClass();
        $o = new stdClass();
        foreach ((array) $real as $k => $r) {
            $k = (string) $k;
            $hay = property_exists($nuevo, $k);
            if (!property_exists($b, $k)) $o->$k = $hay && (($r instanceof stdClass && $nuevo->$k instanceof stdClass) || (is_array($r) && is_array($nuevo->$k))) ? juntaVelada($r, null, $nuevo->$k, $k) : $r;
            elseif ($hay) $o->$k = juntaVelada($r, $b->$k, $nuevo->$k, $k);
        }
        foreach ((array) $nuevo as $k => $n) if (!property_exists($real, (string) $k)) $o->{(string) $k} = $n;
        return $o;
    }
    if (is_array($real) && is_array($nuevo)) return juntaLista($real, is_array($base) ? $base : null, $nuevo, $clave);
    return $base === null && $real !== null ? $real : $nuevo;
}
/* what an element of a list is known by: a row of Build Points by its link (or category and text), anything else by k, id or pj */
function quienEs($x, string $clave): string {
    if ($clave === 'pc' && is_array($x)) return ($x[3] ?? '') !== '' ? 'r' . $x[3] : 'f' . json_encode([$x[0] ?? '', $x[1] ?? '']);
    if ($x instanceof stdClass) foreach (['k', 'id', 'pj'] as $k) if (isset($x->$k) && is_scalar($x->$k) && (string) $x->$k !== '') return $k . $x->$k;
    return 'j' . json_encode(comparable($x));
}
function juntaLista(array $real, ?array $base, array $nuevo, string $clave): array {
    // (a plain list of figures or words is not merged element by element)
    if (!array_filter(array_merge($real, $nuevo, $base ?? []), fn($x) => is_array($x) || is_object($x))) return $base === null ? $real : $nuevo;
    $B = $N = [];
    foreach ($base ?? [] as $x) $B[quienEs($x, $clave)][] = $x;
    foreach ($nuevo as $x) $N[quienEs($x, $clave)][] = $x;
    $quedan = array_map('count', $B);
    $o = [];
    foreach ($real as $r) {
        $id = quienEs($r, $clave);
        if (empty($B[$id])) { $o[] = $r; continue; }   // (not sent: stays)
        $b = array_shift($B[$id]);
        if (empty($N[$id])) continue;                   // (seen and taken out)
        $n = array_shift($N[$id]);
        if ($clave === 'pc' && is_array($r) && is_array($n)) {
            if (!mismoDato($n, $b)) { if (count($r) > 2) $n[2] = $r[2]; $r = $n; }
        } else $r = juntaVelada($r, $b, $n);
        $o[] = $r;
    }
    foreach ($nuevo as $n) {
        $id = quienEs($n, $clave);
        if (($quedan[$id] ?? 0) > 0) { $quedan[$id]--; continue; }
        if ($base !== null || $clave === 'pc' || $n instanceof stdClass) $o[] = $n;
    }
    return $o;
}
/* a player's write of a covenant: $datos (the whole document, or the fields of an update) over the stored one ($actual, false if new) */
function alianzaDeJugador($actual, string $que, stdClass $datos, array $ctx, string $id): stdClass {
    unset($datos->ve);
    if ($actual === false) { unset($datos->ver); return $datos; }
    $real = json_decode((string) $actual);
    $base = velaAlianza($real, $ctx, $id);
    unset($base->ve);
    if ($que === 'update') {
        $nuevo = clone $base;
        foreach ($datos as $k => $v) $nuevo->$k = $v;
    } else $nuevo = $datos;
    $o = juntaVelada($real, $base, $nuevo);
    if ($o === $real) $o = clone $real;
    // (the master's: what is revealed, their notes and who visits)
    foreach (['ver', 'notasM', 'inter'] as $k) { unset($o->$k); if (property_exists($real, $k)) $o->$k = $real->$k; }
    unset($o->ve);
    return $o;
}
/* the documents a player gets, without what is not theirs */
function datosDeJugador(string $ruta, string $json, string $saga, string $uid, ?array &$ctx): string {
    if (str_starts_with($ruta, 'sesiones/')) return sinPartida($json);
    if (str_starts_with($ruta, 'alianzas/')) {
        $d = json_decode($json);
        if (!($d instanceof stdClass)) return '{}';
        $ctx ??= ctxVela($saga, $uid);
        return json_encode(velaAlianza($d, $ctx, substr($ruta, 9)), JSON_OUT);
    }
    if ($ruta === 'saga/estado') {
        $d = json_decode($json);
        if (!(($d->principal ?? null) instanceof stdClass)) return $json;
        unset($d->principal->doc->notasM, $d->principal->doc->ver, $d->principal->rec->nivel, $d->principal->rec->poder);
        return json_encode($d, JSON_OUT);
    }
    return $json;
}

function leer(array $saga, array $p, string $rol = 'master', string $uid = ''): Crudo {
    $rev = $saga['rev'];
    if (!empty($p['rev']) && (string) $p['rev'] === $rev) return new Crudo(json_encode(['rev' => $rev, 'igual' => true]));
    $t = ahora();
    $desde = (int) ($p['desde'] ?? 0);
    $ocultos = ocultosPara($saga['id'], $rol, $uid);
    $ocultas = partidasOcultas($saga['id'], $rol, $uid) + secretosOcultos($saga['id'], $rol, $uid) + votosOcultos($saga['id'], $rol, $uid) + lugaresOcultos($saga['id'], $rol) + armeriaOculta($saga['id'], $rol, $uid) + tiradasOcultas($saga['id'], $rol, $uid) + notasOcultas($saga['id'], $rol, $uid) + espiasOcultas($saga['id'], $rol, $uid);
    $reservadas = estacionesReservadas($saga['id'], $rol, $uid);
    $vela = null;   // (ctxVela, when the first covenant comes)
    $trozos = [];
    $rutas = null;
    // (the versions the page already has of what was saved lately: those documents are not sent again)
    $ya = isset($p['ya']) && is_object($p['ya']) ? (array) $p['ya'] : [];
    // only these documents (the page found it may now see them: a character just published, with its older seasons)
    if (isset($p['solo']) && is_array($p['solo'])) {
        $solo = array_slice(array_values(array_filter(array_map('strval', $p['solo']), fn($r) => preg_match(RUTA_OK, $r))), 0, 500);
        $ts = [];
        if ($solo) {
            $st = consulta('SELECT ruta, ' . SQL_DATOS . ', actualizado FROM docs WHERE saga = ? AND ruta IN (' . implode(',', array_fill(0, count($solo), '?')) . ')', array_merge([$saga['id']], $solo));
            foreach ($st as $f) if (!deOculto($f['ruta'], $ocultos) && !isset($ocultas[$f['ruta']])) { if (isset($reservadas[$f['ruta']])) $f['datos'] = sinSecreto($f['datos']); if ($rol !== 'master') $f['datos'] = datosDeJugador($f['ruta'], $f['datos'], $saga['id'], $uid, $vela); $trozos[] = trozoDoc($saga['id'], $f); $ts[$f['ruta']] = (int) $f['actualizado']; }
        }
        return new Crudo('{"docs":{' . implode(',', $trozos) . '},"ts":' . ($ts ? json_encode($ts, JSON_OUT) : '{}') . '}');
    }
    if ($desde) {
        $rutas = array_values(array_filter(array_column(consulta('SELECT ruta FROM docs WHERE saga = ?', [$saga['id']])->fetchAll(), 'ruta'), fn($r) => !deOculto($r, $ocultos) && !isset($ocultas[$r])));
        // (a character, a laboratory or a spy network changed can change what a player sees of the covenants, without touching them: they go again)
        $otras = $rol !== 'master' && consulta("SELECT 1 FROM docs WHERE saga = ? AND actualizado >= ? AND (ruta LIKE 'personajes/%' OR ruta LIKE 'laboratorios/%' OR ruta LIKE 'espias/%') LIMIT 1", [$saga['id'], $desde - 120000])->fetchColumn() !== false;
        $st = consulta('SELECT ruta, ' . SQL_DATOS . ', actualizado FROM docs WHERE saga = ? AND (actualizado >= ?' . ($otras ? " OR ruta LIKE 'alianzas/%'" : '') . ')', [$saga['id'], $desde - 120000]);
    } else {
        $st = consulta('SELECT ruta, ' . SQL_DATOS . ', actualizado FROM docs WHERE saga = ?', [$saga['id']]);
    }
    // (ts: when each document was last saved, its version: a write made on an older one is refused, see escribir)
    $ts = [];
    foreach ($st as $f) {
        if (deOculto($f['ruta'], $ocultos) || isset($ocultas[$f['ruta']])) continue;
        // (a player's copy of a covenant may not be what they wrote: it is sent even if they have that version)
        if (isset($ya[$f['ruta']]) && (int) $ya[$f['ruta']] === (int) $f['actualizado'] && !($rol !== 'master' && (str_starts_with($f['ruta'], 'alianzas/') || str_starts_with($f['ruta'], 'espias/')))) continue;
        if (isset($reservadas[$f['ruta']])) $f['datos'] = sinSecreto($f['datos']);
        if ($rol !== 'master') $f['datos'] = datosDeJugador($f['ruta'], $f['datos'], $saga['id'], $uid, $vela);
        $trozos[] = trozoDoc($saga['id'], $f); $ts[$f['ruta']] = (int) $f['actualizado'];
    }
    // (an object that has just become a secret: the page may still hold what its earlier seasons said)
    if ($desde) foreach (array_keys($reservadas) as $r) if (!isset($ts[$r]) && !deOculto($r, $ocultos)) {
        $f = consulta('SELECT ruta, datos, actualizado FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $r])->fetch();
        if ($f) { $f['datos'] = sinSecreto($f['datos']); $trozos[] = trozoDoc($saga['id'], $f); $ts[$r] = (int) $f['actualizado']; }
    }
    return new Crudo('{"rev":' . json_encode($rev) . ',"ahora":' . $t . ',"docs":{' . implode(',', $trozos) . '},"ts":' . ($ts ? json_encode($ts, JSON_OUT) : '{}') . ',"rutas":'
        . ($rutas === null ? 'null' : json_encode($rutas, JSON_OUT)) . '}');
}

/* ops: [{op: set|update|delete, ruta, datos, si}], todas o ninguna. Con «si» (la versión del documento que tenía la página: su
   «actualizado», o 0 si no existía), el cambio solo se hace si nadie lo ha guardado después; si no, falla con 'conflicto' y la
   página lo vuelve a leer, junta los cambios y lo intenta otra vez. Una partida solo la cambian su autor y los másteres con
   permiso, y solo su autor la borra o cambia a quién deja verla; una nota de los jugadores (pnotas/) solo la cambia quien
   la escribió o un máster, y la firma (autor, nombre) la pone el servidor; un secreto (secretos/) lo guardan los másteres, y el jugador al que va solo puede rellenarlo; las
   reuniones del concilio (concilio/) las convocan los másteres, y un jugador vota (votos/) solo por los miembros que lleva. Las
   tiradas no se cambian y solo el máster las borra; el combate de la mesa y las sesiones son del máster, y en la mesa un jugador
   solo declara por sus personajes (mesa/pj-) y dice a quién lleva él (mesa/j-{su cuenta}, con su nombre); cada uno escribe su
   asistencia. En las secciones de PERMISOS_SERIE manda además lo que haya puesto el máster (permisoSeccion).
   Antes del primer cambio del día se copia la saga (copiaDiaria), y de cada ficha se guarda cómo estaba (apunta) */
function escribir(array $saga, array $u, $ops, string $rol = 'master'): array {
    if (!is_array($ops) || !$ops) throw new Fallo('peticion', 'No hay nada que guardar.');
    if (count($ops) > 3000) throw new Fallo('peticion', 'Demasiados cambios a la vez.');
    foreach ($ops as $op) {
        $ruta = (string) ($op->ruta ?? '');
        if (!preg_match(RUTA_OK, $ruta)) throw new Fallo('ruta', 'Ruta no permitida: ' . $ruta);
        if (($op->op ?? '') !== 'delete' && !(($op->datos ?? null) instanceof stdClass)) throw new Fallo('peticion', 'Datos no válidos en ' . $ruta);
    }
    copiaDiaria($saga['id']);
    $t = ahora();
    return transaccion(function () use ($saga, $u, $ops, $t, $rol) {
        bloquear($saga['id']);
        // (looked at before changing anything: what the players may, and whether a season of one of theirs comes in this request)
        $permisos = $estacion = $vela = null;
        if ($rol !== 'master') {
            if (array_filter($ops, fn($o) => str_starts_with((string) $o->ruta, 'alianzas/'))) $vela = ctxVela($saga['id'], $u['id']);
            $permisos = permisosDe(estadoSaga($saga['id']));
            $estacion = conEstacion($saga['id'], $u['id'], $ops);
        }
        $tirada = false;
        $saltadas = [];
        $usadas = null;
        $escritas = [];
        foreach ($ops as $op) {
            $ruta = (string) $op->ruta;
            $que = $op->op ?? 'set';
            // an image that the page thinks nobody uses any more (gate.js): deleted only if no document of the saga names it,
            // also the ones this person does not see; otherwise it stays, and the answer says so
            if ($que === 'delete' && !empty($op->suelta)) {
                if (!str_starts_with($ruta, 'retratos/')) throw new Fallo('peticion', 'Solo se borran sueltas las imágenes.');
                // (all the loose images of the write looked up at once, when the first one comes: they go last, after the documents that dropped them)
                if ($usadas === null) $usadas = imagenesUsadas($saga['id'], array_map(fn($o) => (string) $o->ruta, array_filter($ops, fn($o) => ($o->op ?? '') === 'delete' && !empty($o->suelta))));
                if (isset($usadas[$ruta])) { $saltadas[] = $ruta; continue; }
            }
            // (a document the same request wrote before is not checked again: its «actualizado» is this request's own)
            if (isset($op->si) && !isset($escritas[$ruta])) {
                $ver = consulta('SELECT actualizado FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ((int) ($ver === false ? 0 : $ver) !== (int) $op->si) throw new Fallo('conflicto', 'Otra persona acaba de cambiar esto.');
            }
            if ($rol !== 'master') permisoJugador($saga['id'], $u['id'], $ruta, (string) $que, $op);
            $seccion = SECCION_DE[(string) strstr($ruta, '/', true)] ?? null;
            if ($rol !== 'master' && $seccion !== null && !$estacion) permisoSeccion($saga['id'], $u['id'], $seccion, $permisos[$seccion], $ruta, (string) $que, $op);
            if (str_starts_with($ruta, 'partidas/')) {
                if ($rol !== 'master') throw new Fallo('permiso', 'Solo los másteres preparan partidas.');
                $fila = consulta('SELECT autor, datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetch();
                if ($fila && $fila['autor'] !== $u['id']) {
                    if (!in_array((string) $u['usuario'], partidaVer($fila['datos']), true)) throw new Fallo('permiso', 'Esa partida es de otro máster.');
                    if ($que === 'delete') throw new Fallo('permiso', 'Solo quien preparó la partida puede borrarla.');
                    $op->datos->ver = partidaVer($fila['datos']);   // a quién se enseña lo decide su autor
                }
            } elseif (str_starts_with($ruta, 'armeria/') && $rol !== 'master') {
                // (what another magus keeps in secret is not touched, nor is anything hidden in the name of another player's magus)
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if (($actual !== false && esSecretoAjeno($saga['id'], $u['id'], $actual)) || ($que !== 'delete' && esSecretoAjeno($saga['id'], $u['id'], json_encode(($que === 'update' && $actual !== false) ? (object) array_merge((array) json_decode($actual), (array) $op->datos) : $op->datos)))) throw new Fallo('permiso', 'Solo su jugador o un máster guardan ese objeto en secreto.');
            } elseif (str_starts_with($ruta, 'plantillas/') && $rol !== 'master') {
                throw new Fallo('permiso', 'Solo los másteres suben plantillas.');
            } elseif (str_starts_with($ruta, 'lugares/') && $rol !== 'master') {
                throw new Fallo('permiso', 'Solo los másteres guardan lugares.');
            } elseif (str_starts_with($ruta, 'secretos/') && $rol !== 'master') {
                // the player it is for may fill it in (the Unknown Hook is chosen by its player), but not hand it to anyone else nor delete it
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                $suyo = $actual !== false && secretoPara($actual) === (string) $u['usuario'] && (string) $u['usuario'] !== '';
                if (!$suyo || $que === 'delete') throw new Fallo('permiso', 'Solo los másteres guardan secretos.');
                if ($que === 'set') $op->datos->para = (string) $u['usuario'];
                elseif (isset($op->datos->para)) unset($op->datos->para);
            } elseif (str_starts_with($ruta, 'concilio/') && $rol !== 'master') {
                throw new Fallo('permiso', 'Solo los másteres convocan las reuniones del concilio.');
            } elseif (str_starts_with($ruta, 'votos/') && $rol !== 'master') {
                [$acta, $prop, $mid] = votoPermitido($saga, $u, $ruta);
                if ($que !== 'delete') { $op->datos->acta = $acta; $op->datos->prop = $prop; $op->datos->m = $mid; $op->datos->usuario = (string) $u['usuario']; }
            } elseif (str_starts_with($ruta, 'pnotas/') && $rol !== 'master') {
                $autor = consulta('SELECT autor FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($autor !== false && $autor !== $u['id']) throw new Fallo('permiso', 'Solo puedes cambiar tus notas.');
                // (nobody signs for another: who wrote it is put here)
                if ($que === 'set') { $op->datos->autor = $u['id']; $op->datos->nombre = (string) $u['nombre']; }
                elseif ($que === 'update') unset($op->datos->autor, $op->datos->nombre);
            } elseif (str_starts_with($ruta, 'tiradas/')) {
                // nobody changes a roll; who made it and when is put here
                if ($que === 'delete') {
                    if ($rol !== 'master') throw new Fallo('permiso', 'Solo el máster borra tiradas.');
                } else {
                    if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn() !== false) throw new Fallo('permiso', 'Las tiradas no se cambian.');
                    $op->datos->uid = $u['id']; $op->datos->quien = (string) $u['nombre']; $op->datos->t = $t;
                    $tirada = true;
                }
            } elseif (str_starts_with($ruta, 'mesa/j-') && $rol !== 'master') {
                // (mesa/j-{cuenta}: whom each player runs in the game)
                if (substr($ruta, 7) !== $u['id']) throw new Fallo('permiso', 'Solo dices a quién llevas tú.');
                if ($que !== 'delete') {
                    $pj = $op->datos->pj ?? null;
                    if (!is_string($pj) || !esPropio($saga['id'], $u['id'], $pj)) throw new Fallo('permiso', 'Solo puedes llevar tus personajes y los grogs de reserva.');
                    $op->datos->quien = (string) $u['nombre']; $op->datos->uid = $u['id'];
                }
            } elseif (str_starts_with($ruta, 'mesa/') && $rol !== 'master') {
                // (mesa/pj-{id}: what its player declares in the combat)
                if (!str_starts_with($ruta, 'mesa/pj-') || !esPropio($saga['id'], $u['id'], substr($ruta, 8))) throw new Fallo('permiso', 'Eso de la mesa solo lo cambia el máster.');
                if ($que !== 'delete') $op->datos->pj = substr($ruta, 8);
            } elseif (str_starts_with($ruta, 'sesiones/') && $rol !== 'master') {
                throw new Fallo('permiso', 'Solo los másteres ponen las partidas en el calendario.');
            } elseif (str_starts_with($ruta, 'asistencia/')) {
                // asistencia/{sesión}--{cuenta}: each one says whether they come (and a master may note it for them)
                if (!preg_match('#^asistencia/.+--([A-Za-z0-9_.\-]+)$#', $ruta, $m)) throw new Fallo('ruta', 'Esa asistencia no es válida.');
                if ($rol !== 'master' && $m[1] !== $u['id']) throw new Fallo('permiso', 'Solo dices tu asistencia.');
                if ($que !== 'delete') {
                    $de = usuarioPorId($m[1]);
                    if (!$de || ($de['id'] !== $u['id'] && !rolEn($saga['id'], $de['id']))) throw new Fallo('usuario', 'Esa cuenta no está en la saga.');
                    $op->datos->quien = (string) $de['nombre'];
                }
            }
            $img = str_starts_with($ruta, 'retratos/');
            if ($que === 'delete') {
                // an image goes to the bin for a while (to bring it back with «Deshacer» or with a copy of the saga)
                if ($img) {
                    aPapelera($saga['id'], $ruta, $t);
                    if (random_int(1, 20) === 1) consulta('DELETE FROM papelera WHERE borrado < ?', [$t - DIAS_PAPELERA * 86400 * 1000]);
                }
                // (and a sheet or one of its seasons, to the history: a sheet that is brought back brings its seasons)
                if (str_starts_with($ruta, 'personajes/') || str_starts_with($ruta, 'avance/')) {
                    $antes = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                    if ($antes !== false) apunta($saga['id'], $ruta, (string) $antes, $u['id'], $t, true);
                }
                consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta]);
                continue;
            }
            $datos = $op->datos;
            // an image without its bytes (the page only had its address: «Deshacer» puts back one it deleted): taken from the bin
            if ($img && !isset($datos->data)) {
                if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn() !== false) continue;
                $viejo = consulta('SELECT datos FROM papelera WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($viejo === false) throw new Fallo('no_encontrado', 'Esa imagen ya no está.');
                guardarDoc($saga['id'], $ruta, (string) $viejo, $t, $u['id']);
                consulta('DELETE FROM papelera WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta]);
                continue;
            }
            if ($img) unset($datos->k);
            $alianza = str_starts_with($ruta, 'alianzas/');
            if ($alianza && $rol !== 'master') {
                // (a player writes over their veiled copy: put back together with what they do not see)
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($actual === false && $que === 'update') throw new Fallo('no_encontrado', 'No existe ' . $ruta);
                if ($que === 'update') foreach ($datos as $k => $v) if ($k === '') throw new Fallo('peticion', 'Un campo sin nombre.');
                $datos = alianzaDeJugador($actual, (string) $que, $datos, $vela, substr($ruta, 9));
            } elseif ($que === 'update') {
                foreach ($datos as $k => $v) if ($k === '') throw new Fallo('peticion', 'Un campo sin nombre.');
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($actual === false) throw new Fallo('no_encontrado', 'No existe ' . $ruta);
                $nuevo = json_decode($actual);
                foreach ($datos as $k => $v) $nuevo->$k = $v;
                $datos = $nuevo;
            }
            if ($alianza) unset($datos->ve);   // (what is seen is worked out, never stored)
            if (str_starts_with($ruta, 'espias/')) {
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($rol !== 'master') $datos = espiasIntactas($actual, $datos);
                // (if what is seen of a covenant changes, its version does too: a write made over the old view is read again first)
                $a = $actual === false ? [] : espiasAbre($actual);
                $b = espiasAbre(json_encode($datos, JSON_OUT));
                foreach (array_unique(array_values(array_diff_key($a, $b) + array_diff_key($b, $a))) as $al)
                    consulta('UPDATE docs SET actualizado = ? WHERE saga = ? AND ruta = ?', [$t, $saga['id'], 'alianzas/' . $al]);
            }
            if ($ruta === 'saga/estado' && $rol !== 'master') $datos = estadoIntacto($saga['id'], votoIntacto($saga['id'], $datos));
            if ($rol !== 'master' && str_starts_with($ruta, 'personajes/')) $datos = cifrasIntactas($saga['id'], $ruta, fichaCerradaIntacta($saga['id'], $ruta, $datos));
            if (str_starts_with($ruta, 'avance/')) libroLibre($saga['id'], $ruta, $datos);
            $json = json_encode($datos, JSON_OUT);
            if (str_starts_with($ruta, 'personajes/')) {
                $antes = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($antes !== false && $antes !== $json) apunta($saga['id'], $ruta, (string) $antes, $u['id'], $t);
                // (an earlier version written again may name a portrait that went to the bin)
                recuperaImagenes($saga['id'], imagenesDe($json), $t);
            }
            // (a deleted sheet that a master brings back is still its player's)
            $de = $u['id'];
            if ($rol === 'master' && str_starts_with($ruta, 'personajes/') && $antes === false) $de = autorBorrada($saga['id'], $ruta) ?? $de;
            // (and a player's note that a master writes again is still the player's)
            if ($rol === 'master' && str_starts_with($ruta, 'pnotas/') && is_string($datos->autor ?? null) && rolEn($saga['id'], $datos->autor)) $de = $datos->autor;
            guardarDoc($saga['id'], $ruta, $json, $t, $de);
            $escritas[$ruta] = true;
        }
        // (only the last MAX_TIRADAS rolls are kept)
        if ($tirada) {
            $rutas = consulta("SELECT ruta FROM docs WHERE saga = ? AND ruta >= 'tiradas/' AND ruta < 'tiradas0' ORDER BY actualizado DESC, ruta DESC", [$saga['id']])->fetchAll(PDO::FETCH_COLUMN);
            foreach (array_slice($rutas, MAX_TIRADAS) as $r) consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $r]);
        }
        return ['ok' => true, 'rev' => subirRev($saga['id']), 't' => $t, 'saltadas' => $saltadas];
    });
}

/* ---------- «Dar»: un objeto del equipo de un personaje a otro de la partida en curso (el menú del objeto, js/app/saga/equipo.js). Lo hace el
   servidor porque un jugador no puede escribir la ficha de otro. Se mueve el objeto guardado, con todos sus campos, nunca el de la petición */
/* los personajes de la partida en curso, {id: true}; null si no hay partida. La misma regla que miembrosPartida (saga/partidapjs.js): los marcados
   en «Jugadores de la partida» (saga/estado, galeria.pres) y los elegidos para ella (mesa/j-{cuenta}); sin marcar ni elegir, los que tienen jugador */
function miembrosEnCurso(string $saga): ?array {
    $e = estadoSaga($saga);
    $par = $e->enCurso->par ?? null;
    if (!is_string($par) || $par === '') return null;
    $pjs = $e->galeria->pres->pjs ?? null;
    $todos = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'personajes/%'", [$saga]) as $f) {
        $d = json_decode((string) $f['datos']);
        if ($d instanceof stdClass) $todos[substr($f['ruta'], 11)] = $d;
    }
    $elegidos = [];
    foreach (consulta("SELECT datos FROM docs WHERE saga = ? AND ruta LIKE 'mesa/j-%'", [$saga]) as $f) {
        $d = json_decode((string) $f['datos']);
        if ($d instanceof stdClass && ($d->par ?? null) === $par && is_string($d->pj ?? null) && isset($todos[$d->pj])) $elegidos[] = $d->pj;
    }
    $marcados = [];
    if (is_array($pjs)) $marcados = array_filter($pjs, 'is_string');
    elseif (!$elegidos) foreach ($todos as $id => $d)
        if (is_scalar($d->jugador ?? null) && trim((string) $d->jugador) !== '' && ($d->activo ?? null) !== false && !(($d->porElegir ?? null) === true && ($d->publicado ?? null) === false)) $marcados[] = (string) $id;
    $o = [];
    foreach (array_merge($marcados, $elegidos) as $id) if (isset($todos[$id]) && ($todos[$id]->tipo ?? '') !== 'Criatura') $o[$id] = true;
    return $o;
}
/* un valor para comparar: sin mirar el orden de las claves, y 1 igual que 1.0 (la web no los distingue) */
function comparable($v) {
    if ($v instanceof stdClass) { $o = array_map('comparable', (array) $v); ksort($o, SORT_STRING); return (object) $o; }
    if (is_array($v)) return array_map('comparable', $v);
    return is_int($v) || is_float($v) ? (float) $v : $v;
}
function mismoDato($a, $b): bool { return json_encode(comparable($a)) === json_encode(comparable($b)); }
// cuántos hay de una cosa de la mochila, como lo lee la web (equipoDe)
function cuantos(stdClass $x): int {
    $n = $x->cant ?? null;
    if (is_string($n)) $n = str_replace(',', '.', trim($n));
    return is_numeric($n) ? max(1, (int) round((float) $n)) : 1;
}
// lo mismo salvo cuántos: se juntan en un montón
function mismoMonton(stdClass $a, stdClass $b): bool { $a = clone $a; $b = clone $b; unset($a->cant, $b->cant); return mismoDato($a, $b); }
// si hay arma, escudo o armadura (equipoDe: con tipo o nombre)
function hayPieza($x): bool { return $x instanceof stdClass && (trim((string) ($x->t ?? '')) !== '' || trim((string) ($x->n ?? '')) !== ''); }

function dar(array $saga, array $u, array $p, string $rol): array {
    $de = $p['de'] ?? null; $para = $p['para'] ?? null; $lista = $p['lista'] ?? null; $pos = $p['pos'] ?? null; $objeto = $p['objeto'] ?? null; $cant = $p['cant'] ?? 1; $suya = $p['suya'] ?? null;
    foreach ([$de, $para] as $id) if (!is_string($id) || !preg_match('/^[A-Za-z0-9_.\-]{1,120}$/D', $id)) throw new Fallo('peticion', 'Personaje no válido.');
    if (!in_array($lista, ['mochila', 'armas', 'escudo', 'armadura'], true) || !is_int($pos) || $pos < 0 || !($objeto instanceof stdClass) || !is_int($cant) || $cant < 1) throw new Fallo('peticion', 'Petición no válida.');
    if ($de === $para) throw new Fallo('peticion', 'Ya lo lleva.');
    copiaDiaria($saga['id']);
    $t = ahora();
    return transaccion(function () use ($saga, $u, $rol, $de, $para, $lista, $pos, $objeto, $cant, $suya, $t) {
        $s = $saga['id'];
        bloquear($s);
        $ocultos = ocultosPara($s, $rol, $u['id']);
        $fd = personajeDe($s, $de); $fp = personajeDe($s, $para);
        if (!$fd || !$fp || isset($ocultos[$de]) || isset($ocultos[$para])) throw new Fallo('no_encontrado', 'Ese personaje ya no está.');
        if ($rol !== 'master' && !esPropio($s, $u['id'], $de)) throw new Fallo('permiso', 'Solo puedes dar lo que llevan tus personajes.');
        $miembros = miembrosEnCurso($s);
        if ($miembros === null) throw new Fallo('permiso', 'No hay partida en curso.');
        if (!isset($miembros[$de]) || !isset($miembros[$para])) throw new Fallo('permiso', 'Los dos tienen que estar en la partida.');
        $a = json_decode((string) $fd['datos']); $b = json_decode((string) $fp['datos']);
        $ya = 'Ya no lleva ese objeto: otra persona lo ha cambiado.';
        if (!($a instanceof stdClass) || !($b instanceof stdClass) || !(($a->equipo ?? null) instanceof stdClass)) throw new Fallo('conflicto', $ya);
        $ea = $a->equipo;
        $eb = ($b->equipo ?? null) instanceof stdClass ? $b->equipo : new stdClass();
        // (la reliquia de la Virtud que quien recibe aún no tiene guardada: se guarda, o al recibir otra dejaría de salirle)
        if (in_array($suya, ['Reliquia', 'Reliquia poderosa'], true) && empty($eb->rel)) {
            $eb->mochila = is_array($eb->mochila ?? null) ? $eb->mochila : [];
            $eb->mochila[] = (object) ['n' => $suya, 'cant' => 1, 'peso' => 0, 'd' => '', 'ars' => ''];
            $eb->rel = true;
        }
        if ($lista === 'escudo' || $lista === 'armadura') {
            $dado = $ea->$lista ?? null;
            if (!hayPieza($dado) || !mismoDato($dado, $objeto)) throw new Fallo('conflicto', $ya);
            if (hayPieza($eb->$lista ?? null)) throw new Fallo('conflicto', $lista === 'escudo' ? 'Ya lleva escudo.' : 'Ya lleva armadura.');
            $ea->$lista = null;
            $eb->$lista = $dado;
        } else {
            $L = is_array($ea->$lista ?? null) ? $ea->$lista : [];
            $k = isset($L[$pos]) && mismoDato($L[$pos], $objeto) ? $pos : null;
            if ($k === null) foreach ($L as $i => $x) if (mismoDato($x, $objeto)) { $k = $i; break; }
            if ($k === null || !($L[$k] instanceof stdClass)) throw new Fallo('conflicto', $ya);
            $dado = $L[$k];
            $M = is_array($eb->$lista ?? null) ? $eb->$lista : [];
            if ($lista === 'mochila') {
                $hay = cuantos($dado);
                if ($cant > $hay) throw new Fallo('conflicto', 'Ya no lleva tantos.');
                if ($cant < $hay) { $dado = clone $dado; $dado->cant = $cant; $L[$k]->cant = $hay - $cant; }
                else array_splice($L, $k, 1);
                $junto = false;
                foreach ($M as $y) if ($y instanceof stdClass && mismoMonton($y, $dado)) { $y->cant = cuantos($y) + $cant; $junto = true; break; }
                if (!$junto) $M[] = $dado;
            } else {
                if (count(array_filter($M, 'hayPieza')) >= 8) throw new Fallo('conflicto', 'Ya lleva 8 armas.');
                array_splice($L, $k, 1);
                $M[] = $dado;
                // (en la mano sigue la misma arma: quitada una anterior, sube un puesto; como el «Quitar» de la web)
                $antes = is_numeric($ea->enUso ?? null) ? max(0, (int) round((float) $ea->enUso)) : 0;
                $enUso = $k < $antes ? $antes - 1 : $antes;
                if ($enUso >= count($L)) $enUso = max(0, count($L) - 1);
                if ($enUso !== $antes) $ea->enUso = $enUso;
            }
            $ea->$lista = $L;
            $eb->$lista = $M;
        }
        $b->equipo = $eb;
        // (una pieza única de la armería que dice que la lleva quien la da pasa a decir que la lleva quien la recibe: marcarArsenal)
        $ars = $dado->ars ?? null;
        if (is_string($ars) && preg_match('/^[A-Za-z0-9_.\-]{1,120}$/D', $ars)) {
            $x = json_decode((string) consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$s, 'armeria/' . $ars])->fetchColumn());
            if ($x instanceof stdClass) {
                $n = $x->cant ?? null;
                $n = $n === null || $n === '' ? 1 : (float) (is_string($n) ? str_replace(',', '.', $n) : $n);
                $quien = (string) ($a->nombre ?? '');
                if ($n <= 1 && $quien !== '' && trim((string) ($x->donde ?? '')) === $quien) {
                    $x->donde = (string) ($b->nombre ?? '');
                    $x->actualizado = $t; $x->por = $u['id'];
                    guardarDoc($s, 'armeria/' . $ars, json_encode($x, JSON_OUT), $t);
                }
            }
        }
        foreach ([[$de, $a, $fd], [$para, $b, $fp]] as [$id, $d, $f]) {
            $d->actualizado = $t; $d->por = $u['id'];
            apunta($s, 'personajes/' . $id, (string) $f['datos'], $u['id'], $t, true);
            guardarDoc($s, 'personajes/' . $id, json_encode($d, JSON_OUT), $t);
        }
        return ['ok' => true, 'rev' => subirRev($s), 't' => $t, 'saltadas' => []];
    });
}

/* Lo que un jugador puede cambiar: sus personajes (los que creó o los que el máster le asignó: docs.autor), los grogs de reserva,
   que lleva cualquiera, y los animales domados que son leales a unos u otros (domadaPor); de ellos, la ficha y las estaciones
   (avance/{personaje}--{año}-{estación}). De los demás personajes solo se
   toca la parte que un maestro calcula para su alumno (las filas «apr» de su estación, al dar la clase). La estación de la saga,
   su aura y todo lo que cambia el cuerpo de la saga lo cambia un máster. */
function personajeDe(string $saga, string $id): ?array {
    $f = consulta('SELECT autor, datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, 'personajes/' . $id])->fetch();
    return $f ?: null;
}
function esReservaDoc(?string $json): bool {
    $d = json_decode((string) $json);
    return $d instanceof stdClass && ($d->tipo ?? '') === 'Grog' && !empty($d->reserva);
}
/* a quién es leal cada animal domado, como en la web (js/app/saga/rules.js, domasHasta): {animal: personaje}, con las estaciones
   terminadas anteriores a la de la saga y, por fecha, lo que el máster pone a mano (saga/estado.lazos.domas): esto cuenta ya en la
   estación en curso, en empate va antes que la estación y con por '' suelta al animal */
function criasDomadas(string $saga): array {
    $e = estadoSaga($saga);
    $anio = (int) ($e->anio ?? 0); $est = (int) ($e->est ?? 0);
    if (!$anio || $est < 1 || $est > 4) { $s = sagaPorId($saga); $anio = (int) ($s['anio'] ?? 0) ?: 1220; $est = (int) ($s['est'] ?? 0) ?: 1; }
    $hoy = $anio * 10 + $est;
    $hay = [];
    $existe = function (string $id) use ($saga, &$hay): bool { return $hay[$id] ??= personajeDe($saga, $id) !== null; };
    $L = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE 'avance/%' AND datos LIKE ? ORDER BY ruta", [$saga, '%"dom"%'])->fetchAll() as $f) {
        $d = json_decode((string) $f['datos']);
        $o = $d->dom ?? null;
        $i = strrpos($f['ruta'], '--');
        if ($i === false || !($o instanceof stdClass) || empty($o->fin) || !is_numeric($d->anio ?? null) || !is_numeric($d->est ?? null)) continue;
        $pj = substr($f['ruta'], 7, $i - 7);
        $k = $d->anio * 10 + $d->est;
        if (($d->pj ?? null) === $pj && $k < $hoy && $existe($pj)) $L[] = [$k, 1, $pj, $o];
    }
    // (un objeto vacío de la web puede llegar como lista vacía)
    $lazos = $e->lazos ?? null;
    $directas = $lazos instanceof stdClass ? ($lazos->domas ?? null) : null;
    foreach ($directas instanceof stdClass ? get_object_vars($directas) : [] as $cria => $d) {
        if (!($d instanceof stdClass) || !is_string($d->por ?? null) || !is_numeric($d->anio ?? null) || !is_numeric($d->est ?? null)) continue;
        $k = $d->anio * 10 + $d->est;
        if ($k <= $hoy) $L[] = [$k, 0, (string) $cria, $d];
    }
    usort($L, fn($a, $b) => [$a[0], $a[1]] <=> [$b[0], $b[1]]);
    $domas = [];
    $txt = fn($v) => is_string($v) || is_int($v) ? (string) $v : '';
    foreach ($L as [, $deEstacion, $pj, $o]) {
        if (!$deEstacion) {   // (aquí $pj es el animal)
            if ($o->por === '') unset($domas['c-' . $pj]);
            elseif ($existe($pj) && $existe($o->por)) $domas['c-' . $pj] = ['cria' => $pj, 'por' => $o->por];
            continue;
        }
        $que = $o->que ?? '';
        if ($que === 'domar') {
            $cria = $txt($o->cria ?? '');
            $domas[$cria !== '' ? 'c-' . $cria : 'p-' . $txt($o->proyecto ?? '')] = ['cria' => $cria, 'por' => $pj];
        } elseif ($que === 'ganar') {
            $c = $txt($o->doma ?? ''); $para = $txt($o->para ?? '');
            if (isset($domas[$c]) && $para !== '' && $existe($para)) $domas[$c]['por'] = $para;
        }
    }
    $o = [];
    foreach ($domas as $y) if ($y['cria'] !== '') $o[$y['cria']] = $y['por'];
    return $o;
}
/* si el documento es un animal publicado y leal a un personaje de esta cuenta (o a un grog de reserva). Lo de «Criatura» es una barrera:
   cada jugador escribe en sus estaciones la «cria» que quiera, y eso no puede darle el personaje de otro */
function domadaPor(string $saga, string $uid, string $id, ?array $f): bool {
    $d = $f ? json_decode((string) $f['datos']) : null;
    if (!($d instanceof stdClass) || ($d->tipo ?? '') !== 'Criatura' || ($d->publicado ?? true) === false) return false;
    $por = criasDomadas($saga)[$id] ?? null;
    $p = $por === null ? null : personajeDe($saga, (string) $por);
    return $p !== null && ($p['autor'] === $uid || esReservaDoc($p['datos']));
}
/* quien lleva un animal por tenerlo domado no lo hace otra cosa, ni lo oculta, ni lo pasa a PNJ (o de PNJ) */
function domadaIntacta(string $json, string $que, stdClass $op): void {
    $v = json_decode($json);
    if (!($op->datos instanceof stdClass)) throw new Fallo('peticion', 'Datos no válidos.');
    $n = $op->datos;
    if ($que === 'update') { $n = clone $v; foreach ($op->datos as $k => $x) if ($k !== '') $n->$k = $x; }
    foreach (['tipo', 'publicado', 'pnj'] as $k)
        if (property_exists($v, $k) !== property_exists($n, $k) || json_encode($v->$k ?? null) !== json_encode($n->$k ?? null))
            throw new Fallo('permiso', 'Eso de un animal domado solo lo cambia el máster.');
}
/* un avance ajeno solo cambia en lo que calcula el maestro: sin las filas «apr», los objetos apr y entr y las marcas, queda igual */
function avanceAjenoIgual(?string $antes, stdClass $despues): bool {
    $viejo = json_decode((string) $antes);
    if (!($viejo instanceof stdClass)) return false;
    $f = function ($o) {
        $o = json_decode(json_encode($o));
        foreach (['actualizado', 'por', 'apr', 'entr'] as $k) unset($o->$k);
        if (isset($o->reparto) && is_array($o->reparto)) $o->reparto = array_values(array_filter($o->reparto, fn($r) => !($r instanceof stdClass && !empty($r->apr))));
        return json_encode($o);
    };
    return $f($viejo) === $f($despues);
}
function permisoJugador(string $saga, string $uid, string $ruta, string $que, stdClass $op): void {
    if ($ruta === 'saga/estado' && $que === 'delete') throw new Fallo('permiso', 'Solo los másteres cambian eso.');
    if (str_starts_with($ruta, 'espias/')) {
        if ($que === 'delete' || (personajeDe($saga, substr($ruta, 7))['autor'] ?? null) !== $uid) throw new Fallo('permiso', 'Solo llevas la red de espías de tus personajes.');
    } elseif (str_starts_with($ruta, 'personajes/')) {
        $f = personajeDe($saga, substr($ruta, 11));
        if (!$f) { if ($que === 'delete') throw new Fallo('no_encontrado', 'No existe ' . $ruta); return; }   // (uno nuevo: queda a nombre de quien lo crea)
        if ($f['autor'] !== $uid && !esReservaDoc($f['datos'])) {
            // (a tamed animal: changed, not deleted)
            if ($que === 'delete' || !domadaPor($saga, $uid, substr($ruta, 11), $f)) throw new Fallo('permiso', 'Solo puedes cambiar tus personajes: lo demás es del máster.');
            domadaIntacta((string) $f['datos'], $que, $op);
        }
    } elseif (str_starts_with($ruta, 'avance/') && ($i = strrpos($ruta, '--')) !== false) {
        $f = personajeDe($saga, substr($ruta, 7, $i - 7));
        if (!$f) throw new Fallo('permiso', 'Esa estación es de un personaje que no existe.');
        if ($f['autor'] === $uid || esReservaDoc($f['datos']) || domadaPor($saga, $uid, substr($ruta, 7, $i - 7), $f)) return;
        $a = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
        if ($a === false || $que === 'delete' || !isset($op->datos) || !($op->datos instanceof stdClass)) throw new Fallo('permiso', 'Solo puedes pasar las estaciones de tus personajes.');
        $nuevo = $que === 'update' ? (function () use ($a, $op) { $n = json_decode($a); foreach ($op->datos as $k => $v) $n->$k = $v; return $n; })() : $op->datos;
        if (!avanceAjenoIgual($a, $nuevo)) throw new Fallo('permiso', 'Solo puedes pasar las estaciones de tus personajes.');
    }
}
/* ---------- permisos de los jugadores por secciones (el máster los pone en saga/estado → permisos) */
function estadoSaga(string $saga): stdClass {
    $e = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$saga])->fetchColumn());
    return $e instanceof stdClass ? $e : new stdClass();
}
function permisosDe(stdClass $estado): array {
    $o = PERMISOS_SERIE;
    foreach ($o as $sec => $serie) {
        $n = $estado->permisos->$sec ?? null;
        if ($n === 'todo' || $n === 'no' || ($n === 'suyo' && !in_array($sec, ['fuentes', 'ficha', 'alianzas'], true))) $o[$sec] = $n;
    }
    return $o;
}
/* whether a character is this account's to run: its own, a reserve grog, or an animal loyal to one of those */
function esPropio(string $saga, string $uid, string $pj): bool {
    $f = personajeDe($saga, $pj);
    return $f && ($f['autor'] === $uid || esReservaDoc($f['datos']) || domadaPor($saga, $uid, $pj, $f));
}
/* whether the request writes (or deletes) a season of one of their characters: what goes with it is what that season does
   (the vis it spends, the book it finishes, the laboratory it sets up…), and is saved whatever the sections say */
function conEstacion(string $saga, string $uid, array $ops): bool {
    foreach ($ops as $op) {
        $ruta = (string) $op->ruta;
        if (!str_starts_with($ruta, 'avance/') || ($i = strrpos($ruta, '--')) === false || !esPropio($saga, $uid, substr($ruta, 7, $i - 7))) continue;
        if (($op->op ?? 'set') !== 'delete' || consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn() !== false) return true;
    }
    return false;
}
/* whether a document is of one of their characters: by its pj, mago, personaje or dueno, or by the season it came out of
   (auto, est and the ids esc-, obj-, ca-, av-, cop-{personaje}--{año}-{estación}: js/app/saga/actividades.js) */
function deLosSuyos(string $saga, string $uid, string $ruta, $d): bool {
    if (!($d instanceof stdClass)) return false;
    $ids = [$d->pj ?? null, $d->mago ?? null, $d->personaje ?? null, $d->dueno ?? null, $d->avance->pj ?? null];
    if (($d->dueno ?? '') === '') $ids[] = $d->previo ?? null;   // (a laboratory they have just left)
    $estacion = '(.+)---?\d+-[1-4]';
    foreach ([['#^(?:estudio|extrae|obj|ca|libro|montalab)-' . $estacion . '$#', $d->auto ?? null], ['#^' . $estacion . '$#', $d->est ?? null],
        ['#^(?:esc|obj|ca|av|cop)-' . $estacion . '(?:-\d+)?$#', substr($ruta, strpos($ruta, '/') + 1)]] as [$re, $v])
        if (is_string($v) && preg_match($re, $v, $m)) $ids[] = $m[1];
    foreach (array_unique(array_filter($ids, fn($x) => is_string($x) && $x !== '')) as $pj) if (esPropio($saga, $uid, $pj)) return true;
    return false;
}
/* the names of their characters: the armoury notes by name who carries each thing (donde) */
function nombresDe(string $saga, string $uid): array {
    $o = [];
    foreach (consulta("SELECT datos FROM docs WHERE saga = ? AND autor = ? AND ruta LIKE 'personajes/%'", [$saga, $uid]) as $f) {
        $n = trim((string) (json_decode((string) $f['datos'])->nombre ?? ''));
        if ($n !== '') $o[] = $n;
    }
    return $o;
}
/* a player in a section: «todo», anything; «suyo», creating, and changing or deleting what they created or is of their characters;
   «no», only what is of their characters. (The season in the same request is looked at before: conEstacion) */
function permisoSeccion(string $saga, string $uid, string $seccion, string $nivel, string $ruta, string $que, stdClass $op): void {
    if ($nivel === 'todo') return;
    $f = consulta('SELECT autor, datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetch();
    $enlaza = $seccion !== 'alianzas';   // (a covenant belongs to no character)
    if (!$f) {
        if ($que === 'delete' || $nivel === 'suyo' || ($enlaza && deLosSuyos($saga, $uid, $ruta, $op->datos ?? null))) return;
        throw new Fallo('permiso', TXT_PERMISO);
    }
    if ($nivel === 'suyo' && $f['autor'] === $uid) return;
    $antes = json_decode((string) $f['datos']);
    if ($enlaza && deLosSuyos($saga, $uid, $ruta, $antes)) return;
    if ($que !== 'delete' && $antes instanceof stdClass) {
        // a free laboratory, taken for one of theirs
        if ($seccion === 'laboratorios' && ($antes->dueno ?? '') === '' && is_string($op->datos->dueno ?? null) && esPropio($saga, $uid, $op->datos->dueno)) return;
    }
    if ($seccion === 'armeria' && $antes instanceof stdClass) {
        // what one of theirs carries, and taking from the armoury (only «donde» changes) what theirs will carry
        $suyos = nombresDe($saga, $uid);
        $donde = trim((string) ($antes->donde ?? ''));
        if (in_array($donde, $suyos, true)) return;
        if ($que === 'update' && !array_diff(array_keys((array) $op->datos), ['donde', 'actualizado', 'por'])
            && ($donde === '' || preg_match('/^en la armer/iu', $donde)) && in_array($op->datos->donde ?? null, $suyos, true)) return;
    }
    throw new Fallo('permiso', TXT_PERMISO);
}
/* de saga/estado un jugador no cambia nada: queda como estaba, salvo la ficha de la alianza (si «ficha» es «todo») o las fuentes de vis
   (si «fuentes» es «todo»: alianza.js, anadeFuentesVis). Los permisos, nunca */
function estadoIntacto(string $saga, stdClass $datos): stdClass {
    $e = estadoSaga($saga);
    $p = permisosDe($e);
    $ficha = $datos->ficha ?? null;
    $nuevas = $ficha instanceof stdClass && is_array($ficha->fin->visf ?? null) ? $ficha->fin->visf : [];
    $habia = is_array($e->ficha->fin->visf ?? null) ? $e->ficha->fin->visf : [];
    if ($p['ficha'] === 'todo' && $ficha instanceof stdClass) $e->ficha = $ficha;
    elseif ($ficha instanceof stdClass && is_array($ficha->fin->visf ?? null) && json_encode($nuevas) !== json_encode($habia)) {
        if ($p['fuentes'] !== 'todo') { if (count($nuevas) > count($habia)) throw new Fallo('permiso', TXT_PERMISO); }
        // (with no sheet saved yet, the one the page shows is saved, with its new sources)
        elseif (!(($e->ficha ?? null) instanceof stdClass)) $e->ficha = $ficha;
        else {
            if (!(($e->ficha->fin ?? null) instanceof stdClass)) $e->ficha->fin = new stdClass();
            $e->ficha->fin->visf = $nuevas;
        }
    }
    foreach (['actualizado', 'por'] as $k) if (property_exists($datos, $k)) $e->$k = $datos->$k;
    return $e;
}
/* la ficha base cerrada (cerrada distinto de false) solo la reabre el máster: un jugador no pasa «cerrada» a false ni «publicado» a false */
function fichaCerradaIntacta(string $saga, string $ruta, stdClass $datos): stdClass {
    $reabre = property_exists($datos, 'cerrada') && $datos->cerrada === false;
    $despublica = property_exists($datos, 'publicado') && $datos->publicado === false;
    if (!$reabre && !$despublica) return $datos;
    $f = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
    $v = $f === false ? null : json_decode($f);
    if (!($v instanceof stdClass)) return $datos;   // (a new sheet: it starts as its player leaves it, unpublished)
    if ($reabre && !(property_exists($v, 'cerrada') && $v->cerrada === false)) { if (property_exists($v, 'cerrada')) $datos->cerrada = $v->cerrada; else unset($datos->cerrada); }
    // (a published character is not hidden again by its player: that would open its sheet)
    if ($despublica && (!property_exists($v, 'publicado') || $v->publicado !== false)) { if (property_exists($v, 'publicado')) $datos->publicado = $v->publicado; else unset($datos->publicado); }
    return $datos;
}
/* un libro (summa, tractatus o realia) solo lo estudia un personaje por estación, y un texto de laboratorio solo lo usa uno (para aprender,
   descifrar o traducir): rules.js, lectoresDe y lectoresTexto. Aquí se mira también con dos personas guardando a la vez. No se mira en las
   estaciones ya pasadas (un personaje que se importa con las suyas) ni lo que la estación ya tenía */
function librosEst($d): array {
    if (!($d instanceof stdClass)) return [];
    $o = [];
    if (in_array($d->tipo ?? '', ['Estudio: summa', 'Estudio: tractatus'], true) && is_string($d->libro ?? null) && $d->libro !== '') $o[] = 'libro ' . $d->libro;
    // (los que copia: copialibro.js)
    if (($d->tipo ?? '') === 'Copiar un libro' && is_array($d->cop->libros ?? null)) foreach ($d->cop->libros as $x) if (is_string($x->id ?? null) && $x->id !== '') $o[] = 'libro ' . $x->id;
    $l = $d->lab ?? null;
    if ($l instanceof stdClass && in_array($l->tipo ?? '', ['aprender', 'descifrar', 'traducir'], true)) {
        foreach (is_array($l->textos ?? null) ? $l->textos : [$l->texto ?? ''] as $x) {
            $id = $x instanceof stdClass ? ($x->id ?? '') : $x;
            if (is_string($id) && $id !== '') $o[] = 'texto ' . $id;
        }
    }
    return $o;
}
function libroLibre(string $saga, string $ruta, stdClass $datos): void {
    $usa = librosEst($datos);
    if (!$usa || !preg_match('/--(-?\d+)-([1-4])$/', $ruta, $m)) return;
    $hoy = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$saga])->fetchColumn());
    if ($hoy instanceof stdClass && isset($hoy->anio, $hoy->est) && (int) $m[1] * 4 + (int) $m[2] < (int) $hoy->anio * 4 + (int) $hoy->est) return;
    $otros = [];
    foreach (consulta("SELECT ruta, datos FROM docs WHERE saga = ? AND ruta LIKE ?", [$saga, 'avance/%' . $m[0]])->fetchAll() as $f) {
        $suyos = librosEst(json_decode((string) $f['datos']));
        if ($f['ruta'] === $ruta) $usa = array_diff($usa, $suyos);
        else $otros[substr($f['ruta'], 7, -strlen($m[0]))] = $suyos;
    }
    foreach ($otros as $pj => $suyos) if (array_intersect($usa, $suyos) && personajeDe($saga, (string) $pj)) throw new Fallo('ocupado', 'Otro personaje usa ese libro o ese texto esa estación.');
}
/* de qué magos entiende las notas cifradas (cifras; js/app/saga/cifras.js) lo escribe el máster: lo que guarde un jugador lo deja como estaba */
function cifrasIntactas(string $saga, string $ruta, stdClass $datos): stdClass {
    $f = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
    $v = $f === false ? null : json_decode($f);
    if ($v instanceof stdClass && property_exists($v, 'cifras')) $datos->cifras = $v->cifras;
    else unset($datos->cifras);
    return $datos;
}
/* los personajes de esta cuenta (los que creó o le asignó el máster) y los grogs que puede elegir; al máster, todos (los grogs por elegir los ve él mismo) */
function mios(array $saga, string $rol, string $uid): array {
    $ids = [];
    foreach (consulta("SELECT ruta, autor FROM docs WHERE saga = ? AND ruta LIKE 'personajes/%'", [$saga['id']]) as $f)
        if ($rol === 'master' || $f['autor'] === $uid) $ids[] = substr($f['ruta'], 11);
    // (what this account has made in the sections with permissions: «Solo lo suyo»)
    $suyo = $rol === 'master' ? [] : array_values(array_filter(consulta('SELECT ruta FROM docs WHERE saga = ? AND autor = ?', [$saga['id'], $uid])->fetchAll(PDO::FETCH_COLUMN), fn($r) => isset(SECCION_DE[(string) strstr($r, '/', true)])));
    return ['mios' => $ids, 'suyo' => $suyo, 'grogs' => $rol === 'master' ? [] : grogsPorElegir($saga['id'])];
}

/* lo que decide quién vota en el concilio (votoPermitido: de cada miembro, su cuenta, censura, expulsión y estado) solo lo cambia un
   máster: lo que un jugador guarde en saga/estado se queda en eso como estaba, y un miembro que añada un jugador no lleva cuenta */
function votoIntacto(string $saga, stdClass $datos): stdClass {
    $L = $datos->ficha->gob->miembros ?? null;
    if (!is_array($L)) return $datos;
    $e = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$saga])->fetchColumn());
    $antes = [];
    foreach (($e->ficha->gob->miembros ?? []) as $x) if (isset($x->id)) $antes[(string) $x->id] = $x;
    foreach ($L as $m) {
        if (!($m instanceof stdClass)) continue;
        $a = isset($m->id) ? ($antes[(string) $m->id] ?? null) : null;
        foreach (['cuenta', 'censura', 'expulsado', 'estado'] as $k) {
            if ($a && property_exists($a, $k)) $m->$k = $a->$k;
            else unset($m->$k);
        }
    }
    return $datos;
}

/* whether a document of the saga (not an image) names the image retratos/{id}: by its id, which is random and long enough
   (searched alone, so that it is found also where the bar was written \/) */
function imagenUsada(string $saga, string $ruta): bool {
    $id = substr($ruta, strlen('retratos/'));
    if (!preg_match('/^[a-z0-9]{8,40}$/', $id)) return true;
    return consulta("SELECT 1 FROM docs WHERE saga = ? AND ruta NOT LIKE 'retratos/%' AND datos LIKE ? LIMIT 1", [$saga, '%' . $id . '%'])->fetchColumn() !== false;
}

/* of these images (retratos/{id}), the ones some document of the saga names: one search for all of them */
function imagenesUsadas(string $saga, array $rutas): array {
    $ids = [];
    foreach (array_unique($rutas) as $r) {
        $id = substr($r, strlen('retratos/'));
        $ids[$r] = preg_match('/^[a-z0-9]{8,40}$/', $id) ? $id : null;
    }
    $usadas = [];
    foreach ($ids as $r => $id) if ($id === null) $usadas[$r] = true;
    $buscar = array_values(array_filter($ids));
    if (!$buscar) return $usadas;
    $st = consulta("SELECT datos FROM docs WHERE saga = ? AND ruta NOT LIKE 'retratos/%' AND (" . implode(' OR ', array_fill(0, count($buscar), 'datos LIKE ?')) . ')',
        array_merge([$saga], array_map(fn($id) => '%' . $id . '%', $buscar)));
    foreach ($st as $f) foreach ($ids as $r => $id) if ($id !== null && !isset($usadas[$r]) && strpos($f['datos'], $id) !== false) $usadas[$r] = true;
    return $usadas;
}

/* the images of the saga that nothing names (left over from an import, a save that failed halfway…), uploaded more than an hour ago
   (not one that is just being saved): how many and how much they take up; with $p['borrar'], they are deleted */
function imagenesSueltas(array $saga, array $p): array {
    $todo = implode("\n", consulta("SELECT datos FROM docs WHERE saga = ? AND ruta NOT LIKE 'retratos/%'", [$saga['id']])->fetchAll(PDO::FETCH_COLUMN));
    $arc = consulta('SELECT datos FROM archivos WHERE saga = ?', [$saga['id']])->fetchColumn();
    if (is_string($arc)) $todo .= "\n" . $arc;
    $limite = ahora() - 3600 * 1000;
    $sueltas = []; $bytes = 0;
    foreach (consulta("SELECT ruta, actualizado, LENGTH(datos) AS n FROM docs WHERE saga = ? AND ruta LIKE 'retratos/%'", [$saga['id']])->fetchAll() as $f) {
        $id = substr($f['ruta'], strlen('retratos/'));
        if ((int) $f['actualizado'] > $limite || $id === '' || strpos($todo, $id) !== false) continue;
        $sueltas[] = $f['ruta']; $bytes += (int) $f['n'];
    }
    if (!empty($p['borrar']) && $sueltas) {
        // (each checked again with the saga locked: one that someone named meanwhile stays)
        $sueltas = transaccion(function () use ($saga, $sueltas) {
            bloquear($saga['id']);
            $hechas = [];
            foreach ($sueltas as $r) if (!imagenUsada($saga['id'], $r)) { aPapelera($saga['id'], $r, ahora()); consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $r]); $hechas[] = $r; }
            subirRev($saga['id']);
            return $hechas;
        });
    }
    return ['n' => count($sueltas), 'bytes' => $bytes, 'borradas' => !empty($p['borrar'])];
}

function archivo(array $saga): Crudo {
    $a = consulta('SELECT datos FROM archivos WHERE saga = ?', [$saga['id']])->fetchColumn();
    if ($a === false) return new Crudo('{"archivo":null}');
    return new Crudo('{"rev":' . json_encode($saga['archivo_rev']) . ',"archivo":' . $a . '}');
}

/* qué hay en la saga, por clases, para avisar de lo que se perdería al eliminarla */
function resumenSaga(array $saga): array {
    $n = [];
    foreach (consulta('SELECT ruta FROM docs WHERE saga = ?', [$saga['id']])->fetchAll(PDO::FETCH_COLUMN) as $r) {
        $c = strpos($r, '/') === false ? $r : substr($r, 0, strpos($r, '/'));
        $n[$c] = ($n[$c] ?? 0) + 1;
    }
    $arc = consulta('SELECT datos FROM archivos WHERE saga = ?', [$saga['id']])->fetchColumn();
    $hojas = 0;
    if (is_string($arc) && $arc !== '') { $a = json_decode($arc, true); $hojas = is_array($a) && isset($a['docs']) && is_array($a['docs']) ? count($a['docs']) : 1; }
    return ['docs' => $n, 'hojas' => $hojas, 'miembros' => (int) consulta('SELECT COUNT(*) FROM miembros WHERE saga = ?', [$saga['id']])->fetchColumn()];
}

/* elimina la saga para siempre: sus documentos, su archivo y sus miembros. Solo la pide un máster (o un administrador) */
function eliminarSaga(array $saga): array {
    transaccion(function () use ($saga) {
        foreach (['docs', 'archivos', 'miembros', 'papelera', 'copias', 'historial'] as $t) consulta("DELETE FROM $t WHERE saga = ?", [$saga['id']]);
        consulta('DELETE FROM sagas WHERE id = ?', [$saga['id']]);
    });
    return ['ok' => true];
}

/* la copia de la saga: sus documentos y, si tiene, su archivo (las hojas de cálculo traídas de Drive), que «importar» vuelve a poner */
function exportar(array $saga): Crudo {
    $trozos = [];
    foreach (consulta('SELECT ruta, datos FROM docs WHERE saga = ?', [$saga['id']]) as $f) $trozos[] = json_encode($f['ruta'], JSON_OUT) . ':' . $f['datos'];
    return archivoSaga($saga, ahora(), $trozos);
}
/* el archivo de «exportar» y «bajarCopia»; trozos: «"ruta":datos» */
function archivoSaga(array $saga, int $fecha, array $trozos): Crudo {
    $info = ['nombre' => $saga['nombre'], 'alianza' => $saga['alianza'], 'anio' => (int) $saga['anio'], 'est' => (int) $saga['est'], 'aura' => (int) $saga['aura']];
    $arc = consulta('SELECT datos FROM archivos WHERE saga = ?', [$saga['id']])->fetchColumn();
    return new Crudo('{"formato":"europa-mitica/1","saga":' . json_encode($info, JSON_OUT) . ',"fecha":' . $fecha . ',"docs":{' . implode(',', $trozos) . '}'
        . (is_string($arc) && $arc !== '' ? ',"archivo":' . $arc : '') . '}');
}

/* importar: «reemplazar» vacía antes la saga (sin perder de quién era cada documento); si no, junta lo importado con lo que hay */
function importar(array $saga, array $u, array $p): array {
    $docs = $p['docs'] ?? new stdClass();
    if (!($docs instanceof stdClass)) throw new Fallo('peticion', 'Datos no válidos.');
    foreach ($docs as $ruta => $d) {
        if (!preg_match(RUTA_OK, (string) $ruta)) throw new Fallo('ruta', 'Ruta no permitida: ' . $ruta);
        if (!($d instanceof stdClass)) throw new Fallo('peticion', 'Datos no válidos en ' . $ruta);
    }
    return transaccion(function () use ($saga, $u, $docs, $p) {
        bloquear($saga['id']);
        $autores = [];
        if (!empty($p['reemplazar'])) {
            // (first a copy of what there is, and its pictures to the bin, so that it can all be brought back)
            if (consulta('SELECT 1 FROM docs WHERE saga = ? LIMIT 1', [$saga['id']])->fetchColumn() !== false) copiar($saga['id'], 'antes de importar');
            foreach (consulta("SELECT ruta FROM docs WHERE saga = ? AND ruta LIKE 'retratos/%'", [$saga['id']])->fetchAll(PDO::FETCH_COLUMN) as $img)
                if (!isset($docs->$img)) aPapelera($saga['id'], $img, ahora());
            foreach (consulta('SELECT ruta, autor FROM docs WHERE saga = ?', [$saga['id']]) as $f) $autores[$f['ruta']] = $f['autor'];
            consulta('DELETE FROM docs WHERE saga = ?', [$saga['id']]);
        }
        $t = ahora(); $n = 0;
        // (the pictures the documents it overwrites named: if after the import nothing names them, away, as when a page changes them)
        $viejas = [];
        if (empty($p['reemplazar'])) foreach ($docs as $ruta => $d) {
            $antes = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], (string) $ruta])->fetchColumn();
            if (is_string($antes) && preg_match_all('#retratos/[a-z0-9]{8,40}#', $antes, $m)) foreach ($m[0] as $x) $viejas[$x] = true;
        }
        foreach ($docs as $ruta => $d) { guardarDoc($saga['id'], (string) $ruta, json_encode($d, JSON_OUT), $t, $autores[(string) $ruta] ?? null); $n++; }
        foreach (array_keys($viejas) as $img) if (!isset($docs->$img) && !imagenUsada($saga['id'], $img)) { aPapelera($saga['id'], $img, $t); consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $img]); }
        if (!empty($p['archivo'])) {
            consulta('REPLACE INTO archivos (saga, datos) VALUES (?, ?)', [$saga['id'], json_encode($p['archivo'], JSON_OUT)]);
            consulta('UPDATE sagas SET archivo_rev = ? WHERE id = ?', [(string) ahora(), $saga['id']]);
        }
        return ['ok' => true, 'n' => $n, 'rev' => subirRev($saga['id'])];
    });
}

/* ============================================================== imágenes borradas */
function aPapelera(string $saga, string $ruta, int $t): void {
    if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn() === false) return;
    consulta('DELETE FROM papelera WHERE saga = ? AND ruta = ?', [$saga, $ruta]);
    consulta('INSERT INTO papelera (saga, ruta, borrado, datos) SELECT saga, ruta, ?, datos FROM docs WHERE saga = ? AND ruta = ?', [$t, $saga, $ruta]);
}
/* las imágenes (retratos/{id}) que nombra un documento */
function imagenesDe(string $json): array {
    preg_match_all('#retratos\\\\?/([A-Za-z0-9_\-]{1,60})#', $json, $m);
    return array_values(array_unique(array_map(fn($id) => 'retratos/' . $id, $m[1])));
}
/* de la papelera a la saga, las que falten */
function recuperaImagenes(string $saga, array $rutas, int $t): void {
    foreach ($rutas as $r) {
        if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga, $r])->fetchColumn() !== false) continue;
        $d = consulta('SELECT datos FROM papelera WHERE saga = ? AND ruta = ?', [$saga, $r])->fetchColumn();
        if ($d === false) continue;
        guardarDoc($saga, $r, (string) $d, $t);
        consulta('DELETE FROM papelera WHERE saga = ? AND ruta = ?', [$saga, $r]);
    }
}

/* ============================================================== copias de la saga
   Todos sus documentos con su autor, menos las imágenes (van a la papelera al borrarse), las tiradas y la mesa; comprimidos si hay
   zlib (en base64; sin comprimir empiezan por «{»). Se hace una sola al día, antes del primer cambio, y a mano o antes de
   restaurar o de importar reemplazando */
function copiar(string $saga, string $motivo): int {
    $docs = $autores = [];
    foreach (consulta("SELECT ruta, autor, datos FROM docs WHERE saga = ? AND ruta NOT LIKE 'retratos/%' AND ruta NOT LIKE 'tiradas/%' AND ruta NOT LIKE 'mesa/%'", [$saga]) as $f) {
        $k = json_encode($f['ruta'], JSON_OUT);
        $docs[] = $k . ':' . $f['datos'];
        $autores[] = $k . ':' . json_encode($f['autor']);
    }
    $datos = '{"docs":{' . implode(',', $docs) . '},"autores":{' . implode(',', $autores) . '}}';
    if (function_exists('gzencode')) $datos = base64_encode((string) gzencode($datos, 6));
    $creada = ahora();
    $id = max($creada * 1000, (int) consulta('SELECT MAX(id) FROM copias WHERE saga = ?', [$saga])->fetchColumn() + 1);
    consulta('INSERT INTO copias (saga, id, creada, motivo, bytes, docs, datos) VALUES (?, ?, ?, ?, ?, ?, ?)', [$saga, $id, $creada, $motivo, strlen($datos), count($docs), $datos]);
    // the old ones go: the daily ones on one side and the rest on the other
    foreach (["motivo = 'diaria'" => COPIAS_DIARIAS, "motivo <> 'diaria'" => COPIAS_OTRAS] as $cual => $n)
        foreach (array_slice(consulta("SELECT id FROM copias WHERE saga = ? AND $cual ORDER BY id DESC", [$saga])->fetchAll(PDO::FETCH_COLUMN), $n) as $viejo)
            consulta('DELETE FROM copias WHERE saga = ? AND id = ?', [$saga, $viejo]);
    return $id;
}
/* la primera escritura de cada día (hora del servidor) copia la saga antes de cambiarla. Si no se puede, se guarda igual (y no se
   vuelve a intentar en una hora, para no frenar cada escritura) */
function copiaDiaria(string $saga): void {
    try {
        $hay = fn() => consulta("SELECT 1 FROM copias WHERE saga = ? AND id >= ? AND motivo = 'diaria' LIMIT 1", [$saga, strtotime('today') * 1000000])->fetchColumn() !== false;
        if ($hay()) return;
        $k = 'cf:' . substr(sha1($saga), 0, 30);
        if ((int) ajuste($k) > ahora() - 3600000) return;
        try {
            transaccion(function () use ($saga, $hay) { bloquear($saga); if (!$hay()) copiar($saga, 'diaria'); });
        } catch (Throwable $e) {
            ponerAjuste($k, (string) ahora());
            throw $e;
        }
    } catch (Throwable $e) {
        error_log('Europa Mítica: no se pudo hacer la copia diaria de ' . $saga . ': ' . $e);
    }
}
function listarCopias(array $saga): array {
    $l = consulta('SELECT id, creada, motivo, bytes, docs FROM copias WHERE saga = ? ORDER BY id DESC', [$saga['id']])->fetchAll();
    return ['copias' => array_map(fn($c) => ['id' => (int) $c['id'], 'creada' => (int) $c['creada'], 'motivo' => $c['motivo'], 'bytes' => (int) $c['bytes'], 'docs' => (int) $c['docs']], $l)];
}
function crearCopia(array $saga): array {
    return ['ok' => true, 'id' => transaccion(function () use ($saga) { bloquear($saga['id']); return copiar($saga['id'], 'mano'); })];
}
/* [cuándo se hizo, {docs, autores}] */
function leerCopia(string $saga, $id): array {
    $f = consulta('SELECT creada, datos FROM copias WHERE saga = ? AND id = ?', [$saga, (int) $id])->fetch();
    if (!$f) throw new Fallo('no_encontrado', 'Esa copia ya no está.');
    $d = (string) $f['datos'];
    if ($d !== '' && $d[0] !== '{') {
        if (!function_exists('gzdecode')) throw new Fallo('config', 'La copia está comprimida y a este PHP le falta zlib.');
        $d = (string) gzdecode((string) base64_decode($d));
    }
    $c = json_decode($d);
    if (!($c instanceof stdClass) || !(($c->docs ?? null) instanceof stdClass)) throw new Fallo('interno', 'La copia está estropeada.');
    return [(int) $f['creada'], $c];
}
/* la saga vuelve a como estaba en la copia (antes se copia como está): documentos y autores, y las imágenes que nombren y falten.
   Las imágenes, las tiradas y la mesa de ahora no se tocan */
function restaurarCopia(array $saga, array $p): array {
    return transaccion(function () use ($saga, $p) {
        bloquear($saga['id']);
        [, $c] = leerCopia($saga['id'], $p['id'] ?? 0);
        copiar($saga['id'], 'antes de restaurar');
        $t = ahora(); $n = 0; $imagenes = [];
        consulta("DELETE FROM docs WHERE saga = ? AND ruta NOT LIKE 'retratos/%' AND ruta NOT LIKE 'tiradas/%' AND ruta NOT LIKE 'mesa/%'", [$saga['id']]);
        foreach ($c->docs as $ruta => $d) {
            $json = json_encode($d, JSON_OUT);
            guardarDoc($saga['id'], (string) $ruta, $json, $t, $c->autores->$ruta ?? null);
            foreach (imagenesDe($json) as $img) $imagenes[$img] = true;
            $n++;
        }
        recuperaImagenes($saga['id'], array_keys($imagenes), $t);
        return ['ok' => true, 'n' => $n, 'rev' => subirRev($saga['id'])];
    });
}
/* la copia como archivo, igual que «exportar», con las imágenes que aún estén (en la saga o en la papelera) */
function bajarCopia(array $saga, array $p): Crudo {
    [$creada, $c] = leerCopia($saga['id'], $p['id'] ?? 0);
    $trozos = $imagenes = [];
    foreach ($c->docs as $ruta => $d) {
        $json = json_encode($d, JSON_OUT);
        $trozos[] = json_encode((string) $ruta, JSON_OUT) . ':' . $json;
        foreach (imagenesDe($json) as $img) $imagenes[$img] = true;
    }
    foreach (array_keys($imagenes) as $img) {
        $d = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $img])->fetchColumn();
        if ($d === false) $d = consulta('SELECT datos FROM papelera WHERE saga = ? AND ruta = ?', [$saga['id'], $img])->fetchColumn();
        if ($d !== false) $trozos[] = json_encode($img, JSON_OUT) . ':' . $d;
    }
    return archivoSaga($saga, $creada, $trozos);
}

/* ============================================================== historial de las fichas */
/* guarda cómo estaba una ficha antes de cambiarla: los guardados seguidos de una cuenta cuentan como uno (se apunta otra vez si
   el último apunte es de otra o de hace más de 10 minutos); al borrarla ($siempre), se apunta */
function apunta(string $saga, string $ruta, string $antes, string $uid, int $t, bool $siempre = false): void {
    $u = consulta('SELECT id, t, usuario FROM historial WHERE saga = ? AND ruta = ? ORDER BY id DESC LIMIT 1', [$saga, $ruta])->fetch();
    if (!$siempre && $u && $u['usuario'] === $uid && $t - (int) $u['t'] <= 600000) return;
    $de = consulta('SELECT autor FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
    consulta('INSERT INTO historial (saga, ruta, id, t, usuario, autor, datos) VALUES (?, ?, ?, ?, ?, ?, ?)', [$saga, $ruta, max($t * 1000, $u ? (int) $u['id'] + 1 : 0), $t, $uid, $de === false ? null : $de, $antes]);
    foreach (array_slice(consulta('SELECT id FROM historial WHERE saga = ? AND ruta = ? ORDER BY id DESC', [$saga, $ruta])->fetchAll(PDO::FETCH_COLUMN), MAX_VERSIONES) as $viejo)
        consulta('DELETE FROM historial WHERE saga = ? AND ruta = ? AND id = ?', [$saga, $ruta, $viejo]);
}
/* de quién era una ficha borrada (si sigue en la saga) */
function autorBorrada(string $saga, string $ruta): ?string {
    $a = consulta('SELECT autor FROM historial WHERE saga = ? AND ruta = ? ORDER BY id DESC LIMIT 1', [$saga, $ruta])->fetchColumn();
    return is_string($a) && $a !== '' && rolEn($saga, $a) ? $a : null;
}
/* el de una ficha lo ven los másteres y su jugador */
function veHistorial(array $saga, string $rol, string $uid, string $ruta): void {
    if (!str_starts_with($ruta, 'personajes/') || !preg_match(RUTA_OK, $ruta)) throw new Fallo('ruta', 'Solo las fichas tienen historial.');
    if ($rol === 'master') return;
    $f = personajeDe($saga['id'], substr($ruta, 11));
    if (!$f || $f['autor'] !== $uid || porElegir($f['datos'])) throw new Fallo('permiso', 'El historial de esa ficha solo lo ven su jugador y el máster.');
}
/* {ruta}: sus versiones, de la más nueva a la más vieja; sin ruta (máster), las fichas borradas con su última versión */
function verHistorial(array $saga, string $rol, string $uid, array $p): array {
    $sql = 'SELECT h.id, h.t, h.datos, u.nombre AS quien FROM historial h LEFT JOIN usuarios u ON u.id = h.usuario WHERE h.saga = ? AND h.ruta = ?';
    $ruta = (string) ($p['ruta'] ?? '');
    if ($ruta !== '') {
        veHistorial($saga, $rol, $uid, $ruta);
        $l = consulta($sql . ' ORDER BY h.id DESC', [$saga['id'], $ruta])->fetchAll();
        return ['versiones' => array_map(fn($v) => ['id' => (int) $v['id'], 't' => (int) $v['t'], 'quien' => (string) $v['quien'], 'bytes' => strlen($v['datos'])], $l)];
    }
    if ($rol !== 'master') throw new Fallo('permiso', 'Solo el máster ve las fichas borradas.');
    $o = [];
    $ult = consulta("SELECT ruta, MAX(id) AS id FROM historial WHERE saga = ? AND ruta LIKE 'personajes/%' AND ruta NOT IN (SELECT ruta FROM docs WHERE saga = ?) GROUP BY ruta ORDER BY MAX(id) DESC", [$saga['id'], $saga['id']])->fetchAll();
    foreach ($ult as $b) {
        $v = consulta($sql . ' AND h.id = ?', [$saga['id'], $b['ruta'], $b['id']])->fetch();
        $o[] = ['ruta' => $b['ruta'], 'nombre' => (string) (json_decode((string) $v['datos'])->nombre ?? ''), 't' => (int) $v['t'], 'quien' => (string) $v['quien'], 'id' => (int) $v['id']];
    }
    return ['borradas' => $o];
}
/* las estaciones que se borraron a la vez que una ficha (con 10 minutos de margen): {ruta: datos}, en JSON */
function estacionesBorradas(string $saga, string $pj, int $t): string {
    $o = [];
    $ini = 'avance/' . $pj . '--';
    $l = consulta('SELECT ruta, datos FROM historial WHERE saga = ? AND ruta >= ? AND ruta < ? AND t BETWEEN ? AND ? ORDER BY id DESC', [$saga, $ini, 'avance/' . $pj . '-.', $t - 600000, $t + 600000])->fetchAll();
    foreach ($l as $f) {
        if (isset($o[$f['ruta']]) || strrpos($f['ruta'], '--') !== strlen($ini) - 2) continue;
        if (consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga, $f['ruta']])->fetchColumn() !== false) continue;
        $o[$f['ruta']] = json_encode($f['ruta'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . ':' . $f['datos'];
    }
    return '{' . implode(',', $o) . '}';
}
/* una versión de una ficha; la de una ficha borrada, para el máster, con sus estaciones */
function verVersion(array $saga, string $rol, string $uid, array $p): Crudo {
    $ruta = (string) ($p['ruta'] ?? '');
    veHistorial($saga, $rol, $uid, $ruta);
    $d = consulta('SELECT t, datos FROM historial WHERE saga = ? AND ruta = ? AND id = ?', [$saga['id'], $ruta, (int) ($p['id'] ?? 0)])->fetch();
    if (!$d) throw new Fallo('no_encontrado', 'Esa versión ya no está.');
    $borrada = $rol === 'master' && consulta('SELECT 1 FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn() === false;
    return new Crudo('{"datos":' . $d['datos'] . ($borrada ? ',"estaciones":' . estacionesBorradas($saga['id'], substr($ruta, 11), (int) $d['t']) : '') . '}');
}

/* ============================================================== ayudas de juego: ediciones de los administradores
   Las ayudas (data/ayudas.json) son iguales para todas las sagas; un administrador puede cambiar cualquier celda de sus tablas.
   Los cambios se guardan aparte (aquí) y la web los aplica encima de los datos al cargar, también para los invitados. */
const SAGA_GLOBAL = '_global';
const RUTA_AYUDAS = 'ayudas/ediciones';

function ayudasLeer(): Crudo {
    $d = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [SAGA_GLOBAL, RUTA_AYUDAS])->fetchColumn();
    return new Crudo($d === false ? '{"e":{}}' : (string) $d);
}

/* cambios: [{k: «documento|hoja|tabla», i: fila, n: nombre original de la fila, c: columna, v: texto nuevo (null: quitar el cambio)}] */
function ayudasEscribir(array $u, array $p): array {
    if (!$u['admin']) throw new Fallo('permiso', 'Solo un administrador puede editar las ayudas de juego.');
    $cambios = $p['cambios'] ?? null;
    if (!is_array($cambios) || !$cambios) throw new Fallo('peticion', 'No hay nada que guardar.');
    if (count($cambios) > 100) throw new Fallo('peticion', 'Demasiados cambios a la vez.');
    foreach ($cambios as $c) {
        $k = (string) ($c->k ?? ''); $col = (string) ($c->c ?? '');
        $v = $c->v ?? null;
        if (!preg_match('#^[A-Za-z0-9._|-]{1,120}$#', $k) || $col === '' || mb_strlen($col) > 40 || !is_int($c->i ?? null) || $c->i < 0 || $c->i > 20000
            || mb_strlen((string) ($c->n ?? '')) > 300 || ($v !== null && (!is_string($v) || mb_strlen($v) > 30000)))
            throw new Fallo('peticion', 'Cambio no válido.');
    }
    $t = ahora();
    return transaccion(function () use ($u, $cambios, $t) {
        // (the row locked until the end, in MySQL: two administrators at once do not lose one of the two edits; SQLite already locks)
        $d = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?' . (driver() === 'sqlite' ? '' : ' FOR UPDATE'), [SAGA_GLOBAL, RUTA_AYUDAS])->fetchColumn();
        $e = $d === false ? [] : ((json_decode((string) $d, true)['e'] ?? []) ?: []);
        foreach ($cambios as $c) {
            $clave = $c->k . '|' . $c->i . '|' . $c->c;
            if (($c->v ?? null) === null) { unset($e[$clave]); continue; }
            $e[$clave] = ['k' => $c->k, 'i' => $c->i, 'n' => (string) ($c->n ?? ''), 'c' => $c->c, 'v' => $c->v, 'por' => $u['id'], 't' => $t];
        }
        guardarDoc(SAGA_GLOBAL, RUTA_AYUDAS, json_encode(['e' => (object) $e, 't' => $t], JSON_OUT), $t, $u['id']);
        return ['ok' => true, 'n' => count($e), 't' => $t];
    });
}

/* $p: lo que manda la web; los valores sueltos son texto, número o lista, y los objetos son stdClass (así {} sigue siendo {}) */
function atender(array $p) {
    try {
        switch ($p['accion'] ?? '') {
            // cuentas
            case 'registrar': return registrar($p);
            case 'entrar': return entrar($p);
            case 'recuperar': return recuperar($p);
            case 'restablecer': return restablecer($p);
            case 'perfil': return ['perfil' => perfil(sesion($p['token'] ?? ''))];
            case 'actualizarPerfil': return actualizarPerfil(sesion($p['token'] ?? ''), $p);
            case 'preferencias': return preferencias(sesion($p['token'] ?? ''), $p);
            case 'cambiarPassword': return cambiarPassword(sesion($p['token'] ?? ''), $p);
            case 'cerrarSesiones': return cerrarSesiones(sesion($p['token'] ?? ''));
            case 'contenido': return contenido(sesion($p['token'] ?? ''));
            case 'crear': return crear(sesion($p['token'] ?? ''), $p);
            case 'unirse': return unirse(sesion($p['token'] ?? ''), $p);
            // ayudas de juego (las leen todos, también sin cuenta; las escribe un administrador)
            case 'ayudasLeer': return ayudasLeer();
            case 'ayudasEscribir': return ayudasEscribir(sesion($p['token'] ?? ''), $p);
            // una saga
            case 'info':
                [$s, $rol, $u] = acceso($p);
                return ['saga' => publica($s), 'rol' => $rol] + (conVista($p) ? ['vista' => ['id' => $u['id'], 'usuario' => $u['usuario'], 'nombre' => $u['nombre'], 'avatar' => $u['avatar'] ?: null]] : []);
            case 'leer': [$s, $rol, $u] = acceso($p); return leer($s, $p, $rol, $u['id']);
            case 'escribir': [$s, $rol, $u] = acceso($p); return escribir($s, $u, $p['ops'] ?? null, $rol);
            case 'archivo': [$s] = acceso($p); return archivo($s);
            case 'exportar': [$s] = acceso($p, 'master'); return exportar($s);
            case 'copias': [$s] = acceso($p, 'master'); return listarCopias($s);
            case 'crearCopia': [$s] = acceso($p, 'master'); return crearCopia($s);
            case 'restaurarCopia': [$s] = acceso($p, 'master'); return restaurarCopia($s, $p);
            case 'bajarCopia': [$s] = acceso($p, 'master'); return bajarCopia($s, $p);
            case 'historial': [$s, $rol, $u] = acceso($p); return verHistorial($s, $rol, $u['id'], $p);
            case 'version': [$s, $rol, $u] = acceso($p); return verVersion($s, $rol, $u['id'], $p);
            case 'resumenSaga': [$s] = acceso($p, 'master'); return resumenSaga($s);
            case 'imagenesSueltas': [$s] = acceso($p, 'master'); return imagenesSueltas($s, $p);
            case 'eliminarSaga': [$s] = acceso($p, 'master'); return eliminarSaga($s);
            case 'importar': [$s, , $u] = acceso($p, 'master'); return importar($s, $u, $p);
            case 'miembros': [$s] = acceso($p); return miembros($s);
            case 'anadirMiembro': [$s] = acceso($p, 'master'); return anadirMiembro($s, $p);
            case 'cambiarRol': [$s] = acceso($p, 'master'); return cambiarRol($s, $p);
            case 'quitarMiembro': [$s, $rol, $u] = acceso($p); return quitarMiembro($s, $rol, $u, $p);
            case 'invitacion': [$s] = acceso($p, 'master'); return invitacion($s);
            case 'nuevaInvitacion': [$s] = acceso($p, 'master'); return nuevaInvitacion($s);
            case 'asignar': [$s] = acceso($p, 'master'); return asignar($s, $p);
            case 'autores': [$s] = acceso($p, 'master'); return autores($s);
            case 'elegirGrog': [$s, , $u] = acceso($p); return elegirGrog($s, $u, $p);
            case 'dar': [$s, $rol, $u] = acceso($p); return dar($s, $u, $p, $rol);
            case 'mios': [$s, $rol, $u] = acceso($p); return mios($s, $rol, $u['id']);
            default: return ['error' => 'accion', 'mensaje' => 'Acción desconocida.'];
        }
    } catch (Fallo $e) {
        return ['error' => $e->codigo, 'mensaje' => $e->getMessage()];
    } catch (Throwable $e) {
        error_log('Europa Mítica: ' . $e);
        return ['error' => 'interno', 'mensaje' => 'Error del servidor.'];
    }
}
