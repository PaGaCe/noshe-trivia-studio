# Contrato de importación vigente

El [traspaso de integración](TRIVIA_INTEGRATION_HANDOFF.md) recoge los adaptadores de las 37 pruebas y la piloto, los nombres de campos multimedia y los límites verificados. La API convencional ya guarda concursos en Studio. Las fichas siguientes documentan el modelo de edición y conservan ejemplos históricos. Para importar, usar referencias de archivos privados y los valores de `GET /api/import/catalog`. La prueba 14 importada separa vídeo y preguntas. La piloto vale cero puntos. La importación sorpresa está habilitada únicamente en el ensayo local de Firebase Emulator. La producción permanece bloqueada.

## Matriz del Host sorpresa

El catálogo convencional conserva sus 37 pruebas y la piloto. En sorpresa, cada fila usa una ficha neutra en Studio. El enunciado se publica al abrir su fase o turno y la solución se reserva hasta la revelación. La ruta multimedia comprueba sesión, prueba, fase y campo. Las respuestas ajenas se pueden leer después del cierre. La producción mantiene la barrera.

| ID y prueba | Familia | Estado en sorpresa | Pregunta, solución y medios | Respuestas | Tiempo o turno | Puntuación manual | Automatización | Chrome |
|---|---|---|---|---|---|---|---|---|
| 1 · Tu logo me suena | Imagen doble | QA verificada | Original solo en solución | Texto por equipo | Sin límite | 1 | Sí | Sí |
| 2 · Tiene los ojos de la madre | Imagen doble | QA verificada | Retrato adulto solo en solución | Texto por equipo | Configurable | Configurada | Sí | Sí |
| 3 · Emojio engañao | Texto | QA verificada | Texto por fase | Texto | Sin límite | 1 | Sí | Sí |
| 4 · Reacción en cadena | Texto | QA verificada | Texto por fase | Una palabra | Configurable | Alternativa válida · 1 | Sí | Sí |
| 5 · El orden de los factores | Secuencia | QA verificada | 5 vídeos activos por índice y títulos y años al revelar | Orden A–E al terminar | 20 s por clip y plazo de respuesta | Orden correcto | Sí | Sí |
| 6 · ¿Cómo decIA? | Audio | QA verificada | Fragmento durante prueba | Título | 40 s de audio y plazo | 2 | Sí | Sí |
| 7 · Alto el lápiz | Revisión | QA verificada | Texto por fase | Palabra según letra | Sin límite | Única 2, repetida 1 | Sí | Sí |
| 8 · ¿Qué pasará? | Subfases | QA verificada | Corte y vídeo completo por etapa | A–D tras corte | Plazo desde opciones | Configurada | Sí | Sí |
| 9 · La palabreja | Revisión especial | QA verificada | Texto por fase | Anagrama o alternativa válida | 120 s | Exacta 2 o alternativa más larga 1 | Sí | Sí |
| 10 · Cinéfilos | Secuencia | QA verificada | 7 vídeos activos por índice y títulos al revelar | Siete títulos al terminar | 20 s por clip y plazo de respuesta | Aciertos netos, confirmar | Sí | Sí |
| 11 · Esta se las tRAE | Texto | QA verificada | Texto por fase | Definición | Configurable | Revisión manual | Sí | Sí |
| 12 · De sentido común | Imagen opcional | QA verificada | Imagen de pregunta | Respuesta abierta | Configurable | Revisión manual | Sí | Sí |
| 13 · La peruanada | Texto | QA verificada | Texto por fase | Título español | Configurable | Configurada | Sí | Sí |
| 14 · Mil ojos quiero | Subfases | QA verificada | Vídeo previo a preguntas | Dos respuestas tras vídeo | Plazo desde preguntas | 0, 1 o 2 | Sí | Sí |
| 15 · La lista | Revisión especial | QA verificada | Texto por fase | Múltiples entradas propias por equipo | 60 s | Máximo de válidas distintas | Sí | Sí |
| 16 · Batidora musical | Audio | QA verificada | Mezcla durante prueba | Títulos enlazados | 30–60 s de audio y plazo | Configurada | Sí | Sí |
| 17 · Culturetas | Imagen opcional | QA verificada | Imagen de pregunta | Respuesta abierta | Configurable | Revisión manual | Sí | Sí |
| 18 · Al pie de la letra | Subfases | QA verificada | Fragmento y canción completa por etapa | Verso siguiente | Configurable | Configurada | Sí | Sí |
| 19 · La unión | Estructura | QA verificada | Texto por fase | Cinco parejas | Sin límite | Solo cinco correctas | Sí | Sí |
| 20 · Pasito a pasito | Pistas | QA verificada | Imagen de pista actual | Texto o paso por pista | Hasta cierre de pista | 4/3/2/1 | Sí | Sí |
| 21 · GEOGUESSR | Avanzada | QA verificada | Foto en pregunta y ubicación al revelar | Coordenadas | Sin límite | Más cercano | Sí | Sí |
| 22 · Uno arriba uno abajo | Revisión | QA verificada | Texto por fase | Entero | Configurable | 3 exacto, 2 adyacente | Sí | Sí |
| 23 · El precio justo | Estructura | QA verificada | Productos antes del cierre, importes al revelar | Total estimado | Sin límite | Más cercano sin pasarse | Sí | Sí |
| 24 · Fake news | Opciones | QA verificada | Texto por fase | A–D | Configurable | Solo acierto | Sí | Sí |
| 25 · Among us | Opciones | QA verificada | Imágenes por opción | A–D | Configurable | Solo acierto | Sí | Sí |
| 26 · Adivina adivinanza | Imagen | QA verificada | Rebus en prueba, explicación al revelar | Texto | Sin límite | 2 | Sí | Sí |
| 27 · La vuelta al cole | Revisión | QA verificada | Texto por fase | Número | 240 s | Solo acierto · 3 | Sí | Sí |
| 28 · A lo Picasso | Turnos privados | QA verificada | Trazos del turno autorizados | Consigna solo a intérprete | 60 s | 1 | Sí | Sí |
| 29 · Cine para sordos | Turnos privados | QA verificada | Texto por fase | Consigna solo a intérprete | 90 s | 1 | Sí | Sí |
| 30 · Yo a ti te conozco | Pistas | QA verificada | Silueta, borrosa y original por etapa | Texto por pista | Plazos y cambio de pista | 2 o 1, una vez | Sí | Sí |
| 31 · Top 10 | Progreso privado | QA verificada | Texto por fase | Intentos y posiciones propias | 90 s | 3 completa, 2 mejor | Sí | Sí |
| 32 · Tabú | Turnos privados | QA verificada | Texto por fase | Tarjeta privada con prohibidas | 60 s | 1 | Sí | Sí |
| 33 · La subasta | Turnos y pujas | QA verificada | Texto por fase | Puja privada hasta procesarla | Sin plazo de puja y reto de 30 s | +2 o −2 | Sí | Sí |
| 34 · La patata caliente | Reloj privado | QA verificada | Texto por fase | Validación y orden de equipos | Vencimiento oculto en servidor | −1 al perdedor | Sí | Sí |
| 35 · La conexión oculta | Avanzada | QA verificada | Tablero plano sin categorías | 3 grupos de 4 | 120 s | 2 solo por los tres | Sí | Sí |
| 36 · El código secreto | Avanzada | QA verificada | 4 pistas simultáneas sin etiquetas del archivo | 5 intentos propios, código textual | 120 s | 2 al primero | Sí | Sí |
| 37 · Publicidad encubierta | Avanzada | QA verificada | Vídeo en pregunta | Nombre de marca | Configurable | Confirmar resultado | Sí | Sí |
| 39 · El último en pie | Eliminación por turnos | QA verificada | Una imagen por turno y relojes por equipo | Aviso de turno para responder en voz alta | 90 s por equipo, −2 s por fallo | Manual | Sí | Sí |
| Piloto · Piloto | Opciones | QA verificada | Texto por fase | A–D | Configurable | 0 | Sí | Sí |

