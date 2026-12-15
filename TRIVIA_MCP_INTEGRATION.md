# ChatGPT y Studio · MCP y OAuth

Actualizado el 14 de diciembre de 2026. **Conexión y partida completa confirmadas desde ChatGPT mediante OpenAI Tunnel Client v0.0.23.** El usuario verificó OAuth, catálogo de 37 mecánicas y piloto, esquema y guías, dos importaciones desde ChatGPT, comprobación antirrepetición, Presentador sorpresa, TV independiente en el mismo navegador y participantes simulados. Sigue pendiente la primera transferencia multimedia real desde ChatGPT. La barrera de `surpriseEnabled()` limita sorpresa al entorno de QA.

## Decisiones de compatibilidad

- El túnel de QA entrega las peticiones a `http://127.0.0.1:3188/mcp`. El navegador en la misma máquina abre el emisor OAuth por loopback. Studio responde con Streamable HTTP y JSON. [Guía de conexión de OpenAI](https://developers.openai.com/plugins/deploy/connect-chatgpt).
- La [ayuda de ChatGPT sobre servidores personalizados](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) documenta soporte completo en la web para Business y Enterprise/Edu. En Business la creación y la publicación corresponden a propietarios y administradores. En Enterprise/Edu comprobar permisos de administrador, roles y políticas de acceso y acción. Comprobar el plan y la interfaz efectivos antes de contratar o prometer nada. En la experiencia Plugins actual la ayuda describe el aviso por servidor sin activar previamente Developer Mode. Si la cuenta no muestra esta opción, comprobar su disponibilidad con el administrador.
- Studio admite los identificadores CIMD de ChatGPT como cliente público con PKCE en el túnel de QA y en configuración HTTPS de producción. Las pruebas locales también admiten un cliente confidencial preconfigurado. [Contrato OAuth de OpenAI](https://developers.openai.com/plugins/build/auth).
- Las escrituras pueden pedir confirmación o estar bloqueadas por política. Las anotaciones de herramientas orientan al cliente. El servidor aplica la autenticación y los permisos en cada ejecución. El consentimiento OAuth autoriza operaciones dentro del alcance concedido. No acredita por sí mismo una revisión editorial ni una aprobación humana independiente por concurso.
- [Referencia de herramientas y archivos](https://developers.openai.com/plugins/reference). Los argumentos y resultados pueden formar parte de la experiencia de ChatGPT, incluidas revisiones de acciones. **Guardar el manifiesto desde una conversación que ve el jugador puede desvelar todo su contenido**. Un resumen neutro no impide abrir los argumentos. Para sorpresa estricta hace falta un generador confidencial separado al que la conversación entregue solo preferencias. No prometer ocultación absoluta ni activar sorpresa pública con este adaptador.

## Arquitectura

`src/app/mcp/route.ts` acepta JSON-RPC 2.0 por POST. La negociación y los errores están en `src/lib/mcp/transport.ts`. Un GET devuelve 405, no se mantienen sesiones en memoria. Si hay Origin se comprueba contra el emisor o ChatGPT. El descubrimiento y la lista de contratos no contienen datos de usuarios. Las diez operaciones requieren OAuth. Los resultados incluyen `structuredContent` y una representación textual JSON del mismo objeto.

- En la [revisión 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) usar `server/discover`, el campo `params._meta["io.modelcontextprotocol/protocolVersion"]`, información del cliente, `MCP-Protocol-Version`, `Mcp-Method` y `Mcp-Name` en la invocación. Se comprueba coherencia y se devuelve `resultType:complete`.
- Para [clientes con negociación inicial](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) se admite `initialize`, `notifications/initialized`, `ping`, `tools/list` y `tools/call` con 2025-11-25, 2025-06-18 o 2025-03-26. El ensayo cubre negociación de noviembre y descubrimiento de julio, sin certificar todas las versiones ni el comportamiento de un cliente OpenAI concreto.
- `src/lib/mcp/tools.ts` adapta contratos. La API Firebase y MCP invocan las mismas funciones en `src/lib/import-{catalog,schema,drafts,assets,service,access}.ts`. No se efectúan peticiones de vuelta al propio servidor. El conversor, la validación y la confirmación transaccional se mantienen. No hay herramientas de partida, lectura de soluciones, administración ni acceso a documentos arbitrarios.
- [Contrato de datos v1, ejemplo y adaptadores](TRIVIA_INTEGRATION_HANDOFF.md#contrato-de-la-api-v1). Las guías salen de archivos permitidos en el paquete de Next. Solo se extrae la sección de adaptadores del traspaso técnico.

## Herramientas

Llamar a `tools/list` para obtener los esquemas JSON y las anotaciones. Los permisos de la tabla llevan el prefijo `studio:`. En todas las operaciones con borrador, `id` es su identificador de 64 dígitos hexadecimales.

| Herramienta | Permiso | Entrada | Resultado y efecto |
|---|---|---|---|
| studio_catalog | read | objeto vacío | 37 plantillas, piloto aparte |
| studio_guide | read | document igual a manual, creatividad, multimedia o adaptadores. page desde 1 | text y nextPage si queda contenido |
| studio_schema | read | objeto vacío | contrato v1, campos, límites y lista habilitada para sorpresa |
| studio_reserve | drafts | requestId aleatorio estable de 16–128 caracteres alfanuméricos, guion o guion bajo | id, status y ready. Reutilizar la misma clave al reintentar |
| studio_file | media | id y file de ChatGPT | id del recurso, uploaded, validated false |
| studio_media_url | media | id y source registrado, como identificador aprobado o URL HTTPS exacta | id del recurso privado, uploaded, validated false |
| studio_image | media | id y recipe con operaciones permitidas | id del PNG privado, uploaded, validated false |
| studio_save | drafts | id y manifest completo | sustituye el borrador abierto. No admite degradar una sorpresa |
| studio_history | history | id sin texto de búsqueda | valida y escribe un informe privado. checked indica que terminó |
| studio_validate | drafts | id | revision e issues con códigos e índice de prueba desde cero |
| studio_confirm | confirm | id, revision, editorialChecked verdadero y evidence por recurso | revalida y guarda una vez. Devuelve id, status, contestId, ready y testCount si existe la ficha |
| studio_status | drafts | id | estado o recibo sin manifiesto |

Ejemplo de reserva después de autenticar y negociar el protocolo de noviembre.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"studio_reserve","arguments":{"requestId":"ensayo_qa_unico_000001"}}}
```

Usar `manifest={schemaVersion,contest,pilot,tests}`. Cada prueba incluye libraryId, content, solution, duration en minutos como cadena, points, participationMode y assets. Solo se aceptan details e history como claves adicionales. Serializar los objetos internos en las cadenas correspondientes una vez. El máximo es 300 000 bytes por manifiesto y por revisión editorial, 350 000 por mensaje de transporte y 128 asociaciones multimedia. Los archivos se transfieren aparte. Enviar en `evidence[assetId]` las cadenas source, permission, transformation y playbackChecked verdadero tras comprobarlo. No enviar enlaces firmados ni secretos en las evidencias.

Después de guardar, comprobar el historial y validar. Corregir incidencias y validar de nuevo. Tras un conflicto usar la última revisión. Ante una desconexión consultar estado o repetir la confirmación con el mismo borrador. Una ficha borrada no se reconstruye repitiendo el recibo. Los errores se limitan a códigos como `invalid_arguments`, `draft_not_found`, `check_draft_revision`, `file_unavailable_or_invalid`, `check_editorial_evidence`, `rate_limited` e incidencias del conversor. No devolver errores de SDK, nombres, URL o datos de usuario.

### Historial

Un candidato válido se compara mediante el mismo servicio de historial. El informe de códigos y posiciones se guarda en `mcpReviews/{id}` solo para servidor, con agente y revisión. Una edición puede dejar un informe antiguo. Cualquier futuro consumidor debe comprobar ambos valores antes de usarlo. La conversación recibe la misma señal de ejecución con o sin coincidencias. No recibe el recuento y la decisión de importar no depende de la coincidencia. El resultado es consultivo. Esta versión no reemplaza automáticamente elementos repetidos. Para lograrlo hay que consumir el informe dentro del generador confidencial. No abrir la consulta Firebase del agente al propietario. La cuota por agente es de cinco intentos de historial y 120 de las otras operaciones por ventana de un minuto, con transacciones en `mcpLimits`. Revisar costes y canales de tiempo antes de exponerlo.

### Recibo de importación

`status:"imported"` confirma que se guardaron la ficha y las pruebas. `ready:false` es un valor conservador tanto en convencional como en sorpresa. La validación y la confirmación no certifican el ensayo completo en Presentador, TV y móviles. El código de sala, el estado de sesión y la autorización de la pantalla se comprueban independientemente del recibo.

### Proyectar en TV desde el mismo ordenador

1. En Studio abre la ficha sorpresa y elige **Abrir Presentador sorpresa** para recuperar la sesión existente.
2. En Presentador pulsa **Vincular TV** y luego **Abrir TV en otra pestaña** antes de dos minutos. Cada enlace sirve para una vinculación. También puedes copiar la dirección completa del enlace, incluido el fragmento, a otro perfil del navegador. En este QA, `127.0.0.1` corresponde al ordenador que ejecuta Next.js. El código de jugadores no concede permiso de TV.
3. Si proyectas por HDMI, usa **Extender** en Windows y arrastra la pestaña de TV a una ventana en la pantalla externa. Puedes usar `F11` y activar el sonido de la TV desde esa ventana. Presentador puede seguir abierto en el mismo navegador.
4. Comprueba el QR en la sala de espera y recarga la TV. La misma pestaña conserva su identidad de pantalla. Una pestaña nueva necesita un enlace nuevo. **Desvincular TV** retira el acceso de la pantalla desde Presentador.

La TV usa Auth anónima por pestaña y una instancia de Firestore propia. El servidor autoriza la proyección, el marcador y los recursos de la fase activa mediante el UID de `screens/{uid}`. Presentador conserva su cuenta de Studio. [Persistencia de sesión de Firebase](https://firebase.google.com/docs/auth/web/auth-state-persistence).

## Autorización

Se sigue el [modelo de recurso protegido de MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization). No enviar claves, tokens ni contraseñas a un chat. Configurar solo en el servidor las siguientes variables.

| Variable | Configuración |
|---|---|
| STUDIO_MCP_ISSUER | origen HTTPS canónico de Studio, sin ruta ni barra final. El recurso es ese origen más /mcp |
| STUDIO_MCP_CLIENT_ID | identificador del cliente preconfigurado (solo pruebas locales; vacío en producción si se usa CIMD) |
| STUDIO_MCP_CLIENT_SECRET | valor aleatorio de al menos 32 caracteres (solo pruebas locales; vacío en producción si se usa CIMD) |
| STUDIO_MCP_REDIRECT_URI | callback exacto del cliente preconfigurado (solo pruebas locales; vacío en producción si se usa CIMD) |
| STUDIO_MCP_FILE_HOSTS | lista separada por comas de hosts exactos de archivos verificados. Vacía bloquea las descargas |
| STUDIO_MCP_TUNNEL | `true` en desarrollo con proyecto ficticio y emisor HTTP en loopback |

Reutilizar configuración pública Firebase de Studio y los secretos Admin de servidor documentados en el traspaso. No usar NEXT_PUBLIC para secretos. La excepción de HTTP solo admite loopback con proyecto ficticio y fuera de producción. En producción con CIMD, las variables CLIENT_ID, CLIENT_SECRET y REDIRECT_URI pueden estar vacías; el servicio acepta el `client_id` CIMD de ChatGPT como cliente público con PKCE. Sin ninguna configuración válida (ni CIMD ni cliente fijo) el servicio falla cerrado. No establecer indicadores de emulador en producción.

1. Descubrir `/.well-known/oauth-protected-resource/mcp` o su variante raíz y `/.well-known/oauth-authorization-server`. Los descriptores anuncian securitySchemes. Una herramienta sin credencial presenta `_meta["mcp/www_authenticate"]` y WWW-Authenticate. Un Bearer inválido recibe 401 y un permiso insuficiente 403.
2. El cliente abre `/oauth/authorize` con response_type=code, client_id, redirect_uri, resource, state, scope, code_challenge_method=S256 y code_challenge PKCE. Solicitar el conjunto necesario para el flujo completo y offline_access si se desea renovación. La concesión nueva sustituye la anterior para el mismo propietario y cliente. Si se omite scope solo se concede studio:read.
3. El propietario se identifica en Studio con Google y revisa permisos. `POST /oauth/consent` exige origen propio, JSON, un [ID token verificado con Firebase Admin](https://firebase.google.com/docs/auth/admin/verify-id-tokens), comprobación de [revocación](https://firebase.google.com/docs/auth/admin/manage-sessions) y autenticación de los últimos diez minutos. Una sesión anónima o un agente delegado no pueden conceder permisos. El propietario se obtiene del token. Se puede denegar o aceptar. El callback lleva state e iss y código opaco de 90 segundos o access_denied.
4. `POST /oauth/token` con `application/x-www-form-urlencoded`, con parámetros MIME opcionales y cada campo una sola vez. Para el cliente fijo, usar `client_secret_basic` o `client_secret_post`. Para CIMD, enviar `client_id` con el método público `none`. En el canje de código enviar `grant_type=authorization_code`, `code`, el `redirect_uri` y `resource` exactos y el `code_verifier`. El código se consume en la misma transacción que emite el acceso después de validar la cuenta. Si se concedió `offline_access`, el servidor emite `refresh_token`. En la renovación, un `resource` enviado debe coincidir y los permisos reenviados deben equivaler a los concedidos. Acceso de hasta diez minutos y familia de hasta 30 días. La rotación invalida el acceso anterior. El segundo uso de un refresh consumido revoca la familia.
5. Los Bearer opacos se aceptan solo en el recurso MCP y su subida auxiliar. `mcpCodes` y `mcpTokens` se indexan por SHA-256. El agente de `importAgentGrants` es estable por emisor, cliente y propietario. Se verifican aplicación, recurso, usuario habilitado, vigencia de autenticación Firebase, huella vigente y permiso. El servicio vuelve a comprobar la concesión en las escrituras. Se mantiene la denegación de Firestore al cliente para colecciones privadas.
6. Revocar mediante `POST /oauth/revoke` con cliente autenticado y token, o entrar en `/oauth/authorize` sin parámetros y pulsar «Revocar acceso de ChatGPT». La desconexión no elimina concursos. Configurar retención por expiresAt de códigos y tokens y limpieza de originales e informes bajo autorización. La caducidad se aplica aunque no exista limpieza.

## Multimedia y alojamiento

- **ChatGPT.** `studio_file` declara `_meta["openai/fileParams"]=["file"]`. El cliente proporciona download_url y file_id, opcionalmente mime_type y file_name. Se descartan nombre, URL e identificador externo. Solicitar una referencia nueva si caduca. No se garantiza que un archivo creado por otra herramienta esté seleccionable o que el cliente entregue una URL utilizable. Comprobar con archivos de prueba la disponibilidad real y los dominios. No se ha conectado Suno ni implementado separación o mezcla musical.
- **Recepción.** `src/lib/mcp/media.ts` solo hace GET HTTPS desde una lista cerrada, puerto estándar e IPv4 pública filtrada al conectar. Rechaza credenciales de URL, redirecciones, compresión y destinos locales. No transmite cookies ni cabeceras del cliente. Plazo de 20 segundos. Restringir también la salida en red en el alojamiento. Admitir exclusivamente proveedores y rutas de contenido autorizados. No habilitar un proxy genérico.
- **Cliente binario controlado.** `POST /mcp/media?id=<borrador>` con Bearer OAuth, Content-Type real y bytes sin multipart. La herramienta y esta ruta llaman a uploadAsset y devuelven un id para assets. Funciona con un cliente HTTP que controla el archivo y la sesión. No asumir que una conversación ejecuta ese POST ni pedir su token al usuario.
- PNG, JPEG, WebP, MP3, WAV y MP4, tamaño positivo inferior a 50 MiB. Se comprueban firma, hash SHA-256 vinculado al borrador, metadatos de Storage, decodificación y duración cuando corresponde. Sorpresa genera copias limpias. La revisión de imagen, sonido y derechos sigue siendo imprescindible. Los medios se sirven por la ruta existente con permisos de fase.
- [Límites de Vercel](https://vercel.com/docs/functions/limitations). El cuerpo ordinario de una Function admite por defecto 4,5 MB. Se documenta una beta de hasta 20 MiB en determinados runtimes. Ninguno cubre el límite completo de Studio. La referencia temporal evita enviar el binario en el POST MCP. El servidor aún consume memoria y tiempo al descargar, validar y recodificar. Comprobar duración del plan, memoria, tamaño del paquete, capacidad para crear procesos, disponibilidad de FFmpeg con los códecs y tiempos de espera del cliente. No se ha probado FFmpeg en Vercel. Para cargas grandes prever un servicio Node aislado o trabajador con cola y recibo asíncrono.
- **Diseño pendiente para subida directa.** Solo si el cliente controla el archivo, autorizar una sesión corta para un objeto nuevo y aleatorio en cuarentena privada, ligada a agente, propietario, borrador, MIME, longitud y SHA-256. Un servicio debe reclamar una única generación del objeto, verificar bytes, caducidad y permiso, aplicar la validación existente y limpiar expirados. [Una URL firmada de Storage](https://docs.cloud.google.com/storage/docs/access-control/signed-urls) concede acceso a quien la posea mientras esté vigente. No devolverla al chat ni habilitar lecturas públicas. Esta ruta no se implementó ni se necesita para el ensayo.

## Compatibilidad con ChatGPT · diciembre de 2026

### Requisitos de plan y acceso

- Se necesita ChatGPT **Business**, **Enterprise** o **Edu** (web solamente, sin soporte móvil).
- Solo los administradores y propietarios del workspace pueden crear y publicar servidores MCP personalizados.
- En Enterprise/Edu los administradores pueden usar RBAC para conceder permiso de creación a miembros seleccionados.
- No hay restricciones geográficas documentadas.

### Identificación del cliente · CIMD

En el complemento de QA, ChatGPT se identifica mediante una URL de **Client ID Metadata Document (CIMD)**. Studio aplica una política local para los dos pares publicados por ChatGPT. El callback específico debe llevar el mismo identificador que el documento. La implementación actual deriva el callback de ese par conocido y no descarga documentos CIMD ni admite clientes CIMD de otros orígenes.

- `client_id` = `https://chatgpt.com/oauth/client.json` (con identificación de emisor) o `https://chatgpt.com/oauth/{callback_id}/client.json`
- `redirect_uri` = `https://chatgpt.com/connector_platform_oauth_redirect` (con `authorization_response_iss_parameter_supported: true`) o `https://chatgpt.com/connector/oauth/{callback_id}`
- Autenticación del token endpoint: `none` (cliente público con PKCE) o `private_key_jwt`
- En el túnel de QA, Studio anuncia `client_id_metadata_document_supported: true` y `none` en `token_endpoint_auth_methods_supported`. `private_key_jwt` queda fuera de lo anunciado y cualquier aserción recibida se rechaza.
- PKCE con S256 es obligatorio y ya está implementado

El servidor admite también un cliente confidencial preconfigurado para pruebas locales, activado mediante las variables `STUDIO_MCP_CLIENT_ID` y `STUDIO_MCP_CLIENT_SECRET`.

### Transporte

- ChatGPT requiere un endpoint HTTPS público o un Secure MCP Tunnel de OpenAI.
- El servidor usa Streamable HTTP en `/mcp` (POST con JSON-RPC 2.0).
- No se mantienen sesiones en memoria ni se usa SSE permanente.
- En producción sobre Vercel, la URL sería `https://<dominio>/mcp`.
- Se soportan las versiones del protocolo `2026-07-28`, `2025-11-25`, `2025-06-18` y `2025-03-26`.
- `GET /mcp` da `405 Allow: POST` porque Studio no ofrece un stream SSE por GET. `POST /mcp` sin `Content-Type: application/json` da 415 antes de procesar JSON-RPC. Los dos estados se observaron antes del descubrimiento OAuth. Si aparece otro 415 durante un POST MCP real, `[studio-mcp]` indica si faltó el tipo de contenido o si fue rechazado. [Especificación de transporte MCP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

### Descubrimiento

ChatGPT consulta estos endpoints al configurar la conexión:

| Endpoint | Contenido |
|---|---|
| `/.well-known/oauth-protected-resource` | `resource`, `authorization_servers`, `scopes_supported` |
| `/.well-known/oauth-protected-resource/mcp` | Variante específica del recurso MCP |
| `/.well-known/oauth-authorization-server` | Emisor, endpoints de autorización y token, métodos, PKCE, CIMD |

Los tres endpoints ya están implementados y devuelven JSON con cabeceras CORS `Access-Control-Allow-Origin: *`.

### CORS

El servidor incluye cabeceras CORS para `https://chatgpt.com`:
- `Access-Control-Allow-Origin` en las respuestas del endpoint `/mcp`
- `Access-Control-Expose-Headers: WWW-Authenticate` para el flujo de autenticación
- Preflight (`OPTIONS`) admitido en la ruta MCP
- Los endpoints `.well-known` usan `Access-Control-Allow-Origin: *`

## Viabilidad multimedia

### Transferencia de archivos desde ChatGPT

[Control real con JFIF, diagnóstico seguro y pasos de reintento](TRIVIA_MEDIA_DESIGN.md#control-real-con-un-adjunto-jfif).

`studio_file` declara `_meta["openai/fileParams"]=["file"]`. Cuando ChatGPT asigna una referencia autorizada al parámetro, el contrato documenta `download_url` y `file_id`. El servidor descarga los bytes desde esa URL temporal. La prueba real de cuatro imágenes se detuvo antes de verificar ese paso. El `tools/list` local sí anuncia las propiedades exigidas. [Diagnóstico y criterios de aceptación](TRIVIA_MEDIA_DESIGN.md#diagnóstico).

**Requisitos para que funcione:**
1. El host exacto de la URL de descarga debe estar en `STUDIO_MCP_FILE_HOSTS`. El arranque de QA documentado deja la lista vacía. Identificar y comprobar el dominio real antes de autorizarlo.
2. La URL debe ser HTTPS, sin credenciales ni redirecciones.
3. El archivo debe pesar menos de 50 MiB y tener un MIME admitido (PNG, JPEG, WebP, WAV, MP3, MP4).

**Limitaciones conocidas:**
- No se ha verificado qué dominios usa ChatGPT para servir archivos. El primer paso de la conexión real debe identificar y registrar ese dominio.
- No hay garantía de que un archivo creado por otra herramienta (como Suno) esté disponible como `download_url` en un parámetro de archivo MCP. ChatGPT puede mostrar el archivo en la conversación sin ofrecerlo como parámetro.
- La referencia de Plugins no fija un límite de tamaño único para archivos MCP. Los límites de adjuntos, sesión y servicio pueden variar.

### FFmpeg y Vercel

La disponibilidad de FFmpeg en Vercel sigue sin verificarse para este proyecto. La validación de decodificación (`decodeImportMedia`) y la copia de presentación (`presentationCopy`) devuelven `null` cuando FFmpeg no está instalado. La tabla describe el comportamiento ante esa ausencia.

| Escenario | Comportamiento cuando no hay FFmpeg |
|---|---|
| Importación convencional sin medios | Funciona completamente |
| Importación convencional con medios | La validación produce `asset_decode_failed` y `ffmpeg_unavailable`. La confirmación queda bloqueada. |
| Importación sorpresa con medios | Bloqueada (`surprise_media_invalid`) |
| Importación sorpresa sin medios | Disponible en el modo QA cuando se habilita sorpresa |

**Opciones para habilitar medios en producción:**
1. Desplegar un servicio Node aislado con FFmpeg y cola de procesamiento.
2. Usar Cloud Functions de Firebase con un entorno personalizado que incluya FFmpeg.
3. Explorar `@ffmpeg/ffmpeg` (WASM), con la limitación de que es lento y consume mucha memoria.
4. Verificar si Vercel Fluid (si está disponible) permite instalar binarios personalizados.

Para la primera conexión, se recomienda usar **importaciones de texto** (mecánicas 3, 4, 7, 9, 11, 13, 15, 22, 27, 28, 29, 31, 32, 33, 34, 35, 36) que no requieren archivos multimedia.

### Límites de Vercel

| Límite | Valor | Impacto |
|---|---|---|
| Cuerpo de función | 4,5 MB (por defecto) | El manifiesto MCP está limitado a 350 KB. Los archivos binarios se descargan por URL, no por cuerpo. Sin impacto en texto. |
| Duración y memoria | Dependen de runtime, plan y configuración | Las rutas MCP, finalize y assets declaran `maxDuration = 60`. La validación y la recodificación necesitan medir memoria y duración con archivos representativos. |

### Suno y Batidora musical

Suno documenta un complemento de ChatGPT que crea canciones en su biblioteca usando los créditos de la cuenta vinculada. La entrega a un segundo complemento MCP queda sin verificar. La vía automática requiere una referencia autorizada para `studio_file` o una exportación oficial apta para un cliente de Studio. La vía asistida usa la descarga oficial y la carga a Studio si el plan y los permisos lo permiten. Para Batidora se puede mezclar localmente instrumental y voz de fuentes autorizadas. [Diseño y límites de Suno](TRIVIA_MEDIA_DESIGN.md#suno-y-batidora-musical).

## Protección contra spoilers

### Modo sorpresa básico (viable con suscripción de ChatGPT)

**Mecanismo:** Las instrucciones del servidor (`instructions` en `server/discover`) piden a ChatGPT que no reproduzca argumentos ni soluciones en sus respuestas. La herramienta `studio_save` incluye la anotación «Los argumentos pueden ser visibles. No pegues el contenido en el chat.»

**Garantías reales:**
- ChatGPT respetará las instrucciones del sistema y evitará mostrar contenido en el texto de sus respuestas.
- El propietario puede crear el concurso en una conversación privada que los jugadores no vean.
- El contenido queda protegido en Firestore con la política de acceso por fase existente.

**Limitaciones:**
- Los argumentos de las herramientas MCP **son visibles** en la interfaz de ChatGPT cuando el usuario inspecciona las llamadas (revisar acción, ver detalles).
- Un jugador con acceso a la conversación (por ejemplo, pantalla compartida o conversación de equipo) puede ver el contenido completo.
- No es posible evitar esto con el protocolo MCP actual.

**Recomendación:** Usar una conversación separada y privada para la generación. No compartir la pantalla de generación con los jugadores. El modo sorpresa básico es suficiente cuando el propietario genera en privado y los jugadores solo ven la partida.

### Modo sorpresa estricto (requiere desarrollo adicional)

**Requisito:** Que el contenido no aparezca en ningún punto de la conversación, ni siquiera como argumento de herramienta.

**Alternativas estudiadas:**

1. **Generador confidencial separado.** La conversación envía solo preferencias (tema, dificultad, mecánicas). Un servicio en el servidor genera el contenido sin que pase por la conversación. Requiere implementar un generador de contenido en el servidor, lo que implica contratar una API de IA adicional o usar un modelo local.

2. **Custom GPT con API propia.** Crear un GPT personalizado que llame a una API del servidor para generar y guardar contenido directamente. El contenido no vuelve a la conversación. Requiere desarrollar la lógica de generación en el servidor.

3. **ChatGPT Projects con aislamiento.** Usar Projects de ChatGPT para aislar la generación en un espacio al que los jugadores no tienen acceso. Reduce el riesgo pero no elimina la visibilidad de argumentos.

4. **MCP con `_meta` privado.** El campo `_meta` de las respuestas de herramientas no se muestra al modelo. Pero los *argumentos* de entrada sí son visibles. No resuelve el problema.

**Decisión actual:** Mantener el bloqueo de sorpresa para producción. No habilitar globalmente el modo sorpresa hasta implementar el generador confidencial. El modo sorpresa básico es suficiente para pruebas con propietario aislado. Documentar claramente que la protección depende de que la conversación de generación sea privada.

## Ensayo reproducible

Desde el checkout con Java 21 en PATH, Firebase CLI, Node 24, FFmpeg y Chrome. En una terminal arrancar los emuladores.

```powershell
firebase emulators:start --only 'auth,firestore,storage' --project demo-noshe-generador --config firebase.import-qa.json
```

En otra terminal, dejar libre el puerto 3188 y ejecutar lo siguiente. Si Chrome está en otra ubicación, definir CHROME_BIN.

```powershell
node scripts/test-mcp.mjs
```

El lanzador inyecta configuración de demostración y un secreto desechable. El cliente simula el callback en memoria y se identifica con cuentas ficticias de Auth Emulator. Prueba negociación, permisos, separación de usuarios, errores, expiración, renovación, revocación y reutilización. Importa una piloto y las pruebas 1, 6, 17, 19, 20 y 37 con PNG, WAV y MP4 de FFmpeg vía binaria. Comprueba un segundo concurso convencional con contenido coincidente. Chrome abre Mis concursos, la ficha protegida y revoca el acceso. No se ha ejecutado el popup de Google real. La prueba de recepción HTTPS de archivo usa una respuesta simulada y almacenamiento en emulador.

La regresión CIMD usa `accounts:signInWithIdp` de Auth Emulator para crear una cuenta Google federada sin fecha de revocación. Simula el par de URL específico del callback, envía los seis permisos observados y prueba el formulario con `charset=UTF-8`, emisión de acceso, renovación, consulta de catálogo y revocación. Comprueba también los rechazos por PKCE, audiencia, callback, autenticación, código reutilizado y revocación de Firebase.

El 14 de diciembre de 2026 pasaron 3 pruebas MCP/OAuth, 16 unitarias, 11 de importación y reglas y 2 de compatibilidad del generador. También pasaron TypeScript, lint y el build local con configuración ficticia de Firebase. Para ejecutar la suite MCP mientras el túnel usa el 3188, usar una copia aislada del checkout y establecer `$env:STUDIO_MCP_TEST_PORT='3198'` en la terminal de pruebas. [Comandos del ensayo de integración](TRIVIA_INTEGRATION_HANDOFF.md#reproducción-del-ensayo-aislado).

## Primera conexión real · túnel local

### Repetir la autorización con el complemento existente

El diagnóstico del 14 de diciembre reprodujo la respuesta exacta de 25 bytes, `{"error":"invalid_grant"}`. Al crear una cuenta federada de Google simulada, Auth Emulator omitía `validSince`. Firebase Admin exponía `tokensValidAfterTime` como ausente y Studio comparaba la hora de inicio de sesión con `NaN`. El consentimiento concedía un código pero fallaban el canje y la comprobación de cuenta en MCP. La corrección reconoce la ausencia de esa fecha solo con Auth Emulator local de QA en `127.0.0.1:9198` y proyecto `demo-noshe-generador`. Si Firebase establece una fecha de revocación, Studio sigue aplicándola en canje, renovación y acceso. Un canje rechazado por la cuenta conserva el código hasta que caduque. [Comprobación de revocación en Firebase](https://firebase.google.com/docs/auth/admin/manage-sessions).

1. Reiniciar **solo la terminal de Next.js**. Pulsar `Ctrl+C` y ejecutar en esa misma terminal, desde el checkout, con las variables del [paso 4](#4-arrancar-nextjs-en-modo-túnel).

   ```powershell
   npm run dev -- --hostname 127.0.0.1 --port 3188
   ```

2. Dejar Firebase Emulator y Tunnel Client en ejecución. Si el túnel se hubiera detenido, usar la misma terminal y el mismo perfil `studio-local`, con su API key ya configurada y `HARPOON_ALLOW_PLAINTEXT_HTTP=true`. Ejecutar solo `tunnel-client.exe run --profile studio-local` con la ruta habitual al ejecutable.
3. En ChatGPT web, abrir el complemento existente **Noshe Trivia Studio (QA)** y lanzar una conexión nueva desde su opción de conexión o invocando la herramienta en una conversación nueva. Si la interfaz muestra una conexión anterior, desconectarla desde ese complemento antes de volver a conectar. Cerrar cualquier pantalla de autorización anterior. El código caduca a los 90 segundos y solo se usa una vez.
4. En Studio, pulsar **Entrar con Google** o **Volver a identificarme** con la cuenta del emulador si han pasado más de diez minutos desde el inicio de sesión. Revisar los permisos y pulsar **Autorizar**. La terminal debe mostrar `POST /oauth/consent 200` y después `POST /oauth/token 200`.
5. Si está disponible, ejecutar **Scan Tools** y comprobar las doce herramientas. Pedir «Muestra las mecánicas disponibles de Noshe Trivia Studio» para comprobar `studio_catalog` autenticado. El resultado esperado es el catálogo de 37 mecánicas más la piloto.

Si vuelve a fallar, copiar únicamente la línea `POST /oauth/token` con su estado y los campos de `[studio-oauth]` (`endpoint`, `status`, `error` y `check`). Algunos valores son `form_content_type`, `client_id`, `resource_mismatch`, `redirect_missing`, `pkce_verifier_mismatch`, `code_expired`, `code_missing_or_consumed`, `grant_epoch_mismatch` y `owner_session_revoked`. El cuerpo HTTP mantiene el error OAuth genérico. Compartir solo esos campos y evitar URLs de callback, formularios, cabeceras y credenciales.

Los pasos siguientes documentan el montaje inicial como referencia.

### Requisitos previos

- Cuenta de ChatGPT que permite añadir servidores MCP personalizados (verificado en la sección Complementos/Plugins).
- Cuenta en la [plataforma de OpenAI](https://platform.openai.com) con permisos para crear túneles (Tunnels Read + Manage).
- Una API key de la plataforma (`sk-...`) con permisos de túnel (distinta de la suscripción de ChatGPT).
- Node.js 24, Java 21, FFmpeg y Firebase CLI instalados localmente.
- El checkout de Studio con los emuladores de Firebase funcionando.

### 1. Crear el túnel en la plataforma de OpenAI

1. Ir a [Platform → Settings → Organization → Tunnels](https://platform.openai.com/settings/organization/tunnels).
2. Crear un túnel nuevo. Anotar el `tunnel_id` (formato `tunnel_0123456789abcdef...`).
3. Asociar el túnel con la organización de ChatGPT donde se creará el complemento. Si se usa una cuenta personal, asociar con la organización personal de la plataforma.
4. Generar o copiar una API key de la plataforma con permisos de túnel. Guardarla de forma segura.

### 2. Descargar tunnel-client para Windows

Descargar el binario de [la última versión en GitHub](https://github.com/openai/tunnel-client/releases/latest):
- **`tunnel-client-runtime-v0.0.23-windows-amd64.zip`** (8 MB, sin Cloudflare incluido)

Extraer en una carpeta local, por ejemplo `C:\Users\pablo\tunnel-client\`. El ejecutable es `tunnel-client.exe`.

### 3. Arrancar los emuladores de Firebase

En una terminal PowerShell con Java 21 primero en PATH:

```powershell
$env:Path = "C:\Users\pablo\AppData\Local\Temp\noshe-qa-catalogo\jdk-21.0.13.1+2-jre\bin;" + $env:Path
cd noshe-trivia-studio
firebase emulators:start --only 'auth,firestore,storage' --project demo-noshe-generador --config firebase.import-qa.json
```

Verificar que responden en los puertos 8188, 9198 y 9298.

### 4. Arrancar Next.js en modo túnel

En otra terminal PowerShell, en el checkout de Studio:

```powershell
$env:NEXT_PUBLIC_FIREBASE_PROJECT_ID='demo-noshe-generador'
$env:NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET='demo-noshe-generador.appspot.com'
$env:NEXT_PUBLIC_FIREBASE_API_KEY='fake-key'
$env:NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN='demo-noshe-generador.firebaseapp.com'
$env:NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID='123456'
$env:NEXT_PUBLIC_FIREBASE_APP_ID='1:123456:web:demo-noshe'
$env:NEXT_PUBLIC_CONTEST_USE_EMULATORS='true'
$env:NEXT_PUBLIC_CONTEST_IMPORT_QA='true'
$env:CONTEST_SURPRISE_QA='true'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8188'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9198'
$env:FIREBASE_STORAGE_EMULATOR_HOST='127.0.0.1:9298'
$env:STUDIO_MCP_ISSUER='http://127.0.0.1:3188'
$env:STUDIO_MCP_TUNNEL='true'
$env:STUDIO_MCP_FILE_HOSTS=''
npm run dev -- --hostname 127.0.0.1 --port 3188
```

Verificar que `http://127.0.0.1:3188/.well-known/oauth-authorization-server` responde JSON.

No se necesitan `STUDIO_MCP_CLIENT_ID`, `STUDIO_MCP_CLIENT_SECRET` ni `STUDIO_MCP_REDIRECT_URI` en modo túnel. El servidor acepta CIMD directamente.

### 5. Arrancar el túnel

En otra terminal:

```powershell
$env:CONTROL_PLANE_API_KEY='sk-...'
$env:HARPOON_ALLOW_PLAINTEXT_HTTP='true'
C:\Users\pablo\tunnel-client\tunnel-client.exe init --mcp-server-url http://127.0.0.1:3188/mcp --profile studio-local --tunnel-id tunnel_XXXXXXXXXX
C:\Users\pablo\tunnel-client\tunnel-client.exe doctor --profile studio-local --explain
C:\Users\pablo\tunnel-client\tunnel-client.exe run --profile studio-local
```

El cliente se conecta a `api.openai.com` de salida. No abre puertos de entrada. Verificar que `doctor` no reporta errores.

### 6. Conectar desde ChatGPT

1. En la web de ChatGPT, ir a **Complementos** (Plugins).
2. Pulsar **+** → **Add custom MCP server**.
3. Nombre: `Noshe Trivia Studio (QA)`. Descripción: `Importación de concursos de trivia`.
4. En **Connection**, elegir **Tunnel** e introducir el `tunnel_id` (el mismo del paso 1).
5. No configurar OAuth manualmente; ChatGPT lo descubrirá desde `.well-known`.
6. Revisar las advertencias y aceptar.
7. Pulsar **Scan Tools**. Deben aparecer las doce herramientas.

### 7. Autorización OAuth

Al usar una herramienta por primera vez en una conversación, ChatGPT pedirá autorizar la conexión.

**Escenario esperado:** ChatGPT abre `http://127.0.0.1:3188/oauth/authorize` en el navegador del usuario. Como estás en la misma máquina, el navegador puede abrir esta URL. Aparece la pantalla de autorización de Studio con la cuenta del emulador de Firebase Auth.

**Si ChatGPT rechaza la URL HTTP:** El protocolo OAuth 2.1 exige HTTPS. Si la conexión falla en el paso de autorización:
1. Comprobar si el error indica un problema de URL o de protocolo.
2. Como alternativa, usar `next dev --experimental-https` para servir HTTPS local con certificado autofirmado. Cambiar el issuer a `https://127.0.0.1:3188`.
3. Si el certificado autofirmado causa problemas con Google Sign-In, la única opción es un despliegue HTTPS real (Vercel preview).
4. Registrar exactamente qué error muestra ChatGPT.

### 8. Verificación

| Paso | Acción en ChatGPT | Resultado esperado |
|---|---|---|
| 1 | Scan Tools desde la configuración | 12 herramientas con esquemas |
| 2 | «Muestra las mecánicas disponibles» | `studio_catalog` devuelve 37 + piloto |
| 3 | «Lee la guía de adaptadores, página 1» | `studio_guide` devuelve texto |
| 4 | «Reserva un borrador con requestId ensayo_chatgpt_001» | `studio_reserve` devuelve ID |
| 5 | «Guarda un concurso con una pregunta de Culturetas: ¿En qué año llegó Colón a América? Solución: 1492» | `studio_save` acepta el manifiesto |
| 6 | «Valida el borrador» | `studio_validate` devuelve revisión |
| 7 | «Confirma la importación con la revisión y evidencias» | `studio_confirm` devuelve `imported` |
| 8 | Abrir `http://127.0.0.1:3188` en el navegador con la cuenta del emulador | El concurso aparece en Mis concursos |
| 9 | «Reserva otro borrador y comprueba el historial» | `studio_history` ejecuta (`checked:true`) |
| 10 | Visitar `http://127.0.0.1:3188/oauth/authorize` y revocar | Las siguientes llamadas piden reautorización |

### Pasos que requieren tu intervención manual

1. **Crear el túnel** en platform.openai.com y anotar el `tunnel_id`.
2. **Obtener la API key** de la plataforma con permisos de túnel.
3. **Descargar** `tunnel-client` para Windows.
4. **Arrancar** los tres servicios (emuladores, Next.js, tunnel-client) en terminales separadas.
5. **Crear el complemento** en ChatGPT con el `tunnel_id`.
6. **Autorizar** la conexión OAuth cuando se solicite.
7. **Registrar** los resultados de cada paso de verificación.

### Si el túnel no está disponible

Si la plataforma de OpenAI no permite crear túneles con la cuenta actual (por ejemplo, si requiere un plan de API de pago o permisos específicos):

1. **Verificar requisitos.** La documentación no especifica un plan mínimo para túneles. Comprobar si la opción aparece en [platform.openai.com/settings/organization/tunnels](https://platform.openai.com/settings/organization/tunnels).
2. **Alternativa: Vercel preview.** Desplegar a un preview deployment de Vercel. Seguir el procedimiento de Vercel documentado más abajo. Requiere autorización del usuario y configuración de variables de entorno.
3. **Alternativa: HTTPS local.** Usar un servicio como [localhost.run](https://localhost.run) (`ssh -R 80:127.0.0.1:3188 nokey@localhost.run`) o Cloudflare Quick Tunnel. Estos servicios proporcionan una URL HTTPS temporal. Configurar `STUDIO_MCP_ISSUER` con esa URL y usar **Public endpoint** en ChatGPT en vez de Tunnel. No exponer puertos de Firebase Emulator directamente.

### Resultados pendientes

El usuario ya confirmó OAuth con emisor HTTP en loopback, catálogo, esquema, guías, dos importaciones, historial, Studio, Presentador, TV y participantes durante una partida. Se observó el par CIMD específico del callback descrito en la sección de identificación del cliente. Quedan por verificar o registrar:

- Proyección por HDMI de la sesión importada desde ChatGPT.
- Primera entrega real a `studio_file`, con archivo, host, validación y reproducción según el [plan de pruebas multimedia](TRIVIA_MEDIA_DESIGN.md#plan-de-validación-tras-elegir-una-vía).
- La versión del protocolo MCP que negocia ChatGPT.
- Si las escrituras piden confirmación y en qué casos.
- El dominio de descarga de archivos (si se prueba `studio_file`).

## Conexión mediante Vercel (alternativa sin túnel)

### Preparación del entorno

1. **Dominio y HTTPS.** Desplegar a Vercel desde una rama de pruebas o usar un preview deployment. La URL será `https://<subdominio>.vercel.app`. Anotar el dominio exacto.

2. **Firebase Auth.** Añadir el dominio de Vercel como dominio autorizado en la consola de Firebase (Authentication → Settings → Authorized domains). Sin esto, el popup de Google no funcionará.

3. **Variables de entorno en Vercel.** Configurar en el panel de Vercel (Settings → Environment Variables):

| Variable | Valor |
|---|---|
| `STUDIO_MCP_ISSUER` | `https://<subdominio>.vercel.app` (sin barra final) |
| `STUDIO_MCP_CLIENT_ID` | (vacío en producción si se usa solo CIMD) |
| `STUDIO_MCP_CLIENT_SECRET` | (vacío en producción si se usa solo CIMD, o generar uno si se configura cliente fijo) |
| `STUDIO_MCP_REDIRECT_URI` | (vacío en producción si se usa solo CIMD) |
| `STUDIO_MCP_FILE_HOSTS` | Dominio de archivos de ChatGPT (determinar durante la conexión) |
| Variables Firebase públicas | Las mismas que en producción |
| `CONTEST_FIREBASE_CLIENT_EMAIL` | Service account de servidor |
| `CONTEST_FIREBASE_PRIVATE_KEY` | Clave privada del service account |

No usar `NEXT_PUBLIC_` para los secretos MCP. No establecer indicadores de emulador en producción.

4. **Verificar descubrimiento.** Después del despliegue, comprobar que estos endpoints responden correctamente:
   ```
   curl https://<dominio>/.well-known/oauth-authorization-server
   curl https://<dominio>/.well-known/oauth-protected-resource
   ```

5. **Mantener el bloqueo de sorpresa.** Un Next compilado de producción no acepta emuladores ni habilita sorpresa. Las importaciones en producción solo admiten modo convencional.
