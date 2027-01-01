# ¡Noshe de Trivia! Studio — Estado y tareas

- [x] Mil ojos quiero · 1 de enero de 2027. Ocultar las dos preguntas en TV y móvil durante el vídeo de Studio o importado. Solo tras recibir el aviso de fin de la TV puede el presentador abrir las preguntas y arrancar el plazo.

- [x] A lo Picasso · 1 de enero de 2027. Exigir al menos tres palabras distintas por equipo, repartir todas las vueltas completas y mantener un reloj por turno. El dibujante puede pasar y el presentador valida aciertos y puntúa manualmente. Contenido muestra el número de líneas y Presentador avisa de las que faltan.

- [x] La peruanada admite portada opcional en TestEditorView. TV, m?vil y host-projection usan usesMoviePoster de domain.ts para revelarla solo en soluci?n. Pasaron 19 pruebas de catalog-defaults y ESLint. Pendiente comprobar en pantalla.

Estado revisado el 14 de diciembre de 2026. El traspaso y la auditoría por área se encuentran en DEVELOPMENT_HANDOFF.md.

## Guías de biblioteca · 29 de diciembre de 2026

- [x] Botón «Cómo funciona» en cada una de las 39 fichas, también en la biblioteca dentro del editor de concurso.
- [x] Explicaciones de mecánica, puntuación, campos del editor y ejemplos ilustrativos independientes del concurso.
- [x] Pruebas de cobertura del catálogo y renderizado de los botones sin concurso seleccionado y con búsqueda.
- [ ] Comprobar apertura/cierre del diálogo en navegador real y en móvil; la compilación local pasa, pero el navegador remoto no alcanza el servidor local de este entorno.

## El último en pie

- [x] Permitir al presentador marcar infracciones de Tabú y avanzar la tarjeta conservando el reloj.

- [x] Reducir el tamaño del problema de «La vuelta al cole» en TV para facilitar su lectura completa.

- [x] Añadir el banco de imágenes, los turnos individuales con respuesta oral, la validación del presentador y un reloj acumulado por equipo.
- [x] Proyectar el turno y el ganador. Añadir la escena, la mascota, la sintonía y los efectos de acierto y fallo.
- [x] Proyectar el relevo de equipos, las pistas y la eliminación en la introducción animada.
- [ ] Ensayar los tiempos y la proyección en una partida presencial.

## Teléfono roto dibujado

- [x] Adaptar el número par de turnos al tamaño de cada equipo, con dos turnos para dos jugadores.
- [x] Usar vídeos para el fragmento y la canción completa en «Al pie de la letra».

- [x] Asignar la última definición a una persona distinta de quien recibe la frase original.

- [x] Admitir equipos de dos personas e igualar los turnos de todos los equipos, alternando dibujos y definiciones.

- [x] Jugar una cadena por equipo y revelar sus aportaciones en orden inverso, con la frase original al final.

- [x] Añadir la prueba a Studio, importación, Presentador, TV y móviles. Seleccionar turnos, alternar dibujo y palabra y revelar la cadena.
- [x] Crear la presentación, la mascota y la música original. Mejorar el contraste del título en TV y en la vista previa.
- [x] Adaptar la mascota al estilo de recortes de papel de la colección.
- [x] Ilustrar la cadena de palabra, dibujo, interpretación y nuevo dibujo en la introducción.
- [ ] Ensayar con participantes y pantallas físicas durante una sesión.

## Juego presencial · 21 de diciembre de 2026

- [x] Proclamar al equipo ganador y los empates en TV y móvil. Colocar la revisión de respuestas bajo la prueba activa.
- [x] Reproducir una melodía original en bucle durante las pruebas sin audio ni vídeo, con controles de silencio, volumen y ambientación.
- [x] Terminar La lista y Alto el lápiz en Respuestas. Mostrar el recuento de palabras válidas de La lista y mantener la puntuación manual.
- [x] Reservar la puja y la retirada al anfitrión del equipo en turno.
- [x] Repartir hasta tres películas o tarjetas de Tabú por equipo con reloj compartido, pase del intérprete, validación del presentador e infracción señalada desde un móvil rival.
- [ ] Comprobar en la sala el volumen de la melodía con varios equipos hablando.

## Integración externa y modo sorpresa — en curso

- [x] Importar y recuperar las 37 pruebas y la piloto por HTTP en Firebase Emulator y jugar seis mecánicas desde Studio, Host, TV y Chrome móvil emulado.
- [x] Cargar medios privados por pantalla y añadir reintento. Verificar imágenes, audio, vídeo, pista visual, respuesta compleja, marcador y cierre.
- [x] Verificar que la ficha importada aparece en Mis concursos y permite abrir la edición. Decodificar el QR de TV en Chrome y usarlo para unir dos móviles emulados.
- [x] Descargar vistas previas privadas del Host al abrirlas, cancelar al cerrarlas y comprobar que las URL de objeto dejan de funcionar.
- [ ] Ensayar el QR con cámara real, sonido y pantallas físicas. Medir la memoria del decodificador con archivos de tamaño representativo.

- [x] Convertir las 37 pruebas y la piloto con `convertImport`, persistir concursos convencionales con `POST /api/import/finalize` y servir los archivos privados por fase. Se comprobaron los 37 adaptadores en pruebas unitarias y la sesión de seis pruebas con piloto, respuestas y marcador en Firebase Emulator.
- [x] Comprobar la barrera de publicación de sorpresa. El ensayo anterior con Round queda como antecedente del modo autónomo.
- [x] Separar la ficha neutra, las pruebas privadas y el estado por fase. Comprobar el doble rol de propietario y participante, las lecturas después del cierre y los medios privados en los emuladores.
- [x] Completar el recorrido convencional de las secuencias de vídeo, medir bytes asociados a URL de objeto y verificar que se liberan. TV independiente, asociación en clones y limpieza siguen como mejoras separadas.
- [x] Aceptar manifiesto estructurado privado y recibir un subconjunto de medios por bytes con firma básica y Storage privado. Comprobados límites de propiedad y acceso público con emuladores aislados; no confundir con validación integral ni con importación jugable.
- [x] Leer los cinco documentos de referencia y registrar el contraste inicial de 37 pruebas y piloto en `TRIVIA_IMPLEMENTATION_AUDIT.md`.
- [x] Ajustar valores configurables de nuevas plantillas y etiqueta del audio completo, conservando la interpretación de duraciones guardadas. Cubierto por `tests/catalog-defaults.test.cjs`.
- [ ] Completar y verificar en interfaz las nuevas reglas versionadas de Top 10, Uno arriba uno abajo y La patata caliente, y las variantes de tres/cuatro grupos de La conexión oculta. Reglas Firestore de agrupación verificadas con emulador aislado; queda pendiente la sincronización completa y el temporizador autoritativo.
- [ ] Completar correcciones de mecánicas y versiones compatibles, incluidas conexión oculta, patata caliente, Top 10 y puntuación de uno arriba uno abajo; verificar los flujos restantes.
- [x] Integrar el Host manual sorpresa en QA para la piloto y las pruebas 1, 6, 17, 19, 20 y 37. Verificar emparejamiento independiente de TV, caducidad, revocación y sustitución, recuperación y puntuación manual.
- [x] Implementar y jugar las 37 pruebas y la piloto en el Host sorpresa local con recorridos complementarios de Chrome. Registrar la cobertura por mecánica en el catálogo.
- [ ] Mantener la barrera de producción. Completar la cobertura de variantes de participación, medios en dispositivos reales y controles de operación.
- [ ] Actualizar las fichas históricas del catálogo tras verificar las pantallas. El contrato de importación vigente está en TRIVIA_INTEGRATION_HANDOFF.md.
- [ ] No desplegar ni modificar datos de producción sin autorización expresa para este trabajo.

