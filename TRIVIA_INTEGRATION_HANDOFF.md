# Importación de concursos a Studio

Actualización del 14 de diciembre de 2026. **Importación convencional y Host sorpresa limitado comprobados en Firebase Emulator y Chrome.** La confirmación atómica devuelve `imported` con `ready:false`. En convencional crea un borrador editable y en sorpresa una ficha protegida. Solo se admite sorpresa en el ensayo local descrito en NEXT_MODEL_TASKS. Sin despliegue.

## Contrato de la API v1

Se requiere `Authorization: Bearer <Firebase ID token>` en cada operación. La gestión requiere una cuenta registrada. Usar una sesión Firebase del propietario y mantener el token fuera de los mensajes, enlaces y repositorio. La inicialización Admin se centraliza en `src/lib/contest-generator/firebase-server.ts`. El servidor necesita la configuración de Firebase de `.env.example`, el bucket correcto y un ejecutable `ffmpeg` en PATH con permiso para crear procesos. No se ha comprobado su disponibilidad en Vercel. El [servidor MCP y su cliente OAuth](TRIVIA_MCP_INTEGRATION.md) comparten estos servicios mediante rutas distintas. El token de Studio no sirve como Bearer MCP. La conexión real desde ChatGPT sigue pendiente.

| Método y ruta bajo `/api/import/` | Entrada y resultado |
|---|---|
| `GET catalog`, `GET schema` | Plantillas, mecánicas, valores de partida, forma del manifiesto y claves multimedia. |
| `POST drafts` | JSON `{"requestId":"ensayo_local_0001"}`. Usar de 16 a 128 caracteres alfanuméricos, guion o guion bajo. Se reserva una vez por propietario y clave. Devuelve `id`. |
| `POST assets?id=…` | Cuerpo binario con MIME real, sin multipart. Devuelve `id` del recurso, `status:"uploaded"` y `validated:false`. Una subida idéntica en la misma reserva conserva su identificador. |
| `PUT drafts?id=…` | Manifiesto completo. Reemplaza el anterior mientras siga en borrador. Una sorpresa no admite degradación a modo convencional. |
| `POST validate?id=…` | Sin cuerpo. Devuelve `revision` opaca e `issues` con `code` y, si procede, `testIndex` desde cero. Corregir todo error antes de confirmar. Repetir tras editar. |
| `POST finalize?id=…` | Confirmación descrita abajo. Revalida el manifiesto y los bytes. Devuelve `{id,status:"imported",contestId,ready:false}`. Si se pierde la respuesta, repetir con la misma reserva. |
| `GET drafts?id=…` | Devuelve el estado y, si está confirmado, el identificador de Studio. El recibo describe la importación original. No recrea un concurso que el usuario haya borrado posteriormente. |
| `GET media?ref=…&session=…` | Devuelve bytes privados, nunca una redirección. Requiere el ID de documento de sesión, no el código de seis cifras. Sin `session` solo se permite la vista previa al propietario convencional. |

Un token ausente o inválido produce 401 y una cuenta anónima que intenta gestionar borradores recibe 403. Otro propietario o un medio no disponible reciben 404. Una revisión obsoleta o un borrador cerrado causan 409. Un archivo excesivo o incompatible produce 413 o 415. Los errores de confirmación por contenido, sorpresa o revisión editorial producen 422. Un fallo de infraestructura devuelve 503. Consultar el recibo tras fallos de red. Nunca crear un nuevo `requestId` para reintentar la misma importación.

### Ejemplo convencional mínimo sin archivos

```json
{
  "schemaVersion": 1,
  "contest": {
    "name": "Ensayo técnico",
    "subtitle": "Edición local",
    "surprise": false,
    "participants": {
      "mode": "team",
      "teamSize": 4,
      "allowTeamCreation": true,
      "requireName": true,
      "showLeaderboard": true,
      "allowLateJoin": true
    }
  },
  "pilot": {
    "question": "¿Qué figura tiene tres lados?",
    "answers": {"A":"Círculo","B":"Triángulo","C":"Cuadrado","D":"Pentágono"},
    "correctOption": "B",
    "duration": "1",
    "participationMode": "team"
  },
  "tests": [
    {
      "libraryId": 27,
      "content": "En una caja hay 6 filas de 7 fichas. ¿Cuántas fichas contiene?",
      "solution": "42",
      "duration": "4",
      "points": 3,
      "participationMode": "inherit",
      "assets": {}
    }
  ]
}
```

`participants` es opcional. Si se proporciona, incluir las seis propiedades. `mode` admite `team`, `individual` u `oral`. `teamSize` admite 2 a 5 o `null`. La conversión aplica los nombres de opción españoles del editor. La prueba admite también `inherit`. La piloto tiene sus propias opciones y modalidad y se guarda fuera del recuento. El manifiesto admite 1–37 pruebas distintas, 300 000 bytes, campos de contenido y solución de hasta 16 000 caracteres cada uno, 32 referencias por prueba y 128 en total. Duración en minutos como cadena, `"0"` sin temporizador, `""` predeterminado de la mecánica. Puntos enteros entre 1 y 100, sujetos a las restricciones de la prueba. El registro `fixedSeconds` y `fixedPoints` de `src/lib/import-converter.ts` aplica las reglas creativas fijas. Los demás valores son configurables.

Tras validar, el cuerpo de confirmación para el ejemplo es `{"revision":"<valor devuelto>","editorialChecked":true,"evidence":{}}`. Para un manifiesto con medios incluir una entrada por identificador real. El ejemplo siguiente ilustra la estructura sin certificar recursos reales.

```json
{
  "revision": "<valor devuelto>",
  "editorialChecked": true,
  "evidence": {
    "<id del archivo>": {
      "source": "Procedencia documentada y fecha",
      "permission": "Licencia o autorización para el uso",
      "transformation": "Descripción de la preparación",
      "playbackChecked": true
    }
  }
}
```

Estos campos son declaraciones del importador autorizado. Solo enviarlos tras realizar las comprobaciones. La API exige las declaraciones, pero no puede deducir la titularidad, exactitud factual, ausencia de pistas en fotogramas o metadatos, dificultad ni calidad del contenido. Confirmar con nombre de archivo neutro y sin metadatos reveladores. En convencional se entregan los bytes originales. En sorpresa solo se entrega una copia recodificada.

