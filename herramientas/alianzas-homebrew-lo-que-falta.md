# Alianzas homebrew: lo que falta

Las alianzas de los blogs están en `data/homebrew/alianzas-pregeneradas.json`, en el formato de las situaciones de «Alianzas» (`data/alianza.json`): nombre, descripción y Ventajas y Trabas con los id del libro. Además llevan el tribunal, el año de fundación, la estación y el lugar cuando los textos los dan, y un enlace a cada parte. Salen en «Alianza pregenerada», marcadas con ✦ y «homebrew», cuando el máster activa en «Homebrew» alguno de los grupos de alianzas de los que salen.

Este archivo dice qué les falta para estar completas y qué valores se han deducido. Va aparte de la aplicación: la web no lo enseña ni lo sirve (la carpeta `herramientas/` no se sube al hosting), y el JSON de las alianzas no lleva estos datos.

## Noviembre Hermético 2024 (9 alianzas)

Cada alianza de la serie tiene 10 partes, repartidas entre tres blogs: Descripción, Trabas, Ventajas, Hechizos y biblioteca, Recursos, Fuentes de vis, Especialistas, Magi, Objetos encantados y Compañeros y grogs. Los blogs son Ars Rolica (Teotimus), La Atalaya de Mizomura (Kuni Mizomura) y [Arcaneum](https://arsarcaneum.wordpress.com/blog-2/) (tadeln). **Ya están las 10 partes de las 9 alianzas**: todas tienen sus Ventajas y Trabas completas, el tribunal, el año de fundación y la estación, y un enlace a cada parte, en orden.

| Alianza | Ventajas / Trabas | Tribunal, año y estación |
|---|---|---|
| Nummularia | 8 / 8 | Roma, 1210, Primavera |
| Wanilia | 6 / 5, **sin compensar** | Provenza, 1220, Primavera |
| Audentes Fortuna | 6 / 6 | Fuera de los Tribunales (África), 1225, Primavera |
| Ferox Domus | 8 / 8 | Transilvania, 1145, Verano |
| Nausicoíkos | 9 / 9 | Roma, 1148, Verano |
| Strażnicy Zmarłych | 12 / 12 | Novgorod, 1160, Verano |
| Melkonius | 8 / 8 | Normandía, 908, Invierno |
| La Corte de las Ratas | 11 / 11 | Rin, 984 (cayó en 1250), Invierno |
| Éirinn go Brach | 9 / 9 | Hibernia, 1145, Verano |

Lo que todavía falta:

- **Los textos de Arcaneum no están en el homebrew de la web.** Los grupos de alianzas salen de los CSV, y los CSV solo traen Ars Rolica y La Atalaya de Mizomura. Las alianzas enlazan las partes de Arcaneum, pero esos textos no se pueden leer dentro de la web, y las alianzas se activan con los grupos de Teotimus o de Kuni Mizomura. Para tenerlos dentro, habría que añadirlos al CSV y volver a pasar `herramientas/homebrew_csv.py`.
- **Wanilia no compensa:** 6 puntos de Ventajas y 5 de Trabas. Ninguna parte dice si el Monstruo y el Rival son Mayores o Menores, y con cualquiera de los dos Mayor serían 6 y 7.
- **Dos Trabas son «desconocidas»** (los magi aún no saben de ellas): el Error Ancestral de Audentes Fortuna y la Zona de Guerra de Strażnicy Zmarłych (los mongoles). Cuentan en los puntos y lo dice su nota.

### Valores que los textos no dicen

Los textos nombran cada Ventaja o Traba con su página de «Alianzas», pero casi nunca dicen si es Mayor o Menor. Cuando en el libro solo hay una, no hay duda. En estas se ha elegido por lo que cuenta el texto:

- **Wanilia.** Monstruo Menor: la sierpe vive en lo hondo del bosque, cerca y no dentro de la alianza. Rival Menor: el infante Ludo no puede actuar abiertamente. Así quedan 6 Ventajas y 5 Trabas; con el Monstruo Mayor serían 6 y 7. Su aura 5 se ha pasado como Aura ×2.
- **Ferox Domus.** Rival Mayor: es Strażnicy Zmarłych, otra alianza fundada para desmantelarla. Con las Ventajas de Arcaneum queda 8 y 8, así que cuadra.
- **Nausicoíkos.** Riquezas Mayor: riquezas «inmensas» y una fuente de ingresos Legendaria. «Casa Jerbiton» es la Traba «Alianza de la (Casa Hermética)», con la nota Jerbiton.
- **Strażnicy Zmarłych.** Inmunidad **Mayor**: antes se puso Menor porque solo protege de enfermedades menores. El blog la cita en la página 11, la misma que Aislamiento, que en el libro es la 12, como la Inmunidad Mayor (la Menor está en la 13). Además, con la Mayor las Ventajas (12) cuadran con las Trabas de Arcaneum (12). Aura +1 (aura 4) y Aura Inmensa.
- **La Corte de las Ratas.** Regio Mayor: en ella vive el demonio que destruyó la alianza; así quedan 11 y 11. El libro suma otra Traba Menor a una regio que no es mágica, y no se ha añadido.
- **Wanilia, el lugar.** La Descripción la pone en un valle a una jornada de Arlés, y las Ventajas, junto a los estanques de Vaccarès y des Aulnes. Se han puesto las dos cosas.

### Recursos, biblioteca, vis y objetos

Las partes de Recursos, Hechizos y biblioteca, Fuentes de vis y Objetos encantados están en texto, pero **no se han pasado a Puntos de Construcción**. El formato de las situaciones no los lleva: en «Alianza pregenerada» los recursos se eligen aparte (débil, media o poderosa). Casi todas dan cifras que se podrían pasar:

- Bibliotecas con summae y tractatus de nivel y calidad: todas menos Melkonius.
- Fuentes de vis con peones al año: las 9. Las de Arcaneum son Nummularia (8 de Aquam), Ferox Domus (4 de Corpus) y Melkonius (24 de Rego).
- Fuentes de ingresos: Agricultura Normal (Wanilia), Comercio Legendario (Nausicoíkos), Servicios y Hechicería (La Corte de las Ratas), Delito de 100 libras (Audentes Fortuna), una destilería de 40 libras (Strażnicy Zmarłych), la trata de esclavos, 250 libras, y Delito Normal de 100 libras como Fuente de Ingresos Extra (Éirinn go Brach). El vado de Nummularia da unas 250 libras, que van con su Riquezas. Solo la de Nummularia y la extra de Éirinn van en una nota.
- Objetos encantados: los de Arcaneum (Nummularia, Ferox Domus y Melkonius) dan los peones para abrirlos y los niveles de efectos.

## The Iron-Bound Tome (Typhoonandrew, en inglés)

| Alianza | Qué hay | Qué falta |
|---|---|---|
| Storm Watch | Descripción, aura 5, biblioteca (7 summae, 5 tractatus), 10 hechizos, 5 textos de laboratorio, 3 fuentes de vis | Ventajas y Trabas: no las nombra, solo se ha pasado el aura. Por el texto encajarían Pobreza (no tiene ingresos), Ruinosa y Aislamiento, pero hay que decidirlo. Tribunal, año y estación. Las fuentes de vis están «por decidir». |
| Horsingas | Descripción y magi | Ventajas, Trabas, recursos, tribunal, año y estación. El apartado de rumores está vacío. |
| Six Pillars | Descripción, magi y la guerra de magos | Ventajas, Trabas, recursos, tribunal, año y estación. Los objetivos están a medias. |

Horsingas y Six Pillars se pueden elegir, pero no cambian las Ventajas y Trabas de la ficha: solo ponen la descripción en las notas y el lugar, si están vacíos.

## Lo que no se ha pasado

- **Covenant of the Shivering Mountain** (Typhoonandrew): es un borrador con los títulos de los apartados, sin contenido.
- **Vanilla Covenants Project** (presentación, contraportada e introducción): explican el proyecto, no son alianzas.
- **Noviembre Hermético 2025 · Tablas para crear una alianza** (Teotimus, 12 tablas): son tablas para crear alianzas al azar, no una alianza hecha.
