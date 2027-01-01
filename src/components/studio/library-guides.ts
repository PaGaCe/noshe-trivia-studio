// Guías de las plantillas públicas. No dependen del contenido de concursos.
export type LibraryGuide = {
  play: string;
  scoring: string;
  content: string[];
  example: string;
};

export const libraryGuides: Readonly<Record<number, LibraryGuide>> = {
  1: {
    play: "La TV muestra un logotipo sin su nombre. Los equipos deben identificar la marca; en Solución se revela la imagen original.",
    scoring: "1 punto por identificar correctamente la marca (valor configurable). Respuesta incorrecta o en blanco: 0. El presentador confirma los puntos.",
    content: ["En Contenido, añade si quieres una frase para la pregunta.", "En Multimedia, carga la imagen del logo oculto y después la del original.", "En Solución escribe el nombre exacto de la marca."],
    example: "Logo ficticio: una hoja verde dentro de un círculo, sin letras. Solución: «VerdeLuna». Original: el mismo logo con su nombre.",
  },
  2: {
    play: "Se proyecta una fotografía de infancia y hay que adivinar quién es. Después se muestra su fotografía actual.",
    scoring: "1 punto por identificar correctamente a la persona (configurable); 0 si no se acierta.",
    content: ["Sube una foto de infancia como imagen de pregunta y una foto actual como imagen de solución.", "Escribe el nombre de la persona en Solución. Usa fotos que tengas permiso para mostrar."],
    example: "Foto infantil de una persona ficticia. Respuesta: «Clara Vega». La segunda foto muestra a Clara de adulta.",
  },
  3: {
    play: "La película se representa mediante emojis. Los jugadores escriben el título y el presentador revela la respuesta.",
    scoring: "1 punto por título correcto (configurable); si no se acierta, 0.",
    content: ["En Contenido escribe una combinación de emojis sin revelar el título.", "En Solución escribe el título esperado; el presentador puede aceptar variantes equivalentes."],
    example: "🦁👑🌅 → El rey león.",
  },
  4: {
    play: "Se muestran dos palabras. Hay que encontrar una sola palabra intermedia que forme una expresión con cada una de ellas.",
    scoring: "1 punto por encontrar la palabra de enlace (configurable); 0 si la conexión no funciona.",
    content: ["Rellena Primera palabra y Segunda palabra.", "En Solución escribe únicamente la palabra intermedia. Comprueba que ambas asociaciones tienen sentido."],
    example: "TARTA — RALLADO → QUESO (tarta de queso, queso rallado).",
  },
  5: {
    play: "Se reproducen cinco fragmentos A–E; los jugadores ordenan las letras según la consigna, por ejemplo, de más antiguo a más reciente.",
    scoring: "1 punto por el orden completo correcto (configurable); no se conceden puntos parciales por defecto. El presentador revisa.",
    content: ["Escribe la consigna en Contenido.", "En Multimedia añade cinco vídeos, A–E. Incluye título y año para la revelación.", "En Solución indica el orden completo con cada letra una sola vez (p. ej. B-D-A-E-C)."],
    example: "Vídeos ficticios: A 2014, B 2001, C 2024, D 2008 y E 2019. Orden: B-D-A-E-C.",
  },
  6: {
    play: "Se escucha una versión alterada o recreada de una canción y se intenta reconocer la canción original.",
    scoring: "2 puntos con el título correcto (configurable); 0 si se falla.",
    content: ["Sube un fragmento de audio propio o autorizado en Multimedia.", "En Solución escribe el título de la canción original. La frase de instrucciones es opcional."],
    example: "Audio de una versión instrumental de una canción ficticia llamada «Nubes de papel». Solución: Nubes de papel.",
  },
  7: {
    play: "La TV presenta una letra y una temática. Cada participante o equipo propone una palabra válida que empiece por esa letra.",
    scoring: "2 puntos si la respuesta válida es única; 1 si otro participante o equipo ha escrito la misma; 0 si no es válida. El presentador revisa.",
    content: ["En Contenido selecciona una letra y escribe una temática concreta.", "No necesita una solución cerrada: prepara ejemplos válidos para orientar la revisión."],
    example: "Letra M, temática animales. Equipo A: mariposa (2); B y C: mono (1 cada uno); D: perro (0).",
  },
  8: {
    play: "Se reproduce un vídeo que se corta justo antes de su desenlace. Los jugadores escogen qué ocurrirá entre A, B, C y D. El vídeo completo revela la solución.",
    scoring: "1 punto por seleccionar la alternativa correcta (configurable); 0 en cualquier otra.",
    content: ["Prepara dos vídeos distintos: el fragmento inicial sin desenlace y el vídeo completo.", "Escribe cuatro opciones A–D diferentes y verosímiles.", "En Solución elige la letra correcta y carga ambos vídeos en sus campos de Multimedia."],
    example: "Una pelota rueda hacia una caja. A: entra; B: rebota; C: cae fuera; D: se para. Solución: B, si eso muestra el vídeo completo.",
  },
  9: {
    play: "Hay que reordenar letras para formar la palabra objetivo, sin añadir ni quitar letras.",
    scoring: "2 puntos por resolver el anagrama (configurable). Si nadie lo resuelve, el presentador puede conceder 1 punto por la palabra válida más larga formada con esas letras.",
    content: ["En Contenido escribe las letras desordenadas de una palabra, preferiblemente de diez letras.", "En Solución escribe la palabra original. Comprueba que las letras coinciden exactamente, incluidas las repeticiones."],
    example: "M C E U Ñ P A S O L → CUMPLEAÑOS (10 letras).",
  },
  10: {
    play: "Se reproducen siete fragmentos A–G de películas. Los equipos introducen un título para cada uno.",
    scoring: "Se restan las respuestas no acertadas de los aciertos. Con 7 aciertos: 3 puntos; 6 aciertos: 2; 5 aciertos: 1; 4 o menos: 0. El presentador marca cuáles son correctos antes de confirmar.",
    content: ["Sube siete fragmentos de vídeo (A–G), de unos 20 segundos como referencia.", "Rellena el título correcto de cada película en su campo. No incluyas títulos visibles durante los fragmentos."],
    example: "Un equipo reconoce A, B, C, D, E y F, pero falla G. 6 aciertos menos 1 error = 5 netos → 2 puntos.",
  },
  11: {
    play: "Se presenta una palabra poco conocida del diccionario. Los jugadores intentan explicar su significado.",
    scoring: "1 punto por una definición correcta o equivalente (configurable); las definiciones incorrectas obtienen 0. Decide el presentador.",
    content: ["En Contenido escribe una palabra real y poco común.", "En Solución introduce su definición comprobada; evita una explicación que admita varias palabras distintas."],
    example: "«Arrebol» → color rojizo de las nubes iluminadas por el sol.",
  },
  12: {
    play: "Se plantea una pregunta de lógica, cálculo visual o razonamiento. Los jugadores explican o escriben la respuesta.",
    scoring: "3 puntos por resolverla correctamente (configurable); 0 si no se resuelve.",
    content: ["Escribe el enunciado en Contenido. Si es un acertijo visual, sube una imagen legible en Multimedia.", "Escribe en Solución la respuesta y, si conviene, la explicación breve."],
    example: "Un pastor tiene 17 ovejas y se le escapan todas menos 9. ¿Cuántas quedan? Solución: 9.",
  },
  13: {
    play: "Se muestra el título de una película en Latinoamérica y hay que identificar el título que se utilizó en España.",
    scoring: "1 punto por el título español correcto (configurable); 0 si se falla.",
    content: ["Escribe en Contenido el título latinoamericano. Comprueba el país o región donde se estrenó con ese nombre.", "En Solución escribe el título español de esa misma película."],
    example: "«Mi pobre angelito» → «Solo en casa».",
  },
  14: {
    play: "Se ve un vídeo y después los jugadores contestan dos preguntas sobre los detalles que aparecieron.",
    scoring: "1 punto por cada pregunta correcta: 2 si se aciertan ambas, 1 si solo una y 0 si ninguna. El presentador revisa las dos.",
    content: ["Sube el vídeo en Multimedia.", "En Contenido escribe las dos preguntas en sus campos.", "Rellena por separado las dos respuestas correctas en Solución."],
    example: "Vídeo ficticio de una mesa. ¿Qué color era la taza? Verde. ¿Cuántas manzanas había? Tres.",
  },
  15: {
    play: "Durante el tiempo disponible, los equipos escriben todas las palabras que puedan sobre una categoría. El presentador revisa cuáles son válidas.",
    scoring: "Se cuentan respuestas válidas distintas, sin duplicados. Gana quien tenga más; el presentador aplica el valor de la prueba (1 punto por defecto). Empates en el máximo positivo pueden compartir premio.",
    content: ["Escribe una temática amplia pero delimitada en Contenido.", "No necesita una solución cerrada. Prepara criterios de validez y ejemplos. Configura el tiempo en General (60 s por defecto)."],
    example: "Deportes olímpicos: un equipo presenta cinco deportes válidos distintos y otro tres; gana el primero.",
  },
  16: {
    play: "Se escucha un fragmento de audio y los jugadores deben reconocer la canción.",
    scoring: "1 punto si el título es correcto (configurable); 0 si no se acierta.",
    content: ["Sube el fragmento de audio en Multimedia. Utiliza material propio o autorizado.", "En Solución escribe el título esperado."],
    example: "Fragmento de una canción ficticia, «La ciudad de cristal»; solución: La ciudad de cristal.",
  },
  17: {
    play: "Una pregunta abierta de cultura general se muestra en TV y los participantes escriben la respuesta.",
    scoring: "1 punto por respuesta correcta (configurable); 0 si es incorrecta.",
    content: ["Escribe una pregunta clara en Contenido. Puedes usar una imagen si la pregunta lo necesita.", "Escribe la respuesta correcta en Solución y comprueba la información."],
    example: "¿Cuál es el planeta más cercano al Sol? Solución: Mercurio.",
  },
  18: {
    play: "Se reproduce un fragmento de una canción que se detiene antes de la frase que los jugadores deben completar. Después se revela la frase y puede reproducirse el vídeo completo.",
    scoring: "1 punto por completar correctamente la frase (configurable). El presentador comprueba que la letra coincide; 0 si no coincide.",
    content: ["En Multimedia selecciona el Vídeo del fragmento, cortado antes de la frase que falta.", "En Contenido selecciona el Vídeo de la canción completa. Ambos recursos son vídeos autorizados, no audios.", "En Solución escribe la continuación exacta que se pedirá."],
    example: "Canción inventada: el fragmento termina en «bajo un cielo de papel». Solución ficticia: «dibujo barcos de miel».",
  },
  19: {
    play: "Se muestran dos columnas con cinco elementos cada una, identificados por A–E y 1–5. Los jugadores relacionan las parejas.",
    scoring: "1 punto por completar correctamente las cinco asociaciones (configurable), sin puntuación parcial por defecto.",
    content: ["Rellena las cinco etiquetas de cada columna en Contenido.", "Selecciona la pareja correcta para cada letra en Solución, sin repetir números."],
    example: "A–E: España, Italia, Francia, Portugal, Grecia. 1–5: Roma, Atenas, Madrid, París, Lisboa. Solución: A3 B1 C4 D5 E2.",
  },
  20: {
    play: "Se revelan hasta cuatro pistas, de la más difícil a la más fácil. Se cierra cada pista y si alguien acierta, todos los aciertos de esa pista puntúan y termina la prueba; si no acierta nadie, se avanza.",
    scoring: "Primer acierto en pista 1 = 4 puntos; pista 2 = 3; pista 3 = 2; pista 4 = 1. Todos los que acertaron en esa pista reciben el mismo valor.",
    content: ["En Contenido rellena las pistas 1–4, elige Texto o Imagen en cada una y deja las sobrantes vacías.", "Ordena de difícil a reveladora. En Solución escribe la respuesta común."],
    example: "Pistas: tiene anillos; es un gigante gaseoso; está entre Júpiter y Urano; imagen del planeta. Solución: Saturno.",
  },
  21: {
    play: "Se muestra la fotografía de una ubicación y cada equipo señala dónde cree que está en el mapa. La solución muestra el lugar y las distancias.",
    scoring: "3 puntos al equipo más cercano (configurable). Si hay empate exacto en distancia, todos los empatados puntúan; los demás, 0.",
    content: ["Sube una fotografía sin rótulos que revelen la solución.", "En Contenido escribe opcionalmente el nombre del lugar y marca el punto exacto en el mapa o pega las coordenadas latitud,longitud."],
    example: "Foto de la Giralda. Coordenadas de ejemplo: 37.3861, -5.9926. Gana el equipo cuya marca quede más cerca.",
  },
  22: {
    play: "Los jugadores contestan una pregunta cuya respuesta es un número entero. Se acepta también el entero inmediatamente anterior o posterior.",
    scoring: "En las nuevas fichas: 3 puntos por el resultado exacto; 2 por quedar a una unidad; 0 por cualquier otro. Las fichas antiguas pueden usar un valor único para los tres resultados.",
    content: ["Escribe una pregunta numérica en Contenido.", "En Solución introduce el número entero exacto, sin unidad ni texto."],
    example: "¿Cuántas teclas tiene un piano estándar? Solución: 88. 88 → 3; 87 o 89 → 2; 86 → 0.",
  },
  23: {
    play: "Se muestran varios productos y los equipos estiman cuánto valen en total, intentando acertar sin pasarse.",
    scoring: "2 puntos para quienes estén más cerca por debajo del total (o lo acierten); configurable. Los empatados ganan; si todos se pasan, nadie puntúa.",
    content: ["Añade cada producto con su imagen y su precio numérico en Contenido. La suma se calcula automáticamente.", "Usa precios comprobados, misma moneda y sin ofertas si no forman parte del planteamiento."],
    example: "Productos ficticios de 12 €, 8 € y 5 €: total 25 €. A dice 24 €, B 27 €, C 20 €; gana A.",
  },
  24: {
    play: "Los equipos ven cuatro noticias: tres verdaderas y una falsa. Deben seleccionar la falsa.",
    scoring: "1 punto por elegir la noticia falsa (configurable); cualquier otra opción obtiene 0.",
    content: ["Escribe las cuatro opciones con texto o imagen, y la pregunta.", "Comprueba las tres noticias reales con fuentes fiables. Marca la opción falsa en Solución."],
    example: "A: se han enviado robots a Marte. B: existe una Estación Espacial Internacional. C: la Luna tiene una atmósfera como la terrestre. D: la Tierra gira alrededor del Sol. Falsa: C.",
  },
  25: {
    play: "Se muestran cuatro elementos. Los jugadores deben detectar el intruso, el único que no comparte una característica común con los otros tres.",
    scoring: "1 punto por identificar al intruso (configurable); 0 en caso contrario.",
    content: ["Escribe la pregunta y las cuatro opciones A–D, con texto o imagen.", "Marca en Solución la que no encaja y asegúrate de que la relación de las otras tres es inequívoca."],
    example: "A: rojo, B: verde, C: círculo, D: azul. Intruso: C (no es un color).",
  },
  26: {
    play: "Se proyecta una adivinanza, un jeroglífico o una imagen que representa una expresión; los equipos deben resolverla.",
    scoring: "2 puntos por la respuesta correcta (configurable); 0 si no se resuelve.",
    content: ["Escribe el texto en Contenido o carga una imagen de la adivinanza en Multimedia.", "Escribe la respuesta esperada en Solución."],
    example: "Tiene agujas y no cose; tiene números y no cuenta. Solución: reloj.",
  },
  27: {
    play: "Se muestra un problema de cálculo que se resuelve sin calculadora en el tiempo indicado.",
    scoring: "3 puntos por el resultado numérico exacto (configurable); 0 si no coincide. Se admite coma o punto decimal.",
    content: ["Escribe un enunciado completo en Contenido con todos los datos.", "En Solución introduce únicamente el número correcto. Configura el tiempo en General (240 s por defecto)."],
    example: "Tres entradas cuestan 15 € cada una y se aplica un descuento total del 20 %. ¿Cuánto se paga? Solución: 36.",
  },
  28: {
    play: "Una persona dibuja en su móvil y su equipo adivina en voz alta mirando la TV. Al validar el acierto o pasar la tarjeta, la pizarra se limpia y el reloj sigue corriendo.",
    scoring: "El presentador pulsa «Validar acierto» y asigna los puntos manualmente según el recuento. Pasar una tarjeta no suma aciertos.",
    content: ["En Contenido escribe una palabra o frase distinta por línea. Prepara al menos tres por equipo. Se reparte una por equipo en cada vuelta y solo se usan las vueltas completas.", "Ajusta en General la duración del turno completo (60 s por defecto)."],
    example: "Con dos equipos y seis líneas, el primero dibuja las líneas 1, 3 y 5 y el segundo las líneas 2, 4 y 6.",
  },
  29: {
    play: "Un intérprete representa películas con mímica, sin hablar, hacer sonidos ni señalar objetos. Su equipo intenta adivinar; puede pasar tarjetas y el presentador valida.",
    scoring: "El presentador cuenta los aciertos y asigna puntos (valor de plantilla 1). Los pases, fallos y tarjetas no resueltas no cuentan como aciertos. El reloj se comparte entre las películas de cada equipo.",
    content: ["Escribe títulos de películas, uno por línea. Prepara idealmente tres por equipo; se reparte una por equipo en cada vuelta.", "Configura el tiempo compartido (90 s por defecto) y la puntuación en General."],
    example: "Con dos equipos, seis títulos: Toy Story, Frozen, Shrek, Coco, Up, Ratatouille. Cada equipo recibe hasta tres por turno de reparto.",
  },
  30: {
    play: "Primero se muestra la silueta de una persona; después puede pasarse a una imagen borrosa. En Solución aparece la foto original.",
    scoring: "2 puntos si se identifica al ver la silueta, 1 si se acierta con la imagen borrosa, 0 si no se acierta. No se puntúa dos veces por la misma persona.",
    content: ["Usa el editor de silueta para generar las tres vistas o carga manualmente silueta, imagen borrosa y foto original.", "Escribe el nombre de la persona en Solución. Verifica que las dos primeras pistas no revelan demasiado pronto su identidad."],
    example: "Silueta negra de una persona ficticia, foto ligeramente borrosa y foto original. Solución: Clara Vega.",
  },
  31: {
    play: "Los equipos intentan encontrar las diez respuestas de una categoría. No necesitan introducirlas en orden, y las repetidas no suman otro acierto.",
    scoring: "Con las nuevas fichas, 10 aciertos = 3 puntos. Si nadie llega a diez, el mejor resultado positivo obtiene 2 puntos. Los empatados en el máximo obtienen el mismo premio; 0 aciertos no puntúa. Antiguas fichas 2/1 conservan esa regla.",
    content: ["En Contenido escribe una categoría de exactamente diez respuestas comprobadas.", "En Solución introduce las diez líneas en orden de referencia, una respuesta por línea. Separa alias de la misma entrada con |, sin repetirlos en otras entradas."],
    example: "Diez símbolos numéricos: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9. Escribe cada uno en una línea. Si el máximo es 8, todos los que tengan 8 ganan 2 puntos.",
  },
  32: {
    play: "El intérprete explica la palabra de su tarjeta sin decirla ni usar los términos prohibidos. Los rivales ven la tarjeta y pueden marcar una infracción; el presentador valida o avanza.",
    scoring: "El presentador cuenta solo los aciertos y asigna puntos (1 por defecto). Pasar o infringir una tarjeta no suma y no reinicia el reloj del equipo.",
    content: ["En Contenido escribe una tarjeta por línea: palabra objetivo | prohibida 1 | prohibida 2… Incluye de una a seis prohibidas distintas (recomendamos seis).", "Prepara hasta tres tarjetas por equipo, al menos una por equipo. Evita repetir la palabra objetivo como prohibida."],
    example: "Paraguas | lluvia | mojarse | tormenta | agua | abrir | techo",
  },
  33: {
    play: "Los equipos pujan por el número de respuestas distintas que pueden dar en una categoría dentro del tiempo. Cada anfitrión puja o se retira hasta que queda un ganador.",
    scoring: "El ganador de la puja gana los puntos configurados si cumple el reto, y pierde el mismo valor si falla (±2 por defecto). Los demás no puntúan.",
    content: ["En Contenido escribe una categoría con suficientes respuestas verificables.", "Prepara una lista de referencia. El reto dura 30 segundos salvo configuración distinta; las pujas suben de 1 a 30."],
    example: "Categoría: países de Europa. Equipo A puja 5, B puja 7 y A se retira. B debe decir 7; si cumple +2, si falla −2.",
  },
  34: {
    play: "Los equipos van diciendo respuestas válidas y distintas por turnos. El presentador las valida y pasa la patata; un temporizador oculto determina cuándo explota.",
    scoring: "En la nueva ficha el equipo que tiene la patata al explotar pierde 1 punto; los demás no suman ni restan. Las fichas antiguas pueden premiar a los que se libran.",
    content: ["Escribe una categoría amplia en Contenido y prepara criterios de validez.", "Configura en General el tiempo del temporizador oculto o deja el valor aleatorio."],
    example: "Animales: A dice elefante, B dice tigre, C dice foca. Si explota mientras le toca a C, C pierde un punto.",
  },
  35: {
    play: "Se muestran doce palabras mezcladas. Los equipos deben clasificarlas en tres grupos de cuatro que tengan una conexión común.",
    scoring: "2 puntos (configurable) por completar los tres grupos; si solo se resuelven uno o dos, 0. Las fichas antiguas de cuatro grupos premian el mejor resultado positivo.",
    content: ["En Contenido rellena las tres categorías y cuatro palabras por grupo. No repitas palabras ni categorías.", "Asegúrate de que las conexiones no sean ambiguas. La aplicación mezcla las palabras para la partida."],
    example: "Frutas: pera, kiwi, mango, uva. Instrumentos: piano, violín, trompeta, tambor. Colores: rojo, azul, verde, amarillo.",
  },
  36: {
    play: "Cuatro acertijos aportan un dígito cada uno. Los equipos introducen el código de cuatro cifras en orden y disponen de cinco intentos; las posiciones acertadas quedan en verde.",
    scoring: "2 puntos (configurable) para el primer equipo que envíe el código completo correcto. No hay puntos parciales, aunque acierte alguna cifra.",
    content: ["En Contenido rellena los cuatro acertijos, con pregunta, imagen o ambas.", "Escribe el código en Código correcto en orden, exactamente cuatro dígitos, admitiendo ceros iniciales. Configura el tiempo (120 s por defecto)."],
    example: "Lados de un triángulo (3), patas de un gato (4), 2+3 (5), meses de medio año (6). Código: 3456.",
  },
  37: {
    play: "Se reproduce un anuncio con la marca oculta. Los jugadores identifican qué producto, marca o empresa se publicitaba.",
    scoring: "1 punto (configurable) por una respuesta de las aceptadas; 0 si no coincide. El presentador revisa.",
    content: ["Sube un vídeo propio o autorizado con logos tapados y menciones de la marca silenciadas.", "En Contenido escribe la marca o respuestas válidas, una por línea. No anuncies la solución en el nombre del archivo."],
    example: "Anuncio inventado de una bebida con el logotipo oculto. Respuesta: «Brisa»; variante aceptada en otra línea: «Brisa Limón».",
  },
  38: {
    play: "Por equipos conectados, la primera persona dibuja una frase secreta; la siguiente interpreta el dibujo por escrito. Se alterna hasta cerrar la cadena. El presentador revela las aportaciones de la última a la primera y al final la frase original.",
    scoring: "0 puntos por defecto; es una prueba de diversión. Si se desea puntuar, configura el valor y asigna los puntos manualmente. El turno ausente o agotado puede saltarse.",
    content: ["En Contenido escribe una palabra o frase inicial de hasta 100 caracteres.", "En General ajusta el tiempo de cada turno (opcional). Cada equipo necesita de 2 a 10 personas conectadas individualmente.", "El presentador selecciona el orden; no hay solución fija ni multimedia necesaria."],
    example: "«Un gato tocando el tambor» → dibujo → «Un tigre músico» → dibujo → interpretación final. Se compara con la frase original.",
  },
  39: {
    play: "Cada equipo tiene un reloj que solo corre durante su turno. Una persona responde oralmente a la imagen. El presentador registra acierto o fallo y pasa al siguiente equipo; quien falla queda eliminado de la rotación.",
    scoring: "Un fallo elimina a esa persona y resta 2 segundos al reloj. Un equipo pierde si agota su tiempo o se queda sin jugadores. Gana el último equipo con tiempo y jugadores; el presentador asigna los puntos manualmente (1 por defecto).",
    content: ["En Contenido añade entre 2 y 256 imágenes diferentes con la respuesta esperada de cada una, en el orden de juego.", "En General ajusta el tiempo por equipo (90 s por defecto). Comprueba que todos los jugadores están conectados, no solo los anfitriones.", "Si el banco se agota, se detienen los relojes; en una sesión convencional puedes ampliarlo o cerrar en empate."],
    example: "Acierto: una imagen de un camaleón y respuesta «camaleón». Si A1 falla, pierde su turno futuro y su equipo pierde 2 s adicionales; B juega a continuación. A2 conserva la posibilidad de jugar.",
  },
};
