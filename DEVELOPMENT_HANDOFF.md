# ¡Noshe de Trivia! Studio — Traspaso de desarrollo

## Mil ojos quiero · 1 de enero de 2027

En cada nueva reproducción, Presentador o `surprise-session.ts` genera `observationRun`. `host-projection.ts` reserva contenido y plazo. TV comunica el evento `ended` a `/api/observation`. El presentador publica las preguntas con el botón existente. En convencional la TV entra por código y debe usar una sesión de navegador distinta de la de un participante. En sorpresa se exige pantalla vinculada.

Pasaron la compilación, 20 pruebas de catálogo y la prueba de fin de vídeo en Firebase Emulator para ambos modos. Pendiente el ensayo de navegador con TV y móvil. Si la prueba ya estaba abierta antes del despliegue, volver a iniciarla desde Introducción con las pantallas actualizadas.

## A lo Picasso · 1 de enero de 2027

En Contenido se escribe una palabra o frase por línea. Las pruebas anteriores que tengan menos de tres por equipo necesitan más líneas para empezar. `rounds.ts`, Presentador y `surprise-session.ts` reparten por vueltas completas. `PerformanceControls`, `PerformanceStage` y `/api/performance` permiten validar o pasar con un reloj compartido. Cada tarjeta usa una pizarra nueva en móvil y TV. Los aciertos se cuentan y los puntos se asignan manualmente.

Pasaron lint, build, 20 pruebas de catálogo y el ensayo de dos equipos en Firebase Emulator con aciertos, pases, trazos, privacidad, plazo y rechazo de tarjetas ya consumidas. Pendiente comprobar la interfaz en móviles físicos y TV.

La peruanada admite portada opcional en TestEditorView. TV, m?vil y host-projection usan usesMoviePoster de domain.ts para revelarla solo en soluci?n. Pasaron 19 pruebas de catalog-defaults y ESLint. Pendiente comprobar en pantalla.

Actualizado el 22 de diciembre de 2026.

## NEXT_MODEL_TASKS

### Guías de biblioteca · 29 de diciembre de 2026

La biblioteca incorpora un botón «Cómo funciona» independiente de «Añadir al concurso». Abre un diálogo nativo y adaptable con cuatro secciones: juego, puntuación (incluidas las excepciones y variantes históricas), pasos para rellenar el editor y ejemplo ilustrativo. Las 39 guías se indexan por el identificador de biblioteca en `src/components/studio/library-guides.ts`. Se reutiliza `LibraryView.tsx` en la biblioteca principal y la que se abre desde Pruebas. No se consultan ni modifican documentos de Firebase ni se muestran soluciones de concursos reales.

La prueba de catálogo comprueba cobertura, secciones no vacías, ejemplos distintos y renderizado de un botón por ficha, incluso sin concurso seleccionado y con búsqueda. Pasaron 19 pruebas del catálogo, lint y build con configuración de proyecto ficticio. El navegador remoto rechazó la conexión al servidor local; queda pendiente la validación interactiva en escritorio y móvil. No publicar en producción hasta confirmar el despliegue. Los archivos modificados son `LibraryView.tsx`, `library-guides.ts`, `tests/catalog-defaults.test.cjs`, `TASKS.md` y este documento.


### Vídeos y turnos · 25 de diciembre de 2026

«Al pie de la letra» solicita vídeo para el fragmento y la canción completa, tanto en Studio como en importación, y la TV usa el reproductor de vídeo. Las pruebas guardadas con audio requieren sustituir ambos recursos por vídeo para activarse. En Teléfono roto cada equipo tiene el número par de turnos que necesita: dos jugadores hacen dos turnos, tres hacen cuatro y así sucesivamente. Pasaron lint, build, catálogo y tres pruebas de Teléfono roto en Firebase Emulator. Queda pendiente comprobar la reproducción de vídeo y la partida con dispositivos físicos.

### Teléfono roto · última definición

El reparto evita que el primer participante del equipo reciba la última intervención; cuando el ciclo terminaba en esa persona, la definición pasa a la segunda. Se verificaron equipos de 2 a 10 personas, lint, build y tres pruebas en Firebase Emulator. Si se salta un turno, puede cambiar quién llega a ver la consigna inicial; queda pendiente revisar ese caso en una sesión presencial.

### Teléfono roto · equipos de distinto tamaño

Se admiten de 2 a 10 personas por equipo. Cada equipo juega el mismo número par de turnos, al menos cuatro y suficiente para el equipo más grande; los participantes repiten en orden. Las cadenas completadas sin saltos terminan en definición. Si se agota el tiempo o el presentador salta un turno, se conserva la última aportación y la cadena puede acabar sin definición. Pasaron lint, build y tres pruebas en Firebase Emulator, incluida una partida con equipos de dos y cuatro. Pendiente comprobarlo en dispositivos físicos.

### Tabú · infracciones del presentador

Presentador ve la tarjeta activa y puede marcarla como errónea en partidas convencionales y sorpresa. La API comprueba que es el anfitrión y aplica el mismo avance que para un rival, sin sumar aciertos ni reiniciar el reloj. Pasaron lint, build y tres pruebas de integración con Firebase Emulator. Pendiente comprobarlo en una sesión presencial.

### La vuelta al cole · TV

El enunciado de la fase de prueba usa un tamaño menor y ajusta palabras largas en la TV. Pendiente comprobar la composición con el enunciado concreto y una pantalla física.

### Teléfono roto dibujado · revelación por equipos

Presentador selecciona de 3 a 10 personas por equipo. Cada equipo empieza con la misma frase y las aportaciones se revelan de la última a la primera en intervalos de cinco segundos, siguiendo el orden de selección de equipos. La API solo entrega la aportación del intervalo activo y desvela la frase original al final. Pasaron lint, build y dos pruebas de integración con Firebase Emulator. Queda pendiente verlo en una TV física.

### Presentaciones de turnos · 22 de diciembre de 2026

`TurnPresentationSets.tsx` y `turn-introductions.css` sustituyen los iconos sueltos por dos demostraciones animadas. Teléfono roto dibujado muestra cómo «Gato» pasa de palabra a dibujo, se interpreta como «¿Tigre?» y se vuelve a dibujar. El último en pie muestra imágenes que cambian, tres relojes que se relevan, una baja con penalización de 2 s y el último equipo que queda. Los ejemplos son decorativos y las escenas comparten la vista previa de Studio y la presentación en TV. Con animaciones desactivadas o movimiento reducido se ve la composición final de cada escena. Chrome comprobó ambas introducciones, el contraste del título, la composición a 390 px, el modo con movimiento reducido y el recorrido hasta terminar las pruebas. Las capturas panorámicas permitieron ajustar el tamaño de las mascotas y comprobar los tiempos del ejemplo al final de la animación.

### El último en pie · 22 de diciembre de 2026

La ficha 39 usa `last_standing`. Studio prepara un banco ordenado de entre 2 y 256 imágenes con respuesta esperada. El presentador valida en Host y cada participante recibe el aviso de su turno en el móvil para responder en voz alta. El orden inicial de equipos es alfabético y el de jugadores dentro de cada equipo sigue la incorporación a la sesión.

`/api/last-standing` mantiene el estado privado y publica solo la imagen del turno, la persona y los relojes. Una transacción comprueba ronda y turno, cobra el tiempo transcurrido y resta 2 s adicionales cuando hay fallo. Quien falla sale de la rotación. Un equipo queda eliminado si pierde a su último jugador o se queda sin tiempo. El último con jugadores y tiempo gana. Los puntos se asignan manualmente. El banco conserva su orden y al agotarse se paran los relojes. En partidas convencionales se puede ampliar el banco y continuar, o cerrar en empate.

La escena `last-standing` usa una mascota de papel recortado y una sintonía original de entrada. La TV reproduce efectos de acierto y fallo según la ambientación de la sesión. Pasaron 17 pruebas unitarias y 17 de integración y reglas. Chrome comprobó la introducción, los turnos, la imagen visible por fase, la validación oral y la proclamación del ganador en TV y móvil.

### Teléfono roto dibujado · 21 de diciembre de 2026

La ficha 38 usa `drawing_telephone`. Studio guarda una consigna breve y propone 0 puntos. Presentador ordena de tres a diez móviles y puede saltar un turno ausente. El turno alterna el lápiz táctil y una interpretación escrita. La galería en Presentador, TV y móvil muestra la consigna inicial, el último resultado y cada aportación cuando se revela.

`/api/telephone` guarda la cadena en un documento privado de la sesión. La proyección indica nombre, número y tipo de turno. La transacción comprueba la fase, la persona y la posición antes de devolver la consigna anterior o admitir una entrega. Se puede jugar en el modo presencial y ensayar en el Host sorpresa local. La puntuación y el tiempo del turno se controlan manualmente.

