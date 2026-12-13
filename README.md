# ¡Noshe de Trivia! Studio

Studio para crear, preparar y presentar concursos de trivia en eventos presenciales.

## Desarrollo local

Requisitos: Node.js y npm.

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Para probarlo desde otro dispositivo de la misma red:

```bash
npm run dev -- --hostname 0.0.0.0
```

Después abre desde el móvil la IP del ordenador, por ejemplo `http://192.168.1.20:3000`.

## Variables de entorno

Copia `.env.example` como `.env.local` y completa la configuración de la aplicación web de Firebase. `.env.local` está excluido de Git.

El Laboratorio IA usa una ruta de servidor y necesita `OPENAI_API_KEY`. Añádela solo como variable privada en `.env.local` y en Vercel; no uses `NEXT_PUBLIC_OPENAI_API_KEY`. Puedes cambiar el modelo con `OPENAI_MODEL`.

## Firebase

El proyecto utiliza Google Authentication para el Studio, Authentication anónima para participantes y pantallas, Cloud Firestore para los datos y Firebase Storage para futuros recursos multimedia.

Después de cambiar `firestore.rules`, publícalas desde Firebase Console en **Firestore Database → Rules**.

Después de cambiar `storage.rules`, publícalas en **Storage → Rules**. La biblioteca limita cada archivo a 50 MB y solo permite imágenes, audios y vídeos del usuario autenticado.

## Concursos autónomos guardados

La sección «Concursos autónomos guardados» permite abrir o borrar concursos autónomos creados previamente. Los concursos nuevos se preparan en Studio. ChatGPT puede ayudar a preparar sus contenidos y recursos mediante las herramientas disponibles en cada sesión.

## Laboratorio IA

Desde **Laboratorio IA** puedes generar borradores de preguntas indicando tema, mecánica, dificultad y cantidad. El resultado se muestra para revisión y no se guarda automáticamente en un concurso.

Authentication debe tener habilitados los proveedores **Google** y **Anonymous**. Para despliegues públicos, añade el dominio de Vercel en **Authentication → Settings → Authorized domains**.

Al entrar desde `/join`, cada participante debe crear un equipo o unirse a uno existente. Quien creó el equipo elige, antes de empezar, qué integrante será su anfitrión. Solo esa persona puede enviar las respuestas del equipo desde el móvil. Las reglas de Firestore también validan la elección y el envío.

Antes de las pruebas del concurso, Host ofrece una pregunta piloto de cuatro opciones (A–D), con respuesta correcta B. Cada equipo la responde desde el móvil de su anfitrión; se revelan las respuestas y la correcta, sin asignar puntos. Host no permite empezar la piloto hasta que cada equipo tenga un anfitrión.

## Biblioteca de pruebas

En **Biblioteca de pruebas** puedes añadir mecánicas al concurso seleccionado sin salir de esa vista. Las pruebas que ya están incluidas aparecen marcadas como **Ya añadida** y no se pueden duplicar desde el catálogo. También puedes abrir **Añadir desde biblioteca** dentro de **Editor de concurso → Pruebas** para explorar y añadir mecánicas sin abandonar el editor.

Cada prueba tiene un valor de puntos configurable en **Editor de prueba → General**. Se muestra en la lista de pruebas del concurso y junto a la prueba activa en Host, TV y la pantalla del participante. Host conserva la asignación manual y añade el valor configurado entre las opciones rápidas para puntuar respuestas.

## Mecánicas de identificación por imagen

«Tu logo me suena» y «Tiene los ojos de la madre» usan el mismo flujo: una imagen por descubrir, una pregunta editable, respuestas por equipo y una imagen de solución.

1. En el editor, abre **Contenido**. Escribe la frase que verán los equipos; por ejemplo, «¿Qué marca es?» o «¿Quién es esta persona?».
2. Selecciona la imagen por descubrir y la imagen de solución desde la biblioteca. Escribe la respuesta correcta en **Solución**.
3. Guarda la prueba y crea una sesión desde Studio.
4. Abre Host y TV desde los botones del editor de concurso; se conectarán automáticamente a la sesión. Los participantes entran desde `/join` y deben elegir un equipo.
5. Activa la prueba y pulsa **Prueba**. Al recibir una respuesta de cada equipo, Host y TV pasan a **Respuestas**: aparece la primera respuesta de cada equipo en orden de envío, con una pausa animada. Después se revelan la imagen y la solución correspondientes.

Las respuestas quedan ocultas a los participantes hasta la fase de revelación. Tras modificar `firestore.rules`, publica las reglas en Firebase Console (**Firestore Database → Rules**) antes de probar la lectura en TV y móviles.

