# Requisitos y diseño técnico

## 1. Alcance y decisiones

Base: siete usuarios fijos, Firebase y una única edición del concurso de jerséis feos, correspondiente a 2026. Decisiones: acceso con email y contraseña mediante Firebase Auth; el propietario crea manualmente las cuentas, sin registro público; ranking 5/3/1; voto al participante; sin autovoto; resultados ocultos hasta el final; edición de votos hasta cierre; anonimato ante participantes. No se contempla crear ni gestionar ediciones de otros años. El propietario usa un único proyecto de producción en Spark y no autoriza Blaze. Los usuarios no subirán fotos: la propietaria añadirá manualmente hasta dos imágenes por participante como archivos estáticos del sitio o URLs. Hasta que estén disponibles, se mostrarán placeholders. Se acepta que una imagen pueda abrirse directamente si alguien conoce su URL; el acceso autenticado a la aplicación no vuelve privados esos archivos.

Reglas adoptadas: voto completo obligatorio, desempate por cantidad de votos de 5 y después de 3, empate compartido, galería visible a usuarios autenticados, estados manuales y cierre con menos de siete votantes permitido tras confirmación explícita. Juli es el administrador y también participa con los mismos derechos de voto. La votación no tiene fecha de cierre automática: permanece abierta hasta que el administrador pulsa el control de cierre. No se implementan estrellas/likes en MVP.

## 2. Roles y permisos

| Acción                                      | Participante | Administrador                                        |
| ------------------------------------------- | ------------ | ---------------------------------------------------- |
| Ver galería dentro de la aplicación         | Sí           | Sí                                                   |
| Añadir o cambiar fotos                      | No           | Manualmente en el contenido/configuración web        |
| Votar y editar voto propio durante votación | Sí           | Sí                                                   |
| Leer votos ajenos                           | No           | Sí, solo durante `closed` y para calcular resultados |
| Consultar progreso global de votación       | No           | Sí, solo quién ha votado                             |
| Moderar fotos subidas por usuarios          | No           | No aplica                                            |
| Cambiar fases y publicar resultados         | No           | Sí                                                   |
| Crear otras ediciones                       | No           | Fuera de alcance                                     |

Los operadores con acceso privilegiado al proyecto Firebase podrían acceder a datos internos. El anonimato se define frente a usuarios de la aplicación, no como anonimato criptográfico ante el operador.

## 3. Estados

`draft -> submission -> voting <-> closed -> results`.

- draft: configuración y alta de miembros.
- submission: la propietaria mantiene manualmente 0–2 imágenes por participante; Inicio muestra el carrusel y placeholders si faltan fotos. No hay confirmación de candidatura.
- voting: la interfaz ofrece como destinatarios miembros activos con fotos configuradas; solo los miembros activos pueden votar. La fase sigue abierta sin límite de tiempo hasta el cierre explícito del administrador.
- closed: votos congelados; el administrador puede reabrir la votación antes de publicar o calcular resultados desde su cliente.
- results: el administrador ha pulsado «Ver resultados»; se publican los agregados para todos. Desde administración puede retirar la publicación, que borra los agregados y devuelve la edición a `closed`.

El administrador puede retirar resultados publicados para volver a `closed` y después reabrir la votación. Esta acción no puede borrar información que los participantes ya hayan visto o guardado. Antes de publicar, el administrador puede alternar entre `voting` y `closed`; las papeletas existentes se conservan y pueden editarse si se reabre. No se incluyen ediciones adicionales. Para abrir votación se exige que cada votante elegible tenga al menos tres miembros distintos de sí mismo con fotos configuradas. Los miembros activos pueden votar aunque no tengan fotos. Para cerrar con votos pendientes, mostrar aviso y requerir confirmación. Si no existen votos, no declarar ganador.

## 4. Requisitos funcionales y aceptación

