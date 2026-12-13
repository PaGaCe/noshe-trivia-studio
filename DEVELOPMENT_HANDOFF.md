# ¡Noshe de Trivia! Studio — Traspaso de desarrollo

Actualizado el 13 de diciembre de 2026.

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
| Modo sorpresa y presentador virtual | Trabajo persistente, pausa y reanudación, avance por plazo, mando, QR, subtítulos y voz del navegador cuando hay una voz española local. Las pruebas de emulador cubren visibilidad por fase, medios, equipos y puntuación. Faltan narración pregenerada, mezcla de voz y música y comprobación en TV física. | `src/lib/contest-generator/jobs.ts`, `game.ts`, `catalog-compatibility.ts`, `src/app/api/autonomo/route.ts`, `src/app/autonomo/` |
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
