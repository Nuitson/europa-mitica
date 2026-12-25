/* El modo de combate de la pestaña «Combate y equipo» (equipo.js): la casilla «Combate» cambia el fondo de la ficha (css: .sheet-eq.en-combate) y saca los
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

/* ------------------------------------------------------------------ la casilla */
const CLAVE = id => 'em:modo-combate:' + id;
export const enCombate = id => { try { return sessionStorage.getItem(CLAVE(id)) === '1'; } catch (e) { return false; } };
export function casillaCombate(id, alCambiar) {
  const cb = h('input', { type: 'checkbox', role: 'switch', id: 'mc-sw', checked: enCombate(id) ? true : null, onchange: ev => {
    try { if (ev.target.checked) sessionStorage.setItem(CLAVE(id), '1'); else sessionStorage.removeItem(CLAVE(id)); } catch (e) { /* sin memoria: dura lo que la página */ }
    alCambiar(ev.target.checked);
  } });
  return h('label', { class: 'mc-sw', for: 'mc-sw' }, [cb, h('span', null, [h('b', { text: 'Combate' }), h('small', { text: 'Pone la ficha en combate y enseña sus movimientos' })])]);
}

/* ------------------------------------------------------------------ contusiones (Lords of Men, pp. 131-132): pj.contusiones, una lista de { n, r (ya dejó su herida) } */
const GRADOS = ['ligera', 'media', 'grave', 'incapacitado', 'muerto'];
const CON = { ligera: ['Ligera', -1, 'un cuarto de hora', 10], media: ['Media', -3, 'una hora', 12, null], grave: ['Grave', -5, 'dos horas', 15, 'ligera'], incapacitado: ['Que incapacita', null, 'dos horas', 15, 'media'], muerto: ['Mortal', null, 'dos horas', 15, 'incapacitado'] };
const HERIDA = { ligera: 'una herida ligera', media: 'una herida media', incapacitado: 'una herida que incapacita' };
const listaCon = pj => (pj && Array.isArray(pj.contusiones) ? pj.contusiones : []).filter(x => x && CON[x.n]);
function contusionesSec(id, can, soak, tam) {
  const box = h('div', { class: 'mc-con' }), F = { med: 0, d: '' }, out = h('p', { class: 'note', 'aria-live': 'polite' });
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
  return box;
}

/* ------------------------------------------------------------------ los movimientos */
const PROY = w => w.hab === 'Arco' || w.hab === 'Arrojadiza';
const GRUPOS = [['ata', 'Atacar'], ['man', 'Maniobras'], ['def', 'Defenderse'], ['mov', 'Moverse y el orden'], ['mag', 'Magia'], ['otr', 'Heridas y otros']];
const suma = L => L.reduce((s, x) => s + x[1], 0);
const RESISTE = { fza: 'Defensa, Evasión o dado de estrés + Fuerza + Pelea + Tamaño', des: 'Defensa, Evasión o dado de estrés + Destreza + Pelea + Tamaño', jin: 'Defensa, Evasión o dado de estrés + Destreza + Montar' };

