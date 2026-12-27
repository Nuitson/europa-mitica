/* La imagen de cada Virtud y Defecto de personaje: un dibujo de lo que trata, elegido a mano para cada una del compendio, como el de las
   Ventajas y Trabas de las alianzas (saga/imagenvt.js). Los dibujos están en img/vd/<tema>.svg; los de EN_VT son los de las alianzas (img/vt).
   Una propia de la saga, que no está en el compendio, lleva el de su tipo (POR_CAT). El marco dice qué es: dorado una Virtud, rojo un Defecto
   (styles.css, .img-vd). Para una Virtud nueva del compendio basta con escribir su nombre en el tema que le toque. */
import { h, norm } from './base.js';
import { vdEntry } from './creation/rules.js';

const EN_VT = new Set(['arco', 'aura', 'bosque', 'caballo', 'cadenas', 'calavera', 'camino', 'casa', 'castillo', 'consejo', 'corona', 'demonio', 'deudas', 'espada', 'fantasma', 'gente', 'hada',
  'iglesia', 'libro', 'luna', 'laurel', 'maldicion', 'manos', 'monedas', 'monstruo', 'ojo', 'portal', 'regio', 'remolino', 'roca', 'ruinas', 'sello', 'sinaura', 'tiempo', 'tormenta', 'torre', 'vis', 'isla']);
