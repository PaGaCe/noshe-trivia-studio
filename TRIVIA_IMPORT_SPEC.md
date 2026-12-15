# Especificación de importación v1

## Contrato vigente · 14 de diciembre de 2026

El [contrato HTTP de Studio](TRIVIA_INTEGRATION_HANDOFF.md#contrato-de-la-api-v1) y [la integración MCP y OAuth](TRIVIA_MCP_INTEGRATION.md) prevalecen sobre los apartados históricos de propuesta. La API existe en el código y se ha probado en emuladores. No se ha desplegado el servidor MCP ni conectado desde una conversación real.

- Descubrir las diez herramientas con `tools/list` en `/mcp`. Consultar `studio_catalog`, `studio_schema` y `studio_guide` para las plantillas, los campos y las directrices. OAuth usa el recurso exacto del servidor, cliente preconfigurado y PKCE. No introducir tokens Firebase en una conversación.
- Reservar con `studio_reserve({requestId})`. El propietario, el agente y los identificadores persistentes se resuelven en el servidor. Incorporar cada archivo autorizado con `studio_file({id,file})` desde un host permitido o mediante `POST /mcp/media?id=…` con un cliente binario OAuth. No entregar enlaces de Storage ni archivos en base64 al modelo.
- Guardar mediante `studio_save({id,manifest})`. El objeto raíz del manifiesto contiene exclusivamente `schemaVersion:1`, contest, pilot y tests. Usar contest.surprise desde la primera escritura. Los IDs de archivo se asocian en tests[i].assets. Solo se habilita sorpresa en QA local aislada. El cliente puede mostrar los argumentos de las herramientas incluso si el servidor responde con un estado neutro.
- `studio_history({id})` exige el permiso de historial, un borrador propio válido y cuota. Solo confirma la ejecución. El informe de coincidencias queda reservado al servidor y no determina el estado del concurso. `studio_validate({id})` devuelve revisión y problemas técnicos. Corregir y repetir ambas comprobaciones al editar.
- `studio_confirm({id,revision,editorialChecked:true,evidence})` exige revisión y evidencias reales. Revalida bytes, propiedad y contenido antes de guardar. La transacción incluye concurso, pruebas, asociaciones, historial y recibo. Consultar `studio_status({id})` tras un fallo. El estado imported con ready falso no certifica que el concurso haya sido probado en dispositivos.
- La API habitual conserva Firebase Auth y la consulta de agentes confidenciales. No intercambiar tokens entre canales. La gestión del consentimiento del propietario está en `/oauth/authorize`.

## Antecedentes de diseño

## 1. Cambios de reglas a verificar e implementar
| Prueba | Requisito deseado | Acción |
|---|---|---|
| Top 10 | 90 s, 3 completos/2 mejor si nadie completa | Revisar temporizador, cálculo y visibilidad privada de aciertos |
| El código secreto | 120 s, 2 por completo, sin parcial | Revisar duración y puntos; preservar ceros; confirmar si solo primero antes de cambiarlo |
| Pasito a pasito | exactamente 4 pistas, 4/3/2/1, termina tras ronda con acierto | Validar generación y comportamiento de todos los equipos |
| ¿Cómo decIA? | 40 s, una reproducción, 2 puntos | Configurar y probar |
| La palabreja | mínimo 9 letras, 120 s, 2/1 | Validar multiconjunto de letras y fallback |
| Adivina adivinanza | visual, 2 puntos | Exigir imagen en generación, no eliminar soporte legado |
| La unión | 5 parejas, sin tiempo, 1 solo completo | Validar y probar |
| GEOGUESSR | sin tiempo, Sevilla capital | Configuración y validación de contenido |
| Uno arriba uno abajo | exacto 3, ±1 2 | Revisar cálculo |
| El precio justo | 3–5 elementos, sin tiempo, 2 al ganador sin superar | Validar cantidad y puntuación, cero si todos superan |
| Fake news | imágenes solo en resolución, 1 | Comprobar soporte de imágenes por fase |
| Among us | imágenes preferidas, 1 | Comprobar opciones visuales |
| La vuelta al cole | 240 s, 3 | Configurar y probar |
| A lo Picasso | 60 s, 1 | Configurar y probar |
| Cine para sordos | 90 s, 1 | Revisar temporizador por turno |
| Tabú | 6 prohibidas, 60 s, 1 | Validación de generación y turno |
| La subasta | pujas sin tiempo, reto 30 s, +2/−2 | Revisar turnos, retirada y puntuación negativa |
| La patata caliente | aleatorio oculto 60–120 s aprox., solo −1 al perdedor | Cambiar cálculo si necesario, temporizador autoritativo y validación host |
| La conexión oculta | 12 elementos, 3 grupos de 4, 120 s, 2 solo completo | Adaptar editor, validación, TV, móvil, host y cálculo; preservar concursos 16/4 legados |
| Al pie de la letra | segundo audio canción completa | Adaptar semántica y UI de resolución, compatibilidad con campos karaoke existentes |
| Cinéfilos | películas o series | Revisar etiquetas y validación |
| Publicidad encubierta | solución textual o anuncio completo | Verificar soporte de segundo vídeo si necesario |
| Batidora musical | título combinado y mezcla 30–60 s | Validar contenido y respuesta, sin inventar mecanismo de separación |
| La lista | todos los empatados en máximo válido ganan | Revisar cálculo |

Revisar también las restantes fichas creativas. No asumir que valores de ejemplos JSON son reglas fijas. Diferenciar ajustes de configuración de cambios de lógica. Mantener pruebas de regresión para concursos antiguos. Empates y detalles no confirmados: ver directrices creativas.

## 2. Contrato lógico propuesto
Un manifiesto privado versionado, no directamente el modelo Firebase. Campos propuestos: schemaVersion, requestId (idempotencia), contest (título neutro, idioma, duración objetivo, modo sorpresa, número de equipos o plantilla adaptable), pilot, tests ordenados, assets, privateEvidence. Cada test contiene id temporal, libraryId, mechanicId, mechanicTitle, campos Studio del catálogo, referencias a recursos por fase y reglas/configuración. Mantener content y solution como cadenas en la conversión a Studio, serializar JSON interno una sola vez; duration en minutos como cadena, editor en segundos; 0 sin temporizador. No inventar campos de persistencia sin revisar código. Piloto separada del catálogo. Los identificadores definitivos, propietario y timestamps los asigna servidor.

## 3. Operaciones propuestas
- Crear borrador privado con identidad autenticada y requestId; devolver id opaco.
- Reservar/subir recursos mediante autorización de alcance limitado, comprobar tamaño, MIME, hash y propiedad.
- Validar manifiesto y recursos sin publicar; devolver códigos de error no reveladores.
- Confirmar importación atómica o recuperable; evitar duplicados en reintentos. Si falla, conservar borrador no jugable y limpiar huérfanos según política.
- Consultar estado y readiness; publicar solo tras validación y autorización del propietario.
- Historial privado de contenido usado: identificadores normalizados de preguntas, canciones, obras, marcas, combinaciones, hashes de medios y fechas. Buscar duplicados exactos y similares; distinguir contenido preparado de jugado. Si historial inaccesible, indicar limitación.

Codex debe elegir endpoints o acciones concretas tras inspección. Exponer una integración autenticada apta para ChatGPT/Work si disponible, con permisos mínimos, sin credenciales en prompts ni repositorio. No asumir que un plugin Suno concede acceso a Firebase.

## 4. Seguridad y modo sorpresa con Host manual

Mantener la autenticación y autorización en servidor, las reglas de Firebase y Storage, los límites de entrada y descarga y la auditoría sin secretos. Conservar el conversor, la persistencia transaccional y el acceso multimedia protegido. Para sorpresa, separar el resumen que puede leer el propietario en Studio del contenido completo y de las asociaciones multimedia privadas. Las reglas deniegan el acceso directo al contenido privado incluso al propietario. La edición, vista previa, clonación y exportación respetan esa separación.

El propietario dirige la partida desde el Presentador habitual y puede participar desde el móvil. El Host controla las fases y confirma la puntuación. El servidor autoriza cada transición a partir de la sesión, la fase, la revisión y el rol. Reutiliza la proyección de la prueba activa y ejecuta las comparaciones de respuesta necesarias para conservar reglas como las de Top 10 o Pasito a pasito. Se mantienen TV, móviles, marcador, temporizadores y turnos. El modo autónomo existente sigue disponible para sus propios concursos.

| Fase | Contenido autorizado |
|---|---|
| Espera e introducción | Resumen neutro, reglas generales y estado. Aplicar también a la piloto. |
| Prueba | Enunciado y recursos habilitados en la etapa actual, más datos del turno para su destinatario. Soluciones, pistas futuras y respuestas ajenas permanecen privadas. |
| Respuestas | Respuestas de la prueba o turno cerrado y resultados parciales previstos por la mecánica. La solución íntegra queda privada hasta su revelación. |
| Solución | Solución y medios de la prueba actual tras la revelación explícita. |
| Avance o cierre | Estado actualizado y marcador. El servidor deja de entregar los recursos de la etapa anterior. |

Autorizar cada descarga desde el servidor a partir de la sesión y la etapa vigentes. Usar referencias opacas y nombres neutros. Evitar que los privilegios de control aparezcan en la vista de participación del propietario. Mantener el bloqueo de confirmación hasta comprobar la ausencia de spoilers en documentos de Firestore, respuestas HTTP, Studio, listas, miniaturas y archivos. Los ensayos deben usar tanto la interfaz como lecturas y descargas directas de referencias conocidas antes y después de cada transición. Cubrir la piloto, las 37 mecánicas, roles especiales, pistas progresivas, recargas y acciones simultáneas.

### Historial implementado

La importación registra huellas normalizadas de preguntas, estructuras, respuestas relevantes, entidades y bytes originales en la misma transacción que confirma el concurso. Se conserva el registro tras borrar el concurso. Una coincidencia es orientativa. Solo el agente delegado y vinculado al borrador candidato puede consultar su informe. Las respuestas nombran códigos y posiciones del candidato. La API admite alias e identificadores editoriales opcionales para reconocer variantes o recodificaciones. Consultar [contrato, permiso y reconstrucción](TRIVIA_INTEGRATION_HANDOFF.md#historial-privado-de-contenido).

## 5. Validación y aceptación
- Validación de esquema, libraryId y correspondencia con mecánica oficial; cantidad y tipos de elementos, respuestas, tiempos, puntos y modalidad.
- 30 pruebas por defecto más piloto (convención propuesta), duración estimada 90–120 min, distribución de dificultad orientativa 25/50/25.
- Comprobar todos los recursos reales y autorizados, tamaño <50 MiB, reproducción y fase; rechazar placeholders.
- Verificar fuentes, respuestas, ausencia de ambigüedad, historial y nombres neutros; validación editorial separada de validación técnica.
- Tests unitarios de puntuación y límites, integración de importación, reintentos y rollback, pruebas end-to-end con host/TV/móviles, permisos negativos y ausencia de spoilers en red/estado del cliente.
- Probar piloto y concurso de demostración no sorpresa antes de uno real; no usar ejemplos ficticios como recursos definitivos.
- Estado listo solo si importación confirmada, recursos validados y flujo jugable. Si hay bloqueo, devolver estado parcial y códigos técnicos.

## 6. Prompt de implementación para Codex
Lee los cinco archivos TRIVIA_*.md. Inspecciona el código actual y contrasta el catálogo con las directrices creativas, que son las reglas deseadas. Identifica cambios configurables y cambios de lógica, y aplica las correcciones con compatibilidad hacia atrás y tests. Implementa un importador autenticado y seguro con borradores, validación, recursos por fase, idempotencia, historial y modo sorpresa según esta especificación. No inventes mecánicas ni cambies el diseño sin necesidad. No expongas credenciales ni soluciones. Si una regla no está confirmada, conserva el comportamiento compatible o pregunta. No des por integrados Suno, edición multimedia ni Street View sin pruebas reales. Documenta el contrato efectivo, instrucciones de conexión para ChatGPT, configuración necesaria, pruebas ejecutadas y bloqueos. Actualiza el catálogo técnico tras verificar el código. Trabaja por fases y deja cada fase comprobada antes de pasar a la siguiente; no despliegues ni modifiques datos de producción sin autorización.