function movimientos(x) {
  const { pj, c, eq, cb, id } = x, m = cb.mano, w = m.w, car = cb.car, mg = pj.tipo === 'Criatura' && !eq.armas.length ? magiaCriatura(pj).x : null, ef = mg ? Object.assign({}, cb.ef, Object.fromEntries(['ini', 'ata', 'def', 'dan'].map(k => [k, numv(cb.ef[k]) + mg[k]]))) : cb.ef, H = n => numv(habLevel(c, n)), pel = H('Pelea'), tam = numv(tamEf(pj)), carga = cb.carga, L = [];
  const mon = cb.forma ? 0 : Math.min(3, Math.max(0, H('Montar'))), of = reglaOf, nom = w.n || w.t, proy = PROY(w), fa = cb.forma, des = w.hab === 'Pelea',   // (fa: in an animal's shape it fights with natural weapons)
    virt = k => (ef[k] ? [[cb.vt.slice(3).trim(), numv(ef[k])]] : []);
  const cr = pj.tipo === 'Criatura' && pj.criatura ? (pj.criatura.ataques || []).filter(a => a && String(a.n || '').trim() && /\d/.test(String(a.ata || ''))) : [];
  const cifra = v => numv(String(v == null ? '' : v).replace('−', '-').replace('–', '-'));
  const nat = cr.length && !eq.armas.length;   // una criatura lucha con sus armas naturales: sus cifras ya son totales
  const pAta = nat ? [[cr[0].n, cifra(cr[0].ata)]].concat(virt('ata')) : [['Des', car('Destreza')], [w.hab, m.hab]].concat(w.ata ? [['arma', w.ata]] : [], virt('ata'));
  const pDef = nat ? [[cr[0].n, cifra(cr[0].def)]].concat(virt('def')) : [['Rap', car('Rapidez')], [m.habDef.n, m.habDef.v]].concat(m.habDef.arma ? [['arma', m.habDef.arma]] : [], m.escudo ? [['escudo', m.escudo]] : [], virt('def'));
  const pPel = nat ? pAta : des ? pAta : [['Des', car('Destreza')], ['Pelea', pel]].concat(virt('ata')), dPel = nat ? cifra(cr[0].dan) + numv(ef.dan) : des ? m.dan : car('Fuerza') + numv(ef.dan);
  const add = o => { if (o.dan === null) o.sinDan = true; L.push(o); };   // (a natural weapon that only grabs does no damage)
  const sinCarga = !nat && (w.hab === 'Arco' || /honda|sling/i.test(w.t));
  const habM = nat ? pel : numv(m.hab), habD = nat ? pel : m.habDef.v;

  // atacar
  if (nat) cr.forEach((a, i) => add({ k: 'ata' + i, g: 'ata', n: String(a.n).trim(), ico: 'huella', tl: 'Ataque', partes: [['total de su ficha', cifra(a.ata)]].concat(virt('ata')), esf: 'si', hab: pel, sit: 'ata', contra: 'Defensa', dan: cifra(a.dan) + numv(ef.dan), txt: 'Un ataque con su arma natural.' }));
  if (!nat && fa) cb.armas.forEach((r, i) => { if (r.w.natural && r.ata != null) add({ k: 'ata' + i, g: 'ata', n: r.w.t, ico: 'huella', tl: 'Ataque', partes: [['Des', car('Destreza')], [r.w.hab, r.hab]].concat(r.w.ata ? [['arma', r.w.ata]] : [], virt('ata')), esf: 'si', hab: numv(r.hab), sit: 'ata', contra: 'Defensa', dan: r.dan, sinDan: r.dan == null, txt: 'Un ataque con su arma natural.' + (r.w.d ? ' ' + r.w.d + '.' : '') + (r.dan == null ? ' No hace daño.' : '') }); });
  if (!nat && !w.natural) add({ k: 'ata', g: 'ata', n: des ? 'Atacar a puñetazos' : proy ? 'Disparar: ' + nom : 'Atacar: ' + nom, ico: des ? 'pelea' : proy ? 'arco' : 'espada', tl: 'Ataque', partes: pAta, esf: 'si', hab: habM, mon: mon, proy: proy, sit: proy ? 'proy' : 'ata', contra: 'Defensa', dan: m.dan,
    txt: proy ? 'Quien se defiende de un proyectil no suma el arma: solo su Habilidad y el escudo. Cada incremento de alcance completo después del primero resta 3.' + (w.alc ? ' El de esta arma es de ' + w.alc + ' pasos.' : '') : 'Si tu Ataque supera su Defensa, la diferencia es la Ventaja y se suma al Daño.' });
  if (of('lom-movimiento')) add({ k: 'carga', g: 'ata', n: 'Carga a pie', ico: 'flecha', regla: 'lom-movimiento', tl: 'Ataque', partes: pAta.concat([['carga', habM]]), esf: 'fijo', dificil: habM, sit: 'ata', contra: 'Defensa', dan: nat ? cifra(cr[0].dan) + numv(ef.dan) : m.dan,
    no: sinCarga ? 'No se puede cargar con un arco, una honda o una ballesta.' : '', txt: 'Avanzas hasta ' + 4 * Math.max(0, 10 + car('Rapidez') - carga) + ' pasos y atacas en el mismo asalto. Gasta un nivel de Fatiga y suma tu Habilidad de combate al Ataque; por terreno difícil no la suma. Si vas más rápido que deprisa, correr puede costar otro nivel.' });
  if (of('lom-montado') && !nat && !fa) add({ k: 'cargam', g: 'ata', n: 'Carga a caballo', ico: 'herradura', regla: 'lom-montado', tl: 'Ataque', partes: pAta.concat([['carga', habM], ['a caballo', mon]]), dificil: habM, sit: 'ata', contra: 'Defensa', dan: nat ? cifra(cr[0].dan) + numv(ef.dan) : m.dan,
    no: sinCarga ? 'No se puede cargar con un arco, una honda o una ballesta.' : '', txt: 'La Fatiga la gasta el caballo y el jinete no puede hacer un sobresfuerzo. Si aciertas a alguien más pequeño que el caballo, tiene que resistir el impacto contra tu Daño (sin restar su Aguante) + el Tamaño del caballo, o cae.' });
  { const libre = des || nat || /porra|garrote|clava|bast[oó]n|club|staff|cudgel/i.test(w.t || ''), con = of('lom-contusiones');
    if (!proy) add({ k: 'ref', g: 'ata', n: 'Refriega (sin matar)', ico: 'pelea', regla: con ? 'lom-contusiones' : '', tl: 'Ataque', partes: pAta.concat(libre ? [] : [['golpear con cuidado', -3]]), esf: 'si', hab: habM, sit: 'ata', contra: 'Defensa', noletal: true, dan: libre || con ? (nat ? dPel : m.dan) : m.dan - numv(w.dan),
      txt: (libre ? '' : 'Con un arma de verdad resta 3 al Ataque' + (con ? '. ' : ' y su Daño no cuenta. ')) + (con ? 'El daño que pase de su Aguante deja una contusión de esa gravedad en lugar de una herida.' : 'En lugar de la herida: ligera, 1 nivel de Fatiga; media, 2; grave, 2 y una herida ligera; si incapacita, 3 y una ligera; mortal, 5 y una media.') }); }
  add({ k: 'grupo', g: 'ata', n: 'Romper un grupo', ico: 'hacha', tl: 'Ataque', partes: pAta, esf: 'si', hab: habM, contra: 'Defensa', vent: 0, no: proy ? 'Solo cuerpo a cuerpo.' : '', txt: 'Con dos o más grupos contra uno solo. Con Ventaja 0 o más, en vez de hacer daño divides al grupo defensor en partes iguales.' });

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
  add({ k: 'def', g: 'def', n: 'Defenderse', ico: 'escudo', tl: 'Defensa', partes: pDef, esf: 'si', hab: habD, mon: mon, sit: 'def', fija: fija, contra: 'Ataque', txt: 'Es una reacción: no gasta tu acción y no hay límite por asalto.' + (eva ? ' Con la Evasión encendida, solo vale contra ataques cuerpo a cuerpo.' : '') });
  if (!eva) add({ k: 'defp', g: 'def', n: 'Defenderse de proyectiles', ico: 'diana', tl: 'Defensa', partes: (nat ? [['Pelea', pel]] : [[m.habDef.n, m.habDef.v]]).concat(eq.escudo ? [['escudo', eq.escudo.def]] : []), esf: 'si', hab: habD, mon: mon, sit: 'def', fija: fija, contra: 'Ataque', txt: 'Contra flechas y piedras las armas no ayudan: solo cuentan tu Habilidad de combate y el escudo.' });
  else add({ k: 'eva', g: 'def', n: 'Evasión', ico: 'huella', regla: 'lom-evasion', tl: 'Evasión', partes: [['Rap', car('Rapidez')], ['Pelea', pel], ['Tamaño', -tam], ['Carga', -carga]].concat(eq.escudo ? [['escudo', eq.escudo.def]] : []), jinete: fa ? null : [['Montar en vez de Pelea', H('Montar') - pel]], sit: 'def', fija: fija, contra: 'Ataque', txt: 'Esquivar en lugar de parar: vale contra cualquier ataque, también proyectiles, si puede moverse. El escudo ayuda contra flechas, pero no contra un pisotón de dragón.' });
  add({ k: 'defender', g: 'def', n: 'Defender a otro', ico: 'corazon', sin: 'sin tirada', txt: of('lom-interceptar') ? 'Con «Defensores que interceptan» encendida hay que ganar la Prioridad: usa «Interceptar».' : 'Mientras tú (o cualquier otro defensor) sigas en pie, solo pueden herir a quien defiendes si pifias la Defensa. No puede haber más defendidos que defensores.' });
  if (of('lom-interceptar')) add({ k: 'interceptar', g: 'def', n: 'Interceptar', ico: 'escudo', regla: 'lom-interceptar', tl: 'Prioridad', partes: [['Rap', car('Rapidez')], [nat ? 'Pelea' : w.hab, habM], ['Carga', -carga]], contra: 'Prioridad', txt: 'Defender a alguien ocupa todo el asalto: no atacas. A cada enemigo que se acerque a dos pasos o ataque a quien defiendes le tiras la Prioridad; si ganas, queda trabado contigo y tiene que atacarte a ti o perder su acción.' });
  add({ k: 'retirarse', g: 'def', n: 'Retirarse', ico: 'flecha', tl: 'Defensa', partes: pDef, esf: 'si', hab: habD, intentos: true, fija: fija, contra: 'Ataque', supera: true, txt: 'En tu turno, en vez de atacar. Tu Defensa tiene que superar el Ataque de todos los que te atacaron en el asalto anterior; si nadie lo hizo, sales sin tirar. Cada intento seguido suma +3.' });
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
  if (of('lom-rapidas')) add({ k: 'rapidas', g: 'mov', n: 'Acciones rápidas', ico: 'llama', regla: 'lom-rapidas', sin: '1 por turno', txt: 'Una además de tu acción normal, antes o después de ella, o hasta cuatro en lugar de ella: desenvainar, soltar algo, coger algo de una mesa, gritar una orden de diez palabras como mucho, levantarte si estás agachado, saltar de la silla o a ella, cambiar a la forma de la bestia interior o disparar un arco ya tensado o una ballesta ya cargada.' });

  // magia
  if (x.mago) add({ k: 'hechizo', g: 'mag', n: 'Lanzar un hechizo', ico: 'cristal', tl: 'Iniciativa', partes: [['Rap', car('Rapidez')]], enlace: ['#pj--' + id + '--hechizos', 'Ir a sus hechizos'], txt: 'Lleva un asalto. Los hechizos no tienen modificador de Iniciativa: solo cuenta la Rapidez. El lanzamiento rápido es una reacción y no tiene Iniciativa propia.' });

  // heridas y otros
  if (of('lom-secuelas')) add({ k: 'secuela', g: 'otr', n: 'Evitar una secuela', ico: 'gota', regla: 'lom-secuelas', tl: 'Vitalidad', partes: [['Vit', car('Vitalidad')]], fd: 6, sinMalus: true, bien: 'no queda secuela.', mal: 'queda una secuela: un Defecto Menor que decide el narrador.', txt: 'Justo al recibir una herida que incapacita.' });
  if (of('lom-mitigar')) add({ k: 'mitigar', g: 'otr', n: 'Mitigar una herida mortal', ico: 'cruz', regla: 'lom-mitigar', sin: 'lo decide el narrador', txt: 'Una herida que incapacita puede quedar en grave y un Defecto Menor. Una mortal, en una que incapacita y un Defecto Menor, o en grave y un Defecto Mayor. El Defecto refleja la mutilación o la lesión permanente.' });
  return L;
}

