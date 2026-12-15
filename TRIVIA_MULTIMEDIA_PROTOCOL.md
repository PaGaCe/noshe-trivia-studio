# Protocolo multimedia v1.0

## Importación automática local con MCP

1. Reserva un borrador con `studio_reserve`. Consulta `studio_schema.mediaIngest` y los `assetFields` de `studio_catalog`.
2. Usa `studio_media_url({id,source})` con un identificador de `approvedSources` o su URL HTTPS registrada. Si no está aprobada, elige una fuente ya registrada o genera una ilustración local cuando la mecánica lo permita. Una foto documental, logo real o clip obligatorio requiere su recurso autorizado.
3. Usa `studio_image({id,recipe})` para crear PNG. Ejemplo de receta con texto y formas:

```json
{"operation":"compose","width":640,"height":360,"background":"#F9EFDA","layers":[{"kind":"text","x":40,"y":110,"fontSize":56,"color":"#173F32","text":"SOL +"},{"kind":"ellipse","x":260,"y":55,"width":100,"height":100,"color":"#E8BE50"}]}
```

   En `compose` también puedes usar `rect` o una capa `image` con `assetId,x,y,width,height`. Para ocultar parte de un logo, coloca una capa rectangular opaca después de la imagen. `crop` usa `area:{x,y,width,height}`. `blur` y `pixelate` usan `strength`. `silhouette` usa la transparencia de origen o una `maskId` en la que el blanco marca el sujeto y el negro el fondo. Cada variante produce otro identificador. Para pistas progresivas, asocia las variantes a `clues.0` a `clues.3` según el manifiesto.
4. Asigna los IDs obtenidos en `tests[].assets`, guarda con `studio_save`, usa `studio_validate` y ejecuta `studio_history` sobre la misma revisión. En QA, `studio_confirm({id,revision,technicalOnly:true})` permite importar si todos los archivos tienen procedencia registrada y el historial de esa revisión ya se comprobó. Devuelve `imported` y `ready:false`, sin certificar revisión editorial ni reproducción en una TV física. La confirmación editorial sigue usando las evidencias del esquema.
5. Para sorpresa, trabaja con referencias opacas y evita anunciar soluciones, nombres que las delaten o URL firmadas en el chat. Studio controla la proyección en cada fase. Mantén en privado también los argumentos de la conversación si podrán verlos los jugadores.

