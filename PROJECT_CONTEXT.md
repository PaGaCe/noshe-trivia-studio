# ¡Noshe de Trivia! Studio — Contexto del proyecto

## 1. Qué es el proyecto

¡Noshe de Trivia! Studio es una aplicación web para crear, organizar y presentar concursos de preguntas y pruebas en eventos presenciales. La idea es convertir los concursos que actualmente se preparan en Canva en experiencias interactivas con cuatro superficies sincronizadas:

1. **Studio**: editor y centro de control para preparar concursos y pruebas.
2. **Host / Presentador**: interfaz desde la que el presentador dirige el evento, controla fases y puntuaciones.
3. **TV / Proyección**: pantalla visual que se muestra al público.
4. **Player / Participante**: interfaz móvil para que cada participante o equipo responda y consulte los marcadores.

La aplicación debe poder utilizarse en un evento real, con varios móviles conectados a la vez y cambios sincronizados en tiempo real.

## 2. Principios del producto

- La aplicación debe ser flexible: no limitarse a reproducir las 30 pruebas del concurso original.
- Separar claramente la **mecánica** de una prueba de su **contenido**. Una mecánica puede reutilizarse con preguntas, imágenes, categorías o respuestas diferentes.
- El presentador conserva el control de la puntuación y puede asignar puntos manualmente.
- La participación móvil debe ser configurable en cada prueba: por equipos o individual, según la mecánica.
- También deben existir pruebas de participación oral, sin necesidad de que todo se responda desde el móvil.
- La experiencia debe ser entretenida, dinámica y visual, pero el editor debe seguir siendo cómodo y práctico.
- No presentar como funcional ninguna característica que todavía sea solo una maqueta o una idea.

## 3. Tipos de interfaz

### Studio
- Panel principal con concursos, biblioteca de pruebas, plantillas, laboratorio de IA y recursos multimedia.
- Crear, editar, duplicar, organizar y reutilizar concursos.
- Editor de concurso con apartados para pruebas, diseño, ambientación y participantes.
- Editor individual de cada prueba.
- Biblioteca de mecánicas y plantillas.
- Gestión de recursos multimedia.
- Configuración general.

### Host / Presentador
- Controlar el concurso en directo.
- Elegir la prueba y avanzar entre sus fases.
- Mostrar u ocultar marcadores.
- Consultar respuestas recibidas.
- Asignar o corregir puntos manualmente.
- Controlar sonidos, música, animaciones y transiciones.
- Poder manejar la sesión desde un ordenador o dispositivo compatible.

### TV / Proyección
- Mostrar la presentación visual de la prueba.
- Mostrar las fases de introducción, prueba y solución.
- Mostrar un marcador pequeño y permanente cuando corresponda.
- Permitir mostrar una clasificación completa bajo demanda.
- Permitir ocultar puntuaciones para crear suspense.
- Recibir los cambios del presentador en tiempo real.

### Player / Participante
- Acceso mediante QR o código de sesión.
- Introducir nombre y crear equipo o unirse a uno existente.
- Mostrar la prueba activa y los controles de respuesta que correspondan.
- Según la configuración de la prueba, responder individualmente o como equipo.
- Mostrar la puntuación del propio equipo y la clasificación de todos los equipos, actualizada en directo.
- No reproducir necesariamente música o efectos en los móviles: el audio puede reservarse a la pantalla principal.

## 4. Fases y estructura de las pruebas

Cada prueba debe poder tener, como mínimo, tres fases diferenciadas:

1. **Introducción**: presentación del nombre, explicación o ambientación.
2. **Prueba**: contenido y dinámica principal.
3. **Solución**: respuesta correcta, explicación o revelación.

Cada fase puede tener un diseño visual distinto. El presentador debe poder avanzar manualmente y, cuando se implemente, configurar secuencias automáticas o temporizadores.

La duración se configura por prueba y, cuando se indica, limita el tiempo disponible para responder y aparece como cuenta atrás en la TV. Si se deja vacía, la prueba no tiene límite de tiempo. Debe ser posible añadir instrucciones, contenido, respuestas y solución.

## 5. Participación y puntuación

- La modalidad de respuesta se configura por prueba.
- Modalidades previstas: por equipo, individual y participación oral/manual.
- La aplicación debe permitir combinar modalidades distintas dentro de un mismo concurso.
- El presentador controla manualmente la puntuación.
- Los participantes pueden consultar el marcador actualizado de su equipo y el de los demás equipos.
- La clasificación general puede mostrarse u ocultarse en la TV cuando el presentador lo decida.

