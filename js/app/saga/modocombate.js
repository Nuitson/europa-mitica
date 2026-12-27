/* El modo de combate de la pestaña «Combate y equipo» (equipo.js): el botón «Entrar en combate» (casillaCombate) cambia el fondo de la ficha (css: .sheet-eq.en-combate) y saca los
   movimientos que tiene el personaje en combate, cada uno con su total ya hecho y su ventana para tirar.
   Los del libro básico (Combate, pp. 253-258) salen siempre; los de las nuevas reglas oficiales, si el máster las tiene encendidas (reglasoficiales.js). La
   casilla se recuerda en esta pestaña del navegador, personaje a personaje: no cambia nada de la saga ni lo que ven los demás. */
import { h } from '../base.js';
import { S } from './state.js';
import { inp, openModal, sel, toast } from './core.js';
import { canWrite, estadoFisico, habLevel, numv, pjCar, saveHurt, sgn } from './rules.js';
import { magiaCriatura, tamEf } from './virtudesjuego.js';
import { estres, nivelHerida } from './combate.js';
import { cajaDado, dadosDe, dadosVerdad, lee, num } from './crepcomun.js';
import { ICONOS } from './iconos.js';
import { fichaRegla, reglaOf } from './reglasoficiales.js';
import { bonoDeGrupo } from './grupo.js';
import { plegable } from './sobreui.js';

/* ------------------------------------------------------------------ la casilla */
const CLAVE = id => 'em:modo-combate:' + id;
export const enCombate = id => { try { return sessionStorage.getItem(CLAVE(id)) === '1'; } catch (e) { return false; } };
/* the emblem of the button: two swords behind a shield; out of combat they stand almost together and, in it, they cross (css: .mc-em) */
const ESPADA = '<path class="ac1" d="M32 3l3.200 5V41H32z"/><path class="ac2" d="M32 3l-3.200 5V41H32z"/><path class="or" d="M23.500 40.500h17l1.500 2-1.500 2h-17l-1.500-2z"/><path class="cu" d="M30.200 44.500h3.600v9h-3.600z"/><circle class="or" cx="32" cy="55.500" r="2.800"/>';
const EMBLEMA = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g class="es es-i">' + ESPADA + '</g><g class="es es-d">' + ESPADA + '</g>'
  + '<path class="bo" d="M32 18c4.500 2.600 9 3.600 14 3.600 0 13-3.500 22.400-14 28.400-10.500-6-14-15.400-14-28.400 5 0 9.500-1 14-3.600z"/><path class="ca" d="M32 21.200c3.700 2 7.300 2.900 11.200 3.100-.4 10.300-3.400 17.500-11.200 22.500z"/><path class="ca2" d="M32 21.200c-3.700 2-7.300 2.900-11.200 3.100.4 10.300 3.400 17.500 11.200 22.500z"/>'
  + '<path class="or" d="M30.500 25.500h3v6h6v3h-6v8h-3v-8h-6v-3h6z"/></svg>';
export function casillaCombate(id, alCambiar) {
  const b = h('b'), t = h('small');
  const dice = on => { b.textContent = on ? 'En combate' : 'Entrar en combate'; t.textContent = on ? 'Pulsa para salir y volver a la ficha' : 'Pone la ficha en combate y enseña sus movimientos'; };
  const cb = h('input', { type: 'checkbox', role: 'switch', id: 'mc-sw', 'aria-label': 'Combate', checked: enCombate(id) ? true : null, onchange: ev => {
    try { if (ev.target.checked) sessionStorage.setItem(CLAVE(id), '1'); else sessionStorage.removeItem(CLAVE(id)); } catch (e) { /* sin memoria: dura lo que la página */ }
    dice(ev.target.checked);
    alCambiar(ev.target.checked);
  } });
  dice(enCombate(id));
  return h('label', { class: 'mc-sw', for: 'mc-sw' }, [cb, h('span', { class: 'mc-em', 'aria-hidden': 'true', html: EMBLEMA }), h('span', { class: 'mc-tx' }, [b, t])]);
}

/* ------------------------------------------------------------------ contusiones (Lords of Men, pp. 131-132): pj.contusiones, una lista de { n, r (ya dejó su herida) } */
const GRADOS = ['ligera', 'media', 'grave', 'incapacitado', 'muerto'];
const CON = { ligera: ['Ligera', -1, 'un cuarto de hora', 10], media: ['Media', -3, 'una hora', 12, null], grave: ['Grave', -5, 'dos horas', 15, 'ligera'], incapacitado: ['Que incapacita', null, 'dos horas', 15, 'media'], muerto: ['Mortal', null, 'dos horas', 15, 'incapacitado'] };
const HERIDA = { ligera: 'una herida ligera', media: 'una herida media', incapacitado: 'una herida que incapacita' };
const listaCon = pj => (pj && Array.isArray(pj.contusiones) ? pj.contusiones : []).filter(x => x && CON[x.n]);
function contusionesSec(id, can, soak, tam) {
  const box = h('div', { class: 'mc-g mc-con' }), F = { med: 0, d: '' }, out = h('p', { class: 'note', 'aria-live': 'polite' });
  const guarda = (L, mas) => { saveHurt(id, Object.assign({ contusiones: L }, mas || {})); pinta(); };
  const anade = n => { guarda(listaCon(S.pj[id]).concat([{ n: n }])); toast('Contusión ' + CON[n][0].toLowerCase() + ' anotada.'); };
  const recupera = i => {
    const pj = S.pj[id], L = listaCon(pj), x = L[i], c = CON[x.n], f = lee(() => dadosDe(F.d));
    if (f === false) return;
    const d = f || estres(1), vit = numv(pjCar(pj).Vitalidad), tot = d.pifia ? 0 : d.v + vit + F.med, ok = tot >= c[3], txt = 'Recuperación: ' + tot + ' (dado ' + d.txt + ', Vit ' + vit + (F.med ? ', ayuda ' + F.med : '') + ') contra ' + c[3];
    if (!ok) { out.textContent = txt + ' → sigue igual; puede volver a tirar tras ' + c[2] + ' de descanso.'; return; }
    const g = GRADOS.indexOf(x.n), her = !x.r && c[4], hw = Object.assign({}, pj.heridas || {});
    if (her) hw[her] = Math.max(0, numv(hw[her])) + 1;
    guarda(L.map((y, j) => (j !== i ? y : g ? { n: GRADOS[g - 1], r: true } : null)).filter(Boolean), her ? { heridas: hw } : null);
    out.textContent = txt + ' → ' + (g ? 'mejora a ' + CON[GRADOS[g - 1]][0].toLowerCase() : 'se cura') + (her ? ' y deja ' + HERIDA[her] : '') + '.';
    toast(out.textContent);   // (the sheet is drawn again with the change: the line goes)
  };
  const lista = h('ul', { class: 'rit-list' });
  function pinta() {
    const L = listaCon(S.pj[id]);
    lista.replaceChildren(...(L.length ? L.map((x, i) => h('li', null, [h('span', null, [h('b', { text: CON[x.n][0] }), ' ' + (CON[x.n][1] ? sgn(CON[x.n][1]) : 'inconsciente') + ' · tras ' + CON[x.n][2] + ' de descanso, Dificultad ' + CON[x.n][3]]),
      can ? h('span', { class: 'rit-act' }, [h('button', { type: 'button', class: 'btn ghost', onclick: () => recupera(i) }, 'Tirar recuperación'), h('button', { type: 'button', class: 'lnk', onclick: () => guarda(listaCon(S.pj[id]).filter((y, j) => j !== i)) }, 'Quitar')]) : null])) : [h('li', { class: 'fh', text: 'No tiene contusiones.' })]));
  }
  pinta();
  box.append(h('h4', { class: 'sh-rub', text: 'Contusiones' }), lista);
  if (can) {
    const dano = inp('', () => {}, { type: 'number', inputmode: 'numeric', 'aria-label': 'Daño no letal recibido', style: 'width:5.5em' });
    box.append(h('div', { class: 'fld-row' }, [h('label', { class: 'fh' }, ['Daño no letal recibido ', dano]), h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      if (dano.value === '') { dano.focus(); return; }
      const ex = numv(dano.value) - soak, n = nivelHerida(ex, tam);
      if (n) anade(n); else out.textContent = 'Daño ' + dano.value + ' contra Absorción ' + soak + ': sin contusión.';
      dano.value = '';
    } }, 'Anotar contusión')]),
    h('div', { class: 'fld-row' }, [num('Medicina o Cirugía de quien lo atiende y ayuda mágica', 0, v => { F.med = numv(v); }).el, cajaDado(F, 'd', 'Tu dado de recuperación (opcional)', 'p. ej. 7')]), out);
  }
  return plegable(box, id, 'contusiones', '.sh-rub', true);
}

