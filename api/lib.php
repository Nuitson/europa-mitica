<?php
/* Europa Mítica · servidor de la web (PHP + MySQL/SQLite).
   Cuentas de usuario (contraseña, perfil, avatar), pertenencia a sagas (máster o jugador) y los datos de cada saga.
   Cada saga es un conjunto de «documentos» (ruta → JSON): personajes/…, avance/…, vis/…, tesoreria/…, retratos/…, virtudes/…, textos/…, libros/…, armeria/…, cronica/…, alianzas/…, laboratorios/… y saga/estado.
   Los JSON se guardan y se devuelven tal cual (sin decodificar siempre), para que un objeto vacío {} no se convierta en una lista []. */
declare(strict_types=1);

const VERSION = '2026-11-27';
const ESQUEMA = '6';
/* las claves de los tribunales (las mismas que js/app/tribunales.js) */
const TRIBUNALES = ['hibernia', 'loch-leglean', 'stonehenge', 'normandia', 'rin', 'alpes', 'provenza', 'iberia', 'roma', 'tebas', 'levante', 'transilvania', 'novgorod'];
/* las sagas que puede llevar como máster una cuenta que no es administradora */
const MAX_SAGAS = 5;
const DIAS_SESION = 120;
const MAX_DOC = 2500000;        // un retrato reducido cabe de sobra
const MAX_AVATAR = 200000;      // caracteres del avatar (la web lo reduce a 256 px)
const RUTA_OK = '#^(personajes|avance|vis|tesoreria|retratos|virtudes|textos|libros|armeria|cronica|alianzas|laboratorios|partidas|pnotas|plantillas|lugares|secretos|concilio|votos)/[A-Za-z0-9_.\-]{1,120}$|^saga/estado$#';
const JSON_OUT = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;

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
    // images deleted in the last two days, so that «Deshacer» can bring them back (the page only has their address, not their bytes)
    $db->exec('CREATE TABLE IF NOT EXISTS papelera (saga VARCHAR(40) NOT NULL, ruta VARCHAR(150)' . $bin . ' NOT NULL, borrado BIGINT NOT NULL, datos LONGTEXT NOT NULL, PRIMARY KEY (saga, ruta))' . $fin);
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

