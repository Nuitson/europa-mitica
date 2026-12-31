"""Dibuja las imágenes de las tarjetas de actividad de la estación (img/actividades/*.svg), con el fondo del color de su grupo.
OJO: los SVG de img/actividades ya son otros, hechos con Copilot. No ejecutar este script sobre esa carpeta: los pisaría.
Uso: python herramientas/dibujos_actividades.py <otra carpeta>
Para una actividad nueva: se añade su dibujo a D, el nombre a DIBUJO en js/app/saga/elegiractividad.js y el archivo a FILES en sw.js."""
import os,sys
O=sys.argv[1]
K='#4a3221'
s=lambda w=3:f'stroke="{K}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def P(d,f='none',w=3,x=''): return f'<path d="{d}" fill="{f}" {s(w)} {x}/>'
def L(d,c=K,w=3): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def C(x,y,r,f,w=3): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" {s(w)}/>'
def G(t,x): return f'<g transform="{t}">{x}</g>'
def star(x,y,r,f='#f0b93a',w=2):
    import math
    p=' '.join(f'{x+(r if i%2==0 else r*.42)*math.sin(i*math.pi/5):.1f},{y-(r if i%2==0 else r*.42)*math.cos(i*math.pi/5):.1f}' for i in range(10))
    return f'<polygon points="{p}" fill="{f}" {s(w)}/>'
def crist(x,y,h,f,f2):  # cristal de vis, base en y
    w=h*.27
    return P(f'M{x} {y-h}L{x+w} {y-h*.62}V{y-h*.22}L{x} {y}L{x-w} {y-h*.22}V{y-h*.62}Z',f)+P(f'M{x} {y-h}L{x+w} {y-h*.62}V{y-h*.22}L{x} {y}Z',f2,2)
def per(x,y,k,ropa,pelo,barba=None):  # persona, centro de la base en x,y
    g=P('M-26 0C-26-24-16-36 0-36S26-24 26 0Z',ropa)+C(0,-48,14,'#f1dcc0')+P('M-15-50C-15-66 15-66 15-50C8-57-8-57-15-50Z',pelo,2.5)
    if barba: g+=P('M-11-42C-10-26 10-26 11-42C5-37-5-37-11-42Z',barba,2.5)
    return G(f'translate({x} {y}) scale({k})',g)
def libro(x,y,k,hoja='#fbf6ea',tapa='#a5341f',rayas=True):
    g=P('M-40-20C-26-28-10-26 0-18C10-26 26-28 40-20V22C26 15 10 16 0 24C-10 16-26 15-40 22Z',tapa)+P('M-35-22C-24-28-10-26 0-18C10-26 24-28 35-22V14C24 9 10 10 0 18C-10 10-24 9-35 14Z',hoja,2.5)+L('M0-18V18',K,2.5)
    if rayas: g+=L('M-28-14l18 2M-28-5l18 2M-28 4l18 2M28-14l-18 2M28-5l-18 2M28 4l-18 2','#8a6b4a',2.5)
    return G(f'translate({x} {y}) scale({k})',g)
def pluma(x,y,k,f='#3f7fb5'):
    return G(f'translate({x} {y}) scale({k})',P('M4-4C8-34 26-52 44-58C44-36 34-14 10-4Z',f)+L('M-4 8L34-46',K,2.5))
def matraz(x,y,k,liq,ex=''):
    return G(f'translate({x} {y}) scale({k})',P('M-9-62V-36C-26-28-32-14-32-4C-32 16-18 26 0 26S32 16 32-4C32-14 26-28 9-36V-62Z','#dcebf2')+P('M-31-6C-18-12-8 2 6-4C16-8 24-8 31-5C31 16 18 26 0 26S-31 16-31-6Z',liq,2.5)+P('M-13-66h26v8h-26z','#b9793f',2.5)+ex)