## Nota de edición v1.0 (histórica)
Se conserva íntegramente el catálogo técnico suministrado por Codex, incluidos ejemplos JSON y limitaciones. Los valores que contradicen `TRIVIA_CREATIVE_GUIDELINES.md` describen la implementación documentada, no las reglas deseadas. Consultar la matriz de cambios de `TRIVIA_IMPORT_SPEC.md`. No se ha inspeccionado una versión nueva del repositorio ni se han ejecutado sus pruebas.

> **Actualización parcial de implementación:** consulta [TRIVIA_IMPLEMENTATION_AUDIT.md](TRIVIA_IMPLEMENTATION_AUDIT.md) para el contraste con las directrices y el estado de cada prueba. Las plantillas nuevas han actualizado tiempos o puntos de las pruebas 1, 3, 6, 7, 9, 19, 20, 21, 23, 26, 27, 29, 32, 36 y 37; las cifras y JSON históricos de las fichas inferiores todavía no reflejan esos cambios. Las instancias guardadas mantienen sus valores. Aún no están implementados todos los cambios de mecánicas, la importación ni la protección integral del modo sorpresa; este catálogo no certifica que ya estén disponibles.

> **Continuación parcial:** las pruebas nuevas 22, 31 y 34 tienen marcas de versión de puntuación; la 35 admite 3 grupos y conserva el formato anterior de 4. La API ya puede guardar contenido y subir medios en un borrador privado, pero todavía no crea concursos, no valida los medios para jugar ni conecta con ChatGPT. Las fichas históricas inferiores siguen pendientes de actualización completa y no deben utilizarse como contrato definitivo.

# Catálogo de referencia de pruebas de ¡Noshe de Trivia! Studio

Referencia del código actual. La biblioteca contiene **39 pruebas**, más **una piloto**. Una prueba de biblioteca es una instancia de contenido, no necesariamente una mecánica técnica distinta. Las plantillas son composiciones de pruebas vacías y los concursos iniciales son resúmenes de demostración; no son concursos completos exportados. No se ha accedido a concursos privados de Firebase. Por ello, salvo los ejemplos históricos explícitamente atribuidos, los ejemplos siguientes son **ilustrativos**, no ejemplos reales existentes. Las URL example.test son marcadores que no funcionan: deben sustituirse por archivos reales accesibles.

## Cómo interpretar y preparar el contenido

En cada ficha, el número es `libraryId`; `mechanicId` identifica la implementación compartida. `mechanicTitle` conserva el nombre oficial: muchas pruebas especializadas se identifican por nombre, incluso cuando comparten `custom` o `short_answer`. No sustituyas esos nombres por títulos inventados. `name` es el nombre de la instancia y puede mostrarse al público; conservar también `mechanicTitle`. El catálogo no es un formato de importación: los JSON son ejemplos de campos de una instancia de Studio, no una API, un concurso completo ni un procedimiento de escritura directa en Firebase. La aplicación no ofrece en este análisis un importador general de estos JSON. Para materializarlos hacen falta Studio o una integración autorizada existente. Los identificadores de documento, propietario, orden, sesión y marcas temporales se crean o gestionan en la aplicación. `TestDocument` de domain es un modelo diferente y no debe confundirse con estos campos de Studio.

Los ejemplos son objetos JSON completos para representar el **contenido de la prueba**: `content` y `solution` siempre son cadenas; cuando contienen JSON interno, este va serializado como texto. Campos multimedia no incluidos son opcionales salvo que cada ficha los exija. `mediaName`, nombres de imágenes y metadatos de presentación pueden añadirse; omitirlos no convierte las URL ficticias en recursos reales. Campos comunes: `libraryId` número; `name`, `mechanicTitle`, `mechanicId`, `type`, `icon`, `description`, `duration`, `content`, `solution` cadenas; `points` número; `participationMode` opcional (`team`, `individual`, `oral`, o `inherit`). Duración se guarda como **cadena en minutos**, mientras el editor trabaja en segundos; vacío aplica el predeterminado de la mecánica, y 0 representa ausencia de temporizador. Hay mecanismos con turnos o fases de tiempo propios. Los valores del catálogo son plantillas, no reglas universales.

Reglas comunes de juego: presentador activa tras completar la piloto y maneja introducción, prueba, respuestas y solución; revisa respuestas y controla puntuaciones. TV proyecta fase, contenido y revelación; móviles reciben la interfaz correspondiente y, en equipo, responde el anfitrión cuando aplica. Oral significa intervención sin respuesta móvil convencional. Algunas mecánicas generan propuestas o resultados específicos, indicados abajo; no asumir puntuación automática universal ni que cambiar modalidad convierta todas las interfaces en equivalentes. En cada ficha se detallan diferencias. Las opciones de participación, descripción, puntos, tiempo, orden y contenido son configurables donde el editor lo permite; números de elementos y reglas validadas que se enumeran son fijas. La posibilidad efectiva de usar una modalidad distinta debe comprobarse en la sesión.

### Multimedia

Studio admite tipos MIME `image/*`, `audio/*`, `video/*`; reconoce por extensión, entre otros: imágenes jpg/jpeg, png, webp, gif, avif, svg, bmp, heic, tiff; audio mp3, wav, m4a, aac, ogg/oga, opus, flac, weba; vídeo mp4, webm, mov, m4v, ogv, mpeg/mpg, mkv. Cada archivo debe ser no vacío y de menos de 50 MiB. El reconocimiento no garantiza reproducción de todos los códecs en todos los navegadores. Subir archivos con derechos adecuados a la biblioteca; indicar MIME, nombre y URL reales. No hay generación ni verificación automática de derechos documentada aquí. La disponibilidad de imágenes infantiles reales y la creación/edición de canciones quedan pendientes de recursos autorizados.

### Convenciones de las fichas

En cada ficha se indican campos necesarios para activar cuando el código lo comprueba; donde se indica «recomendados», se trata de contenido necesario para que la prueba tenga sentido, aunque no exista comprobación específica. Los campos comunes restantes son opcionales para la mecánica, salvo restricciones generales de Studio. El número de preguntas es una instancia por objeto, salvo que se indiquen varios elementos. Si no se especifica otra cosa, la modalidad es heredada y el tiempo es el valor de plantilla. El presentador siempre puede necesitar juzgar equivalencias no reconocidas por el código. Los ejemplos no acreditan que los recursos existan ni que los contenidos ilustrativos estén verificados.

## Pruebas de la biblioteca

### 1. Tu logo me suena

