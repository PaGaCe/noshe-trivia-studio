# Auditoría inicial de las directrices de generación

Estado de trabajo; no certifica que el importador ni el modo sorpresa solicitados estén operativos. Las directrices creativas son el objetivo. Los valores antiguos de pruebas guardadas deben conservarse; cambiar una plantilla no modifica sus instancias guardadas. Se compararon el catálogo y las directrices con `data.ts`, `domain.ts`, `rounds.ts`, `advanced-rounds.ts`, `test-readiness.ts`, Host, TV, móvil y reglas de Firebase. La verificación editorial de hechos, derechos y archivos necesita fuentes y recursos concretos.

**Avance posterior:** se añadieron variantes compatibles para las pruebas 22, 31, 34 y 35; la prueba de reglas de agrupación pasó en emuladores aislados. Siguen pendientes los recorridos completos y, para la patata, un temporizador autoritativo en servidor. La matriz conserva el diagnóstico inicial; el estado detallado actualizado está en `DEVELOPMENT_HANDOFF.md`.

| # | Prueba | Diferencia o comprobación pendiente | Naturaleza |
|---|---|---|---|
| 1 | Tu logo me suena | Nueva plantilla sin temporizador; comprobar edición sin nombres y derechos. | Configuración y editorial |
| 2 | Tiene los ojos de la madre | El código exige dos imágenes, no verifica edad, identidad o derechos. | Editorial |
| 3 | Emojio engañao | Nueva plantilla sin temporizador; coherencia del acertijo y tema se revisan editorialmente. | Configuración y editorial |
| 4 | Reacción en cadena | El presentador debe aceptar alternativas justificadas; no hay verificación semántica. | Revisión manual |
| 5 | El orden de los factores | Cinco clips y orden validados; temática, fecha, título y años distintos no se verifican automáticamente. | Editorial/validación |
| 6 | ¿Cómo decIA? | Nueva plantilla de 2 puntos; un audio se valida, no su duración, licencia ni reproducción única. | Configuración y código/medios |
| 7 | Alto el lápiz | Nueva plantilla sin temporizador y 2 puntos; Host ofrece 2 para única y 1 para repetida, sujeto a revisión. | Configuración y prueba de flujo |
| 8 | ¿Qué pasará? | Requiere dos vídeos diferentes y cuatro opciones distintas; falta comprobar duración y coherencia de desenlace. | Editorial/medios |
| 9 | La palabreja | Nueva plantilla 120 s y 2 puntos; la activación solo exige textos, no nueve letras ni anagrama exacto; el premio alternativo necesita revisión manual. | Validación y puntuación |
| 10 | Cinéfilos | Siete títulos/clips y cálculo neto; etiquetas hablan de películas aunque también se admiten series. | Interfaz y validación editorial |
| 11 | Esta se las tRAE | No comprueba entrada RAE ni definición aproximada. | Editorial/revisión manual |
| 12 | De sentido común | No verifica dificultad ni solución; admite imagen. | Editorial |
| 13 | La peruanada | No verifica títulos oficiales ni ámbito geográfico. | Editorial |
| 14 | Mil ojos quiero | Requiere vídeo y dos preguntas/soluciones; verificar en directo que las preguntas se muestran solo después del vídeo y una sola reproducción. | Flujo y medios |
| 15 | La lista | La revisión es manual; falta confirmar y probar que todos los empatados con máximo válido reciben puntos. | Flujo y puntuación |
| 16 | Batidora musical | La app reproduce un audio; no genera mezcla, valida títulos enlazados, duración o derechos. | Editorial/herramientas externas |
| 17 | Culturetas | La pregunta no se valida factual ni editorialmente. | Editorial |
| 18 | Al pie de la letra | El segundo audio se guarda con nombres internos históricos de karaoke; el editor y presentador usan ahora etiqueta de canción completa. No se comprueba que sea realmente la canción completa. Los campos históricos siguen siendo válidos. | Interfaz y medios |
| 19 | La unión | Nueva plantilla sin temporizador; comprobar adjudicación solo con cinco parejas correctas. | Configuración y prueba de puntuación |
| 20 | Pasito a pasito | Nueva plantilla sin temporizador; el validador permite 1–4 pistas, para generación se requieren exactamente 4. Comprobar cierre coordinado y 4/3/2/1. | Validación/flujo |
| 21 | GEOGUESSR | Nueva plantilla sin temporizador; no verifica Sevilla ni origen Street View ni autorización. Existe formato legado por calle/barrio. | Configuración y editorial |
| 22 | Uno arriba uno abajo | El validador acepta entero ±1, pero Host ofrece la misma cuantía a exactos y aproximados; falta 3/2/0 conservando reglas guardadas. | Código y compatibilidad |
| 23 | El precio justo | Nueva plantilla sin temporizador y 2 puntos; se requiere al menos un producto, no 3–5; falta verificar fechas/fuentes. | Validación/editorial |
| 24 | Fake news | La mecánica admite imágenes de opciones durante la pregunta; la preferencia exige imágenes solo en solución. Falta soporte separado por fase y verificar fuentes. | Código/editorial |
| 25 | Among us | Cuatro opciones textuales o visuales; unicidad de la relación no se verifica. | Editorial |
| 26 | Adivina adivinanza | Nueva plantilla 2 puntos; soporte de texto legado debe conservarse, generación debe requerir imagen y explicación. | Validación de generación |
| 27 | La vuelta al cole | Nueva plantilla 240 s y 3 puntos; conservar instancias previas. Dificultad y ausencia de calculadora requieren revisión. | Configuración/editorial |
| 28 | A lo Picasso | 60 s por defecto y una consigna por equipo; reglas orales de dibujo precisan indicación y revisión. | Interfaz/editorial |
| 29 | Cine para sordos | Nueva plantilla 90 s; la mecánica conserva el valor predeterminado anterior para instancias antiguas sin tiempo. | Configuración/compatibilidad |
| 30 | Yo a ti te conozco | 2/1 puntos implementados; identidad, encuadre y origen común de tres imágenes no se verifican. | Editorial/medios |
| 31 | Top 10 | Código fija 120 s y 2/1, directrices piden 90 s y 3/2; Host, TV, editor y modo autónomo comparten constantes. Revisar privacidad de progreso y compatibilidad por versión. | Código/pantallas/compatibilidad |
| 32 | Tabú | Nueva plantilla 1 punto; admite 1–6 prohibidas, generación debe exigir exactamente 6. | Configuración/validación |
| 33 | La subasta | El cálculo admite +puntos/−puntos y 30 s por defecto; comprobar turnos, retirada y valoración de respuestas distintas. | Prueba de flujo |
| 34 | La patata caliente | Cálculo actual premia a quienes se salvan, no −1 solo al perdedor; comprobar temporizador oculto autoritativo y mantener concursos anteriores. | Código/seguridad/compatibilidad |
| 35 | La conexión oculta | Implementación fija 16 palabras y 4 grupos, gana mejor resultado; se requieren 12, 3 grupos y premio solo completo. Editor, móvil, TV, Host, reglas Firestore y puntuación deben admitir ambas versiones. Imágenes por elemento no están confirmadas. | Código/pantallas/reglas/compatibilidad |
| 36 | El código secreto | Nueva plantilla 120 s y 2 puntos; se conserva primer acertante hasta aclaración expresamente pendiente en directrices. Ceros iniciales se representan como texto. | Configuración/decisión pendiente |
| 37 | Publicidad encubierta | Nueva plantilla 1 punto; admite nombre como solución, no se ha verificado un segundo vídeo; requiere revisar marca visible/audible y derechos. | Configuración/editorial |
| 38 | Piloto | Configuración independiente, cuatro opciones y sin puntos; la generación debe aportar pregunta fácil. | Generación/editorial |

