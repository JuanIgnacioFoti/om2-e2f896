// El guion de la gira: 4 fechas. Todo el texto de la historia está acá, para poder corregirlo sin tocar el código.
//
// Mensajes del grupo (ver chat.js):
//   ['taylor' | 'olivia' | 'manager', 'texto']       un globito
//   ['ustedes', 'opción 1', 'opción 2']              ellos eligen qué contestar (las dos siguen igual)
//   ['audio', 'taylor', '0:09', 'nota opcional']     un audio
//   ['foto', 'olivia']                               la mejor foto del show (si no hay, se saltea)
//   ['sistema', 'texto']                             aviso gris en el medio
//   ['diario', 'titular', 'bajada']                  la nota del diario
//
// Cada fecha: id, dia, lugar, decorado (comun/decorados), cancion (id), modo ('show' | 'canto' | 'baile'),
//   objetivo, antes, bien (3 estrellas o más), mal (menos de 3) y, si hace falta, viento (0 a 1) y sinDisfraz.

export const FECHAS = [
  {
    id: 'estadio', dia: '21 de diciembre', lugar: 'El estadio', decorado: 'estadio', cancion: 'jingle-bells', modo: 'show',
    objetivo: 'Una canta y la otra baila, y después cambian. Que nadie se dé cuenta.',
    antes: [
      ['sistema', 'Taylor creó el grupo «S.O.S. gira 🎄»'],
      ['sistema', 'Taylor los agregó'],
      ['taylor', 'Hola. Soy Taylor. No soy un bot.'],
      ['olivia', 'yo soy olivia. tampoco'],
      ['audio', 'taylor', '0:09', 'No se escucha nada'],
      ['olivia', 'taylor le mandaste un audio'],
      ['olivia', 'no tenemos voz taylor'],
      ['taylor', 'Perdón. La costumbre.'],
      ['manager', 'Resumo. Pan dulce recién salido del horno. Las dos. A lo bestia.'],
      ['manager', 'Llagas hasta en la campanilla. Y la gira de Navidad empieza en una hora.'],
      ['ustedes', '¿Y nosotros qué tenemos que ver?', 'Vendan las entradas y huyan'],
      ['manager', 'Tienen brazos, tienen garganta y en el camarín hay dos pelucas. No necesito más.'],
      ['olivia', 'el que va a hacer de mi tiene barba'],
      ['manager', 'Luces bajas.'],
      ['taylor', 'Canten lindo. Si los descubren, yo no los conozco.'],
    ],
    bien: [
      ['foto', 'olivia'],
      ['olivia', 'salimos re lindas'],
      ['taylor', 'Nunca bailé así. Ahora me lo van a pedir siempre.'],
      ['manager', 'Cero devoluciones. Y un señor le pidió casamiento a Olivia.'],
      ['olivia', 'decile que lo pienso'],
      ['diario', 'Noche histórica en el estadio', '«Olivia está más alta», celebran sus fans'],
    ],
    mal: [
      ['foto', 'olivia'],
      ['olivia', 'quienes son estos'],
      ['manager', 'Devolvimos 412 entradas. Pero el puesto de panchos fue un éxito.'],
      ['taylor', 'Una nena me escribió: «estabas rara». RARA.'],
      ['olivia', 'a mi me pusieron que la barba me queda'],
      ['diario', '¿Eran ellas?', 'Un perito en pelucas lo pone en duda'],
    ],
  },
  {
    id: 'playa', dia: '22 de diciembre', lugar: 'La playa', decorado: 'playa', cancion: 'deck-the-halls', modo: 'baile', viento: 1,
    objetivo: 'Sin micrófonos: las dos bailan toda la canción. Agárrense las pelucas.',
    antes: [
      ['manager', 'Buen día. Hoy, playa. 38 grados. Les recuerdo que las pelucas son de acrílico.'],
      ['olivia', 'yo me derrito solo de leerlo'],
      ['manager', 'Novedad: al sonidista le entró arena en la consola. No hay micrófonos.'],
      ['taylor', '¿Y entonces?'],
      ['manager', 'Entonces bailan. Toda la canción. Las dos a la vez.'],
      ['ustedes', '¿Con qué aire?', 'Nacimos para esto'],
      ['olivia', 'el paso egipcio es MIO eh. lo quiero ver bien hecho'],
      ['taylor', 'Se los digo con cariño: ensayen adelante del espejo del ascensor.'],
      ['manager', 'Y ojo con el viento, que ya se voló el gazebo.'],
    ],
    bien: [
      ['foto', 'taylor'],
      ['taylor', 'Quiero esa coreo. La firmo y digo que es mía.'],
      ['manager', 'La gente se metió al mar vestida, de la emoción. El guardavidas pidió un aumento.'],
      ['olivia', 'el egipcio 10 puntos. me emocione'],
      ['diario', 'Hicieron bailar hasta a las sombrillas', 'Reportan una reposera desaparecida en pleno estribillo'],
    ],
    mal: [
      ['foto', 'taylor'],
      ['taylor', '¿Eso es un paso o se estaban sacando una avispa?'],
      ['manager', 'Una ola aplaudió. Es algo.'],
      ['olivia', 'mi peluca la encontro un pescador. dice que la devuelve el jueves'],
      ['diario', 'Rescatan una peluca del mar', '«Respiraba», asegura el guardavidas'],
    ],
  },
  {
    id: 'tele', dia: '23 de diciembre', lugar: 'La tele en vivo', decorado: 'tele', cancion: 'noche-de-paz', modo: 'canto',
    objetivo: 'Solo karaoke, por turnos. En vivo y sin playback.',
    antes: [
      ['manager', 'Especial de Navidad. En vivo. Cuarenta millones de personas.'],
      ['taylor', '¿Con playback?'],
      ['manager', 'Sin playback. La conductora sospecha algo y pidió una lenta, «para escuchar bien las voces».'],
      ['olivia', 'bueno fue un gusto conocerlos a todos'],
      ['manager', 'Noche de paz. Cantan por turnos, sin bailar, quietitas.'],
      ['ustedes', 'La sabemos desde chicos', '¿Cómo era la segunda parte?'],
      ['taylor', 'Respiren con la panza. Y si desafinan, lloren. Parece emoción.'],
      ['audio', 'olivia', '0:04', 'Un carraspeo. Un té. Nada.'],
      ['olivia', 'casi'],
    ],
    bien: [
      ['foto', 'manager'],
      ['manager', 'Lloró la conductora. Lloró el camarógrafo. Yo tenía algo en el ojo.'],
      ['olivia', 'cantaron mejor que yo y lo estoy procesando'],
      ['taylor', 'Yo también lloré. No sé bien por cuál de las dos cosas.'],
      ['diario', 'Cuarenta millones con la piel de gallina', '«No parecían ellas, parecían mejores», dijo un vecino'],
    ],
    mal: [
      ['foto', 'manager'],
      ['manager', 'La conductora pidió un corte. Duró cuarenta minutos.'],
      ['taylor', '¿Lloraron? Les dije que lloraran.'],
      ['olivia', 'yo si llore'],
      ['diario', 'Un gallo se adelanta a la misa del gallo', 'El canal aclaró que no hubo animales en el estudio'],
    ],
  },
  {
    id: 'nochebuena', dia: '24 de diciembre', lugar: 'Nochebuena', decorado: 'nochebuena', cancion: 'we-wish-you', modo: 'show', sinDisfraz: true,
    objetivo: 'El último show, sin disfraz. Es su momento.',
    antes: [
      ['audio', 'taylor', '0:02', '«¡Hola!»'],
      ['olivia', 'TAYLOR'],
      ['olivia', 'SE ESCUCHO'],
      ['taylor', '¡Volvió! ¡Me volvió la voz!'],
      ['olivia', 'a mi tambien. tomamos 14 litros de te'],
      ['manager', 'Milagro de Navidad. Entonces hoy cantan ustedes dos y los suplentes se van a casa.'],
      ['taylor', 'No.'],
      ['olivia', 'no'],
      ['taylor', 'Vimos los tres shows desde el camarín, comiendo pan dulce. Frío, esta vez.'],
      ['taylor', 'Tres shows y nadie se dio cuenta. Nadie. Ni mi mamá.'],
      ['olivia', 'asi que recien lo contamos nosotras'],
      ['olivia', 'ya hay un cartel en la fila 1 que dice AGUANTEN LAS SUPLENTES'],
      ['manager', '¿Y las pelucas?'],
      ['taylor', 'Sin pelucas. Hoy no vienen a vernos a nosotras. Es su momento.'],
      ['ustedes', '¿Nosotros? ¿Nosotros nosotros?', 'Siempre fue nuestro momento'],
      ['olivia', 'suban antes de que me arrepienta'],
    ],
    bien: [
      ['foto', 'taylor'],
      ['taylor', 'Listo. Nos quedamos sin trabajo.'],
      ['olivia', 'el año que viene les abrimos el show nosotras'],
      ['manager', 'Firmen acá, acá y acá.'],
      ['diario', 'Las suplentes ya son titulares', 'El estadio entero cantó con ellos hasta las doce'],
      ['sistema', 'Taylor cambió el nombre del grupo a «Las titulares 🎄»'],
      ['taylor', 'Feliz Navidad, titulares.'],
    ],
    mal: [
      ['foto', 'taylor'],
      ['taylor', '¿Desafinaron? Un montón. ¿A alguien le importó? A nadie.'],
      ['olivia', 'fue el mejor show que vi en mi vida y yo vi los mios'],
      ['manager', 'La gente no se quiere ir. Literal: cerraron el estacionamiento.'],
      ['diario', 'No eran Taylor ni Olivia', 'Y a nadie le importó: «Que vuelvan ellos»'],
      ['sistema', 'Taylor cambió el nombre del grupo a «Las titulares 🎄»'],
      ['taylor', 'Feliz Navidad, titulares.'],
    ],
  },
];