// the names as they are in the compendium (its first column), separated by «;»; last, some that were only written by hand on a sheet
const TEMAS = {
  // la magia
  don: 'El Don; Don reprimido; Vincular el Don; Despertar; Despertar defectuoso del Don de bruja; El Don Femenino; Capacidad Mágica Latente; Sangre mágica; Dar; Otorgar; Hechicero natural; Virtud esencial; Poder Aumentado; Humano Mágico; Hito de la Exaltación; Maravillas',
  varita: 'Magus Hermético; Mago Hermético; Magia Potenciada; Magia fuerte; Hechicería potente; Hechicería Hermética; Magia energética; Magia Espontánea Amplificada; Hechizos Improvisados; Foci de hechizos; Magia Inducida; Magia Deslocalizada; Lanzamiento Exótico; Linaje mago; Encantar Herramientas de Lanzamiento; Hito de la Herramienta Perfecta; Herramientas de Lanzamiento Vinculadas; Hechicero Conocido; Mago de la corte; Hechicero socotrí; Hechicero socotrí veterano; Maestro Mágico; Magicam; Magia popular; Magia de Invocación; Encantamiento; Encantamientos menores; Control de la Magia; Magia Domada; Maestría de la Magia; Hechizos dominados; Aprendiz; Aprendiz (Tribunal del Rin)',
  varitarota: 'Magia Torpe; Magia débil; Magia Frágil; Magia inestable; Magia Formulaica débil; Magia Espontánea débil; Magia Espontánea difícil; Magia Inofensiva; Magia Inconstante; Falta de control; Hechizos Corruptos; Deficiencia Mágica Mayor; Deficiencia Mágica Menor; Sin dominio de la magia; Hechicero pobremente entrenado; Gruagach pobremente entrenado; Bruja rural mal entrenada; Formación defectuosa; Aprendiz Fracasado; Encantador mediocre; Herramientas de Lanzamiento Fungibles; Herramientas de Lanzamiento Espontáneas; Magus rudimentario; Poderes defectuosos; Falso Poder; Magia de encantamiento débil; Encantamientos verbales débiles; Magia Caduca; Magia inconexa; Poder degenerativo; Magia imprecisa; Condición necesaria',
  circulo: 'Magia Ctónica; Magia Ctónica de las sorginak; Invocación; Invocación (clase); Invocación (de espíritus); Invocador; Invocar (de hadas); Conjurar; Atadura; Ataduras de Protección; Abjuración; Destierro; Vincular; Atadura de Hechizos; Hechizos Atados; Magia anular; Magia Simbólica; Comprensión simbólica; Hechizos de vigilancia; Magia Salomónica Independiente; Hechizos salomónicos espontáneos; Conocimiento Defixio; Misterio del Epítome; Hito del Microcosmos; Arte Proscribir; Expulsar; Synthemata Hermética; Magia Synthemata; Teúrgia Hermética',
  grimorio: 'El Mayor Grimorio de Sueños; Ars Notoria; Conocimiento arcano; El Enigma; Magia Mercuriana; Magia Diedne; Magia Cananea; Brujo; Brujo Conocido; Magia extraña; Tradición enrarecida; Tradición Primitiva; Scientates Suleimanis; Sahir; Siḥr; Magia filosófica; Magia de amuleto fuerte; Memoria mágica',
  sello: 'Prestigio Hermético; Experiencia Hermética; Patrón Hermético; Archimago (Tribunal del Rin); Maestro (Tribunal del Rin); Iniciación Hermética al Reino; Empoderamiento Hermético; Sacrificio Hermético; Afinidad con Arte; Maña con Arte; Artes incompatibles; Artes limítrofes incompatibles; Deficiencia en (Forma); Deficiencia en (Técnica); Inclinación Hermética en (Forma); Forma depurada; Artes Corruptas; Efectos Complementarios; Quaestor Aerarii (Jāzin); Praefectus Praetorio (Ḥárisun); Clan Ilfetu',
  aura: 'Aura de Mando; Aura mágica del Templo; Circunstancias Especiales; Circunstancias Adversas; Condicionante mágico ambiental; Sensibilidad ambiental; Aura (Reino) necesaria para (Habilidad); Tocado por el Reino; Aire mágico; Expresión constante; Magia Persistente; Perpetuidad; Presencia asombrosa',
  sinaura: 'Sin Defensas Mágicas; Indiferente al don; Invisible a la Magia; Sin Lanzamiento desde texto; Magia efímera; Resistencia mágica débil; Resistencia Mágica Limitada',
  vis: 'Sensible a la Vis; Fuente de Vis personal; Extractor de vis (Forma); Despilfarrador de vis; Adicción a la magia; Sediento de la magia de (Forma); Efusión',
  crepusculo: 'Maestría del Crepúsculo; Propenso al Crepúsculo; Deformado por la magia; Vulnerable a la Informidad; Propenso a la transmutación; Propenso al Nátt-Thel; Sentidos informes',
  rayo: 'Hechizos Rápidos; Hechizos rápidos (Runas); Reflejos rápidos; Estímulo Vital; Magia Formulaica Flexible; Conexión Marcial con la Magia; Objetos cargados rápidos; Vigoroso; Energía ilimitada; Poder mayor; Poder menor; Poderes Menores',
  caracol: 'Hechizos Lentos; Poder Lento; Reflejos lentos; Perezoso; Flor tardía; Magia rígida; Magia inflexible; Atascado en sus maneras; Aprendizaje Prolongado',
  estallido: 'Magia caótica; Experimentación Emocionante; Efectos secundarios; Propenso a las turbulencias; Don estridente; Aire mágico estridente; Fuerza Incontrolable; Magia dolorosa; Poderes Vengativos; Aire rebelde',
  capucha: 'Magia Silenciosa; Magia discreta; Don Silencioso; Discreto; Cara poco memorable; Reservado; Asesino entrenado; Fida’i; Sombra Inscrita; Magia Oscura; Identidad Confundida; Tzadik Nistar; Lasiq',
  diana: 'Focus mágico mayor; Focus Mágico Menor; Focus Mágico Menor (Casa); Magia Potenciada (Casa); Poder focalizado; Buscador; Propósito elevado; Determinado; Obsesión; Concentración académica (materia)',
  zodiaco: '(Astrológico) Mutable; (Astrológica) Mutable; (Astrológico) mutable (Defecto); Astrología Mazdeana; Astrología Salomónica; Magia astrológica; El Don del Zodiaco; Alineado con los Astros; Ciclo Astrológico Positivo; Magia cíclica (astrológica); Magia cíclica (astrológica) (Negativa); Mathematicus de Bolonia',
  planeta: 'Magia Planetaria; Magia Celestial; Foco Mágico Mayor (Signo/Planeta); Magia Potenciada (Signo o Planeta); Magia Potenciada (Signo/Planeta); Pacto Olímpico; Buena Estrella; Hechizos Cadentes',
  tiempo: 'Magia cíclica (positiva); Magia cíclica (negativa); Resistente a la Edad; Ritual de Longevidad Complicado; Runas de corta duración; Envejecimiento suave; Licencia de Ausencia',
  runa: 'Magia Rúnica Hermética; Runas Antiguas Verditius; Runa hábil; Runa dominada; Runas sin nombre; Runas secretas; Focus mayor en runa; Focus menor en runa; Valgaldrar; Defensas mágicas mayores',
  tatuaje: 'Dominio del tatuaje; Magia del tatuaje débil; Sin magia de tatuajes; Marcas de Bruja; Magia de contacto; Catalizador Estigmático; Pecado Manifiesto',
  remolino: 'Magia Conectiva; Magia Mutantum; Naturalización; Transformación; (Ser) transformado; Poder variable; Naturaleza voluble; Magia Antinatural; Metamorfosis; Metamorfosis hermética; Metamorfosis Feérica; Amorfo; Manufactura Objeto mutable; Glamour; Hito de la Expresión; Magia gruagach flexible; Maestro Gruagach; Gruagach bien entrenado; Controlar (clase)',
  sol: 'Dones de Gayomart; Bendición de [Ameshaspand]; Optimista; Alegre; Bendición del Humor Sanguíneo; Vulnerable a la Luz Solar; Salutem',
  portal: 'Viaje a Arcadia; Hito del Umbral del Reposo; Umbral del Reposo Corporal; Hito de la Impostura Franqueada; Transporte; Viajes salomónicos; Confluencia de los Reinos',
  regio: 'Hito desde Donde Ignorar la Realidad; Perspectiva de los reinos; Verdadera Comprensión de los Reinos; Erudito del (Reino); Éxtasis elíseo; Ascenso al Salón de los Héroes; Compañero espiritual (Reino)',
  laberinto: 'Geometría Hermética; Sin sentido de la dirección; Obtuso; Gorgiasista',
  compas: 'Arquitectura hermética; Magia Metódica; Mecánica de Herón; Entrenamiento aristotélico',
  numeros: 'Numerología Hermética; Gematria; Sortes Virgilianae; Empleado; Jefe de Oficina; Burócrata; Savantismo',
  llama: 'Elementalista de Fuego; Fuego salvaje; Alquimia Mazdeana; Clérigo Mazdeano; La rectitud de los sabios; Temerario; Objeto despierto; Elementalista; Muspelli',
  agua: 'Elementalista de Agua; Empatía; Hito que Fascina a los Elementos; Afinidad elemental',
  viento: 'Elementalista de Aire; Silbo de viento; Vuelo; Falto de aliento; Teúrgia Elemental',
  roca: 'Elementalista de Tierra; La voz del (Tipo de Terreno); Hito que Repudia y Atrae a los Elementos; Siervo de (Tipo de Terreno); Inánime Mágico; Duro',
  nieve: 'Aliento de invierno; Inmunidad al frío; Desapasionado; Alma de Sal',
  tormenta: 'Mago de la tormenta; Llamar la tormenta; Luchar en la tormenta; Cabalgar la tormenta; Ojo de tormenta; Tempestiario; Pesimista; Desgracia; Atormentado por Entidad Sobrenatural',
  // objetos, alquimia y oficios
  anillo: 'Objetos Armónicos; Objetos Mágicos; Objetos rituales; Reforjar Objetos Encantados; Gran Talismán; Consumar Talismán; Inscribir el Alma; Familiar espiritual teúrgico; Hito de los Recuerdos Vívidos de los Objetos; Magia Verditius; Poder ritual',
  amuleto: 'Periapt; Crear Amuletos; Amuletos débiles; Amuleto Menor; Amuleto mayor; Alma externa; Contenedor Roto',
  gema: 'Obra Maestra; Tesoro Corrupto; Tesoro Maldito; Buen ojo para (Mercancía); Ojo experto para una mercancía; Avaricia; Legado; Imbuido con el espíritu de (Forma)',
  engranaje: 'Autómatas; Ingeniero de Autómatas; Refinación (clase); Hito del Movimiento Perfecto; Genio Inventivo',
  matraz: 'Alquimia Hermética; Alquimia Filosófica; Alquimia Vulgar; Alquimia mítica; Alquimia Salomónica; Experimentador; Hechicero de laboratorio; Hechicero homúnculo; Mejorar; Magus cuidadoso',
  pocion: 'Elixir de Saoshyant; El Elixir Menor; El Gran Elixir; Pociones concentradas; Experto en la elaboración de pociones; Hito de la Sidra Dorada; Medicina elemental; Succurro',
  caldero: 'Bruja rural; Hechicera amazona; Magia de brujas populares vinculada a la vida; Bruja popular bien entrenada; Magia de Cailleach; Sorgina; Mago de setos; Maestra experimentada; Hechicero de encantamientos; Encantamientos verbales fuertes; Vulnerable a la tradición popular (islámica)',
  mortero: 'Médico de Salerno; Maestro en Medicina; Medicina salomónica; Cirujano empírico; Sanador de animales; Protección contra enfermedades; Inmunidad a Enfermedad',
  hierbas: 'Herboristería; Herbología mítica; Vulnerable a los remedios populares; Conocimiento de la Naturaleza; Estaquillar',
  yunque: 'Artesano; Magia de artesanía menor; Compañero de Forja; Herrador mítico; Ojo de Hephaestus/Ojo de St. Dunstan; Ojo de Hefesto; Artesano Independiente; Objetos de Calidad; Hito de la Sangre y el Bronce; Plomero; Magia Artesanal',
  gremio: '(Gremio) Entrenado; Entrenamiento del Gremio; Maestro del Gremio; Maestro de gremio; Aprendiz de Gremio; Oficial; Oficial de gremio; Oficial Fallido; Oficial fracasado; Maestro Fallido; Maestro fracasado; Maestro Mayor; Patrocinador gremial; Patrocinador masculino de gremio; Enemistad de un (gremio) (Rin); Decano del Gremio',
  pluma: 'Letrado; Notario; Sofer; Creatividad; Artista Prolífico; Renombre de Artista; Compositor de Poder; Magia Narrativa; Narración salomónica; Bloqueo Creativo; Artista atroz; Musa',
  hilo: 'Hilos del destino; Predestinado; Destino Maligno; Fortunam; Los ojos de Teseo',
  // el saber
  libro: 'Instruido; Instruido (Islámico); Instruido (Islam); Instruido (Hebreo); Lector perceptivo; Fuente de Conocimiento; Estudio Polivalente; Estudio Independiente; Bono de estudio; Requerimientos de estudio; Educación Vernácula; Sabio; Sabelotodo; Comprensión mágica; Conocimiento de los nombres verdaderos; Rabino; Rabí; Colens Arcanorum; Philosophiae elemental',
  birrete: 'Doctor en (Facultad); Doctor; Baccalaureus; Magister in Artibus; Maestro de la Escuela Catedrática; Maestro Universitario de Gramática; Decano de la Universidad; Rector; Estudiante Simple; Estudiante Competente; Estudiante Prestigioso; Estudiante Aplicado; Estudiante Fallido; Estudiante mediocre; Mal estudiante; Pedagogo; Maestro; Maestro Experimentado; Maestro experto; Maestro generoso; Mentor; Aprendizaje restringido; Miembro del Mucaddemim',
  pergamino: 'Sin creación de chartae; Pacto Espiritual; Nombre Secreto; Nombres de Poder; Invocación de Nombres de Poder; Juramento de lealtad; Prohibición; Chartae débiles',
  voz: 'Lingüista; Don de Lenguas; Lengua Suelta; Chismoso; Defecto en el Habla; Ininteligible; Indiscreto; Mal Discutidor; Maldición de calumnia; Hablar con los que Callan; Rogar a los poderes; Rogar a los poderes (reino); Badchan',
  mente: 'Magia Sensorial; Intuición; Memoria del Mensajero; Sentido común; Aprender (Habilidad) a Partir de Tus Errores; Meditación; Psicomania; Dominar; Olvidadizo; Mente Retorcida; Alucinaciones; Flashbacks; Voluntad de Hierro; Perspicaz',
  duda: 'Simplón; Crédulo; Falta de concentración; Déficit de Atención; Inseguro; Incomprendido; Fe Incierta; Personalidad débil; Magus Descuidado; Fantasía; Condicionado',
  lupa: 'Arte Escudriñar; Hito del Discernimiento de la Impostura; Fisgón; Entrometido; Cuidadoso con Habilidad; Vigilar',
  // los sentidos y la adivinación
  ojo: 'Vista aguda; Mirada penetrante; Ojos brillantes; Ojos invasores; Corto de vista; Tuerto; Hito de la Visión Verdadera',
  ciego: 'Ciego; Amor ciego',
  vidente: 'Sentido de lo Místico; Sensibilidad a la Magia; Clarividencia; Visión; Visiones; Sentir el Bien y el Mal; Sentir Pasiones; Estigmas Proféticos; (Reino) estigmático; Interpretación de Sueños; Spadomur; Comprensión',
  bola: 'Premoniciones; Magia Onírica; Adivinación; Adivinación (clase); Augurio',
  cartas: 'Magia Sortílega',
  maldicion: 'Mal de Ojo; El mal de ojo; Maldecir; Lanzar maldiciones; Maldición; Vincular Maldiciones; Maldiciones de corto alcance; Maleficio mayor; Maleficio menor; Maldición de Venus; Astucia Maldita; Fascinación; Fascinación Mágica; Impuro',
  oreja: 'Oído fino; Duro de oído',
  sordo: 'Sordo; Desorejado',
  mudo: 'Mudo; Tradición muda',
  nariz: 'Sentido del Olfato Agudizado; Olor Animal; Repelente',
  sueno: 'Oniromancia Hermética; Sueño; Sonámbulo; Trastorno del sueño; Terrores Nocturnos; Sueño del oso',
  luna: 'Caminante nocturno; Luna sin dolor; Luna Áspera; Nyktophylax',
  brujula: 'Zahorí; Viajero Infalible',
  // el cuerpo
  brazo: 'Reservas de fuerza; Gran Porteador; Característica Notable; Características mejoradas; Característica depurada; (Característica) Mítica; Sangre de los Héroes',
  venda: 'Curación rápida; Curación; Toque Curativo Mayor; Toque Curativo Menor; Sanación del Artesano; Lesiones persistentes; Constitución frágil; Artritis',
  gota: 'Sangre Mítica; Sangre Monstruosa; Consumición; Ablación; El mal que cae',
  escudo: 'Constitución resistente; Inmunidad Mayor; Inmunidad mayor (Carencias); Inmunidad Menor; Resistencia al Lanzamiento; Custodia; Tueor; Guardián mágico; Guardián de la Naturaleza; Parma Magica Defectuosa; Parma Magica Inamovible; Lanzamiento Vulnerable; Magia Vulnerable; Protección; Vulnerable a (Forma); Resistencia elemental débil',
  gigante: 'Grande; Sangre de Gigantes; Crecimiento Rápido',
  enano: 'Enano; Pequeño',
  obeso: 'Obeso',
  anciano: 'Envejecimiento rápido',
  muleta: 'Cojo; Lisiado; Tullido; Jorobado; Endeble; Frágil; Característica Mediocre; Características Empobrecidas; (Característica) Trágica; Debilidad; Debilidad demoníaca; Baja tolerancia',
  manco: 'Manco; Sin manos',
  mano: 'Dedos ligeros; Manos Temblorosas; Torpe; Intervención; Propenso a la intervención; Ladrón de Emociones; Tomar',
  cicatriz: 'Desfigurado; Apariencia Horrorosa; Defecto Esencial',
  campana: 'Lepra; Magus leproso',
  venus: 'Bendición de Venus; Cautivar; Seducir; Simpatía Femenina; Lujuria; Libertinaje; Depravado; Fertilidad',
  genero: 'Cambio de Genero; Travesti; Castratus; Eunuco; Archieunuco',
  // las personas y su carácter
  corazon: 'Amor verdadero (PJ); Amor verdadero (PNJ); Compasivo; Blando de corazón; Generoso; Hito del Servicio al Amor; Rival amado; Esclavo amado; Maestra amistosa; Dependencia',
  corazonroto: 'Amor perdido; Infelizmente Casado; Matrimonio infeliz; Vida Trágica',
  boda: 'Bígamo; Shadján; Múltiples Hijas Casaderas; Muchas hijas casaderas',
  espejo: 'Belleza sobrenatural; Belleza envidiada; Presuntuoso; Soberbia; Envidia; Imitador Mítico; Sjonhverfing',
  espejoroto: 'Circunstancias funestas; Infame; Maestro infame; Gafado; Vulnerabilidad a la Superstición Imaginaria',
  mascara: 'Persona; Hándicap Social; No tradicional; Mentiroso Compulsivo; Magia Dramática',
  triste: 'Depresivo; Amargura; Hito del Comepecados; Susceptible; Maestra humillante; Maestro humillante; Poco inspirador; Poca Determinación; Miedo; Deprimido',
  risa: 'Contactos sociales',
  ira: 'Furia; Ira; Odio; Rencor; Rebelde; Enardecedor de Multitudes; Insoportable para los (Tipo de Ser); Ofensivo para los (Tipo de Ser); Vengativo',
  puno: 'Determinación; Ferocidad; Abusón; Entrenado por la Turba; Compulsión',
  comida: 'Gula; Hito del Sustento Espiritual',
  dado: 'Desafortunado; Fortuna Fluctuante; Magia impredecible',
  trebol: 'Suerte',
  paloma: 'No combatiente; Humilde; Pureza',
  cadenas: 'Esclavo; Esclavo amazona; Amo de esclavos; Atado al (Rol); Atado a la Magia; Criminal marcado; Mamluk; Ṣaqāliba',
  candado: 'Votos monásticos; Voto; Casto; Poder Restringido; Secreto Oscuro; Restricción',
  prohibido: 'Excomulgado; Apostata; Negado con (Tipo Habilidad); Sin Tradición; Habilidades sin valor; Maestro de Nada; No especializado; Descuidado con (Habilidad)',
  ancla: 'Anclado a (Tipo de Terreno)',
  mochila: 'Errante; Trotamundos; Piedra rodante; Viajero (Tribunal del Rin); Huérfano; Aprendiz abandonado; Renegado',
  bota: 'Anhelo de Viajar; Ansia Viajera; Rata Callejera; Extranjero; Crianza extranjera',
  barco: 'Aventurero mercader; Mercante Aventurero; Propenso al mareo',
  pez: 'Pez fuera del Agua en (Terreno)',
  familia: 'Fuertes Lazos Familiares; Padre devoto; Protegido; Aprendiz Acogido; Cofrade; Subordinados Complicados; Descendencia Corrupta; Mellizo',
  linaje: 'Linaje Ilegítimo; Bastardo; Heredero; Herencia Infernal; Linaje de la Primogenitura; Oveja negra; Legado Heroico; Vendetta',
  cuna: 'Infancia Privilegiada',
  // la sociedad
  gente: 'Habitante de la Alianza; Habitante de la Alianza Mágico; Miembro de la Manada / Borrego; Chico para todo; Socio; Pagano; Criado en una alianza; Empleado de una compañía; Empleado por la empresa',
  hoz: 'Campesino; Jornalero',
  espiga: 'Magia de la fertilidad ritual; Ritual de Fertilidad Corrupto; Arte vinculado a la vida; Hito del Arroz y la Miel',
  monedas: 'Rico; Mercader; Venditor; Usurero; Gabai; Capo; Derechos pagados; Factor',
  deudas: 'Favores; Pobre; Pobres Condiciones de Vida; Chantaje; Equipamiento Primitivo',
  casa: 'Shammash; Invitado de la Casa',
  corona: 'Gran Noble; Líder de la Manada / Líder Natural; Emir; Ambicioso; Señor de las criaturas de (Forma); Amo de Criaturas de (Forma)',
  castillo: 'Noble Hacendado; Noble Menor; Muqta‘',
  torre: 'Alguacil; Magistrado de Ciudad',
  consejo: 'Visir; Alentador',
  ajedrez: 'Magia Icónica; Influencia Política',
  martillojuez: 'Jurista; Rosh Beth Din; Qādī',
  balanza: 'Misterio de las Cualidades Primarias; Moderado; Alfaquí',
  manos: 'Magia órfica',
  estandarte: 'Patrón; Famoso; Campeón Mágico; Obligaciones caballerescas',
  llave: 'Tenens Occultorum; Custos; Apertura sutil',
  laurel: 'Personalidad Heroica; (Habilidad) Encantada; Maña con (Habilidad); Afinidad con Habilidad; Afinidad con (Habilidad)',
  boina: 'Boina Roja; Boina Roja Solitario',
  carta: 'Nuncio',
  espada: 'Guerrero; Capitán mercenario; Almogavar; Almogaten; Amazona; Forajido; Jefe de Banda; Incursora probada; Lupus (el Lobo); Harenarius; Vulnero; Contienda; Enemigos',
  yelmo: 'Caballero; Mariscal; Comandante; Miles; Milites',
  hacha: 'Berserker',
  arco: 'Arte de presa (enemigo)',
  caballo: 'Montura mágica',
  camino: 'Eremita; Solitario; Criado en Soledad',
  templario: 'Hermano Templario; Hermano Caballero; Hermano Sargento; Hermano Capellán; Hermano Sacerdote; Sirviente Templario; Administrador Templario; Especialista Templario; Prestigio Templario',
  // la fe
  cruz: 'Fe Verdadera; Pío; Religioso; Sin Bautizar; Vulnerable al Poder Divino; Bendición; Ceremonia (Divina); Perfecto; Perfecto (estatus social)',
  iglesia: 'Clérigo Mayor; Clérigo Veterano; Monje mendicante; Monje/a Fallido; Cura Oriental',
  angel: 'Ángel de la Guarda; Fuerte Herencia Angelical; Sangre de los Nephilim; Naphil; Bendición mayor; Bendición menor; Poderes Superiores; Poder personal; Trascendencia; Secreto de Grigorus; Legado de Grigorus',
  copa: 'Reliquia; Reliquia poderosa',
  rezo: 'Ayuda del Santo; Magia Sagrada; Evocación; Sacerdote',
  vela: 'Viaticarus; Ceremonia; Regular',
  medialuna: '‘Alim; ʿĀlim; Zahid; Dhimmi; Ḏimmí; Mustajib',
  turbante: 'Sufí',
  estrella6: 'Kabbalah; Kabalista; Merkavah; Chazzan; Kohein; Levita; Magia karaita; Baal Shem',
  // los seres
  demonio: 'Diabolista; Niño Demoníaco; Sangre Demoníaca; Amigo Impío; Familiar Demoníaco; Pasado Diabolista; Trato Demoníaco; Poder Infernal Mayor; Poder Infernal Menor; Poder Demoníaco; Poderes Demoníacos; Entrenado por Demonios; Bendición Infernal; Diablería; Corrupción; Vulnerable al Poder Infernal; Afinidad con (Pecado); Don Falso; Habilidades Corruptas; Ignorancia Manufacturada; Ceremonia (Infernal)',
  hada: 'Doctor Feérico; Trasfondo feérico; Linaje Feérico; Sangre Feérica; Legado feérico; Herencia Feérica; Magia de las Hadas; Magia Feérica; Simpatía feérica; Antipatía Feérica; Familiaridad con los seres feéricos; Amigo Feérico; Criado por las Hadas; Vulnerable al Poder Feérico; Fetch',
  fantasma: 'Fantasma; Fantasma Viviente; Guardián Espectral; Molestias sobrenaturales; Espíritu Mágico; Familiar Espiritual; Magia de las Animae; Misterio del Ánima; Devoto de los espíritus',
  calavera: 'Magus Maligno; Necromancia cananea; Arte Matar',
  tumba: 'Muerto Viviente; No Muerto',
  colmillos: 'Dhampiro; Bestia Interior',
  murcielago: 'Nocturno; Ver en la oscuridad',
  monstruo: 'Monstruo Mágico; Monstruosidad de (Forma); Misterio de la Quimera; Vincular Criaturas Mágicas; Bestia Corrupta',
  lobo: 'Licántropo; Cambiapieles; Cambiaformas; Hamr; Teriomorfismo; Criado entre fieras; Medio Taltós',
  huella: 'Empatía Animal; Invocar Animales; Dominar Animales; Compañero animal; Compañero animal mágico; Compañero (Ser) mágico; Animal Mágico; Amigo Mágico; Inofensivo para los Animales; Inofensivo para los (Tipo de Ser); Ofensivo para los Animales; Maestro de Perreras; Animula',
  pajaro: 'Cetrero',
  serpiente: 'Tiryāqi; Sangre Mítica (Zmey)',
  abeja: 'Rey abeja; Sangre del rey abeja',
  bosque: 'Inmortalidad del Bosque; Querencia',
  flor: 'Conexión con la Naturaleza; Fascinante para los (Tipo de Ser)',
  mapa: 'Red de regiones de (Tipo de Terreno); Sabiduría de (Tipo de Terreno)',
  ruinas: 'Descendiente hiperbóreo; Atlante exiliado; Magia Atlante; Reliquia Hiperbórea',
  // la música y la danza
  arpa: 'Trovador / Trobairitz; Música Sagrada; Himnista hiperbóreo',
  nota: 'Música Encantada; Música hechicera; Canto de sirena',
  danza: 'Bailarín Popular; Danza Sanadora; Magia Extática; Coreografía Mística; Equilibrio perfecto; Criado en el circo'
};
const POR_NOMBRE = new Map();
Object.keys(TEMAS).forEach(t => TEMAS[t].split(';').forEach(n => { const k = norm(n.trim()); if (k) POR_NOMBRE.set(k, t); }));
// one of the saga's own, by its type
const POR_CAT = { 'Mistérica': 'grimorio', 'Estatus Social': 'gente', General: 'laurel', Sobrenatural: 'vidente', Corrupta: 'demonio', 'Hermética': 'varita', Heroica: 'laurel', Infantil: 'cuna', Personalidad: 'mascara', Historia: 'pergamino', Especial: 'don' };