- **Identificadores:** `libraryId: 1`; `mechanicId: image_guess`.
- **Objetivo:** Reconocer una marca a partir de su logotipo sin nombre.
- **Contenido obligatorio y estructura:** Dos imágenes y solución textual. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra imagen misteriosa; móvil envía texto; presentador revisa respuestas y revela original y nombre.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** Dos imágenes: logo oculto y original. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 1,
  "name": "Tu logo me suena",
  "mechanicTitle": "Tu logo me suena",
  "mechanicId": "image_guess",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Reconocer una marca a partir de su logotipo sin nombre.",
  "duration": "5",
  "points": 1,
  "content": "",
  "solution": "Marca Ejemplo",
  "logoMysteryImageUrl": "https://example.test/oculto.png",
  "logoSolutionImageUrl": "https://example.test/original.png"
}
```

### 2. Tiene los ojos de la madre

- **Identificadores:** `libraryId: 2`; `mechanicId: image_guess`.
- **Objetivo:** Identificar a una persona en una fotografía infantil.
- **Contenido obligatorio y estructura:** Dos imágenes y nombre de la persona. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra la foto inicial; móvil envía nombre; presentador revela foto actual y solución.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** Foto infantil y foto actual. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** La intención editorial es usar infancia; el validador solo exige las dos URLs.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 2,
  "name": "Tiene los ojos de la madre",
  "mechanicTitle": "Tiene los ojos de la madre",
  "mechanicId": "image_guess",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar a una persona en una fotografía infantil.",
  "duration": "5",
  "points": 1,
  "content": "",
  "solution": "Persona Ejemplo",
  "logoMysteryImageUrl": "https://example.test/infancia.jpg",
  "logoSolutionImageUrl": "https://example.test/actual.jpg"
}
```

### 3. Emojio engañao

- **Identificadores:** `libraryId: 3`; `mechanicId: custom`.
- **Objetivo:** Adivinar una película representada por emojis.
- **Contenido obligatorio y estructura:** Contenido con emojis y solución textual; no hay validador específico de activación. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra emojis; móvil envía título; presentador revisa y revela solución.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** El nombre antiguo «Adivina la película» se normaliza al nombre actual.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 3,
  "name": "Emojio engañao",
  "mechanicTitle": "Emojio engañao",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Adivinar una película representada por emojis.",
  "duration": "5",
  "points": 1,
  "content": "🚢🧊💔",
  "solution": "Película de ejemplo"
}
```

### 4. Reacción en cadena

- **Identificadores:** `libraryId: 4`; `mechanicId: custom`.
- **Objetivo:** Encontrar una palabra que conecta las dos palabras dadas.
- **Contenido obligatorio y estructura:** Dos palabras en content, una por línea, y solución. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra extremos; móvil escribe palabra; presentador revisa y revela la intermedia.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Ejemplo real documentado en PROJECT_CONTEXT.md a partir del PDF original; no es un concurso guardado verificable.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 4,
  "name": "Reacción en cadena",
  "mechanicTitle": "Reacción en cadena",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Encontrar una palabra que conecta las dos palabras dadas.",
  "duration": "5",
  "points": 1,
  "content": "Pescaíto\nDormido",
  "solution": "Frito"
}
```

### 5. El orden de los factores

- **Identificadores:** `libraryId: 5`; `mechanicId: ordering`.
- **Objetivo:** Ordenar cinco vídeos por una secuencia, habitualmente cronológica.
- **Contenido obligatorio y estructura:** Cinco orderingItems A–E con URL y una secuencia completa A–E en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce vídeos y resumen; móvil ordena letras; presentador revisa y revela orden.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** Cinco vídeos. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Cada fragmento tiene una duración de referencia de 20 s; year y label son textos, no deducidos del vídeo.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 5,
  "name": "El orden de los factores",
  "mechanicTitle": "El orden de los factores",
  "mechanicId": "ordering",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Ordenar cinco vídeos por una secuencia, habitualmente cronológica.",
  "duration": "5",
  "points": 1,
  "content": "",
  "solution": "ABCDE",
  "orderingItems": [
    {
      "letter": "A",
      "mediaUrl": "https://example.test/A.mp4",
      "mediaName": "A.mp4",
      "mediaType": "video/mp4",
      "year": "2000",
      "label": "Vídeo A"
    },
    {
      "letter": "B",
      "mediaUrl": "https://example.test/B.mp4",
      "mediaName": "B.mp4",
      "mediaType": "video/mp4",
      "year": "2001",
      "label": "Vídeo B"
    },
    {
      "letter": "C",
      "mediaUrl": "https://example.test/C.mp4",
      "mediaName": "C.mp4",
      "mediaType": "video/mp4",
      "year": "2002",
      "label": "Vídeo C"
    },
    {
      "letter": "D",
      "mediaUrl": "https://example.test/D.mp4",
      "mediaName": "D.mp4",
      "mediaType": "video/mp4",
      "year": "2003",
      "label": "Vídeo D"
    },
    {
      "letter": "E",
      "mediaUrl": "https://example.test/E.mp4",
      "mediaName": "E.mp4",
      "mediaType": "video/mp4",
      "year": "2004",
      "label": "Vídeo E"
    }
  ]
}
```

### 6. ¿Cómo decIA?

- **Identificadores:** `libraryId: 6`; `mechanicId: audio_guess`.
- **Objetivo:** Reconocer la canción original a partir de un audio.
- **Contenido obligatorio y estructura:** mediaUrl, mediaType audio/* y título en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce audio; móvil escribe título; presentador revela solución.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** Un audio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 6,
  "name": "¿Cómo decIA?",
  "mechanicTitle": "¿Cómo decIA?",
  "mechanicId": "audio_guess",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Reconocer la canción original a partir de un audio.",
  "duration": "5",
  "points": 1,
  "content": "",
  "solution": "Canción de ejemplo",
  "mediaUrl": "https://example.test/pista.mp3",
  "mediaType": "audio/mpeg"
}
```

### 7. Alto el lápiz

- **Identificadores:** `libraryId: 7`; `mechanicId: custom`.
- **Objetivo:** Escribir palabras de una temática que empiecen por una letra.
- **Contenido obligatorio y estructura:** content con letra y tema en líneas separadas. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra letra y tema; móvil envía palabras; presentador revisa validez y revela respuestas.
- **Modalidad:** Según concurso. **Tiempo:** 1 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntuación manual según revisión.
- **Multimedia y formatos:** Ninguno obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** El lector utiliza A si la letra no es válida; no presupone una solución cerrada.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 7,
  "name": "Alto el lápiz",
  "mechanicTitle": "Alto el lápiz",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Escribir palabras de una temática que empiecen por una letra.",
  "duration": "1",
  "points": 1,
  "content": "M\nAnimales",
  "solution": ""
}
```

### 8. ¿Qué pasará?

La proyección empieza con el fragmento previo. Las opciones aparecen en la etapa de pregunta, que es cuando las reglas admiten el envío. El vídeo completo tiene una etapa propia.


- **Identificadores:** `libraryId: 8`; `mechanicId: custom`.
- **Objetivo:** Predecir el desenlace de un vídeo entre cuatro opciones.
- **Contenido obligatorio y estructura:** Vídeo completo, vídeo previo diferente, cuatro opciones distintas y letra correcta A–D. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce previo; móvil elige opción; presentador muestra respuestas y reproduce desenlace.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión por presentador.
- **Multimedia y formatos:** Dos vídeos distintos. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 8,
  "name": "¿Qué pasará?",
  "mechanicTitle": "¿Qué pasará?",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Predecir el desenlace de un vídeo entre cuatro opciones.",
  "duration": "5",
  "points": 1,
  "content": "{\"A\":\"Opción uno\",\"B\":\"Opción dos\",\"C\":\"Opción tres\",\"D\":\"Opción cuatro\"}",
  "solution": "B",
  "mediaUrl": "https://example.test/desenlace.mp4",
  "mediaType": "video/mp4",
  "whatNextPreviewUrl": "https://example.test/previo.mp4",
  "whatNextPreviewType": "video/mp4"
}
```

