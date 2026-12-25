/* Nuevas reglas oficiales: las reglas opcionales que añaden los suplementos de Ars Magica y que el máster enciende o apaga para toda la saga en
   «Opciones» → «Nuevas reglas oficiales» (master.js). De entrada están todas apagadas: la web sigue el libro básico.
   Cada libro es una entrada de REGLAS_OF con sus reglas { k, n, pag, sec (su pestaña en la página del libro), desc (qué cambia en la web) }, y el código
   que aplica una pregunta reglaOf('clave'). Se guardan en saga/estado, en reglasOf: { clave: true }.
   Las de combate salen en «Combate y equipo» con la casilla «Combate» (modocombate.js) y, las que tocan, en el asistente del máster (combate.js). */
import { h } from '../base.js';
import { S } from './state.js';

export const REGLAS_OF = [
  { libro: 'Lords of Men', es: 'Señores de Hombres', cap: 'Capítulo IX, reglas de combate opcionales', url: 'lords-of-men', reglas: [
    { k: 'lom-maniobras', n: 'Maniobras especiales', pag: '132-133', sec: 'e-maniobras', desc: 'Cambia las maniobras del libro básico por las ocho de su tabla: derribar o lanzar, agarrar, inmovilizar, placar, desarmar, quitar un objeto, desmontar a un jinete y arrebatar el arma, con la Ventaja que pide cada una y cómo se resisten.' },
    { k: 'lom-movimiento', n: 'Movimiento táctico y carga a pie', pag: '120-123', sec: 'e-movimiento', desc: 'Los pasos por asalto al andar, ir deprisa y correr, según Rapidez y Carga, y la carga a pie: moverse y atacar en el mismo asalto gastando Fatiga.' },
    { k: 'lom-rapidas', n: 'Acciones rápidas', pag: '118 y 124', sec: 'e-ronda', desc: 'Una acción rápida además de la normal en cada turno, o hasta cuatro en lugar de ella: desenvainar, dar una orden, levantarse… También disparar un arco ya tensado o una ballesta ya cargada.' },
    { k: 'lom-interrumpir', n: 'Interrumpir acciones', pag: '118-120', sec: 'e-interrupciones', desc: 'Quien ha retrasado su acción puede adelantarse a la de otro con un Total de Prioridad: Rapidez + Habilidad − Carga + dado de estrés.' },
    { k: 'lom-interceptar', n: 'Defensores que interceptan', pag: '122', sec: 'e-trabarse', desc: 'Defender a otro deja de ser automático: el defensor tiene que ganar la Prioridad a cada atacante. No hace falta encender «Interrumpir acciones».' },
    { k: 'lom-temeraria', n: 'Desenganche temerario', pag: '123', sec: 'e-desenganche', desc: 'Se puede dar la espalda y marcharse sin tirar, a cambio de un ataque libre del rival contra Defensa 0.' },
    { k: 'lom-evasion', n: 'Evasión', pag: '125', sec: 'e-evasion', desc: 'Una cifra nueva para esquivar: Rapidez + Pelea − Tamaño − Carga + escudo. Vale contra cualquier ataque; la Defensa con armas queda solo para el cuerpo a cuerpo.' },
    { k: 'lom-defensa-fija', n: 'Defensa sin dados', pag: '124', sec: 'e-ataque', desc: 'La Defensa (y la Evasión) lleva un 6 fijo en lugar del dado de estrés: el combate va más rápido y no hay pifias al defender. También en el asistente de combate del máster.' },
    { k: 'lom-def-proyectil', n: 'Sin Defensa con armas de proyectiles', pag: '124-125', sec: 'e-ataque', desc: 'Con un arco, una honda, un cuchillo o una piedra en la mano se defiende con Pelea; con jabalina o hacha arrojadiza, con Un arma. Cambia la Defensa de esas armas en la ficha.' },
    { k: 'lom-situaciones', n: 'Cobertura, ocultación y altura', pag: '129-131', sec: 'e-situaciones', desc: 'Los bonos por ponerse a cubierto, no verse bien o luchar desde más arriba, para elegirlos al tirar.' },
    { k: 'lom-montado', n: 'Combate montado', pag: '126-128', sec: 'e-montado', desc: 'La carga a caballo, resistir su impacto (Shock of the Charge) y disparar desde la silla con el malus del aire del caballo.' },
    { k: 'lom-contusiones', n: 'Combate no letal con contusiones', pag: '131-132', sec: 'e-nolethal', desc: 'Los golpes no letales dejan contusiones (Bruises) en lugar de quitar Fatiga: restan como las heridas y se curan en horas. Se apuntan en la ficha y las aplica la refriega del asistente del máster.' },
    { k: 'lom-secuelas', n: 'Secuelas de las heridas graves', pag: '125', sec: 'e-heridas', desc: 'Al recibir una herida que incapacita, Vitalidad + dado de estrés ≥ 6 o queda una secuela: un Defecto Menor.' },
    { k: 'lom-mitigar', n: 'Mitigar heridas mortales', pag: '126', sec: 'e-heridas', desc: 'El narrador puede cambiar una herida mortal o que incapacita por otra menos grave y un Defecto permanente. La ficha lo recuerda con sus equivalencias.' },
    { k: 'lom-constriccion', n: 'Ataques de constricción', pag: '124', sec: 'e-ataque', desc: 'Las criaturas pueden estrangular a quien sea de menor Tamaño, con las reglas de la presa. Sale en la ficha de las criaturas.' }] }
];
const TODAS = REGLAS_OF.flatMap(l => l.reglas);
const reglasOf = () => { const o = S.estado && S.estado.reglasOf; return o && typeof o === 'object' ? o : {}; };
export const reglaOf = k => reglasOf()[k] === true;
export const cuantasOf = () => TODAS.filter(r => reglaOf(r.k)).length;
export const fichaRegla = k => TODAS.find(r => r.k === k) || null;