### Adaptadores y recursos

`content`, `solution` y, si se usa, `details` son cadenas. Serializar exactamente una vez cada objeto o lista interna. `assets` es un mapa de campo a identificador devuelto por la subida del mismo borrador. El servidor rechaza claves desconocidas, tipos erróneos, medios repetidos y campos externos que intenten fijar documentos o URLs. La muestra ejecutable de las 37 mecánicas está en `tests/import-fixture.cjs`. Sus identificadores de prueba se sustituyen por los devueltos en la subida.

| Prueba | Contrato particular |
|---|---|
| 1, 2 | Dos imágenes distintas en `logoMysteryImageUrl` y `logoSolutionImageUrl`. Solución textual. |
| 3, 4, 9, 11, 13, 22, 27 | Texto y solución. En 4 dos líneas, en 9 anagrama de nueve letras o más, en 22 entero y en 27 resultado numérico. |
| 5 | `details` contiene `orderingItems` con cinco objetos `{letter,year,label}`. A–E, años distintos de cuatro cifras como texto. Vídeos `orderingItems.A` a `orderingItems.E`. Solución en orden cronológico, por ejemplo `E-D-C-B-A`. |
| 6, 16 | Audio `mediaUrl` y solución. En 6 duración redondeada de 40 s, en 16 entre 30 y 60 s. |
| 7, 15, 33, 34 | En 7 letra y temática separadas por salto de línea. En las otras tres, categoría en `content`. |
| 8 | Opciones A–D como objeto en contenido, solución de una letra. Vídeos `whatNextPreviewUrl` y `mediaUrl` completo de 60–120 s. |
| 10 | `details` con `cinemaItems` de siete objetos `{letter,movieTitle}`. Vídeos `cinemaItems.A` a `cinemaItems.G`. |
| 12, 17, 26 | Imagen `mediaUrl` opcional en 12 y 17, obligatoria en 26. En 12 se admite enunciado solo visual. Adjuntar la explicación de 26 a la solución. |
| 14 | Vídeo `mediaUrl`. Contenido y solución con objetos `{first,second}`. En importaciones el botón de Host abre las preguntas y el plazo después del vídeo. |
| 18 | `content` vacío, verso en solución, audios `mediaUrl` y `completeSong`. El segundo se serializa con los nombres históricos del editor y requiere iniciar canción completa en solución. |
| 19 | Contenido con `letters` A–E y `numbers` 1–5. Solución de A–E a cinco dígitos distintos como cadenas. |
| 20 | Objeto con `clues` de cuatro entradas `{kind:"text",text}` o `{kind:"image",imageAlt?}`. Las imágenes se enlazan mediante `clues.0` a `clues.3` según posición. |
| 21 | Imagen `mediaUrl` y solución `latitud,longitud`. La verificación de Sevilla y de la procedencia corresponde a la revisión editorial. |
| 23 | Lista de tres a cinco objetos `{price}`. Una imagen por fila en `products.0` hasta `products.4`. Los importes aparecen en solución. |
| 24, 25 | Contenido `{question,answers}` con A–D y solución de una letra. Solo 25 permite imágenes `images.A` a `images.D`. 24 se importa en texto. |
| 28, 29, 32 | Una línea por equipo. En 32 palabra y seis prohibidas separadas por barras verticales. Verificar cantidad al cerrar inscripciones. |
| 30 | Contenido vacío, identidad en solución e imágenes `silhouetteUrl`, `blurredUrl`, `solutionUrl`. |
| 31 | Tema en contenido, diez líneas de solución con alias separados por barras verticales. |
| 35 | Solución de tres líneas, cada una con categoría y cuatro palabras separadas por barras verticales. Las instancias históricas de cuatro grupos se conservan. |
| 36 | Objeto con cuatro `clues` de forma `{text,imageAlt?}`. Imagen opcional en `clues.0` a `clues.3`. Solución de cuatro dígitos como texto. |
| 37 | Vídeo `mediaUrl`, una o más respuestas aceptadas por líneas en solución. |

Los MIME admitidos son `image/png`, `image/jpeg`, `image/webp`, `audio/wav`, `audio/mpeg` y `video/mp4`, con tamaño positivo menor de 50 MiB. FFmpeg lee por entrada estándar con formato fijado, sin abrir URL externas. Usar MP4 apto para lectura secuencial. Un archivo válido que requiera búsqueda aleatoria podría ser rechazado. Se comprueba decodificación, no compatibilidad universal de códecs. La subida y la transacción son operaciones distintas. Un fallo al guardar metadatos puede dejar bytes huérfanos. El enlace se limita al documento y prueba originales. Las copias actuales de Studio no reasignan enlaces privados.

## Reproducción del ensayo aislado

Usar Java 21, Firebase CLI y FFmpeg. En esta máquina Java 21 está en `C:\Users\pablo\AppData\Local\Temp\noshe-qa-catalogo\jdk-21.0.13.1+2-jre`. Con su directorio bin primero en PATH, iniciar desde el checkout en una terminal.

```powershell
firebase emulators:start --only 'auth,firestore,storage' --project demo-noshe-generador --config firebase.import-qa.json
```

Ejecutar las pruebas en una segunda terminal del checkout.

```powershell
$env:NEXT_PUBLIC_FIREBASE_PROJECT_ID='demo-noshe-generador'
$env:NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET='demo-noshe-generador.appspot.com'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8188'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9198'
$env:FIREBASE_STORAGE_EMULATOR_HOST='127.0.0.1:9298'
node --test --test-isolation=none tests/import-drafts.integration.cjs
node --test --test-isolation=none tests/connections.rules.integration.mjs
node --test --test-isolation=none tests/catalog-defaults.test.cjs tests/emoji-name.test.cjs
```