/* ------------------------------------------------------------------ los movimientos */
const PROY = w => w.hab === 'Arco' || w.hab === 'Arrojadiza';
const GRUPOS = [['ata', 'Atacar'], ['man', 'Maniobras'], ['def', 'Defenderse'], ['mov', 'Moverse y el orden'], ['gru', 'Mandar un grupo'], ['mag', 'Magia'], ['otr', 'Heridas y otros']];
const suma = L => L.reduce((s, x) => s + x[1], 0);
const RESISTE = { fza: 'Defensa, Evasión o dado de estrés + Fuerza + Pelea + Tamaño', des: 'Defensa, Evasión o dado de estrés + Destreza + Pelea + Tamaño', jin: 'Defensa, Evasión o dado de estrés + Destreza + Montar' };

function movimientos(x) {
  const { pj, c, eq, cb, id } = x, m = cb.mano, w = m.w, car = cb.car, mg = pj.tipo === 'Criatura' && !eq.armas.length ? magiaCriatura(pj).x : null, ef = mg ? Object.assign({}, cb.ef, Object.fromEntries(['ini', 'ata', 'def', 'dan'].map(k => [k, numv(cb.ef[k]) + mg[k]]))) : cb.ef, H = n => numv(habLevel(c, n)), pel = H('Pelea'), tam = numv(tamEf(pj)), carga = cb.carga, L = [];
  const mon = cb.forma ? 0 : Math.min(3, Math.max(0, H('Montar'))), of = reglaOf, nom = w.n || w.t, proy = PROY(w), fa = cb.forma, des = w.hab === 'Pelea',   // (fa: in an animal's shape it fights with natural weapons)
    virt = k => (ef[k] ? [[cb.vt.slice(3).trim(), numv(ef[k])]] : []);
  const cr = pj.tipo === 'Criatura' && pj.criatura ? (pj.criatura.ataques || []).filter(a => a && String(a.n || '').trim() && /\d/.test(String(a.ata || ''))) : [];
  const cifra = v => numv(String(v == null ? '' : v).replace('−', '-').replace('–', '-'));
  const nat = cr.length && !eq.armas.length;   // una criatura lucha con sus armas naturales: sus cifras ya son totales
  const gr = bonoDeGrupo(id), delGrupo = k => (gr && gr.a === k ? [['grupo', gr.v]] : []);   // (the vanguard of a trained group: grupo.js)
  const pAta = (nat ? [[cr[0].n, cifra(cr[0].ata)]].concat(virt('ata')) : [['Des', car('Destreza')], [w.hab, m.hab]].concat(w.ata ? [['arma', w.ata]] : [], virt('ata'))).concat(delGrupo('ata'));
  const pDef = (nat ? [[cr[0].n, cifra(cr[0].def)]].concat(virt('def')) : [['Rap', car('Rapidez')], [m.habDef.n, m.habDef.v]].concat(m.habDef.arma ? [['arma', m.habDef.arma]] : [], m.escudo ? [['escudo', m.escudo]] : [], virt('def'))).concat(delGrupo('def'));
  const pPel = nat ? pAta : des ? pAta : [['Des', car('Destreza')], ['Pelea', pel]].concat(virt('ata'), delGrupo('ata')), dPel = nat ? cifra(cr[0].dan) + numv(ef.dan) : des ? m.dan : car('Fuerza') + numv(ef.dan);
  const add = o => { if (o.dan === null) o.sinDan = true; L.push(o); };   // (a natural weapon that only grabs does no damage)
  const sinCarga = !nat && (w.hab === 'Arco' || /honda|sling/i.test(w.t));
  const habM = nat ? pel : numv(m.hab), habD = nat ? pel : m.habDef.v;

  // atacar
  if (nat) cr.forEach((a, i) => add({ k: 'ata' + i, g: 'ata', n: String(a.n).trim(), ico: 'huella', tl: 'Ataque', partes: [['total de su ficha', cifra(a.ata)]].concat(virt('ata')), esf: 'si', hab: pel, sit: 'ata', contra: 'Defensa', dan: cifra(a.dan) + numv(ef.dan), txt: 'Un ataque con su arma natural.' }));
  if (!nat && fa) cb.armas.forEach((r, i) => { if (r.w.natural && r.ata != null) add({ k: 'ata' + i, g: 'ata', n: r.w.t, ico: 'huella', tl: 'Ataque', partes: [['Des', car('Destreza')], [r.w.hab, r.hab]].concat(r.w.ata ? [['arma', r.w.ata]] : [], virt('ata')), esf: 'si', hab: numv(r.hab), sit: 'ata', contra: 'Defensa', dan: r.dan, sinDan: r.dan == null, txt: 'Un ataque con su arma natural.' + (r.w.d ? ' ' + r.w.d + '.' : '') + (r.dan == null ? ' No hace daño.' : '') }); });
  if (!nat && !w.natural) add({ k: 'ata', g: 'ata', n: des ? 'Atacar a puñetazos' : proy ? 'Disparar: ' + nom : 'Atacar: ' + nom, ico: des ? 'pelea' : proy ? 'arco' : 'espada', tl: 'Ataque', partes: pAta, esf: 'si', hab: habM, mon: mon, proy: proy, sit: proy ? 'proy' : 'ata', contra: 'Defensa', dan: m.dan, arma: des ? null : w,
    txt: proy ? (of('lom-trabado-sin-tiro') ? 'No se puede disparar si estás trabado cuerpo a cuerpo: antes tienes que retirarte. ' : '') + 'Quien se defiende de un proyectil no suma el arma: solo su Habilidad y el escudo. Cada incremento de alcance completo después del primero resta 3.' + (w.alc ? ' El de esta arma es de ' + w.alc + ' pasos.' : '') : 'Si tu Ataque supera su Defensa, la diferencia es la Ventaja y se suma al Daño.' });
  if (of('lom-movimiento')) add({ k: 'carga', g: 'ata', n: 'Carga a pie', ico: 'flecha', regla: 'lom-movimiento', tl: 'Ataque', partes: pAta.concat([['carga', habM]]), esf: 'fijo', dificil: habM, arma: des || nat || w.natural ? null : w, sit: 'ata', contra: 'Defensa', dan: nat ? cifra(cr[0].dan) + numv(ef.dan) : m.dan,
    no: sinCarga ? 'No se puede cargar con un arco, una honda o una ballesta.' : '', txt: 'Avanzas hasta ' + 4 * Math.max(0, 10 + car('Rapidez') - carga) + ' pasos y atacas en el mismo asalto. Gasta un nivel de Fatiga y suma tu Habilidad de combate al Ataque; por terreno difícil no la suma. Si vas más rápido que deprisa, correr puede costar otro nivel.' });
  if (of('lom-montado') && !nat && !fa) add({ k: 'cargam', g: 'ata', n: 'Carga a caballo', ico: 'herradura', regla: 'lom-montado', tl: 'Ataque', partes: pAta.concat([['carga', habM], ['a caballo', mon]]), dificil: habM, arma: des || w.natural ? null : w, sit: 'ata', contra: 'Defensa', dan: nat ? cifra(cr[0].dan) + numv(ef.dan) : m.dan,
    no: sinCarga ? 'No se puede cargar con un arco, una honda o una ballesta.' : '', txt: 'La Fatiga la gasta el caballo y el jinete no puede hacer un sobresfuerzo. Si aciertas a alguien más pequeño que el caballo, tiene que resistir el impacto contra tu Daño (sin restar su Aguante) + el Tamaño del caballo, o cae.' });
  { const libre = des || nat || /porra|garrote|clava|bast[oó]n|club|staff|cudgel/i.test(w.t || ''), con = of('lom-contusiones');
    if (!proy) add({ k: 'ref', g: 'ata', n: 'Refriega (sin matar)', ico: 'pelea', regla: con ? 'lom-contusiones' : '', tl: 'Ataque', partes: pAta.concat(libre ? [] : [['golpear con cuidado', -3]]), esf: 'si', hab: habM, sit: 'ata', contra: 'Defensa', noletal: true, dan: libre || con ? (nat ? dPel : m.dan) : m.dan - numv(w.dan),
      txt: (libre ? '' : 'Con un arma de verdad resta 3 al Ataque' + (con ? '. ' : ' y su Daño no cuenta. ')) + (con ? 'El daño que pase de su Aguante deja una contusión de esa gravedad en lugar de una herida.' : 'En lugar de la herida: ligera, 1 nivel de Fatiga; media, 2; grave, 2 y una herida ligera; si incapacita, 3 y una ligera; mortal, 5 y una media.') }); }
  add({ k: 'grupo', g: 'ata', n: 'Romper un grupo', ico: 'hacha', tl: 'Ataque', partes: pAta, esf: 'si', hab: habM, contra: 'Defensa', vent: 0, no: proy ? 'Solo cuerpo a cuerpo.' : '', txt: 'Ataque − Defensa ≥ 0: sin daño, el grupo rival se parte en partes iguales. Dos grupos o más contra uno.' });

  // maniobras
  const manos = !des && !nat && !w.natural ? ' Es un ataque con Pelea: hace falta tener las manos libres.' : '';
  const mb = (k, n, vent, txt, o) => add(Object.assign({ k: k, g: 'man', n: n, ico: 'pelea', tl: 'Ataque', partes: pPel, esf: 'si', hab: pel, contra: 'Defensa', vent: vent, txt: txt }, o || {}));
  if (of('lom-maniobras')) {
    const r = { regla: 'lom-maniobras' }, R = t => ' Se resiste con ' + t + '.';
    mb('derribar', 'Derribar o lanzar', 3, 'El rival cae y tú sigues en pie. Solo se hace daño (una herida ligera) si pifia al resistir. Levantarse es una acción.' + R(RESISTE.des) + manos, r);
    mb('agarrar', 'Agarrar', 1, 'Lo sujetas hasta tu próximo turno, y hay que volver a lograrlo para mantenerlo. Tiene −6 a sus ataques y a casi todas sus reacciones y no puede hacer gestos para lanzar hechizos. Se suelta agarrándote él o haciéndote cualquier herida o contusión.' + R(RESISTE.fza) + manos, r);
    mb('inmovilizar', 'Inmovilizar', 6, 'Contra el suelo (si ya ha caído; tú acabas también en el suelo) o contra una pared. Queda indefenso hasta tu próxima acción: solo puede usar magia sin gestos.' + R('Pelea, ' + RESISTE.fza) + manos, r);
    mb('placar', 'Placar', 1, 'Caéis los dos, sin daño. Si fallas seguís en pie; si pifias, caes tú.' + R(RESISTE.des) + manos, r);
    mb('desarmar', 'Desarmar', 9, 'Su arma cae al suelo. Para recogerla tiene que gastar una acción y desengancharse.' + R('Defensa o Evasión'), Object.assign({ partes: pAta, hab: habM, no: proy ? 'Solo cuerpo a cuerpo.' : '', ico: 'espada' }, r));
    mb('objeto', 'Quitar algo que lleva puesto', 6, 'Un amuleto, una bolsa, un yelmo…' + R(RESISTE.fza) + manos, r);
    mb('desmontar', 'Desmontar a un jinete', 6, 'Cae al suelo y sufre el daño de la caída. También se puede con un arma de asta.' + R(RESISTE.jin), Object.assign({ partes: proy ? pPel : pAta, hab: proy ? pel : habM, ico: 'herradura' }, r));
    mb('arrebatar', 'Arrebatar el arma', 12, 'Te quedas con el arma que empuña, o con otra cosa que lleve en la mano, como un bastón de mago.' + R('Defensa, Evasión o un Ataque cuerpo a cuerpo') + manos, r);
  } else {
    mb('presa', 'Presa', 1, 'La Ventaja que consigas es la Fuerza de la Presa; con más ataques se suma. El apresado no puede moverse ni atacar a otros.' + manos);
    mb('derribar', 'Derribar', 3, 'El rival cae al suelo.' + manos);
    mb('objeto', 'Quitar un objeto', 6, 'Le arrancas algo que lleva, como un amuleto.' + manos);
    mb('desarmar', 'Desarmar', 9, 'Su arma cae.', { partes: proy ? pPel : pAta, hab: proy ? pel : habM, ico: 'espada' });
    mb('arrebatar', 'Quitarle el arma que empuña', 12, 'Te quedas con su arma.' + manos);
  }
  if ((nat || fa) && of('lom-constriccion')) mb('constri', 'Constricción', 1, 'Solo contra alguien de menor Tamaño (menos de ' + sgn(tam) + '). Mientras lo sujete le falta el aire: Vitalidad cada cinco asaltos. En los asaltos siguientes puede seguir apretando y atacar también con otras armas.', { regla: 'lom-constriccion', partes: [['Des', car('Destreza')], ['Pelea', pel], ['constricción', 3]].concat(virt('ata')), ico: 'espiral' });

  // defenderse
  const fija = of('lom-defensa-fija'), eva = of('lom-evasion');
  add({ k: 'def', g: 'def', cc: true, n: 'Defenderse', ico: 'escudo', tl: 'Defensa', partes: pDef, esf: 'si', hab: habD, mon: mon, sit: 'def', fija: fija, contra: 'Ataque', txt: 'Es una reacción: no gasta tu acción y no hay límite por asalto.' + (eva ? ' Con la Evasión encendida, solo vale contra ataques cuerpo a cuerpo.' : '') });
  if (!eva) add({ k: 'defp', g: 'def', aireD: true, n: 'Defenderse de proyectiles', ico: 'diana', tl: 'Defensa', partes: (nat ? [['Pelea', pel]] : [[m.habDef.n, m.habDef.v]]).concat(eq.escudo ? [['escudo', eq.escudo.def]] : []), esf: 'si', hab: habD, mon: mon, sit: 'def', fija: fija, contra: 'Ataque', txt: 'Contra flechas y piedras las armas no ayudan: solo cuentan tu Habilidad de combate y el escudo.' });
  else add({ k: 'eva', g: 'def', aireD: true, cc: true, n: 'Evasión', ico: 'huella', regla: 'lom-evasion', tl: 'Evasión', partes: [['Rap', car('Rapidez')], ['Pelea', pel], ['Tamaño', -tam], ['Carga', -carga]].concat(eq.escudo ? [['escudo', eq.escudo.def]] : []), jinete: fa ? null : [['Montar en vez de Pelea', H('Montar') - pel]], sit: 'def', fija: fija, contra: 'Ataque', txt: 'Esquivar en lugar de parar: vale contra cualquier ataque, también proyectiles, si puede moverse. El escudo ayuda contra flechas, pero no contra un pisotón de dragón.' });
  add({ k: 'defender', g: 'def', n: 'Defender a otro', ico: 'corazon', sin: 'sin tirada', txt: of('lom-interceptar') ? 'Con «Defensores que interceptan» encendida hay que ganar la Prioridad: usa «Interceptar».' : 'Mientras tú (o cualquier otro defensor) sigas en pie, solo pueden herir a quien defiendes si pifias la Defensa. No puede haber más defendidos que defensores.' });
  if (of('lom-interceptar')) add({ k: 'interceptar', g: 'def', n: 'Interceptar', ico: 'escudo', regla: 'lom-interceptar', tl: 'Prioridad', partes: [['Rap', car('Rapidez')], [nat ? 'Pelea' : w.hab, habM], ['Carga', -carga]], contra: 'Prioridad', txt: 'Defender a alguien ocupa todo el asalto: no atacas. A cada enemigo que se acerque a dos pasos o ataque a quien defiendes le tiras la Prioridad; si ganas, queda trabado contigo y tiene que atacarte a ti o perder su acción.' });
  add({ k: 'retirarse', g: 'def', n: 'Retirarse', ico: 'flecha', tl: 'Defensa', partes: pDef, esf: 'si', hab: habD, intentos: true, fija: fija, contra: 'Ataque', supera: true, txt: 'En tu turno, en vez de atacar. Tu Defensa tiene que superar el Ataque de todos los que te atacaron en el asalto anterior; si nadie lo hizo, sales sin tirar. Cada intento seguido suma +3.' + (of('lom-sin-traba') ? ' Los proyectiles no traban: solo cuentan los rivales cuerpo a cuerpo, no quien te tiene a tiro.' : '') });
  if (of('lom-temeraria')) add({ k: 'temeraria', g: 'def', n: 'Huir sin mirar atrás', ico: 'cuernos', regla: 'lom-temeraria', sin: 'Defensa 0', txt: 'Te marchas sin tirar, pero tu rival tiene un ataque libre contra Defensa 0. Muy peligroso, salvo si sus armas no te afectan.' });
  if (of('lom-maniobras')) {
    add({ k: 'resf', g: 'def', n: 'Resistir a la fuerza', ico: 'pesa', regla: 'lom-maniobras', tl: 'Resistencia', partes: [['Fue', car('Fuerza')], ['Pelea', pel], ['Tamaño', tam]], contra: 'Ataque', txt: 'En lugar de la Defensa, contra agarrar, inmovilizar o quitar un objeto. Te libras si el Ataque no llega a la Ventaja de su maniobra.' });
    add({ k: 'resd', g: 'def', n: 'Resistir con agilidad', ico: 'pelea', regla: 'lom-maniobras', tl: 'Resistencia', partes: [['Des', car('Destreza')], ['Pelea', pel], ['Tamaño', tam]], jinete: fa ? null : [['Montar en vez de Pelea y Tamaño', H('Montar') - pel - tam]], contra: 'Ataque', txt: 'En lugar de la Defensa, contra derribar, lanzar o placar; a caballo, con Montar, contra quien quiera desmontarte.' });
  }
  if (of('lom-montado')) {
    add({ k: 'impacto', g: 'def', n: 'Resistir el impacto de una carga', ico: 'herradura', regla: 'lom-montado', tl: 'Resistencia', partes: [['Fue', car('Fuerza')], ['Tamaño', tam], [nat ? 'Pelea' : w.hab, habM]], contra: 'Daño + Tamaño del caballo', txt: 'A pie, cuando te acierta una carga a caballo. Si no llegas a su Daño (sin restar tu Aguante) + el Tamaño del caballo, caes al suelo.' });
    if (H('Montar') > 0 && !fa) add({ k: 'impactom', g: 'def', n: 'Aguantar en la silla', ico: 'herradura', regla: 'lom-montado', tl: 'Resistencia', partes: [['Des', car('Destreza')], ['Montar', H('Montar')]], silla: true, contra: 'Daño + Tamaño del caballo', txt: 'Montado, cuando te acierta una carga a caballo. Si no llegas a su Daño (sin restar tu Aguante) + el Tamaño de su caballo, caes de la silla y puedes hacerte daño en la caída.' });
  }

  // moverse y el orden
  add({ k: 'ini', g: 'mov', n: 'Iniciativa', ico: 'pergamino', tl: 'Iniciativa', partes: nat ? [[cr[0].n, cifra(cr[0].ini)]].concat(virt('ini')) : [['Rap', car('Rapidez')]].concat(w.ini ? [['arma', w.ini]] : [], carga ? [['Carga', -carga]] : [], virt('ini')), txt: 'Se tira una vez para todo el combate. Con una Iniciativa alta puedes esperar y actuar más tarde en el asalto.' });
  if (of('lom-movimiento')) {
    const p = Math.max(0, 10 + car('Rapidez') - carga), mv = (k, n, x4, t) => add({ k: k, g: 'mov', n: n, ico: 'huella', regla: 'lom-movimiento', sin: p * x4 + ' pasos', txt: t + ' Moverse es una acción: no se ataca en ese asalto. Por terreno difícil, ' + Math.ceil(p * x4 / 2) + ' pasos y un dado de pifia más. Si está trabado en combate, antes tiene que retirarse.' });
    mv('andar', 'Andar', 1, 'Casi nunca se anda en combate.'); mv('deprisa', 'Ir deprisa', 2, 'El paso normal en el campo de batalla.'); mv('correr', 'Correr', 4, 'Muy rápido, pero cansa: puede pedir una tirada de Fatiga.');
  }
  if (of('lom-interrumpir')) {
    const pr = (k, n, l, v, t) => add({ k: k, g: 'mov', n: n, ico: 'diana', regla: 'lom-interrumpir', tl: 'Prioridad', partes: [['Rap', car('Rapidez')], [l, v], ['Carga', -carga]], contra: 'Prioridad', txt: t + ' Antes tienes que haber retrasado tu acción. Resuelve primero quien saque más; en empate, la mayor Rapidez. Ganes o pierdas, la acción retrasada se gasta.' });
    pr('intata', 'Interrumpir atacando', nat ? 'Pelea' : w.hab, habM, 'Te adelantas a la acción de otro con un ataque.'); pr('intmov', 'Interrumpir moviéndote', 'Atletismo', H('Atletismo'), 'Te adelantas para moverte o apartarte.');
    if (x.mago) pr('inthz', 'Interrumpir con un hechizo', 'Precisión', H('Precisión'), 'No es un lanzamiento rápido: si pierdes, todavía puedes intentar uno.');
  }
  if (of('lom-carga-interr')) {
    const t = ' Antes tienes que haber retrasado tu acción.' + (of('lom-interrumpir') ? ' Quien carga a pie tira su Prioridad con su Habilidad de combate.' : ''), r = 'lom-carga-interr';
    if (of('lom-interrumpir')) add({ k: 'cargaint', g: 'mov', n: 'Interrumpir una carga', ico: 'flecha', regla: r, tl: 'Prioridad', partes: [['Rap', car('Rapidez')], [nat ? 'Pelea' : w.hab, habM], ['Carga', -carga]], atl: H('Atletismo') - habM, contra: 'Prioridad', txt: 'Alguien carga a pie contra ti: le atacas antes de que llegue, cuerpo a cuerpo o con un proyectil, o te apartas de su camino.' + t });
    else add({ k: 'cargaint', g: 'mov', n: 'Interrumpir una carga', ico: 'flecha', regla: r, sin: 'atacas antes', txt: 'Alguien carga a pie contra ti: le atacas en respuesta, cuerpo a cuerpo o con un proyectil.' + t });
  }
  if (of('lom-saltar-silla') && !fa) add({ k: 'silla', g: 'mov', n: 'Subir de un salto a la silla', ico: 'herradura', regla: 'lom-saltar-silla', tl: 'Salto', partes: [['Fue', car('Fuerza')], ['Atletismo', H('Atletismo')], ['Carga', -carga]], fd: 6, bien: 'queda montado.', mal: 'se queda de pie detrás del caballo.', txt: (of('lom-rapidas') ? 'Es una acción rápida. ' : '') + 'Si no te has movido antes de saltar, puedes cabalgar en el mismo asalto.' });
  { const tz = of('lom-ballestas') && !nat && /ballesta|crossbow|arbalest/i.test(w.t || '') ? tensar(w.t, car('Fuerza')) : null;
    if (tz) add({ k: 'tensar', g: 'mov', n: 'Tensar la ballesta', ico: 'arco', regla: 'lom-ballestas', sin: tz[0], txt: tz[1] + ' Es una acción prolongada: mientras dura no atacas.' + (of('lom-rapidas') ? ' Disparar la ballesta ya cargada es una acción rápida.' : '') }); }
  if (of('lom-rapidas')) add({ k: 'rapidas', g: 'mov', n: 'Acciones rápidas', ico: 'llama', regla: 'lom-rapidas', sin: '1 por turno', txt: 'Una además de tu acción normal, antes o después de ella, o hasta cuatro en lugar de ella: desenvainar, soltar algo, coger algo de una mesa, gritar una orden de diez palabras como mucho, levantarte si estás agachado, saltar de la silla o a ella, cambiar a la forma de la bestia interior o disparar un arco ya tensado o una ballesta ya cargada.' });

  // mandar un grupo: tira el líder
  const lid = H('Liderazgo'), man = (k, n, fds, bien, mal, txt, o) => add(Object.assign({ k: k, g: 'gru', n: n, ico: 'pergamino', regla: 'lom-moral', tl: 'Mando', partes: [['Pre', car('Presencia')], ['Liderazgo', lid]], fds: fds, bien: bien, mal: mal, txt: txt }, o || {}));
  if (of('lom-lider')) man('entrenar', 'Entrenar deprisa a un grupo', ENTRENA, 'el grupo queda entrenado en ese tiempo.', 'el grupo no estará entrenado hasta el final de la estación; con una pifia, la estación se pierde.', 'Comunicación + Liderazgo + dado ≥ Dificultad.',
    { regla: 'lom-lider', tl: 'Entrenamiento', partes: [['Com', car('Comunicación')], ['Liderazgo', lid]] });
  if (of('lom-moral')) {
    man('disciplina', 'Disciplina', DISCIPLINA, 'el grupo mantiene la formación.', 'el grupo queda desordenado.', 'Presencia + Liderazgo + Leal + dado ≥ Dificultad. Reacción.', { rasgo: 'Leal más bajo del grupo' });
    man('moral', 'Moral', MORAL, 'el grupo aguanta.', 'el grupo queda desordenado; si ya lo estaba, se desbanda y huye.', 'Presencia + Liderazgo + Valiente + dado ≥ Dificultad. Reacción.', { rasgo: 'Valiente más bajo del grupo' });
    man('reagrupar', 'Reagrupar', REAGRUPA, 'un grupo desbandado pasa a desordenado, y uno desordenado se recompone.', 'el grupo sigue igual.', 'Presencia + Liderazgo + dado ≥ Dificultad + bajas. Gasta la acción. Baja: herida media o peor.', { fdMas: BAJAS });
    man('vanguardia', 'Cambiar la vanguardia', null, 'el grupo pasa a tirar con las cifras de la nueva vanguardia.', 'el grupo sigue sin vanguardia: no puede atacar.', 'Presencia + Liderazgo + dado ≥ 9. Sin tirada tras un asalto sin luchar.', { fd: 9 });
    man('tomarmando', 'Tomar el mando', null, 'es el nuevo líder; si lo logran varios, el del total más alto.', 'el grupo sigue sin líder y falla sus tiradas de Moral y Disciplina.', 'Presencia + Liderazgo + dado ≥ 9. Sin tirada tras un asalto sin luchar.', { fd: 9 });
  }

  // magia
  if (x.mago) add({ k: 'hechizo', g: 'mag', n: 'Lanzar un hechizo', ico: 'cristal', tl: 'Iniciativa', partes: [['Rap', car('Rapidez')]], enlace: ['#pj--' + id + '--hechizos', 'Ir a sus hechizos'], txt: 'Lleva un asalto. Los hechizos no tienen modificador de Iniciativa: solo cuenta la Rapidez. El lanzamiento rápido es una reacción y no tiene Iniciativa propia.' });
  if (x.mago && of('lom-lanzrapido')) add({ k: 'lrapido', g: 'mag', n: 'Lanzamiento rápido', ico: 'cristal', regla: 'lom-lanzrapido', tl: 'Velocidad', partes: [['Rap', car('Rapidez')], ['Precisión', H('Precisión')]], contra: 'Prioridad del interrumpido', txt: 'No hace falta haber retrasado la acción. Aquel a quien interrumpes tira su Prioridad (Rapidez + la Habilidad de su acción − Carga + dado de estrés) y esa es la Dificultad de tu velocidad, en lugar de su Iniciativa. Después, el hechizo se lanza con las reglas de siempre.' });

  // heridas y otros
  if (of('lom-choque') && !proy && !nat && !fa && !des) add({ k: 'choque', g: 'otr', n: 'Rotura del arma o el escudo', ico: 'espada', regla: 'lom-choque', tl: 'Rotura', partes: [[w.hab, habM]], sinMalus: true, fds: [[9, 'Arma o escudo normal'], [15, 'Arma improvisada: una herramienta, un cuchillo de cocina…']], bien: 'el arma aguanta.', mal: 'pierde un nivel de daño, y se rompe al perder el último (dos en casi todas las armas; uno en las lanzas).',
    txt: 'Cuando un Ataque cuerpo a cuerpo iguala justo la Defensa. Primero, los dos tiran Fuerza + Habilidad con el arma + un dado simple (tú, ' + sgn(car('Fuerza') + habM) + ' + dado); quien saque menos hace esta tirada. Quien se defendía elige si tira por el arma o por el escudo.' });
  if (of('lom-secuelas')) add({ k: 'secuela', g: 'otr', n: 'Evitar una secuela', ico: 'gota', regla: 'lom-secuelas', tl: 'Vitalidad', partes: [['Vit', car('Vitalidad')]], fd: 6, sinMalus: true, bien: 'no queda secuela.', mal: 'queda una secuela: un Defecto Menor que decide el narrador.', txt: 'Justo al recibir una herida que incapacita.' });
  if (of('lom-mitigar')) add({ k: 'mitigar', g: 'otr', n: 'Mitigar una herida mortal', ico: 'cruz', regla: 'lom-mitigar', sin: 'lo decide el narrador', txt: 'Una herida que incapacita puede quedar en grave y un Defecto Menor. Una mortal, en una que incapacita y un Defecto Menor, o en grave y un Defecto Mayor. El Defecto refleja la mutilación o la lesión permanente.' });
  return L;
}

