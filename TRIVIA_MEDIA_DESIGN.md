# Incorporación multimedia desde ChatGPT

Investigación y seguimiento del 14 de diciembre de 2026. Las vías alternativas están implementadas para el entorno de QA.

## Implementación de las vías alternativas en QA

Se cierra provisionalmente el ensayo de archivos nativos de ChatGPT. El último intento volvió a mostrar `file` como cadena y no produjo una transferencia. El receptor `studio_file` queda disponible para futuras pruebas con nuevas evidencias.

`studio_media_url` descarga imágenes, audio o vídeo únicamente desde `STUDIO_MCP_MEDIA_SOURCES`. La primera autorización de cada fuente la configura el operador. A partir de esa lista, ChatGPT puede seleccionar sus identificadores y completar el flujo sin copiar archivos ni URLs firmadas. Una lista vacía bloquea las descargas por esta vía y permite seguir generando imágenes locales. Cada entrada de la configuración privada es un objeto con estos campos.

| Campo | Qué registrar |
|---|---|
| `id` | Identificador neutro, en minúsculas, con guiones o guiones bajos. Es el único dato de origen que se anuncia en `approvedSources`. |
| `url` | URL HTTPS exacta y directa del binario autorizado. Si es firmada, conservarla únicamente en la configuración privada. |
| `sha256` | Hash en minúsculas del archivo revisado y autorizado. |
| `source` | Autoría y ficha de procedencia, sin credenciales ni URL firmadas. |
| `permission` | Licencia o permiso de copia, almacenamiento y reproducción. |
| `allowDerivatives` | `true` solo si el permiso admite generar variantes. Una fuente con `false` se puede usar como original en convencional según su licencia. Sorpresa exige permiso de transformación porque recodifica la copia de presentación. |

El descargador comprueba el destino resuelto al establecer TLS, descarta redirecciones, exige que los bytes coincidan con el hash y comprueba la firma y la decodificación con FFmpeg antes de almacenar. Devuelve comprobaciones fijas como `media_source_not_approved`, `media_redirect_denied`, `media_source_unavailable` y `media_source_hash_mismatch`. Ante una URL caducada hay que renovar y aprobar la URL en la configuración; si cambian los bytes, volver a verificar licencia y hash. Los límites de tamaño y tipos son los de Studio. La procedencia se registra en la cuarentena y en el registro privado del recurso importado.

`studio_image` usa Sharp local. Compone texto, elipses, rectángulos e imágenes del mismo borrador con parámetros tipados. Las operaciones de edición son recorte, desenfoque, pixelado y silueta desde transparencia o máscara explícita. Para logos parcialmente ocultos se superpone una figura opaca. Las pistas progresivas usan varias recetas para el mismo material autorizado. La receta no recibe código ni SVG externo y el resultado siempre es PNG. Cada lado de una composición admite hasta 1.600 px, con un máximo de 24 capas. Las fuentes de edición se limitan a un fotograma y ocho millones de píxeles. La procedencia original se hereda y sus huellas se incorporan al historial privado junto con el hash de la variante.

El flujo de QA es `studio_reserve → studio_media_url / studio_image → studio_save → studio_validate → studio_history → studio_confirm`. Con `technicalOnly:true`, Studio guarda el borrador cuando todos los recursos tienen procedencia registrada y el historial de la revisión actual se comprobó. Esta vía mantiene la decodificación, los campos obligatorios, la integridad y los permisos por fase. Devuelve `ready:false` y registra que no se certificó la revisión editorial ni la reproducción humana. La confirmación editorial sigue disponible con sus evidencias. La interfaz de ChatGPT todavía puede pedir aprobación para una llamada de escritura.

Para repetir con ChatGPT, configurar las fuentes aprobadas en la terminal de Next antes de iniciarlo. Si solo se probará generación, usar `[]`. Reiniciar únicamente Next con las mismas variables de Firebase y túnel, actualizar el complemento existente y abrir un chat nuevo. Pedir las cuatro pruebas de IDs 12, 17, 20 y 26 con una imagen por prueba. Usar ilustración local en 12 y 26, una foto autorizada en 17 si documenta un hecho, y una de las pistas con imagen en 20. Pedir que se guarde con `technicalOnly:true` en QA, con evidencias de procedencia privadas. Comprobar el recibo, la ficha neutra en Studio y las fases de Presentador y TV. Los jugadores no deben tener acceso al chat que prepara la solución.

### Fuente pública comprobada

Se descargó por HTTPS el JPEG de demostración de la colección `cc0-images` de MDN, se verificó su hash y se importó por `studio_media_url` con un cliente MCP local y Storage Emulator. La misma suite confirmó una importación convencional con esa imagen y otra sorpresa con PNG generados. Chrome verificó que el logo generado aparece en la pregunta, que la solución carga una imagen distinta y que la TV se puede desvincular. Las regresiones de audio y vídeo desde URL usaron HTTPS simulado, bytes reales sintéticos y FFmpeg. La comprobación de Wikimedia por una vía independiente devolvió HTTP 429; no se incorporó como fuente de prueba. Ninguna de estas comprobaciones ejecutó las herramientas nuevas desde ChatGPT real. [Ejemplo de la imagen en MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img).