## 6. Diseño e identidad visual

Dirección visual acordada:
- Verde oscuro como color principal.
- Crema y amarillo como colores de apoyo.
- Formas redondeadas, ilustraciones y personajes.
- Estética desenfadada, simpática y con personalidad; evitar una apariencia corporativa genérica.
- El Studio puede ser más elegante, limpio y funcional.
- La pantalla de TV puede ser más espectacular y expresiva.
- Las pantallas de participantes deben ser claras y legibles en móvil.

La pantalla principal del Studio se eligió como una solución **híbrida (opción C)**: combina una zona de bienvenida/acción principal con accesos y contenido útil del panel.

## 7. Animación, sonido y recursos multimedia

Se quiere que las pruebas sean dinámicas:
- Animaciones en la presentación y durante el desarrollo de una prueba.
- Transiciones entre fases.
- Efectos de sonido y música de fondo.
- Catálogo de efectos predefinidos y opciones de personalización avanzada.
- Posibilidad de sincronizar los efectos con la pantalla de TV.
- Controles de volumen y silencio.
- La música puede continuar entre fases si así se configura.
- El presentador puede controlar la reproducción manualmente y, en el futuro, mediante secuencias automáticas.
- Los archivos de audio deben ser aportados por el usuario o contar con licencia adecuada. No incorporar música comercial protegida sin autorización.
- Los recursos subidos por el usuario se almacenarán en Firebase Storage cuando esa parte esté implementada.

## 8. Laboratorio de IA

El laboratorio de IA es una parte importante del producto. Se quiere que ayude a:
- Proponer mecánicas nuevas de pruebas.
- Generar preguntas, pistas, categorías, respuestas y contenido para mecánicas existentes.
- Crear plantillas de pruebas.
- Revisar y verificar respuestas.
- Detectar posibles errores, ambigüedades o preguntas repetidas.
- Ayudar a adaptar contenido a distintos niveles o temáticas.

La IA debe distinguir entre crear una mecánica y generar contenido para una mecánica ya existente. La aplicación no debe quedar limitada a las pruebas originales.

Las llamadas a IA deben realizarse desde el servidor; nunca exponer claves privadas en el navegador.

## 9. Arquitectura técnica acordada

- **Framework**: Next.js con App Router.
- **Lenguaje**: TypeScript.
- **Estilos**: Tailwind CSS.
- **Base de datos y sincronización**: Firebase Cloud Firestore.
- **Autenticación**: Firebase Authentication.
- **Archivos multimedia**: Firebase Storage.
- **Seguridad**: Firebase Security Rules.
- **Despliegue**: Vercel.
- **Control de versiones**: Git y GitHub.
- **Iconos**: lucide-react.
- **Animaciones**: Framer Motion y/o CSS.
- **Audio**: Web Audio API y recursos de audio autorizados.
- **IA**: integración desde rutas/funciones del servidor.

No asumir que Firebase, Vercel, GitHub o la integración de IA ya están configurados solo porque se haya acordado utilizarlos.

## 10. Rutas previstas

Estas rutas son una propuesta de organización, no necesariamente están creadas todavía:

- `/studio`
- `/studio/laboratorio`
- `/host`
- `/tv`
- `/join`
- `/player`

Mantener separadas las responsabilidades de Studio, presentador, proyección y participante, aunque compartan datos y estado en tiempo real.

## 11. Material original y ejemplos de pruebas

El usuario aportó un PDF de un concurso original de 134 páginas que contiene 30 pruebas. Se han identificado, entre otras, estas mecánicas y títulos:

- **Tu logo me suena**: identificar logos o marcas.
- **Tiene los ojos de la madre**: identificar a una persona a partir de una foto de su infancia.
- **Adivina la película**: películas representadas mediante emojis.
- **Reacción en cadena**: encontrar una palabra que conecte dos conceptos. Ejemplo: «Pescaíto → ¿? → Dormido», solución «Frito».
- **El orden de los factores**: ordenar videojuegos por año de lanzamiento. Ejemplos: Pokémon Esmeralda (2004), Animal Crossing: Wild World (2005), Call of Duty 4: Modern Warfare (2007), GTA V (2013), Fortnite (2017).
- **Pregúntale al guía**: identificar un barrio de Sevilla a partir de pistas sobre distritos o barrios.
- **Alto el lápiz**: juego de palabras por categorías y letra.
- **El precio justo**: estimar el precio de un producto.
- **La palabreja**: anagramas.
- **Pasito a pasito**: identificar un personaje mediante pistas progresivas. En un ejemplo, la solución era María del Monte.
- **Leementes**: juego de eliminación con preguntas sobre países.
- **La lista**: nombrar elementos de una categoría dentro de un tiempo limitado.
- También aparecen títulos como Fake News, Efecto Mandela, Mil ojos quiero, La peruanada, Among Us, Cinéfilos, La vuelta al cole y Al pie de la letra.