def hoja(x,y,w,h,ex='',f='#fbf6ea'): return G(f'translate({x} {y})',P(f'M0 0h{w}v{h}h-{w}z',f)+ex)
espada=lambda x,y,a,k=1,f='#cfd8de':G(f'translate({x} {y}) rotate({a}) scale({k})',P('M-5 0V-54L0-64L5-54V0Z',f)+P('M-15 0h30v6h-30z','#d9a531',2.5)+P('M-4 6h8v16h-8z','#7a4a28',2.5))
flecha=lambda d,c='#2f8f5b':f'<path d="{d}" fill="none" stroke="{K}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
AZ,VE,OR,MO,NA,RO,TI=('#dcebf7','#a9c8e4','#4d7fae'),('#e4f0d6','#b7d49b','#64934a'),('#fbeec2','#ecd07c','#b98c25'),('#eee0f8','#cbaee6','#8159ad'),('#fbe3cd','#eebb8c','#bd6d33'),('#f9dcd3','#e8a893','#a83e28'),('#e0efec','#a6cfc8','#468a80')
NO=('#6f82c2','#2c3866','#1d2547')   # la noche
def vela(x,y,k):  # vela encendida, base en x,y
    return G(f'translate({x} {y}) scale({k})','<circle cx="0" cy="-62" r="19" fill="#ffe9a0" opacity=".75"/>'+P('M-9-44h18V0h-18z','#fdf3d8')+L('M-9-34c5 5 6 12 5 18','#d9c79a',2.5)+P('M0-44C-11-55-3-62 0-76C3-62 11-55 0-44Z','#f39a2b',2.5)+P('M-18 0h36l-5 9h-26z','#d9a531',2.5))
def reloj(x,y,k,h,m):  # esfera de reloj: agujas en grados
    return G(f'translate({x} {y}) scale({k})',C(0,0,30,'#fbf6ea')+C(0,0,24,'#fff',0)+L('M0-24v5M0 24v-5M24 0h-5M-24 0h5',K,3)+G(f'rotate({h})',L('M0 0V-12','#a83e28',5))+G(f'rotate({m})',L('M0 0V-19',K,3.5))+C(0,0,3,K,0))
