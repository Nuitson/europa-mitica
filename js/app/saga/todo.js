/* Todo lo de la saga, de una vez: unos 180 módulos que se importan en círculo. Lo pide js/app/carga.js cuando hace falta.
   El orden de los import importa (es el que tenía main.js): no reordenar. */
import * as reglas from './rules.js';
import * as core from './core.js';
import * as home from './home.js';
import * as characters from './characters.js';
import * as blocks from '../blocks.js';
import './iconosdatos.js';
import './iconosvd.js';
import './reinos.js';
import './state.js';
import './seasons.js';
import * as creacion from '../creation/rules.js';
import '../creation/editor.js';
import '../master.js';
import * as info from '../info.js';
import * as libroguia from '../libroguia.js';
import * as covenant from './covenant.js';
import * as habilidades from './habilidades.js';
import * as perfil from './perfil.js';

export { blocks, characters, core, covenant, creacion, habilidades, home, info, libroguia, perfil, reglas };
