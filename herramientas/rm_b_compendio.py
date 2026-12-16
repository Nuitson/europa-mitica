# -*- coding: utf-8 -*-
"""«Reinos de Poder: La Magia», cap. IV: pone al día el compendio de Virtudes y Defectos (data/ayudas.json, doc «virtudes-defectos»):
 - traduce los nombres que seguían en inglés en la hoja «Seres sobrenaturales» (el inglés pasa a «Original»);
 - añade a «Virtudes» y «Defectos» las entradas de RoP:M que faltaban (las cuatro Virtudes Especiales, los cinco Estatus Sociales, y las
   versiones de Grande, Pequeño, Ferocidad, Sangre de Gigantes, Enano, Envejecimiento Rápido e Inofensivo), con el texto literal del libro
   (la «Resumen» es la de la hoja «Seres sobrenaturales» o una nueva). Se puede ejecutar más de una vez: no repite filas."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding='utf-8')
import rm_b as R

RUTA = os.path.join(R.RAIZ, 'data', 'ayudas.json')
LIBRO = 'Realms of Power: Magic'
TRAD = {'Magic Human': 'Humano Mágico', 'Magic Thing': 'Inánime Mágico', 'Magical Master': 'Maestro Mágico', 'Ferocity': 'Ferocidad',
        'Magical Covenfolk': 'Habitante de la Alianza Mágico', 'Focus Power': 'Poder Focalizado', 'Gigantic': 'Gigantesco', 'Improved (Characteristic)': '(Característica) Mejorada',
        'Major Virtue': 'Virtud Mayor', 'No Fatigue': 'Sin Fatiga', 'Improved Abilities': 'Habilidades Mejoradas', 'Improved Attack': 'Ataque Mejorado', 'Improved Confidence': 'Confianza Mejorada',
        'Improved Damage': 'Daño Mejorado', 'Improved Defense': 'Defensa Mejorada', 'Improved Might': 'Poder Aumentado', 'Improved Powers': 'Poderes Mejorados', 'Improved Soak': 'Aguante Mejorado',
        'Minor Virtue': 'Virtud Menor', 'Personal Power': 'Poder Personal', 'Magical Monster': 'Monstruo Mágico', 'Magical Friend': 'Amigo Mágico', 'Major Flaw': 'Defecto Mayor',
        'Limited Gestures': 'Gestos Limitados', 'Limited Movement': 'Movimiento Reducido', 'Reduced Abilities': 'Habilidades Mermadas', 'Reduced Attack': 'Ataque Reducido',
        'Reduced Damage': 'Daño Reducido', 'Reduced Defense': 'Defensa Reducida', 'Reduced Might': 'Poder Reducido', 'Reduced Soak': 'Aguante Reducido'}

# (nombre, original, entrada del libro, hoja, tipo, valor, pág. inglesa o None, resumen o None)
VIRT = [('Animal Mágico', 'Magic Animal', 'Animal mágico', 'v', 'Especial', 'Especial', 'RoP:M 31-32, 45'), ('Espíritu Mágico', 'Magic Spirit', 'Espíritu mágico', 'v', 'Especial', 'Especial', 'RoP:M 33, 45'),
        ('Humano Mágico', 'Magic Human', 'Humano mágico', 'v', 'Especial', 'Especial', 'RoP:M 32, 45'), ('Inánime Mágico', 'Magic Thing', 'Inánime mágico', 'v', 'Especial', 'Especial', 'RoP:M 32-33, 45'),
        ('Maestro Mágico', 'Magical Master', 'Maestro mágico', 'v', 'Estatus Social', 'Mayor', 'RoP:M 46'), ('Campeón Mágico', 'Magical Champion', 'Campeón mágico', 'v', 'Estatus Social', 'Menor', 'RoP:M 46'),
        ('Habitante de la Alianza Mágico', 'Magical Covenfolk', 'Habitante de la alianza mágico', 'v', 'Estatus Social', 'Gratuita', 'RoP:M 46'),
        ('Ferocidad', 'Ferocity', 'Ferocidad', 'v', 'General', 'Menor', 'RoP:M 43'), ('Grande', 'Large', 'Grande', 'v', 'General', 'Menor', None),
        ('Sangre de Gigantes', 'Giant Blood', 'Sangre de gigantes', 'v', 'General', 'Mayor', None), ('Inofensivo para los (Tipo de Ser)', 'Inoffensive to (Beings)', 'Inofensivo para los (Tipo de Ser)', 'v', 'General', 'Menor', None)]
DEF = [('Amigo Mágico', 'Magical Friend', 'Amigo mágico', 'Estatus Social', 'Menor', 'RoP:M 49'), ('Monstruo Mágico', 'Magical Monster', 'Monstruo mágico', 'Estatus Social', 'Mayor', 'RoP:M 49'),
       ('Enano', 'Dwarf', 'Enano', 'General', 'Mayor', None), ('Pequeño', 'Small Frame', 'Pequeño', 'General', 'Menor', None), ('Envejecimiento Rápido', 'Age Quickly', 'Envejecimiento rápido', 'Sobrenatural', 'Mayor', None)]
RESUMEN = {
  'Grande': 'Modifica el Tamaño de un personaje mágico (ver la Virtud de ArM5, p. 79), pero no cambia ni la Fuerza ni la Rapidez.',
  'Sangre de Gigantes': 'Versión para personajes mágicos (ver ArM5, p. 87): mezcla de sangre de gigante y de humano, no un gigante verdadero; los gigantes de sangre pura usan las reglas de los Humanos Mágicos y la Cualidad Gigantesco.',
  'Inofensivo para los (Tipo de Ser)': 'Su presencia mágica no perturba a un tipo de seres: animales, espíritus o los alineados con el reino Mágico. Solo para quien tiene El Don o Aire Mágico inherente.',
  'Enano': 'Versión para personajes mágicos (ver ArM5, p. 92): un humano de Tamaño muy reducido que sigue siendo mundano; para un ser encogido por la magia, la Inferioridad Minúsculo.',
  'Pequeño': 'Versión para personajes mágicos (ver ArM5, p. 98): altera el Tamaño del personaje, pero no su Fuerza ni su Rapidez.',
  'Envejecimiento Rápido': 'Un personaje con Poder Mágico que lo tiene deja de ser inmune a la edad y hace una tirada de envejecimiento al año; los Rituales de Longevidad no lo frenan (ver ArM5, p. 92).'}

def main():
    raw = open(RUTA, encoding='utf8', newline='').read()
    d = json.loads(raw)
    vd = next(x for x in d['docs'] if x['id'] == 'virtudes-defectos')
    B = {b['id']: b for sh in vd['sheets'] for b in sh['blocks'] if 'rows' in b}
    # 1) traducir los nombres que seguían en inglés
    n_trad = 0
    S = B['vd-sobrenaturales']
    for r in S['rows']:
        if r[0] in TRAD and not r[1]:
            r[1], r[0] = r[0], TRAD[r[0]]; n_trad += 1
    # resúmenes (de esa hoja) por nombre
    res_hoja = {r[0]: r[7] for r in S['rows']}
    res_hoja.update({r[0].lower(): r[7] for r in S['rows']})
    E = R.entradas(range(54, 64))
    E['Campeón mágico'] = (E['Campeón mágico'][0], E['Campeón mágico'][1][:3])
    def texto(n):
        ps = list(E[n][1])
        while ps and not ps[-1].endswith(R.FIN) and len(ps[-1]) < 60: ps.pop()   # el título de la entrada siguiente
        return ' '.join(ps)
    nuevas_v = nuevas_d = 0
    def pag(p, fallback):
        return p or ('RoP:M (ed. esp. p. %d)' % fallback)
    pags = {'Animal mágico': 53, 'Espíritu mágico': 54, 'Humano mágico': 54, 'Inánime mágico': 55, 'Maestro mágico': 55, 'Campeón mágico': 53, 'Habitante de la alianza mágico': 54, 'Ferocidad': 54,
            'Grande': 54, 'Sangre de gigantes': 58, 'Inofensivo para los (Tipo de Ser)': 55, 'Amigo mágico': 59, 'Monstruo mágico': 60, 'Enano': 60, 'Pequeño': 61, 'Envejecimiento rápido': 60}
    for nom, orig, ent, _, tipo, valor, pg in VIRT:
        if any(r[0] == nom and r[4] == LIBRO for r in B['virtudes']['rows']): continue
        res = RESUMEN.get(nom) or res_hoja.get(nom) or res_hoja.get(nom.lower()) or res_hoja.get(orig) or ''
        B['virtudes']['rows'].append([nom, orig, tipo, valor, LIBRO, pag(pg, pags[ent]), res, texto(ent), '']); nuevas_v += 1
    for nom, orig, ent, tipo, valor, pg in DEF:
        if any(r[0] == nom and r[4] == LIBRO for r in B['defectos']['rows']): continue
        res = RESUMEN.get(nom) or res_hoja.get(nom) or res_hoja.get(nom.lower()) or res_hoja.get(orig) or ''
        B['defectos']['rows'].append([nom, orig, tipo, valor, LIBRO, pag(pg, pags[ent]), res, texto(ent)]); nuevas_d += 1
    # contadores de las hojas
    for sh in vd['sheets']:
        for b in sh['blocks']:
            if b.get('t') == 'stats':
                for it in b['items']:
                    if it['l'] == 'Virtudes' and sh['id'] == 'virtudes': it['v'] = str(int(it['v']) + nuevas_v)
                    if it['l'] == 'Defectos' and sh['id'] == 'defectos': it['v'] = str(int(it['v']) + nuevas_d)
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
    json.loads(out)
    open(RUTA, 'w', encoding='utf8', newline='').write(out)
    print('traducidos', n_trad, '· virtudes nuevas', nuevas_v, '· defectos nuevos', nuevas_d)

if __name__ == '__main__': main()