Para repetir con esa misma fuente, en la terminal PowerShell de Next puede usarse esta configuración de QA. Si ya hay fuentes registradas, añadir la entrada a la lista existente. El ensayo local usó el almacén de certificados del sistema con `NODE_OPTIONS=--use-system-ca`. La verificación TLS siguió activa.

```powershell
$env:STUDIO_MCP_MEDIA_SOURCES='[{"id":"qa-fruit-cc0","url":"https://interactive-examples.mdn.mozilla.net/media/cc0-images/grapefruit-slice-332-332.jpg","sha256":"d67ab36d79bb8103c204c40a9ba0559238b03c7a7f1d7e85b7f98636c4c8ae52","source":"MDN Interactive Examples, coleccion cc0-images","permission":"CC0","allowDerivatives":true}]'
npm run dev -- --hostname 127.0.0.1 --port 3188
```

En ChatGPT, después de actualizar el complemento, pedir que reserve un borrador nuevo, incorpore `qa-fruit-cc0` con `studio_media_url`, use ese ID en `assets.mediaUrl` de la prueba 17 y genere con `studio_image` las tres imágenes restantes. Confirmar solo tras guardar, validar y comprobar el historial de la misma revisión. Si aparece `media_source_hash_mismatch`, revisar de nuevo los bytes y derechos antes de cambiar el hash registrado.

## Diagnóstico

### Descriptor activo después de actualizar el complemento

El usuario reinició Next, actualizó el complemento y probó en una conversación nueva con un adjunto. ChatGPT informó que veía `file` como cadena y que disponía de su identificador, pero no de la URL temporal autorizada. En este intento no invocó `studio_file`. El borrador técnico sigue en estado `draft` y tiene cero archivos registrados.

Se comprobó la respuesta HTTP JSON real de `POST http://127.0.0.1:3188/mcp` con `tools/list`. Las diez peticiones, sin versión explícita y con `2025-03-26`, `2025-06-18`, `2025-11-25` y `2026-07-28`, cada una con y sin `Origin: https://chatgpt.com`, devolvieron HTTP 200 y el mismo descriptor. Se verificó CORS en las peticiones con origen. La versión moderna añade `resultType:"complete"` al resultado, fuera de la lista de herramientas. SHA-256 del descriptor JSON compactado tal como se recibió: `29960de4464f6d1683fd2db68e0aab5dca13c37de3a4b2c7bdee21229dd48591`.

El `inputSchema` publicado tiene esta estructura, con las descripciones omitidas en el extracto.

```json
{
  "type": "object",
  "properties": {
    "id": { "type": "string", "pattern": "^[a-f0-9]{64}$" },
    "file": {
      "type": "object",
      "properties": {
        "download_url": { "type": "string" },
        "file_id": { "type": "string" },
        "mime_type": { "type": "string" },
        "file_name": { "type": "string" }
      },
      "required": ["download_url", "file_id"],
      "additionalProperties": false
    }
  },
  "required": ["id", "file"],
  "additionalProperties": false
}
```