La introducción usa la escena `telephone`, la mascota de `telefono-roto-v2.webp` y dos composiciones originales, una de entrada y un bucle para los turnos de TV. La ilustración conserva el teléfono, el lápiz y los dibujos, y adopta las formas de papel recortado y los ojos ovalados de la colección. Pasaron 16 comprobaciones unitarias y 16 de integración y reglas. Chrome recorrió una cadena convencional con tres móviles y comprobó la introducción, los recursos de audio, la entrega de dibujos e interpretaciones y la revelación en la TV.

El título de la escena usa un fondo crema opaco y elige una tinta que contraste con él. `TestPresentationTitle.tsx` comparte el tratamiento en TV y la vista previa de Studio. `round-introductions.css` adapta el ancho del rótulo a la pantalla. Pasaron lint y compilación. Chrome confirmó un contraste de al menos 4,5:1 y la ausencia de recortes en formato de escritorio y a 390 px.

### Turnos, respuestas y cierre de la sesión · 21 de diciembre de 2026

La TV y los móviles muestran el resultado final, incluidos los empates. La revisión del Host está dentro de la prueba activa. En sorpresa se mantiene el contador de entregas hasta cerrar la recepción. La lista muestra los totales de palabras válidas distintas por equipo y, al igual que Alto el lápiz, permite continuar desde Respuestas.

Cine para sordos y Tabú reparten hasta tres tarjetas por equipo, una por equipo en cada vuelta. Los concursos con menos contenido reparten la misma cantidad a todos. El pase del intérprete, el primer aviso de infracción de un rival en Tabú o el acierto validado por el presentador avanzan una tarjeta. La ruta `/api/performance` comprueba identidad, turno y vencimiento en una transacción. Los puntos se asignan por separado. Firestore autoriza la lectura de la tarjeta de Tabú al rival durante el turno y reserva las pujas por equipo al capitán.

La ambientación predeterminada usa la composición original `public/audio/tertulia.mp3` de 35,84 segundos, con bucle en TV y ajuste independiente en Studio. Las pruebas con audio o vídeo conservan su propio sonido. Chrome reprodujo la melodía durante Culturetas y comprobó que desaparece durante el vídeo de Publicidad encubierta. El nivel adecuado para la sala queda pendiente del ensayo presencial.

Pasaron 16 comprobaciones unitarias y 15 de integración y reglas. Chrome completó partidas convencional y sorpresa con móviles emulados. Se comprobó el resultado final, la revisión dentro de la prueba, la capitanía en la puja y el avance de las tres tarjetas de Cine y Tabú.

### Aciertos parciales de El código secreto · 20 de diciembre de 2026

El móvil muestra una casilla por pregunta y conserva en verde las cifras acertadas en su posición al enviar otro intento o recargar. Las demás casillas muestran las cifras del último intento. Se mantienen los cinco intentos, el orden de llegada por tiempo de servidor y la puntuación del primer código completo.

La ruta `src/app/api/secret-code/route.ts` usa las credenciales de Firebase Admin ya configuradas para validar el turno y guardar los aciertos parciales en el mismo documento del intento. Funciona con partidas convencionales y de sorpresa en QA. El código completo sigue en el documento privado de la prueba hasta Solución. No requiere actualizar las reglas de Firestore.

Pasaron lint, build y 30 pruebas unitarias, de integración y reglas. Se verificaron los permisos, el modo individual y por equipo y el límite de intentos en Firebase Emulator. El recorrido de Chrome `--surprise --secret-code` comprobó los aciertos acumulados al reintentar y recargar, la revelación en TV y la puntuación. Queda la comprobación en un móvil físico.

### Subasta móvil y lista de equipos en TV · 20 de diciembre de 2026

En equipo, cualquier integrante puede enviar el total de respuestas que ofrece o retirarse cuando ve el aviso de turno. Firestore reserva un documento por turno convencional y el servidor de sorpresa valida y avanza el turno en la misma transacción. Presentador conserva el control del reto y la puntuación.

Presentador publica una lista de nombres agrupados por equipo en `lobby/roster`. La TV lee esa lista en la sala de espera sin recibir los documentos privados de participantes. Las tarjetas se muestran en el cuerpo de la sala junto al acceso por QR. El botón de sonido tiene una franja propia. La lista se muestra aunque se oculten las puntuaciones.

Archivos de referencia: `AuctionTurn.tsx`, `AdvancedRoundPlayer.tsx`, `surprise-session.ts`, `firestore.rules`, las vistas de Presentador y TV, `ContestLobby.tsx` y `contest-lobby.css`. Pasaron el build, lint y 29 pruebas unitarias, de integración y reglas con Firebase Emulator. En Chrome se comprobaron la lista y la franja de sonido en ambas modalidades, y la puja de un miembro sin capitanía y la retirada del rival en una partida sorpresa. Las reglas se publicaron en Firebase y Vercel confirmó el despliegue de producción de `014dbfd`. Queda la comprobación en dispositivos físicos.

### Incorporación multimedia alternativa en QA · 14 de diciembre de 2026

Se cierra provisionalmente la investigación de archivos nativos de ChatGPT. El complemento sigue exponiendo el adjunto como cadena en el ensayo real. `studio_file` conserva su contrato y receptor.

`studio_media_url` descarga JPEG/PNG/WebP, MP3/WAV o MP4 desde una URL HTTPS registrada con hash y derechos en `STUDIO_MCP_MEDIA_SOURCES`. `studio_image` usa la versión de Sharp ya presente en Next para componer PNG y editar recursos aprobados del mismo borrador. Admite formas, texto, capas de imagen, recorte, desenfoque, pixelado, ocultación con capas opacas y silueta desde alfa o máscara. Las respuestas MCP solo devuelven recibos opacos. La procedencia se guarda en documentos privados. Las variantes comparten huellas de origen para el historial. Sorpresa exige derechos de transformación para su copia de presentación.

