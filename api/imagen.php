<?php
/* Una imagen de la saga (retratos/…), para ponerla en un <img>: la página la pide solo cuando la enseña. La dirección lleva la
   firma que «leer» da a quien puede verla (firmaImagen), así que no hace falta la sesión. Lo subido no cambia: se guarda en caché. */
declare(strict_types=1);
require __DIR__ . '/lib.php';

header('X-Content-Type-Options: nosniff');

function noHay(): void {
    http_response_code(404);
    header('Cache-Control: no-store');
    header('Content-Type: text/plain; charset=utf-8');
    echo 'No existe.';
    exit;
}

$saga = (string) ($_GET['s'] ?? '');
$ruta = (string) ($_GET['r'] ?? '');
$k = (string) ($_GET['k'] ?? '');
if ($saga === '' || strlen($saga) > 40 || !preg_match('#^retratos/[A-Za-z0-9_-]{1,60}$#', $ruta) || !preg_match(RUTA_OK, $ruta) || $k === '') noHay();

try {
    if (!hash_equals(firmaImagen($saga, $ruta), $k)) noHay();
    $datos = consulta('SELECT datos FROM docs WHERE saga = ? AND ruta = ?', [$saga, $ruta])->fetchColumn();
} catch (Throwable $e) {
    http_response_code(500);
    header('Cache-Control: no-store');
    exit;
}
if (!is_string($datos)) noHay();
$d = json_decode($datos);
$url = is_object($d) && isset($d->data) && is_string($d->data) ? $d->data : '';
if (!preg_match('#^data:(image/(?:png|jpeg|webp|gif));base64,#', $url, $m)) noHay();
$bytes = base64_decode(substr($url, strlen($m[0])), true);
if ($bytes === false) noHay();

header('Content-Type: ' . $m[1]);
header('Content-Length: ' . strlen($bytes));
header('Cache-Control: private, max-age=31536000, immutable');
header("Content-Security-Policy: default-src 'none'");
echo $bytes;