El descriptor incluye `_meta["openai/fileParams"]=["file"]` y OAuth con alcance `studio:media` tanto en `securitySchemes` como en su espejo de `_meta`. La muestra oficial `analyze_file` declara el objeto en `$defs.OpenAIFile` y hace referencia con `$ref`. Studio publica la misma estructura en línea. El requisito documentado es que el campo de primer nivel se resuelva a un objeto o arreglo de archivos. Las cuatro propiedades, las dos obligatorias y la anotación de archivos coinciden. En la muestra oficial las anotaciones describen una lectura. Studio anuncia `readOnlyHint:false`, `openWorldHint:true`, `destructiveHint:false` e `idempotentHint:false`. Esas anotaciones describen la operación, y la selección del campo de archivo se declara en `openai/fileParams`. [Ejemplo oficial de entradas de archivo](https://developers.openai.com/plugins/reference#define-file-inputs).

`src/app/mcp/route.ts` delega en `rpc`. `src/lib/mcp/transport.ts` devuelve `{tools}` mediante la respuesta JSON compartida. Los encabezados de Next y CORS no modifican el cuerpo. La validación de argumentos y la descarga se ejecutan después, en `tools/call`. La evidencia local sitúa el bloqueo después del descriptor emitido por Studio y antes de la invocación. Queda sin observar la representación interna de ChatGPT. La cadena reportada podría ser una representación del identificador en el cliente, una transformación de metadatos o una limitación al autorizar ese adjunto para el complemento. El intento con metadatos ya actualizados no permite atribuirlo a una caché antigua ni descartar un problema del adaptador de ChatGPT. Tampoco acredita una limitación general de los complementos personalizados.

El esquema y el código funcional se conservaron. Repetir con el complemento y túnel existentes cuando el cliente pueda asignar el adjunto como archivo autorizado. En un chat nuevo, adjuntar o seleccionar un PNG/JPEG propio desde el selector que ofrezca ChatGPT y pedir solo `studio_file` sobre el borrador técnico. Si todavía aparece como cadena y no hay llamada, registrar el momento, la vista de metadatos si la interfaz la ofrece y el resultado sin datos de archivo. Compartir con soporte de OpenAI el descriptor público de arriba y pedir que verifiquen la adaptación de `openai/fileParams` y la autorización del adjunto. Un cambio futuro del descriptor requiere **Refresh / Actualizar** y chat nuevo para un complemento personalizado. El estado actual no requiere reiniciar, reconectar ni crear una versión. Un posible control distinto, a evaluar por separado, es un widget con el selector autorizado y `window.openai.getFileDownloadUrl` cuando sus APIs estén disponibles. [Actualización de metadatos](https://developers.openai.com/plugins/deploy/connect-chatgpt#refresh-metadata), [APIs de archivo de la interfaz](https://developers.openai.com/plugins/reference#file-apis).

### Control real con un adjunto JFIF

ChatGPT reconoció el adjunto real, creó el borrador técnico y llamó dos veces a `studio_file`. Reportó primero una ruta de su entorno de archivos y luego un identificador nativo. Studio respondió `file_unavailable_or_invalid`. Una consulta de metadatos confirmó que el borrador sigue en estado `draft` y tiene cero archivos registrados.

Como valores de `download_url`, una ruta del entorno de ChatGPT y un identificador `file_…` son referencias incompletas y fallan antes de descargar. OpenAI documenta un objeto con URL HTTPS temporal e identificador nativo, con nombre y MIME opcionales. No se dispone de los argumentos exactos de las dos llamadas anteriores. Queda por confirmar si el cliente envió esos valores como URL, si omitió la URL o si entregó otra referencia que Studio rechazó. El mismo error anterior agrupaba referencias, destino, descarga y formato. Un identificador por sí solo no autoriza a Studio a consultar un archivo de ChatGPT. El método documentado para obtener una URL nueva por ID es de un widget de ChatGPT y requiere que ese archivo esté autorizado para el complemento. [Contrato de archivo](https://developers.openai.com/plugins/reference#define-file-inputs).

El esquema conserva `_meta["openai/fileParams"]=["file"]` y los mismos tipos, nombres y campos obligatorios. Las descripciones aclaran que el cliente debe enviar la referencia completa que asigna al adjunto. Studio normaliza `image/jfif`, `image/pjpeg` e `image/jpg` como declaraciones de JPEG. Sigue exigiendo que coincidan con la firma JPEG. PNG y WebP conservan la misma comprobación. La decodificación completa sigue en la validación del borrador.

### Repetir el control en QA

1. Reiniciar únicamente Next.js. En la terminal actual pulsar `Ctrl+C` y ejecutar `npm run dev -- --hostname 127.0.0.1 --port 3188` con las mismas variables de Firebase y túnel. Mantener Firebase Emulator y el cliente de túnel en marcha.
2. En la ficha del complemento existente en ChatGPT, pulsar **Refresh / Actualizar**, porque cambiaron las descripciones. Abrir una conversación nueva con ese mismo complemento. Para este servidor MCP personalizado basta actualizar sus metadatos. [Actualizar un complemento personalizado](https://developers.openai.com/plugins/deploy/connect-chatgpt#refresh-metadata).
3. Adjuntar primero un JPEG o PNG pequeño y propio desde el selector de archivos de ChatGPT. Pedir «Usa el adjunto de este mensaje como parámetro nativo de archivo de `studio_file` en mi borrador técnico. Si no puedes adjuntarlo como archivo de herramienta, detente y dímelo. No sustituyas la URL del adjunto por una ruta ni por su ID. No confirmes el concurso». Indicar el ID del borrador técnico y aprobar la importación del archivo si se solicita. Tras el control, repetir con el JFIF.
4. Leer en la terminal de Next el registro `[studio-file]` y anotar `phase`, `check`, `status` y, cuando aparezca, `upstreamStatus`. Para `download_allowlist_empty` o `download_host_not_allowed`, comprobar el nombre de host del proveedor mediante los detalles del cliente, si están disponibles. Revisar y autorizar únicamente ese host exacto antes de reiniciar Next y pedir una referencia fresca. Si el cliente no expone el host, dejar la descarga bloqueada. Para un HTTP 401/403/404/410 del proveedor, pedir una referencia nueva. Esos estados por sí solos no prueban caducidad.
5. El criterio de éxito es un resultado `uploaded` con ID de Studio y un asset privado en el emulador. Solo entonces pasar a validación y reproducción. No compartir la URL, el ID nativo, las cabeceras ni el contenido al comunicar el resultado.

Los diagnósticos distinguen referencia, borrador, descarga, formato y almacenamiento. Si el cliente rechaza la llamada antes de que llegue a Studio, no aparecerá `[studio-file]`. El control real sigue pendiente. Para generar imágenes, reanexar un resultado accesible y probar primero como archivo adjunto. Audio y vídeo requieren repetir el mismo ensayo de forma independiente con MP3/WAV o MP4 compatibles y confirmar los permisos y la disponibilidad en el cliente.

### Investigación anterior al control

El usuario verificó por OpenAI Tunnel el OAuth, la lectura del catálogo, el esquema y las guías, dos importaciones desde ChatGPT, la comprobación antirrepetición y una partida completa con Presentador sorpresa, TV independiente en el mismo navegador y participantes simulados. En la prueba de cuatro imágenes ChatGPT reconoció `studio_file`. Según el ensayo reportado, no se ejecutó una transferencia. La primera incógnita es si el cliente llegó a ofrecer un archivo elegible a la herramienta. La evidencia disponible no identifica un rechazo de descarga ni permite atribuirlo a un fallo general de ChatGPT.

La inspección de `tools/list` en `127.0.0.1:3188/mcp` devolvió HTTP 200 y diez herramientas. La descripción de `studio_file` exige `id` del borrador y `file`, declara `_meta["openai/fileParams"]=["file"]` y requiere `studio:media`. El objeto `file` declara las cuatro cadenas del contrato. Solo `download_url` y `file_id` son obligatorias. La escritura está marcada con `readOnlyHint:false` y `openWorldHint:true`. La forma en línea cumple la referencia de OpenAI. Queda por comprobar cómo la interpreta la versión de metadatos instalada en ChatGPT y si pide confirmación de escritura. [Referencia de parámetros de archivo](https://developers.openai.com/plugins/reference#define-file-inputs), [actualización de metadatos](https://developers.openai.com/plugins/deploy/connect-chatgpt#refresh-metadata).

`src/lib/mcp/media.ts` usa el `file_id` para comprobar la forma del parámetro. Descarga los bytes usando la URL temporal y no consulta la API Files de OpenAI. Exige HTTPS, host exacto en `STUDIO_MCP_FILE_HOSTS`, IPv4 pública validada al conectar, puerto estándar, respuesta 200 sin redirección ni compresión y un plazo de 20 s. La configuración de arranque de QA documentada deja la lista vacía. Si el proceso real sigue con ese valor, rechazará cualquier descarga aunque ChatGPT adjunte correctamente el archivo. El host real, la vigencia, la necesidad de cabeceras y la accesibilidad desde Next siguen pendientes. No ampliar la lista por conjetura. El cliente recibe un error de medio genérico para varios fallos distintos.

El receptor reutiliza `uploadAsset` y guarda bytes privados e identificador por borrador y SHA-256. Acepta PNG, JPEG, WebP, MP3, WAV y MP4, con tamaño positivo estrictamente inferior a 50 MiB. `uploaded` significa que llegaron los bytes. La validación posterior comprueba integridad, decodificación, duración cuando aplica y referencias. La confirmación requiere evidencias. La batería existente comprobó descarga HTTPS simulada, subida binaria por un cliente controlado, Storage Emulator y reproducción de archivos sintéticos. Es cobertura del servidor y los reproductores, no evidencia de que ChatGPT o Suno entreguen archivos reales. En esta investigación solo se consultó el esquema local en ejecución y se comprobó que el FFmpeg local no anuncia decodificador SVG. No se hicieron cargas, descargas de recursos de concurso ni cambios en el servidor.

## Qué puede transportar ChatGPT

| Origen | Capacidad documentada | Qué queda por probar en este complemento |
|---|---|---|
| PNG o JPEG adjunto por el usuario | ChatGPT acepta imágenes adjuntas. El contrato de Plugins describe referencias autorizadas que el cliente puede asignar a parámetros de archivo. | Una foto propia con nombre neutro debe producir una llamada real y bytes en Storage Emulator. Es el control para las siguientes pruebas. |
| Imagen generada en ChatGPT | OpenAI documenta generación, guardado y descarga. Según la cuenta se puede volver a adjuntar desde Biblioteca o Espacio. | La entrega automática del resultado recién generado al MCP personalizado no está documentada como garantía. Probar primero en el mismo turno y, por separado, con reanexado explícito. Descargar y volver a adjuntar es una opción asistida. |
| Archivo generado por una herramienta de datos o por otro complemento | Puede aparecer como artefacto, archivo guardado, enlace o reproductor. OpenAI documenta generar y adjuntar archivos guardados cuando están disponibles. | Un enlace visible, una referencia de otro complemento y un archivo autorizado para Studio son resultados distintos. Comprobar qué devuelve cada herramienta y si el cliente puede asignarlo a `file`. |
| Imagen encontrada en Internet | Una búsqueda puede aportar una página, una miniatura o la URL de un original. Descargar y adjuntar el original autorizado es una opción asistida. | No hay garantía de que un resultado web se materialice como referencia de archivo MCP. Una URL directa autorizada puede importarse por otra vía, sin fabricar `file_id`. |
| Audio adjunto | OpenAI documenta cargas de audio en modelos, planes y espacios elegibles. Entre sus formatos están MP3 y WAV, que Studio ya acepta. | Probar primero MP3, luego WAV. Verificar transferencia y reproducción separadamente. Que ChatGPT analice o transcriba un audio no acredita su entrega a Studio. |
| Vídeo adjunto | OpenAI documenta disponibilidad variable de adjuntos según cuenta, aplicación y método de carga. | Probar MP4 pequeño H.264/AAC. Independizar el soporte de adjuntos, el envío a MCP y la decodificación en TV. |

[Referencia de archivos de Plugins](https://developers.openai.com/plugins/reference#file-apis), [imágenes en ChatGPT](https://help.openai.com/en/articles/11084440-images-in-chatgpt), [Biblioteca y archivos generados](https://help.openai.com/en/articles/20001052-using-library-to-manage-files-in-chatgpt), [adjuntos de audio y vídeo](https://help.openai.com/en/articles/8555545-uploading-files-audio-and-videos-to-chatgpt). El contrato `openaiFileIdRefs` y los cinco minutos de validez que documentan [GPT Actions](https://developers.openai.com/api/docs/actions/sending-files) pertenecen a otra interfaz. La referencia de Plugins no fija ese plazo, un host único ni un límite de tamaño aplicable a todo MCP. Las capacidades de las API Files e Images tampoco forman parte de la suscripción de ChatGPT.

## Matriz de las mecánicas

Clasificación del importador MCP v1. Los nombres de campos son los de `assets`, con identificadores de Studio como valores. Una mecánica sin archivos puede conservar sus animaciones, sonidos comunes o mapas de interfaz. La matriz cruza `src/lib/import-converter.ts`, `src/lib/import-validation.ts`, `src/lib/surprise-policy.ts` y el [catálogo](TRIVIA_GAME_CATALOG.md).

| ID · Mecánica | Archivo importado | Preparación o fase |
|---|---|---|
| 1 · Tu logo me suena | 2 imágenes obligatorias | `logoMysteryImageUrl` en prueba, `logoSolutionImageUrl` en solución. Logo real con permiso para adaptar. |
| 2 · Tiene los ojos de la madre | 2 imágenes obligatorias | Mismos campos que 1. Foto infantil y retrato adulto verificables de la misma persona. |
| 3 · Emojio engañao | Ninguno | Secuencia de emoji en texto. |
| 4 · Reacción en cadena | Ninguno | Texto. |
| 5 · El orden de los factores | 5 vídeos obligatorios | `orderingItems.A` a `.E`. Solo clip activo. Títulos y años reservados. |
| 6 · ¿Cómo decIA? | 1 audio obligatorio | `mediaUrl`, reinterpretación autorizada de 40 s. |
| 7 · Alto el lápiz | Ninguno | Texto. |
| 8 · ¿Qué pasará? | 2 vídeos obligatorios | `whatNextPreviewUrl` antes de preguntas y `mediaUrl` con vídeo completo en solución. El completo dura 60–120 s. |
| 9 · La palabreja | Ninguno | Texto. |
| 10 · Cinéfilos | 7 vídeos obligatorios | `cinemaItems.A` a `.G`. Un clip por vez, títulos en solución. |
| 11 · Esta se las tRAE | Ninguno | Texto. |
| 12 · De sentido común | 1 imagen opcional | `mediaUrl`, necesaria si falta texto. Apta para dibujo determinista. |
| 13 · La peruanada | Ninguno | Texto. |
| 14 · Mil ojos quiero | 1 vídeo obligatorio | `mediaUrl` antes de las dos preguntas. Verificar detalles visibles en el montaje final. |
| 15 · La lista | Ninguno | Texto. |
| 16 · Batidora musical | 1 audio obligatorio | `mediaUrl`, mezcla final de 30–60 s. Instrumental y voz son insumos privados. |
| 17 · Culturetas | 1 imagen opcional | `mediaUrl` de apoyo en pregunta. Real si documenta un hecho o sujeto. |
| 18 · Al pie de la letra | 2 audios obligatorios | `mediaUrl` del corte y `completeSong` en resolución. Derechos sobre grabación y letra. |
| 19 · La unión | Ninguno | Parejas textuales. |
| 20 · Pasito a pasito | 0–4 imágenes condicionales | `clues.0` a `.3` según el tipo de cada una de las cuatro pistas. Solo pista vigente. |
| 21 · GEOGUESSR | 1 imagen obligatoria | `mediaUrl` de lugar real, coordenadas privadas hasta solución. El mapa de interfaz va por separado. |
| 22 · Uno arriba uno abajo | Ninguno | Estimación numérica. |
| 23 · El precio justo | 3–5 imágenes obligatorias | Una por producto en `products.0` en adelante. Producto, variante y precio verificables, sin precio visible antes de solución. |
| 24 · Fake news | Ninguno en v1 | Opciones de texto. La imagen editorial de resolución requiere ampliar el contrato. |
| 25 · Among us | 0–4 imágenes opcionales | `images.A` a `.D`, imágenes de las opciones en pregunta. |
| 26 · Adivina adivinanza | 1 imagen obligatoria en v1 | `mediaUrl` del jeroglífico. Apta para renderizado determinista. |
| 27 · La vuelta al cole | Ninguno | Operación textual. |
| 28 · A lo Picasso | Ninguno | Trazos en directo, consigna privada del intérprete. |
| 29 · Cine para sordos | Ninguno | Actuación en directo y consigna privada. |
| 30 · Yo a ti te conozco | 3 imágenes obligatorias | `silhouetteUrl`, `blurredUrl`, `solutionUrl`. Derivadas de una misma foto autorizada, por pista y solución. |
| 31 · Top 10 | Ninguno | Texto y progreso privado. |
| 32 · Tabú | Ninguno | Tarjetas privadas de turno. |
| 33 · La subasta | Ninguno | Texto y pujas. |
| 34 · La patata caliente | Ninguno | Texto, reloj y turno. |
| 35 · La conexión oculta | Ninguno en v1 | Tablero de texto. Las imágenes de fichas requieren ampliar el contrato. |
| 36 · El código secreto | 0–4 imágenes opcionales | `clues.0` a `.3`. Una pista necesita texto o imagen. Pistas en prueba, código reservado. |
| 37 · Publicidad encubierta | 1 vídeo obligatorio | `mediaUrl` del fragmento en la prueba. El adaptador v1 no admite otro vídeo de resolución. |
| Piloto | Ninguno | Cuatro opciones textuales. |

Para el primer concurso con cuatro imágenes proponemos 12, 17, 20 y 26, una imagen por prueba. En 20 se conservan las otras tres pistas de texto. Son campos y proyecciones ya implementados. Para 21, una foto propia o licenciada de Sevilla requiere acordar si sustituye la preferencia editorial por Street View. Las políticas de Google restringen guardar y reutilizar sus imágenes fuera del servicio. No planificar su copia a Firebase como fuente por defecto. [Políticas de Street View](https://developers.google.com/maps/documentation/streetview/policies).

## Alternativas, coste y complejidad

| Vía | Ventaja y límite | Coste potencial | Esfuerzo orientativo |
|---|---|---|---|
| `studio_file` con archivo explícito | Aprovecha el contrato y el túnel actuales. Si el cliente emite la referencia, verificar host y caducidad; si no, comprobar selección explícita. | Sin API adicional. Límites y políticas de la cuenta de ChatGPT. | Bajo, ½–1 día de diagnóstico y ensayo. |
| Importación desde fuente web aprobada | Permite automatizar sin que ChatGPT materialice un archivo. Herramienta separada o elección de catálogo de fuentes. Adaptador de proveedor recibe un identificador de obra, resuelve el original y comprueba su política y licencia. Empezar con originales raster autorizados de Wikimedia Commons. | Sin suscripción nueva en QA. Tráfico de red, atribución, cuotas del proveedor y curación de licencias. | Medio, 2–4 días para una fuente, diagnósticos y pruebas. |
| Generación local de ilustraciones | Plantillas de figuras, coordenadas, texto y paleta con tipos y tamaños acotados. Canvas o SVG emitido por Studio y rasterizado con un renderizador local a PNG; los jugadores solo reciben el raster de su fase. Adecuado para 12, 26 y pistas ilustrativas. Para 30, derivar máscara y desenfoque de una foto; si la silueta no se reconoce, requiere revisión editorial. | Sin API ni servicio adicional. CPU local, fuentes autorizadas y mantenimiento del renderizador. | Medio, 2–4 días para dos plantillas y validación. |
| Selección asistida de archivo | Adjuntar en ChatGPT, seleccionar en un widget si está disponible o cargar el binario en Studio. El widget puede pedir una URL nueva para un archivo autorizado. El endpoint binario QA existente requiere un cliente con credenciales y una implementación de interfaz para este flujo. | Sin API adicional en QA. Cuotas del cliente y confirmación humana. | Bajo para el ensayo manual; medio, 2–4 días, para un selector reutilizable. |
| Audio o vídeo propio/licenciado mediante cliente local | Un proceso local puede descargar por una vía autorizada o leer una carpeta seleccionada, normalizar y subir por el canal binario. Permite aportar materiales que nunca entran en la conversación. Códecs, duración y permisos siguen siendo requisitos. | Disco, red y CPU. Las licencias de clips comerciales pueden tener coste. | Medio–alto, 3–6 días para lote, reintentos y controles. |
| Suno y transferencia oficial | Creación documentada en el complemento. Entrega automática condicionada a que ofrezca una referencia autorizada consumible o una exportación oficial adecuada. | Cuenta y créditos de Suno. Descargas y stems pueden requerir pago. | Bajo para estudiar un despacho real cuando exista permiso; medio–alto para integrar una exportación documentada. |

Estimaciones en días de trabajo, sin compromiso y sin contar licencias ni acceso a proveedores. Para imágenes deterministas, validar recuentos, fuentes, alturas, contraste y relación con la solución. Evitar ejecutar JavaScript, SVG ajeno, HTML, filtros arbitrarios, enlaces externos o fuentes remotas. Un SVG propio puede ser un formato intermedio. El importador admite PNG y se verificó que el FFmpeg local no anuncia un decodificador SVG, por lo que la rasterización necesita otro motor disponible o exportación mediante Canvas. Para Commons, leer la ficha de cada archivo y conservar autoría, licencia, ubicación de atribución y condiciones de modificación. Priorizar recursos propios, CC0 y dominios públicos comprobados. [Reutilización en Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).

### Suno y Batidora musical

Suno documenta su complemento oficial para ChatGPT. Requiere vincular una cuenta Suno y emplea sus créditos. Los temas quedan en la biblioteca de Suno. El MCP oficial anuncia creación, reproducción, análisis, mashups y operaciones con stems, con disponibilidad según el plan. La documentación consultada no demuestra que el resultado de ese complemento traiga un archivo descargable por otro MCP. Una URL de canción o reproductor no demuestra permiso de descarga. El extractor de stems está documentado para planes de pago. La política actual de descargas gratuitas depende de la cuenta y puede ofrecer descargas de prueba. Los temas del plan gratuito son para uso personal y no comercial y el permiso debe verificarse para la reproducción prevista. [Suno MCP](https://help.suno.com/en/articles/14551361), [complemento oficial](https://suno.com/mcp), [descargas](https://help.suno.com/en/articles/13876865), [stems](https://help.suno.com/en/articles/13925185), [derechos del plan gratuito](https://help.suno.com/en/articles/9601601).

La transferencia automática a Storage sería viable si Suno entrega una referencia que ChatGPT autoriza para `studio_file`, o si documenta una exportación descargable apta para un cliente autorizado. En el primer caso se prueba la referencia y el host exacto. En el segundo, un adaptador privado pide la exportación con los permisos mínimos, descarga dentro de la vigencia y entrega los bytes a cuarentena. Ambos requieren prueba real, autorización de uso y un presupuesto aprobado si hay consumo de pago. No usar rastreo de páginas, cookies delegadas, CDN no documentados ni APIs no oficiales. Si no hay exportación automática, elegir carga directa a Studio del archivo descargado por vía oficial y con derecho de uso. [Términos de Suno](https://suno.com/terms).

Batidora exige instrumental de A y voz de B con coincidencia editorial de los títulos y dos grabaciones reconocibles. Un mashup generativo no demuestra esa mezcla exacta. La primera opción sin servicio adicional es partir de stems originales o autorizados en local, alinear y ajustar niveles con FFmpeg sin cambiar el tempo ni añadir efectos, comprobar ambos temas y entregar un MP3/WAV de 30–60 s. FFmpeg mezcla pistas que ya existen. La separación de una mezcla estéreo en stems es otra etapa. Si los materiales no están autorizados, reservar la mecánica o acordar una variante con obras originales. [Protocolo musical](TRIVIA_MULTIMEDIA_PROTOCOL.md#batidora-musical), [filtros de FFmpeg](https://ffmpeg.org/ffmpeg-filters.html).

## Arquitectura recomendada

**Entrada autorizada → cuarentena privada → validación → identificador para `assets` → confirmación → proyección por fase.**

1. Conservar `studio_file` para referencias del cliente. Añadir, tras la decisión, una entrada de fuente aprobada y una de recetas gráficas limitadas. Reutilizar la carga binaria para el archivo elegido por un usuario o por un proceso local. Conceder `studio:media` y comprobar titular, agente y borrador antes de descargar o renderizar. Repetir la verificación de concesión y estado al registrar el resultado.
2. Conservar original y evidencia privados. Registrar origen, autor o generador, licencia exacta, transformaciones, requisitos de atribución, SHA-256, tipo y tamaño. Reservar un único objeto idempotente por borrador y contenido. Para futuras tareas asíncronas, usar reserva, estado, límite de reintentos y limpieza de huérfanos con retención expresa. No almacenar URLs con credenciales como evidencia ni incluirlas en resultados o logs.
3. Mantener el descargador cerrado. Para nuevas fuentes, fijar por adaptador dominio, ruta y tipos, usar salida de red controlada y comprobar las direcciones resueltas en la conexión efectiva. Rechazar destinos privados, IP literales, redirecciones arbitrarias, fragmentos, cookies de llamada, protocolos ajenos a HTTPS y esquemas ejecutables. Tratar referencias firmadas como credenciales; consume pronto y solicita una nueva ante caducidad. Aplicar límite de bytes leído, tiempo, dimensiones/píxeles, fotogramas, duración, memoria y concurrencia. Decodificar con herramientas acotadas sin red y comprobar firma, contenedor, pistas, códecs y reproductibilidad en los destinos. Mantener el límite actual de menos de 50 MiB por recurso y 128 asociaciones por manifiesto como techo, con cuotas más bajas para el piloto. [Defensas SSRF de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
4. Reutilizar manifiesto, evidencia, revisión y confirmación existentes. Conservar el acceso editorial de los concursos convencionales. En sorpresa, crear una copia de presentación sin nombre original, metadatos, subtítulos ni pistas secundarias, y revisar además píxeles y audio en busca de revelaciones. Entregar la copia solo por la API existente en la sesión, prueba, fase, campo, pista e identidad de pantalla autorizados. Preservar la separación de Presentador, TV y participantes. Las atribuciones que delaten una solución se muestran cuando la licencia y la fase lo permitan. Si la licencia obliga a mostrarlas antes y revelan la respuesta, elegir otra fuente.
5. Para sorpresa estricta, la conversación visible solo envía preferencias o identificadores opacos. Un proceso privado produce enunciados, respuestas, imágenes de resolución y verificación antirrepetición, sin devolver vistas previas, textos alternativos reveladores ni URL al chat. La importación sorpresa básica protege las pantallas durante el juego. La conversación que genera o recibe un recurso puede mostrarlo y conservar sus argumentos.

QA puede usar los emuladores, Next y FFmpeg locales sin contratar servicios. En un entorno alojado hay que revisar almacenamiento, operaciones, transferencia y CPU. Cloud Storage para Firebase requiere vincular facturación Blaze para acceso real, aunque existan cuotas sin cargo. Vercel admite 4,5 MB de cuerpo por defecto y documenta una beta de 20 MiB con requisitos de plan y memoria. Esto afecta a la subida binaria, no al tamaño del cuerpo JSON de una llamada por referencia. La descarga y la recodificación sí consumen memoria y tiempo en la función. La disponibilidad de FFmpeg en el alojamiento, los límites del túnel para el lote real y el coste de producción siguen pendientes. No contratar ni habilitar facturación para esta iniciativa. [Firebase y facturación](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024), [límites de Vercel Functions](https://vercel.com/docs/functions/limitations).

## Plan de validación tras elegir una vía

| Fase | Ensayo y criterio de paso |
|---|---|
| 0 · Diagnóstico en QA | Con el complemento existente, adjuntar una foto propia de prueba sin solución real. Usar un borrador separado y pedir `studio_file` explícitamente. Confirmar llamada, aprobación y presencia de campos. Si no se invoca, comprobar metadatos instalados, selección del archivo y permisos del espacio. Si llega, registrar identificador de ensayo, host exacto y categoría de error, sin URL firmada ni contenido. Autorizar solo el dominio observado si corresponde al proveedor. |
| 1 · Matriz real de origen | Probar y registrar por separado imagen recién generada, la misma reanexada, imagen propia adjunta, original web autorizado, MP3 y MP4 propios. Distinguir referencia ausente, autorización, host, tiempo o caducidad, tipo/decodificación y fallo de almacenamiento. Éxito de transporte requiere bytes en el emulador y hash concordante. Éxito de importación requiere validación, confirmación y reproducción. |
| 2 · Cuatro pruebas ilustradas | Implementar el adaptador de fuente o dos plantillas locales según la decisión. Comprobar que un recurso real propio, autorizado o producido por el renderizador llega al campo válido del manifiesto. Ensayar cuatro pruebas ilustradas, tanto el flujo convencional como sorpresa QA. Comprobar apertura, pista activa, solución, reintento, borrador ajeno, TV anónima, participantes y revocación. En sorpresa verificar que nombres, EXIF, URL y fases futuras no se filtran. |
| 3 · Audio, vídeo y Suno | Usar MP3/WAV/MP4 propios desde la vía elegida. Probar copia limpia, plazos, audio en TV y que el móvil solo reciba su proyección. Para Suno, con permiso y créditos disponibles, comprobar un tema propio en la biblioteca y registrar si la salida es reproductor, enlace o referencia descargable autorizada. Probar un archivo real solo si la cuenta y sus términos permiten la exportación. Validar Batidora con stems autorizados, ajuste de niveles, reconocimiento y 30–60 s. |
| 4 · Fallos y capacidad | Usar datos sintéticos solo para regresiones reproducibles de seguridad y límites. Cubrir URL caducada, salida privada, redirección, MIME falsificado, truncado, archivo sobredimensionado o de resolución excesiva, duplicado, borrador cerrado, revocación concurrente y archivo de fase futura. Medir bytes, tiempo y pico de memoria antes de plantear infraestructura. |

Registrar fecha, versión del complemento, plan o política pertinente, origen, vía, formato, tamaño, hash y resultado por etapa. Los ensayos de servicios externos requieren archivos realmente entregados por ese servicio. Los concursos ya importados quedan fuera de las pruebas.

La decisión inicial es **referencia nativa primero**, con una foto adjunta como control. Si ChatGPT no entrega la referencia necesaria, **fuente web autorizada más plantillas locales** ofrece automatización de imagen bajo control de Studio. Mantener la carga asistida como respaldo. Suno se decide después de verificar exportación y derechos.
