<?php
/* La huella (10 primeros caracteres del SHA-1) de cada archivo de FILES de sw.js, para que el navegador solo descargue lo que ha
   cambiado. Pública y de solo lectura: no lista nada que no esté en FILES ni fuera de la web, y no toca la base de datos.
   {"v": "<CACHE de sw.js>", "f": {"ruta": "huella"}} */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    http_response_code(405);
    exit;
}

function falla(): void {
    http_response_code(500);
    echo '{"error":"huellas"}';
    exit;
}

$raiz = realpath(__DIR__ . '/..');
$sw = $raiz === false ? false : @file_get_contents($raiz . '/sw.js');
if ($sw === false || !preg_match("#const CACHE = '([^']+)'#", $sw, $v) || !preg_match('#const FILES = \[(.*?)\n\];#s', $sw, $m)) falla();
preg_match_all("#'([^'\n]+)'#", preg_replace('#//[^\n]*#', '', $m[1]), $nombres);

// solo archivos de la web, con las extensiones que sirve
$lista = [];
$marca = $v[1];
foreach ($nombres[1] as $f) {
    $rel = $f === './' ? 'index.html' : $f;
    if (str_contains($rel, '..') || str_contains($rel, '\\') || str_contains($rel, ':') || $rel[0] === '/'
        || !preg_match('#\.(html|js|css|json|svg|png|jpg|jpeg|webp|pdf)$#i', $rel)) continue;
    $ruta = realpath($raiz . '/' . $rel);
    if ($ruta === false || !str_starts_with($ruta, $raiz . DIRECTORY_SEPARATOR) || !is_file($ruta)) continue;
    $lista[$f] = $ruta;
    $marca .= "\n" . $f . ' ' . filemtime($ruta) . ' ' . filesize($ruta);
}
if (!$lista) falla();

// guardado en el temporal del sistema mientras no cambien la lista ni la fecha o el tamaño de ningún archivo
$marca = sha1($marca);
$cache = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'em-huellas-' . substr(sha1($raiz), 0, 16) . '.json';
$previo = @file_get_contents($cache);
if ($previo !== false) {
    $p = json_decode($previo, true);
    if (is_array($p) && ($p['marca'] ?? '') === $marca && is_string($p['json'] ?? null)) {
        echo $p['json'];
        exit;
    }
}

$huellas = [];
foreach ($lista as $f => $ruta) {
    $h = sha1_file($ruta);
    if ($h === false) falla();
    $huellas[$f] = substr($h, 0, 10);
}
$json = json_encode(['v' => $v[1], 'f' => $huellas], JSON_UNESCAPED_SLASHES);
if ($json === false) falla();
$tmp = $cache . '.' . getmypid();
if (@file_put_contents($tmp, json_encode(['marca' => $marca, 'json' => $json])) !== false && !@rename($tmp, $cache)) @unlink($tmp);
echo $json;