/* las tablas de los grupos (Lords of Men, pp. 133-135): [Dificultad, qué pasa] */
const ENTRENA = [[6, 'Dos meses'], [9, 'Seis semanas'], [12, 'Un mes'], [15, 'Quince días'], [18, 'Una semana']];
const DISCIPLINA = [[3, 'Se mueve por terreno difícil'], [6, 'Corre, sin cargar'], [6, 'El enemigo se retira'], [6, 'Pasa del cuerpo a cuerpo a los proyectiles, o al revés'], [9, 'El enemigo se desbanda'], [9, 'El grupo se retira']];
const MORAL = [[6, 'Recibe heridas de proyectiles y no tiene con qué responder'], [6, 'Le carga una fuerza parecida'], [9, 'Le carga una fuerza muy superior'], [9, 'Lo emboscan o atacan por la espalda'], [9, 'Todos tienen −3 o peor por heridas'], [9, 'Cae la vanguardia o el líder']];
const REAGRUPA = [[3, 'No está trabado en combate'], [6, 'Le disparan'], [9, 'Trabado cuerpo a cuerpo'], [12, 'Desbandado y perseguido de cerca']], BAJAS = [[0, 'Sin bajas'], [1, 'Con bajas (+1)'], [3, 'La mitad o más son bajas (+3)']];
/* lo que se tarda en tensar una ballesta (Lords of Men, pp. 138-139): [asaltos, cómo] */
function tensar(n, fue) {
  const as = x => x + (x === 1 ? ' asalto' : ' asaltos');
  if (/pesada|heavy/i.test(n)) return [as(6), 'Se tensa con su cranequín en seis asaltos. Si te interrumpen, puedes seguir luego donde lo dejaste.'];
  if (/torno|arbalest/i.test(n)) return [as(4), 'Con un torno de manivela, cuatro asaltos; con poleas, ' + as(Math.max(1, 6 - fue)) + ' (6 menos tu Fuerza). Si te interrumpen, puedes seguir luego donde lo dejaste.'];
  return fue >= 3 ? [as(1), 'Con Fuerza +3 o más la tensas a mano en un asalto.'] : [as(3), 'Con el gancho del cinturón, tres asaltos. En la Baja Edad Media, con pie de cabra, dos.'];
}
const EMBOTADA = [['no', 'Normal'], ['tor', 'Embotada para torneo (−3 al Daño)'], ['pie', 'De piedra (−2 al Daño)']];

