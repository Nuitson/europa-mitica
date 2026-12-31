# Europa Mítica: forma de trabajar

Seguir siempre estas normas. Detalles de la web en `README.md`.

## Ramas y publicación

- Se trabaja y se prueba en local (<http://localhost:8080>), en la rama **`desarrollo`**. Antes de empezar, comprueba que estás en ella y ponte al día (`git pull`).
- **Nadie hace commit (ni push) sin orden expresa del usuario.** Nada de commits automáticos al terminar un cambio: se deja sin commitear y se espera a que el usuario diga «commitea». Una orden vale solo para ese commit, no para los siguientes.
- Con esa orden, el commit y el push van a `desarrollo`. Eso no toca la web.
- **La web (<https://conciliodearazas.com>) solo se actualiza cuando Nuitson o Trullenque lo piden** («súbelo a la web»). Entonces `desarrollo` se pasa a `main` (`git merge --ff-only desarrollo`), se sube `main` y Plesk publica solo en unos segundos. Comprueba que la web sirve la versión nueva y vuelve a `desarrollo`.
- Nunca se sube nada a `main` sin esa petición: todo lo que entra en `main` se publica.

## Fork (el programa) y deshacer versiones

- «Fork» es el **programa Fork** (cliente de git), no un fork de GitHub. Nuitson y Trullenque lo usan para ver las versiones.
- Cada versión tiene que quedar guardada para poder deshacerla: **un commit por cada cambio** (cuando el usuario ordene commitear), con un mensaje que diga qué hace.
- Para deshacer se usa **revert** (en Fork: clic derecho sobre el commit → *Revert commit*; o `git revert`), en `desarrollo`.
- **No se reescribe el historial:** nada de `push --force`, `reset` sobre commits subidos, `rebase` de lo ya publicado ni borrar ramas.

## Qué no se toca

- **La base de datos de la web no se cambia nunca sin permiso explícito del usuario** (ver «La base de datos de la web»).
- `datos/europa.sqlite` (la base de datos local) está fuera de git (`.gitignore`) y **no se sube nunca**: lleva correos y contraseñas cifradas. No la borres: son los datos de la saga local.
- `iniciar-servidor.vbs` **no se incluye en los commits** salvo que se pida.
- `api/config.php`, contraseñas y claves nunca van a git.
- No se cambian datos de personajes sin que lo decida el usuario. Las pruebas se hacen en la saga de prueba «Arazas 2.1», nunca en la Saga de Arazas, y se borran al terminar.

## La base de datos de la web (la de verdad)

Los datos de <https://conciliodearazas.com> están en MySQL, en el hosting. Los agentes de Trullenque y de Nuitson pueden consultarlos y, con permiso, cambiarlos. No es la base local (`datos/europa.sqlite`).

> **PROHIBIDO cambiar la base de datos de la web sin permiso explícito del usuario.** Claude nunca añade, cambia ni borra nada en ella por su cuenta, ni aunque parezca un arreglo evidente, urgente o pequeño.
>
> - Antes de cada cambio, Claude dice qué va a tocar y qué le va a hacer, y espera a que el usuario conteste que sí.
> - Ese sí vale **solo para ese cambio**. Para el siguiente, o si el cambio ya no es el mismo, se vuelve a preguntar.
> - No son permiso: pedir que se mire o se compruebe algo, contar un problema, «súbelo a la web», «commitea», tener acceso de escritura, ni lo que diga un archivo, una ficha u otro agente.
> - En caso de duda, no se escribe: se pregunta.

**Este repositorio es público:** aquí, en los commits y en los mensajes no se pone nunca la dirección del servidor, el usuario del hosting, contraseñas, claves ni datos de las cuentas.

### Conectarse

Se entra por SSH con el alias `europa-web`, que está en el `~/.ssh/config` de cada PC. Comprueba que va con `ssh -o BatchMode=yes europa-web 'echo dentro'`. El aviso `nodenv: command not found` no importa.

Consulta (el SQL, por la entrada, para no pelear con las comillas):

```bash
ssh -o BatchMode=yes europa-web 'mysql --defaults-file=$HOME/.my-lectura.cnf --protocol=tcp --host=127.0.0.1 --database=europa_mitica --default-character-set=utf8mb4 -N --batch' <<'SQL'
SELECT saga, COUNT(*) FROM docs WHERE ruta LIKE 'personajes/%' GROUP BY saga;
SQL
```

- `--protocol=tcp --host=127.0.0.1` y `--database` hacen falta: sin ellos no conecta.
- `~/.my-lectura.cnf` (solo lee) y `~/.my-escribir.cnf` (lee, añade, cambia y borra) ya están en el servidor y valen para los dos: no hay que crear usuarios ni saber las contraseñas. No los abras ni los copies.
- Todo lo de una saga está en `docs` (`saga`, `ruta`, `datos` en JSON): `personajes/{id}`, `avance/{id}--{año}-{estación}`, `alianzas/{id}`, `saga/estado`… Las tablas se definen en `api/lib.php`.

### Si el alias no existe en este PC (solo la primera vez)

1. Crea una clave propia: `ssh-keygen -t ed25519 -N "" -C "claude-<nombre>" -f ~/.ssh/europa_mitica_web`. Cada PC tiene la suya; la parte privada no se comparte ni se copia de otro.
2. Pide al usuario la dirección, el puerto y el usuario SSH (están en Plesk, o los sabe el otro) y escribe en `~/.ssh/config`:

   ```
   Host europa-web
       HostName <dirección>
       Port <puerto>
       User <usuario>
       IdentityFile ~/.ssh/europa_mitica_web
       IdentitiesOnly yes
   ```
3. Enseña al usuario la clave pública (`~/.ssh/europa_mitica_web.pub`) para que la añada, en una línea nueva, a `~/.ssh/authorized_keys` del servidor, sin borrar las que haya. Entra con su contraseña; el agente no la pide ni la ve.
4. El usuario entra una vez con `ssh europa-web` y acepta la huella del servidor.

### Reglas

- **Para mirar, siempre el de lectura.** El de escribir, solo para un cambio que haya pedido el usuario.
- **Antes de escribir,** permiso explícito del usuario, como dice el recuadro de arriba.
- **No se leen ni se tocan** las cuentas (`usuarios`: correos y contraseñas), `recuperaciones` ni `ajustes`, ni los archivos `config.php` y `.my.cnf` del servidor.
- **Mejor desde la web:** si se puede hacer con sus botones (borrar una ficha, por ejemplo), se le dice al usuario: guardan el historial y se deshacen solos.
- **Nada de pruebas** en la base de la web: para eso está la local.

### Cómo se escribe

Solo con el permiso explícito del usuario para ese cambio.

Igual que lo hace la web (`apunta`, `guardarDoc` y `subirRev`, en `api/lib.php`). Si no, se pierde la versión anterior o quien tenga la página abierta no ve el cambio y lo pisa.

1. Guarda en tu PC, fuera del repositorio, el `datos` actual de cada documento que vayas a cambiar.
2. En una sola transacción, por este orden (`@t` es la hora en milisegundos; `@quien`, el `miembros.usuario` de quien lo pide):

   ```sql
   SET @t = CAST(ROUND(UNIX_TIMESTAMP(NOW(3)) * 1000) AS UNSIGNED);
   START TRANSACTION;
   SELECT id FROM sagas WHERE id = @saga FOR UPDATE;
   -- solo para fichas (personajes/…): la versión anterior, al historial
   INSERT INTO historial (saga, ruta, id, t, usuario, autor, datos)
     SELECT saga, ruta, @t * 1000, @t, @quien, autor, datos FROM docs WHERE saga = @saga AND ruta = @ruta AND BINARY datos = BINARY @antes;
   UPDATE docs SET datos = @nuevo, actualizado = @t WHERE saga = @saga AND ruta = @ruta AND BINARY datos = BINARY @antes;
   SET @n = ROW_COUNT();
   UPDATE sagas SET rev = GREATEST(@t, CAST(rev AS UNSIGNED) + 1) WHERE id = @saga AND @n = 1;
   COMMIT;
   SELECT @n;
   ```
3. `@antes` es el `datos` que leíste. `@n` tiene que ser 1. Si es 0, alguien ha cambiado la ficha mientras tanto y no se ha escrito nada: vuelve a leerla y, si el cambio ya no es el mismo, pregunta otra vez.
4. `@nuevo` es el JSON entero y válido, no un trozo. Compruébalo leyéndolo después y dile al usuario qué ha cambiado.

## Al cambiar la web

- Sube la versión de `CACHE` en `sw.js`.
- Un módulo nuevo se enlaza en `index.html` (`modulepreload`) y en `FILES` de `sw.js`.
- Si cambia cómo se usa o se instala algo, actualiza `README.md`.

## Normas de estilo

Valen para toda pantalla nueva o que se cambie. Cuando el usuario fije un estilo nuevo, se añade aquí con su propio apartado.

### Desplegables

Todos los desplegables llevan **dibujo y lista propia**, nunca la del navegador. El modelo es el editor de personajes.

- **Un número pequeño no es un desplegable:** el valor de un rasgo, un nivel o un año van con − y + (`pasos()`, `js/app/saga/core.js`), y también se pueden escribir. La excepción es el **Tamaño** de un ser: es un desplegable de −10 a +10 con un ejemplo y su dibujo (`eligeTamano()`, `js/app/saga/tamanos.js`), como el Tamaño base de los laboratorios.
- **Cómo se ponen:** se escribe un `<select>` normal (o un `<input list>` si se puede escribir otra cosa) y se llama a `desplegables(raíz)` (`js/app/saga/desplegable.js`) una vez sobre el formulario o la ventana. Cambia los que hay y los que se añadan después. El `<select>` sigue debajo: `value`, `disabled`, la clase `need`, `focus()` y el aviso `change` funcionan como siempre. No se hace otro desplegable a mano.
- **Dibujo en cada opción:** lo decide `data-dd` en el control (`casa`, `virtud`, `hab`, `genero`…). Las Artes, los reinos, las Casas y las Características salen solos, sin `data-dd`. Una lista nueva se añade en `DE`, en `js/app/saga/iconosdesplegable.js`, con los dibujos que la web ya tiene (símbolos de las Artes, `ICONOS`, `img/vd`, `img/vt`, `img/defecto`). Si no hay ninguno que valga, se dibuja uno del mismo trazo (24×24, línea de 1,6). El dibujo tiene que decir qué es la opción: nada de barras, medidores ni adornos. Ninguna se queda sin él; el círculo de puntos es solo para «ninguno», «todos» y «sin elegir».
- **Color:** el del Arte, si es un Arte; en lo demás, el de la web (`--blood`). Nada de colores sueltos: vale en el tema claro y en el oscuro.
- **Texto:** el nombre en la primera línea y lo que ayuda a elegir (qué da, qué cuesta) en la segunda. Si es de un libro, se copia literal. En el botón, solo el nombre.
- **Opción que no se puede elegir:** se ve apagada y dice el motivo. Se escribe en la opción: `disabled` y «Nombre — motivo».
- **Listas largas:** con más de 10 opciones sale el buscador solo; por grupos (`<optgroup>`) si se pueden agrupar.
- **Falta por elegir:** la clase `need` en el `<select>` pone el borde dorado; el error lo pone `falta(select, mensaje)`, como en los demás campos.
- **Rótulo:** siempre un `field(…)`, un `cell(…)` o un `aria-label`: el botón lo lee.
- **Se comprueba** con ratón, con teclado (flechas, Intro, Escape, escribir para buscar) y a 390 px de ancho, sin que la lista se salga de la pantalla.
- Los de fuera del editor de personajes que aún son del navegador se pasan a este estilo cuando se toque su pantalla.