## 1. Condiciones de entrega
Cada recurso debe existir, estar autorizado para el uso y transformación previstos, corresponder al contenido, reproducirse en los clientes y no revelar respuestas antes de tiempo. No usar marcadores example.test, enlaces caducados ni nombres reveladores. Preferir MP4 H.264/AAC, MP3 y JPEG/PNG/WebP como formatos interoperables; verificar en los dispositivos reales. El catálogo admite MIME image/*, audio/*, video/*, archivos no vacíos de menos de 50 MiB. No asumir que extensión equivale a códec compatible.

## 2. Flujo común
1. Definir el recurso requerido y su fase (pregunta, pista, resolución o narración).
2. Localizar fuente legítima o generar material original. Registrar procedencia, licencia/permiso, fecha, identidad y transformación; mantener metadatos reveladores privados.
3. Descargar o recibir únicamente mediante mecanismos autorizados. No eludir DRM ni restricciones de plataforma.
4. Editar y exportar con nombre opaco, comprobar duración, dimensiones, audio, ausencia de pistas accidentales y fidelidad a la solución.
5. Subir mediante integración autorizada; comprobar MIME, tamaño, hash y reproducción desde TV y móviles. No confiar solo en HTTP 200.
6. Asociar a los campos exactos del catálogo y a la fase correspondiente. Proteger recursos de resolución mediante autorización de fase.
7. Si no es viable, buscar contenido alternativo de la misma mecánica. Si sigue bloqueado, registrar estado y no publicar como listo.

## 3. Imágenes
- Tu logo me suena: conservar original, eliminar elementos sin cambiar otros; comprobar que no queda nombre visible.
- Tiene los ojos de la madre: dos fotografías reales verificadas de la misma persona; no generar infancia ficticia. Usar material publicado y autorizado.
- Pasito a pasito: cuatro pistas de dificultad progresiva, reales cuando representen una obra o lugar real.
- Adivina adivinanza y De sentido común: generar composiciones precisas; verificar letras, cantidades y solución manual o programáticamente. Preferir dibujo determinista cuando la exactitud sea esencial.
- Yo a ti te conozco: misma imagen de cuerpo entero; derivar silueta y desenfoque, conservar original. Verificar que fondo y texto no revelen identidad.
- Among us, La conexión oculta, Culturetas, El código secreto: imágenes opcionales o preferidas según ficha; verificar identidad y relaciones.
- El precio justo: imagen de variante exacta, fuente, precio sin oferta preferentemente, moneda, fecha y tienda; no mostrar precio en pregunta.
- Fake news: imágenes solo en resolución; no presentar una imagen inventada como prueba de noticia real.
- GEOGUESSR: Street View de Sevilla capital, calle normal, dificultad media. Obtener por método permitido por proveedor; conservar atribución y ocultar solo nombres de calles cuando los términos permitan editar. No usar imagen sintética ni alterar otros indicios. Verificar coordenadas. Si no se permite el uso/edición, bloquear o solicitar alternativa autorizada.

## 4. Vídeos
- El orden de los factores: cinco videoclips temáticos, referencia 20 s cada uno; fechas verificadas, sin rótulos de año ni orden revelador.
- Cinéfilos: siete clips de películas o series, referencia 20 s, escenas reconocibles; audio opcional, sin título visible.
- ¿Qué pasará?: vídeo corto 1–2 min, versión previa que no muestra desenlace y versión de resolución; cuatro opciones coherentes.
- Mil ojos quiero: aproximadamente 1 min, una reproducción; dos preguntas después. Comprobar detalles en el archivo final.
- Publicidad encubierta: fragmento sin marca visible ni audible; solución por nombre o anuncio completo. Revisar fotogramas, subtítulos y audio.
Usar fuentes con permiso para clips, edición y reproducción; no asumir que estar publicado en Internet autoriza descargar o redistribuir.

## 5. Música
### ¿Cómo decIA?
Seleccionar canción conocida y material cuya adaptación esté autorizada; comprobar acceso efectivo a Suno, permisos y condiciones de uso. Generar reinterpretación con género muy diferente, comprobar reconocimiento y calidad, seleccionar 40 s, una reproducción. Guardar título y variantes en solución privada. No enviar letras protegidas a un servicio sin autorización. Si no se dispone de derechos o herramienta, elegir otra canción autorizada o bloquear.

### Batidora musical
Seleccionar dos canciones españolas o latinas conocidas con coincidencia exacta de palabra final A e inicial B. Verificar títulos y construir solución uniendo ambos sin duplicar palabra. Obtener grabaciones autorizadas; separar instrumental A y voz B con herramienta de separación verificada (o stems autorizados). Elegir secciones naturalmente compatibles, alinear inicio y ajustar niveles sin aceleración, ralentización, inversión ni efectos creativos. Mezclar 30–60 s; comprobar que ambas son reconocibles, sin clipping. Guardar fuentes y títulos en privado. Suno no se presupone capaz de realizar esta separación/mezcla; verificar herramientas y derechos antes de ejecutar.

### Al pie de la letra
Canción española autorizada; cortar tras aproximadamente cuatro versos, antes del siguiente. Solución exacta del verso siguiente, almacenada de forma privada cuando se disponga de derechos. Segundo audio: canción completa para revelar, no instrumental. Comprobar que el corte no anticipa respuesta y que el archivo completo cumple límite de tamaño. No reproducir ni distribuir letras o grabaciones sin autorización.

## 6. Narración
Preparar textos breves de introducción, reglas, tiempo, transición y resolución; voz solo si integración disponible y autorizada. Separar guiones por fase y evitar pistas involuntarias. No imitar voces reales sin permiso. Personalidad concreta aún pendiente.

## 7. Control y estado
Registrar por recurso el id opaco, la prueba, la fase, el tipo, la fuente privada, el permiso, la transformación, la duración, el MIME, los bytes, el hash, la ubicación de almacenamiento y el resultado de reproducción. Los estados propuestos son pendiente, autorizado, preparado, subido, validado y bloqueado. Las pruebas locales acreditan almacenamiento y reproducción en QA con datos de ensayo. La primera transferencia real desde ChatGPT, la exportación automática desde Suno, la separación de stems para Batidora y el uso de Street View siguen pendientes. La [investigación multimedia](TRIVIA_MEDIA_DESIGN.md) describe la capacidad de importación vigente por prueba y las vías propuestas. Las preferencias de este protocolo requieren una fuente autorizada y un campo que admita el importador.