/* its small picture. x: the one on a sheet or in the compendium ({ n, en, valor, cat }); clase: 'virtud' or 'defecto', for the colour of its frame.
   otro: the theme when it is not in the compendium nor has a type */
function imgVd(x, clase, otro) {
  const e = (x && vdEntry(x, clase)) || x || {}, t = POR_NOMBRE.get(norm(e.n || '')) || POR_CAT[e.cat] || otro || 'don';
  return pinta(t, clase === 'defecto');
}

/* ---------- los animales y los seres mágicos, feéricos e infernales: sus Virtudes, Defectos, Cualidades e Inferioridades. Van aparte porque el
   mismo nombre puede ser otra cosa en un personaje. «-mas» y «-menos» son el mismo dibujo con una flecha hacia arriba o hacia abajo */
const SERES = {
  // los animales
  ala: 'Volador Consumado; Accomplished Flyer', pajaro: 'Volador Veloz; Fast Flyer', toro: 'Agresivo; Aggressive', arana: 'Depredador Acechante; Ambush Predator', lobo: 'Depredador Persecutor; Pursuit Predator',
  rana: 'Anfibio; Amphibious', pez: 'Acuático; Aquatic', camuflaje: 'Camuflaje; Camouflage', zorro: 'Astuto; Crafty', escudo: 'Luchador Defensivo; Defensive Fighter; Inmune a (fuente de daño)',
  collar: 'Domesticado; Domesticated; Domestic Animal', perro: 'Companion Animal', zarpazo: 'Armas Naturales Adicionales; Extra Natural Weapons', caballo: 'Corredor Veloz; Fast Runner', conejo: 'Buen Saltador; Good Jumper',
  pulpo: 'Presa; Grapple', montana: 'Recio; Hardy', rebano: 'Animal Gregario; Herd Animal', manada: 'Animal de la Manada; Pack Animal', corona: 'Líder de la Manada/Rebaño; Herd/Pack Leader; Pack/Herd Leader; Maestro Mágico; Ostentoso',
  pavo: 'Aspecto Imponente; Imposing Appearance', ojo: 'Visión Precisa; Keen Eyesight', nariz: 'Sentido del Olfato Agudizado; Keen Sense of Smell', oreja: 'Buen Oído; Sharp Ears', garra: 'Garras Grandes; Large Claws',
  cuernos: 'Astas/Cuernos Grandes; Large Horns/Antlers', colmillos: 'Mordisco Potente; Large Teeth', mosca: 'Apariencia Repugnante; Loathsome Appearance', loro: 'Imitación; Mimicry', caparazon: 'Caparazón; Shell',
  lagarto: 'Escalador Experto; Skilled Climber', anguila: 'Escurridizo; Slippery', puas: 'Espinoso; Spiny', raton: 'Tímido; Timid', pulso: 'Infatigable; Tireless; Maestría de la Fatiga', escamas: 'Pelaje Espeso/Escamas Gruesas; Thick Fur/Thick Scales',
  piel: 'Piel Dura; Tough Hide', serpiente: 'Venenoso; Venomous', gallo: 'Capacidad Vocal; Vocal', leon: 'Ferocidad; Ferocity', huella: 'Animula',
  demonio: 'Greater Infernal Power; Lesser Infernal Power; Corrupted Beast', cruz: 'Demonic Weakness', monstruo: 'Horrifying Appearance; Monstruo Mágico; Apariencia Monstruosa; Monstrous Appearance',
  // lo que son
  gemelos: 'Attribute Duplication', lampara: 'Jinni', unicornio: 'Animal Mágico; Bestia feérica', persona: 'Humano Mágico; Feérico humanoide; Apariencia Natural', fantasma: 'Espíritu Mágico; Carne intangible; Spirit Ally', estatua: 'Inánime Mágico',
  satiro: 'Forma híbrida', estandarte: 'Campeón mágico', torre: 'Habitante de la Alianza Mágico', manos: 'Amigo Mágico', gigante: 'Enorme; Gigantesco', enano: 'Pequeño; Minúsculo', arbol: 'Vulnerability (Tree)',
  // sus poderes
  estallido: 'Poderes Superiores; Poder Mayor; Greater Power (Command the Masses)', varita: 'Poderes Menores; Poder Menor', diana: 'Poder Focalizado; Focus en poder', circulo: 'Poder Ritual', aura: 'Poder Personal',
  'don-mas': 'Poder Aumentado; Poder feérico incrementado', 'don-menos': 'Poder Reducido; Disminución del poder', 'varita-mas': 'Poderes Mejorados; Poderes incrementados', 'varita-menos': 'Poderes Mermados', caracol: 'Poder lento; Recuperación lenta de poder',
  tiempo: 'Poder Temporal', 'reloj-mas': 'Recuperación Mejorada; Recuperación rápida de poder', luna: 'Tiempo o lugar de poder', candado: 'Poder restringido', gota: 'La recuperación de poder requiere vitalidad', calavera: 'El festín de los muertos', copa: 'El festín de los fae',
  llama: 'Poder residual', vis: 'Vis externa; Maestría de la Vis', don: 'Dotado', laurel: 'Virtud Mayor; Virtud Menor', maldicion: 'Defecto Mayor; Defecto Menor',
  // lo que tienen mejor o peor
  'brazo-mas': '(Característica) Mejorada', 'brazo-menos': '(Característica) Reducida', 'grimorio-mas': 'Habilidades Mejoradas', 'grimorio-menos': 'Habilidades Mermadas', 'medalla-mas': 'Confianza Mejorada', medalla: 'Reputación como confianza',
  'espadas-mas': 'Ataque Mejorado', 'espadas-menos': 'Ataque Reducido; Mal combatiente', 'hacha-mas': 'Daño Mejorado', 'hacha-menos': 'Daño Reducido', 'escudo-mas': 'Defensa Mejorada; Resistencia a (Forma)', 'escudo-menos': 'Defensa Reducida',
  'rayo-mas': 'Iniciativa Mejorada', 'rayo-menos': 'Iniciativa Reducida', 'coraza-mas': 'Aguante Mejorado', 'coraza-menos': 'Aguante Reducido; Supernaturally Fragile', 'pulso-mas': 'Fatiga Mejorada; Sin Fatiga', 'pulso-menos': 'Fatiga Reducida',
  paloma: 'Aire Apacible', meditacion: 'Meditación Mágica', voz: 'El Don de la Palabra; Lenguaje feérico', mudo: 'Habla Limitada', manco: 'Gestos Limitados', ancla: 'Movimiento Reducido', sinaura: 'Tendencia a la Aclimatación',
  plato: 'Vulnerable a las Carencias; Susceptible a la carencia', hierbas: 'Vulnerable a (sustancia)', medialuna: 'Vulnerable to Folk Tradition (Islamic)', vidente: 'Visión feérica',
  // entre los humanos
  capucha: 'Infiltrador', mascara: 'Pasar por humano; Maña en simulación', pergamino: 'Cuentos folclóricos positivos', ira: 'Reacción negativa', duda: 'Incognoscente', bola: 'Ligeramente cognoscente', mente: 'Altamente cognoscente; Altamente cognoscentes',
  herradura: 'Protección tradicional', prohibido: 'Protección suprema', triste: 'El papel requiere sufrimiento', cuna: 'Recién nacido', birrete: 'Instructor feérico', libro: 'Entrenador feérico', lupa: 'Observador', familia: 'Pretencioso', isla: 'Distante'
};
const porNombre = T => { const m = new Map(); Object.keys(T).forEach(t => T[t].split(';').forEach(n => m.set(norm(n.trim()), t))); return m; };
const DE_SER = porNombre(SERES);
// as a creature's sheet writes them, which is not always the name of the list: «Fuerza Mejorada», «Resistencia a Ignem», «Poder feérico mayor»… (without accents)
const CAR = '(inteligencia|astucia|percepcion|fuerza|vitalidad|presencia|comunicacion|destreza|rapidez|caracteristicas?)';
const PARECIDO = [[CAR + ' (mejorad|incrementad|notable|excelente)', 'brazo-mas'], [CAR + ' (reducid|mediocre|pobre)', 'brazo-menos'], ['^resistencia a |^defensa mejorad', 'escudo-mas'], ['^inmune? ', 'escudo'], ['^vulnerable a (la|las) (privacion|carencia)', 'plato'], ['^vulnerable ', 'hierbas'],
  ['^(lugar|tiempo) de poder', 'luna'], ['poder.*(aumentado|mejorado|incrementado)', 'don-mas'], ['poder.*mayor', 'estallido'], ['poder personal', 'aura'], ['poder ritual', 'circulo'], ['poder.*restringido', 'candado'], ['poder.*menor', 'varita'], ['^materia libre', 'gema'], ['^sabiduria del? ', 'mapa'],
  ['^(muy|altamente) (consciente|cognoscente)', 'mente'], ['^ligeramente', 'bola'], ['^(inconsciente|incognoscente)', 'duda'], ['papel exige', 'triste'], ['^(aspecto|apariencia) monstruos|^monstruosidad', 'monstruo'], ['^(forma )?human', 'persona'], ['^mal[ao]? combatiente', 'espadas-menos'], ['^pretencios', 'familia'], ['^carne de glamour', 'fantasma'],
  ['^vis extern|^maestria del? vis', 'vis'], ['^incansable', 'pulso'], ['^pelaje|^escamas', 'escamas'], ['^(astas|cuernos)', 'cuernos'], ['^(nadador|largo aliento)', 'pez'], ['^escurridiz', 'anguila'], ['^venenos', 'serpiente'], ['^presa', 'pulpo'], ['^depredador', 'arana'], ['^(trepador|escalador)', 'lagarto'], ['^robust', 'montana'],
  ['^ruidos', 'gallo'], ['^don del habla', 'voz'], ['^movimiento', 'ancla'], ['^ferocidad', 'leon'], ['^proteccion tradicional', 'herradura'], ['animal|^bestia', 'unicornio'], ['^servidor|^siervo|^anclad', 'cadenas'], ['^oido', 'oreja'], ['^demon', 'demonio'],
  ['^ataque mejor', 'espadas-mas'], ['^dano mejor', 'hacha-mas'], ['^iniciativa mejor', 'rayo-mas'], ['^cruel|^iracund', 'ira'], ['^soberbi|^orgullos|^senora? ', 'corona'], ['^codicios', 'monedas'], ['^lujuria', 'venus'], ['^festin de las hadas', 'copa'], ['^festin', 'calavera'], ['^instinto', 'brujula'], ['^parma', 'escudo-menos'],
  ['^(la )?voz |^chismos', 'voz'], ['^voluntad debil|^miedo', 'triste'], ['confianza|^seguro de', 'medalla'], ['cabala|^cabalista', 'estrella6'], ['^erudit|^educa', 'libro'], ['^buena maestra', 'birrete'], ['^mana (con|en)|^virtud esencial|^aprender', 'laurel'], ['^complexion', 'enano'], ['vista|^segunda vision', 'ojo'], ['^fantas?ma', 'fantasma'],
  ['^infiltrad', 'capucha'], ['^cuentos', 'pergamino'], ['^pasa por', 'mascara'], ['^aspecto natural', 'persona'], ['recuperacion exige', 'gota'], ['^proteccion soberana', 'prohibido'], ['^lazos|^criado', 'familia'], ['^dependiente|^obligado', 'cadenas'], ['^piados', 'rezo'], ['^inofensiv', 'paloma'], ['^resistente|^inmunidad', 'escudo'],
  ['purificador', 'venda'], ['bruja', 'caldero'], ['vis$', 'vis'], ['consciente', 'mente'], ['^blanda', 'corazon'], ['^amistad|^aliad|^devot', 'manos'], ['^red de reg', 'regio'], ['^enorme', 'gigante'], ['^feerico humanoide', 'persona']].map(([r, t]) => [new RegExp(r), t]);