/* ------------------------------------------------------------------ la ventana de un movimiento */
const COBERTURA = [['0', 'Sin cobertura'], ['3', 'Un cuarto: un árbol delgado (+3)'], ['6', 'La mitad: una esquina, una puerta (+6)'], ['9', 'Tres cuartos: un muro al pecho (+9)'], ['12', 'Casi total: una aspillera (+12)']];
const OCULTO = [['0', 'Se ve bien'], ['1', 'Ligera: niebla, sombras, maleza'], ['2', 'Media: humo, follaje denso'], ['3', 'Pesada: una noche oscura'], ['4', 'Total: una cueva sin luz']], OC_A = [0, 1, 3, 6, 9], OC_D = [0, 3, 6, 9, 9];
const AIRES = [['0', 'Parado'], ['-1', 'Al paso o al trote (−1)'], ['-3', 'A medio galope (−3)'], ['-6', 'Al galope (−6)']];
const chip = (m, fis) => (m.sin ? m.sin : sgn(suma(m.partes) + (m.sinMalus ? 0 : fis.total || 0)));
const totalTxt = v => (v < 0 ? '−' + -v : String(v));

function abre(m, x) {
  const { id, pj, can } = x, F = { d: '' }, O = { esf: m.esf === 'fijo', cab: false, dif: false, dist: 0, otro: 0, rival: '', pif: 1, cob: '0', ocu: '0', alt: false, aire: '0', silla: 0, intentos: 0 }, r = m.regla ? fichaRegla(m.regla) : null;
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
      if (O.intentos) E.push(['intentos anteriores', 3 * O.intentos]);
      if (situ) {
        if (m.sit === 'def') { const cb = numv(O.cob), oc = OC_D[numv(O.ocu)]; if (cb || oc) E.push(cb >= oc ? ['cobertura', cb] : ['ocultación', oc]); } else if (m.sit === 'ata' && numv(O.ocu)) E.push(['ocultación', OC_A[numv(O.ocu)]]);
        if (O.alt) E.push(['desde arriba', 1]);
      }
      if (O.otro) E.push(['otros', O.otro]);
      return E;
    };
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
    if (situ) fila.push(ck('alt', 'Desde un sitio más alto (+1)'));
    if (fila.length) cuerpo.push(h('div', { class: 'mc-ops' }, fila));
    const campos = [];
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
      let d = m.fija ? { v: 6, pifia: false, txt: '6 fijo', dados: [] } : f || estres(Math.max(1, O.pif));
      if (!f && !m.fija && O.pif < 1 && d.pifia) d = Object.assign({}, d, { pifia: false, txt: '0 · sin dados de pifia' });
      const tot = d.pifia ? 0 : d.v + suma(L) + ml, T = [m.tl + ' ' + totalTxt(tot) + (d.pifia ? ' (pifia: ' + d.txt + ')' : ' (dado ' + d.txt + ', ' + L.map(([l, v]) => l + ' ' + sgn(v)).join(', ') + (ml ? ', heridas y fatiga ' + sgn(ml) : '') + ')') + '.'];
      if (O.esf && !gastado) { gastado = true; if (can) { saveHurt(id, { fatiga: Math.min(e.tr.length - 1, e.fl + 1) }); toast((pj.nombre || 'El personaje') + ': gasta un nivel de Fatiga'); } T.push(can ? 'Ha gastado un nivel de Fatiga (si vuelves a tirar en esta ventana, no gasta otro).' : 'Apunta el nivel de Fatiga gastado.'); }
      if (m.fd != null) T.push('Contra Dificultad ' + m.fd + ': ' + (!d.pifia && tot >= m.fd ? m.bien : m.mal));
      else if (m.contra && String(O.rival).trim() !== '') T.push(contra(m, tot, numv(O.rival)));
      else if (m.dan != null) T.push('Si aciertas, el Daño es ' + totalTxt(m.dan) + ' + la Ventaja.');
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
    sec.appendChild(h('h4', { class: 'sh-rub', text: t }));
    sec.appendChild(h('ul', { class: 'mc-grid' }, M.map(m => {
      const ico = h('span', { class: 'eq-ico', 'aria-hidden': 'true' }); ico.innerHTML = ICONOS[m.ico] || '';
      const sub = [m.vent != null ? 'Ventaja ' + m.vent : '', m.esf === 'fijo' ? 'gasta Fatiga' : '', m.no || ''].filter(Boolean).join(' · ');
      return h('li', null, h('button', { type: 'button', class: 'mc-m' + (m.sin ? ' sin' : ''), disabled: m.no ? true : null, title: m.no || null, onclick: () => abre(m, x) }, [ico, h('span', { class: 'mc-n' }, [h('b', { text: m.n }), sub ? h('small', { text: sub }) : null, m.regla ? h('small', { class: 'mc-lom', text: 'Lords of Men' }) : null]),
        h('span', { class: 'mc-v' }, [h('i', { text: m.sin ? '' : m.tl }), h('strong', { text: chip(m, fis) })])]));
    })));
  });
  if (reglaOf('lom-contusiones') && x.id) sec.appendChild(contusionesSec(x.id, x.can, x.pj.tipo === 'Criatura' && x.pj.criatura && String(x.pj.criatura.aguante == null ? '' : x.pj.criatura.aguante).trim() ? numv(x.pj.criatura.aguante) + numv(x.cb.ef.ag) : numv(x.cb.soak), numv(tamEf(x.pj))));
  sec.appendChild(h('p', { class: 'fh', text: 'Sin el dado; el malus por heridas y fatiga ya está restado. Pulsa un movimiento para leerlo y tirar.' + (S.owner === true ? ' Las reglas de combate de otros libros se encienden en «Opciones», «Nuevas reglas oficiales».' : '') }));
  return sec;
}