Al abrir una sesión desde el editor del concurso, los enlaces **Abrir Host** y **Abrir TV** conectan directamente a esa sesión; no hace falta volver a introducir el código.

Desde Host puedes alternar **Mostrar QR en TV / Ocultar QR en TV** en cualquier momento. TV presenta u oculta una pantalla con el QR de acceso y el código, superpuesta a la fase actual; así los participantes pueden incorporarse durante el concurso.

Mientras la sesión espera, TV muestra el nombre del concurso junto a las tres ilustraciones del proyecto, sobre un fondo de cuadrícula en tonos crema, verde y amarillo.
Desde Host se puede mostrar una pantalla de bienvenida antes de activar la primera prueba; al activar una prueba, TV pasa automáticamente a su introducción.
Las fases de TV sin contenido configurado ya no muestran un mensaje de relleno.

Las reglas de Firestore permiten incorporarse durante una sesión en directo solo cuando **Permitir incorporaciones tardías** esté activado, y respetan también la opción **Permitir crear equipos nuevos**. Publica los cambios de `firestore.rules` en Firebase Console (**Firestore Database → Rules**) para habilitar este comportamiento.

«Adivina la película» usa emoticonos como contenido de la prueba. En el editor puedes escribir el título como solución y elegir una portada en **Portada de la película (solución)**; la portada y el título solo aparecen durante la fase de solución.

«Reacción en cadena» permite configurar una palabra al inicio y otra al final. Los equipos responden con una sola palabra; durante la prueba ven las dos palabras separadas por «¿?», y en la solución aparecen las tres conectadas. En TV y en la vista móvil, el título de cada fase entra con una animación breve y una ambientación gráfica adaptada a la mecánica.

## «¿Cómo decIA?»

Esta mecánica está disponible en la Biblioteca de pruebas. En el editor, selecciona un archivo de audio que ya hayas subido a la Biblioteca multimedia y escribe el título correcto como solución. Durante la prueba, la TV intenta iniciar el audio automáticamente y conserva los controles por si el navegador requiere iniciar la reproducción manualmente. El móvil no reproduce el audio: sirve para escribir y enviar el título de la canción. La participación por equipos, individual u oral/manual se configura como en las demás pruebas; el presentador asigna los puntos.

## «El orden de los factores»

En el editor de esta prueba, selecciona cinco vídeos cortos de la Biblioteca multimedia, uno para cada letra A–E, y añade el año correspondiente si quieres que aparezca en la solución. Escribe la combinación correcta en **Solución** (por ejemplo, `C-A-E-B-D`).

Al pasar a **Prueba**, TV reproduce cada clip por separado, en grande y con sonido durante unos 20 segundos, en orden A–E. Al acabar, muestra los cinco clips juntos como recordatorio y entonces habilita el envío del orden en los móviles. Cada equipo usa `/join` para ordenar las letras de más antiguo a más nuevo; puede arrastrarlas (cada letra tiene un color propio) o usar los botones de flecha. El móvil muestra solo los controles de respuesta, no los vídeos ni la solución. En Host, avanza a **Respuestas** para mostrar las combinaciones enviadas en TV. Al pasar a **Solución**, se revela el orden correcto y los años configurados. La participación está configurada por equipos y Host no permite activar esta prueba si falta un vídeo o la secuencia correcta no contiene A–E una sola vez.

La biblioteca multimedia limpia los avisos anteriores al iniciar una acción y da prioridad a los errores; por ejemplo, un archivo demasiado grande ya no puede mostrar un mensaje de subida correcta obsoleto.

## Rutas disponibles

- `/`: Studio.
- `/join`: entrada de participantes mediante código o QR; al comenzar, cambia a la prueba activa a pantalla completa.
- `/host`: control del presentador.
- `/tv`: pantalla de proyección.
- `/media`: biblioteca de recursos multimedia del usuario.
- `/autonomo`: TV, mando y acceso de participantes para concursos generados.

## Comprobaciones

```bash
npm run lint
npm exec -- tsc --noEmit
npm run build
```

## Despliegue en Vercel

Añade en el entorno **Production** las variables de `.env.local` y despliega:

```bash
vercel --prod
```

No subas `.env.local`, credenciales privadas ni cuentas de servicio al repositorio.

## Estado actual

La aplicación permite crear y editar concursos y pruebas, guardar la configuración en Firestore, abrir sesiones, generar QR, recibir participantes, activar pruebas, recibir respuestas y asignar puntos desde Presentador. Consulta [DEVELOPMENT_HANDOFF.md](DEVELOPMENT_HANDOFF.md) para el estado y las comprobaciones más recientes.