El ensayo invoca los manejadores de Next con objetos Request, utiliza Auth, Firestore y Storage Emulator y crea dos PNG, un WAV de 40 s y un MP4 sintéticos mediante FFmpeg. Las imágenes de color, el tono y la señal de vídeo solo sirven para comprobar transporte y reproducción técnica. El ensayo no prueba HTTP desplegado, navegador, red física ni derechos de archivos externos. Ejecutar `npm run lint` y `npm run build` en una terminal independiente. Al terminar, detener únicamente los emuladores iniciados para este ensayo. El cliente de navegador requiere los indicadores de QA y los puertos indicados más abajo.

## Historial privado de contenido

Cada importación confirmada escribe una sola entrada en `contentHistory/{ownerId}/contests/{contestId}`, en la misma transacción que el recibo y el concurso. Al confirmar, el contenido se considera utilizado para planificar futuras ediciones, aunque aún no se haya jugado. Borrar la ficha o terminar la partida conserva las huellas. Los borradores abandonados y las confirmaciones fallidas quedan fuera. No se guarda texto, nombre de archivo, URL, identidad editorial en claro ni material de partida en el índice. Firestore reserva el acceso a Admin. El historial es consultivo y la aplicación permite coincidencias cuando el contexto lo justifica.

### Operación para el agente

`POST /api/import/history?id=<draftId>` sin cuerpo. Requiere el Bearer de una cuenta registrada distinta de la cuenta propietaria. El servidor comprueba un documento de Admin en `importAgentGrants/{uidDelAgente}` con `ownerId`, `enabled: true` y `expiresAt` como Timestamp futuro. El permiso se comprueba en cada solicitud y de nuevo al terminar la comparación o al escribir. No hay un endpoint público de alta de permisos. El agente usa la misma API de catálogo, borradores, subida, validación y confirmación. Sus borradores pertenecen al propietario autorizado y llevan el UID del agente. El propietario y los demás agentes carecen de acceso de edición a esos borradores. El ID de reserva se deriva del propietario, agente y clave de solicitud. Los borradores convencionales del propietario siguen funcionando con su reserva habitual.

1. Reservar un borrador, subir los recursos y guardar el manifiesto.
2. Consultar el historial. Devuelve `revision`, `issues` y, si el candidato es válido, `findings`. Cada hallazgo tiene `code`, `testIndex` desde cero o `null` para la piloto, y `field` cuando corresponde a un recurso candidato. La respuesta nunca incluye las huellas, la procedencia de la coincidencia ni contenido anterior.
3. Editar y volver a consultar cuando proceda. Validar y confirmar con las evidencias del flujo habitual. La consulta observa las importaciones ya confirmadas a medida que lee el índice. No reserva la exclusividad de un contenido ante dos concursos distintos que se confirmen a la vez.

| Código | Interpretación |
|---|---|
| `exact_test` | Coincide la prueba normalizada. Las combinaciones equivalentes se comparan según su estructura. Los medios que definen una pregunta aportan sus huellas cuando existen. |
| `exact_question` | Mismo enunciado normalizado o combinación equivalente de pregunta. |
| `exact_bytes` | SHA-256 de los bytes originales iguales, aun si el recurso se asocia a otra mecánica. |
| `possible_entity`, `possible_answer` | Reaparece una entidad, alias o respuesta significativa. El agente revisa el contexto. Una categoría genérica o la mecánica por sí solas quedan fuera. |
| `possible_resource` | Misma identidad editorial declarada. Puede corresponder a otra recodificación o edición. |

Se aceptan `tests[i].history.entities` con `{kind,id,aliases?}` y `tests[i].history.media` como mapa de campo multimedia a identidad estable `espacio:id`. Ejemplo para una versión recodificada de una canción.

```json
{"entities":[{"kind":"song","id":"fonoteca:tema-42","aliases":["Título alternativo"]}],"media":{"mediaUrl":"fonoteca:fragmento-42"}}
```

Mantener los identificadores al recodificar. Declarar entidades separadas en mezclas, títulos alternativos de películas o series y pistas que comparten personaje. La coincidencia editorial depende de esos datos. La comparación no reconoce fonogramas, imágenes o vídeos transformados por similitud perceptiva sin una identidad común.

### Incorporación de concursos manuales

`backfillConventionalHistory` acepta únicamente IDs concretos, comprueba propietario y modo convencional y puede ejecutarse en simulación. El ejecutable `scripts/backfill-content-history.cjs` exige el proyecto ficticio y el emulador. Usar `--apply` solo tras revisar los recuentos en simulación.

```powershell
node scripts/backfill-content-history.cjs --project demo-noshe-generador --owner <uid-ficticio> <id-concurso>
node scripts/backfill-content-history.cjs --project demo-noshe-generador --owner <uid-ficticio> --apply <id-concurso>
```

Se incorpora contenido textual o estructurado reconocido y se omiten concursos ya registrados. Las antiguas URL sin bytes verificados no se descargan ni se usan para deducir huellas. La salida contiene recuentos. Para aplicar el contrato de servidor a datos reales será necesario autorizar expresamente el mantenimiento, revisar el conjunto de IDs y ejecutar con credenciales Admin en el entorno acordado.

### Verificación del historial

Pasaron 16 pruebas unitarias, 10 de integración y reglas en los emuladores, TypeScript, lint y build. El ensayo del historial cubre borradores fallidos, importaciones simultáneas del mismo y de distintos borradores, separación de agentes y propietarios, revocación, coincidencias SHA-256, identidad editorial con bytes distintos, conservación al eliminar fichas convencionales y sorpresa y reconstrucción idempotente en datos ficticios. El despliegue y la incorporación de datos reales quedan fuera de este ensayo.

### Integración MCP y OAuth

El agente OAuth tiene un identificador estable por propietario, emisor y cliente. La sesión de Google se usa al autorizar, sin entregarla al agente. El agente no puede operar partidas. La consulta MCP registra el informe por revisión solo en servidor y nunca permite consultar hallazgos desde el chat. La importación conserva revisión, comprobación de medios, transacción e idempotencia. Consultar [contratos, permisos, límites y procedimiento de alta](TRIVIA_MCP_INTEGRATION.md).

## NEXT_MODEL_TASKS

