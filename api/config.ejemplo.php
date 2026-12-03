<?php
/* Copia este archivo como config.php y rellénalo. config.php no se sube a git. */

// En el hosting (Plesk): los datos de la base de datos MySQL que creas en el panel
return [
    'driver' => 'mysql',
    'host' => 'localhost',
    'db' => 'nombre_de_la_base',
    'user' => 'usuario',
    'pass' => 'contraseña',
    // Correo para «He olvidado mi contraseña». En el hosting, 'mail' usa el correo del servidor.
    'correo' => ['modo' => 'mail', 'desde' => 'no-responder@tu-dominio.es'],
    // Si el correo no llega (en Plesk, mail() suele no entregar), usa un buzón real del dominio por SMTP: créalo en Plesk → Correo y pon aquí sus datos.
    // 'correo' => ['modo' => 'smtp', 'host' => 'mail.tu-dominio.es', 'puerto' => 587, 'seguridad' => 'tls',   // 'tls' (587), 'ssl' (465) o 'ninguna' (25)
    //     'usuario' => 'no-responder@tu-dominio.es', 'clave' => 'la contraseña del buzón', 'desde' => 'no-responder@tu-dominio.es'],
    // 'url' => 'https://tu-dominio.es',   // opcional: la dirección de la web, para los enlaces de los correos
];

/* Para trabajar en tu PC sin MySQL, usa SQLite (la extensión pdo_sqlite de PHP). La base de datos viaja en el repositorio (datos/europa.sqlite).
   Sin servidor de correo, los mensajes se guardan en un archivo en vez de enviarse:
return [
    'driver' => 'sqlite',
    'file' => __DIR__ . '/../datos/europa.sqlite',
    'correo' => ['modo' => 'archivo', 'archivo' => __DIR__ . '/../datos/correo.log'],
];
*/