Estos ejemplos sirven como referencia inicial. No deben tratarse como una lista cerrada ni como una especificación completa de todas las pruebas. Si se necesita reproducir fielmente el contenido del PDF, consultar el documento original.

## 12. Estado histórico al crear este documento

El estado de esta sección corresponde al arranque del proyecto. Consulta DEVELOPMENT_HANDOFF.md para el estado actual y TASKS.md para las tareas y comprobaciones.

El usuario trabaja en Windows y utiliza Visual Studio Code.

Entorno conocido:
- Node.js: `v24.18.0`.
- npm: `11.16.0`.
- Carpeta de trabajo: `C:\\PABLO\\APPS\\Noshe Trivia Studio`.
- Carpeta del proyecto Next.js: `C:\\PABLO\\APPS\\Noshe Trivia Studio\\noshe-trivia-studio`.
- Proyecto creado con Next.js, TypeScript, Tailwind, ESLint, App Router, `src` y alias `@/*`.
- El repositorio Git se inicializó.
- `lucide-react` está instalado.
- La aplicación arranca con `npm run dev` y se ha confirmado que se ve en `http://localhost:3000`.

Estado de Firebase:
- No consta que el proyecto Firebase esté creado ni conectado.
- No consta que Firestore, Authentication, Storage o las reglas estén implementados.

Estado de la aplicación:
- La pantalla principal del Studio está maquetada en `src/app/page.tsx`.
- Incluye navegación lateral con Inicio, Mis concursos, Biblioteca de pruebas, Laboratorio IA, Plantillas, Recursos multimedia y Configuración.
- Incluye un panel de inicio, CTA para crear concurso y ejemplos de concursos.
- Hay un modal para crear concurso. La creación añade el concurso al estado local de React; no equivale todavía a persistencia en Firebase.
- Hay un editor de concurso con pestañas Pruebas, Diseño, Ambientación y Participantes.
- La lista inicial incluye cinco pruebas: Tu logo me suena, Tiene los ojos de la madre, Adivina la película, Reacción en cadena y El orden de los factores.
- Se pueden añadir, eliminar y reordenar pruebas en el estado local.
- El botón Editar de una prueba selecciona la prueba y cambia la sección activa a `Editor de prueba`.
- Hay estados React preparados para editar nombre, tipo, descripción, duración, contenido y solución.
- La función `saveTest()` conocida solo guarda nombre y tipo en el array de pruebas; descripción, duración, contenido y solución todavía no se guardan correctamente.
- La pantalla completa del editor individual de prueba estaba pendiente de insertar. El usuario tuvo problemas pegando un bloque grande de código, así que evitar pedirle que pegue grandes bloques manualmente.
- El usuario confirmó que la web seguía funcionando y que podía acceder al editor del concurso con las cinco pruebas.

## 13. Forma de trabajar con el usuario

- El usuario es principiante/intermedio en el desarrollo de esta aplicación y agradece instrucciones concretas, secuenciales y verificables.
- Trabajar paso a paso: indicar qué archivo abrir, qué acción realizar y cómo comprobar el resultado.
- Evitar soltar grandes bloques de código para que el usuario los copie manualmente, especialmente si Codex puede modificar el archivo directamente.
- Antes de modificar, inspeccionar los archivos reales del proyecto. No asumir que el código sigue exactamente igual que en una conversación anterior.
- Hacer cambios pequeños, coherentes y comprobables.
- Explicar brevemente qué se ha cambiado y cómo probarlo.
- No reemplazar funcionalidades existentes sin explicar el motivo.
- Si hay varias opciones técnicas, recomendar una y explicar solo las alternativas relevantes.
- Mantener la interfaz y los textos en español salvo que el usuario solicite otro idioma.
