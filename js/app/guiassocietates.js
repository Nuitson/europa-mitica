/* Las guías de hechizos de «Casas de Hermes: Societates» (cap. I, «Nuevos hechizos» de la Casa Flambeau, pp. 46-53), que no traía la hoja
   de guías de data/ayudas.json: Creo Aquam, Muto Auram, Perdo Terram y Rego Terram. Se añaden a las guías de hechizos igual que las de
   «Alianzas» y «Castas» (guiasalianzas.js las junta con las suyas), así salen en la guía, en la ayuda rápida y en el generador de hechizos.
   El texto es el del libro. El libro no las titula: el nombre de cada ficha es solo para reconocerla. */
const SOC = 'Casas de Hermes: Societates';
const GUIAS_SOCIETATES = [
  { a: 'Creo', b: 'Aquam', n: 'Hielo («Societates»)', k: 'societates-CreoAquam', ref: SOC + ', pág. 47', nota: '',
    niveles: [['3', 'crea hielo con formas que pueden aparecer en la naturaleza, como un témpano o un carámbano.']] },
  { a: 'Muto', b: 'Auram', n: 'Gases nocivos («Societates»)', k: 'societates-MutoAuram', ref: SOC + ', pág. 48', nota: '',
    niveles: [['4', 'transforma una sustancia gaseosa en un gas nocivo que inflige una herida leve (se puede resistir con una tirada de Vitalidad contra un factor de dificultad de seis).'],
      ['5', 'transforma una sustancia gaseosa en un gas nocivo que inflige una herida media (se puede resistir con una tirada de Vitalidad contra un factor de dificultad de seis).']] },
  { a: 'Perdo', b: 'Terram', n: 'Barro («Societates»)', k: 'societates-PerdoTerram', ref: SOC + ', pág. 53', nota: '',
    niveles: [['5', 'destruye una propiedad del barro, como su peso o cohesión.']] },
  { a: 'Rego', b: 'Terram', n: 'Lanzar piedras («Societates»)', k: 'societates-RegoTerram', ref: SOC + ', pág. 53',
    nota: 'Cuando se utilizan hechizos de Rego Terram para lanzar piedras, el daño infligido está limitado por el nivel del hechizo. Los hechizos de bajo nivel pueden mover piedras pesadas, pero no pueden lanzarlas con la fuerza suficiente como para hacer mucho daño.',
    niveles: [['5', 'lanza un proyectil de piedra con la fuerza suficiente como para hacer +5 de daño (con un incremento de alcance de veinte metros).'],
      ['10', 'lanza un proyectil de piedra con la fuerza suficiente como para hacer +10 de daño (con un incremento de alcance de veinte metros).'],
      ['15', 'lanza un proyectil de piedra con la fuerza suficiente como para hacer +15 de daño (con un incremento de alcance de veinte metros).']] }
];
export { GUIAS_SOCIETATES };