/* ------------------------------------------------------------------ la ventana de un movimiento */
const COBERTURA = [['0', 'Sin cobertura'], ['3', 'Un cuarto: un árbol delgado (+3)'], ['6', 'La mitad: una esquina, una puerta (+6)'], ['9', 'Tres cuartos: un muro al pecho (+9)'], ['12', 'Casi total: una aspillera (+12)']];
const OCULTO = [['0', 'Se ve bien'], ['1', 'Ligera: niebla, sombras, maleza'], ['2', 'Media: humo, follaje denso'], ['3', 'Pesada: una noche oscura'], ['4', 'Total: una cueva sin luz']], OC_A = [0, 1, 3, 6, 9], OC_D = [0, 3, 6, 9, 9];
const AIRES = [['0', 'Parado'], ['-1', 'Al paso o al trote (−1)'], ['-3', 'A medio galope (−3)'], ['-6', 'Al galope (−6)']], AIRES_D = [['0', 'Parado o a pie'], ['1', 'Al paso o al trote (+1)'], ['3', 'A medio galope (+3)'], ['6', 'Al galope (+6)']];
const chip = (m, fis) => (m.sin ? m.sin : sgn(suma(m.partes) + (m.sinMalus ? 0 : fis.total || 0)));
const totalTxt = v => (v < 0 ? '−' + -v : String(v));

