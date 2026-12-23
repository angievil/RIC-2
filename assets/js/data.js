/* ==========================================================================
   RIC · Configuración y datos
   Todo lo editable del modelo (precios, niveles, convocatoria, criterios del
   Índice RIC) vive aquí. Los perfiles son DATOS DE EJEMPLO: reemplazar por la
   base real de consultores al conectar el backend.
   ========================================================================== */
window.RIC = {
  /* Enlaces externos de Goberna (completar con las URLs reales) */
  links: {
    sitio: '#',
    escuela: '#',
    libreria: '#',
    publicaciones: '#',
    contacto: '#'
  },

  /* Convocatoria vigente: las postulaciones se evalúan por cohortes */
  cohort: {
    name: 'Cohorte I · 2027',
    closes: '2027-01-31',
    decision: '2027-02-20',
    starts: '2027-03-01',
    seats: 40
  },

  /* Spot de la portada: pegue la URL de un .mp4 en `video` para reproducirlo en la página */
  spot: {
    id: 'mecheverria',
    video: '',
    quote: 'Ser parte de la Red Internacional de Consultores me ha permitido conectar con colegas, con clientes y con una comunidad que ha potenciado mi trabajo profesional como consultor. Los invito a postular y conectar con todos.'
  },

  /* Próximo encuentro (segunda lámina de la portada) */
  event: {
    kicker: 'Próximo encuentro de consultores · México',
    title: 'II Foro de Estado Goberna México 2027',
    theme: 'Poder, Inteligencia y Gobernanza',
    date: '20 de febrero de 2027',
    time: '14:00 hrs',
    place: 'Ciudad de México',
    image: 'assets/img/foro-mexico-2027.jpg',
    link: '#'
  },
  /* Derecho de postulación: pago único, no reembolsable */
  fees: {
    externo: {
      label: 'Consultor externo',
      price: 50,
      desc: 'Profesionales en ejercicio de la consultoría política, la comunicación estratégica o la gestión pública.'
    },
    estudiante: {
      label: 'Estudiante',
      price: 30,
      desc: 'Estudiantes universitarios o de la Escuela de Gobierno Goberna, con constancia de matrícula vigente.'
    }
  },

  /* Planes oficiales de membresía (precio ANUAL en USD): RIC Profesional, RIC Internacional, RIC Premium y Círculo Goberna. */
  tiers: [
    {
      id: 'profesional', name: 'RIC Profesional', short: 'Profesional', kicker: 'Visibilidad',
      price: 99, quota: 2, books: 10, top: [0, 1, 2],
      desc: 'Tu perfil en la Red, recomendado por GOBERNA, con columna propia y acceso a proyectos.',
      features: [
        'Perfil profesional y recomendación de Goberna.',
        'Columnista Goberna: publica tus propios artículos.',
        'Acceso a bolsa de trabajo y proyectos.',
        '10% de descuento en libros físicos.*'
      ]
    },
    {
      id: 'internacional', name: 'RIC Internacional', short: 'Internacional', kicker: 'Presencia',
      price: 299, quota: 2, books: 15, featured: true, top: [0, 1, 3],
      desc: 'Primera fila en los eventos internacionales de GOBERNA, con carné digital personalizado.',
      features: [
        'Todo el plan Profesional, más:',
        'Acceso VIP a eventos internacionales públicos de Goberna.',
        'Ubicación preferente en la zona delantera.',
        'Carné digital personalizado.',
        '15% de descuento en libros físicos.*'
      ]
    },
    {
      id: 'premium', name: 'RIC Premium', short: 'Premium', kicker: 'Formación',
      price: 599, quota: 2, books: 20, top: [0, 1, 2],
      desc: 'Todos los cursos online de GOBERNA durante un año, con certificado y carné digital dorado.',
      features: [
        'Todo el plan Internacional, más:',
        'Todos los cursos online y grabados durante un año.',
        'Certificados al aprobar cada curso.',
        'Carné digital dorado.',
        '20% de descuento y un libro físico de regalo al año.*'
      ]
    },
    {
      id: 'circulo', name: 'Círculo Goberna', short: 'Círculo Goberna', kicker: 'Círculo selecto',
      price: 999, quota: 2, books: 25, top: [0, 1, 2],
      desc: 'El club selecto de empresarios y políticos latinoamericanos, con encuentro privado anual.',
      features: [
        'Todo el plan Premium, más:',
        'Club selecto de empresarios y políticos latinoamericanos.',
        'Encuentro privado anual en Miami o Europa.',
        'Negocios, inteligencia estratégica y proyectos de desarrollo.',
        'Carné exclusivo, pin y medalla de miembro.',
        '25% de descuento y dos libros físicos al año, uno autografiado.*',
        'Creación de página web del perfil profesional.'
      ]
    }
  ],

  /* Nota al pie de los asteriscos de los planes */
  plansNote: '* Condiciones del descuento en libros por definir.',

  /* Lo que incluyen todos los planes */
  allPlans: [
    'Planes anuales',
    'Firma del código de ética al afiliarte'
  ],

  /* Tabla comparativa: [concepto, profesional, internacional, premium, círculo]; true = incluido, false = no, texto = detalle */
  compare: [
    ['Perfil profesional y recomendación de Goberna', true, true, true, true],
    ['Medallas de especialidad en el perfil', true, true, true, true],
    ['Columnista Goberna: publica tus propios artículos', true, true, true, true],
    ['Acceso a bolsa de trabajo y proyectos', true, true, true, true],
    ['Descuento en libros físicos*', '10%', '15%', '20%', '25%'],
    ['Libros físicos de regalo al año*', false, false, '1 libro', '2 libros (1 autografiado)'],
    ['Acceso VIP a eventos internacionales públicos de Goberna', false, true, true, true],
    ['Ubicación preferente en la zona delantera', false, true, true, true],
    ['Carné digital', false, 'Personalizado', 'Dorado', 'Exclusivo, con pin y medalla'],
    ['Todos los cursos online y grabados durante un año', false, false, true, true],
    ['Certificados al aprobar cada curso', false, false, true, true],
    ['Club selecto de empresarios y políticos latinoamericanos', false, false, false, true],
    ['Encuentro privado anual en Miami o Europa', false, false, false, true],
    ['Negocios, inteligencia estratégica y proyectos de desarrollo', false, false, false, true],
    ['Creación de página web del perfil profesional', false, false, false, true]
  ],

  /* Código de ética del Consultor: los tres compromisos que se firman al afiliarse */
  ethics: [
    { id: 'confidencialidad', icon: 'lock', name: 'Confidencialidad', short: 'Lo que el cliente te confía queda entre ustedes.', text: 'El código de ética del Consultor exige el secreto de confidencia del Consultor – Candidato por encima de cualquier circunstancia social, legal o comercial.' },
    { id: 'etica', icon: 'seal', name: 'Ética', short: 'Nunca usas información de un cliente en su contra.', text: 'Un Consultor político profesional no usa información privilegiada para dañar o perjudicar a un cliente.' },
    { id: 'exclusividad', icon: 'users', name: 'Exclusividad', short: 'No asesoras a dos candidatos que compiten entre sí.', text: 'Un Consultor político profesional no asesora a dos candidatos competidores.' }
  ],

  /* Áreas de especialización. Cada una es una medalla en el perfil del consultor. */
  areas: [
    { id: 'electoral', icon: 'ballot', name: 'Estrategia Política Electoral', tag: 'Diseña y dirige campañas para ganar elecciones.', desc: 'Diseño y dirección de campañas, investigación del electorado, mensaje y despliegue territorial.' },
    { id: 'parlamentaria', icon: 'capitol', name: 'Estrategia Política Parlamentaria', tag: 'Asesora bancadas y agendas en el Congreso.', desc: 'Gestión legislativa, construcción de mayorías y agenda parlamentaria.' },
    { id: 'tecnopolitica', icon: 'chip', name: 'Tecnopolítica', tag: 'Usa datos, IA y redes para la acción política.', desc: 'Datos, plataformas digitales, inteligencia artificial y movilización en red.' },
    { id: 'gubernamental', icon: 'landmark', name: 'Estrategia Política Gubernamental', tag: 'Ayuda a gobernar y a comunicar la gestión.', desc: 'Gobernabilidad, comunicación de gobierno y gestión de crisis.' },
    { id: 'inteligencia', icon: 'eye', name: 'Inteligencia y Contrainteligencia', tag: 'Anticipa riesgos y protege la información.', desc: 'Análisis de riesgo, construcción de escenarios y protección de la información estratégica.' },
    { id: 'oratoria', icon: 'mic', name: 'Oratoria Política', tag: 'Prepara discursos, debates y voceros.', desc: 'Discurso, debate, media training y presencia pública.' },
    { id: 'psicosociales', icon: 'radar', name: 'Operaciones Psicológicas y Psicosociales', tag: 'Trabaja la opinión pública y la narrativa.', desc: 'Investigación de opinión, narrativa y comportamiento social aplicados a la comunicación estratégica.' }
  ],

  /* Bolsa de trabajo: encargos de ejemplo. Reemplazar por las solicitudes reales que reciba Goberna. */
  jobs: [
    { id: 'j1', title: 'Dirección de campaña para alcaldía', who: 'Candidatura municipal', country: 'Colombia', area: 'electoral', term: 'Contrato por campaña · 8 meses', days: 2 },
    { id: 'j2', title: 'Asesoría legislativa para una bancada', who: 'Grupo parlamentario', country: 'Perú', area: 'parlamentaria', term: 'Asesoría mensual · 12 meses', days: 4 },
    { id: 'j3', title: 'Analista de escucha social y datos', who: 'Partido político', country: 'México', area: 'tecnopolitica', term: 'Contrato por proyecto · 4 meses', days: 6 },
    { id: 'j4', title: 'Comunicación de gobierno y gestión de crisis', who: 'Gobierno regional', country: 'Ecuador', area: 'gubernamental', term: 'Consultoría · 6 meses', days: 9 },
    { id: 'j5', title: 'Entrenamiento de voceros y preparación de debates', who: 'Candidatura a gobernación', country: 'Argentina', area: 'oratoria', term: 'Sesiones por evento', days: 11 }
  ],

  /* Índice RIC: rúbrica de admisión (100 puntos) */
  index: [
    { id: 'formacion', label: 'Formación académica', max: 20, desc: 'Grados, especializaciones y certificaciones afines a la consultoría política.' },
    { id: 'trayectoria', label: 'Trayectoria profesional', max: 25, desc: 'Años de ejercicio, cargos y responsabilidad sobre equipos.' },
    { id: 'campanas', label: 'Campañas documentadas', max: 30, desc: 'Número, escala y rol en campañas, con evidencia verificable.' },
    { id: 'referencias', label: 'Referencias verificadas', max: 15, desc: 'Contacto con clientes o superiores que respaldan la trayectoria.' },
    { id: 'produccion', label: 'Producción intelectual', max: 10, desc: 'Publicaciones, docencia, ponencias y aportes al campo.' }
  ],
  threshold: 70,

  /* Países (lon/lat para el mapa de la red) */
  countries: {
    'México': [-102, 23.6], 'Guatemala': [-90.5, 15.5], 'El Salvador': [-88.9, 13.7], 'Honduras': [-86.6, 14.8],
    'Nicaragua': [-85.2, 12.9], 'Costa Rica': [-84, 9.9], 'Panamá': [-80, 8.5], 'República Dominicana': [-70.2, 18.7],
    'Puerto Rico': [-66.5, 18.2], 'Colombia': [-74.3, 4.6], 'Venezuela': [-66.6, 7.1], 'Ecuador': [-78.2, -1.8],
    'Perú': [-75, -9.2], 'Bolivia': [-64.7, -16.3], 'Brasil': [-51.9, -14.2], 'Paraguay': [-58.4, -23.4],
    'Chile': [-71, -33.5], 'Argentina': [-64, -34.6], 'Uruguay': [-56, -32.8], 'España': [-3.7, 40.4],
    'Estados Unidos': [-95, 37]
  },
  labelSide: { 'Argentina': 'b', 'España': 'l', 'Guatemala': 'l', 'Costa Rica': 'l', 'Ecuador': 'l', 'Chile': 'l', 'México': 'l', 'El Salvador': 'l', 'Perú': 'l' },

  /* ---------------- Perfiles de ejemplo ---------------- */
  consultants: [
    {
      id: 'vquintana', photo: 'assets/img/consultores/vquintana.jpg', code: '21GOV00148', name: 'Valeria Quintana Ross', country: 'México', city: 'Ciudad de México', nat: 'Mexicana',
      level: 'premium', title: 'Estratega electoral y de gobierno', since: 2021, areas: ['electoral', 'gubernamental'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Dirección de campaña', 'Investigación cualitativa', 'Gestión de crisis', 'Construcción de mensaje'],
      bio: 'Quince años diseñando estrategias electorales y de gobierno en México y Centroamérica. Ha dirigido equipos de campaña en elecciones estatales y municipales, y asesora a gabinetes en comunicación de gobierno y gestión de crisis.',
      edu: [['Maestría en Comunicación Política', 'Universidad Complutense de Madrid', 2012], ['Licenciatura en Ciencia Política', 'UNAM', 2009]],
      exp: [['Socia directora', 'Quintana & Asociados', '2017 – hoy'], ['Coordinadora de estrategia', 'Gobierno estatal', '2013 – 2017']],
      camp: [['Gubernatura', 'Elección estatal', 'México', 2024, 'Estratega jefa', 'win'], ['Alcaldía', 'Elección municipal', 'México', 2021, 'Directora de campaña', 'win'], ['Diputación federal', 'Elección legislativa', 'México', 2018, 'Asesora de mensaje', 'lose']],
      pubs: [['La campaña permanente: gobernar en modo electoral', '2026-11-18', 'gubernamental'], ['Encuestas y voto oculto en contextos polarizados', '2026-10-07', 'electoral']]
    },
    {
      id: 'mecheverria', photo: 'assets/img/consultores/mecheverria.jpg', code: '20GOV00093', name: 'Martín Echeverría Salas', country: 'Argentina', city: 'Buenos Aires', nat: 'Argentina',
      level: 'circulo', title: 'Consultor en tecnopolítica y analítica electoral', since: 2020, areas: ['tecnopolitica', 'electoral'],
      langs: ['Español', 'Inglés (avanzado)', 'Portugués'], skills: ['Analítica electoral', 'Microsegmentación', 'IA aplicada', 'Escucha social'],
      bio: 'Especialista en datos aplicados a la competencia electoral. Ha construido modelos de segmentación y tableros de seguimiento para campañas nacionales y provinciales en el Cono Sur.',
      edu: [['Doctorado en Ciencia Política', 'Universidad de Buenos Aires', 2015], ['Maestría en Ciencia de Datos', 'Universidad de San Andrés', 2011]],
      exp: [['Director', 'Laboratorio de Tecnopolítica', '2018 – hoy'], ['Analista senior', 'Consultora de opinión pública', '2011 – 2018']],
      camp: [['Gobernación provincial', 'Elección provincial', 'Argentina', 2023, 'Director de datos', 'win'], ['Senado nacional', 'Elección legislativa', 'Argentina', 2021, 'Analista jefe', 'win'], ['Intendencia', 'Elección municipal', 'Uruguay', 2020, 'Asesor digital', 'lose']],
      pubs: [['Modelos de lenguaje y campañas: lo que sí funciona', '2026-12-02', 'tecnopolitica'], ['El fin del segmento demográfico', '2026-09-15', 'tecnopolitica']]
    },
    {
      id: 'lparedes', photo: 'assets/img/consultores/lparedes.jpg', code: '20GOV00117', name: 'Lucía Paredes Villanueva', country: 'Perú', city: 'Lima', nat: 'Peruana',
      level: 'premium', title: 'Asesora parlamentaria y de oratoria', since: 2020, areas: ['parlamentaria', 'oratoria'],
      langs: ['Español', 'Inglés (intermedio)'], skills: ['Técnica legislativa', 'Negociación', 'Media training', 'Discurso'],
      bio: 'Asesora de bancadas y comisiones en el Congreso peruano durante tres legislaturas. Forma a voceros y candidatos en discurso, debate y negociación política.',
      edu: [['Maestría en Ciencia Política y Gobierno', 'Pontificia Universidad Católica del Perú', 2013], ['Abogada', 'Universidad de Lima', 2009]],
      exp: [['Asesora principal', 'Comisión de Constitución', '2019 – hoy'], ['Coordinadora legislativa', 'Bancada parlamentaria', '2014 – 2019']],
      camp: [['Congreso de la República', 'Elección legislativa', 'Perú', 2021, 'Coordinadora de debate', 'win'], ['Alcaldía provincial', 'Elección municipal', 'Perú', 2022, 'Entrenadora de vocería', 'win']],
      pubs: [['Construir mayorías en un congreso fragmentado', '2026-11-25', 'parlamentaria']]
    },
    {
      id: 'acifuentes', photo: 'assets/img/consultores/acifuentes.jpg', code: '22GOV00231', name: 'Andrés Cifuentes Mora', country: 'Colombia', city: 'Bogotá', nat: 'Colombiana',
      level: 'internacional', title: 'Estratega de comunicación de gobierno', since: 2022, areas: ['gubernamental', 'psicosociales'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Comunicación de gobierno', 'Narrativa', 'Gestión de crisis', 'Vocería'],
      bio: 'Diseña estrategias de comunicación para gobiernos locales y entidades públicas, con foco en legitimidad, rendición de cuentas y gestión de crisis.',
      edu: [['Maestría en Gobierno y Políticas Públicas', 'Universidad de los Andes', 2014]],
      exp: [['Consultor independiente', 'Gobiernos locales', '2019 – hoy'], ['Jefe de comunicaciones', 'Alcaldía distrital', '2015 – 2019']],
      camp: [['Alcaldía', 'Elección municipal', 'Colombia', 2023, 'Estratega de comunicación', 'win'], ['Gobernación', 'Elección departamental', 'Colombia', 2019, 'Asesor de mensaje', 'win'], ['Concejo municipal', 'Elección local', 'Colombia', 2019, 'Coordinador digital', 'lose']],
      pubs: [['Comunicar la obra pública sin propaganda', '2026-12-09', 'gubernamental']]
    },
    {
      id: 'gmontenegro', code: '22GOV00254', name: 'Gabriela Montenegro Ruiz', country: 'Guatemala', city: 'Ciudad de Guatemala', nat: 'Guatemalteca',
      level: 'internacional', title: 'Consultora en oratoria y media training', since: 2022, areas: ['oratoria', 'electoral'],
      langs: ['Español', 'Inglés (intermedio)'], skills: ['Media training', 'Preparación de debates', 'Discurso', 'Imagen pública'],
      bio: 'Periodista de formación y entrenadora de candidatos y funcionarios. Ha preparado debates presidenciales y municipales en Centroamérica.',
      edu: [['Licenciatura en Ciencias de la Comunicación', 'Universidad de San Carlos de Guatemala', 2010], ['Diplomado en Estrategia Política', 'Escuela de Gobierno Goberna', 2021]],
      exp: [['Directora', 'Estudio de vocería', '2018 – hoy'], ['Presentadora y editora', 'Noticiero nacional', '2010 – 2018']],
      camp: [['Presidencia', 'Elección general', 'Guatemala', 2023, 'Preparación de debate', 'lose'], ['Alcaldía', 'Elección municipal', 'Guatemala', 2023, 'Entrenadora de candidato', 'win'], ['Diputación', 'Elección legislativa', 'Honduras', 2021, 'Media training', 'win']],
      pubs: [['Los primeros 90 segundos de un debate', '2026-10-28', 'oratoria']]
    },
    {
      id: 'ralvear', photo: 'assets/img/consultores/ralvear.jpg', code: '22GOV00262', name: 'Rodrigo Alvear Benítez', country: 'Ecuador', city: 'Quito', nat: 'Ecuatoriana',
      level: 'internacional', title: 'Analista de inteligencia estratégica', since: 2022, areas: ['inteligencia', 'gubernamental'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Análisis de riesgo político', 'Escenarios', 'Mapeo de actores', 'Seguridad de la información'],
      bio: 'Analista de riesgo político y escenarios para gobiernos subnacionales y organizaciones. Diseña sistemas de alerta temprana y protocolos de protección de información.',
      edu: [['Maestría en Relaciones Internacionales', 'FLACSO Ecuador', 2013], ['Especialización en Inteligencia Estratégica', 'Instituto de Altos Estudios Nacionales', 2016]],
      exp: [['Director de análisis', 'Consultora de riesgo', '2017 – hoy'], ['Analista', 'Secretaría de planificación', '2012 – 2017']],
      camp: [['Prefectura', 'Elección provincial', 'Ecuador', 2023, 'Análisis de escenarios', 'win'], ['Asamblea Nacional', 'Elección legislativa', 'Ecuador', 2021, 'Mapa de riesgos', 'win']],
      pubs: [['Alerta temprana para gobiernos locales', '2026-11-04', 'inteligencia']]
    },
    {
      id: 'cibarra', code: '23GOV00305', name: 'Carolina Ibarra Fuentes', country: 'Chile', city: 'Santiago', nat: 'Chilena',
      level: 'internacional', title: 'Investigadora de opinión pública', since: 2023, areas: ['psicosociales', 'electoral'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Grupos focales', 'Encuestas', 'Análisis de discurso', 'Segmentación psicográfica'],
      bio: 'Socióloga especializada en investigación cualitativa y cuantitativa para campañas y gobiernos. Ha dirigido más de 300 grupos focales en Chile, Perú y Bolivia.',
      edu: [['Magíster en Sociología', 'Universidad de Chile', 2012]],
      exp: [['Directora de estudios', 'Instituto de opinión', '2016 – hoy']],
      camp: [['Plebiscito nacional', 'Consulta', 'Chile', 2022, 'Directora de investigación', 'win'], ['Alcaldía', 'Elección municipal', 'Chile', 2024, 'Investigación cualitativa', 'win'], ['Gobernación regional', 'Elección regional', 'Chile', 2021, 'Encuestas', 'lose']],
      pubs: [['Lo que los grupos focales no dicen', '2026-12-12', 'psicosociales']]
    },
    {
      id: 'dsantamaria', photo: 'assets/img/consultores/dsantamaria.jpg', code: '23GOV00318', name: 'Diego Santamaría Peña', country: 'República Dominicana', city: 'Santo Domingo', nat: 'Dominicana',
      level: 'internacional', title: 'Director de campañas territoriales', since: 2023, areas: ['electoral'],
      langs: ['Español', 'Inglés (intermedio)'], skills: ['Organización territorial', 'Día D', 'Movilización', 'Gestión de voluntarios'],
      bio: 'Organizador territorial con experiencia en estructuras de movilización, defensa del voto y operación del día de la elección.',
      edu: [['Maestría en Gerencia Pública', 'Pontificia Universidad Católica Madre y Maestra', 2015]],
      exp: [['Director de operaciones', 'Partido político', '2016 – hoy']],
      camp: [['Presidencia', 'Elección general', 'República Dominicana', 2024, 'Director territorial', 'win'], ['Senaduría', 'Elección legislativa', 'República Dominicana', 2020, 'Coordinador de Día D', 'win']],
      pubs: [['El Día D se gana seis meses antes', '2026-09-30', 'electoral']]
    },
    {
      id: 'nferrer', code: '23GOV00327', name: 'Natalia Ferrer Domínguez', country: 'España', city: 'Madrid', nat: 'Española',
      level: 'internacional', title: 'Consultora en comunicación política digital', since: 2023, areas: ['tecnopolitica', 'oratoria'],
      langs: ['Español', 'Inglés (nativo)', 'Francés'], skills: ['Estrategia digital', 'Contenido audiovisual', 'Comunidad', 'Publicidad programática'],
      bio: 'Dirige estrategias digitales para candidaturas en España y América Latina. Docente invitada en programas de comunicación política.',
      edu: [['Máster en Comunicación Política e Institucional', 'Universidad Carlos III de Madrid', 2014]],
      exp: [['Directora digital', 'Agencia de comunicación', '2018 – hoy']],
      camp: [['Elecciones autonómicas', 'Elección regional', 'España', 2023, 'Directora digital', 'win'], ['Alcaldía', 'Elección municipal', 'Colombia', 2023, 'Asesora digital', 'win']],
      pubs: [['Vídeo vertical y política: guía mínima', '2026-11-11', 'tecnopolitica']]
    },
    {
      id: 'srivas', code: '24GOV00402', name: 'Sebastián Rivas Ocampo', country: 'Bolivia', city: 'La Paz', nat: 'Boliviana',
      level: 'profesional', title: 'Consultor en estrategia electoral', since: 2024, areas: ['electoral'],
      langs: ['Español'], skills: ['Planificación de campaña', 'Investigación', 'Mensaje'],
      bio: 'Consultor en estrategia electoral para candidaturas municipales y departamentales en Bolivia.',
      edu: [['Licenciatura en Ciencias Políticas', 'Universidad Mayor de San Andrés', 2016], ['Diplomado en Marketing Político', 'Escuela de Gobierno Goberna', 2023]],
      exp: [['Consultor', 'Independiente', '2019 – hoy']],
      camp: [['Alcaldía', 'Elección subnacional', 'Bolivia', 2021, 'Estratega', 'win'], ['Gobernación', 'Elección subnacional', 'Bolivia', 2021, 'Asesor de mensaje', 'lose']],
      pubs: [['Campañas municipales con presupuesto mínimo', '2026-12-05', 'electoral']]
    },
    {
      id: 'mcastellanos', code: '24GOV00415', name: 'Mariana Castellanos Ugarte', country: 'Costa Rica', city: 'San José', nat: 'Costarricense',
      level: 'profesional', title: 'Asesora legislativa', since: 2024, areas: ['parlamentaria'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Técnica legislativa', 'Seguimiento de agenda', 'Relaciones institucionales'],
      bio: 'Asesora legislativa con experiencia en comisiones de hacienda y asuntos sociales de la Asamblea Legislativa.',
      edu: [['Maestría en Administración Pública', 'Universidad de Costa Rica', 2017]],
      exp: [['Asesora', 'Asamblea Legislativa', '2018 – hoy']],
      camp: [['Asamblea Legislativa', 'Elección legislativa', 'Costa Rica', 2022, 'Coordinadora de programa', 'win']],
      pubs: [['Cómo leer un presupuesto público en 30 minutos', '2026-10-21', 'parlamentaria']]
    },
    {
      id: 'tvillalba', code: '24GOV00433', name: 'Tomás Villalba Insfrán', country: 'Paraguay', city: 'Asunción', nat: 'Paraguaya',
      level: 'profesional', title: 'Consultor en gestión de crisis', since: 2024, areas: ['gubernamental', 'inteligencia'],
      langs: ['Español', 'Guaraní', 'Inglés (intermedio)'], skills: ['Gestión de crisis', 'Vocería', 'Monitoreo de medios'],
      bio: 'Gestiona crisis reputacionales e institucionales para gobiernos locales y organizaciones políticas.',
      edu: [['Licenciatura en Comunicación', 'Universidad Católica Nuestra Señora de la Asunción', 2014]],
      exp: [['Director', 'Consultora de crisis', '2020 – hoy']],
      camp: [['Intendencia', 'Elección municipal', 'Paraguay', 2021, 'Gestión de crisis', 'win']],
      pubs: [['Las primeras seis horas de una crisis', '2026-11-19', 'gubernamental']]
    },
    {
      id: 'facosta', code: '25GOV00508', name: 'Fernanda Acosta Lemos', country: 'Uruguay', city: 'Montevideo', nat: 'Uruguaya',
      level: 'profesional', title: 'Estratega digital', since: 2025, areas: ['tecnopolitica'],
      langs: ['Español', 'Portugués', 'Inglés (avanzado)'], skills: ['Pauta digital', 'Analítica', 'Contenido'],
      bio: 'Estratega digital para campañas departamentales y organizaciones de la sociedad civil.',
      edu: [['Licenciatura en Comunicación', 'Universidad de la República', 2018]],
      exp: [['Estratega digital', 'Agencia', '2019 – hoy']],
      camp: [['Intendencia departamental', 'Elección departamental', 'Uruguay', 2025, 'Estratega digital', 'win']],
      pubs: [['Medir lo que importa en redes', '2026-12-16', 'tecnopolitica']]
    },
    {
      id: 'jhurtado', code: '25GOV00519', name: 'Javier Hurtado Quispe', country: 'Perú', city: 'Cusco', nat: 'Peruana',
      level: 'profesional', title: 'Consultor en campañas regionales y locales', since: 2025, areas: ['electoral', 'gubernamental'],
      langs: ['Español', 'Quechua'], skills: ['Territorio', 'Planificación', 'Comunicación intercultural'],
      bio: 'Abogado y consultor de campañas regionales en el sur andino, con énfasis en comunicación intercultural.',
      edu: [['Abogado', 'Universidad Nacional de San Antonio Abad del Cusco', 2015], ['Programa de Consultoría Política', 'Escuela de Gobierno Goberna', 2024]],
      exp: [['Consultor', 'Independiente', '2018 – hoy']],
      camp: [['Gobierno regional', 'Elección regional', 'Perú', 2022, 'Coordinador territorial', 'win'], ['Alcaldía distrital', 'Elección municipal', 'Perú', 2022, 'Estratega', 'lose']],
      pubs: [['Campañas en contextos interculturales', '2026-11-27', 'electoral']]
    },
    {
      id: 'psandoval', code: '25GOV00526', name: 'Paula Sandoval Mejía', country: 'Honduras', city: 'Tegucigalpa', nat: 'Hondureña',
      level: 'profesional', title: 'Especialista en comunicación de riesgo', since: 2025, areas: ['psicosociales', 'gubernamental'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Comunicación de riesgo', 'Investigación social', 'Campañas de bien público'],
      bio: 'Psicóloga social dedicada a la comunicación de riesgo y campañas de comportamiento para instituciones públicas.',
      edu: [['Maestría en Psicología Social', 'Universidad Nacional Autónoma de Honduras', 2016]],
      exp: [['Consultora', 'Organismos de cooperación', '2017 – hoy']],
      camp: [['Alcaldía', 'Elección municipal', 'Honduras', 2025, 'Investigación social', 'wip']],
      pubs: [['Miedo, confianza y comportamiento público', '2026-10-14', 'psicosociales']]
    },
    {
      id: 'rmontalvo', code: '25GOV00531', name: 'Ricardo Montalvo Arce', country: 'Panamá', city: 'Ciudad de Panamá', nat: 'Panameña',
      level: 'profesional', title: 'Consultor en oratoria y debate', since: 2025, areas: ['oratoria'],
      langs: ['Español', 'Inglés (avanzado)'], skills: ['Debate', 'Oratoria', 'Storytelling'],
      bio: 'Entrenador de debate y oratoria para candidatos, voceros y equipos parlamentarios.',
      edu: [['Licenciatura en Derecho y Ciencias Políticas', 'Universidad de Panamá', 2013]],
      exp: [['Director', 'Centro de oratoria', '2016 – hoy']],
      camp: [['Diputación', 'Elección legislativa', 'Panamá', 2024, 'Entrenador de debate', 'win']],
      pubs: [['Retórica para tiempos breves', '2026-12-10', 'oratoria']]
    },
    {
      id: 'emendoza', code: '26GOV00604', name: 'Elena Mendoza Ríos', country: 'Estados Unidos', city: 'Miami', nat: 'Venezolana',
      level: 'profesional', title: 'Estratega para el electorado hispano', since: 2026, areas: ['electoral', 'tecnopolitica'],
      langs: ['Español', 'Inglés (nativo)'], skills: ['Electorado hispano', 'Campañas bilingües', 'Pauta digital'],
      bio: 'Estratega bilingüe especializada en campañas dirigidas al electorado hispano en Estados Unidos.',
      edu: [['Maestría en Gestión Política', 'George Washington University', 2017]],
      exp: [['Consultora', 'Agencia bilingüe', '2018 – hoy']],
      camp: [['Concejo municipal', 'Elección local', 'Estados Unidos', 2024, 'Estratega hispana', 'win']],
      pubs: [['El voto hispano no es un bloque', '2026-11-06', 'electoral']]
    },
    {
      id: 'crestrepo', code: '26GOV00617', name: 'Camilo Restrepo Duarte', country: 'Colombia', city: 'Medellín', nat: 'Colombiana',
      level: 'profesional', title: 'Analista político', since: 2026, areas: ['inteligencia'],
      langs: ['Español', 'Inglés (intermedio)'], skills: ['Mapeo de actores', 'Análisis de coyuntura', 'Escenarios'],
      bio: 'Analista político ingresado a la Red por la vía de estudiantes de la Escuela de Gobierno Goberna.',
      edu: [['Politólogo', 'Universidad de Antioquia', 2024], ['Programa de Inteligencia Política', 'Escuela de Gobierno Goberna', 2025]],
      exp: [['Analista', 'Centro de pensamiento', '2024 – hoy']],
      camp: [],
      pubs: [['Mapas de actores: un método en cinco pasos', '2026-12-18', 'inteligencia']]
    }
  ],

  /* Postulaciones de ejemplo para el panel del Comité */
  sampleApplications: [
    {
      id: 'RIC-27-0412', createdAt: '2026-12-03', status: 'evaluacion', type: 'externo', fee: 50, payment: 'transferencia',
      nombre: 'Ignacio', apellidos: 'Bermúdez Lara', email: 'ignacio.bermudez@ejemplo.com', telefono: '+51 954 210 387',
      pais: 'Perú', ciudad: 'Arequipa', nacionalidad: 'Peruana', linkedin: 'https://www.linkedin.com/in/ejemplo-ibermudez', web: '',
      anios: '5 – 9', cargo: 'Consultor político independiente', organizacion: 'Independiente',
      areas: ['electoral', 'oratoria'], idiomas: 'Español (nativo), Inglés (intermedio)',
      resumen: 'Consultor con ocho años de experiencia en campañas regionales del sur del Perú. Ha dirigido estrategia y vocería en dos elecciones regionales y tres municipales, con énfasis en trabajo territorial, preparación de debates y manejo de prensa local.',
      motivacion: 'Busco validar mi trayectoria ante una red con estándares exigentes y acceder a una comunidad de colegas con quienes compartir método y oportunidades fuera del sur del país.',
      produccion: 'Columnista quincenal en un diario regional (2021 – 2024).\nTaller «Vocería para candidatos locales», Colegio de Periodistas de Arequipa (2023).',
      certificaciones: 'Diplomado en Comunicación Política · Escuela de Gobierno Goberna (2022)',
      formacion: [
        { grado: 'Maestría', titulo: 'Maestría en Gestión Pública', institucion: 'Universidad Nacional de San Agustín', anio: '2019' },
        { grado: 'Bachiller / Licenciatura', titulo: 'Ciencias de la Comunicación', institucion: 'Universidad Católica de Santa María', anio: '2014' }
      ],
      campanas: [
        { cliente: 'Gobierno Regional de Arequipa', tipo: 'Regional / Estatal / Provincial', pais: 'Perú', anio: '2022', rol: 'Estratega jefe', resultado: 'Ganada', evidencia: '' },
        { cliente: 'Alcaldía provincial de Islay', tipo: 'Municipal / Local', pais: 'Perú', anio: '2022', rol: 'Vocería y debate', resultado: 'Perdida', evidencia: '' },
        { cliente: 'Alcaldía distrital de Cayma', tipo: 'Municipal / Local', pais: 'Perú', anio: '2018', rol: 'Director de campaña', resultado: 'Ganada', evidencia: '' }
      ],
      referencias: [{ nombre: 'Rosa Elvira Quispe', cargo: 'Exalcaldesa distrital', contacto: 'rquispe@ejemplo.com' }, { nombre: 'Julio Meza Paredes', cargo: 'Gerente regional de comunicaciones', contacto: '+51 959 000 112' }],
      docs: { cv: { name: 'CV_Bermudez.pdf', size: 312000 }, titulos: [{ name: 'Titulo_maestria.pdf', size: 210000 }, { name: 'Diplomado_Goberna.pdf', size: 160000 }], foto: { name: 'foto_bermudez.jpg', size: 38051, src: 'assets/img/postulantes/ibermudez.jpg' } },
      scores: { formacion: 15, trayectoria: 18, campanas: 22, referencias: 11, produccion: 4 }
    },
    {
      id: 'RIC-27-0418', createdAt: '2026-12-09', status: 'recibida', type: 'estudiante', fee: 30,
      nombre: 'Daniela', apellidos: 'Ortiz Camacho', email: 'daniela.ortiz@ejemplo.com', telefono: '+593 900 000 000',
      pais: 'Ecuador', ciudad: 'Guayaquil', nacionalidad: 'Ecuatoriana', linkedin: '', anios: '2', cargo: 'Asistente de investigación', organizacion: 'Centro de estudios',
      areas: ['tecnopolitica'], idiomas: 'Español, Inglés (avanzado)',
      resumen: 'Estudiante de la Escuela de Gobierno Goberna con experiencia en análisis de redes y monitoreo digital para una campaña municipal.',
      formacion: [{ grado: 'Licenciatura', titulo: 'Ciencia Política', institucion: 'Universidad de Guayaquil', anio: '2025' }],
      campanas: [{ cliente: 'Concejalía', pais: 'Ecuador', anio: '2023', rol: 'Monitoreo digital', resultado: 'Ganada', evidencia: '' }],
      referencias: [{ nombre: 'Referencia 1', cargo: 'Docente', contacto: 'ref@ejemplo.com' }],
      docs: { cv: { name: 'CV_Ortiz.pdf', size: 198000 }, constancia: { name: 'Constancia_matricula.pdf', size: 90000 } },
      scores: null
    },
    {
      id: 'RIC-27-0421', createdAt: '2026-12-14', status: 'entrevista', type: 'externo', fee: 50, payment: 'tarjeta',
      nombre: 'Héctor', apellidos: 'Salgado Vives', email: 'hector.salgado@ejemplo.com', telefono: '+52 81 5540 2291',
      pais: 'México', ciudad: 'Monterrey', nacionalidad: 'Mexicana', linkedin: 'https://www.linkedin.com/in/ejemplo-hsalgado', web: 'https://www.ejemplo.com/hsalgado',
      anios: '10 – 14', cargo: 'Director de estrategia', organizacion: 'Norte Asuntos Públicos (ejemplo)',
      areas: ['electoral', 'gubernamental', 'psicosociales'], idiomas: 'Español (nativo), Inglés (avanzado)',
      resumen: 'Doce años en campañas estatales y municipales del norte de México. Dirige un equipo de investigación y estrategia de 15 personas que combina encuestas, grupos focales y analítica digital. Ha acompañado a dos administraciones estatales en comunicación de gobierno y manejo de crisis, y coordina la preparación de debates para candidaturas a gubernatura y alcaldía.',
      motivacion: 'La RIC reúne a los consultores que más respeto en la región. Quiero aportar la experiencia del norte de México, sumarme a mesas estratégicas con colegas de otros países y publicar con regularidad en una plataforma de prestigio.',
      produccion: 'Coautor de «Gobernar después de ganar: 40 lecciones de comunicación estatal» (2023).\nProfesor invitado de Opinión Pública, posgrado en Ciencia Política (2020 – hoy).\nPonente en tres cumbres iberoamericanas de comunicación política.',
      certificaciones: 'Programa de Alta Dirección en Comunicación de Gobierno · Escuela de Gobierno Goberna (2021)\nCertificación en Investigación Cualitativa y Grupos Focales (2019)',
      formacion: [
        { grado: 'Maestría', titulo: 'Maestría en Políticas Públicas', institucion: 'Tecnológico de Monterrey', anio: '2014' },
        { grado: 'Especialización / Diplomado', titulo: 'Diplomado en Opinión Pública y Encuestas', institucion: 'Universidad Autónoma de Nuevo León', anio: '2012' },
        { grado: 'Bachiller / Licenciatura', titulo: 'Licenciatura en Ciencia Política', institucion: 'Universidad de Monterrey', anio: '2010' }
      ],
      campanas: [
        { cliente: 'Gubernatura de Nuevo León', tipo: 'Regional / Estatal / Provincial', pais: 'México', anio: '2021', rol: 'Director de estrategia', resultado: 'Ganada', evidencia: 'https://www.ejemplo.com/resultados-2021' },
        { cliente: 'Alcaldía de Monterrey', tipo: 'Municipal / Local', pais: 'México', anio: '2024', rol: 'Estratega jefe', resultado: 'Ganada', evidencia: 'https://www.ejemplo.com/resultados-2024' },
        { cliente: 'Senaduría por Coahuila', tipo: 'Legislativa / Parlamentaria', pais: 'México', anio: '2018', rol: 'Investigación y encuestas', resultado: 'Perdida', evidencia: '' },
        { cliente: 'Diputación local, distrito 7', tipo: 'Legislativa / Parlamentaria', pais: 'México', anio: '2018', rol: 'Mensaje y discurso', resultado: 'Ganada', evidencia: '' }
      ],
      referencias: [{ nombre: 'Arturo Leal Garza', cargo: 'Exgobernador (referencia de ejemplo)', contacto: 'aleal@ejemplo.com' }, { nombre: 'Mónica Treviño Ríos', cargo: 'Directora de campaña 2024', contacto: '+52 81 0000 4471' }],
      docs: { cv: { name: 'CV_Salgado_2026.pdf', size: 402000 }, titulos: [{ name: 'Titulo_maestria_ITESM.pdf', size: 380000 }, { name: 'Diplomado_UANL.pdf', size: 214000 }, { name: 'Constancia_Goberna_PAD.pdf', size: 122000 }], foto: { name: 'foto_salgado.jpg', size: 26829, src: 'assets/img/postulantes/hsalgado.jpg' } },
      scores: { formacion: 16, trayectoria: 22, campanas: 26, referencias: 13, produccion: 6 }
    }
  ]
};

/* Todos los perfiles se vinculan a LinkedIn como Alumni Goberna.
   Los enlaces de ejemplo deben reemplazarse por el LinkedIn real de cada consultor. */
window.RIC.consultants.forEach(function (c) {
  c.alumni = true;
  if (!c.linkedin) c.linkedin = 'https://www.linkedin.com/in/ejemplo-' + c.id;
});

/* Datos de ejemplo para las pestañas del perfil: Galería de Ponencias, Certificados y Comentarios.
   Se generan a partir de las áreas de cada consultor; reemplazar por los datos reales al conectar el backend. */
(function () {
  var TALKS = {
    electoral: ['Del dato al territorio: cómo se organiza una campaña ganadora', 'Cumbre Iberoamericana de Campañas'],
    parlamentaria: ['Construir mayorías en parlamentos fragmentados', 'Foro de Asesores Legislativos'],
    tecnopolitica: ['Inteligencia artificial y campañas: lo que sí funciona', 'Congreso de Tecnopolítica'],
    gubernamental: ['Comunicar la gestión sin propaganda', 'Foro de Estado Goberna'],
    inteligencia: ['Alerta temprana y riesgo político para gobiernos locales', 'Congreso Mundial de Inteligencia y Contrainteligencia'],
    oratoria: ['Los primeros 90 segundos de un discurso', 'Seminario de Oratoria Política'],
    psicosociales: ['Narrativa y comportamiento social en la comunicación estratégica', 'Encuentro de Opinión Pública']
  };
  var VOICES = [
    ['Director de campaña', 'Campaña municipal'],
    ['Jefa de gabinete', 'Gobierno regional'],
    ['Coordinador de bancada', 'Congreso']
  ];
  var QUOTES = [
    'Aportó método, criterio y un equipo ordenado desde el primer día. Lo volveríamos a contratar.',
    'Claridad estratégica y mucha capacidad de ejecución en los momentos de presión.',
    'Profesional serio y confiable. Cumplió plazos y entregó más de lo acordado.'
  ];
  window.RIC.consultants.forEach(function (c, i) {
    var years = [2026, 2025, 2024, 2023];
    c.talks = (c.areas || []).slice(0, 3).map(function (a, k) {
      var t = TALKS[a] || TALKS.electoral;
      return [t[0], t[1], years[(i + k) % years.length], c.city];
    });
    c.comments = [VOICES[i % 3], VOICES[(i + 1) % 3]].map(function (v, k) {
      return [QUOTES[(i + k) % 3], v[0], v[1]];
    });
  });
})();
