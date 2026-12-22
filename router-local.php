<?php
/* El servidor local (servir.ps1, php -S) con las mismas puertas cerradas que el .htaccess de la web: no sirve la base de datos, las
   claves, el código del servidor ni los archivos de trabajo. Lo demás lo sirve como siempre (return false). */
$ruta = rawurldecode((string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH));
if (preg_match('#(^|/)(\.git|datos|CLAUDE\.md|servir\.ps1|iniciar-servidor\.vbs|router-local\.php)(/|$)#i', $ruta)
    || preg_match('#^/api/(lib|config|config\.ejemplo|instalar)\.php$#i', $ruta)
    || preg_match('#\.(sqlite|db|log)$#i', $ruta)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Prohibido.';
    return true;
}
return false;
