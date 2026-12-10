/* Las guías de hechizos de «Casas de Hermes: Castas» (cap. 2, «Hechizos y Guías», pp. 78-81), que no traía la hoja de guías de
   data/ayudas.json: Creo Mentem, Intellego Terram, Creo Vim, Intellego Vim y Perdo Vim. Se añaden a las guías de hechizos igual que
   las de «Alianzas» (guiasalianzas.js las junta con las suyas), así salen en la guía, en la ayuda rápida y en el generador de hechizos.
   El texto es el del libro. El libro no las titula: el nombre de cada ficha es solo para reconocerla. */
const CASTAS = 'Casas de Hermes: Castas';
const GUIAS_CASTAS = [
  { a: 'Creo', b: 'Mentem', n: 'Refrescar recuerdos («Castas»)', ref: CASTAS + ', pág. 78', nota: '',
    niveles: [['4', 'Restaura el recuerdo de un pequeño acontecimiento hasta refrescarlo, siempre que se conserve algún fragmento del mismo. El recuerdo afectado no puede abarcar más que una breve conversación (dos o tres asaltos).'],
      ['5', 'Restaura el recuerdo de un acontecimiento hasta refrescarlo, siempre que se conserve algún fragmento del mismo. El recuerdo afectado no puede superar los dos minutos.'],
      ['10', 'Restaura los recuerdos de los acontecimientos de un día hasta refrescarlos, siempre que se conserve algún fragmento de los mismos. Los acontecimientos se recuerdan como si hubieran sucedido tan solo una hora antes.']] },
  { a: 'Intellego', b: 'Terram', n: 'Comulgar con piedra y metal («Castas»)', ref: CASTAS + ', pág. 79', nota: '',
    niveles: [['30', 'Comulga con una roca natural. Habla con un objeto metálico.'], ['35', 'Comulga con una roca artificial (por ejemplo, una estatua).'], ['40', 'Comulga con un objeto metálico (por ejemplo, un cuchillo).']] },
  { a: 'Creo', b: 'Vim', n: 'Renovar residuos mágicos («Castas»)', ref: CASTAS + ', pág. 80', nota: '',
    niveles: [['General', 'Renueva los residuos de todos los hechizos dentro del objetivo cuya magnitud sea menor que la magnitud de este hechizo –1, para magnitudes negativas.']] },
  { a: 'Intellego', b: 'Vim', n: 'Detectar residuos mágicos («Castas»)', ref: CASTAS + ', pág. 80',
    nota: 'En general, se suelen necesitar hechizos diferentes para analizar los efectos de cada uno de los cuatro Reinos de poder. Aunque normalmente los Quaesitores aprenden los hechizos para detectar y analizar los efectos mágicos, los demás también son conocidos. Aunque se pueden inventar hechizos para detectar residuos Infernales, en realidad no tiene ningún sentido.',
    niveles: [['General', 'Detecta los residuos de magia de magnitud negativa de hasta la magnitud de este hechizo –2. +3 magnitudes dan una idea aproximada acerca de los detalles del efecto y la impronta del lanzador. Este nivel también le permite al Quaesitor decir si un efecto Hermético fue ocasionado por un hechizo o por un objeto imbuido. Los Quaesitores con una amplia experiencia en un tipo de poder no Hermético en particular, también pueden identificar esto; solo están limitados por su capacidad para interpretar la información proporcionada por el hechizo.']] },
  { a: 'Perdo', b: 'Vim', n: 'Envejecer residuos y disipar encantamientos («Castas»)', ref: CASTAS + ', pág. 81',
    nota: 'Esta combinación se puede utilizar para envejecer los residuos mágicos y hacer que sean más difíciles de detectar. Sin embargo, los hechizos que envejecen mágicamente un residuo, dejan su propio residuo; generalmente suele ser contraproducente. Aun así, si se lanzan con Enmascarar la magia todavía pueden ser de utilidad. Por ahora, no se ha encontrado manera alguna de diseñar un hechizo que no deje rastro.',
    niveles: [['General', 'Envejece un residuo mágico y lo deja con una magnitud negativa igual a la magnitud de este hechizo.'],
      ['', 'Disipa un encantamiento Hermético de menor nivel que el nivel de este hechizo + un dado de estrés (sin pifia). Este hechizo tiene que ser un ritual.'],
      ['', 'Disipa un tipo específico de encantamiento de menor nivel que el doble del nivel de este hechizo + un dado de estrés (sin pifia). Para que el hechizo pueda utilizarse así, tiene que especificar una Forma Hermética o un tipo específico de encantamiento, como Talismanes, Familiares o Rituales de Longevidad. Cualquier otro encantamiento menos específico no puede ser utilizado de esta forma. Este hechizo tiene que ser un ritual.']] }
];
export { GUIAS_CASTAS };