| ID        | Requisito          | Criterio de aceptación                                                                                                                                            |
| --------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01   | Acceso privado     | Email y contraseña válidos generan una sesión Firebase; el propietario crea las cuentas y no hay autorregistro.                                                   |
| AUTH-02   | Autorización       | Una cuenta deshabilitada o ajena no accede a datos ni operaciones.                                                                                                |
| AUTH-03   | Credenciales       | Firebase Auth gestiona las contraseñas; la aplicación no las guarda ni las registra. Los errores no revelan datos privados de la cuenta.                          |
| PHOTO-01  | Dos fotos máximo   | La configuración manual admite como máximo dos imágenes por participante.                                                                                         |
| PHOTO-02  | Mostrar imágenes   | Se pueden usar archivos estáticos del sitio o URLs de imagen; si falta o falla una imagen, se muestra un placeholder. No se comprimen ni procesan.                |
| PHOTO-03  | Edición manual     | La propietaria añade, sustituye o retira imágenes en el contenido/configuración del sitio; no existe carga desde la aplicación.                                   |
| PHOTO-04  | Acceso a imágenes  | Se acepta acceso directo público a los archivos o URLs si alguien conoce el enlace; la autenticación protege las páginas y datos de la app, no la imagen por URL. |
| PHOTO-05  | Congelación        | Tras abrir `voting` no se modifican las imágenes oficiales de esa edición.                                                                                        |
| VOTE-01   | Papeleta           | Exactamente tres IDs distintos con puntuaciones 5/3/1, sin autovoto; la UI limita destinatarios a miembros activos con fotos configuradas.                        |
| VOTE-02   | Unicidad           | Un documento por votante y edición; modificación sustituye la papeleta completa.                                                                                  |
| VOTE-03   | Cierre             | Security Rules rechaza escrituras tras cierre incluso con peticiones concurrentes; el administrador puede reabrir antes de publicar.                              |
| VOTE-04   | Privacidad         | Durante `voting`, cada usuario solo lee su papeleta. En `closed`, solo el administrador puede leerlas para agregarlas; la UI no las muestra individualmente.      |
| ADMIN-01  | Fases              | Solo administrador autorizado puede ejecutar transiciones válidas.                                                                                                |
| ADMIN-02  | Progreso           | Muestra miembros activos y quién ha completado la papeleta, sin puntuaciones.                                                                                     |
| RESULT-01 | Recuento           | El cliente administrador calcula determinísticamente sobre papeletas congeladas; el recuento no se verifica en servidor.                                          |
| RESULT-02 | Publicación        | Al pulsar «Ver resultados», publicar solo agregados para todos y cambiar atómicamente a `results`; antes nadie obtiene el ranking.                                |
| RESULT-03 | Empates            | Orden por puntos, cantidad de 5, cantidad de 3; empate restante comparte puesto.                                                                                  |
| RESULT-04 | Retirar resultados | Solo el administrador puede borrar los agregados publicados y volver a `closed` atómicamente; después puede reabrir la votación.                                  |
| UI-01     | Móvil              | Flujo completo utilizable desde móvil; botones accesibles, estados de carga y error.                                                                              |

## 5. Votación y cálculo

Una papeleta completa distribuye 9 puntos. Con siete votantes: 21 asignaciones y 63 puntos. Máximo individual: 30 puntos (seis votos de cinco). Si votan N personas, la suma debe ser 9 × N. Los participantes inscritos sin votos aparecen con cero. Usar ranking de competición (1, 1, 3) cuando se comparte puesto; adaptar podio a empates. No usar orden alfabético para declarar un vencedor.

Definir interfaz de estrategia con `validateBallot`, `aggregate` y `compareResults`. Implementar únicamente `ranking`; rechazar modos no implementados. Estrellas y likes requerirán reglas y pruebas propias antes de habilitarse.

## 6. Modelo Firestore

Todos los IDs de usuario son UID estables de Firebase Auth. Los nombres no se usan como claves de autorización.

```text
users/{uid}                         # nombre, active; gestión manual por la propietaria
contests/{contestId}                # name, year, status, votingMode, config
  members/{uid}                     # role, active, displayNameSnapshot
  votes/{uid}                       # mode, selections, updatedAt; acceso según fase y rol
  votingProgress/{uid}              # submitted (solo admin/propio)
  results/final                     # agregados calculados por cliente admin y publicados
```

Ejemplo de concurso:

```json
{
  "name": "Concursazo navideño",
  "year": 2026,
  "status": "submission",
  "votingMode": "ranking",
  "maxParticipants": 7,
  "maxPhotosPerUser": 2,
  "rankingPoints": [5, 3, 1],
  "allowSelfVoting": false,
  "allowVoteEditing": true
}
```