### 9. La palabreja

- **Identificadores:** `libraryId: 9`; `mechanicId: custom`.
- **Objetivo:** Formar la palabra a partir de letras desordenadas.
- **Contenido obligatorio y estructura:** content y solution no vacíos. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra letras; móvil escribe; presentador revisa y revela palabra.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Si nadie resuelve, la descripción contempla premiar la palabra válida más larga; valoración manual.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 9,
  "name": "La palabreja",
  "mechanicTitle": "La palabreja",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Formar la palabra a partir de letras desordenadas.",
  "duration": "5",
  "points": 1,
  "content": "SACO",
  "solution": "CASO"
}
```

### 10. Cinéfilos

- **Identificadores:** `libraryId: 10`; `mechanicId: custom`.
- **Objetivo:** Identificar siete películas a partir de fragmentos.
- **Contenido obligatorio y estructura:** Siete cinemaItems A–G, cada uno con URL y movieTitle. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce siete fragmentos; móvil aporta siete títulos; presentador marca aciertos y revela títulos.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Aciertos menos errores: neto ≥7: 3 puntos; ≥4: 2; ≥2: 1; si no, 0.
- **Multimedia y formatos:** Siete vídeos. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Referencia por fragmento: 20 s.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 10,
  "name": "Cinéfilos",
  "mechanicTitle": "Cinéfilos",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar siete películas a partir de fragmentos.",
  "duration": "5",
  "points": 3,
  "content": "",
  "solution": "",
  "cinemaItems": [
    {
      "letter": "A",
      "mediaUrl": "https://example.test/A.mp4",
      "mediaName": "A.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película A"
    },
    {
      "letter": "B",
      "mediaUrl": "https://example.test/B.mp4",
      "mediaName": "B.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película B"
    },
    {
      "letter": "C",
      "mediaUrl": "https://example.test/C.mp4",
      "mediaName": "C.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película C"
    },
    {
      "letter": "D",
      "mediaUrl": "https://example.test/D.mp4",
      "mediaName": "D.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película D"
    },
    {
      "letter": "E",
      "mediaUrl": "https://example.test/E.mp4",
      "mediaName": "E.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película E"
    },
    {
      "letter": "F",
      "mediaUrl": "https://example.test/F.mp4",
      "mediaName": "F.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película F"
    },
    {
      "letter": "G",
      "mediaUrl": "https://example.test/G.mp4",
      "mediaName": "G.mp4",
      "mediaType": "video/mp4",
      "movieTitle": "Película G"
    }
  ]
}
```

### 11. Esta se las tRAE

- **Identificadores:** `libraryId: 11`; `mechanicId: short_answer`.
- **Objetivo:** Definir una palabra poco común.
- **Contenido obligatorio y estructura:** Palabra en content y definición en solution, recomendadas; sin validación específica. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV presenta palabra; móvil escribe definición; presentador revisa y revela definición.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 11,
  "name": "Esta se las tRAE",
  "mechanicTitle": "Esta se las tRAE",
  "mechanicId": "short_answer",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Definir una palabra poco común.",
  "duration": "5",
  "points": 1,
  "content": "Palabra de ejemplo",
  "solution": "Definición de ejemplo"
}
```

### 12. De sentido común

- **Identificadores:** `libraryId: 12`; `mechanicId: short_answer`.
- **Objetivo:** Resolver una cuestión de lógica.
- **Contenido obligatorio y estructura:** Pregunta y solución recomendadas; sin validación específica. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra pregunta y puede mostrar imagen; móvil responde; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** Imagen opcional. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 12,
  "name": "De sentido común",
  "mechanicTitle": "De sentido común",
  "mechanicId": "short_answer",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Resolver una cuestión de lógica.",
  "duration": "5",
  "points": 3,
  "content": "¿Cuánto es dos más dos?",
  "solution": "4"
}
```

### 13. La peruanada

- **Identificadores:** `libraryId: 13`; `mechanicId: custom`.
- **Objetivo:** Identificar el título español de una película a partir de su título latinoamericano.
- **Contenido obligatorio y estructura:** Título de partida en content y título español en solution, recomendados. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra título; móvil escribe; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 13,
  "name": "La peruanada",
  "mechanicTitle": "La peruanada",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar el título español de una película a partir de su título latinoamericano.",
  "duration": "5",
  "points": 1,
  "content": "Título latinoamericano de ejemplo",
  "solution": "Título español de ejemplo"
}
```

### 14. Mil ojos quiero

El presentador proyecta el vídeo en la TV. Cuando termina, se habilita «Vídeo terminado · Mostrar preguntas» en Presentador. Al pulsarlo, se publican las dos preguntas y empieza el plazo de respuesta. Se aplica tanto a vídeos de Studio como a los importados.


- **Identificadores:** `libraryId: 14`; `mechanicId: custom`.
- **Objetivo:** Responder dos preguntas de observación sobre un vídeo.
- **Contenido obligatorio y estructura:** Vídeo video/* y dos textos first/second tanto en content como en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra vídeo y preguntas; móvil envía dos respuestas; presentador revisa ambas y revela soluciones.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Hasta dos puntos según revisión del presentador.
- **Multimedia y formatos:** Un vídeo. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 14,
  "name": "Mil ojos quiero",
  "mechanicTitle": "Mil ojos quiero",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Responder dos preguntas de observación sobre un vídeo.",
  "duration": "5",
  "points": 2,
  "content": "{\"first\":\"¿Qué color aparece?\",\"second\":\"¿Cuántos objetos hay?\"}",
  "solution": "{\"first\":\"Rojo\",\"second\":\"Dos\"}",
  "mediaUrl": "https://example.test/observacion.mp4",
  "mediaType": "video/mp4"
}
```

### 15. La lista

- **Identificadores:** `libraryId: 15`; `mechanicId: custom`.
- **Objetivo:** Escribir el máximo de palabras de una categoría.
- **Contenido obligatorio y estructura:** content con temática no vacía. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra categoría; móvil añade varias palabras; presentador revisa lista y revela resultados.
- **Modalidad:** Según concurso. **Tiempo:** 1 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Valoración y puntuación manuales.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 15,
  "name": "La lista",
  "mechanicTitle": "La lista",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Escribir el máximo de palabras de una categoría.",
  "duration": "1",
  "points": 1,
  "content": "Animales marinos",
  "solution": ""
}
```

### 16. Batidora musical

- **Identificadores:** `libraryId: 16`; `mechanicId: audio_guess`.
- **Objetivo:** Identificar la canción del fragmento.
- **Contenido obligatorio y estructura:** Audio y título en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce; móvil escribe título; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** Un audio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 16,
  "name": "Batidora musical",
  "mechanicTitle": "Batidora musical",
  "mechanicId": "audio_guess",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar la canción del fragmento.",
  "duration": "5",
  "points": 1,
  "content": "",
  "solution": "Canción de ejemplo",
  "mediaUrl": "https://example.test/audio.mp3",
  "mediaType": "audio/mpeg"
}
```