- [x] Documentar las 37 pruebas de biblioteca y la piloto en `TRIVIA_GAME_CATALOG.md`, con ejemplos JSON validados contra el código. Los ejemplos reales por mecánica quedan pendientes: el repositorio no contiene concursos completos y no se ha consultado Firebase privado.

## NEXT_MODEL_TASKS

- [x] Historial privado transaccional con huellas semánticas y SHA-256 de medios, consulta de candidato delegada y reconstrucción convencional con simulación.
- [x] Implementar `/mcp`, diez herramientas sobre los servicios de importación, autorización OAuth con Firebase, PKCE, permisos, rotación y revocación. Proteger los resultados de historial.
- [x] Comprobar con `scripts/test-mcp.mjs` y emuladores la importación binaria de seis pruebas con piloto, una convencional y la ficha protegida en Chrome. HTTPS temporal simulado. Pasaron 2 pruebas MCP, 16 unitarias, 11 de integración y reglas, TypeScript, lint y build. Sin despliegue ni conexión real a ChatGPT.

- [x] Adaptar OAuth para CIMD (ChatGPT usa `client_id` como URL), añadir CORS para `chatgpt.com`, degradación elegante de FFmpeg y configuración de Vercel serverless. Documentar procedimiento de conexión, viabilidad multimedia y protección contra spoilers.
- [x] Reproducir el HTTP 400 con una cuenta Google federada de Auth Emulator, corregir el tratamiento de `tokensValidAfterTime` ausente en QA y añadir diagnóstico seguro. Cubrir el formulario y los parámetros CIMD observados, PKCE, renovación y revocación.
- [x] Confirmar OAuth y `studio_catalog` desde el complemento existente. El usuario verificó también la importación real de seis pruebas sin multimedia en sorpresa, la comprobación antirrepetición y la apertura en Studio y Presentador.
- [x] Corregir la vinculación de TV sorpresa en el mismo navegador con credenciales anónimas por pestaña y mensajes para enlaces caducados. Documentar el contrato de `ready:false`.
- [x] Confirmar con el usuario una partida completa generada por ChatGPT con TV independiente en el mismo navegador y participantes simulados. Confirmados también el segundo concurso, la lectura del esquema y las guías y el recorrido antirrepetición.
- [ ] Verificar la salida HDMI física si se requiere certificar el equipo de proyección.
- [x] Investigar el bloqueo multimedia y documentar el contrato observado, la matriz de 37 mecánicas y piloto, las alternativas y límites de OpenAI y Suno y el diseño de incorporación privada. [Investigación multimedia](TRIVIA_MEDIA_DESIGN.md).
- [x] Registrar el control con un adjunto JFIF real, verificar el borrador sin assets, separar errores por fase y admitir la declaración JFIF sobre bytes JPEG.
- [x] Repetir el control real con metadatos actualizados e inspeccionar el descriptor HTTP activo. ChatGPT no invocó la herramienta. El objeto `file` y la anotación requerida están presentes en el servidor.
- [x] Cerrar provisionalmente la investigación de adjuntos nativos tras el nuevo fallo real. Conservar `studio_file` para cuando haya nuevas evidencias.
- [x] Incorporar fuentes HTTPS aprobadas y verificación de hash, formato y derechos. Guardar originales y procedencia en privado.
- [x] Añadir composición y edición PNG a los borradores MCP, enlazarlas con validación, historial y proyección, y habilitar confirmación técnica trazable en QA.
- [ ] Actualizar el complemento y ejecutar desde ChatGPT el ensayo de cuatro pruebas ilustradas con `studio_media_url` y `studio_image`, sin usar el borrador anterior.