D={
'rutina-normal':(AZ,C(60,42,17,'#f7c93e')+L('M60 16V9M60 75v-7M34 42h-7M93 42h-7M42 24l-5-5M78 24l5-5M42 60l-5 5M78 60l5 5','#e39a1c',5)+P('M12 88h96v8H12z','#a8713d')+L('M24 96v12M96 96v12',K,6)+G('translate(38 78) scale(.36)',matraz(0,0,1,'#58b98a'))+libro(80,80,.44,tapa='#7a4bb0',rayas=False)),
'rutina-tempranera':(OR,P('M28 82A32 32 0 0 1 92 82Z','#f39a2b')+L('M60 40V26M30 52L20 42M90 52l10-10M20 72H9M100 72h11','#e07b1c',5)+P('M4 82H116V104C116 112 110 116 104 116H16C10 116 4 112 4 104Z','#7fb069')+L('M18 96h24M56 104h30M84 92h18','#4f8042',3)+G('translate(36 26) scale(.8)',P('M-16 2C-10-10 4-12 12-4L22-2L13 3C10 14-4 16-12 10L-24 14Z','#8a5a34',3)+C(8,-2,1.8,K,0))),
'rutina-nocturna':(NO,P('M44 14A26 26 0 1 0 60 54A22 22 0 0 1 44 14Z','#fbe7a1')+star(96,24,7,'#fff3c4',1.5)+star(78,40,4.5,'#fff3c4',1)+star(20,78,5,'#fff3c4',1)+L('M34 106H112',K,9)+L('M34 106H112','#a8713d',4)+P('M58 60L66 66H90L98 60V86C98 98 90 104 78 104S58 98 58 86Z','#b98254')+P('M68 84C72 78 84 78 88 84C88 96 84 100 78 100S68 96 68 84Z','#f1dcc0',2)+C(69,73,8.5,'#fff')+C(87,73,8.5,'#fff')+C(69,73,3.5,'#2b2016',0)+C(87,73,3.5,'#2b2016',0)+P('M78 76l-4 5l4 5l4-5z','#f0b93a',2)),
'rutina-estimulada':(VE,L('M44 40C36 32 52 26 44 14M62 36C54 27 72 22 62 9M80 40C72 32 88 26 80 14','#9a63d3',5)+P('M28 46H92C92 74 78 84 66 86V98H82V108H38V98H54V86C42 84 28 74 28 46Z','#d9a531')+P('M34 46H86C86 54 84 58 82 62C70 56 52 68 38 61C35 57 34 52 34 46Z','#b585e6',2.5)+C(50,52,3.5,'#e4d2f3',2)+C(68,51,3,'#e4d2f3',2)+star(98,30,9,'#f7c93e')+star(20,34,7,'#f7c93e')),
'rutina-prolongada':(NA,vela(34,98,1.05)+reloj(78,66,.95,60,0)),
'rutina-doble':(NA,vela(26,100,1.0)+vela(94,100,1.0)+reloj(60,62,.78,120,0)),
'rutina-triple':(RO,vela(24,102,.86)+vela(60,102,.86)+vela(96,102,.86)),
'textos':(AZ,libro(56,74,1.12,tapa='#2f5f94')+P('M94 60h12v34h-12z','#fdf3d8')+P('M100 58C90 48 98 42 100 32C103 42 110 48 100 58Z','#f39a2b',2.5)),
'vis':(AZ,libro(60,86,1.05,tapa='#2f5f94',rayas=False)+crist(60,76,56,'#c79bf0','#9a63d3')+L('M28 34l8 8M92 34l-8 8M22 56h9M98 56h-9','#d9931e',4)),
'aprender':(VE,per(60,106,1.02,'#4f9150','#7a4526')+libro(60,90,.72,tapa='#c0452c')+star(94,34,13)+star(27,38,9)),
'ensenar':(VE,per(42,106,1.06,'#2f6f9f','#b9b4ac','#d8d3ca')+per(94,106,.62,'#d08a35','#5a3a22')+P('M66 16h40v26h-22l-9 10v-10h-9z','#fff',2.5)+star(86,29,9)),
'entrenarse':(VE,L('M42 106V34',K,11)+L('M42 106V34','#a8713d',6)+L('M22 58h40',K,11)+L('M22 58h40','#a8713d',6)+P('M26 48C26 42 58 42 58 48L55 80H29Z','#e8c46a')+C(42,30,13,'#e8c46a')+L('M36 28l4 4m0-4l-4 4M45 28l4 4m0-4l-4 4',K,2)+L('M34 56v18M42 56v20M50 56v18','#a87e2c',2.5)+espada(98,92,-38,.95)),
'entrenar':(VE,per(38,106,1.05,'#a83e28','#33291f')+per(92,106,.72,'#4f9150','#b06a2c')+espada(56,62,24,.62)+espada(80,66,-24,.62)),
'grupo':(VE,per(28,102,.72,'#4f9150','#7a4526')+per(92,102,.72,'#d08a35','#33291f')+per(60,108,.95,'#a83e28','#5a3a22')+espada(22,40,-30,.62)+espada(98,40,30,.62)+P('M44 74C52 74 57 71 60 67C63 71 68 74 76 74C77 92 71 102 60 109C49 102 43 92 44 74Z','#3f8fc4')+star(60,87,9)),
'practicar':(OR,P('M20 66h66c4 10-10 16-22 18l4 14h12v10H32V98h12l3-14C34 82 22 78 20 66Z','#8593a0')+G('translate(76 54) rotate(32) scale(.86)',P('M-4 0h8v44h-8z','#a8713d',2.5,'transform="translate(0 -38) rotate(0)"')+P('M-18-46h36v18h-36z','#5f6d7a'))+L('M34 54l-10-8M44 48l-4-13M26 62H12','#ee8a1f',4)),
'exposicion':(OR,P('M12 64C28 38 92 38 108 64C92 90 28 90 12 64Z','#fff')+C(60,64,18,'#3f8fc4')+C(60,64,8,'#2b2016',0)+'<circle cx="66" cy="58" r="4" fill="#fff"/>'+L('M60 34V18M36 38l-7-13M84 38l7-13','#e39a1c',5)+L('M34 92l-5 8M60 95v10M86 92l5 8','#e39a1c',4)),
'domar':(OR,P('M30 34C16 32 12 52 20 66C26 72 34 66 36 56Z','#8a5a34')+P('M90 34C104 32 108 52 100 66C94 72 86 66 84 56Z','#8a5a34')+P('M60 24C82 24 90 40 88 58C86 78 74 90 60 90S34 78 32 58C30 40 38 24 60 24Z','#c98d56')+P('M60 58C74 58 80 68 78 78C74 88 66 92 60 92S46 88 42 78C40 68 46 58 60 58Z','#f6e6cf',2.5)+C(48,48,4.5,'#2b2016',0)+C(72,48,4.5,'#2b2016',0)+P('M52 63h16c0 7-5 9-8 9s-8-2-8-9Z','#33291f',2)+L('M60 72v6M50 78c4 4 8 3 10 0c2 3 6 4 10 0',K,2.5)+P('M36 88C48 100 72 100 84 88L87 97C74 110 46 110 33 97Z','#d2502f',2.5)+C(60,107,6,'#f0b93a',2.5)),
'extraer':(MO,G('translate(-16 0)',matraz(58,74,.95,'#b585e6'))+L('M42 14C70 12 88 22 92 48',K,11)+L('M42 14C70 12 88 22 92 48','#dcebf2',5)+crist(93,104,42,'#c79bf0','#9a63d3')+P('M24 108C20 100 28 98 30 92C36 98 46 98 44 108Z','#f39a2b',2.5)+P('M44 108C42 101 49 99 51 94C56 99 62 101 60 108Z','#f39a2b',2.5)),
'aprender-hechizo':(MO,libro(60,74,1.2,tapa='#7a4bb0',rayas=False)+L('M26 60l22 3M26 70l22 3M26 80l22 3','#8a6b4a',3)+G('translate(82 70)',L('M0-13L8 11L-12-4H12L-8 11Z','#7a35c0',3))+star(60,28,13)+star(32,34,7)+star(90,34,7)),
'inventar':(MO,L('M24 100L74 48',K,14)+L('M24 100L74 48','#a8713d',8)+L('M24 100l8-8','#e8c46a',8)+star(84,38,25,'#f7c93e',3)+star(42,34,9,'#c79bf0')+star(98,80,10,'#7cc5e8')+C(64,86,4,'#ef7f5a',2)+C(56,20,4,'#7ed0a0',2)),
'descifrar':(MO,G('rotate(-6 50 60)',hoja(22,18,56,76,L('M10 14l6 8l6-8M30 14v9h8M44 13l-4 10M10 34h9v8M28 42l5-9l5 9M44 33v9M10 54l8 8m0-8l-8 8M28 54v9M40 54h6','#7a35c0',3)))+G('translate(84 82) rotate(-45)',C(0,-16,13,'#f0b93a')+C(0,-16,5,'#e4d2f3',2.5)+P('M-4-3h8v32h-8z','#f0b93a',2.5)+P('M4 16h9v5h-9zM4 24h7v5h-7z','#f0b93a',2.5))),
'crear-lab':(MO,P('M22 58h76v48H22z','#ead9b4')+P('M12 60L60 22L108 60Z','#b0452d')+P('M82 26h12v22l-12-9z','#a9937a',2.5)+G('translate(60 88) scale(.52)',matraz(0,6,1,'#58b98a'))+L('M28 106h64')),
'mejorar-lab':(MO,matraz(44,80,.98,'#58b98a',C(-10,8,4,'#d8f5e6',2)+C(9,14,3,'#d8f5e6',2))+flecha('M92 92V38M76 54L92 36L108 54','#f0b93a')),
'objeto':(MO,f'<circle cx="60" cy="76" r="26" fill="none" stroke="{K}" stroke-width="14"/><circle cx="60" cy="76" r="26" fill="none" stroke="#f0b93a" stroke-width="8"/>'+P('M44 40L52 30H68L76 40L60 58Z','#e24a4a')+P('M44 40H76M52 30L60 40L68 30M60 40V56','none',2)+L('M60 20V11M36 30l-8-6M84 30l8-6M28 46H18M92 46h10','#e39a1c',4)),
'conexion':(MO,per(32,100,.82,'#2f6f9f','#7a4526')+crist(92,100,58,'#c79bf0','#9a63d3')+f'<path d="M34 40C44 14 82 12 92 34" fill="none" stroke="{K}" stroke-width="9" stroke-linecap="round"/><path d="M34 40C44 14 82 12 92 34" fill="none" stroke="#e04f7a" stroke-width="5" stroke-linecap="round"/>'+star(63,20,12)+L('M56 72h8M70 72h4','#e04f7a',5)),
'traducir':(MO,hoja(12,34,40,54,L('M10 14v12h10M26 13l-4 14M10 38l8 8m0-8l-8 8M26 38v9','#7a35c0',3.5))+hoja(68,50,40,54,L('M9 40L20 12L31 40M13 30h14','#2f6f9f',4.5))+flecha('M40 22H84M74 12L85 22L74 32')),
'lab-otro':(MO,P('M22 58h76C98 84 86 96 74 98v8H46v-8C34 96 22 84 22 58Z','#8aa0ac')+P('M18 52h84v10H18z','#b3c4cc')+G('translate(66 50) rotate(28)',P('M-6-44C-6-50 6-50 6-44V2H-6Z','#a8713d'))+P('M34 50C28 40 34 32 42 34C42 44 40 50 34 50Z','#64a84e',2.5)+P('M46 50C44 42 48 38 54 38C54 46 52 50 46 50Z','#7cc05f',2.5)),
'escribir':(NA,libro(52,80,1.08,tapa='#b5572a')+pluma(66,74,1.0)+P('M90 84h20v10c4 4 2 14-2 14H92c-4 0-6-10-2-14z','#33425c',2.5)),
'copiar':(NA,hoja(18,22,46,62,L('M9 14h28M9 25h28M9 36h28M9 47h18','#8a6b4a',3))+hoja(46,42,46,62,L('M9 14h28M9 25h28M9 36h16','#8a6b4a',3))+pluma(78,82,.82)),
'servir':(NA,''),
'otra':(TI,P('M32 14h56v9H32zM32 97h56v9H32z','#a8713d')+P('M38 23h44C82 44 66 52 66 60S82 76 82 97H38C38 76 54 68 54 60S38 44 38 23Z','#e6f3f7')+P('M45 38h30C70 48 62 52 60 58C58 52 50 48 45 38Z','#f0b93a',2)+P('M43 97C46 84 56 82 60 76C64 82 74 84 77 97Z','#f0b93a',2)),
'seguir':(RO,flecha('M88 40A34 34 0 1 0 95 66','#d2502f')+P('M100 18L98 50L70 38Z','#d2502f')+P('M52 46L76 62L52 78Z','#f0b93a')),
'objetivo':(RO,C(56,66,40,'#d2502f')+C(56,66,28,'#fbf6ea')+C(56,66,16,'#d2502f')+C(56,66,5,'#fbf6ea',2)+L('M57 65L98 24',K,6)+P('M90 32L92 16L104 8L104 18L112 18L104 28Z','#3f8fc4',2.5)),
'aventura':(RO,espada(36,30,180,1,)+espada(35,90,42,1.2)+espada(85,90,-42,1.2)+P('M34 38C46 38 54 34 60 28C66 34 74 38 86 38C88 66 78 86 60 98C42 86 32 66 34 38Z','#3f8fc4')+P('M60 28V98M34 60H86','none',2.5)+star(60,62,15)),
}
D['aventura']=(RO,D['aventura'][1].replace(espada(36,30,180,1,),''))
del D['servir']
for n,((a,b,c),g) in D.items():
    open(f'{O}/{n}.svg','w',encoding='utf8',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="p" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient></defs><rect x="2" y="2" width="116" height="116" rx="16" fill="url(#p)" stroke="{c}" stroke-width="3"/>{g}</svg>\n')
print(len(D))