/* [la saga, el rol de esta cuenta en ella, la cuenta] o falla */
function acceso(array $p, ?string $rolMinimo = null): array {
    $u = sesion($p['token'] ?? '');
    $saga = sagaPorId((string) ($p['saga'] ?? ''));
    $rol = $saga ? rolEn($saga['id'], $u['id']) : null;
    if ($saga && !$rol && $u['admin']) $rol = 'master';   // el administrador entra en cualquier saga como máster
    if (!$saga || !$rol) throw new Fallo('saga', 'No tienes acceso a esa saga.');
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
    $l = consulta('SELECT u.usuario, u.nombre, u.avatar, m.rol FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.saga = ?', [$saga['id']])->fetchAll();
    usort($l, fn($a, $b) => [$a['rol'] === 'master' ? 0 : 1, mb_strtolower($a['nombre'])] <=> [$b['rol'] === 'master' ? 0 : 1, mb_strtolower($b['nombre'])]);
    return ['miembros' => array_map(fn($m) => ['usuario' => $m['usuario'], 'nombre' => $m['nombre'], 'avatar' => $m['avatar'] ?: null, 'rol' => $m['rol']], $l)];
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
        WHERE d.autor = ? AND d.ruta NOT LIKE 'retratos/%' AND d.ruta <> 'saga/estado' ORDER BY d.actualizado DESC", [$u['id']]);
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

function leer(array $saga, array $p, string $rol = 'master', string $uid = ''): Crudo {
    $rev = $saga['rev'];
    if (!empty($p['rev']) && (string) $p['rev'] === $rev) return new Crudo(json_encode(['rev' => $rev, 'igual' => true]));
    $t = ahora();
    $desde = (int) ($p['desde'] ?? 0);
    $ocultos = ocultosPara($saga['id'], $rol, $uid);
    $ocultas = partidasOcultas($saga['id'], $rol, $uid) + secretosOcultos($saga['id'], $rol, $uid) + votosOcultos($saga['id'], $rol, $uid) + lugaresOcultos($saga['id'], $rol) + armeriaOculta($saga['id'], $rol, $uid);
    $reservadas = estacionesReservadas($saga['id'], $rol, $uid);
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
            foreach ($st as $f) if (!deOculto($f['ruta'], $ocultos) && !isset($ocultas[$f['ruta']])) { if (isset($reservadas[$f['ruta']])) $f['datos'] = sinSecreto($f['datos']); $trozos[] = trozoDoc($saga['id'], $f); $ts[$f['ruta']] = (int) $f['actualizado']; }
        }
        return new Crudo('{"docs":{' . implode(',', $trozos) . '},"ts":' . ($ts ? json_encode($ts, JSON_OUT) : '{}') . '}');
    }
    if ($desde) {
        $rutas = array_values(array_filter(array_column(consulta('SELECT ruta FROM docs WHERE saga = ?', [$saga['id']])->fetchAll(), 'ruta'), fn($r) => !deOculto($r, $ocultos) && !isset($ocultas[$r])));
        $st = consulta('SELECT ruta, ' . SQL_DATOS . ', actualizado FROM docs WHERE saga = ? AND actualizado >= ?', [$saga['id'], $desde - 120000]);
    } else {
        $st = consulta('SELECT ruta, ' . SQL_DATOS . ', actualizado FROM docs WHERE saga = ?', [$saga['id']]);
    }
    // (ts: when each document was last saved, its version: a write made on an older one is refused, see escribir)
    $ts = [];
    foreach ($st as $f) {
        if (deOculto($f['ruta'], $ocultos) || isset($ocultas[$f['ruta']])) continue;
        if (isset($ya[$f['ruta']]) && (int) $ya[$f['ruta']] === (int) $f['actualizado']) continue;
        if (isset($reservadas[$f['ruta']])) $f['datos'] = sinSecreto($f['datos']);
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
   la escribió o un máster; un secreto (secretos/) lo guardan los másteres, y el jugador al que va solo puede rellenarlo; las
   reuniones del concilio (concilio/) las convocan los másteres, y un jugador vota (votos/) solo por los miembros que lleva */
function escribir(array $saga, array $u, $ops, string $rol = 'master'): array {
    if (!is_array($ops) || !$ops) throw new Fallo('peticion', 'No hay nada que guardar.');
    if (count($ops) > 3000) throw new Fallo('peticion', 'Demasiados cambios a la vez.');
    foreach ($ops as $op) {
        $ruta = (string) ($op->ruta ?? '');
        if (!preg_match(RUTA_OK, $ruta)) throw new Fallo('ruta', 'Ruta no permitida: ' . $ruta);
        if (($op->op ?? '') !== 'delete' && !(($op->datos ?? null) instanceof stdClass)) throw new Fallo('peticion', 'Datos no válidos en ' . $ruta);
    }
    $t = ahora();
    return transaccion(function () use ($saga, $u, $ops, $t, $rol) {
        bloquear($saga['id']);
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
            }
            $img = str_starts_with($ruta, 'retratos/');
            if ($que === 'delete') {
                // an image goes to the bin for two days (to bring it back with «Deshacer»)
                if ($img) {
                    consulta('DELETE FROM papelera WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta]);
                    consulta('INSERT INTO papelera (saga, ruta, borrado, datos) SELECT saga, ruta, ?, datos FROM docs WHERE saga = ? AND ruta = ?', [$t, $saga['id'], $ruta]);
                    if (random_int(1, 20) === 1) consulta('DELETE FROM papelera WHERE borrado < ?', [$t - 2 * 86400 * 1000]);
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
            if ($que === 'update') {
                foreach ($datos as $k => $v) if ($k === '') throw new Fallo('peticion', 'Un campo sin nombre.');
                $actual = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $ruta])->fetchColumn();
                if ($actual === false) throw new Fallo('no_encontrado', 'No existe ' . $ruta);
                $nuevo = json_decode($actual);
                foreach ($datos as $k => $v) $nuevo->$k = $v;
                $datos = $nuevo;
            }
            if ($ruta === 'saga/estado' && $rol !== 'master') $datos = estadoIntacto($saga['id'], votoIntacto($saga['id'], $datos));
            if ($rol !== 'master' && str_starts_with($ruta, 'personajes/')) $datos = cifrasIntactas($saga['id'], $ruta, fichaCerradaIntacta($saga['id'], $ruta, $datos));
            if (str_starts_with($ruta, 'avance/')) libroLibre($saga['id'], $ruta, $datos);
            guardarDoc($saga['id'], $ruta, json_encode($datos, JSON_OUT), $t, $u['id']);
            $escritas[$ruta] = true;
        }
        return ['ok' => true, 'rev' => subirRev($saga['id']), 't' => $t, 'saltadas' => $saltadas];
    });
}

