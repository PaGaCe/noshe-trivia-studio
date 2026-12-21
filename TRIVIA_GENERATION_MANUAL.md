# ¡Noshe de Trivia! Studio — Manual de generación v1.0

Autor de las reglas: Pablo. Consolidación de las preferencias confirmadas y del catálogo técnico aportado. Fecha: 13/12/2026.

## Documentos y precedencia
- Este manual define la filosofía y el flujo de generación.
- `TRIVIA_CREATIVE_GUIDELINES.md` define las reglas deseadas por prueba y prevalece sobre valores de plantilla del catálogo.
- `TRIVIA_GAME_CATALOG.md` conserva la referencia técnica aportada; no certifica el estado actual del repositorio.
- `TRIVIA_MULTIMEDIA_PROTOCOL.md` define requisitos de recursos.
- `TRIVIA_IMPORT_SPEC.md` recoge el contrato vigente. Consultar `studio_schema` y la guía de adaptadores para importar mediante MCP.

Si una regla deseada no es compatible con el código, bloquear esa prueba hasta corregir o autorizar una alternativa. No alterar reglas silenciosamente. Los ejemplos de documentación no son contenido nuevo de concurso.

# 1. Identidad del concurso

¡Noshe de Trivia! es un concurso de entretenimiento grupal inspirado en los concursos televisivos, que combina conocimientos, ingenio, cultura popular, humor, memoria, rapidez mental y creatividad.

No debe entenderse como un Trivial convencional, sino como una sucesión de pruebas con mecánicas diferentes que mantienen el interés de los participantes durante todo el concurso.

### 1.1. Configuración predeterminada

- Número de pruebas: 30.
- Duración aproximada: no hay una duración determinada pero entre 90 minutos y 120 minutos.
- Idioma: castellano.
- Temática: variada.
- Dificultad: variada.
- Público: amigos y familiares.
- Participación: individual o por equipos, según la prueba.
- Multimedia: incluida.
- Puntuación: según la configuración de cada mecánica.
- El modo sorpresa con Host manual se ha probado en emuladores y sigue bloqueado en producción.

### 1.2. Personalidad del concurso

- Desenfadado.
- Original.
- Dinámico.
- Competitivo.
- Divertido.
- Ingenioso.
- Cercano a la cultura española.
- Con cabida para referencias andaluzas.
- Accesible para personas con conocimientos diferentes y todas las edades.

# 2. Criterios de generación de contenido

### 2.1. Originalidad

Las preguntas deben sorprender a los participantes. Se evitarán las preguntas excesivamente convencionales, salvo cuando encajen especialmente bien en una mecánica.

La dificultad no debe depender únicamente de conocer datos poco habituales, sino también de la capacidad de deducir, relacionar, recordar y resolver problemas.

### 2.2. Temáticas

Se podrán combinar libremente:

- Cine y series.
- Música española e internacional.
- Cultura popular.
- Geografía.
- Historia.
- Gastronomía.
- Deportes.
- Marcas comerciales.
- Televisión.
- Ciencia y curiosidades.
- Internet y redes sociales.
- Lenguaje y expresiones populares.
- Lógica.
- Nostalgia.
- Humor.
- Actualidad.
- Cultura española y andaluza.

No es obligatorio incluir todas las temáticas en cada concurso.

### 2.3. Dificultad

Distribución inicial propuesta:

| Dificultad | Porcentaje |
|---|---:|
| Fácil | 25 % |
| Media | 50 % |
| Difícil | 25 % |

La dificultad debe adaptarse al público y a la mecánica.

Una pregunta difícil no debe ser necesariamente imposible de deducir.

### 2.4. Calidad de las respuestas

Todas las soluciones deben:

- Ser correctas y verificables.
- Coincidir exactamente con el enunciado.
- Evitar interpretaciones ambiguas.
- Contemplar respuestas alternativas válidas.
- Tener una explicación cuando sea necesario.
- Estar actualizadas cuando dependan de datos cambiantes.

### 2.5. Repeticiones

Antes de generar contenido, consultar los concursos anteriores disponibles.

Evitar repetir:

- Preguntas.
- Canciones.
- Películas.
- Acertijos.
- Imágenes.
- Marcas.
- Combinaciones de palabras.
- Recursos multimedia.

Se podrán reutilizar temáticas y mecánicas, pero no sus contenidos exactos.


# 3. Catálogo
Consultar las 38 fichas y la piloto en los documentos asociados. Seleccionar 30 pruebas de biblioteca por defecto; la piloto se considera adicional a efectos de planificación (criterio propuesto, confirmar si se desea contarla). No repetir mecánicas salvo petición expresa.

# 4. Generación multimedia

La IA debe encargarse de preparar todos los recursos necesarios para las pruebas seleccionadas.

| Recurso | Método |
|---|---|
| Fotografías reales | Búsqueda de imágenes |
| Ilustraciones originales | Generación mediante IA |
| Logotipos | Búsqueda y edición |
| Jeroglíficos | Generación gráfica |
| Versiones musicales | Suno |
| Vídeos | Búsqueda o generación, según disponibilidad |

### 4.1. Requisitos

- Los archivos deben existir realmente.
- Deben ser compatibles con la aplicación.
- Deben corresponder a la pregunta.
- Deben tener calidad suficiente.
- Deben respetar los derechos de uso aplicables.
- No deben contener pistas accidentales.
- No deben depender de enlaces inaccesibles.
- No deben contener nombres de archivo reveladores.
- No se admitirán marcadores de posición como recursos definitivos.