### 17. Culturetas

- **Identificadores:** `libraryId: 17`; `mechanicId: short_answer`.
- **Objetivo:** Responder una pregunta de cultura general.
- **Contenido obligatorio y estructura:** Pregunta y solución recomendadas; sin validador específico. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra pregunta; móvil responde texto; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 17,
  "name": "Culturetas",
  "mechanicTitle": "Culturetas",
  "mechanicId": "short_answer",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Responder una pregunta de cultura general.",
  "duration": "5",
  "points": 1,
  "content": "¿Cuántos lados tiene un triángulo?",
  "solution": "Tres"
}
```

### 18. Al pie de la letra

- **Identificadores:** `libraryId: 18`; `mechanicId: custom`.
- **Objetivo:** Completar la frase siguiente de una canción.
- **Contenido obligatorio y estructura:** Vídeo del fragmento y vídeo de la canción completa; solución textual. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce fragmento; móvil escribe continuación; presentador revela y puede reproducir karaoke.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** Dos vídeos. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 18,
  "name": "Al pie de la letra",
  "mechanicTitle": "Al pie de la letra",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Completar la frase siguiente de una canción.",
  "duration": "5",
  "points": 1,
  "content": "{\"url\":\"https://example.test/completo.mp4\",\"name\":\"completo.mp4\",\"type\":\"video/mp4\"}",
  "solution": "Continuación de ejemplo",
  "mediaUrl": "https://example.test/fragmento.mp4",
  "mediaType": "video/mp4"
}
```

### 19. La unión

- **Identificadores:** `libraryId: 19`; `mechanicId: matching`.
- **Objetivo:** Relacionar cinco elementos de la columna A–E con 1–5.
- **Contenido obligatorio y estructura:** solution JSON textual con las cinco asociaciones distintas; content con etiquetas. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra columnas; móvil relaciona; presentador revisa y revela parejas.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 19,
  "name": "La unión",
  "mechanicTitle": "La unión",
  "mechanicId": "matching",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Relacionar cinco elementos de la columna A–E con 1–5.",
  "duration": "5",
  "points": 1,
  "content": "{\"letters\":{\"A\":\"Elemento A\",\"B\":\"Elemento B\",\"C\":\"Elemento C\",\"D\":\"Elemento D\",\"E\":\"Elemento E\"},\"numbers\":{\"1\":\"Opción 1\",\"2\":\"Opción 2\",\"3\":\"Opción 3\",\"4\":\"Opción 4\",\"5\":\"Opción 5\"}}",
  "solution": "{\"A\":\"1\",\"B\":\"2\",\"C\":\"3\",\"D\":\"4\",\"E\":\"5\"}"
}
```

### 20. Pasito a pasito

- **Identificadores:** `libraryId: 20`; `mechanicId: custom`.
- **Objetivo:** Adivinar con pistas progresivas.
- **Contenido obligatorio y estructura:** Una a cuatro pistas de texto o imagen y solution textual. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV presenta pista; móvil responde o pasa; presentador cierra y muestra respuestas; si hay aciertos termina; si no, siguiente pista.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Todos los aciertos de una pista puntúan; depende de la pista.
- **Multimedia y formatos:** Imágenes opcionales por pista. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** PROJECT_CONTEXT.md recoge un ejemplo histórico cuya solución era María del Monte; no consta como concurso guardado.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 20,
  "name": "Pasito a pasito",
  "mechanicTitle": "Pasito a pasito",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Adivinar con pistas progresivas.",
  "duration": "5",
  "points": 4,
  "content": "{\"clues\":[{\"kind\":\"text\",\"text\":\"Primera pista\"},{\"kind\":\"text\",\"text\":\"Segunda pista\"}]}",
  "solution": "Respuesta de ejemplo"
}
```

### 21. GEOGUESSR