/* el apartado de «Opciones»: escribe(patch, msg) es writeEstado (seasons.js); puede: si se puede guardar; cambio(): al guardar */
export function reglasOfSec(escribe, puede, cambio) {
  const sec = h('section', { class: 'm-sec', 'aria-labelledby': 'm-of-h' }, [h('h2', { class: 'm-h', id: 'm-of-h', text: 'Nuevas reglas oficiales' }),
    h('p', { class: 'doc-blurb', text: 'Reglas opcionales que añaden los suplementos oficiales de Ars Magica. Las que enciendas valen para toda la saga; apagadas, la web sigue el libro básico.' })]);
  const guarda = async (cambia, msg) => {
    const ok = await escribe(() => { const o = Object.assign({}, reglasOf()); cambia(o); return { reglasOf: o }; }, msg);
    if (ok && cambio) cambio();
    return ok;
  };
  REGLAS_OF.forEach((L, i) => {
    const cajas = {}, cuenta = h('small', { class: 'xt', 'aria-live': 'polite' }), hid = 'm-of-l' + i;
    const todas = h('button', { type: 'button', class: 'btn ghost', disabled: puede ? null : true }, 'Encender todas'), ninguna = h('button', { type: 'button', class: 'btn ghost', disabled: puede ? null : true }, 'Apagar todas');
    const pinta = () => {
      const n = L.reglas.filter(r => reglaOf(r.k)).length;
      L.reglas.forEach(r => { cajas[r.k].checked = reglaOf(r.k); });
      cuenta.textContent = n ? (n === 1 ? '1 regla encendida' : n + ' reglas encendidas') + ' de ' + L.reglas.length : 'Todas apagadas';
      if (puede) { todas.disabled = n === L.reglas.length; ninguna.disabled = !n; }
    };
    const enBloque = (b, on) => b.addEventListener('click', async () => {
      todas.disabled = ninguna.disabled = true;
      await guarda(o => L.reglas.forEach(r => { if (on) o[r.k] = true; else delete o[r.k]; }), L.libro + ': ' + (on ? 'todas sus reglas encendidas' : 'todas sus reglas apagadas'));
      pinta();
    });
    enBloque(todas, true); enBloque(ninguna, false);
    const lista = h('div', { class: 'hb-list', role: 'list' }, L.reglas.map(r => {
      const id = 'of-' + r.k, cb = cajas[r.k] = h('input', { type: 'checkbox', id: id, disabled: puede ? null : true });
      cb.addEventListener('change', async () => {
        const on = cb.checked;
        cb.disabled = true;
        await guarda(o => { if (on) o[r.k] = true; else delete o[r.k]; }, (on ? 'Regla encendida: ' : 'Regla apagada: ') + r.n);
        cb.disabled = !puede;
        pinta();
      });
      return h('div', { class: 'hb-rule', role: 'listitem' }, [h('label', { class: 'chk', for: id }, [cb, h('b', { text: r.n })]), h('p', { class: 'hb-desc', text: r.desc }),
        h('small', { class: 'xt' }, [L.libro + ', p. ' + r.pag + '. ', h('a', { href: '#' + L.url + '--' + r.sec, 'aria-label': 'Leer la regla: ' + r.n, text: 'Leer la regla' })])]);
    }));
    sec.appendChild(h('section', { class: 'of-libro', 'aria-labelledby': hid }, [h('h3', { class: 'm-sub', id: hid, text: L.libro + ' (' + L.es + ')' }), h('p', { class: 'fh', text: L.cap + '. Se usan en la ficha: «Combate y equipo», casilla «Combate».' }),
      h('div', { class: 'actions of-bs' }, [todas, ninguna, cuenta]), lista]));
    pinta();
  });
  if (!puede) sec.appendChild(h('p', { class: 'note', text: 'Sin permiso para guardar: no se pueden cambiar.' }));
  return sec;
}