function abre(m, x) {
  const { id, pj, can } = x, F = { d: '' }, O = { esf: m.esf === 'fijo', cab: false, dif: false, dist: 0, otro: 0, rival: '', pif: 1, cob: '0', ocu: '0', alt: false, aire: '0', aireD: '0', silla: 0, intentos: 0, fd: '0', fdm: '0', rasgo: 0, otroE: false, emb: 'no', yel: false, atl: false }, r = m.regla ? fichaRegla(m.regla) : null;
  const out = h('p', { class: 'note mc-res', 'aria-live': 'polite' }), cuerpo = [];
  cuerpo.push(h('p', { text: m.txt }));
  if (r) cuerpo.push(h('p', { class: 'fh' }, ['Nueva regla oficial: «' + r.n + '», Lords of Men, p. ' + r.pag + '. ', h('a', { href: '#lords-of-men--' + r.sec, target: '_blank', rel: 'noopener', text: 'Leer la regla' })]));
  if (m.enlace) cuerpo.push(h('p', null, h('a', { href: m.enlace[0], onclick: () => close(), text: m.enlace[1] })));
  const pie = [];
  let close = null;
  if (!m.sin) {
    const linea = h('p', { class: 'mc-suma' }), situ = reglaOf('lom-situaciones') && m.sit, montR = reglaOf('lom-montado');
    let gastado = false;
    const fis = () => estadoFisico(Object.assign({}, S.pj[id] || pj));
    const extras = () => {
      const E = [];
      if (m.esf === 'si' && O.esf) E.push(['sobresfuerzo', m.hab]);
      if (O.dif && m.dificil) E.push(['terreno difícil', -m.dificil]);
      if (O.cab) { if (m.proy && montR) { if (numv(O.aire)) E.push(['aire del caballo', numv(O.aire)]); } else if (m.jinete) E.push(...m.jinete); else E.push(['a caballo', m.mon]); }
      if (m.silla && O.silla) E.push(['silla', O.silla]);
      if (O.dist) E.push(['alcance', -3 * O.dist]);
      if (m.aireD && numv(O.aireD)) E.push(['caballo en movimiento', numv(O.aireD)]);
      if (O.otroE) E.push(['con el otro extremo', -1]);
      if (O.rasgo) E.push(['rasgo del grupo', O.rasgo]);
      if (O.atl) E.push(['Atletismo en vez del arma', m.atl]);
      if (O.intentos) E.push(['intentos anteriores', 3 * O.intentos]);
      if (situ) {
        if (m.sit === 'def') { const cb = numv(O.cob), oc = OC_D[numv(O.ocu)]; if (cb || oc) E.push(cb >= oc ? ['cobertura', cb] : ['ocultación', oc]); } else if (m.sit === 'ata' && numv(O.ocu)) E.push(['ocultación', OC_A[numv(O.ocu)]]);
        if (O.alt) E.push(['desde arriba', 1]);
      }
      if (O.otro) E.push(['otros', O.otro]);
      return E;
    };
    // la Dificultad de una tabla (los grupos, la rotura) y el Daño del arma embotada o de piedra
    const fd = () => (m.fds ? m.fds[numv(O.fd)][0] + (m.fdMas ? m.fdMas[numv(O.fdm)][0] : 0) : m.fd);
    const dan = () => (m.dan == null || !m.arma || O.emb === 'no' ? m.dan : m.dan + (O.emb === 'tor' ? -3 : Math.max(Math.min(1, numv(m.arma.dan)), numv(m.arma.dan) - 2) - numv(m.arma.dan)));
    // la Fatiga que va a gastar ya cuenta en el malus de la tirada
    const malus = () => { const e = fis(); return m.sinMalus ? 0 : (O.esf && !gastado ? estadoFisico(Object.assign({}, S.pj[id] || pj, { fatiga: Math.min(e.tr.length - 1, e.fl + 1) })) : e).total || 0; };
    const pinta = () => {
      const L = m.partes.concat(extras()), ml = malus();
      linea.replaceChildren(h('b', { text: m.tl + ' ' + totalTxt(suma(L) + ml) }), ' + ' + (m.fija ? '6 fijo' : 'dado') + ': ' + L.map(([l, v]) => l + ' ' + sgn(v)).join(', ') + (ml ? ', heridas y fatiga ' + sgn(ml) : '') + '.');
    };
    const ck = (k, t) => h('label', { class: 'fh chk' }, [h('input', { type: 'checkbox', checked: O[k] ? true : null, onchange: ev => { O[k] = ev.target.checked; pinta(); } }), ' ' + t]);
    const nm = (k, t, min) => num(t, O[k], v => { O[k] = min != null ? Math.max(min, Math.round(numv(v))) : Math.round(numv(v)); pinta(); }).el;
    const sl = (k, t, op) => h('label', { class: 'fh' }, [t + ' ', sel(op, O[k], v => { O[k] = v; pinta(); })]);
    const e0 = fis(), sinFat = e0.fl >= e0.tr.length - 2;
    cuerpo.push(linea);
    const fila = [];
    if (m.esf === 'si') fila.push(ck('esf', 'Sobresfuerzo: gasta un nivel de Fatiga y suma ' + sgn(m.hab)));
    if (m.dificil) fila.push(ck('dif', 'Por terreno difícil (sin el bono de la carga)'));
    if (m.jinete) fila.push(ck('cab', 'A caballo: ' + m.jinete[0][0]));
    else if (m.mon || (m.proy && montR)) fila.push(ck('cab', m.proy && montR ? 'A caballo' : 'A caballo (' + sgn(m.mon) + ')'));
    if (m.arma && !m.proy && reglaOf('lom-otro-extremo')) fila.push(ck('otroE', 'Con el otro extremo: el segundo tipo de daño del arma (−1)'));
    if (m.cc && !m.fija && reglaOf('lom-sin-yelmo')) fila.push(ck('yel', 'Con la cabeza descubierta: un dado de pifia más'));
    if (m.atl != null) fila.push(ck('atl', 'Apartándote de su camino: con Atletismo'));
    if (situ) fila.push(ck('alt', 'Desde un sitio más alto (+1)'));
    if (fila.length) cuerpo.push(h('div', { class: 'mc-ops' }, fila));
    const campos = [], lista = (k, t, L) => sl(k, t, L.map((y, i) => [String(i), y[1] + (k === 'fd' ? ' (' + y[0] + ')' : '')]));
    if (m.fds) campos.push(lista('fd', 'Dificultad', m.fds));
    if (m.fdMas) campos.push(lista('fdm', 'Bajas', m.fdMas));
    if (m.rasgo) campos.push(nm('rasgo', m.rasgo, 0));
    if (m.arma && reglaOf('lom-embotadas')) campos.push(sl('emb', 'El arma', EMBOTADA));
    if (m.aireD && reglaOf('lom-caballo-def')) campos.push(sl('aireD', 'Tu caballo va', AIRES_D));
    if (m.proy) campos.push(nm('dist', 'Incrementos de alcance de más', 0));
    if (m.proy && montR) campos.push(sl('aire', 'Aire del caballo', AIRES));
    if (m.silla) campos.push(h('label', { class: 'fh' }, ['Silla ', sel([['0', 'Normal'], ['3', 'De arzón alto, de torneo o guerra (+3)'], ['-3', 'Sin estribos (−3)']], '0', v => { O.silla = numv(v); pinta(); })]));
    if (m.intentos) campos.push(nm('intentos', 'Intentos seguidos ya hechos', 0));
    if (situ && m.sit === 'def') campos.push(sl('cob', 'Cobertura', COBERTURA));
    if (situ && m.sit !== 'proy') campos.push(sl('ocu', m.sit === 'def' ? 'Cómo se te oculta' : 'Atacas sin que te vean bien', OCULTO));
    campos.push(nm('otro', 'Otros modificadores'));
    if (!m.fija) campos.push(nm('pif', 'Dados de pifia', 0));
    if (m.contra) campos.push(h('label', { class: 'fh' }, [m.contra + ' del rival (opcional) ', inp('', v => { O.rival = v; }, { type: 'number', inputmode: 'numeric', style: 'width:5.5em', 'aria-label': m.contra + ' del rival' })]));
    cuerpo.push(h('div', { class: 'fld-row' }, campos));
    if (!m.fija) cuerpo.push(dadosVerdad([cajaDado(F, 'd', 'Tu dado', 'p. ej. 1 6')]));
    if (m.esf === 'fijo') cuerpo.push(h('p', { class: 'fh', text: can ? 'Al tirar se gasta el nivel de Fatiga en la ficha.' : 'Gasta un nivel de Fatiga: apúntalo.' }));
    cuerpo.push(out);
    const tirar = h('button', { type: 'button', class: 'btn' }, m.fija ? 'Calcular' : 'Tirar ' + m.tl);
    tirar.addEventListener('click', () => {
      const f = m.fija ? null : lee(() => dadosDe(F.d));
      if (f === false) return;
      const e = fis();
      if (e.fuera) { out.textContent = e.fuera + '.'; return; }
      if (O.esf && !gastado) {
        const nf = e.fl + 1;
        if (nf >= e.tr.length - 1 && !window.confirm('Con ese nivel de Fatiga queda inconsciente. ¿Seguir?')) return;
      }
      const ml = malus(), L = m.partes.concat(extras());
      let d = m.fija ? { v: 6, pifia: false, txt: '6 fijo', dados: [] } : f || estres(Math.max(1, O.pif + (O.yel ? 1 : 0)));
      if (!f && !m.fija && O.pif + (O.yel ? 1 : 0) < 1 && d.pifia) d = Object.assign({}, d, { pifia: false, txt: '0 · sin dados de pifia' });
      const tot = d.pifia ? 0 : d.v + suma(L) + ml, T = [m.tl + ' ' + totalTxt(tot) + (d.pifia ? ' (pifia: ' + d.txt + ')' : ' (dado ' + d.txt + ', ' + L.map(([l, v]) => l + ' ' + sgn(v)).join(', ') + (ml ? ', heridas y fatiga ' + sgn(ml) : '') + ')') + '.'];
      if (O.esf && !gastado) { gastado = true; if (can) { saveHurt(id, { fatiga: Math.min(e.tr.length - 1, e.fl + 1) }); toast((pj.nombre || 'El personaje') + ': gasta un nivel de Fatiga'); } T.push(can ? 'Ha gastado un nivel de Fatiga (si vuelves a tirar en esta ventana, no gasta otro).' : 'Apunta el nivel de Fatiga gastado.'); }
      if (fd() != null) T.push('Contra Dificultad ' + fd() + ': ' + (!d.pifia && tot >= fd() ? m.bien : m.mal));
      else if (m.contra && String(O.rival).trim() !== '') T.push(contra(Object.assign({}, m, { dan: dan() }), tot, numv(O.rival)));
      else if (m.dan != null) T.push('Si aciertas, el Daño es ' + totalTxt(dan()) + ' + la Ventaja.');
      else if (m.vent != null) T.push('Lo logras con Ventaja ' + m.vent + ' o más.');
      out.textContent = T.join(' ');
      pinta();
    });
    pie.push(tirar);
    if (m.esf && sinFat && !e0.fuera) cuerpo.push(h('p', { class: 'fh', text: 'Ojo: le queda un solo nivel de Fatiga antes de caer inconsciente.' }));
    pinta();
  }
  pie.push(h('button', { type: 'button', class: 'btn ghost', onclick: () => close() }, 'Cerrar'));
  close = openModal(m.n + ' · ' + (pj.nombre || ''), cuerpo, pie);
}
function contra(m, tot, rv) {
  const v = tot - rv;
  if (m.contra === 'Prioridad del interrumpido') return v >= 0 ? 'Llegas a tiempo: el hechizo se lanza antes.' : 'No llegas a tiempo.';
  // the Clash (Lords of Men, p. 138): hand to hand, an Attack that just equals the Defense
  if (!v && reglaOf('lom-choque') && ((m.k === 'ata' || m.k === 'carga' || m.k === 'cargam') && !m.proy || m.k === 'def')) return 'Igualados: el golpe no entra, pero puede romperse un arma. Cada uno tira Fuerza + Habilidad con el arma + un dado simple, y quien saque menos hace «Rotura del arma o el escudo».';
  if (m.contra === 'Defensa') {
    if (m.vent != null) return 'Ventaja ' + totalTxt(v) + ', hace falta ' + m.vent + ': ' + (v >= m.vent ? 'lo logras' + (m.k === 'presa' ? ', con Fuerza de la Presa ' + v : '') + '.' : 'no lo logras.');
    if (m.sinDan) return v > 0 ? 'Ventaja ' + v + ': aciertas. No hace daño.' : 'No aciertas.';
    return v > 0 ? 'Ventaja ' + v + ': aciertas. Daño ' + totalTxt(m.dan + v) + ', al que se resta su Aguante' + (m.noletal ? ' (no letal).' : '.') : 'No aciertas.';
  }
  if (m.contra === 'Prioridad') return v > 0 ? 'Actúas antes.' : v < 0 ? 'Se te adelanta.' : 'Empate: gana la mayor Rapidez.';
  if (m.tl === 'Resistencia') return m.contra === 'Ataque' ? (v >= 0 ? 'Te libras.' : 'Su Ventaja es ' + -v + ': lo logra si su maniobra pide eso o menos.') : v >= 0 ? 'Aguantas en pie.' : 'Caes.';
  if (m.supera) return v > 0 ? 'Superas ese Ataque: si superas los de todos, sales del combate.' : 'No lo superas: sigues en el combate.';
  return v >= 0 ? 'No te da.' : 'Te da, con Ventaja ' + -v + '.';
}

