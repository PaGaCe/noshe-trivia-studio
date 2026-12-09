# Generador de concursos IA y presentación autónoma

## Corrección de compatibilidad con Studio

La generación de trabajos nuevos y la reanudación están suspendidas hasta que los generadores produzcan documentos compatibles con el editor, la presentación, las reglas de participación y la puntuación originales. El catálogo fuente es `TEST_MECHANICS` junto con las 37 pruebas de `initialTests`. El registro de compatibilidad rechaza identificadores desconocidos y solo permitirá activar generadores verificados. Los concursos ya preparados pueden seguir jugándose y borrándose.

El motor anterior usa `Round`, un esquema propio, y sus componentes `AutonomousGame`. Las pruebas de ese motor no se pueden tratar como instancias completas de `TestDocument`. También introdujo `what_next` como identificador autónomo para «¿Qué pasará?», que en Studio pertenece a `custom`. `image_guess` y `audio_guess` sí existían en el catálogo, aunque los generadores de fotografías de animales y sonidos genéricos no cumplían las plantillas concretas de «Tu logo me suena», «Tiene los ojos de la madre» y «Batidora musical». Ninguno de estos generadores se ha declarado compatible.

La ampliación requiere registrar cada prueba original por su identificador y nombre de catálogo, producir sus campos reales, abrirla en el editor y reproducirla con los componentes existentes antes de habilitarla. El objetivo de 30 pruebas originales continúa pendiente.

«La unión» tiene ahora un generador específico asociado a la entrada 19 del catálogo. Produce los campos del tipo `Test` que usa el editor, con cinco textos en cada columna y una correspondencia completa. Comprueba los datos con los lectores y validadores existentes para La unión. La prueba automatizada cubre los tres niveles de dificultad y el rechazo de entradas sin generador. Falta conectar la creación de concursos de 30 pruebas al esquema de Studio y verificar la partida completa con Host, TV y móviles antes de activar la generación.

En el editor de «La unión», la pestaña **Contenido** permite elegir dificultad y generar las diez opciones con sus cinco parejas. El resultado rellena los controles existentes y queda pendiente de revisión y guardado por el usuario. La ruta autenticada `/api/generador/plantilla` admite las entradas 19 y 27 y devuelve solo el contenido y la solución de la plantilla solicitada.

«La vuelta al cole» usa ahora esa misma acción en su editor, asociada a la entrada 27 del catálogo. Genera un problema de cálculo mental y una respuesta numérica exacta, conserva la duración de dos minutos y medio y el punto de la plantilla original. Ambas entradas se comprueban con `roundContentError` y se dejan para revisión antes de guardar.

## Inventario y reutilización

Studio guarda cada concurso manual en `contests/{id}` y sus pruebas en `tests`. El presentador publica la fase activa en `sessions/{id}`; TV y móvil escuchan ese documento. La modalidad puede ser oral, individual o por equipos. El presentador controla los puntos en el flujo manual. El Laboratorio IA genera borradores para revisión en una ruta independiente.

El catálogo de Studio contiene 37 pruebas y una piloto móvil. `src/lib/domain.ts` define 20 identificadores de mecánica. Algunas pruebas del catálogo seleccionan su esquema con el nombre o la referencia de biblioteca y comparten identificador. `rounds.ts` y `advanced-rounds.ts` validan y proyectan las mecánicas con comportamiento propio. El almacenamiento multimedia existente se centraliza en `studio-media.ts`.

El registro `originalCatalog` toma los nombres y los identificadores directamente de las 37 entradas de `initialTests`, aplicando `readTestMechanicId` para las plantillas antiguas sin identificador explícito. Para guardar una prueba manual, Studio usa el tipo `Test` de `src/components/studio/types.ts` y escribe sus campos en `contests/{id}/tests/{id}`. `TestDocument` describe otro modelo y no representa por sí solo todos los campos del editor, como `mediaUrl`, `logoMysteryImageUrl`, `whatNextPreviewUrl` y `orderingItems`.

Según la aclaración del autor, «¿Cómo decIA?» reproduce aproximadamente un minuto de una canción existente reinterpretada con un estilo diferente, hasta el estribillo. Los equipos deben identificar el nombre de la canción original. La ficha de Studio fija un punto por esta prueba. La obtención de la letra y la producción del fragmento requieren derechos y un servicio autorizado. El detalle de la revelación visual sigue por concretar.