Las fotos no se guardan en Firestore. Vite descubre automáticamente hasta dos imágenes compatibles por participante en `src/assets/participants/{name}/` al compilar; las URLs remotas se escriben como cadenas en `src/features/entries/participantPhotos.ts`. Los archivos y URLs pueden ser accesibles públicamente aunque la aplicación requiera autenticación. No hay documentos de candidatura: el carrusel muestra miembros activos y la interfaz solo ofrece como destinatarios de voto a miembros con fotos configuradas.

Rules no puede comprobar si el proyecto contiene fotos locales. Para votar exige que cada destinatario sea otro usuario activo y miembro activo de la edición; un cliente manipulado podría votar por un miembro activo sin fotos. Esta limitación está aceptada porque la propietaria mantiene manualmente las imágenes oficiales.

Los documentos `votes/{uid}` y `votingProgress/{uid}` se crean automáticamente al confirmar la papeleta; no deben prepararse manualmente en Firestore.

Ejemplo de papeleta (ID del documento: u1):

```json
{
  "voterId": "u1",
  "mode": "ranking",
  "selections": [
    { "targetUserId": "u2", "value": 5 },
    { "targetUserId": "u3", "value": 3 },
    { "targetUserId": "u4", "value": 1 }
  ]
}
```

Usar timestamps del servidor. Resultados: `totalBallots`, `computedAt`, `publishedAt`, `votingMode`, `ranking` con `userId`, `points`, `count5`, `count3`, `count1`, `position`; publicar solo estos agregados. El administrador puede inspeccionar las papeletas desde las herramientas del cliente durante `closed`, aunque la UI no las presente individualmente. Los recuentos por tipo pueden omitirse de la UI si se desea reducir inferencias sobre votos en un grupo pequeño.

## 7. Arquitectura y seguridad

Proyecto Firebase `concursonavidad`, confirmado por el propietario. Firestore está inicializado en Standard, base `(default)`, región Madrid (`europe-southwest1`) y modo Production. La propietaria confirma que las reglas desplegadas coinciden con las locales. La validación manual de todos los permisos sigue pendiente. El proyecto permanece en Spark y no se autoriza Blaze. No se usará Cloud Storage ni Cloud Functions para fotos: la propietaria incorporará manualmente archivos estáticos o URLs de imágenes al sitio, con acceso directo público por URL aceptado. Usar Email/Password de Firebase Auth, sin registro público. El propietario crea manualmente las siete cuentas. No guardar contraseñas en Firestore, logs o Git. App Check como capa adicional tras probarlo; no sustituye autenticación ni autorización.

### Operaciones sin Cloud Functions

Firestore Security Rules puede comprobar identidad, membresía, campos y estados de documentos, y `getAfter()` puede validar escrituras atómicas. No es un backend de ejecución general y no puede verificar el resultado de una agregación arbitraria del navegador. La decisión aprobada para permanecer en Spark es permitir al administrador consultar las papeletas solo durante `closed`, agregarlas en el cliente y, al pulsar «Ver resultados», publicar el documento agregado y cambiar el concurso a `results`. El recuento depende de que el cliente administrador actúe correctamente; una regla puede limitar quién lo publica, pero no demostrar que el ranking publicado sea correcto. Esta es una concesión explícita frente al requisito inicial de no confiar en el cliente.

Flujo aprobado:

1. Durante `voting`, cada miembro activo puede leer y sustituir únicamente su papeleta. Otros miembros no pueden leerla. No hay cierre automático.
2. Solo el administrador puede cerrar mediante el botón de `/admin`; si quedan participantes sin votar, se advierte y se pide confirmación.
3. Al pasar a `closed`, se congelan las papeletas. Solo el administrador puede consultar todas para el cálculo; la interfaz no debe mostrar papeletas individuales.
4. Mientras esté `closed`, el administrador puede reabrir `voting`; las papeletas se conservan y pueden editarse.
5. «Ver resultados» calcula en el cliente administrador y publica solo agregados; la transacción comprueba que el concurso sigue `closed` y cambia el estado a `results`.
6. Desde `results`, «Deshacer publicación» borra `results/final` y vuelve a `closed` en una única transacción. Después se puede reabrir la votación. No se puede retirar lo que los participantes ya hayan visto o guardado.