/* el panel: x = { id, pj, c, eq, cb, can, mago } */
export function panelCombate(x) {
  x.can = !!x.id && canWrite() && !!S.db;
  const fis = estadoFisico(x.pj), sec = h('section', { class: 'mc-panel', 'aria-labelledby': 'mc-h' }, [h('h3', { id: 'mc-h', class: 'sh-h', text: 'Movimientos' })]);
  if (fis.fuera) { sec.appendChild(h('p', { class: 'note', text: fis.fuera + '.' })); if (fis.muerto) return sec; }
  const L = movimientos(x);
  GRUPOS.forEach(([g, t]) => {
    const M = L.filter(m => m.g === g);
    if (!M.length) return;
    // (each group folds away on its own, on a phone too, and stays as it was left)
    const caja = h('div', { class: 'mc-g' }, h('h4', { class: 'sh-rub', text: t }));
    sec.appendChild(plegable(caja, x.id, 'mov-' + g, '.sh-rub', true));
    caja.appendChild(h('ul', { class: 'mc-grid' }, M.map(m => {
      const ico = h('span', { class: 'eq-ico', 'aria-hidden': 'true' }); ico.innerHTML = ICONOS[m.ico] || '';
      const sub = [m.vent != null ? 'Ventaja ' + m.vent : '', m.esf === 'fijo' ? 'gasta Fatiga' : '', m.no || ''].filter(Boolean).join(' · ');
      return h('li', null, h('button', { type: 'button', class: 'mc-m' + (m.sin ? ' sin' : ''), disabled: m.no ? true : null, title: m.no || null, onclick: () => abre(m, x) }, [ico, h('span', { class: 'mc-n' }, [h('b', { text: m.n }), sub ? h('small', { text: sub }) : null, m.regla ? h('small', { class: 'mc-lom', text: 'Lords of Men' }) : null]),
        h('span', { class: 'mc-v' }, [h('i', { text: m.sin ? '' : m.tl }), h('strong', { text: chip(m, fis) })])]));
    })));
  });
  if (reglaOf('lom-contusiones') && x.id) sec.appendChild(contusionesSec(x.id, x.can, x.pj.tipo === 'Criatura' && x.pj.criatura && String(x.pj.criatura.aguante == null ? '' : x.pj.criatura.aguante).trim() ? numv(x.pj.criatura.aguante) + numv(x.cb.ef.ag) : numv(x.cb.soak), numv(tamEf(x.pj))));
  sec.appendChild(h('p', { class: 'fh', text: 'Sin el dado; el malus por heridas y fatiga ya está restado. Pulsa un movimiento para leerlo y tirar.' + (S.owner === true ? ' Las reglas de combate de otros libros se encienden en «Opciones», «Nuevas reglas oficiales».' : '') }));
  return plegable(sec, x.id, 'movimientos', '#mc-h', true);   // (all of them at once, besides each group)
}