| Identificadores reales | Implementación en el generador |
| --- | --- |
| `multiple_choice`, `number` | Operaciones verificables y preguntas de cuatro opciones. La variante de cuatro opciones admite imágenes y secuencias originales de tonos o formas. |
| `secret_code` | Cuatro pistas de solución única, cinco intentos y puntos para el primer equipo que acierta. Se reutilizan el esquema de pistas y el validador del dominio. |
| `matching`, `ordering` | Asociación y ordenación de operaciones verificables. La pantalla móvil reutiliza los controles de La unión y de ordenación de letras. |
| `short_answer`, `riddle` | Respuesta libre documentada con variantes aceptadas y adivinanzas que se resuelven mediante un patrón comprobable. |
| `top_ten` | Clasificaciones fechadas por número atómico, con corrección de nombres y símbolos mediante las reglas de puntuación del catálogo. |
| `connections` | Genera tableros de 16 palabras y verifica que exista una única partición completa según el banco de categorías. Comparte tablero, controles y puntuación con el catálogo manual. |
| `silhouette` | Identificación progresiva con dos ilustraciones originales y una imagen de solución. Se aplica la puntuación del catálogo para «Yo a ti te conozco». |
| `image_guess` | Identificación de animales con fotografías de un banco local de Wikimedia Commons. Se muestra la foto durante la prueba y se publican la autoría, la ficha y la licencia con la solución. |
| `audio_guess` | Reconocimiento de sonidos con cuatro grabaciones CC0. La TV reproduce la pista durante la prueba y publica los créditos con la solución. |
| `what_next` | Versión autónoma de ¿Qué pasará? con dos vídeos CC0, cuatro opciones y un desenlace servido por separado al revelar. |
| `hidden_ad`, `geo_pin` | Pendientes de fuentes autorizadas, validación de recursos y proyección específica para anuncios y ubicación. |
| `drawing`, `mime`, `taboo`, `auction`, `hot_potato` | Pendientes de turnos, votación o corrección para el modo autónomo. |
| `custom` | Pendiente de adaptar cada esquema especializado del catálogo, como cadenas de palabras, listas, karaoke y clips con varias respuestas. |

## Decisiones de arquitectura