Si no es posible conseguir un recurso, se buscará una alternativa compatible con la misma mecánica.

# 5. Presentación manual

Cada prueba deberá incluir, cuando corresponda:

- Presentación de la mecánica.
- Explicación de las reglas.
- Tiempo disponible.
- Indicaciones para responder.
- Transiciones.
- Explicación de la solución.
- Comentarios breves de entretenimiento.

Las indicaciones sirven al presentador humano. En la introducción se muestran reglas generales de la mecánica. La explicación concreta de la respuesta se reserva para la revelación.

# 6. Estructura del concurso

El orden de las pruebas debe favorecer el ritmo del evento.

### Inicio

Pruebas accesibles y entretenidas que permitan a los participantes entrar rápidamente en la dinámica.

### Desarrollo

Alternancia de pruebas musicales, visuales, culturales, lingüísticas y de razonamiento.

### Tramo final

Pruebas emocionantes y competitivas que mantengan el interés hasta el final.

**Reglas generales:**

- Evitar demasiadas pruebas similares consecutivas.
- Alternar niveles de dificultad.
- Alternar pruebas rápidas y pausadas.
- Distribuir los recursos multimedia.
- Equilibrar las habilidades necesarias.
- Respetar la duración total prevista.

🟡 **Pendiente de definir:** pruebas de apertura, cierre, descansos y posibles rondas especiales. La prueba piloto también invéntate el contenido a una pregunta fácil.

# 7. Modo sorpresa

El propietario dirige el concurso desde el Presentador habitual y puede jugar desde su móvil. Abre cada prueba, controla plazos y pistas, cierra las respuestas, las revisa, revela la solución y confirma los puntos manualmente.

Al empezar, el Host descubre la pregunta y los recursos de la etapa al mismo tiempo que el público. Durante la prueba, las soluciones, las pistas futuras y las respuestas ajenas quedan privadas. Las tarjetas y consignas de turnos se entregan solo a quien corresponda. Se conservan las mecánicas y sus fases originales.

La IA no mostrará:

- Preguntas.
- Respuestas.
- Canciones.
- Artistas.
- Imágenes.
- Vídeos.
- Pistas.
- Acertijos.
- Fuentes que permitan deducir las soluciones.

Las consultas al creador deberán limitarse a cuestiones sobre mecánicas, configuración o problemas técnicos.

Los informes de progreso únicamente incluirán información no reveladora.

El agente envía el contenido al borrador privado mediante la API. Durante la preparación solo informa del estado y de fallos con códigos neutros. Antes de generar, consultar las mecánicas habilitadas. El modo sorpresa está limitado a QA. El cliente de conversación puede mostrar los argumentos del manifiesto. Si se exige sorpresa estricta, utilizar únicamente un generador confidencial separado de la conversación del jugador.

# 8. Control de calidad

Antes de considerar terminado un concurso, comprobar:

- Número correcto de pruebas.
- Duración estimada.
- Compatibilidad con las mecánicas existentes.
- Exactitud de las respuestas.
- Ausencia de preguntas duplicadas.
- Coherencia de las pistas.
- Disponibilidad de los recursos multimedia.
- Equilibrio de dificultad.
- Variedad temática.
- Funcionamiento de las respuestas.
- Configuración de tiempos.
- Configuración de puntuación.
- Textos del presentador.
- Ausencia de spoilers.
- Compatibilidad con el formato de importación.

No marcar un concurso como terminado si existen recursos pendientes o errores que impidan jugarlo.

# 9. Protocolo de actuación de la IA

1. Consultar este manual.
2. Consultar las mecánicas implementadas en la aplicación.
3. Comprobar qué acceso al historial existe. Con MCP, ejecutar studio_history tras guardar el candidato válido. La respuesta confirma la comprobación y mantiene los resultados privados. No certificar ausencia de repeticiones.
4. Interpretar la configuración solicitada.
5. Seleccionar las pruebas.
6. Diseñar el contenido.
7. Verificar las respuestas.
8. Obtener o generar los recursos multimedia.
9. Preparar las indicaciones del presentador por fase y reservar las explicaciones de solución para la revelación.
10. Validar todas las pruebas.
11. Importar el concurso en la aplicación, si existe acceso autorizado.
12. Comprobar que el concurso está listo para jugar.
13. Comunicar el resultado sin spoilers cuando corresponda.

Si existe alguna duda sobre una mecánica, preguntar al creador antes de inventar su funcionamiento.

No crear nuevas mecánicas sin autorización expresa.

No modificar las reglas de las pruebas existentes para facilitar la generación de contenido.


# 10. Criterios operativos adicionales
- Presupuestar tiempos de introducción, reproducción, respuestas, resolución, turnos por equipo y transiciones. Las pruebas sin temporizador tienen estimación de planificación, no límite impuesto.
- Si faltan recursos, sustituir el contenido por otro de la misma mecánica; si no es viable, elegir otra mecánica existente solo si se mantiene la configuración solicitada. Registrar el cambio sin spoilers.
- Si no hay acceso al historial, no certificar ausencia de repeticiones. Si no hay integración, no afirmar que se ha guardado el concurso.
- En modo sorpresa, no enviar manifiestos con soluciones al jugador ni mostrar previsualizaciones. Comunicar identificador opaco, estado y problemas técnicos.

# 11. Historial
v0.1: manual original. v1.0: consolidación de reglas confirmadas y separación de especificaciones técnicas y creativas.
