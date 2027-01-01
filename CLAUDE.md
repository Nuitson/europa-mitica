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

- `datos/europa.sqlite` (la base de datos local) está fuera de git (`.gitignore`) y **no se sube nunca**: lleva correos y contraseñas cifradas. No la borres: son los datos de la saga local.
- `iniciar-servidor.vbs` **no se incluye en los commits** salvo que se pida.
- `api/config.php`, contraseñas y claves nunca van a git.
- No se cambian datos de personajes sin que lo decida el usuario. Las pruebas se hacen en la saga de prueba «Arazas 2.1», nunca en la Saga de Arazas, y se borran al terminar.

## Al cambiar la web

- Sube la versión de `CACHE` en `sw.js`.
- Un módulo nuevo se enlaza en `index.html` (`modulepreload`) y en `FILES` de `sw.js`.
- Si cambia cómo se usa o se instala algo, actualiza `README.md`.

## Normas de estilo

Valen para toda pantalla nueva o que se cambie. Cuando el usuario fije un estilo nuevo, se añade aquí con su propio apartado.

### Desplegables

Todos los desplegables llevan **dibujo y lista propia**, nunca la del navegador. El modelo es el editor de personajes.

- **Un número pequeño no es un desplegable:** el valor de un rasgo, un nivel o un año van con − y + (`pasos()`, `js/app/saga/core.js`), y también se pueden escribir. La excepción es el **Tamaño** de un ser: es un desplegable de −10 a +10 con un ejemplo y su dibujo (`eligeTamano()`, `js/app/saga/tamanos.js`), como el Tamaño base de los laboratorios.
- **La lista se abre en una ventana de tarjetones** (dibujo grande, nombre y segunda línea), no pegada al control. En un `<input list>`, al escribir salen sugerencias debajo y la flecha abre la ventana. La pantalla del máster ya los usa todos.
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