`studio_confirm` acepta `technicalOnly:true` en QA para una revisión con activos de procedencia registrada y comprobación antirrepetición de esa misma revisión. Se conserva el recibo `ready:false` y la confirmación editorial sigue requiriendo evidencias. No se modificaron las mecánicas. [Configuración de fuentes y pasos para ChatGPT](TRIVIA_MEDIA_DESIGN.md#implementación-de-las-vías-alternativas-en-qa).

Pasaron 16 unitarias, 12 de integración y reglas, 3 de MCP/OAuth con TV en Chrome, TypeScript, lint y build local. También se descargó una imagen HTTPS CC0 real de MDN con un cliente MCP local, se importó en el emulador y se confirmó un concurso convencional. Los ensayos de audio/vídeo por URL simularon HTTPS con archivos sintéticos decodificables. Falta ejecutar el flujo nuevo desde la conversación real de ChatGPT. [Fuente de control y configuración](TRIVIA_MEDIA_DESIGN.md#fuente-pública-comprobada).

### Descriptor de archivos verificado tras actualizar ChatGPT · 14 de diciembre de 2026

Tras reiniciar Next y actualizar el complemento, ChatGPT reportó `file` como cadena y no obtuvo una URL temporal para el adjunto. En ese intento no invocó la herramienta. El `tools/list` HTTP del Next activo devolvió el mismo descriptor en diez consultas con las versiones admitidas y ambos orígenes ensayados. `file` es un objeto y `_meta["openai/fileParams"]` llega intacto. Se contrastó con el ejemplo oficial. El borrador técnico se mantiene como `draft` con cero assets.

No se modificaron el descriptor, el transporte ni el complemento. La causa interna entre la ingesta de metadatos de ChatGPT y la autorización del adjunto no está disponible en los registros de Studio. [Evidencia JSON y procedimiento para repetir o escalar el ensayo](TRIVIA_MEDIA_DESIGN.md#descriptor-activo-después-de-actualizar-el-complemento).

### Control JFIF y diagnóstico de studio_file · 14 de diciembre de 2026

ChatGPT llegó a ejecutar `studio_file` con un adjunto real. Los intentos reportaron una ruta del entorno de ChatGPT y un identificador nativo y devolvieron el mismo error de medio. Se confirmó en el emulador que el borrador técnico sigue abierto y sin assets. Ambas formas son inválidas como `download_url`. Falta el argumento real de la llamada para identificar el campo que falló.

`src/lib/mcp/media.ts` registra fases y comprobaciones con nombres fijos, sin direcciones firmadas ni campos del archivo. Se normalizan declaraciones JPEG alternativas y se sigue comprobando la firma. `src/lib/mcp/tools.ts` aclara cómo pasar el adjunto y conserva el esquema obligatorio. Next debe reiniciarse en la misma terminal y el complemento existente debe actualizar sus metadatos. [Repetir el control](TRIVIA_MEDIA_DESIGN.md#repetir-el-control-en-qa). La transferencia externa sigue pendiente.

Verificado localmente con 16 pruebas unitarias, 11 de integración y reglas, TypeScript y lint. Una llamada MCP HTTP con OAuth emulado reprodujo el mismo rechazo para las dos clases de referencia usadas como URL. La regresión con HTTPS simulado cubre JPEG declarado como JFIF, PNG, WebP, referencias inválidas, HTTP 403/410, formatos incompatibles y el límite de tamaño por cabecera y por flujo.

### Partida confirmada desde ChatGPT y diagnóstico multimedia · 14 de diciembre de 2026

El usuario confirmó la conexión por OpenAI Tunnel y OAuth, la lectura de catálogo, esquema y guías, dos concursos importados desde ChatGPT, la comprobación antirrepetición y una partida completa con Presentador sorpresa, TV independiente en el mismo navegador y participantes simulados. El ensayo de cuatro pruebas con imágenes se detuvo antes de transferir recursos. ChatGPT reconoció `studio_file`. Falta comprobar si llegó a asignarle una referencia descargable.

Se consultó `tools/list` del Next de QA por HTTP. Anuncia diez herramientas y `studio_file` conforme al contrato de archivos de OpenAI. La lista de hosts documentada para QA está vacía y debe verificarse por separado si la primera llamada llega al servidor. Las pruebas previas de bytes y descarga simulada solo acreditan el recorrido local. La [investigación de medios](TRIVIA_MEDIA_DESIGN.md) recoge capacidades por origen, las 37 mecánicas y piloto, alternativas, costes, seguridad, pruebas y propuesta para Suno y Batidora. No se modificó código funcional ni se ejecutaron transferencias o integraciones externas.

La decisión pendiente es empezar por una referencia real con un PNG/JPEG propio adjunto y, si el cliente no la proporciona, priorizar una fuente web autorizada y un renderizador local. Cualquier uso de Suno depende de una exportación oficial accesible y de los derechos de descarga, transformación y reproducción. La [fase 0](TRIVIA_MEDIA_DESIGN.md#plan-de-validación-tras-elegir-una-vía) se realiza con el complemento existente y un borrador de ensayo separado.

### ChatGPT confirmado y TV sorpresa por HDMI · 14 de diciembre de 2026

El usuario confirmó la conexión por el túnel de OpenAI, OAuth, las 37 mecánicas y la piloto, y la validación, comprobación antirrepetición e importación desde ChatGPT de seis pruebas sin multimedia. La ficha y el Presentador sorpresa abrieron correctamente. Se inspeccionaron solo metadatos de ese concurso. La ficha, el documento privado, el código y la proyección de la sesión en espera tenían referencias coherentes. El enlace pendiente de TV había caducado. Una identidad anónima con solo el código devolvía 404. La TV del mismo perfil reutilizaba la identidad de Studio, que el servidor rechaza con 403 para el rol TV.

La TV sorpresa usa ahora una segunda instancia de Firebase con identidad anónima y persistencia de sesión por pestaña. La vinculación, Firestore, archivos, progreso y dibujo usan esa identidad. Presentador puede abrir el enlace en otra pestaña del mismo navegador. El fragmento se retira al completar la vinculación. Si el enlace caducó o se usó, se indica cómo obtener otro. El ticket conserva los dos minutos, un solo uso y una TV activa. Las reglas de Firebase y la ruta convencional conservan sus permisos.

`status:"imported"` confirma la escritura atómica. `ready:false` sigue siendo el indicador conservador del recibo. La importación no certifica el ensayo editorial completo en las pantallas. El valor tampoco interviene en la resolución de sesiones ni en la vinculación.

[Procedimiento de TV en el mismo ordenador](TRIVIA_MCP_INTEGRATION.md#proyectar-en-tv-desde-el-mismo-ordenador). La sesión del usuario se dejó en espera. Las pruebas de navegación y juego se ejecutan con concursos sintéticos de QA.

Pasaron 16 unitarias, 11 de importación y reglas, 3 de MCP/OAuth, TypeScript, lint y el build local. La suite MCP abre en Chrome Presentador, TV y participante de importaciones convencionales y sorpresa. Comprueba identidad de TV distinta de la cuenta de Studio, recarga de la pestaña, desvinculación y enlace nuevo en otro perfil. Pasaron también los dos recorridos extendidos de Chrome con piloto, seis pruebas, participantes, medios, fases, puntuación y cierre. Para el ensayo sorpresa extendido se ejecutó Chrome en solitario y con las pestañas de prueba activas en segundo plano.

### Reintento de ChatGPT por el túnel existente · 14 de diciembre de 2026

El usuario verificó Firebase Emulator, Next en `127.0.0.1:3188`, OpenAI Tunnel Client v0.0.23 y el complemento existente. ChatGPT abrió el consentimiento, pero el canje respondió HTTP 400. La reproducción local con Google federado en Auth Emulator devolvió el mismo `invalid_grant` de 25 bytes. La cuenta nueva carecía de `tokensValidAfterTime`, y la comparación con `NaN` rechazaba la sesión y consumía el código. Con la corrección, esa misma reproducción devuelve HTTP 200 y rechaza el segundo canje.

`src/lib/mcp/oauth.ts` limita el tratamiento de la fecha ausente al emulador de QA. Conserva la comprobación de cuenta, las fechas de revocación presentes, PKCE y la vinculación exacta de código, cliente, audiencia y callback. Ahora consume el código tras la comprobación de cuenta y la desconexión de Studio cubre los identificadores específicos de callback. El endpoint de canje y el consentimiento registran comprobaciones con nombres fijos. `src/lib/mcp/transport.ts` distingue tipos de contenido ausentes y rechazados. El GET 405 corresponde al transporte sin SSE. El POST 415 ocurre antes de analizar JSON-RPC cuando falta el tipo JSON o es incompatible.

La regresión `tests/mcp.integration.mjs` usa el formato del cliente ChatGPT, una cuenta Google de Auth Emulator y un formulario URL-encoded. Comprueba emisión, catálogo, renovación, revocación OAuth y Firebase, callback, audiencia y PKCE. La política CIMD sigue fijada a los pares de ChatGPT y anuncia el método público `none`.

Pasaron 3 pruebas MCP/OAuth con Next y Chrome, 16 unitarias, 11 de importación y reglas, 2 de compatibilidad del generador, TypeScript, lint y el build local con configuración ficticia de Firebase.

El procedimiento queda como referencia para [repetir el consentimiento en el complemento existente](TRIVIA_MCP_INTEGRATION.md#repetir-la-autorización-con-el-complemento-existente). El estado confirmado en ChatGPT se recoge en el apartado anterior.

### Preparación anterior al primer intento por túnel · 14 de diciembre de 2026

**El servidor MCP está preparado para la primera conexión real con ChatGPT.** Se han añadido compatibilidad con CIMD (OAuth 2.1 con cliente público), CORS para `chatgpt.com`, degradación elegante de FFmpeg para Vercel, cabeceras de seguridad y `maxDuration` en las rutas críticas. Leer primero [contratos, procedimiento y viabilidad](TRIVIA_MCP_INTEGRATION.md). No desplegar sin autorización.

**Cambios de esta sesión:**
- **CIMD OAuth:** `src/lib/mcp/oauth.ts` ahora acepta tanto el cliente preconfigurado (para pruebas locales) como clientes CIMD de ChatGPT (`https://chatgpt.com/oauth/client.json`). El metadata de autorización anuncia `client_id_metadata_document_supported: true` y `none` como método de autenticación del token endpoint. La revocación afecta a ambos tipos de cliente.
- **CORS para ChatGPT:** `src/lib/mcp/transport.ts` incluye cabeceras CORS (`Access-Control-Allow-Origin`, `Access-Control-Expose-Headers`) en las respuestas del endpoint `/mcp`. Se exporta `preflight()` para el handler OPTIONS. Los endpoints `.well-known` tienen `Access-Control-Allow-Origin: *`.
- **FFmpeg graceful fallback:** `src/lib/import-storage.ts` exporta `checkFfmpeg()` y las funciones `decodeImportMedia` y `presentationCopy` devuelven `null` cuando FFmpeg no está instalado (ENOENT), en vez de fallar con error 503. `src/lib/import-service.ts` emite `ffmpeg_unavailable` como incidencia cuando hay medios sin decodificador.
- **Vercel serverless config:** Las rutas `/mcp`, `/mcp/media`, `/api/import/assets` y `/api/import/finalize` declaran `maxDuration = 60`. `next.config.ts` añade cabeceras de seguridad para `/mcp/:path*` y CORS para `/.well-known/:path*`.
- **Variables de entorno:** `.env.example` documenta las cinco variables MCP.
- **Seguridad:** Se revisaron aislamiento de propietarios, validación de tokens, revocación, límites de peticiones, protección SSRF, exposición de secretos y separación de entornos. No se encontraron vulnerabilidades STANDARD ni SIMPLE pendientes.

- **Modo túnel:** `config()` en `src/lib/mcp/oauth.ts` acepta `STUDIO_MCP_TUNNEL=true` para habilitar CIMD con emisor HTTP local y proyecto ficticio. Permite la primera conexión real sin desplegar a Vercel. El procedimiento de túnel está documentado en [TRIVIA_MCP_INTEGRATION.md](TRIVIA_MCP_INTEGRATION.md#primera-conexión-real--túnel-local).

Verificación completa del 14 de diciembre de 2026:

| Comprobación | Resultado |
|---|---|
| `tests/catalog-defaults.test.cjs` y `tests/emoji-name.test.cjs` | 16 superadas |
| `tests/import-drafts.integration.cjs` | 10 superadas (sorpresa, turnos, pujas, historial, MCP) |
| `tests/connections.rules.integration.mjs` | 1 superada |
| `scripts/test-mcp.mjs` | 2 superadas (descubrimiento, OAuth, importación completa, Chrome) |
| `npx tsc --noEmit` | Correcto |
| `npm run lint` | Correcto |
| `npm run build` | Correcto |

### MCP y OAuth · 14 de diciembre de 2026

**El núcleo está implementado.** `src/app/mcp`, `src/app/oauth`, `src/app/.well-known` y `src/lib/mcp` proporcionan Streamable HTTP, diez herramientas, OAuth con CIMD y cliente preconfigurado, PKCE, consentimiento Firebase, rotación y revocación. Las rutas de `api/import` delegan en servicios compartidos de catálogo, esquema, borradores y archivos. Las comprobaciones transaccionales incluyen la concesión del agente. `next.config.ts` protege la autorización frente a marcos e incluye las guías en el paquete. El historial de MCP conserva los hallazgos solo en servidor.

`scripts/test-mcp.mjs` arranca Next en loopback con secreto efímero. Pruebas superadas en local con dos recorridos MCP, 16 unitarias, 11 de integración y reglas, TypeScript, lint y build. El cliente envió bytes sintéticos a Storage Emulator a través del servidor. Chrome abrió la ficha de seis pruebas y piloto y revocó el acceso. También se confirmó un convencional. La recepción por URL se probó con HTTPS simulado. No se validaron Google real, ChatGPT, túnel, binarios en Vercel ni subida directa a Storage. La sesión de conversación puede mostrar argumentos.

- **STANDARD · GPT-6.2 Sol o Claude Opus 4.6.** Repetir `node scripts/test-mcp.mjs` y ampliar `tests/mcp.integration.mjs` y `tests/mcp-browser.mjs` con consentimiento en pantalla y un cliente MCP independiente. Exigir descubrimiento, diez herramientas, renovación, revocación y ficha protegida. Con autorización y entorno HTTPS aislado, seguir [la primera conexión real](TRIVIA_MCP_INTEGRATION.md#primera-conexión-real-pendiente-de-autorización). Registrar plan, callback, permisos, exposición de argumentos, formatos, dominios y resultado sin secretos.
- **SIMPLE · Sol u Opus.** Ampliar `tests/import-drafts.integration.cjs` y `tests/catalog-defaults.test.cjs` con formatos, caducidad de URL, alias y variantes. Actualizar `TRIVIA_MCP_INTEGRATION.md` con los ensayos reproducibles. Distinguir pruebas simuladas de conexiones externas.
- **COMPLEX · revisión avanzada antes de producción.** Revisar `src/lib/mcp/{oauth,media,tools,transport}.ts`, `src/lib/import-access.ts` y políticas de alojamiento. Aislar el generador que consume `mcpReviews` para que ninguna pregunta, evidencia o coincidencia privada entre en los argumentos visibles al jugador. Comprobar límites de tráfico, salida de red, retención, limpieza y caducidad. Si se requiere transferencia grande, validar cuarentena y trabajador FFmpeg con reintentos, cancelación y permisos ligados al borrador. Mantener el bloqueo de sorpresa mientras falten esas garantías.

### Historial y delegación de importación

- `src/lib/content-history.ts` define las huellas y el índice privado. `src/lib/import-service.ts` persiste el índice en la transacción existente y compara borradores delegados mediante `POST /api/import/history`.
- `src/lib/import-access.ts` comprueba permisos revocables de agentes en `importAgentGrants/{uid}`. Los borradores delegados tienen propietario y agente distintos. Catálogo y esquema siguen siendo consultas genéricas de cuenta registrada. La API y las reglas de Studio, Host, TV y móviles conservan la protección previa.
- `src/lib/history-backfill.ts` permite simular y reconstruir el índice de una selección de concursos convencionales. El ejecutable local está cerrado al proyecto ficticio y no se ha ejecutado sobre producción.
- Verificado con 16 pruebas unitarias, 10 de integración y reglas sobre emuladores y TypeScript, lint y build. Se conservó la configuración de producción y no se importó historial real.
El canal MCP ya usa un principal independiente y no expone las coincidencias a la conversación. La revisión automática de esas coincidencias dentro del generador confidencial queda pendiente.

### Ampliación del catálogo · 14 de diciembre de 2026

Las **37 mecánicas y la piloto** tienen soporte en el Host manual local y se jugaron en Chrome con Firebase Emulator mediante recorridos complementarios. Los resultados detallados están en la [matriz del catálogo](TRIVIA_GAME_CATALOG.md#matriz-del-host-sorpresa). El control de publicación sigue en modo local con proyecto ficticio, Auth, Firestore, Storage Emulator y el indicador de QA. El recibo sigue indicando `imported` y `ready:false`. La importación convencional y el motor autónomo anterior conservan sus rutas.

Se mantiene la arquitectura de la tabla siguiente. Los cambios de esta ampliación son:

- `surprise-policy.ts` define los campos permitidos por ID. `surprise-session.ts` reconstruye opciones, productos, pistas, secuencias y estados de turno. `api/import/media/route.ts` solo sirve la referencia que ocupa su campo exacto en la proyección activa, incluidas las opciones ilustradas, la pista activa, la canción completa y el vídeo de resolución.
- Para 5 y 10, `nextClip` comprueba tiempo en el servidor y publica el clip vigente. Tras el quinto clip de la 5 se permite el mosaico. En solución se muestran títulos y años autorizados. `cinemaLetter` registra cada decisión de revisión y el servidor calcula la puntuación neta al confirmarla.
- Para 8 y 14, `openQuestions` inicia el plazo después del vídeo. Para 8 y 18, `playResolution` publica el segundo archivo desde solución. En 30, `nextClue` abre la imagen borrosa después de cerrar respuestas de la silueta. Se verifica la pista al guardar la respuesta y se limita el premio a uno por equipo.
- Para 15, `listWord` registra la revisión manual y `listAward` cuenta términos válidos distintos y confirma la puntuación a quienes empaten en el máximo. Para 31, `topTenGuess` comprueba el rol y compara cada intento en servidor. Cada equipo o participante recibe solo sus posiciones. `topTenAward` confirma los puntos al cerrar.
- Para 28, 29 y 32, `startTurn` valida al intérprete y crea la consigna fuera de la proyección. `closeTurn` elimina esa consigna. La pantalla del Host omite la suscripción privada y la de móvil solo la abre para el intérprete. La fase se cierra tras todos los turnos. El Host puntúa manualmente.
- Para 33, `startAuction`, `auctionMove` y `auctionBid` gestionan turnos revisados. `auctionChallenge`, `auctionCount` y `auctionLost` conservan el reto de 30 s. Para 34, `startPotato`, `passPotato` y `tickCompetition` consultan un reloj oculto en `sessions/{sid}/private/potato`. Una transacción decide el equipo que pierde al vencer, incluso si hay un pase simultáneo. La comprobación de vencimiento se reanuda al reconectar el Host.
- `firestore.rules` bloquea la escritura directa de pujas y del Top 10 en sorpresa. Los prompts y trazos se leen con permisos de turno. `host/page.tsx`, `tv/page.tsx`, `join/page.tsx`, `AdvancedRoundHost.tsx`, `AdvancedRoundPlayer.tsx`, `AuctionTurn.tsx` y `PerformanceControls.tsx` reutilizan controles existentes.

### Alcance de las reglas

Las instrucciones de Tabú se entregan únicamente al intérprete elegido. Cuando el propietario es esa persona, puede leerlas como jugador porque su identidad está autorizada para ese turno. Comparte identidad entre dispositivos si usa la misma cuenta. La aplicación no muestra la consigna en el Host. La separación criptográfica entre dispositivos de una misma cuenta requeriría permisos distintos por credencial.

La corrección editorial permanece manual en respuestas abiertas. En La palabreja el Host elige la alternativa válida más larga cuando nadie acierta. El servidor comprueba las letras y descarta la puntuación alternativa cuando alguien acierta la palabra objetivo. El Host decide la validez y aplica el criterio de longitud. Para El código secreto se selecciona al primer acierto por tiempo de servidor al cerrar y la revelación continúa bajo control del Host. Las teselas reales del mapa, el sonido en altavoces y el QR con cámara física quedan fuera de las pruebas automatizadas.

### Arquitectura y permisos que deben conservarse

| Frontera | Datos y autoridad | Archivos |
|---|---|---|
| Importación | `convertImport` y una transacción para el recibo, ficha, pruebas y referencias. El servidor comprueba revisión, titularidad, evidencias, integridad, decodificación y lista permitida. Un reintento devuelve el mismo recibo. `importDrafts`, `importMedia` y los bytes son privados. | `src/lib/import-service.ts`, `src/lib/import-converter.ts`, `src/lib/surprise-policy.ts`, `src/app/api/import/schema/route.ts` |
| Studio | `contests/{id}` solo guarda propietario, nombre generado, recuento, fechas, estado, indicador y última sesión cuando existe. El título del manifiesto se descarta en la ficha. `surpriseContests/{id}` contiene piloto, configuración de participación y referencias ordenadas. Su subcolección `tests` contiene las pruebas completas y solo la lee Admin. No hay subcolección de pruebas para el editor. | `src/app/page.tsx`, `src/components/studio/{types.ts,ContestsView.tsx,HomeView.tsx}`, `firestore.rules` |
| Sesión | `sessions/{sid}` es una cabecera con `status:protected` y `roomStatus` legible por el propietario. `surpriseCodes/{code}` resuelve el código en servidor. Cada transición sustituye `sessions/{sid}/stage/current` y aumenta `revision` en la misma transacción. Solo puede leerla el propietario, un miembro o la TV habilitada. Los IDs futuros son opacos. | `src/app/api/surprise/route.ts`, `src/lib/surprise-session.ts`, `src/lib/contest-generator/firebase-server.ts` |
| Pantallas | `liveDocument` selecciona el documento correcto. `readHostTest`, `mobilePilotDataForPhase` y `publicTestForPhase` se reutilizan en servidor. `projectedFields` filtra de nuevo por fase y tipo. Los datos de turno o resultados se construyen por separado. El Host solo controla la partida mediante comandos. | `src/lib/{surprise-client,read-host-test,host-projection,surprise-policy}.ts`, `src/app/{host,tv,join}/page.tsx`, `src/components/AdvancedRound{Host,Player}.tsx` |
| Participantes y respuestas | `admissions/{uid}` permite inscribirse durante cinco minutos. El equipo y la pertenencia se comprueban en reglas. `answers` conserva el texto, `receipts` comunica progreso sin texto mediante escritura conjunta y `getAfter`. El Host tampoco puede leer respuestas rivales durante la pregunta. La lectura propia de rondas avanzadas exige la identidad individual o del capitán. Tras el cierre se consulta solo el test activo. | `firestore.rules`, `src/lib/surprise-client.ts`, `src/app/join/page.tsx` |
| TV y medios | `private/pairing` conserva un hash de un solo uso, caducidad y dispositivo. `screens/{uid}` habilita una TV anónima por sesión. La TV del mismo navegador usa una segunda instancia de Auth y Firestore con persistencia de sesión por pestaña. Revocar o sustituir bloquea lecturas y descargas posteriores. La copia de presentación se recodifica sin etiquetas de origen. Se comprueba sesión vigente, prueba, fase, campo exacto, pista y audiencia antes y después de leer. El participante ordinario solo obtiene imágenes autorizadas. | `src/lib/firebase.ts`, `src/lib/import-storage.ts`, `src/app/api/import/media/route.ts`, `src/lib/use-import-media.ts`, `storage.rules`, `src/app/tv/page.tsx` |

La identidad se comprueba por UID. El teléfono que comparte cuenta con el propietario conserva su autoridad de Host, incluida la posibilidad de avanzar explícitamente o pedir el audio actual. El móvil evita descargar audio y vídeo de TV. Ni siquiera el propietario puede pedir directamente el material de una fase futura. Un jugador que también dirige puede cerrar la ronda deliberadamente para todos. No se puede retirar información ya entregada.

### Contratos para ampliar el catálogo

Usar [las operaciones y ejemplos de reproducción](TRIVIA_INTEGRATION_HANDOFF.md#next_model_tasks). Mantener `introduction → test → answers → solution` y la piloto desde normas. Cada mutación de juego requiere identidad y revisión vigente. Introducción solo muestra plantilla y reglas. En prueba solo se publica la pregunta actual. El cierre habilita revisar respuestas. La solución requiere acción expresa. Una recarga lee la revisión vigente. El intermedio y el cierre vacían `activeTestData`.

- **Texto, oral e individual.** Usar `participationMode` y `roundParticipation`. El modo heredado toma la configuración de sala. Respuesta única por prueba y equipo con capitán, o por prueba y UID. En oral se impiden envíos y el Host ajusta manualmente. La sala de ensayo admite equipos con creación habilitada. Pasito oral queda rechazado.
- **Reloj y medios.** El servidor fija `answerDeadline` cuando hay duración. Pausar conserva milisegundos y bloquea escrituras. Reanudar calcula el nuevo plazo. Sin límite se omite la fecha. La recepción acaba por plazo o cierre, la revelación siempre es manual. La pausa independiente de medios controla la TV. No poner enlaces de solución, nombres de originales ni metadatos de pistas en la proyección inicial.
- **Pistas.** Pasito congela el listado, distingue los envíos por `pasitoClueId` y entrega solo texto o imagen actual. Al cerrar, `evaluatePasitoClue` decide si continuar. Se muestran ganadores en solución y el Host confirma puntos de 4 a 1. No enviar el JSON con todas las pistas.
- **Puntos.** Solo en solución y fuera de la piloto. `review` admite cero o el valor configurado. La unión exige las cinco parejas para conceder el acierto. `winners` y `advanced` consumen resultados de servidor una vez. `score` es ajuste manual. Los cambios de equipo y el registro en `scores/{revision}` son atómicos. Una orden repetida con la misma revisión devuelve conflicto.
- **Secuencias y preguntas tras vídeo.** Usar las operaciones y fases descritas arriba. Mantener el índice y el inicio de clip en la revisión de servidor. Filtrar primero los datos proyectados y comprobar también el campo exacto en la descarga.
- **Turnos privados.** `performance.turn` conserva ID, equipo, UID del intérprete y plazo. Solo Admin crea la consigna. Volver a comprobar identidad y caducidad tanto al leer como al escribir trazos.

### NEXT_MODEL_TASKS por nivel

| Nivel | Próximo paso y aceptación |
|---|---|
| SIMPLE · GPT-6.2 Sol | **Primera conexión real.** Con autorización del usuario: desplegar a Vercel, configurar variables MCP, añadir dominio en Firebase Auth y seguir [el procedimiento de conexión](TRIVIA_MCP_INTEGRATION.md#primera-conexión-real). Registrar resultados: client_id CIMD, redirect_uri, dominio de archivos, versión del protocolo y comportamiento de confirmación. Ampliar `tests/catalog-defaults.test.cjs` y `tests/import-drafts.integration.cjs` con variantes. |
| STANDARD · GPT-6.2 Sol | Repetir `node scripts/test-mcp.mjs` con los cambios de CIMD (requiere adaptar el test para el nuevo flujo). Ampliar `tests/mcp.integration.mjs` con un cliente CIMD simulado. Comprobar renovación, revocación, ficha protegida. Reproducir incidencias de `surprise-session.ts` y ampliar recorridos de navegador. |
| COMPLEX · revisión avanzada | Implementar servicio de procesamiento multimedia con FFmpeg fuera de Vercel. Revisar generador confidencial para modo sorpresa estricto. Evaluar `private_key_jwt` como método de autenticación CIMD. Revisar límites de admisión, retención, limpieza y producción. Conservar la barrera de producción. |

Las tareas SIMPLE y STANDARD pueden seguir en GPT-6.2 Sol o Claude Opus 4.6. Las tareas COMPLEX (generador confidencial, procesamiento multimedia fuera de Vercel) justificarían volver a GPT-6.3 Astra por la complejidad arquitectónica.

## Registro de las pruebas convencionales anteriores

### Regresión desde Mis concursos

La prueba CDP `tests/import-browser.integration.mjs` llega a Studio por **Mis concursos**, verifica el recuento y abre el concurso importado desde su ficha. Con `--scan-qr`, OpenCV lee el código a partir del SVG renderizado en TV. Dos móviles emulados usan el enlace decodificado. La recarga del Host comprueba los cuatro puntos guardados en el marcador. Para reproducir la prueba, véanse los pasos de entorno en [TRIVIA_INTEGRATION_HANDOFF.md](TRIVIA_INTEGRATION_HANDOFF.md).

Se corrigió la descarga anticipada de vistas previas en el Host convencional. Una prueba verifica cero peticiones privadas en la lista, descarga al abrir una vista, revocación al cerrarla y cancelación ante una respuesta pendiente simulada. TV distingue un clip en descarga de uno sin configurar. Permanecen como mejoras independientes el emparejamiento para TV fuera de la cuenta del propietario, las asociaciones multimedia al clonar y la limpieza de archivos huérfanos. El bloque COMPLEX de arriba conserva las tareas de Astra.

El ensayo largo se detuvo durante Cinéfilos. Se detectó una ruta de transacción sin cambios que podía dejar ocupado el control de avance. El Host libera ese control cuando termina la transacción, incluida dicha ruta, tanto en Cinéfilos como en El orden de los factores. Las comprobaciones de fase, prueba e índice siguen dentro de la transacción.

La repetición de Cinéfilos pasó los siete turnos, el envío desde el móvil y la revelación. Hubo una descarga por turno en TV y cero en el móvil. El máximo de medios apuntados por URL de objeto durante los turnos fue de 2 395 897 bytes y al revelar quedaron cero. La medición no incluye la memoria que reserva el decodificador de Chrome.

El orden de los factores pasó sus cinco turnos, el mosaico, el orden enviado desde el móvil y la revelación del año. El máximo durante los turnos fue de 2 423 091 bytes. El mosaico retuvo 12 059 593 bytes en cinco URL y las liberó al revelar. Una ejecución aparte confirmó el cierre visible en TV y ambos móviles. Los 13 casos unitarios y los 6 casos de integración y reglas pasaron junto a TypeScript y lint.

### Verificación convencional en Chrome del 14 de diciembre de 2026

- `tests/import-browser.integration.mjs` importó por HTTP las 37 pruebas y la piloto en Auth, Firestore y Storage Emulator. Recuperó las 37 y verificó orden, solución, duración, puntos, participación, versiones y referencias privadas. Las pruebas unitarias comparten `tests/import-fixture.cjs` y rechazan referencias ausentes o MIME incorrecto para cada campo de medios.
- Chrome abrió Studio y Presentador, mostró el QR en TV y usó su enlace en dos móviles emulados con sesiones anónimas separadas. Se jugaron la piloto, Tu logo me suena, ¿Cómo decIA?, Culturetas, Publicidad encubierta, Pasito a pasito y La unión. Se comprobaron respuestas, imágenes de pregunta y solución, audio, vídeo, salto de pista, cinco parejas, puntuación sincronizada y cierre. La capitana recuperó su equipo tras recargar y la TV volvió a reproducir el vídeo activo después de recargar.
- El modo de desarrollo aislado usa `NEXT_PUBLIC_CONTEST_IMPORT_QA=true` con los tres emuladores en `firebase.import-qa.json`. TV conserva acceso mediante la cuenta propietaria en esta prueba. Participantes autenticados por Firebase pueden acceder a los medios de la fase que les toca.
- `useImportMedia` libera las URL temporales al cambiar proyección o fallar una descarga. TV y móvil ofrecen reintento. Los móviles omiten medios reservados a TV, y TV carga el fragmento activo de cada secuencia. «¿Qué pasará?» solo proyecta las opciones al abrir la pregunta.
- Pasaron 13 pruebas unitarias, 6 pruebas de integración y reglas, TypeScript, lint y build. El ensayo en navegador comprueba seis mecánicas jugadas y las 37 persistidas. La lectura con cámara física, la medición de memoria con siete clips grandes y una comprobación presencial de audio quedan pendientes. Sorpresa continúa bloqueada.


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

Pasaron 12 pruebas unitarias de `tests/catalog-defaults.test.cjs` y `tests/emoji-name.test.cjs`, cinco de integración de `tests/import-drafts.integration.cjs` y una de `tests/connections.rules.integration.mjs`. También pasaron TypeScript, `npm run lint`, `npm run build` y `git diff --check`. Los rechazos de permisos de los casos negativos son esperados. La configuración aislada utilizada queda en `firebase.import-qa.json`. Los comandos y los formatos por prueba están en [TRIVIA_INTEGRATION_HANDOFF.md](TRIVIA_INTEGRATION_HANDOFF.md).

La planificación de esta etapa fue reemplazada por NEXT_MODEL_TASKS.

## Historial anterior de integración

Las siguientes anotaciones se conservan como registro cronológico. El estado vigente figura en NEXT_MODEL_TASKS.

### Continuación: validación determinista adicional

- `src/lib/import-validation.ts` y `POST /api/import/validate` añaden comprobaciones sobre contenido/solución presentes, dos extremos en reacción en cadena, anagrama de al menos nueve letras con igual multiconjunto, cuatro pistas de Pasito, 3–5 productos, imagen de adivinanza y seis palabras prohibidas diferentes en Tabú. Las incidencias usan códigos y posición, sin exponer soluciones. Las pruebas unitarias cubren ejemplos negativos. El validador todavía es **parcial**: no verifica todas las 37 mecánicas, ni medios reales, derechos, reproducción o fases; siempre mantiene `ready: false`.
- En esta continuación **no se ha implementado** la conversión a `contests/{id}/tests`, guardado definitivo ni entrega autorizada de recursos, y no se ha realizado el recorrido solicitado con seis pruebas y piloto. El flujo Host convencional recibe soluciones completas; un enlace de descarga de Storage no protege recursos por fase. No crear concursos de sorpresa ni marcar importaciones como jugables hasta resolver ambos puntos. Mantener todos los cambios previos sin commit ni despliegue.
- Próximo paso concreto: extraer un conversor compartido y validado que convierta de forma explícita los recursos por tipo y los campos `details` al modelo Studio; completar las 37 validaciones y cotejar cada archivo en Storage. Diseñar la distribución de recursos por sesión/fase y un presentador que no reciba soluciones anticipadas; integrar ambos antes de implementar una finalización transaccional e idempotente. Probar primero en los tres emuladores aislados y después el recorrido de Studio, Host, TV y móviles.

### Estado de la última continuación

- `PUT /api/import/drafts?id=...` guarda un manifiesto de versión 1 privado tras validar estructura y propiedad. Contiene configuración, piloto, pruebas y referencias opacas de recursos; las respuestas no muestran contenido. `GET /api/import/schema` describe el contrato provisional. Validar formato **no** significa validar contenido ni permitir juego.
- `POST /api/import/assets?id=...` recibe bytes de PNG, JPEG, WebP, WAV, MP3 o MP4, aplica límite inferior a 50 MiB y comprobación básica de firma, y guarda en Storage privado sin enlace de descarga. Genera ID opaco y almacena hash, MIME y tamaño en una subcolección privada del borrador; `validated` siempre es falso. No descarga URLs. En emuladores se ha comprobado el rechazo de otro propietario, rechazo de MIME incoherente y falta de acceso público directo. Se ha añadido una barrera que exige Storage Emulator cuando Firestore usa emulador. La firma no garantiza códecs, licencia ni reproducción; si falla el guardado de metadatos después de la subida puede quedar un objeto huérfano.
- `POST /api/import/validate?id=...` comprueba preliminarmente campos de piloto, existencia de referencias y parte de la activación reutilizando `canActivateTest`. Devuelve códigos y posiciones sin contenido, exige propietario y siempre deja `ready: false`: no sustituye la validación por mecánica, derechos, integridad ni reproducción. Pruebas de emulador cubren referencias ausentes, aislamiento y que no se filtran preguntas o soluciones.
- `tests/import-drafts.integration.cjs` pasó con Auth 9198, Firestore 8188 y Storage 9298, proyecto ficticio y bucket `demo-noshe-generador.appspot.com`. El PNG de la prueba es un recurso de demostración; no hay ningún concurso importado. Las pruebas unitarias incluyen el manifiesto y casos negativos. `TRIVIA_INTEGRATION_HANDOFF.md` describe exclusivamente el contrato parcial.
- **Siguiente paso:** definir y validar el mapeo seguro de `assets` y `details` por las 37 mecánicas; comprobar existencia, propiedad, firma y reproducción de cada recurso, y efectuar validación editorial separada. Implementar conversión atómica y reintentable al modelo `contests/{id}/tests`, configuración y piloto, con límite de operaciones y sin declarar `ready` mientras falte soporte. Antes de crear un concurso sorpresa es imprescindible aislar contenido privado del propietario que participa, establecer un motor de presentación que no envíe soluciones y servir archivos desde servidor con autorización por sesión/fase. El flujo Host actual carga toda la prueba; las URLs de descarga de Storage no garantizan la confidencialidad. Implementar historial por propietario diferenciando preparado/jugado, limpieza de huérfanos, límites de abuso y revocación; después verificar pantallas y una importación completa en emuladores. Falta MCP/OAuth realmente conectable a ChatGPT y comprobar su compatibilidad.
- Ningún cambio se ha desplegado ni se han usado datos de producción. La integración **no crea concursos**, no muestra ninguno en Studio y no implementa modo sorpresa completo. El estado permanece `draft`, `ready: false`; no se debe representar como terminado.

### Continuación de las mecánicas

- La conexión oculta reconoce 3 grupos de 4 con 2 puntos solo por completar, además del formato anterior de 4 grupos y su puntuación histórica. El editor crea 3 grupos si no hay solución guardada y conserva 4 si ya estaban; el móvil y `firestore.rules` aceptan los dos formatos. `tests/connections.rules.integration.mjs` verificó aceptación de ambos formatos y rechazo de uno inválido con Auth y Firestore Emulator aislados. Pendiente probar pantallas y sincronización de extremo a extremo, e imágenes por elemento.
- Top 10 marca la variante nueva mediante `topTenScoringVersion: 2` (90 segundos y 3/2 puntos); sin esa marca conserva el cálculo anterior 2/1. La versión se persiste al añadir, editar y usar plantillas. Pendiente comprobar progreso privado y recorrido completo con emulador.
- Uno arriba uno abajo usa `numericScoringVersion: 2` para proponer 3 puntos al exacto y 2 al valor adyacente; las pruebas antiguas conservan los puntos configurados. Presentador sigue confirmando.
- La patata caliente usa `potatoRulesVersion: 2` para −1 al perdedor, 0 a los demás y duración aleatoria aproximada entre 60 y 120 segundos; las instancias sin marca conservan la versión anterior. La elección y cierre se ejecutan en el cliente del presentador; **no se ha demostrado aún un temporizador autoritativo de servidor**, ni probado con el emulador. La marca se guarda al añadir, editar y usar plantillas.
- Pasan las pruebas unitarias de las versiones nuevas y antiguas. Falta probar que las marcas sobreviven a todos los flujos de clonación, recuperación y modo autónomo; falta revisión de Studio, Host, TV y móviles. No se ha desplegado Firestore Rules.
- Se inició la API con `GET /api/import/catalog` y `POST`/`GET /api/import/drafts`. Requieren un usuario registrado de Firebase. El catálogo devuelve 37 identificadores y tipos sin contenido privado; la reserva es idempotente y el estado solo se devuelve al propietario. En la continuación posterior se añadieron manifiestos y subida privada, descritos arriba. Todavía no se validan ni crean concursos; falta conexión de ChatGPT y autorización delegada.
- La fase de corrección no está terminada. Continuar con validación integral de las mecánicas y seguridad, y después completar importación, medios protegidos por fase, historial y conexión MCP real. `TRIVIA_INTEGRATION_HANDOFF.md` documenta el estado parcial; no existe aún importador jugable. Para integración no usar producción: Java 21 está en `C:\Users\pablo\AppData\Local\Temp\noshe-qa-catalogo\jdk-21.0.13.1+2-jre`. Se usaron emuladores aislados Auth 9198, Firestore 8188 y Storage 9298 con proyecto ficticio `demo-noshe-generador`; no reutilizar los puertos 9099/8080 que estaban ocupados.

El usuario ha aportado los cinco documentos `TRIVIA_*.md` y ha solicitado una integración de importación, recursos, historial y modo sorpresa. Las directrices creativas prevalecen para reglas nuevas y no se autoriza desplegar ni escribir en producción. `TRIVIA_IMPLEMENTATION_AUDIT.md` registra el contraste inicial y distingue las diferencias pendientes. Además de los cambios descritos arriba, se ajustaron valores de nuevas plantillas y etiquetas del audio completo; `tests/catalog-defaults.test.cjs` comprueba duraciones, puntos e interpretación de valores antiguos. No existe aún el importador, el historial ni garantía integral de sorpresa. Faltan cambios versionados en mecánicas, seguridad por fase para medios, emuladores, verificación de pantallas y documentación final; no presentar el trabajo como terminado. Los cinco documentos aportados son cambios del usuario y deben conservarse.

## Catálogo de referencia

`TRIVIA_GAME_CATALOG.md` reúne las 37 pruebas de Studio y la piloto, sus datos y ejemplos ilustrativos. Se han contrastado los identificadores con la biblioteca y los 37 ejemplos con `canActivateTest`; no se ha cambiado el funcionamiento. Los ejemplos reales de todas las mecánicas siguen pendientes de acceso autorizado a concursos guardados o fuentes originales. Las URL de ejemplo no corresponden a archivos reales y no existe un importador general de los JSON.

## Decisión actual de producto

El usuario decidió que ChatGPT prepare los concursos y sus recursos. La aplicación debe proporcionar las herramientas de edición, multimedia, presentación y participación. La generación automática de concursos y de contenido de catálogo se retiró de Studio y de sus rutas. Se mantienen los concursos autónomos guardados, su juego y su borrado. El Laboratorio IA de borradores se conserva y no crea concursos completos.
ChatGPT necesita una herramienta o acceso de usuario apropiado para operar Studio. La aplicación no incorpora todavía una conexión automática con ChatGPT. Comprobados en Firebase Emulator el rechazo de las rutas anteriores, la consulta del propietario y la apertura de un concurso autónomo guardado. La antigua batería del generador se sustituyó por dos pruebas centradas en compatibilidad y retirada; queda pendiente ampliar la cobertura de las partidas autónomas completas.
Las secciones siguientes documentan el desarrollo anterior y pueden contener referencias históricas al generador.

## Nombre de prueba actualizado

«Adivina la película» se llama «Emojio engañao». La lectura de concursos antiguos reconoce el nombre anterior y muestra el nuevo sin cambiar los datos guardados. Las dos variantes mantienen la mecánica de emojis y la presentación de cine.

## Punto de partida y decisiones

- Rama `main`, repositorio `PaGaCe/noshe-trivia-studio`. Al retomar, árbol limpio en `819419f`. El contexto previo está en [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), [TASKS.md](TASKS.md), la [matriz multijugador](AUDITORIA_MULTIJUGADOR.csv) y el historial de Git.
- Claude conectó la generación al editor normal (`6799eb3`), amplió los bancos locales (`a29082a`, `20f875c`), ajustó Firebase Admin para Vercel y añadió 12 generadores multimedia parciales (`819419f`).
- Studio conserva las 37 pruebas de catálogo y la piloto. «Among us» sigue disponible en edición manual. Hay 36 generadores de catálogo, con 25 plantillas que pasan la comprobación de Presentador y 11 borradores multimedia.
- Studio genera `Test` editables en `contests/{id}/tests`. El modo autónomo guarda `Round` privados y publica la fase activa en `autonomousDisplays/{id}`. Sus variantes multimedia requieren selección expresa y usan los bancos con licencia ya existentes. El Laboratorio IA es un flujo separado que genera propuestas o revisiones de texto.

## Auditoría funcional

| Área | Estado y evidencia | Archivos para continuar |
| --- | --- | --- |
| Studio y recursos | Crear, editar, clonar y eliminar concursos y pruebas, añadir desde biblioteca o plantilla, configurar diseño, ambiente, piloto y participación. El editor guarda en Firestore y los archivos subidos en Storage. Las comprobaciones previas de restauración, clonación y medios están en TASKS.md. | `src/app/page.tsx`, `src/components/studio/`, `src/app/media/page.tsx`, `src/lib/studio-media.ts` |
| Generador de Studio | Banco local y escritura conjunta de concurso y pruebas. El editor se abre con el nombre guardado. Por defecto excluye borradores multimedia, que se pueden incluir mediante una casilla. Una prueba incompatible cancela el guardado. Pendiente validar la calidad factual de los bancos y completar medios autorizados. | `src/lib/contest-generator/studio-contest.ts`, `catalog-generators.ts`, `vocabulary.ts`, `src/lib/test-readiness.ts` |
| Laboratorio IA | Ruta de servidor con generación de contenido, propuestas de mecánicas y plantillas y revisión en texto. Ahora exige identidad de Studio y valida el cuerpo antes de contactar al proveedor. La respuesta sigue siendo un borrador de texto que requiere revisión. La última constancia del proveedor registra falta de créditos. | `src/app/api/ai/generate/route.ts`, `src/components/studio/AiLabView.tsx`, `.env.example` |
| Presentador, TV y móviles | La auditoría previa cubre 37 pruebas y la piloto con Chrome y Firebase Emulator. Hay QR, equipos, respuestas por equipo, individuales y orales, fases, temporizadores, puntuación manual, marcador, música y efectos. Presentador publica la fase y TV y móvil escuchan Firestore. Falta ensayo presencial con TV, teléfonos reales, audio y red del recinto. | `src/app/host/page.tsx`, `src/app/tv/page.tsx`, `src/app/join/page.tsx`, `src/lib/rounds.ts`, `src/lib/advanced-rounds.ts` |
| Modo autónomo previo | Trabajo persistente, pausa y reanudación, avance por plazo, mando, QR, subtítulos y voz del navegador cuando hay una voz española local. Las pruebas de emulador cubren visibilidad por fase, medios, equipos y puntuación. Faltan narración pregenerada, mezcla de voz y música y comprobación en TV física. | `src/lib/contest-generator/jobs.ts`, `game.ts`, `catalog-compatibility.ts`, `src/app/api/autonomo/route.ts`, `src/app/autonomo/` |
| Firebase, responsive y Vercel | Las reglas limitan los concursos y sus pruebas al propietario. La comprobación de esta sesión se realiza contra el emulador. La auditoría previa cubrió 720p, 1080p y móvil simulado. Faltan una auditoría de accesibilidad en dispositivos reales, revisión de rendimiento y permisos en el entorno de despliegue. | `firestore.rules`, `storage.rules`, `src/lib/firebase.ts`, `next.config.ts`, `README.md` |

## Cambios de este bloque

- Presentador y generación de Studio comparten la condición de activación. Los borradores siguen accesibles desde la generación explícita. «Tiene los ojos de la madre» propone personas y «El orden de los factores» separa años para que el orden sea único. «¿Qué pasará?» deja abiertas sus opciones y solución hasta elegir material.
- El modo autónomo admite de nuevo sus tres variantes multimedia explícitas y sigue usando los archivos y créditos existentes. Una lectura de dos documentos de la partida ahora usa la misma operación dentro de su transacción.
- El Laboratorio valida la cuenta de Studio y el formato de la solicitud en el servidor. No se llamó a un proveedor de pago durante la validación.
- Las instrucciones, el contexto, las tareas y la auditoría previa pasan a estar bajo control de versiones para que el siguiente agente pueda trabajar desde un clon de Git.

- La clasificación del móvil estaba dentro de la pantalla de espera y desaparecía al abrir una prueba. Ahora se mantiene debajo del contenido cuando está activada y señala el equipo propio.

## Banco de logos

- «Tu logo me suena» deja de ser un borrador multimedia. Studio guarda una pareja del banco local al generar el concurso y el editor permite regenerarla completa. Se reutilizan los campos que ya publicaban el símbolo durante la prueba y el logotipo completo en la solución.
- Las cinco parejas están en `src/lib/contest-generator/logo-bank.ts`. Los diez archivos WebP están en `public/banco-logos/` y las fuentes en [BANCO_LOGOS.md](BANCO_LOGOS.md). Cada URL tiene un nombre neutro y la pareja solo se selecciona en el servidor.
- Verificado en Chrome y Firebase Emulator con un concurso generado y el editor. Ambos móviles y la TV mostraron primero el símbolo, se registraron dos respuestas y el logotipo completo apareció en Solución. Presentador pudo asignar puntos y cerrar la sesión. Pasaron 40 pruebas de catálogo, 17 de integración, lint, TypeScript y compilación.

## Banco de fotografías de personas

El usuario ha especificado fotos de infancia, preferiblemente de famosos españoles actuales. El banco anterior solo tenía adolescentes y se retiró de la selección de nuevos concursos. Las imágenes y créditos siguen disponibles para concursos existentes. Esta prueba vuelve a ser un borrador hasta reunir cinco parejas con identidad, edad y derechos documentados. Fuentes candidatas para continuar: Leonor de Borbón con ocho años en 2014, fotografía acreditada a Pool Moncloa/Fernando Calvo, https://commons.wikimedia.org/wiki/File:Leonor_de_Borbón_2014_(cropped).jpg. La resolución es muy baja y falta encontrar una foto posterior adecuada. También hay una foto infantil de Picasso, aunque el usuario prefiere famosos actuales: https://commons.wikimedia.org/wiki/File:Pablo_Picasso_with_his_sister_Lola,_1889.jpg.

## El orden de los factores

El usuario quiere cinco fragmentos de canciones, títulos visibles debajo de los clips durante el resumen y el año de lanzamiento de cada canción en la solución. Presentador publica el título durante la fase de prueba, manteniendo el año para solución. El generador ya prepara metadatos de canciones, pero deja los vídeos vacíos. Requiere cinco clips autorizados y fechas de lanzamiento verificadas antes de eliminar esta mecánica de los borradores. Archivos: src/app/host/page.tsx, src/app/tv/page.tsx, src/components/studio/TestEditorView.tsx, src/lib/contest-generator/catalog-generators.ts.

## Validaciones realizadas

- Lint sin avisos, TypeScript y compilación de producción correctos. Las 40 pruebas de catálogo y las 16 de integración con Firebase Emulator pasan.
- La batería de emulador verifica que Studio guarda y recupera 24 pruebas activables o 36 con los 12 borradores habilitados, que otras cuentas no pueden leerlas y que el Laboratorio rechaza participantes anónimos y cuerpos incorrectos. También verifica reanudación, permisos por fase, medios, puntuación y avisos simultáneos en el autónomo. Ante el cierre simultáneo, solo se confirma el aviso duplicado si Firestore registra una revisión posterior.
- En Chrome se abrió un concurso de 24 pruebas generado en Studio. Se creó la sesión, la TV proyectó el QR y entraron dos equipos desde móviles simulados. El recorrido cubrió piloto, Descansito, introducción, prueba, dos envíos, respuestas y solución de «Fake news». Tras sumar cinco puntos manuales, ambos móviles mostraron la clasificación actualizada y distinguieron su equipo. La TV presentó el marcador final y los móviles mostraron el cierre.
- Java 21 está disponible en una carpeta temporal de una auditoría anterior. La CLI requiere que la ruta de Java 21 esté delante del Java 8 del sistema. Usa solo el proyecto ficticio y las variables de emulador documentadas en GENERADOR_IA.md.

## Próximos pasos

1. Completar la prueba presencial con una selección de pruebas de texto, turnos y multimedia. Registrar audio, lectura de QR, respuestas, reconexión y marcador en TASKS.md y en la matriz existente.
2. Ampliar gradualmente los medios con licencia. Priorizar una prueba con recursos verificados de principio a fin y conservar sus metadatos de autoría. Próximos archivos `src/lib/contest-generator/catalog-generators.ts`, `media/` y editores de contenido de Studio.
3. Ampliar la validación de variantes y duplicados del banco local y la revisión estructurada del Laboratorio cuando se disponga de proveedor autorizado. Los cambios de proveedor y de narración pregenerada siguen pendientes.
4. Mantener el concurso definitivo pendiente de autorización expresa.

### Alto el lápiz · 24 de diciembre de 2026

La importación valida por separado la letra inicial y la temática completa. Se aceptan temáticas con espacios y saltos de línea, siempre que haya una temática no vacía. La edición ya conservaba los espacios al escribir el contenido. Cambio en src/lib/import-converter.ts. 
pm run lint pasó; 
pm run build compiló, pero el chequeo de TypeScript no pudo iniciarse porque el entorno devolvió spawn EPERM.

### GeoGuessr ? mapa de respuestas

La TV muestra las ubicaciones de los equipos en la fase de respuestas y a?ade la ubicaci?n real en la solución. Las marcas conservan su numeraci?n por equipo. Pasaron npm run lint y npm run build; queda pendiente la comprobaci?n en una sesión real.

### El precio justo ? solución

La TV muestra una galer?a de productos con cada precio destacado junto al total. La proyecci?n mantiene los precios ocultos hasta la solución. Pasaron lint, build y las 16 comprobaciones del cat?logo; queda pendiente la revisi?n en una TV real.

### Tel?fono roto dibujado ? duraci?n por turno

Studio permite fijar los segundos de cada dibujo o interpretaci?n; vac?o o 0 conserva el juego sin l?mite. El servidor guarda y valida el vencimiento; el presentador o participante activo solicita el avance al agotarse y el siguiente recibe la ?ltima aportaci?n enviada. El reloj aparece en Host, TV y m?viles. Pasaron lint, build, el cat?logo y dos pruebas de integraci?n en Firebase Emulator; queda pendiente la sesión con dispositivos f?sicos.

### Yo a ti te conozco · tres imágenes independientes y nombre en la solución.
SilhouetteEditor permite cambiar cada pista y la original por separado o generar las tres desde una foto. Pendiente comprobar la subida con una cuenta en Studio.

Editor de siluetas: etiquetas y avisos corregidos en UTF-8.

Cinéfilos admite respuestas en blanco y Sin spoilers pregunta por la marca anunciada.
