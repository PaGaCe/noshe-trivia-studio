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

## Laboratorio IA

Desde **Laboratorio IA** puedes generar borradores de preguntas indicando tema, mecánica, dificultad y cantidad. El resultado se muestra para revisión y no se guarda automáticamente en un concurso.

Authentication debe tener habilitados los proveedores **Google** y **Anonymous**. Para despliegues públicos, añade el dominio de Vercel en **Authentication → Settings → Authorized domains**.

## Prueba piloto: «Tu logo me suena»

1. En el editor de la prueba, abre **Contenido** y selecciona una imagen de la biblioteca para «Logo por descubrir» y otra para «Logo real (solución)». Escribe la marca en el campo **Solución**.
2. Guarda la prueba y crea una sesión desde Studio.
3. Abre `/host` con el código de sesión y `/tv` para la proyección. Los participantes entran desde `/join` y deben elegir un equipo.
4. En Host, activa «Tu logo me suena» y pulsa **Prueba**. Los móviles muestran el logo por descubrir y permiten enviar la respuesta del equipo.
5. Al recibir una respuesta de cada equipo, Host y TV pasan a **Respuestas**: se muestra la primera respuesta de cada equipo, en orden de envío, con una pausa animada entre respuestas. Después se revela automáticamente la imagen real y la solución.

Las respuestas quedan ocultas a los participantes hasta la fase de revelación. Tras modificar `firestore.rules`, publica las reglas en Firebase Console (**Firestore Database → Rules**) antes de probar la lectura en TV y móviles.

## Rutas disponibles

- `/`: Studio.
- `/join`: entrada de participantes mediante código o QR.
- `/host`: control del presentador.
- `/tv`: pantalla de proyección.
- `/media`: biblioteca de recursos multimedia del usuario.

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

La aplicación permite crear y editar concursos y pruebas, guardar la configuración en Firestore, abrir sesiones, generar QR, recibir participantes, activar pruebas, recibir respuestas y asignar puntos desde Host. La prueba simultánea con varios dispositivos y la auditoría final de producción siguen pendientes.