Las reglas locales de Firestore no se han probado con emuladores ni desplegado desde este repositorio; no desplegar cambios sin autorización expresa. No desplegar Functions ni habilitar Blaze. Los votos y cambios de fase deben operar de forma atómica; no aceptar rol, UID del actor, puntuaciones finales ni fecha de cierre proporcionados como autoridad por el cliente. La identidad procede de Auth y los roles de documentos de membresía que los clientes no pueden modificar.

Las reglas locales validan que los destinatarios del voto sean otros usuarios y miembros activos, pero no pueden conocer los assets locales. El sitio filtra los miembros sin fotos configuradas. Un cliente modificado puede intentar votar por un miembro activo sin fotos; esta limitación queda aceptada.

Diseño de fotos aprobado: no implementar carga de usuarios, compresión ni almacenamiento Firebase. La propietaria añadirá archivos estáticos a las carpetas de participantes; Vite los descubrirá al compilar. Se permiten URLs en configuración explícita, con un máximo de dos fuentes por participante. Hasta tener imágenes, mostrar placeholders. Los archivos y URLs pueden ser accesibles públicamente aunque la aplicación requiera autenticación.

Firestore: denegar por defecto, comprobar usuario activo y membresía, y permitir solo lecturas explícitamente autorizadas. Las reglas deberán validar papeletas, fase y transiciones, pero no podrán garantizar que la suma del navegador admin sea correcta. El resultado publicado es visible para todos; solo el administrador puede retirarlo, borrando el agregado y volviendo a `closed` de forma atómica.

## 8. Pantallas

- `/login`: email y contraseña, error genérico, estado de carga; sin registro público.
- `/`: estado actual y carrusel de participantes con una o dos fotos. Durante `voting`, los botones de 5/3/1 actualizan la papeleta visible. «Votar» guarda la primera papeleta completa y pide confirmación antes de reemplazar una ya guardada.
- `/gallery` y `/vote`: redirigen a Inicio; fotos y voto se presentan en una sola página.
- `/results`: podio adaptable a empates, ranking completo y fotos ganadoras.
- `/admin`: desde `draft`, iniciar preparativos (`submission`); después abrir votación cuando haya suficientes destinatarios con fotos, cerrarla y reabrirla antes de publicar resultados.

Tema navideño, diseño mobile-first, navegación simple, etiquetas accesibles, contraste y reducción de animaciones. Confeti opcional.

## 9. Pruebas y definición de terminado

El propietario hará las pruebas manualmente; no iniciar emuladores ni escribir datos ficticios o hacer pruebas destructivas en el único proyecto de producción. Las reglas de voto, cierre y publicación deberán revisarse antes de habilitar esas funciones.

MVP listo cuando pasan tests/lint/typecheck/build, la propietaria ha revisado y validado manualmente el flujo completo con las reglas desplegadas, y el recuento coincide con las papeletas. No introducir datos ficticios ni ejecutar pruebas destructivas en producción.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario crea manualmente las siete cuentas; no hay autorregistro.
- Plan y alcance: un único proyecto de producción `concursonavidad`, Spark y nunca Blaze. Sin carga de fotos por usuarios ni almacenamiento Firebase; la propietaria añadirá manualmente archivos estáticos o URLs (máximo dos por participante). Se acepta que las imágenes sean accesibles por URL; placeholders hasta que estén disponibles.
- Pueden votar miembros activos sin fotos; solo reciben votos miembros activos con fotos configuradas en la UI. Rules no puede comprobar los assets locales. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- El administrador puede cerrar y reabrir la votación antes de publicar resultados. Solo durante `closed` puede leer todas las papeletas; otros miembros no pueden leer votos ajenos.
- Al pulsar «Ver resultados», el cliente administrador suma las papeletas y publica inmediatamente solo agregados para todos. Se acepta que Firestore Rules no pueden verificar ese cálculo. La administradora puede retirar la publicación para volver a `closed` y luego reabrir; esto no borra información ya vista o guardada.
- Las imágenes de las carpetas se descubren al compilar; Rules no puede comprobar su presencia. La interfaz filtra miembros sin fotos y la propietaria mantiene las imágenes oficiales manualmente.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.

## Decisiones confirmadas — 04/12/2026

- La votación no tiene duración automática; solo la administradora puede cerrarla desde el control de `/admin`, con aviso y confirmación si faltan votos.