- [ ] **SIMPLE · GPT-6.2 Sol.** Con autorización: desplegar a Vercel, configurar variables MCP, seguir el [procedimiento de conexión](TRIVIA_MCP_INTEGRATION.md#primera-conexión-real). Registrar client_id CIMD, redirect_uri, dominio de archivos y versión del protocolo. Ampliar `tests/catalog-defaults.test.cjs` y `tests/import-drafts.integration.cjs` con variantes.
- [ ] **STANDARD · GPT-6.2 Sol.** Adaptar `tests/mcp.integration.mjs` al flujo CIMD simulado. Ampliar con renovación, revocación y ficha protegida. Reproducir incidencias de `surprise-session.ts` y ampliar recorridos de navegador con modalidades orales e individuales.
- [ ] **COMPLEX · revisión avanzada.** Implementar servicio de procesamiento multimedia con FFmpeg fuera de Vercel. Diseñar generador confidencial para modo sorpresa estricto. Evaluar `private_key_jwt` para CIMD. Revisar límites de admisión, retención, limpieza y configuración de producción. Mantener el bloqueo de publicación.

Leer primero [arquitectura y permisos](DEVELOPMENT_HANDOFF.md#next_model_tasks), [contratos, viabilidad y conexión](TRIVIA_MCP_INTEGRATION.md) y [matriz de compatibilidad](TRIVIA_GAME_CATALOG.md#matriz-del-host-sorpresa).

- [ ] **SIMPLE · Sol.** Ampliar los casos de `tests/catalog-defaults.test.cjs`, `tests/import-drafts.integration.cjs` y `tests/import-browser.integration.mjs` con las variantes y dispositivos pendientes.
- [ ] **STANDARD · Sol.** Resolver incidencias reproducibles en los pasos de vídeo, turnos y marcadores. Añadir comprobaciones de permisos por fase y rol, mantener la confirmación manual y repetir la regresión convencional.
- [ ] **COMPLEX · revisión avanzada.** Revisar límites de admisión por código, retención, limpieza y configuración de producción. Decidir si hace falta distinguir dispositivo de identidad cuando el propietario es intérprete. Mantener el bloqueo de publicación.

## Estado actual conocido

### Entorno
- [x] Node.js instalado (v24.18.0).
- [x] npm instalado (v11.16.0).
- [x] Proyecto Next.js creado con TypeScript, Tailwind, ESLint, App Router y carpeta `src`.
- [x] Git inicializado.
- [x] `lucide-react` instalado.
- [x] `npm run dev` arranca correctamente.
- [x] La web local se visualiza en `http://localhost:3000`.

### Studio / interfaz inicial
- [x] Panel principal maquetado en `src/app/page.tsx`.
- [x] Navegación lateral principal.
- [x] Modal de creación de concurso.
- [x] Editor de concurso con pestañas Pruebas, Diseño, Ambientación y Participantes.
- [x] Cinco pruebas iniciales de ejemplo.
- [x] Añadir, eliminar y reordenar pruebas en el estado local.
- [x] Clonar una prueba dentro del mismo concurso desde la lista de Studio. La copia se guarda al final con su mecánica, presentación, contenido y recursos asociados, y se puede editar de forma independiente. Verificada la edición y la clonación simultánea en Chrome con Firebase Emulator.
- [x] Persistencia básica de concursos en Firestore: crear y cargar por usuario.
- [x] Actualizar y eliminar concursos desde Firestore.
- [x] Persistencia de configuraciones de Diseño, Ambientación y Participantes por concurso.
- [x] Editor individual de prueba terminado en estado local.
- [x] Subir y asignar archivos desde el campo que los usa en cada prueba, incluidas las opciones con imagen, los clips y la presentación. La música general se sube desde Ambientación. Los recursos anteriores siguen disponibles en los selectores y la ruta de la biblioteca multimedia vuelve a Studio. Verificado el guardado con Chrome y Firebase Emulator.
- [x] Usar un subtítulo opcional en lugar de la descripción del concurso, conservar el texto anterior y permitir elegir su color y el estado Borrador o Publicado. El nombre y el subtítulo se actualizan en las sesiones abiertas al guardar.
- [x] Pestaña de presentación por prueba con vista previa, fondo, animación de título y sonido en la introducción de TV.
- [x] Descartar cambios del editor y configurar fuente, tamaño y animación de intercambio de palabras en la presentación.
- [x] Conservar el tema audiovisual y la mecánica al renombrar o clonar una prueba. Recuperar el estilo de las pruebas renombradas de la biblioteca y permitir elegirlo en Presentación cuando falte esa referencia. Verificado en Chrome con Studio, Host, TV, un móvil y Firebase Emulator.
- [x] Elegir color de letras del título por prueba, con vista previa y aplicación en la introducción de TV; permitir volver al color del concurso.
- [x] Editar y guardar el color del degradado de introducción por prueba, con vista previa en Studio, aplicación en TV y opción para recuperar el efecto original.
- [x] Corregir la escala proporcional del título, ampliar a diez opciones de fuente y animar el intercambio de parejas con recorridos curvos visibles en vista previa y TV.
- [x] Personalizar la introducción de «Tiene los ojos de la madre» con título centrado ampliado y dos ojos parpadeantes sustituyendo las letras «o» de «ojos».
- [x] Introducción de «Adivina la película» con telón teatral cerrado que se abre para revelar el título en TV y vista previa, con botón de repetición en el editor.
- [x] Introducción de «Reacción en cadena»: título enlazado, entrada secuencial y pulso animado; aprobada visualmente por el usuario.
- [x] Extender las presentaciones temáticas a las 23 pruebas del catálogo con título protagonista, movimientos propios de cada mecánica, repetición en vista previa y respeto a las preferencias de movimiento reducido. Revisada composición conjunta en navegador; pendiente de valoración del usuario y prueba en TV real.
- [x] Revisar las 23 introducciones con fondos y detalles ligados a cada mecánica, y añadir efectos originales con reproducción en vista previa y TV. Cada prueba permite escoger efecto temático, audio propio o silencio. Verificada la reproducción en navegador; pendiente la escucha en TV real.
- [x] Sustituir los 23 efectos sonoros de síntesis por efectos CC0 específicos de cada prueba, editados y alojados en la app. Incluir cámara Super 8, caja registradora con monedas y créditos de todas las fuentes.
- [x] Afinar las catorce introducciones solicitadas con escenas específicas, música breve y efectos ligados al intercambio de palabras, el karaoke, el lazo, los pasos, el giro del globo y la llegada del ascensor. Disponibles en vista previa y TV.
- [x] Integrar las mascotas del concurso en las introducciones de «Alto el lápiz», «Cinéfilos», «Pasito a pasito» y «Culturetas», con poses adaptadas y movimientos compartidos por Studio y TV. Revisadas en escritorio y móvil con Chrome.
- [x] Organizar los 17 dibujos nuevos por tema e incorporar mascotas a las 18 introducciones restantes, incluida una pose con lazo para «La unión». «Tiene los ojos de la madre» conserva la composición centrada con los ojos parpadeantes.
- [x] Sustituir los 17 recortes de mascotas por ilustraciones WebP con transparencia real, poses y accesorios propios de cada prueba, basadas en los dibujos originales. Revisadas las 23 introducciones en Chrome con el diseño de Studio en escritorio y móvil y de TV a 1080p. «Tiene los ojos de la madre» conserva los ojos parpadeantes. Pendiente de comprobación en una TV física.
- [x] Aumentar la separación inicial entre «La» y «unión» antes de que el lazo las acerque. Añadir a «Tiene los ojos de la madre» una mascota con una foto de cuando era pequeña, junto al título parpadeante. Revisadas ambas introducciones en Chrome con el diseño de Studio en móvil y escritorio y de TV a 1080p.
- [ ] Ampliar el editor de presentación con posicionamiento libre de elementos y más animaciones, y probarlo en TV real.
- [x] Retirar del editor individual las pestañas vacías de Presentación y Ambientación; conservar solo General y Contenido.
- [x] Configurar puntos por prueba desde el editor del concurso y mostrarlos en Studio, Host, TV y participantes.
- [x] Guardado completo de todos los campos de una prueba en el estado de React.
- [x] Modalidad de participación por prueba (equipos, individual u oral) guardada en Firestore, con la modalidad del concurso como respaldo.
- [x] Tipos de mecánica base reutilizables (imagen, audio, ordenar y unir), separados del nombre y propagados a Host, TV y participantes para reutilizar formatos con contenido distinto.
- [x] Configuración local de diseño funcional: paleta, tarjetas, marcador, fases y vista previa.
- [x] Configuración local de ambientación funcional: animaciones, transiciones, música, efectos, volumen y silencio.
- [x] Configuración local de modalidad, acceso y marcador de participantes.
- [x] Gestión real de participantes/equipos y sesiones.
- [x] Refactorizar el Studio en componentes y datos compartidos dentro de `src/components/studio/`, manteniendo el comportamiento y reduciendo `src/app/page.tsx` a estado, lógica y composición.
- [x] Biblioteca de pruebas funcional con incorporación de pruebas a un concurso.
- [x] Mantener la vista al añadir desde la biblioteca, marcar las pruebas ya incluidas y permitir añadirlas desde el editor del concurso.
- [x] Plantillas funcionales con incorporación de pruebas a un concurso.
- [x] Vista funcional de Mis concursos.
- [x] Integrar recursos multimedia dentro del editor de pruebas.
- [x] Biblioteca multimedia básica con subida, listado y eliminación en Firebase Storage.
- [x] Laboratorio IA con interfaz y ruta de servidor para generar y revisar contenido.
- [ ] Probar una generación real del Laboratorio IA con `OPENAI_API_KEY`. La clave ya está configurada en Vercel; la prueba del 1 de diciembre de 2026 devolvió que la cuenta de OpenAI no tiene créditos disponibles. El Studio ahora muestra un error claro en español para ese caso.
- [x] Revisar navegación y controles inertes: enlace de Host, botones sin acción, textos desactualizados y metadatos.

### Datos y backend
- [x] Crear proyecto Firebase.
- [x] Configuración base de Firebase en Next.js con variables de entorno y módulos App/Auth/Firestore/Storage.
- [x] Configurar Cloud Firestore.
- [x] Diseñar el modelo de datos para concursos, pruebas, sesiones, equipos, participantes, respuestas y puntuaciones.
- [x] Configurar Authentication con Google y conectar el inicio de sesión del Studio.
- [x] Publicar las reglas de Firebase Storage.
- [x] Publicar Security Rules iniciales de Firestore.
- [x] Implementar sincronización en tiempo real.
- [x] Crear sesiones seguras de concurso con código de acceso y propietario autenticado.

### Interfaces en directo
- [x] Interfaz básica de presentador (`/host`) para cargar sesiones, activar pruebas y cambiar fases.
- [x] Abrir Host y TV desde Studio conectados directamente a la sesión activa, sin volver a escribir el código.
- [x] Mostrar u ocultar desde Host en cualquier momento el QR y código de acceso de la sesión en TV.
- [x] Panel de participantes y marcador manual en `/host`.
- [x] Incluir el valor de puntos de la prueba entre las opciones de asignación manual del presentador.
- [x] Interfaz TV/proyección (`/tv`) conectada al estado de sesión y fases activas.
- [x] Mostrar en TV el número y el total de pruebas según el orden del concurso, sin contar la pregunta piloto. Al avanzar a la segunda mitad, proyectar «Descansito» una vez por sesión hasta que el presentador pulse «Continuar concurso». Verificado con Host, TV y móvil en Chrome y Firebase Emulator.
- [x] Destacar la numeración en el editor de prueba y mantenerla visible en la TV durante la introducción animada, la prueba y la solución. Verificados el orden guardado de Studio y el indicador por encima del telón con Chrome y Firebase Emulator.
- [x] Duración opcional por prueba: iniciar el límite al entrar en la fase de respuesta, mostrar la cuenta atrás sincronizada en TV y no limitar pruebas sin duración.
- [x] Editar la duración y la modalidad de todas las pruebas, incluida la piloto. Aplicar los tiempos a los turnos, retos y fases de respuesta, y admitir respuestas individuales, por equipo u orales. Habilitar Respuestas para cualquier prueba activa en Host y conservar el turno y el plazo durante la revisión. Verificados el guardado y una partida individual en Chrome con dos móviles, y los permisos por modalidad en Firebase Emulator.
- [x] Introducir la duración en segundos en el editor de pruebas y de la piloto. La conversión conserva las duraciones guardadas en minutos, los tiempos predeterminados y las rondas sin límite. Verificados el guardado y las cuentas atrás en Chrome y Firebase Emulator.
- [x] Rediseñar la pantalla de espera de TV con el nombre del concurso y una composición gráfica de estilo desenfadado.
- [x] Mostrar en el cuerpo de la sala de espera de TV los equipos y los nombres de sus integrantes en directo. El control de sonido ocupa una franja propia cuando está visible.
- [x] Renovar la sala de espera con las mascotas animadas de la apertura, el título y el subtítulo en arco, el QR integrado y el recuento en directo de equipos. Las sesiones nuevas muestran el acceso al abrirse y Host puede ocultarlo. Añadir la vista previa en Apertura. Verificados el QR, la inscripción y las transiciones en Chrome y Firebase Emulator.
- [x] Añadir desde Host una pantalla de bienvenida en TV previa a la primera prueba, con ilustraciones propias.
- [x] Proyectar desde Host la bienvenida con el título real, subtítulo, banda de mascotas animadas y sintonía original, seguida de las normas y la piloto. La pantalla de normas cuenta las pruebas del concurso y permite que se sigan uniendo equipos. Verificado en Chrome y Firebase Emulator con Studio, Host, TV a 1080p y móvil, incluida la alternativa de reproducción manual. Pendiente de comprobación en TV física.
- [x] Unificar el estilo de las mascotas de la pandereta y las maracas con el papel recortado del resto de la banda. Revisada la bienvenida en Chrome a 1080p y a 390 px.
- [x] Editar las normas y el color del título desde Apertura y proyectar el título y el subtítulo en arco. Las normas admiten el recuento dinámico con `{pruebas}`. Verificado el guardado y la actualización de una TV abierta en Chrome con Firebase Emulator.
- [ ] Integrar [Funtastic Logo Font de Alper Çakıcı](https://creativemarket.com/alpercakici/5289017-Funtastic-Logo-Font) en la apertura. Pendiente del archivo WOFF2 y de confirmar que la licencia cubre los títulos editables del Studio. La apertura usa DynaPuff como alternativa.
- [x] Dar una identidad visual distinta a la introducción de cada mecánica en TV, con ilustraciones vectoriales y animaciones temáticas.
- [x] Evitar el texto de relleno en las fases de TV sin contenido configurado.
- [x] QR de sesión y pantalla inicial de entrada mediante código (`/join`).
- [x] Alta real en sesión mediante QR/código (`/join`) con autenticación anónima.
- [x] Exigir crear un equipo o unirse a uno existente desde `/join`.
- [x] Permitir que quien creó el equipo elija a su anfitrión antes de empezar.
- [x] Limitar las respuestas de equipo al anfitrión designado, también mediante Firestore Rules.
- [x] Vista de espera del participante con estado de sesión actualizado desde Firestore.
- [x] Vista de prueba activa y envío de respuestas según la modalidad de la prueba, con la del concurso como respaldo.
- [x] Marcador sincronizado en `/tv` y `/join` según la configuración del concurso.
- [x] Revisión de respuestas y asignación manual de puntos desde `/host`.
- [x] Interfaz móvil de participante en `/join` (sin una ruta `/player` separada).
- [x] Cambiar `/join` a una vista de juego a pantalla completa al comenzar la sesión, ocultando el formulario, el código y los datos de entrada.
- [x] Crear y unirse a equipos.
- [x] Respuestas individuales o por equipo, configurables por prueba.
- [x] Participación oral/manual.
- [x] Marcadores en tiempo real. La clasificación del móvil permanece disponible durante la prueba cuando está activada e identifica el equipo propio. Verificados el ajuste manual y la sincronización en dos móviles simulados.
- [x] Control manual de puntos desde el presentador.
- [x] Mostrar/ocultar clasificación en TV.
- [x] Mostrar desde Host en cualquier momento el QR y código de acceso en TV; permitir incorporaciones en directo solo si está habilitado en la sesión.
- [x] Mecánica piloto «Tu logo me suena»: imagen por descubrir y solución independientes, respuestas móviles por equipo, avance automático al completar respuestas y revelación animada sincronizada.
- [x] Pregunta piloto A–D antes del concurso: respuesta del anfitrión de cada equipo, revelación de respuestas y solución B sin puntuación.
- [x] Editar pregunta, textos A–D y respuesta correcta de la piloto desde la pestaña «Prueba piloto» del concurso; guardar en el concurso y cargar desde Host al iniciar, con solución publicada solo en su fase.
- [x] Reutilizar el flujo de identificación por imagen para «Tiene los ojos de la madre», con pregunta y dos imágenes independientes.
- [x] Animar el título de cada fase de presentación con ambientación visual basada en la temática de la prueba.
- [x] «Emojio engañao» (antes «Adivina la película»): mostrar emoticonos durante la prueba y revelar portada y título solo en la solución. El nombre anterior sigue siendo compatible con concursos guardados.
- [x] «Reacción en cadena»: configurar las dos palabras visibles, limitar las respuestas a una palabra y mostrar la cadena completa en la solución.
- [x] «El orden de los factores»: configurar cinco clips A–E, ordenar las letras desde el móvil, mostrar las combinaciones enviadas y revelar el orden correcto.
- [x] «El orden de los factores»: reproducir clips A–E por separado, con sonido y unos 20 segundos por clip; mostrar después el mosaico de repaso y habilitar la respuesta móvil.
- [x] «El orden de los factores»: proyectar cada clip en grande y centrado, con la letra en una esquina y el título en la introducción. Verificados vídeos horizontales y verticales, temporizador, mosaico y solución en Chrome con Firebase Emulator.
- [x] «El orden de los factores»: avanzar un clip cada vez aunque el temporizador se retrase, habilitar el envío al acabar el mosaico, diferenciar las letras por color y permitir ordenarlas con arrastre táctil.
- [x] «El orden de los factores»: dejar el móvil como control de respuesta y configurar un año por clip para revelarlo junto a cada letra en la solución de TV.
- [x] «¿Cómo decIA?»: añadir a la biblioteca la mecánica de adivinar una canción desde un audio seleccionado; TV intenta reproducir el fragmento durante la prueba y el móvil permite escribir el título.
- [x] «Batidora musical»: reutilizar el formato de «¿Cómo decIA?» para adivinar una canción a partir de un fragmento de audio.
- [x] «Culturetas»: pregunta abierta de cultura general, con respuesta revisada por el presentador.
- [x] Añadir «De sentido común» a la biblioteca como pregunta de lógica con tres puntos.
- [x] «De sentido común»: preparar la pregunta con texto, con una imagen o con ambos. Studio permite subir una imagen o elegirla de la biblioteca. Verificados en Chrome y Firebase Emulator el guardado con solo imagen, la proyección a 720p, la respuesta móvil y la revelación de la solución.
- [x] Añadir «La peruanada» a la biblioteca para mostrar el título latinoamericano de una película y recoger el título usado en España.
- [x] «Alto el lápiz»: recoger una respuesta por concursante, sin límite de tiempo; el presentador valida y puntúa 0, 1 o 2 según validez y repeticiones, sumando al equipo.
- [x] «La lista»: durante un minuto, el anfitrión añade varias palabras por equipo desde el móvil.
- [x] «Mil ojos quiero»: configurar un vídeo, dos preguntas y dos respuestas; recibirlas por equipo por separado y permitir al presentador dar 0, 1 o 2 puntos.
- [x] «Al pie de la letra»: configurar el fragmento, la frase siguiente y la canción completa; revelar la frase y permitir al presentador iniciar el karaoke en TV.
- [x] «La unión»: relacionar cinco letras y números desde el móvil; mostrar las respuestas de los equipos y revelar las parejas correctas en TV.
- [x] «La unión»: proyectar dos columnas verticales con A–E y 1–5 asignados automáticamente al texto de cada opción, y mostrar las parejas con esos mismos identificadores. En móvil se elimina el texto interno de las opciones y se responde moviendo los números. Verificado en Chrome y Firebase Emulator con Host, TV a 720p y 1080p y un móvil simulado, incluida una sesión con el formato anterior.
- [x] «La unión»: en la fase Respuestas, proyectar las parejas A–E de cada equipo en cinco filas verticales, alineadas entre equipos aunque los nombres ocupen varias líneas. Verificado el diseño con seis equipos en Chrome a 720p y 1080p.
- [x] «Cada oveja con su pareja» («La unión»): elegir los números en cinco desplegables y exigir una pareja distinta por letra antes de enviar. En Respuestas, mostrar el texto de cada letra y número elegido. Verificado el envío en móvil simulado y la proyección a 720p en Chrome con Firebase Emulator.
- [x] «Pasito a pasito»: en móvil, cerrar la pista al responder o pasar todos, al agotarse el tiempo o por decisión del presentador. Proyectar las respuestas, pases y ausencias antes de avanzar. Si hay aciertos, reconocer a todos los de esa pista y confirmar 4, 3, 2 o 1 punto para cada uno. Verificado en Chrome y Firebase Emulator con tres equipos, un plazo agotado y dos aciertos en la misma pista.
- [x] «Pasito a pasito»: configurar hasta cuatro pistas de texto o imagen, con subida directa y texto alternativo opcional. Host publica la pista activa en TV y móvil. Verificadas las pistas antiguas, dos subidas a Storage, la alternancia de formatos y las respuestas por pista en Chrome y Firebase Emulator.
- [x] «GEOGUESSR»: mostrar una imagen y permitir que el presentador otorgue 3 puntos por la calle o 2 por el barrio.
- [x] «Uno arriba uno abajo»: aceptar el número exacto o un entero inmediatamente superior/inferior, con validación y revisión del presentador.
- [x] «El precio justo»: presentar imágenes de productos, recoger una estimación por equipo y reconocer al importe más alto que no supere el total; los empates comparten la victoria.
- [x] «El precio justo»: mostrar en la solución de TV el precio bajo la foto de cada producto, junto al total y los ganadores. Comprobados los importes con céntimos y su publicación exclusiva en esa fase.
- [x] «Fake news» y «Among us»: configurar cuatro opciones A–D, incluir una imagen opcional por opción, recoger una respuesta por equipo y revelar la opción correcta en la solución.
- [x] «Adivina adivinanza» y «La vuelta al cole»: mostrar adivinanzas con texto o imagen y problemas de cálculo mental con respuesta numérica exacta y un límite de 2 minutos y 30 segundos.
- [x] Configurar «Adivina adivinanza» en el concurso activo con la imagen original y la solución indicada. Verificadas la copia en la carpeta de 2027, la descarga desde Firebase Storage y la configuración de las fases.
- [x] «A lo Picasso» y «Cine para sordos»: preparar una consigna privada distinta por equipo, elegir quién actúa desde Host y dirigir turnos de un minuto. En el dibujo, la pizarra táctil del móvil se sincroniza con TV. En ambas pruebas el equipo responde en voz alta y el presentador asigna los puntos.
- [x] Ajustar A lo Picasso, Cine para sordos y Tabú al tamaño de cada partida. Host muestra cuántas consignas usará y avisa si faltan. Los turnos y la solución respetan la lista de equipos fijada al iniciar la prueba.
- [x] «Yo a ti te conozco»: preparar la silueta y la imagen borrosa en Studio, recibir una respuesta por equipo y pista y asignar hasta 2 puntos por equipo según la pista del acierto. La imagen clara se publica en la solución.
- [x] «Top 10»: añadir nombres uno a uno, validar diez respuestas con variantes, contar cada acierto una vez y confirmar desde Host los puntos de los equipos antes de publicarlos en TV.
- [x] Crear ocho introducciones con mascotas propias, fondos y animaciones temáticas, efectos del catálogo de audio y los ajustes de fondo, degradado y título ya disponibles en Studio. Probadas las ocho mecánicas con Host, TV y dos móviles simulados en Chrome y Firebase Emulator Suite. Pendiente de prueba en una TV y móviles físicos.
- [x] Reforzar las ocho introducciones nuevas con decorados ligados a la prueba y animaciones de título: prensa, escáner, sobre, pizarra, lienzo, película muda, retratos y barras de clasificación. Revisadas en Chrome con el diseño de Studio en escritorio y móvil y de TV a 1080p, incluida la repetición, el degradado personalizado y el movimiento reducido.
- [x] Revisar las 31 introducciones del catálogo y enriquecer 14 con decorados y animaciones ligados a su mecánica. Sustituir los efectos compartidos de las ocho nuevas por mezclas propias y grabaciones CC0 acreditadas, con volumen igualado. Verificados el encuadre, el movimiento reducido, el degradado y la reproducción en Chrome. Pendiente de escucha en una TV física.
- [x] Renovar el sello de «Tu logo me suena», el intercambio de «El orden de los factores», la máquina de escribir de «Esta se las tRAE» y los eslabones de «Reacción en cadena». Cuatro mezclas estéreo niveladas y verificadas en Chrome.
- [x] Ampliar la pizarra móvil de «A lo Picasso» con pantalla completa y goma sincronizada con TV. Probado el dibujo, el borrado, la rotación, el cambio de turno y los permisos con Host, TV, dos móviles simulados y Firebase Emulator.
- [x] Corregir el mensaje obsoleto de éxito al fallar una subida en la biblioteca multimedia.
- [x] Publicar las reglas de Firestore para la elección del anfitrión y la respuesta piloto.
- [ ] Probar «Tu logo me suena» y «Tiene los ojos de la madre» con Host, TV y varios móviles.
- [ ] Probar «El orden de los factores» con vídeos reales, Host, TV y varios móviles.
- [ ] Probar «¿Cómo decIA?» con un audio subido, confirmar reproducción en TV y envío de respuestas desde varios móviles.
- [x] Publicar las reglas de Firestore que limitan «Alto el lápiz» a una respuesta por concursante, «La lista» al anfitrión durante el minuto y «Pasito a pasito» a una respuesta por equipo y pista.
- [x] Publicar y verificar las reglas de Firestore para las respuestas de las nuevas pruebas, los plazos, las consignas privadas y la escritura de trazos durante el turno asignado.
- [x] Añadir Tabú, La subasta, La patata caliente, La conexión oculta, El código secreto y Publicidad encubierta. Cada prueba tiene editor, presentación animada y audio original, con fases sincronizadas entre Host, TV y móviles.
- [x] «El código secreto»: configurar cada uno de los cuatro acertijos con una pregunta, una imagen o ambas. Studio admite subida y selección desde la biblioteca. Comprobados el orden, la compatibilidad con preguntas anteriores, la validación y la publicación por fases.
- [x] «El código secreto»: conservar en verde en el móvil las cifras acertadas en su posición, con las preguntas numeradas y un máximo de cinco intentos.
- [x] Rediseñar las seis introducciones con decorados distintos, seis mascotas ilustradas con transparencia para el sistema de animación del catálogo y mezclas estéreo originales con grabaciones CC0. Revisadas en Chrome a 1080p y en la vista previa móvil, con repetición, degradado personalizado y movimiento reducido. Pendiente de comprobación en una TV física.
- [x] Renovar las mascotas de las 31 pruebas anteriores con ilustraciones WebP transparentes, siluetas y accesorios propios. Revisadas las 37 introducciones en Chrome a 1080p y a 390 px en la vista previa de Studio, con degradado personalizado y una muestra con movimiento reducido. Pendiente de comprobación en una TV física.
- [x] Redibujar la pose de la mascota de «La palabreja» con una ficha levantada y los brazos bien diferenciados. Revisada la introducción animada en Chrome a 1080p y a 390 px.
- [x] Subasta por turnos con primer equipo al azar, pujas crecientes, retiradas y marcador de aciertos con cuenta atrás al pulsar Empezar prueba. Verificados en Firebase Emulator los turnos, la concurrencia entre móvil y Presentador, la participación oral e individual y la puntuación.
- [x] Habilitar la puja y la retirada en los móviles de todos los miembros del equipo en turno. Se acepta una sola decisión por turno y quien puja elige el total de respuestas que ofrece.
- [x] Actualizar GEOGUESSR con un mapa táctil, una ubicación por equipo, distancias a la solución y puntuación propuesta por cercanía. Las rondas de texto anteriores se pueden convertir desde el editor.
- [x] Verificar las siete mecánicas con Chrome y Firebase Emulator, con Host, TV y dos móviles simulados. Publicar las reglas de Firestore para las pujas, códigos, agrupaciones, anuncios y ubicaciones. Pendiente de partida presencial con dispositivos físicos.

### Experiencia audiovisual
- [x] Ampliar el vídeo principal de TV aprovechando el espacio disponible, con encuadre completo y controles visibles. Revisados clips horizontales y verticales, el mosaico de «El orden de los factores» y las fases con vídeo de «¿Qué pasará?», «Mil ojos quiero», «Publicidad encubierta», «Cinéfilos» y pruebas con vídeo adjunto a 720p y 1080p.
- [x] Fases de introducción, prueba y solución.
- [x] Diseños diferenciados por fase.
- [x] Aplicar en TV la paleta, el color de acento, el estilo de tarjetas, el tipo de marcador y el diseño por fases configurados en Studio.
- [x] Transiciones y animaciones.
- [x] Iniciar la animación de la introducción cuando la pestaña de TV vuelve a estar visible y permitir repetirla desde Presentador. Verificado en Chrome con Firebase Emulator. Pendiente de comprobación en TV física.
- [x] Resaltar los equipos que han respondido y mostrar el recuento individual durante la fase Prueba, incluso con las puntuaciones ocultas. Verificado con una TV anónima y Firestore Rules que el contenido de las respuestas solo se puede leer al pasar a Respuestas.
- [x] Sincronizar los cambios de Diseño y Ambientación con las sesiones abiertas del concurso al guardar. TV y móvil comparten paleta, tarjetas y transiciones, con vista previa por fase y velocidad configurable. Las introducciones pueden heredar el fondo general o conservar uno propio. Verificado en Chrome y Firebase Emulator con dos concursos, una sesión en directo, otra en espera y una finalizada.
- [x] Efectos de sonido y música.
- [x] Mantener operativo el audio de TV durante la partida. El navegador puede pedir una interacción inicial y la TV ofrece un botón de activación. Pendiente de comprobación con el equipo de proyección real.
- [x] Mostrar en el móvil los aciertos del Top 10 en su puesto y los que faltan. Verificadas las variantes, el recuento y los permisos por equipo y participante individual en Firebase Emulator.
- [x] Cerrar el Top 10 al finalizar el tiempo y proyectar primero las respuestas y los aciertos por equipo. Aplicar 2 puntos a cada equipo con diez aciertos o 1 a cada equipo empatado en el mejor resultado positivo si nadie completa la lista. El presentador confirma la puntuación antes de revelar la solución. Verificado en Firebase Emulator.
- [x] «Top 10»: mostrar en TV una cuenta atrás destacada, con 120 segundos por defecto y duración editable. En Respuestas mostrar solo los aciertos únicos y conservar la clasificación completa para Solución. Verificados el cierre automático, las variantes y la recuperación de un resumen anterior en Chrome y Firebase Emulator.
- [x] «Tabú»: mostrar en Presentador la palabra que se debe adivinar y las palabras prohibidas de la tarjeta privada del turno activo. Verificados dos turnos consecutivos, el móvil de quien actúa y los permisos de la TV en Chrome y Firebase Emulator.
- [x] Clonar el concurso como borrador desde el editor o desde la tarjeta de Mis concursos, con su configuración y todas las pruebas en orden, incluidos sus recursos. Verificada la escritura conjunta y la independencia de los documentos en Firebase Emulator.
- [x] Abrir una sesión con código, equipos y marcador nuevos. Verificados en Firebase Emulator el cierre de la sesión anterior y la conservación de su historial.
- [x] Restar puntos en el marcador de Presentador y registrar el ajuste en la misma operación. Verificados en Firebase Emulator los valores negativos y la reversión de un ajuste fallido.
- [x] Colocar el marcador justo debajo de los controles de sesión de Presentador, junto a las pruebas en escritorio y antes de la lista en móvil. Comprobados el acceso y la suma y resta de puntos en Chrome y Firebase Emulator con 30 pruebas.
- [x] Controles de volumen/silencio.
- [x] Sincronización de cambios audiovisuales con TV.
- [x] Subida y gestión de archivos propios/licenciados.

### IA
- [x] Diseñar el flujo del Laboratorio IA.
- [x] Generar mecánicas nuevas.
- [x] Generar contenido para mecánicas existentes.
- [x] Generar plantillas.
- [x] Revisar/verificar respuestas.
- [ ] Detectar ambigüedades, errores y duplicados con lógica estructurada (hoy solo se pide en el prompt).
- [x] Validar cuenta de Studio y formato en el servidor antes de consultar el proveedor. Verificados el rechazo de identidades anónimas y las solicitudes mal formadas contra Firebase Emulator.
- [x] Implementar llamadas desde el servidor y mantener la clave fuera del navegador.
- [ ] Evaluar y migrar el Laboratorio IA a OpenCode Console como proveedor (API compatible con OpenAI y `OPENCODE_API_KEY`), con proveedor, URL y modelo configurables por variables de entorno. Dejado para más adelante por decisión del usuario.

### Calidad y publicación
- [ ] Completar validaciones y estados de carga/error en todos los casos límite.
- [x] Conservar la cuenta de Studio y Presentador al conectar TV o abrir Participante en otra pestaña. Verificado en Chrome y Firebase Emulator con un concurso guardado, sus pruebas, la bienvenida con audio y las normas. La TV permite probar el sonido antes de empezar. Pendiente de comprobación en la TV física.
- [x] Estados básicos de carga, error y validación en Studio, Host, TV y Player.
- [ ] Completar auditoría de accesibilidad y experiencia móvil en dispositivos reales.
- [x] Navegación móvil y mensajes accesibles en Studio, Host, TV y Player.
- [x] Auditar las 37 pruebas y la piloto con Host, TV y seis móviles simulados de tres equipos en Chrome y Firebase Emulator. Comprobar respuestas, turnos, Descansito, multimedia y teclado. La matriz por prueba está en `AUDITORIA_MULTIJUGADOR.csv`.
- [x] Completar «Cinéfilos» con reproducción de los siete clips en TV, envío A–G, revisión individual de títulos y solución. Verificados los tres envíos por equipo, la reproducción y la asignación de puntos en Chrome y Firebase Emulator.
- [x] Recuperar la sesión y el equipo al recargar el móvil. Verificado en seis móviles simulados con las incorporaciones cerradas, incluido el estado de respuesta enviada.
- [x] Ajustar la proyección a 720p con una cabecera compacta y espacio propio para el marcador. Las 15 pantallas auditadas encajaron en la repetición, incluida GEOGUESSR con un nombre de equipo largo.
- [x] Actualizar las indicaciones de Host de «Alto el lápiz» y «La lista» con la duración y modalidad activas. Verificadas con 30 segundos y participación oral, y 2 minutos y participación individual.
- [x] Aumentar el contraste del texto secundario de Host y corregir el nombre accesible de los títulos animados. Comprobados el panel de Host y la introducción de «Tu logo me suena» con axe y el árbol de accesibilidad de Chrome.
- [x] Configurar variables de entorno.
- [x] Publicar en Vercel.
- [x] Mantener actualizada la documentación tras los próximos cambios.
- [x] Documentar cómo ejecutar, configurar Firebase y desplegar el proyecto.

## Cambio de dirección acordado

- [x] Retirar la creación automática de concursos y la generación de contenido de las plantillas. Mantener el editor, la biblioteca multimedia y el acceso a partidas autónomas guardadas.
- [x] Diseñar una integración para que ChatGPT pueda preparar concursos y recursos en Studio con el acceso y permisos adecuados. Implementados MCP con diez herramientas, OAuth con CIMD y cliente preconfigurado, transferencia de archivos por URL y procedimiento de conexión documentado. Pendiente la primera conexión real y el modo sorpresa estricto.

## Historial del generador y presentador virtual

- [x] Implementar generadores de catálogo para 25 de las 37 mecánicas del catálogo original con contenido listo para revisar. Las pruebas automatizadas cubren las tres dificultades, el formato y la validación compartida con Presentador.
- [x] Habilitar la generación autónoma con 10 mecánicas verificadas del catálogo y tres variantes multimedia propias. La foto, el sonido y el vídeo requieren selección explícita como obligatorios.
- [x] Abrir la ruta `/api/generador/plantilla` y el botón «Generar contenido» del editor a las 25 plantillas con contenido listo para revisar.
- [x] Crear banco de vocabulario local (`vocabulary.ts`) con cadenas de palabras, anagramas, pistas progresivas, títulos de películas, palabras raras, películas con emojis y pares de títulos latinoamericano/español.
- [x] Preparar borradores de catálogo que requieren edición o archivos multimedia. Studio permite incluir los 11 pendientes de forma explícita y muestra el número pendiente al abrir el concurso.
- [x] «Tu logo me suena»: conectar un banco de cinco parejas con símbolos sin texto y logotipos completos. Verificados la generación y regeneración desde Studio, la pista en TV y dos móviles simulados, dos respuestas y la revelación en la fase de solución.
- [ ] «Tiene los ojos de la madre»: preparar cinco parejas verificadas con fotografías de infancia y dar prioridad a personas famosas españolas. El banco anterior de adolescentes está desactivado para nuevos concursos.
- [ ] Completar los 11 borradores restantes con recursos autorizados y contenido revisado. Verificar cada uno con el editor, la TV, el móvil y la puntuación.
- [x] Preparar el generador específico de «La unión» con sus cinco parejas y los campos de su plantilla original. Verificados los tres niveles de dificultad y el rechazo de pruebas sin generador registrado.
- [x] Conectar «La unión» al editor de Studio para rellenar opciones y parejas revisables antes de guardar.
- [x] Añadir «La vuelta al cole» al registro y al editor con problema numérico, solución exacta, duración y puntuación originales. Verificados los tres niveles de dificultad.

- [x] Inventariar las mecánicas, esquemas, reglas y pantallas del repositorio. El seguimiento está en `noshe-trivia-studio/GENERADOR_IA.md`.
- [x] Añadir la sección de Studio con trabajos persistentes, cinco generadores verificables, recursos originales por código y biblioteca sorpresa.
- [x] Añadir recorrido autónomo con QR, voz local, subtítulos, respuestas desde móvil y puntuación verificada con Firebase Emulator.
- [x] Añadir respuesta corta documentada, adivinanzas y Top 10. Guardar fuentes y variantes, ocultarlas hasta la solución y respetar los temas y el historial de reutilización.
- [x] Incorporar La conexión oculta al generador y al modo autónomo. Validar una única agrupación con el banco de categorías y comprobar edición, reanudación, permisos y empates.
- [x] Añadir identificación visual por etapas con ilustraciones originales. Publicar una pista cada vez, recuperar la etapa tras una recarga y puntuar según la pista en que acertó el equipo.
- [x] Añadir Adivinar una imagen con seis fotos CC0 verificadas de Wikimedia Commons. Conservar su autoría y licencia hasta la revelación y respetar el historial de reutilización.
- [x] Añadir Adivinar con audio con cuatro grabaciones CC0. Entregar el MP3 únicamente durante su prueba y automatizar la reproducción en TV, con repetición y créditos al revelar.
- [x] Incorporar ¿Qué pasará? con dos vídeos CC0 y tiempos separados para fragmento y respuestas. Proteger el desenlace hasta la revelación.
- [ ] Ampliar el catálogo, las temáticas verificadas y el banco de recursos con licencia.
- [ ] Completar narraciones pregeneradas, mezcla de audio, modos asistido y de edición explícita, y verificación con dispositivos físicos.
- [x] Permitir que el propietario borre concursos generados desde Studio con confirmación. El borrado detiene la generación, cierra la partida abierta y elimina también partidas anteriores, equipos, respuestas y marcador. Verificados los permisos y el reintento en Firebase Emulator, y la cancelación, la confirmación y el cierre en Chrome.
- [ ] Preparar el primer concurso definitivo tras validar estas fases y recibir autorización expresa.

- [ ] «El orden de los factores»: preparar cinco videoclips de canciones con uso autorizado, título y año de lanzamiento comprobado para generación automática. El editor ya admite esos datos y el resumen los muestra.

## Próxima tarea recomendada

Continuar con GPT-6.2 Sol o Claude Opus 4.6 según NEXT_MODEL_TASKS. El siguiente hito externo requiere autorización y un entorno de ensayo accesible por HTTPS. Repetir la verificación en pantalla real y ampliar las variantes de participación y concurrencia por mecánica. Mantener la importación convencional, las partidas autónomas guardadas y la barrera de producción del Host sorpresa.

- [x] Permitir que la importación de «Alto el lápiz» conserve temáticas de varias palabras y valide el contenido sin exigir exactamente dos líneas.
- [x] Mantener los espacios finales temporales al editar la temática de «Alto el lápiz», para poder escribir varias palabras seguidas.

- [x] Mostrar en TV las ubicaciones de los equipos en las respuestas de GeoGuessr y a?adir la ubicaci?n real en la solución.

- [x] Mostrar en la solución de El precio justo la imagen y el precio de cada producto junto al total.

- [x] Configurar un l?mite opcional por turno en Tel?fono roto dibujado, mostrar el reloj y saltar intervenciones caducadas.

- [x] Yo a ti te conozco · tres imágenes independientes y nombre en la solución.

- [x] Corregir tildes y separadores del editor de siluetas.

- [x] Cinéfilos admite respuestas en blanco y Sin spoilers pregunta por la marca anunciada.
