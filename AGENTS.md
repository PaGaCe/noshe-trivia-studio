# Instrucciones compartidas para agentes — ¡Noshe de Trivia! Studio

Studio prepara concursos multimedia presenciales con identidad de programa de televisión. Presentador dirige la sesión y la puntuación manual, TV proyecta y `/join` permite participar desde el móvil. El modo autónomo usa su propio motor, mando, marcador y voz local. Mantén las reglas, nombres y contenido original de cada mecánica.

## Arquitectura y estructura

- Next.js App Router, TypeScript, Tailwind CSS y alias `@/*`. Los iconos son de `lucide-react`, el QR de `qrcode.react` y las animaciones usan CSS y JavaScript.
- `src/app/` contiene Studio, Presentador (`/host`), TV, móvil (`/join`), multimedia, modo autónomo y API. `src/components/studio/` contiene las vistas y el tipo `Test`. `src/lib/` contiene los esquemas, la proyección por fase y las reglas compartidas de mecánicas.
- Firebase Auth separa cuentas de Studio y participantes anónimos. Firestore persiste concursos y sincroniza sesiones. Storage aloja medios. La inicialización cliente está en `src/lib/firebase.ts`. El acceso Admin del servidor está en `src/lib/contest-generator/firebase-server.ts`. Mantén las reglas en `firestore.rules` y `storage.rules`.
- El catálogo de Studio está en `src/components/studio/data.ts`. ChatGPT prepara los concursos y sus recursos utilizando el acceso disponible. El modo autónomo conserva las partidas guardadas en `Round` y publica únicamente los datos permitidos de la fase activa. No publiques soluciones ni contenidos futuros del modo sorpresa en clientes, logs o documentación.
- Ejecuta los comandos desde este checkout. Las validaciones automatizadas están en `tests/`. Vercel despliega desde `main`.

## Continuidad

Lee [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), [TASKS.md](TASKS.md) y [DEVELOPMENT_HANDOFF.md](DEVELOPMENT_HANDOFF.md) antes de un cambio relevante. Actualiza el traspaso después de cada bloque con estado, decisiones, comprobaciones y archivos para retomar. Mantén el estado detallado en TASKS.md y registra en el traspaso cualquier validación pendiente. Conserva el bloque que genera Next.js al final de este archivo.

Usa Firebase Emulator con el proyecto ficticio para las pruebas. No reactives la creación automática de concursos en código. El Laboratorio IA es un flujo independiente. No habilites facturación ni prepares el concurso definitivo sin autorización.

## Antes de empezar
1. Lee `PROJECT_CONTEXT.md` y `TASKS.md` antes de realizar cambios relevantes.
2. Inspecciona los archivos actuales. La documentación describe el estado conocido, pero el código del repositorio es la fuente de verdad sobre lo que existe ahora.
3. No asumas que una funcionalidad está implementada solo porque aparezca en la visión del producto.
4. Si el usuario pide continuar una tarea anterior, revisa el estado actual del código y los cambios recientes antes de actuar.

## Cómo trabajar
- El usuario necesita ayuda guiada y paso a paso. Explica las acciones con claridad y evita jerga innecesaria.
- Prioriza cambios pequeños y completos frente a reescrituras grandes.
- Si puedes editar los archivos directamente, hazlo en lugar de pedir al usuario que copie bloques extensos.
- Antes de modificar un archivo grande, entiende su estructura y reutiliza los componentes, estilos y estados existentes.
- No borres ni sustituyas código funcional sin una razón clara.
- No cambies la identidad visual acordada ni conviertas el producto en una plantilla corporativa genérica.
- Mantén los textos visibles de la aplicación en español.
- No añadas dependencias sin necesidad. Si una dependencia es necesaria, explica para qué sirve.
- No inventes datos, resultados, integraciones o estados de éxito.

## Reglas técnicas
- Mantén Next.js App Router, TypeScript, Tailwind CSS y el alias `@/*`.
- Usa componentes y tipos claros; evita `any` salvo que exista una justificación concreta.
- Usa `lucide-react` para iconos cuando encaje con el diseño existente.
- Mantén las claves y secretos en el servidor o en variables de entorno apropiadas. Nunca expongas claves privadas en componentes cliente.
- Cuando se integre Firebase, centraliza la inicialización y separa el acceso a datos de la presentación.
- Diseña las reglas de seguridad de Firebase pensando en sesiones, presentadores, participantes y equipos; no confíes en que ocultar controles en la interfaz sea suficiente.
- La sincronización en tiempo real debe tener una fuente de verdad clara.
- No afirmes que hay persistencia, QR funcional, audio sincronizado, IA conectada o comunicación en tiempo real hasta que se haya implementado y probado.

## Producto: decisiones que deben respetarse
- La participación móvil se configura por prueba: individual o por equipo, según la mecánica.
- También se contempla participación oral/manual.
- La puntuación la controla manualmente el presentador.
- Los móviles muestran el marcador actualizado del equipo propio y de los demás equipos.
- La TV puede mostrar un marcador compacto, una clasificación completa bajo demanda u ocultar puntuaciones.
- Cada prueba contempla fases de introducción, prueba y solución, con posibilidad de diseños distintos.
- Se quiere una experiencia audiovisual con animaciones, música y efectos, pero el audio de los móviles no es obligatorio.
- Los recursos de audio deben ser propios o estar licenciados.
- Separar mecánicas de contenido: no limitar la plataforma a las 30 pruebas originales.
- El Laboratorio IA debe poder crear mecánicas, generar contenido para mecánicas existentes, crear plantillas y revisar respuestas.
- Studio debe ser práctico; TV puede ser más espectacular.
- Estética acordada: verde oscuro, crema, amarillo, formas redondeadas, ilustraciones y personalidad desenfadada.

## Forma de ejecutar cada tarea
1. Resume brevemente qué vas a cambiar.
2. Inspecciona los archivos relevantes.
3. Implementa el cambio completo, evitando dejar botones que aparenten funcionar sin acción real.
4. Ejecuta las comprobaciones apropiadas (`npm run lint`, `npm run build` o pruebas disponibles).
5. Si algo falla por una causa previa o ajena al cambio, identifícalo claramente.
6. Actualiza `TASKS.md` cuando una tarea se complete o cambie de estado.
7. Si la tarea se ha completado y las comprobaciones pasan, haz commit y push a `main` para desplegar en Vercel. El usuario ha autorizado expresamente este flujo.
8. Al terminar, indica:
   - archivos modificados;
   - qué hace ahora;
   - cómo probarlo;
   - qué queda pendiente.

## Límites
- No rehagas toda la aplicación para resolver un detalle.
- No migres a otro framework o backend sin autorización.
- No conectes servicios de pago ni despliegues cambios públicos sin autorización expresa.
- No inventes credenciales ni escribas secretos en el repositorio.
- Si falta información que impide una decisión importante, pregunta una sola cosa concreta antes de continuar.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