- **Identificadores:** `libraryId: 21`; `mechanicId: geo_pin`.
- **Objetivo:** Marcar en el mapa el lugar de una fotografía.
- **Contenido obligatorio y estructura:** Imagen image/* y coordenadas «latitud,longitud» en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra foto; móvil marca mapa; presentador cierra y revela ubicación y distancias.
- **Modalidad:** Equipo. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Gana el equipo más cercano, con empates exactos; puntos configurados.
- **Multimedia y formatos:** Una imagen. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Latitud entre −85,051129 y 85,051129; longitud entre −180 y 180. Existe formato legado por calle y barrio para pruebas antiguas con mecánica custom.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 21,
  "name": "GEOGUESSR",
  "mechanicTitle": "GEOGUESSR",
  "mechanicId": "geo_pin",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Marcar en el mapa el lugar de una fotografía.",
  "duration": "5",
  "points": 3,
  "content": "",
  "solution": "40.416800,-3.703800",
  "participationMode": "team",
  "mediaUrl": "https://example.test/lugar.jpg",
  "mediaType": "image/jpeg"
}
```

### 22. Uno arriba uno abajo

Las importaciones llevan `numericScoringVersion: 2` y proponen 3 puntos por acierto exacto y 2 por diferencia absoluta de uno.


- **Identificadores:** `libraryId: 22`; `mechanicId: custom`.
- **Objetivo:** Resolver pregunta numérica admitiendo resultado ±1.
- **Contenido obligatorio y estructura:** Pregunta en content y entero en solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV presenta pregunta; móvil envía número; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Se acepta el valor exacto y el anterior o posterior; puntos configurados.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 22,
  "name": "Uno arriba uno abajo",
  "mechanicTitle": "Uno arriba uno abajo",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Resolver pregunta numérica admitiendo resultado ±1.",
  "duration": "5",
  "points": 1,
  "content": "¿Cuántos lados tiene un cuadrado?",
  "solution": "4"
}
```

### 23. El precio justo

- **Identificadores:** `libraryId: 23`; `mechanicId: custom`.
- **Objetivo:** Estimar el precio total de productos sin pasarse.
- **Contenido obligatorio y estructura:** content es cadena JSON de productos con imagen y precio numérico no negativo. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra productos; móvil envía cifra; presentador revela precios y total.
- **Modalidad:** Según concurso. **Tiempo:** 5 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Gana la oferta más alta que no supere el total; empates posibles.
- **Multimedia y formatos:** Una imagen por producto. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 23,
  "name": "El precio justo",
  "mechanicTitle": "El precio justo",
  "mechanicId": "custom",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Estimar el precio total de productos sin pasarse.",
  "duration": "5",
  "points": 1,
  "content": "[{\"mediaUrl\":\"https://example.test/producto.jpg\",\"mediaName\":\"producto.jpg\",\"price\":\"2.50\"}]",
  "solution": ""
}
```

### 24. Fake news

- **Identificadores:** `libraryId: 24`; `mechanicId: multiple_choice`.
- **Objetivo:** Detectar la noticia falsa.
- **Contenido obligatorio y estructura:** Pregunta y cuatro opciones de texto o imagen; solution letra A–D. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra opciones; móvil elige una; presentador revela respuestas y correcta.
- **Modalidad:** Equipo. **Tiempo:** Sin límite predeterminado; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión del presentador.
- **Multimedia y formatos:** Imágenes opcionales para opciones. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** La veracidad real debe comprobarla quien prepare el contenido.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 24,
  "name": "Fake news",
  "mechanicTitle": "Fake news",
  "mechanicId": "multiple_choice",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Detectar la noticia falsa.",
  "duration": "",
  "points": 1,
  "content": "{\"question\":\"¿Qué noticia es falsa?\",\"answers\":{\"A\":\"Titular A\",\"B\":\"Titular B\",\"C\":\"Titular C\",\"D\":\"Titular D\"}}",
  "solution": "D",
  "participationMode": "team"
}
```

### 25. Among us

- **Identificadores:** `libraryId: 25`; `mechanicId: multiple_choice`.
- **Objetivo:** Encontrar el elemento que no encaja.
- **Contenido obligatorio y estructura:** Pregunta y cuatro opciones de texto o imagen; solution A–D. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra opciones; móvil elige; presentador revela correcta.
- **Modalidad:** Equipo. **Tiempo:** Sin límite predeterminado; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión del presentador.
- **Multimedia y formatos:** Imágenes opcionales. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 25,
  "name": "Among us",
  "mechanicTitle": "Among us",
  "mechanicId": "multiple_choice",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Encontrar el elemento que no encaja.",
  "duration": "",
  "points": 1,
  "content": "{\"question\":\"¿Cuál es el intruso?\",\"answers\":{\"A\":\"Perro\",\"B\":\"Gato\",\"C\":\"Caballo\",\"D\":\"Mesa\"}}",
  "solution": "D",
  "participationMode": "team"
}
```

### 26. Adivina adivinanza

- **Identificadores:** `libraryId: 26`; `mechanicId: riddle`.
- **Objetivo:** Resolver una adivinanza visual o textual.
- **Contenido obligatorio y estructura:** Texto en content o imagen image/*; solution obligatoria. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra enunciado; móvil escribe; presentador revela.
- **Modalidad:** Según concurso. **Tiempo:** Sin límite predeterminado; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; revisión manual.
- **Multimedia y formatos:** Imagen opcional. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 26,
  "name": "Adivina adivinanza",
  "mechanicTitle": "Adivina adivinanza",
  "mechanicId": "riddle",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Resolver una adivinanza visual o textual.",
  "duration": "",
  "points": 1,
  "content": "Tiene agujas y no cose.",
  "solution": "Reloj"
}
```

### 27. La vuelta al cole

- **Identificadores:** `libraryId: 27`; `mechanicId: number`.
- **Objetivo:** Resolver un problema de cálculo.
- **Contenido obligatorio y estructura:** content no vacío y solution numérica finita. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra problema; móvil introduce número; presentador revisa y revela.
- **Modalidad:** Según concurso. **Tiempo:** 150 s por defecto; configurable según reglas comunes.
- **Puntuación:** Puntos configurados; respuesta numérica exacta.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Acepta coma o punto decimal.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 27,
  "name": "La vuelta al cole",
  "mechanicTitle": "La vuelta al cole",
  "mechanicId": "number",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Resolver un problema de cálculo.",
  "duration": "2.5",
  "points": 1,
  "content": "¿Cuánto es 7 por 8?",
  "solution": "56"
}
```

### 28. A lo Picasso

- **Identificadores:** `libraryId: 28`; `mechanicId: drawing`.
- **Objetivo:** Dibujar para que el propio equipo adivine.
- **Contenido obligatorio y estructura:** Una consigna distinta por equipo en líneas separadas; máximo 300 caracteres cada una. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** Una persona dibuja desde móvil; TV muestra dibujo; equipo responde oralmente; presentador controla turnos y aciertos.
- **Modalidad:** Oral. **Tiempo:** 60 s por turno por defecto; configurable según reglas comunes.
- **Puntuación:** Presentador confirma acierto y puntos.
- **Multimedia y formatos:** Sin archivo obligatorio; dibujo en móvil. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se exige al menos una consigna por equipo participante.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 28,
  "name": "A lo Picasso",
  "mechanicTitle": "A lo Picasso",
  "mechanicId": "drawing",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Dibujar para que el propio equipo adivine.",
  "duration": "",
  "points": 1,
  "content": "Casa\nBarco",
  "solution": "",
  "participationMode": "oral"
}
```

### 29. Cine para sordos

- **Identificadores:** `libraryId: 29`; `mechanicId: mime`.
- **Objetivo:** Representar una película con mímica.
- **Contenido obligatorio y estructura:** Prepara tres películas distintas por equipo, una por línea, de hasta 300 caracteres. Se reparte una película por equipo en cada vuelta. Los concursos con menos contenido reparten una o dos por equipo. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** La persona elegida representa la película que ve en su móvil y puede pasarla. El presentador valida cada acierto. Todas las películas del equipo comparten un reloj.
- **Modalidad:** Oral. **Tiempo:** 60 s por turno por defecto; configurable según reglas comunes.
- **Puntuación:** Presentador confirma aciertos.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se exige una consigna por equipo participante.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 29,
  "name": "Cine para sordos",
  "mechanicTitle": "Cine para sordos",
  "mechanicId": "mime",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Representar una película con mímica.",
  "duration": "",
  "points": 1,
  "content": "Película A\nPelícula B",
  "solution": "",
  "participationMode": "oral"
}
```

### 30. Yo a ti te conozco

- **Identificadores:** `libraryId: 30`; `mechanicId: silhouette`.
- **Objetivo:** Identificar persona con silueta y después imagen borrosa.
- **Contenido obligatorio y estructura:** content JSON textual con silhouetteUrl, blurredUrl y solutionUrl; solution textual. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra silueta y luego borrosa; móvil responde; presentador avanza pistas y revela imagen original.
- **Modalidad:** Equipo. **Tiempo:** Sin límite predeterminado; configurable según reglas comunes.
- **Puntuación:** Dos puntos con primera pista; uno con segunda.
- **Multimedia y formatos:** Tres imágenes. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 30,
  "name": "Yo a ti te conozco",
  "mechanicTitle": "Yo a ti te conozco",
  "mechanicId": "silhouette",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar persona con silueta y después imagen borrosa.",
  "duration": "",
  "points": 2,
  "content": "{\"silhouetteUrl\":\"https://example.test/silueta.png\",\"blurredUrl\":\"https://example.test/borrosa.png\",\"solutionUrl\":\"https://example.test/original.png\"}",
  "solution": "Persona de ejemplo",
  "participationMode": "team"
}
```

### 31. Top 10

Las importaciones llevan `topTenScoringVersion: 2`, 90 segundos y 3 puntos para quienes completan la lista. Si nadie llega a diez, el mejor resultado positivo recibe 2 puntos. Las pruebas sin versión conservan la puntuación histórica.


- **Identificadores:** `libraryId: 31`; `mechanicId: top_ten`.
- **Objetivo:** Completar una lista de diez respuestas.
- **Contenido obligatorio y estructura:** Tema en content y exactamente diez líneas únicas en solution; variantes separadas por |. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra tema; móvil añade respuestas; presentador cierra y revela clasificación y lista.
- **Modalidad:** Equipo. **Tiempo:** 120 s por defecto; configurable según reglas comunes.
- **Puntuación:** Diez aciertos: 2 puntos; si nadie completa, mejor resultado positivo: 1, con empates.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Las variantes normalizadas no pueden pertenecer a más de una entrada.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 31,
  "name": "Top 10",
  "mechanicTitle": "Top 10",
  "mechanicId": "top_ten",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Completar una lista de diez respuestas.",
  "duration": "",
  "points": 2,
  "content": "Números del uno al diez",
  "solution": "uno\ndos\ntres\ncuatro\ncinco\nseis\nsiete\nocho\nnueve\ndiez",
  "participationMode": "team"
}
```

### 32. Tabú

- **Identificadores:** `libraryId: 32`; `mechanicId: taboo`.
- **Objetivo:** Explicar palabras sin usar términos prohibidos.
- **Contenido obligatorio y estructura:** Prepara tres tarjetas por equipo, una por línea, en orden de reparto. Para importar, escribe la palabra seguida de seis términos prohibidos distintos separados por |. El máximo es de 300 caracteres por línea. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** La persona elegida ve la tarjeta y puede pasarla desde su móvil. Los rivales ven la tarjeta y pueden marcar una infracción. La primera infracción, el pase o la validación del presentador abren la siguiente tarjeta con el mismo reloj.
- **Modalidad:** Oral. **Tiempo:** 60 s por turno por defecto; configurable según reglas comunes.
- **Puntuación:** Presentador confirma resultado.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 32,
  "name": "Tabú",
  "mechanicTitle": "Tabú",
  "mechanicId": "taboo",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Explicar palabras sin usar términos prohibidos.",
  "duration": "",
  "points": 2,
  "content": "Sol|luz|estrella\nMar|agua|olas",
  "solution": "",
  "participationMode": "oral"
}
```

### 33. La subasta

- **Identificadores:** `libraryId: 33`; `mechanicId: auction`.
- **Objetivo:** Pujar por número de respuestas de una categoría.
- **Contenido obligatorio y estructura:** Categoría en content. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** En la modalidad por equipos, cada anfitrión escribe una puja o se retira desde su móvil. En la modalidad oral el presentador registra la decisión. El ganador intenta cumplir su puja.
- **Modalidad:** Equipo. **Tiempo:** 30 s para el reto por defecto; configurable según reglas comunes.
- **Puntuación:** Gana puntos configurados si cumple; los pierde si falla.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Pujas enteras crecientes hasta 30; 0 equivale a retirarse.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 33,
  "name": "La subasta",
  "mechanicTitle": "La subasta",
  "mechanicId": "auction",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Pujar por número de respuestas de una categoría.",
  "duration": "",
  "points": 2,
  "content": "Capitales europeas",
  "solution": "",
  "participationMode": "team"
}
```

### 34. La patata caliente

- **Identificadores:** `libraryId: 34`; `mechanicId: hot_potato`.
- **Objetivo:** Dar respuestas por turnos antes de que explote la patata.
- **Contenido obligatorio y estructura:** Categoría en content. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** Presentador controla el turno y la validez oral; TV muestra estado y desenlace.
- **Modalidad:** Oral. **Tiempo:** Sin duración predeterminada en rounds; configurable según reglas comunes.
- **Puntuación:** Quien conserva la patata obtiene 0; los demás equipos participantes reciben los puntos configurados.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 34,
  "name": "La patata caliente",
  "mechanicTitle": "La patata caliente",
  "mechanicId": "hot_potato",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Dar respuestas por turnos antes de que explote la patata.",
  "duration": "",
  "points": 1,
  "content": "Frutas",
  "solution": "",
  "participationMode": "oral"
}
```

### 35. La conexión oculta

La importación exige tres grupos de cuatro palabras distintas y 120 segundos. Otorga 2 puntos por completar los tres grupos. El formato anterior de cuatro grupos sigue disponible en concursos guardados.


- **Identificadores:** `libraryId: 35`; `mechanicId: connections`.
- **Objetivo:** Agrupar 16 palabras en cuatro categorías.
- **Contenido obligatorio y estructura:** solution con cuatro líneas «categoría|palabra|palabra|palabra|palabra». El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV muestra cuadrícula; móvil agrupa; presentador cierra y revela grupos.
- **Modalidad:** Equipo. **Tiempo:** 3 min de plantilla; configurable según reglas comunes.
- **Puntuación:** Mejor número positivo de grupos correctos recibe puntos configurados, incluidos empates.
- **Multimedia y formatos:** No obligatorio. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Cuatro etiquetas distintas y 16 palabras distintas tras normalización.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 35,
  "name": "La conexión oculta",
  "mechanicTitle": "La conexión oculta",
  "mechanicId": "connections",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Agrupar 16 palabras en cuatro categorías.",
  "duration": "3",
  "points": 3,
  "content": "",
  "solution": "Color|rojo|azul|verde|rosa\nFruta|pera|uva|kiwi|melón\nAnimal|gato|perro|lince|tigre\nForma|círculo|cuadro|rombo|óvalo",
  "participationMode": "team"
}
```

### 36. El código secreto

- **Identificadores:** `libraryId: 36`; `mechanicId: secret_code`.
- **Objetivo:** Resolver cuatro acertijos para obtener cuatro dígitos.
- **Contenido obligatorio y estructura:** Cuatro pistas con texto o imagen y solution de exactamente cuatro dígitos. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV presenta acertijos; móvil envía código; presentador cierra y revela.
- **Modalidad:** Equipo. **Tiempo:** 90 s por defecto; configurable según reglas comunes.
- **Puntuación:** Primer equipo con código correcto obtiene puntos configurados.
- **Multimedia y formatos:** Imágenes opcionales por pista. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 36,
  "name": "El código secreto",
  "mechanicTitle": "El código secreto",
  "mechanicId": "secret_code",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Resolver cuatro acertijos para obtener cuatro dígitos.",
  "duration": "1.5",
  "points": 3,
  "content": "{\"clues\":[{\"text\":\"Pista 1\",\"imageUrl\":\"\",\"imageName\":\"\",\"imageAlt\":\"\"},{\"text\":\"Pista 2\",\"imageUrl\":\"\",\"imageName\":\"\",\"imageAlt\":\"\"},{\"text\":\"Pista 3\",\"imageUrl\":\"\",\"imageName\":\"\",\"imageAlt\":\"\"},{\"text\":\"Pista 4\",\"imageUrl\":\"\",\"imageName\":\"\",\"imageAlt\":\"\"}]}",
  "solution": "1234",
  "participationMode": "team"
}
```

### 37. Publicidad encubierta

- **Identificadores:** `libraryId: 37`; `mechanicId: hidden_ad`.
- **Objetivo:** Identificar marca, empresa o producto de un anuncio.
- **Contenido obligatorio y estructura:** Vídeo video/* y una o varias respuestas aceptadas en líneas de solution. El JSON siguiente muestra los campos y su tipo. Los demás campos comunes y metadatos multimedia son opcionales salvo indicación expresa.
- **Cantidad y respuestas:** una prueba por instancia; número de elementos y tipo de respuesta según el contenido y el desarrollo indicados.
- **Desarrollo, TV, móvil, presentador y solución:** TV reproduce vídeo; móvil responde texto; presentador cierra y revela solución.
- **Modalidad:** Equipo. **Tiempo:** Sin límite predeterminado; configurable según reglas comunes.
- **Puntuación:** Compara respuestas normalizadas con alternativas; puntos configurados.
- **Multimedia y formatos:** Un vídeo. Se aplican los formatos de la sección común.
- **Restricciones y particularidades:** Se aplican las validaciones indicadas y las reglas comunes. No se ha deducido una restricción adicional.

**Ejemplo JSON ilustrativo:**

```json
{
  "libraryId": 37,
  "name": "Publicidad encubierta",
  "mechanicTitle": "Publicidad encubierta",
  "mechanicId": "hidden_ad",
  "type": "Ejemplo",
  "icon": "🎲",
  "description": "Identificar marca, empresa o producto de un anuncio.",
  "duration": "",
  "points": 2,
  "content": "",
  "solution": "Marca ejemplo\nEmpresa ejemplo",
  "participationMode": "team",
  "mediaUrl": "https://example.test/anuncio.mp4",
  "mediaType": "video/mp4"
}
```

### 38. Teléfono roto dibujado

- **Identificadores** · `libraryId: 38` y `mechanicId: drawing_telephone`.
- **Contenido** · Una palabra o frase inicial de hasta 100 caracteres. Para importar, usa `participationMode: "individual"`, `solution: ""` y `assets: {}`. La duración opcional se aplica a cada turno; vacía o 0 deja el tiempo ilimitado. El valor predeterminado es 0 puntos.
- **Turnos** · El presentador ordena entre 2 y 10 personas por equipo. Cada equipo juega un número par de turnos: dos personas juegan dos turnos, tres juegan cuatro y así sucesivamente. Si hace falta, se repite una persona. La primera dibuja la frase inicial y la siguiente define el dibujo; se alternan hasta terminar con una definición. La última intervención se asigna a alguien distinto de quien recibió la frase inicial. Si se agota el tiempo, se salta la intervención y se conserva la última aportación enviada.
- **Proyección** · La TV anuncia quién juega y conserva el contenido en privado hasta que el presentador pulsa «Revelar cadena en TV». La galería compara la frase inicial con el último dibujo o la última interpretación y muestra todos los pasos en orden.
- **Presentación** · Escena de tarjetas, mascota con auricular y lápiz, melodía de entrada y tema instrumental para los turnos.
- **Puntuación** · Opcional y manual. Un participante ausente puede saltarse desde Host y el siguiente recibe la consigna pendiente.

```json
{
  "libraryId": 38,
  "content": "Un pulpo con paraguas",
  "solution": "",
  "duration": "",
  "points": 0,
  "participationMode": "individual",
  "assets": {}
}
```

### 39. El último en pie

- `libraryId: 39` y `mechanicId: last_standing`. Se responde oralmente en turnos individuales por equipos.
- Cada equipo empieza con 90 s, configurable en Studio. Su reloj solo corre cuando le toca. El presentador marca acierto o fallo y la TV muestra la siguiente imagen. El fallo elimina a quien responde y descuenta 2 s adicionales. El último equipo con tiempo y jugadores en pie gana.
- En Studio, prepara de 2 a 256 imágenes distintas, con sus respuestas esperadas. Se muestran en el orden del banco. Para importar, serializa el array de respuestas en `content`, deja `solution` vacía, usa `duration: "1.5"` y `participationMode: "oral"`, y asocia `standing.0`, `standing.1` y así sucesivamente hasta `standing.31`.
- Si se agotan las imágenes, los relojes se detienen. En una sesión convencional, añade nuevas imágenes al final del banco y continúa, o cierra en empate.

## Prueba piloto

- **Identificador:** `mobile-answer-pilot`; no tiene `libraryId` ni es una prueba de biblioteca. Es una configuración del concurso, no una instancia `Test`.
- **Objetivo y desarrollo:** practicar una pregunta de cuatro opciones antes del concurso. El presentador la inicia, pasa por prueba, respuestas y solución y debe completarla antes de activar las pruebas. TV presenta pregunta/opciones y respuestas; en equipo el anfitrión responde y las respuestas pueden revelarse por equipo; individual responde cada jugador; oral se resuelve en voz alta. Con participación por equipo se necesita al menos un equipo y anfitrión elegido por cada uno.
- **Contenido:** `question` texto, `answers` objeto A–D, `correctOption` una de A–D, `duration` cadena y `participationMode` team/individual/oral. El lector aplica valores predeterminados a datos ausentes; para una experiencia útil completar la pregunta y las cuatro opciones. Modalidad predeterminada: equipo. Duración vacía: sin un valor específico configurado.
- **Cantidad y respuesta:** una pregunta y cuatro opciones; una letra A–D. **Puntuación:** no puntúa. **Multimedia:** no requiere material añadido; la TV utiliza ilustraciones internas. **Revelación:** presentador muestra las respuestas y la solución correcta. Los cambios se guardan en el concurso y requieren reiniciar la piloto desde Host.

```json
{
  "question": "¿Qué color tiene el cielo despejado?",
  "answers": {"A": "Azul", "B": "Verde", "C": "Rojo", "D": "Negro"},
  "correctOption": "A",
  "duration": "1",
  "participationMode": "team"
}
```

## Límites y aspectos pendientes de aclaración

- La biblioteca permite contenido nuevo, pero no se ha identificado un contrato de importación JSON para que ChatGPT cree un concurso por sí solo ni un servicio que obtenga o edite recursos multimedia automáticamente. Acordar cómo se entregan y cargan los archivos y los datos.
- Las plantillas y resúmenes de ejemplo no proporcionan preguntas completas reales para cada prueba. Para cumplir la petición de ejemplos reales por mecánica se necesitaría acceso autorizado a concursos guardados o a material original; no se han inventado.
- El análisis de validación verifica lo que el código exige, no la calidad, exactitud factual, licencias, correspondencia entre imágenes o duración física de archivos. Comprobar esos aspectos al preparar material.
- Hay compatibilidad antigua por nombre y cambios entre versiones; para GEO se conserva un formato histórico de calle/barrio, pero las instancias nuevas usan `geo_pin` y coordenadas. Las rutas de versiones anteriores pueden diferir.

## Índice final y total

1. Tu logo me suena — `image_guess`
2. Tiene los ojos de la madre — `image_guess`
3. Emojio engañao — `custom`
4. Reacción en cadena — `custom`
5. El orden de los factores — `ordering`
6. ¿Cómo decIA? — `audio_guess`
7. Alto el lápiz — `custom`
8. ¿Qué pasará? — `custom`
9. La palabreja — `custom`
10. Cinéfilos — `custom`
11. Esta se las tRAE — `short_answer`
12. De sentido común — `short_answer`
13. La peruanada — `custom`
14. Mil ojos quiero — `custom`
15. La lista — `custom`
16. Batidora musical — `audio_guess`
17. Culturetas — `short_answer`
18. Al pie de la letra — `custom`
19. La unión — `matching`
20. Pasito a pasito — `custom`
21. GEOGUESSR — `geo_pin`
22. Uno arriba uno abajo — `custom`
23. El precio justo — `custom`
24. Fake news — `multiple_choice`
25. Among us — `multiple_choice`
26. Adivina adivinanza — `riddle`
27. La vuelta al cole — `number`
28. A lo Picasso — `drawing`
29. Cine para sordos — `mime`
30. Yo a ti te conozco — `silhouette`
31. Top 10 — `top_ten`
32. Tabú — `taboo`
33. La subasta — `auction`
34. La patata caliente — `hot_potato`
35. La conexión oculta — `connections`
36. El código secreto — `secret_code`
37. Publicidad encubierta — `hidden_ad`

38. Teléfono roto dibujado — `drawing_telephone`

39. El último en pie — `last_standing`

40. Prueba piloto — `mobile-answer-pilot` (identificador de sesión, no `mechanicId`).

**Total: 39 pruebas de biblioteca + 1 piloto = 40 entradas.**