/* Lo que un jugador puede cambiar: sus personajes (los que creó o los que el máster le asignó: docs.autor) y los grogs de reserva,
   que lleva cualquiera; de ellos, la ficha y las estaciones (avance/{personaje}--{año}-{estación}). De los demás personajes solo se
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
    if (str_starts_with($ruta, 'personajes/')) {
        $f = personajeDe($saga, substr($ruta, 11));
        if (!$f) { if ($que === 'delete') throw new Fallo('no_encontrado', 'No existe ' . $ruta); return; }   // (uno nuevo: queda a nombre de quien lo crea)
        if ($f['autor'] !== $uid && !esReservaDoc($f['datos'])) throw new Fallo('permiso', 'Solo puedes cambiar tus personajes: lo demás es del máster.');
    } elseif (str_starts_with($ruta, 'avance/') && ($i = strrpos($ruta, '--')) !== false) {
        $f = personajeDe($saga, substr($ruta, 7, $i - 7));
        if (!$f) throw new Fallo('permiso', 'Esa estación es de un personaje que no existe.');
        if ($f['autor'] === $uid || esReservaDoc($f['datos'])) return;
        $a = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
        if ($a === false || $que === 'delete' || !isset($op->datos) || !($op->datos instanceof stdClass)) throw new Fallo('permiso', 'Solo puedes pasar las estaciones de tus personajes.');
        $nuevo = $que === 'update' ? (function () use ($a, $op) { $n = json_decode($a); foreach ($op->datos as $k => $v) $n->$k = $v; return $n; })() : $op->datos;
        if (!avanceAjenoIgual($a, $nuevo)) throw new Fallo('permiso', 'Solo puedes pasar las estaciones de tus personajes.');
    }
}
/* un jugador no cambia la estación de la saga ni su aura ni cuál es su alianza principal (saga/estado): quedan como estaban */
function estadoIntacto(string $saga, stdClass $datos): stdClass {
    $e = json_decode((string) consulta("SELECT datos FROM docs WHERE saga = ? AND ruta = 'saga/estado'", [$saga])->fetchColumn());
    foreach (['anio', 'est', 'aura', 'extrasEstudio', 'alianza', 'tribunal', 'principal', 'archivoDe'] as $k) {
        if ($e instanceof stdClass && property_exists($e, $k)) $datos->$k = $e->$k;
        else unset($datos->$k);
    }
    return $datos;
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
    return ['mios' => $ids, 'grogs' => $rol === 'master' ? [] : grogsPorElegir($saga['id'])];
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
            foreach ($sueltas as $r) if (!imagenUsada($saga['id'], $r)) { consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $r]); $hechas[] = $r; }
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
        foreach (['docs', 'archivos', 'miembros', 'papelera'] as $t) consulta("DELETE FROM $t WHERE saga = ?", [$saga['id']]);
        consulta('DELETE FROM sagas WHERE id = ?', [$saga['id']]);
    });
    return ['ok' => true];
}

/* la copia de la saga: sus documentos y, si tiene, su archivo (las hojas de cálculo traídas de Drive), que «importar» vuelve a poner */
function exportar(array $saga): Crudo {
    $trozos = [];
    foreach (consulta('SELECT ruta, datos FROM docs WHERE saga = ?', [$saga['id']]) as $f) $trozos[] = json_encode($f['ruta'], JSON_OUT) . ':' . $f['datos'];
    $info = ['nombre' => $saga['nombre'], 'alianza' => $saga['alianza'], 'anio' => (int) $saga['anio'], 'est' => (int) $saga['est'], 'aura' => (int) $saga['aura']];
    $arc = consulta('SELECT datos FROM archivos WHERE saga = ?', [$saga['id']])->fetchColumn();
    return new Crudo('{"formato":"europa-mitica/1","saga":' . json_encode($info, JSON_OUT) . ',"fecha":' . ahora() . ',"docs":{' . implode(',', $trozos) . '}'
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
        foreach (array_keys($viejas) as $img) if (!isset($docs->$img) && !imagenUsada($saga['id'], $img)) consulta('DELETE FROM docs WHERE saga = ? AND ruta = ?', [$saga['id'], $img]);
        if (!empty($p['archivo'])) {
            consulta('REPLACE INTO archivos (saga, datos) VALUES (?, ?)', [$saga['id'], json_encode($p['archivo'], JSON_OUT)]);
            consulta('UPDATE sagas SET archivo_rev = ? WHERE id = ?', [(string) ahora(), $saga['id']]);
        }
        return ['ok' => true, 'n' => $n, 'rev' => subirRev($saga['id'])];
    });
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
            case 'cambiarPassword': return cambiarPassword(sesion($p['token'] ?? ''), $p);
            case 'cerrarSesiones': return cerrarSesiones(sesion($p['token'] ?? ''));
            case 'contenido': return contenido(sesion($p['token'] ?? ''));
            case 'crear': return crear(sesion($p['token'] ?? ''), $p);
            case 'unirse': return unirse(sesion($p['token'] ?? ''), $p);
            // ayudas de juego (las leen todos, también sin cuenta; las escribe un administrador)
            case 'ayudasLeer': return ayudasLeer();
            case 'ayudasEscribir': return ayudasEscribir(sesion($p['token'] ?? ''), $p);
            // una saga
            case 'info': [$s, $rol] = acceso($p); return ['saga' => publica($s), 'rol' => $rol];
            case 'leer': [$s, $rol, $u] = acceso($p); return leer($s, $p, $rol, $u['id']);
            case 'escribir': [$s, $rol, $u] = acceso($p); return escribir($s, $u, $p['ops'] ?? null, $rol);
            case 'archivo': [$s] = acceso($p); return archivo($s);
            case 'exportar': [$s] = acceso($p, 'master'); return exportar($s);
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