## Integración y seguridad

- No se ha implementado el manifiesto, importación idempotente, historial, subida autorizada para agentes ni conexión a ChatGPT. Las rutas históricas del generador retirado no deben confundirse con una integración activa.
- Las pruebas de Studio están protegidas por propietario en Firestore, pero Host carga el contenido completo. Si el propietario juega, usar Host humano distinto o un motor autónomo verificado; ocultar controles no protege sus datos.
- Studio obtiene URLs de descarga de Storage con `getDownloadURL`. Las reglas de Storage limitan lecturas autenticadas por propietario, pero una URL de descarga con token debe tratarse como secreto compartible: la seguridad por fase no queda demostrada por esas reglas. Se necesita un diseño de entrega que autorice cada fase sin entregar anticipadamente recursos de solución.
- La sesión ordinaria es legible por usuarios autenticados durante sus estados de espera, juego y finalización; por ello solo debe contener la proyección autorizada de la fase activa. Hay que auditar cada mecánica, pruebas negativas de red y activos en emuladores antes de afirmar ausencia de filtraciones.
- El motor autónomo conservado tiene modelo y soporte propios; su compatibilidad con las 37 pruebas, el narrador y el formato de importación propuesto está pendiente de comprobarse. No darlo por completo.
- El historial debe distinguir contenido preparado y jugado; los recursos necesitan procedencia y derechos comprobados. Las validaciones técnicas no demuestran exactitud factual ni reproducibilidad real.