Completados el transporte, las diez herramientas, OAuth con CIMD y cliente preconfigurado, CORS, FFmpeg graceful fallback y la transferencia binaria. Se añadió compatibilidad con ChatGPT CIMD (`client_id_metadata_document_supported`), cabeceras CORS para `chatgpt.com`, degradación elegante de FFmpeg para Vercel y `maxDuration = 60` en rutas críticas. TypeScript, lint y build pasaron. No se ejecutaron las pruebas de emulador. No se probó una conversación real. Ver [procedimiento, viabilidad y spoilers](TRIVIA_MCP_INTEGRATION.md#compatibilidad-con-chatgpt--diciembre-de-2026).

- **SIMPLE · GPT-6.2 Sol.** Con autorización del usuario: desplegar a Vercel, configurar variables MCP y seguir [el procedimiento de conexión](TRIVIA_MCP_INTEGRATION.md#primera-conexión-real). Registrar resultados: client_id CIMD, redirect_uri, dominio de archivos, versión del protocolo. Ampliar pruebas con variantes.
- **STANDARD · GPT-6.2 Sol.** Adaptar `tests/mcp.integration.mjs` al flujo CIMD simulado. Ampliar con renovación, revocación y ficha protegida. Comprobar CORS y preflight. Reproducir incidencias de `surprise-session.ts`.
- **COMPLEX · revisión avanzada.** Implementar servicio multimedia con FFmpeg fuera de Vercel. Diseñar generador confidencial para sorpresa estricta. Evaluar `private_key_jwt` como método CIMD. Revisar límites de tráfico, retención y caducidad. Mantener el bloqueo de sorpresa.

### Host manual sorpresa en QA · contrato vigente del 14 de diciembre

La [matriz de permisos, datos, archivos y criterios](DEVELOPMENT_HANDOFF.md#next_model_tasks) describe el núcleo implementado. El contrato de importación v1 y la revisión editorial siguen vigentes. Usar `contest.surprise=true` desde la primera escritura. Ejecutar la importación desde un proceso autorizado separado de las pantallas de juego. El proceso que prepara y envía el manifiesto necesariamente conoce su contenido. No pegar el manifiesto o las evidencias en el navegador de un jugador.

- `GET /api/import/schema` proporciona `surpriseLibraryIds`. En el ensayo la lista cubre los 37 IDs y la piloto va aparte. Fuera del ensayo devuelve una lista vacía. Se admite omitir `participants` o configurar `mode:"team"` con `allowTeamCreation:true`. La modalidad individual puede configurarse por prueba. Pasito oral queda fuera. La patata caliente se importa con modalidad oral.
- Validar y confirmar igual que en el ejemplo convencional. Los errores específicos son `surprise_mode_not_ready`, `surprise_unsupported`, `surprise_participation_unsupported` y `surprise_media_invalid`. La confirmación incompatible devuelve 422 sin ficha jugable. La confirmación correcta es idempotente y devuelve `imported` con `ready:false`. El valor `ready` reserva la certificación de un ensayo de juego completo. La disponibilidad de la sala y de sus pantallas se decide a partir de la sesión, la fase y los permisos.
- El título neutro, las fechas, el número de pruebas y la sesión abierta se consultan desde Mis concursos. La ficha protegida sustituye al editor. No ofrece clonación, miniaturas ni vista previa. La duración puede depender de acciones manuales y no se calcula una estimación.
- Los originales se mantienen privados. FFmpeg genera PNG, WAV o MP4 con H.264 y AAC cuando hay audio. La conversión limita la salida a menos de 50 MiB y el proceso a 30 segundos. Un archivo válido en modo convencional puede exceder esos límites al recodificar. Comprobar también el contenido visible y audible. La eliminación de etiquetas no elimina un título impreso dentro de un fotograma.

### Operaciones de sesión

`POST /api/surprise` recibe JSON de hasta 2048 bytes con el mismo encabezado Bearer de Firebase. Respuesta privada sin caché. Los comandos de gestión requieren cuenta registrada propietaria. El código de seis cifras sirve para entrar en la sala y es distinto del ID de documento que se usa en los comandos. La API permanece cerrada fuera del entorno permitido.

| Acción | Parámetros además de `action` | Resultado y control |
|---|---|---|
| `open`, `delete` | `contestId` | Abrir devuelve `{id,accessCode}` y recupera una sala abierta. Eliminar rechaza una sala activa. Al eliminar se borran ficha, contenido privado convertido y asociaciones de medios. El recibo, los objetos de Storage y sesiones anteriores requieren retención y limpieza aparte. |
| `resolve` | `code`, `role:"player"` | Devuelve `{id,status,settings}`. Registro temporal si la sala lo permite. Ser admitido no otorga lectura de la fase hasta incorporarse como participante. |
| `invite`, `revoke` | `sessionId` | Host genera un secreto aleatorio de 256 bits de uso único por dos minutos o invalida la vinculación. Una TV a la vez. |
| `resolve` de TV | `code`, `role:"tv"`, `ticket` al vincular | Identidad anónima independiente. Al recargar se comprueba el mismo UID sin ticket. También existe `redeem` con `sessionId,ticket`. Una cuenta de Studio no puede canjearlo. |
| `opening`, `pilot` | `sessionId,revision` y para apertura `screen` | Secuencia `lobby`, `welcome`, `rules`, piloto sin puntos. |
| `activate`, `replay`, `test`, `answers`, `solution` | `sessionId,revision`, más `testId` para activar | Solo permite la prueba siguiente. Si aparece el descanso se confirma la misma activación para continuar. Repetir la introducción no abre la pregunta. El cierre habilita leer respuestas antes de mostrar la solución. |
| `nextClue`, `timer`, `media`, `board`, `qr` | `sessionId,revision` | Pasar de pista tras cierre si corresponde, pausar o reanudar plazo, pausar o reanudar medios en TV, alternar marcador o QR. |
| `review`, `score`, `winners`, `advanced` | `sessionId,revision` y, respectivamente, `answerId,points`, `teamId,points` o sin campos adicionales en las dos últimas | Revisión de una respuesta, ajuste manual entero de −100 a 100, confirmación de los aciertos de Pasito o de los resultados del anuncio. |
| `finish` | `sessionId,revision` | Finaliza y retira contenido y emparejamiento pendiente. No admite más comandos de juego. |

El cliente escucha `sessions/{sid}/stage/current` y obtiene `revision` de esa instantánea. Una fase incompatible o revisión caducada produce 409. Volver a consultar el estado antes de reintentar un cambio de puntos. El servidor no admite payloads que sustituyan la proyección desde el Host. La aplicación usa `POST` para las acciones y el SDK de Firestore para equipo, pertenencia, envío de respuestas y escucha de cambios. Las reglas bloquean la modificación directa del estado y del marcador protegido.

Ejemplo de un cierre de respuestas, con datos ficticios que se sustituyen por la sesión y revisión vigentes.

```json
{"action":"answers","sessionId":"sesionDeEnsayo","revision":8}
```

### Operaciones añadidas para las mecánicas

Los comandos de Presentador usan la revisión vigente de `stage/current` y se validan en una transacción. Las dos operaciones de jugador consumen el turno o registran el intento bajo su identidad de Firebase. El Host que se incorpora como capitán puede usar esas operaciones en su móvil bajo las mismas reglas.

| Operación | Parámetros | Efecto |
|---|---|---|
| `nextClip` | `sessionId,revision` | Publica el siguiente clip después de su plazo de 20 s. Conserva los índices al recargar. |
| `openQuestions` | `sessionId,revision` | Abre opciones de 8 o preguntas de 14 y fija el plazo. |
| `playResolution` | `sessionId,revision` | Habilita en solución el vídeo completo de 8 o el audio completo de 18. |
| `cinemaLetter` | `sessionId,revision,answerId,letter` | Marca o desmarca un acierto revisado. Para aplicar puntuación de Cinéfilos, usar `review` con `points:"cinema"`. |
| `listWord`, `listAward` | `sessionId,revision`. `listWord` añade `answerId,valid` | Revisa palabras y confirma el máximo de respuestas válidas distintas. |
| `topTenGuess`, `topTenAward` | Jugador con `sessionId,value`. Host con `sessionId,revision` | El jugador obtiene sus aciertos en el documento de su equipo o UID. El Host confirma tras cerrar. |
| `startTurn`, `closeTurn` | `sessionId,revision`. Para iniciar, `performerUid` | Abre o cierra consigna y plazo del intérprete. |
| `startAuction`, `auctionMove`, `auctionBid` | Host con `sessionId,revision`. Para un movimiento, `turnId,value`. El móvil usa `sessionId,turnId,value` | Inicia la subasta y registra la puja vigente. Cero representa retirada. |
| `auctionChallenge`, `auctionCount`, `auctionLost` | `sessionId,revision` | Dirige el reto de 30 s y valida manualmente cada respuesta oral. |
| `startPotato`, `passPotato`, `tickCompetition` | `sessionId,revision` | Inicia el reloj privado, pasa al siguiente equipo o resuelve un vencimiento. El reloj no se envía al cliente. |

Al pie de la letra y ¿Qué pasará? requieren un comando explícito de reproducción tras mostrar la respuesta. A lo Picasso, Cine para sordos y Tabú necesitan al menos una consigna por equipo inscrito. Los archivos deben cumplir los formatos de importación y la revisión editorial aplicable. La matriz del catálogo recoge qué caminos se probaron en navegador.

### Repetir el recorrido

1. Iniciar los tres emuladores con la configuración de [ensayo aislado](#reproducción-del-ensayo-aislado). Usar el proyecto y bucket ficticios y los puertos exactos de esa sección. Ejecutar los ensayos directos de Node sin definir `CONTEST_SURPRISE_QA`. El caso que lo necesita lo activa y restaura por sí mismo.
2. En la terminal de Next usar las cinco variables anteriores y las variables públicas del [recorrido de navegador](#recorrido-de-navegador-del-14-de-diciembre-de-2026). Añadir `$env:CONTEST_SURPRISE_QA='true'` solo a ese proceso antes de ejecutar `npm run dev -- --hostname 127.0.0.1 --port 3188`. Para desarrollo QA se deshabilitó la caché persistente de Turbopack tras reproducir recargas continuas al restaurar la sesión. No habilitar esa configuración en producción.
3. Abrir Chrome headless con perfil desechable y puerto de depuración 9318 como se indica más abajo. Con Node 24, FFmpeg y Python con OpenCV y NumPy, ejecutar por separado en otra terminal las órdenes siguientes. El ensayo del generador necesita las variables de los emuladores en esa terminal.

```powershell
node tests/import-browser.integration.mjs --surprise --scan-qr --catalogue --sequences
# Recorridos reducidos
node tests/import-browser.integration.mjs --surprise --scan-qr --standard
# Listas, turnos, subasta y patata
node tests/import-browser.integration.mjs --surprise --turns
node tests/import-browser.integration.mjs --scan-qr
$env:NEXT_PUBLIC_CONTEST_IMPORT_QA='true'
node --test --test-isolation=none tests/generator.integration.mjs
```

4. Para probarlo a mano, abrir la ficha protegida y entrar en Presentador. Usar «Vincular TV» y «Abrir TV en otra pestaña», o copiar el enlace completo a otro dispositivo. La TV quita el fragmento después de confirmar la vinculación y conserva su identidad de pantalla al recargar la misma pestaña. El QR de jugadores es independiente. El propietario puede entrar con su sesión desde el móvil y otro perfil puede formar un equipo rival. [Procedimiento para proyectar por HDMI](TRIVIA_MCP_INTEGRATION.md#proyectar-en-tv-desde-el-mismo-ordenador).

### Resultados de esta entrega

| Comprobación | Resultado |
|---|---|
| `tests/catalog-defaults.test.cjs` y `tests/emoji-name.test.cjs` | 15 superadas. Incluyen campos por fase en los 37 adaptadores, versiones históricas y barrera de producción. |
| `tests/import-drafts.integration.cjs` y `tests/connections.rules.integration.mjs` | 9 superadas en emuladores. Incluyen persistencia idempotente, medios por fase, metadatos de origen, acceso directo denegado, revocación de TV, consigna por intérprete, progreso propio del Top 10, puja de un turno distinto y concurrencia entre pase y vencimiento de La patata caliente. |
| `tests/generator.integration.mjs` | 2 superadas para rutas antiguas y acceso del propietario a concursos autónomos guardados. |
| Chrome sorpresa | El recorrido específico de 13 pruebas y piloto terminó con La lista, Top 10, las tres mecánicas de actuación, La subasta y La patata caliente. Se recibió un trazo de cada intérprete en TV. La consigna se retiró al cerrar el turno. El reloj oculto mantuvo su vencimiento después de recargar el Presentador. El catálogo registra la cobertura adicional por prueba. |
| Chrome catálogo sorpresa | 37 de 37 y la piloto en recorridos complementarios. El recorrido estándar de 28 y piloto cerró la partida con 38 puntos de Equipo QA y 2 de Rivales QA. En Yo a ti te conozco se comprobaron las tres referencias por fase, las respuestas de ambas pistas y un punto confirmado para la imagen borrosa. |
| Chrome secuencias sorpresa | Siete clips de Cinéfilos y cinco de El orden de los factores con medios de 720p. Se comprobó una sola descarga por turno, el rechazo de los clips futuros, el mosaico de cinco vídeos al abrir respuestas y la liberación al pasar de fase. |
| Chrome convencional | Importación y comprobación de los 37 documentos y piloto. Se jugaron seis y la piloto, con QR, dos móviles, medios, recuperación, cierre y 4 puntos. Comprobada cancelación y liberación de vista previa privada. |
| Calidad local | `npx tsc --noEmit`, `npm run lint` y `npm run build` correctos. Sin despliegue. |

La prueba automatizada usa Chrome con CDP, pantallas móviles emuladas y una activación de reproducción en la TV. Comprueba avance del tiempo de reproducción. Faltan cámara, audio y pantallas físicas, reproducción tras recarga en el instante exacto y el resto de variantes. Los resultados de cada mecánica figuran en la matriz del catálogo. El recorrido largo comprobó las dos secuencias y las puntuó. La aserción inicial de El código secreto buscaba texto continuo en cuatro casillas separadas. El recorrido estándar corregido comprobó su etiqueta accesible y terminó. El recorrido de turnos terminó por separado. No hay autorización delegada ni integración con ChatGPT en producción.

- **STANDARD · Sol Medium.** Ampliar variantes en el contrato actual y repetir las dos modalidades al corregir incidencias en controles o permisos.
- **SIMPLE · Sol.** Añadir variantes de MIME, roles y recargas en los archivos de pruebas anteriores y registrar resultados reales.
- **COMPLEX.** Revisar admisión, carga, limpieza y retención antes de ampliar permisos fuera del entorno ficticio. Mantener el bloqueo de producción.

Los apartados siguientes son registros de etapas anteriores. En caso de discrepancia prevalece esta sección.

## Registro de los ensayos de integración

### Recorrido de navegador del 14 de diciembre de 2026

El ensayo `tests/import-browser.integration.mjs` utiliza la API HTTP de Next, Auth, Firestore, Storage Emulator y Chrome mediante CDP. La muestra compartida `tests/import-fixture.cjs` importa 37 pruebas y la piloto. Desde Firestore comprueba orden, duración, puntos, participación, solución, versiones y cantidad de referencias privadas. Desde Studio abre una sesión, y desde el QR de TV toma el enlace que usa el móvil emulado. Capturar físicamente el QR y probar el audio con altavoces reales requiere dispositivos.

Mantén el proyecto ficticio y las variables de los emuladores de la sección anterior. En la terminal que ejecuta Next, añade las siguientes variables de configuración y arranca el servidor local de QA.

~~~powershell
$env:NEXT_PUBLIC_FIREBASE_API_KEY='fake-key'
$env:NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN='demo-noshe-generador.firebaseapp.com'
$env:NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID='123456'
$env:NEXT_PUBLIC_FIREBASE_APP_ID='1:123456:web:demo-noshe'
$env:NEXT_PUBLIC_CONTEST_USE_EMULATORS='true'
$env:NEXT_PUBLIC_CONTEST_IMPORT_QA='true'
npm run dev -- --hostname 127.0.0.1 --port 3188
~~~

Arranca Chrome headless con `--remote-debugging-port=9318` y un perfil temporal dedicado fuera de `.next`. A continuación ejecuta `node tests/import-browser.integration.mjs`. Node 24, Chrome y FFmpeg deben estar disponibles. La TV de este ensayo usa la cuenta propietaria en otra pestaña. Cada móvil usa un contexto anónimo independiente. Cierra el servidor de QA antes de compilar.

Los jugadores omiten las descargas de vídeo y audio que se proyectan solo en TV. TV descarga únicamente el clip activo de Cinéfilos y El orden de los factores y el mosaico de este último cuando corresponde. El recurso mantiene la referencia opaca en Firestore y usa una URL de objeto temporal al renderizar. Un fallo de descarga permite reintentar desde TV o móvil.


El último recorrido pasó en Chrome con seis pruebas y la piloto. Se comprobó el marcador en dos móviles anónimos simulados, la recuperación del equipo al recargar el móvil y la recarga de TV durante el vídeo protegido. Pasaron 13 pruebas unitarias y 6 pruebas de integración y reglas. Las tareas vigentes por nivel figuran en [DEVELOPMENT_HANDOFF.md](DEVELOPMENT_HANDOFF.md#next_model_tasks).

### Regresión de navegador y consumo de medios

`node tests/import-browser.integration.mjs --scan-qr --sequences` añade la decodificación del QR real de la TV con Python y OpenCV, y el recorrido de Cinéfilos y El orden de los factores con vídeos sintéticos de 720p. Se pueden usar ambos argumentos por separado. Sin argumentos se ejecuta la piloto y las seis pruebas de demostración. Con `--sequences`, reservar unos cuatro minutos adicionales para los doce turnos de vídeo.

El Presentador convencional carga las vistas previas privadas al abrirlas. Al cerrarlas cancela las descargas pendientes y revoca las URL de objeto. La prueba simula una respuesta de red pendiente para comprobar la cancelación y usa una descarga real para verificar que el navegador revoca la URL. En TV, durante la descarga de un clip, se indica que está cargando. El aviso de archivo sin configurar queda reservado al caso de recurso ausente. La medición de secuencias cuenta los bytes asociados a URL de objeto que conserva la aplicación. La memoria del decodificador y el ensayo físico se verifican por separado.

El recorrido abre la ficha en Mis concursos y termina con el mensaje de cierre en TV y ambos móviles. Tras conceder un punto manual y tres en Pasito a pasito, comprueba los cuatro puntos recuperados al recargar el Presentador. También verifica la reconexión de la capitana y la reproducción del vídeo al recargar TV. El bloqueo de la confirmación sorpresa sigue comprobado en Firebase Emulator.

Pasaron los dos recorridos de Chrome. El ensayo largo reprodujo los siete clips de Cinéfilos y los cinco de El orden de los factores. La TV descargó un clip por turno y liberó sus URL al cambiar de etapa. El móvil no descargó los clips reservados a TV. En el mosaico se conservaron cinco vídeos, aproximadamente 12,06 MB en conjunto, hasta revelar la solución. Quedan pendientes el ensayo físico, la medición del decodificador y la comprobación con archivos de tamaño máximo.

### Registro histórico del 13 de diciembre de 2026

**El primer concurso convencional ya se importó en Firebase Emulator.** Se guardaron la piloto y seis pruebas con texto, imágenes, audio, vídeo, cuatro pistas y cinco parejas. Dos finalizaciones concurrentes devolvieron el mismo concurso. La prueba leyó los documentos desde el cliente de Studio, reconstruyó las pruebas de Host, abrió una sesión de ensayo con las reglas reales, registró respuestas desde un cliente anónimo y comprobó el marcador y las soluciones. La sesión de ensayo usó los SDK y funciones compartidas. Falta repetir el recorrido visual en navegador y dispositivos.

El resultado de la API es `imported` y el estado editorial de Studio es `draft`. Se puede abrir desde Mis concursos tras recargar con la cuenta propietaria. Se conserva `ready:false` porque la revisión declarada por el importador y la decodificación local no acreditan un ensayo real en las pantallas de destino. **Sorpresa permanece bloqueada**. No hubo despliegue, escritura en producción ni conexión externa.

### Componentes y contratos

- `src/lib/import-manifest.ts` y `src/lib/import-validation.ts` validan el formato privado v1 y condiciones de contenido. `src/lib/import-converter.ts` incorpora `convertImport(manifest,draftId,assets)`. Devuelve fallos con posición desde cero o un plan completo de concurso, pruebas y asociaciones privadas. Usa plantillas de Studio, `readTestMechanicId`, lectores de dominio y `canActivateTest`. Solo construye campos conocidos. Guarda los minutos como cadena y las versiones 2 de las pruebas 22, 31 y 34. La piloto se guarda en `settings.pilot`, fuera de las 37 pruebas.
- `src/lib/import-storage.ts` incorpora `importBucket`, `readPrivateBytes` y `decodeImportMedia`. Se comprueban ruta del borrador, identidad del archivo, MIME, firma, tamaño, SHA-256, ausencia de token de descarga en metadatos y decodificación con FFmpeg local. La comprobación de medios se hace antes de entrar en la transacción para evitar repetir procesos durante los reintentos de Firestore.
- `src/lib/import-service.ts` comparte `processImport` entre validación y confirmación. Cambian `src/app/api/import/{catalog,schema,drafts,assets,validate}/route.ts` y se añaden `src/app/api/import/{finalize,media}/route.ts`. El propietario, la revisión de Firestore y cada documento de recurso se comprueban de nuevo dentro de la transacción. Se crean juntos `contests/{id}`, sus `tests`, los enlaces en `importMedia` y el recibo del borrador. Storage conserva los bytes privados en su ruta original. El reintento devuelve el recibo de la misma reserva.
- `src/lib/read-host-test.ts` y `src/lib/host-projection.ts` extraen `readHostTest`, `mobilePilotDataForPhase` y `publicTestForPhase` de `src/app/host/page.tsx`. La introducción omite el enunciado, la opción correcta aparece en solución y los medios de desenlace solo en su etapa. Para la prueba 14 importada, Host abre las preguntas y su plazo después de ver el vídeo. Se corrigió el paso de puntos al cálculo de Top 10. `firestore.rules` impide cambiar anfitrión o concurso de una sesión y rechaza respuestas fuera de la etapa de preguntas en 8 y 14.
- `src/lib/use-import-media.ts` resuelve referencias opacas mediante token y crea URL de objeto temporales en `src/app/{host,tv,join}/page.tsx`. `src/components/studio/OwnerImage.tsx` sirve las vistas previas en `TestEditorView.tsx`, `AdvancedRoundEditor.tsx`, `PasitoCluesEditor.tsx` y `SilhouetteEditor.tsx` del mismo directorio. La TV de ensayo debe abrirse desde la cuenta propietaria. El código de sala por sí solo no autoriza la descarga.
- `src/lib/contest-generator/import-rounds.ts` añade `preparePrivateRounds`. Convierte una piloto y pruebas temporizadas sin archivos de los tipos 17, 24, 25, 27, 35 y 36 al tipo `Round`. Rechaza planes incompletos, modalidad oral, tiempos abiertos y medios privados. `model.ts` permite omitir dificultad desconocida e identificar la piloto. `game.ts` adapta la locución de la piloto y los tres grupos. `catalog-compatibility.ts` ya no existe en este checkout. La integración usa el motor existente, sin restaurar la generación de contenido.
- La validación sorpresa solo calcula compatibilidad. Ningún endpoint crea un trabajo autónomo a partir del manifiesto. En el ensayo aislado se sembró con Admin un trabajo ficticio fuera del índice del propietario para comprobar `makeGame`, `gameAction`, revisión, pausa, recuperación y puntuación. El mando, la TV, la voz y los participantes del autónomo deben continuar usando `src/app/api/autonomo/route.ts`, `src/app/autonomo/page.tsx` y `src/components/AutonomousGame.tsx`. Solo el servidor debe leer `generatedContests` y `autonomousGames`. `autonomousDisplays` debe reemplazarse en cada transición usando una lista explícita de campos. Nunca publicar una sorpresa en el editor convencional, cuyo propietario puede leer todas las soluciones.

### Comprobaciones y tareas siguientes

Pasaron 12 pruebas unitarias de `tests/catalog-defaults.test.cjs` y `tests/emoji-name.test.cjs`, cinco de integración de `tests/import-drafts.integration.cjs` y una de `tests/connections.rules.integration.mjs`. También pasaron TypeScript, `npm run lint`, `npm run build` y `git diff --check`. Los rechazos de permisos de los casos negativos son esperados. La configuración aislada utilizada queda en `firebase.import-qa.json`. Los comandos y los formatos por prueba aparecen arriba.

La planificación de esta etapa fue reemplazada por NEXT_MODEL_TASKS.

## Registro de la etapa anterior

Las notas siguientes describen el estado previo a la finalización y se conservan para trazabilidad. Para trabajar, utilizar el contrato de la cabecera.

<details>
<summary>Estado histórico de la importación parcial</summary>


La importación completa, el modo sorpresa y la conexión de ChatGPT **no están terminados**. Las rutas implementadas solo preparan un borrador privado; no crean un concurso visible en Studio, no lo validan como jugable y no entregan recursos por fase. Ninguna ruta devuelve preguntas, soluciones ni direcciones de archivos. No desplegado en esta tarea.

### Operaciones de la etapa anterior

Todas requieren `Authorization: Bearer <Firebase ID token>` de un usuario registrado de Studio; las cuentas anónimas se rechazan. Los tokens no deben incluirse en chats, repositorio ni documentación. El servidor necesita la configuración Firebase Admin descrita en `.env.example` y las reglas de Firebase adecuadas. Esto no es una integración OAuth ni un servidor MCP; ChatGPT aún no puede operar estas rutas automáticamente desde una conversación.

| Operación | Resultado |
|---|---|
| `GET /api/import/catalog` | 37 identificadores y tipos de pruebas y referencia de la piloto. |
| `GET /api/import/schema` | Forma preliminar del manifiesto y límites. No es un contrato definitivo de importación jugable. |
| `POST /api/import/drafts` | `{ "requestId": "..." }`: reserva privada idempotente por propietario; requestId alfanumérico con `_` o `-`, entre 16 y 128 caracteres. |
| `GET /api/import/drafts?id=...` | Estado sin contenido. Un propietario diferente recibe 404. |
| `PUT /api/import/drafts?id=...` | Guarda el manifiesto privado de versión 1. Sigue como `draft`, `ready: false`. |
| `POST /api/import/assets?id=...` | Sube bytes directamente con `Content-Type` permitido, devuelve identificador opaco y `validated: false`. No acepta URL de descarga como entrada. |
| `POST /api/import/validate?id=...` | Ejecuta comprobaciones preliminares del manifiesto, referencias, condiciones de activación y algunas restricciones de contenido; devuelve códigos sin revelar contenido y siempre `ready: false`. No cubre todas las mecánicas ni certifica revisión editorial o reproducción. |

El manifiesto contiene `schemaVersion: 1`, `contest` (`name`, `subtitle`, `surprise`), `pilot` (`question`, `answers` A–D, `correctOption`, `duration`, `participationMode`) y `tests`. Cada prueba contiene `libraryId`, `content`, `solution`, `duration` en minutos como cadena, `points`, `participationMode` y `assets` como mapa de nombres de campo a identificadores opacos. `details` es opcional: un objeto JSON serializado como cadena para metadatos de mecánicas; **su conversión y validación por mecánica aún no se ha implementado**. Una prueba por identificador, máximo 37. Para el formato exacto consulta `GET /api/import/schema` y `src/lib/import-manifest.ts`.

La subida acepta PNG, JPEG, WebP, WAV, MP3 y MP4, con tamaño no vacío menor de 50 MiB y comprobación básica de firma. La firma no demuestra integridad, códecs, duración, licencia ni reproducibilidad. Los objetos se guardan sin URL pública en `importDraftAssets` y sin metadatos de nombre de archivo aportado por el usuario. Almacenamiento y manifiesto usan operaciones separadas: si falla la transacción después de la subida puede quedar un objeto huérfano; aún falta limpieza. El estado de archivo no significa que el recurso esté autorizado o listo.

### Pruebas de la etapa anterior

Se han usado exclusivamente los emuladores aislados `demo-noshe-generador`, Firestore 8188, Auth 9198 y Storage 9298. `tests/import-drafts.integration.cjs` cubre acceso al catálogo, idempotencia, separación de propietarios, guardado privado de manifiesto, carga de una imagen de prueba, rechazo de MIME incorrecto y ausencia de acceso público directo. Las pruebas no certifican la protección por fase ni el uso desde TV. Pasan también las pruebas unitarias documentadas en `DEVELOPMENT_HANDOFF.md`.

Para llegar a la primera importación real faltan: comprobación de propiedad y asociación de todos los recursos referenciados; validación técnica y editorial para cada mecánica; conversión fiel y publicación atómica en el modelo de Studio; motor sorpresa y entrega de medios autorizada por fase; historial; pruebas completas de Presentador, TV y móviles; autorización delegada segura y compatibilidad real con MCP/ChatGPT. Solo cuando todo esté implementado y probado podrá documentarse una conexión operativa y ejecutar una importación real autorizada.

La documentación oficial consultada indica que ChatGPT admite servidores MCP mediante HTTP transmisible o SSE y autenticación OAuth; para conectar uno debe estar accesible por HTTPS o mediante Secure MCP Tunnel. El servidor necesita anunciar sus herramientas y la información de autenticación. La API actual solo verifica tokens de Firebase: **eso no constituye por sí solo un servidor MCP ni un flujo OAuth de vinculación compatible**. Hay que diseñar y probar la autorización delegada y el servidor antes de indicar pasos de conexión. Fuentes: [añadir servidor MCP](https://developers.openai.com/api/docs/guides/custom-mcp-server) y [conectar y probar un plugin](https://developers.openai.com/plugins/deploy/connect-chatgpt).

</details>