- El trabajo se crea por API y se ejecuta en segundo plano desde Next.js. Firestore conserva cada prueba validada y el bloqueo temporal del trabajo. Ante una interrupción de la instancia, se puede reanudar desde el último paso guardado. Vercel limita la duración de cada ejecución, incluida la tarea posterior a la respuesta. [Duración de funciones de Vercel](https://vercel.com/docs/functions/configuring-functions/duration)
- Las colecciones `generatedContests`, `generatorOwners` y `autonomousGames` solo se consultan desde el servidor. La vista `autonomousDisplays/{id}` admite lectura individual con autenticación y el identificador de sesión. Contiene la fase en curso, el marcador y el contenido autorizado para esa fase. La ruta de control valida por separado quién puede operar el mando.
- En **Concursos generados**, el propietario puede confirmar el borrado definitivo. La generación se detiene, se cierra la partida abierta y se eliminan también las partidas anteriores, sus equipos, respuestas y marcador. Si se interrumpe la limpieza, Studio permite reintentar desde la última partida eliminada. El servidor conserva el límite diario, el historial de huellas para evitar repeticiones y un registro mínimo de propiedad que impide recrear el mismo concurso mediante una solicitud atrasada.
- El modo autónomo avanza con plazos de servidor, un contador de revisión y transacciones de Firestore. TV solicita el avance cuando vence cada plazo. El mando puede tomar el relevo. Si ambas pantallas se cierran, la partida espera a que vuelva a conectarse una de ellas.
- Las preguntas de astronomía y ciencia salen de un banco local documentado. El plan puede excluir cualquiera de estos temas. La fuente y la edición de cada pregunta se publican con la solución. El generador calcula las alternativas y las listas desde datos de referencia. [NASA · Planetas](https://science.nasa.gov/solar-system/planets/) · [NIST · Unidades básicas](https://www.nist.gov/si-redefinition/definitions-si-base-units) · [NIST · Tabla periódica](https://www.nist.gov/pml/periodic-table-elements)
- Top 10 se programa al elegirlo como obligatorio, necesita habilitar Ciencia y medidas y reserva un mínimo de dos minutos. El equipo envía una lista en un solo envío. La corrección agrupa formas equivalentes y resuelve los empates con la misma regla del catálogo. El historial evita repetir una clasificación hasta que se habilita la reutilización o deja de estar en el historial.
- La conexión oculta se activa como obligatoria y reserva al menos dos minutos. El equipo forma los cuatro grupos desde el móvil. La presentación publica las categorías y los aciertos de cada equipo al revelar. Los equipos empatados con el mayor número de grupos correctos reciben los puntos configurados.
- Para programar las pistas visuales, marca **Identificar con dos pistas visuales** como obligatoria y reserva una prueba de imágenes. El tiempo de respuesta se divide en dos turnos consecutivos, con un envío por equipo en cada turno. Dos puntos en la primera pista y uno en la segunda. Cada equipo conserva su mejor resultado. El servidor guarda las tres versiones SVG y publica solo la correspondiente a la etapa activa. La selección de ilustraciones respeta el historial de reutilización.
- Para programar el banco de fotos, marca **Adivinar una imagen** como obligatoria y reserva una prueba de imágenes. Si también incluyes la prueba de dos pistas visuales, reserva dos. El banco incluye seis fotografías con licencia comprobada en sus fichas de Wikimedia Commons. Las copias se redimensionaron y recodificaron como JPEG sin metadatos de autoría o localización. El servidor selecciona una según dificultad e historial. La partida la carga de Firestore y muestra el crédito, el enlace a la ficha y la licencia en la revelación. [Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)
- Para programar el banco de audio, marca **Adivinar con audio** como obligatoria y reserva una prueba de audio. Los cuatro extractos de Wikimedia Commons se recortaron y normalizaron a MP3 sin los metadatos de origen. La TV solicita el archivo al servidor cuando se activa su ronda, con una petición autenticada que caduca al cerrar el tiempo. Al activar el sonido, la TV intenta reproducirlo automáticamente y ofrece un botón para repetirlo mientras quede tiempo. El móvil permite responder. La autoría, la ficha y la licencia aparecen al revelar. [Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)
- Para programar el banco de vídeo, marca **¿Qué pasará?** como obligatoria y reserva una prueba de vídeo. El banco contiene dos escenas de Wikimedia Commons, con fragmento y desenlace MP4 independientes. La TV reproduce el fragmento antes de abrir el tiempo de respuesta. Los cuatro posibles finales aparecen al comenzar las respuestas y el fragmento se puede repetir si queda tiempo. El servidor autoriza el archivo del desenlace durante la solución y muestra la ficha, la autoría y la licencia en esa fase. [Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.es)
- Las pruebas generadas incluyen una distribución exacta de formatos y dificultad, una política de repetición por huellas y un cálculo de duración que reserva bienvenida, introducciones, respuesta, revelaciones y descansos. El tiempo real puede variar por pausas, ampliaciones, saltos y esperas de voz.
- La voz de la TV usa síntesis del navegador con una voz local es-ES cuando está disponible. Los subtítulos permiten seguir la narración y los avisos se generan durante la sesión. Las imágenes se componen en la interfaz, el audio usa Web Audio y las secuencias visuales se reproducen por fotogramas en pantalla.
- Firebase exige el plan Blaze para Cloud Storage y para desplegar Cloud Functions. Este bloque usa Firestore y una ruta de Next.js con recursos generados por código. [Requisitos de Cloud Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) · [Cloud Functions para Firebase](https://firebase.google.com/docs/functions/get-started)

## Configuración

1. Configura Firebase Auth y Firestore para un entorno de prueba. Habilita Google para Studio y autenticación anónima para TV y participantes. Para ejecución con credenciales, establece `CONTEST_FIREBASE_CLIENT_EMAIL` y `CONTEST_FIREBASE_PRIVATE_KEY` con una cuenta de servicio del mismo proyecto que la aplicación web. Guárdalas como variables privadas.
2. Aplica `firestore.rules` al entorno de prueba. Para el emulador, reglas y servicios se cargan desde `firebase.json`.
3. Abre Studio, entra en **Generador de concursos IA**, indica nombre y ajusta las distribuciones. Genera un trabajo de prueba. Cuando esté preparado, abre el mando y la TV, activa el sonido y accede al QR desde otro navegador o móvil antes de iniciar la partida.
4. Para probar el borrado, vuelve a **Generador de concursos IA** y pulsa **Borrar concurso** en el concurso ficticio. Cancela primero para comprobar que la partida sigue abierta. Repite, confirma y comprueba que la tarjeta desaparece y que los enlaces de TV y móvil dejan de abrir la partida.
5. Si tienes un proveedor autorizado, configura `CONTEST_AI_PROVIDERS` con el orden deseado y `CONTEST_AI_ALLOWED_UIDS` con las cuentas permitidas. Las opciones son `gemini`, `openai`, `compatible` y `ollama`. Usa un modelo que admita salida JSON estructurada. Ollama debe estar ejecutándose en el mismo equipo que Next.js. El selector de IA orienta el vocabulario de las pruebas y la preferencia entre los temas documentados habilitados, según el tema y el público. Las operaciones y las soluciones se calculan y validan en código.
6. Habilita en el servidor únicamente los proveedores y modelos cuya facturación hayas autorizado. El límite de 1 a 3 peticiones por ejecución acota los reintentos y cada llamada limita la longitud de salida. El límite de trabajos nuevos es de cinco al día por cuenta. Por defecto está disponible la generación local.

### Prueba automatizada con emuladores

Arranca Firebase CLI con Java 21 y usa el proyecto aislado:

```powershell
firebase emulators:start --only auth,firestore --project demo-noshe-generador
```

En otra terminal, desde el repositorio:

```powershell
$env:NEXT_PUBLIC_CONTEST_USE_EMULATORS = 'true'
$env:NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'demo-noshe-generador'
$env:NEXT_PUBLIC_FIREBASE_API_KEY = 'fake-key'
$env:NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = 'demo-noshe-generador.firebaseapp.com'
$env:NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET = 'demo-noshe-generador.appspot.com'
$env:NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID = '1234567890'
$env:NEXT_PUBLIC_FIREBASE_APP_ID = '1:1234567890:web:demo'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
npm run dev -- --port 3013
```

Con las mismas variables de proyecto y emuladores, ejecuta `node --test tests/generator.integration.mjs` en otra terminal. La prueba usa exclusivamente datos ficticios y comprueba la generación de 30 pruebas, la duración de 90 minutos, la distribución multimedia, los permisos, la reanudación, la cancelación, el acceso a la fase visible, el envío de respuestas, la pausa, la puntuación ante transiciones simultáneas, las respuestas equivalentes, los empates de Top 10 y La conexión oculta, la publicación de fuentes y categorías al revelar, la opción de reutilización, la proyección y puntuación por pista visual y la publicación de créditos de las fotografías y los permisos por fase de los clips de audio y vídeo, incluida la separación entre fragmento y desenlace. También verifica la autorización y el reintento del borrado, el cierre de enlaces y la limpieza de equipos y respuestas de partidas anteriores.

## Seguimiento por fases

| Fase | Estado |
| --- | --- |
| 1. Análisis | Inventario de catálogo, esquemas, persistencia, reglas y pantallas completado. |
| 2. Infraestructura | Orquestador persistente, cancelación, reanudación, proveedores configurables e historial de huellas. Pendientes el presupuesto monetario real, la observabilidad y un trabajador con recuperación automática al vencer el bloqueo. |
| 3. Mecánicas | Trece generadores y un primer banco de astronomía y ciencia con referencias. Pendientes el resto del catálogo, más temáticas, edades y restricciones avanzadas. |
| 4. Multimedia | Recursos originales en el navegador y pistas SVG progresivas generadas en servidor y bancos locales de fotografías, grabaciones y vídeos con licencia CC0. Pendientes más fuentes con licencias o descarga durante la generación, comprobación y sustitución de referencias, procesamiento y almacenamiento privado. |
| 5. Sorpresa | Generación y juego con protección de datos verificada en reglas y borrado de concursos generados por su propietario. Queda pendiente el abandono explícito del modo para entrar en un editor. |
| 6. Presentador | Voz local, subtítulos, seis estilos de bienvenida, reglas, lectura, revelación y avisos. Pendientes TTS externos, narraciones pregeneradas y mezcla de música y efectos. |
| 7. Presentación | Máquina de estados autónoma, mando, QR, recuperación y fases sincronizadas. Quedan el modo asistido, soporte para mecánicas de varias etapas y validación en TV y móviles físicos. |
| 8. Corrección | Corrección determinista, clasificación y comentarios al revelar. Pendientes puntuación parcial, respuestas abiertas, votación, historial auditable y revisión de incidencias. |
| 9. Integración | Compilación, lint y doce casos de integración con Firebase Emulator. En Chrome se comprobó que cancelar el borrado conserva el concurso y que confirmarlo retira la tarjeta y cierra una TV ya conectada. En Chrome, acceso desde Studio, QR, envío móvil, reconexión y revelación verificados con perfiles separados. En Chrome móvil también se comprobaron el envío de Top 10 con su fuente al revelar, y la selección y edición de grupos de La conexión oculta con pausa, recarga y revelación. Para las pistas visuales se comprobó la carga de las dos imágenes y de la solución, la recuperación de la segunda pista al recargar y la puntuación final. En Chrome móvil también se verificó la carga de la fotografía local, la respuesta alternativa y la atribución al revelar. En Chrome TV se verificaron la reproducción automática del audio, la pausa, la continuación, la repetición y los créditos al cerrar. Para ¿Qué pasará? se comprobó el fragmento en la TV simulada, la pausa, la apertura de opciones tras el vídeo y la reproducción del desenlace con sus créditos. Pendientes comprobar proveedores externos, reproducción y accesibilidad en dispositivos físicos, carga y configuración del entorno de destino. |
| 10. Primer concurso definitivo | Pendiente de completar las fases necesarias y recibir autorización expresa para generarlo. |