const parecido = n => (PARECIDO.find(([r]) => r.test(n)) || [])[1];
const pinta = (t, malo) => h('img', { class: 'img-mini img-vt img-vd' + (malo ? ' tr' : ''), src: 'img/' + (EN_VT.has(t) ? 'vt/' : 'vd/') + t + '.svg', alt: '', loading: 'lazy', decoding: 'async' });
/* la de un animal o un ser: x, clase y otro como en imgVd; clase también 'cualidad' o 'inferioridad'; e, su ficha del compendio de personajes, si la tiene */
function imgSer(x, clase, otro, e) {
  const malo = /^(defecto|inferioridad)$/i.test(clase || ''), n = norm((x && x.n) || ''), t = DE_SER.get(n);
  if (t) return pinta(t, malo);
  // «Virtud Menor: Duro»: the one it gives
  const da = /^(?:virtud|defecto) (?:mayor|menor)\s*[:[]\s*(.+?)\]?$/i.exec((x && x.n) || '');
  if (da) return imgSer({ n: da[1] }, malo ? 'defecto' : 'virtud', malo ? 'maldicion' : 'laurel', vdEntry({ n: da[1] }, malo ? 'defecto' : 'virtud'));
  const q = !e && !vdEntry(x || {}, malo ? 'defecto' : 'virtud') && parecido(n);
  return q ? pinta(q, malo) : imgVd(e || x, malo ? 'defecto' : 'virtud', otro);
}

export { imgSer, imgVd };
