# Requisitos y diseño técnico

## 1. Alcance y decisiones

Base: siete usuarios fijos, Firebase y concurso de jerséis feos. Decisiones: acceso con email y contraseña mediante Firebase Auth; el propietario crea manualmente las cuentas, sin registro público; ranking 5/3/1; voto al participante; sin autovoto; resultados ocultos hasta el final; edición de votos hasta cierre; anonimato ante participantes; ediciones anuales. El propietario usa un único proyecto de producción en Spark y no autoriza Blaze. La carga de fotos se aplaza; la interfaz usará placeholders. El uso futuro de URL manuales es una propuesta no confirmada.

Reglas adoptadas: voto completo obligatorio, desempate por cantidad de votos de 5 y después de 3, empate compartido, galería visible a usuarios autenticados, estados manuales y cierre con menos de siete votantes permitido tras confirmación explícita. Juli es el administrador y también participa con los mismos derechos de voto. No se requieren fechas automáticas. No se implementan estrellas/likes en MVP.

## 2. Roles y permisos

| Acción                                      | Participante | Administrador               |
| ------------------------------------------- | ------------ | --------------------------- |
| Leer galería privada                        | Sí           | Sí                          |
| Gestionar fotos propias en participación    | Sí           | Sí                          |
| Votar y editar voto propio durante votación | Sí           | Sí                          |
| Leer votos ajenos                           | No           | Sí, solo durante `closed` y para calcular resultados |
| Consultar progreso global de votación       | No           | Sí, solo quién ha votado    |
| Moderar fotos                               | No           | Sí, antes de abrir votación |
| Cambiar fases y publicar resultados         | No           | Sí                          |
| Crear edición                               | No           | Sí                          |

Los operadores con acceso privilegiado al proyecto Firebase podrían acceder a datos internos. El anonimato se define frente a usuarios de la aplicación, no como anonimato criptográfico ante el operador.

## 3. Estados

`draft -> submission -> voting <-> closed -> results`.

- draft: configuración y alta de miembros.
- submission: cada usuario puede mantener 0–2 fotos, confirmar participación con al menos una y retirar la confirmación al editar.
- voting: galería congelada; solo los miembros activos pueden votar; solo candidaturas confirmadas con fotos válidas reciben votos.
- closed: votos congelados; el administrador puede reabrir la votación antes de publicar o calcular resultados desde su cliente.
- results: el administrador ha pulsado «Ver resultados»; se publican los agregados para todos y la fase queda cerrada definitivamente.

No se permite reabrir después de publicar resultados ni cambiar las reglas después de abrir la votación en el MVP. Antes de publicar, el administrador puede alternar entre `voting` y `closed`; las papeletas existentes se conservan y pueden editarse si se reabre. Crear otra edición para repetir un concurso ya publicado. Para abrir votación se exige que cada votante elegible tenga al menos tres candidaturas distintas de sí mismo disponibles. Los miembros activos pueden votar aunque no hayan presentado candidatura. Para cerrar con votos pendientes, mostrar aviso y requerir confirmación. Si no existen votos, no declarar ganador.

## 4. Requisitos funcionales y aceptación

| ID         | Requisito        | Criterio de aceptación                                                                                                                        |
| ---------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01    | Acceso privado   | Email y contraseña válidos generan una sesión Firebase; el propietario crea las cuentas y no hay autorregistro.                               |
| AUTH-02    | Autorización     | Una cuenta deshabilitada o ajena no accede a datos ni operaciones.                                                                            |
| AUTH-03    | Credenciales     | Firebase Auth gestiona las contraseñas; la aplicación no las guarda ni las registra. Los errores no revelan datos privados de la cuenta.      |
| PHOTO-01   | Dos fotos máximo | Una tercera foto se rechaza incluso por llamada directa o concurrente.                                                                        |
| PHOTO-02   | Formato          | JPEG/PNG/WebP de entrada; normalizar a WebP, máximo 1600 px, objetivo 500 KB y máximo almacenado 2 MiB por foto. Rechazar contenido inválido. |
| PHOTO-03   | Edición          | Propietario puede subir, sustituir y borrar durante submission.                                                                               |
| PHOTO-04   | Privacidad       | Imágenes privadas, sin URLs de descarga permanentes públicas; lectura autenticada.                                                            |
| PHOTO-05   | Congelación      | Tras abrir voting no se modifican las fotos oficiales.                                                                                        |
| VOTE-01    | Papeleta         | Exactamente tres IDs distintos con puntuaciones 5/3/1, sin autovoto, candidaturas válidas.                                                    |
| VOTE-02    | Unicidad         | Un documento por votante y edición; modificación sustituye la papeleta completa.                                                              |
| VOTE-03    | Cierre           | Security Rules rechaza escrituras tras cierre incluso con peticiones concurrentes; el administrador puede reabrir antes de publicar.            |
| VOTE-04    | Privacidad       | Durante `voting`, cada usuario solo lee su papeleta. En `closed`, solo el administrador puede leerlas para agregarlas; la UI no las muestra individualmente. |
| ADMIN-01   | Fases            | Solo administrador autorizado puede ejecutar transiciones válidas.                                                                            |
| ADMIN-02   | Progreso         | Lista de candidaturas confirmadas y votantes que han completado la papeleta, sin puntuaciones.                                                |
| RESULT-01  | Recuento         | El cliente administrador calcula determinísticamente sobre papeletas congeladas; el recuento no se verifica en servidor.                     |
| RESULT-02  | Publicación      | Al pulsar «Ver resultados», publicar solo agregados para todos y cambiar atómicamente a `results`; antes nadie obtiene el ranking.              |
| RESULT-03  | Empates          | Orden por puntos, cantidad de 5, cantidad de 3; empate restante comparte puesto.                                                              |
| EDITION-01 | Ediciones        | Datos separados por contestId; acceso solo a miembros de esa edición.                                                                         |
| UI-01      | Móvil            | Flujo completo utilizable desde móvil; botones accesibles, estados de carga y error.                                                          |

## 5. Votación y cálculo

Una papeleta completa distribuye 9 puntos. Con siete votantes: 21 asignaciones y 63 puntos. Máximo individual: 30 puntos (seis votos de cinco). Si votan N personas, la suma debe ser 9 × N. Los participantes inscritos sin votos aparecen con cero. Usar ranking de competición (1, 1, 3) cuando se comparte puesto; adaptar podio a empates. No usar orden alfabético para declarar un vencedor.

Definir interfaz de estrategia con `validateBallot`, `aggregate` y `compareResults`. Implementar únicamente `ranking`; rechazar modos no implementados. Estrellas y likes requerirán reglas y pruebas propias antes de habilitarse.

## 6. Modelo Firestore

Todos los IDs de usuario son UID estables de Firebase Auth. Los nombres no se usan como claves de autorización.

```text
users/{uid}                         # nombre, active; gestión manual por la propietaria
contests/{contestId}                # name, year, status, votingMode, config
  members/{uid}                     # role, active, displayNameSnapshot
  entries/{uid}                     # photos (slots), submitted, updatedAt
  votes/{uid}                       # mode, selections, updatedAt; acceso según fase y rol
  votingProgress/{uid}              # submitted, updatedAt (solo admin/propio)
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

Ejemplo de candidatura:

```json
{
  "userId": "u1",
  "photos": [{ "slot": 1, "storagePath": "contests/2026/u1/1.webp" }],
  "submitted": true
}
```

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

Proyecto Firebase `concursonavidad`, confirmado por el propietario. Firestore está inicializado en Standard, base `(default)`, región Madrid (`europe-southwest1`) y modo Production. Las reglas locales están implementadas para el acceso de concurso y votos, pero no se han validado ni desplegado; las reglas activas en producción siguen denegando todo. El proyecto permanece en Spark y no se autoriza Blaze. Cloud Storage for Firebase y Cloud Functions requieren Blaze; no están disponibles en el plan elegido. La carga de fotos se aplaza. El uso futuro de URL manuales es una propuesta no confirmada. Usar Email/Password de Firebase Auth, sin registro público. El propietario crea manualmente las siete cuentas. No guardar contraseñas en Firestore, logs o Git. App Check como capa adicional tras probarlo; no sustituye autenticación ni autorización.

### Operaciones sin Cloud Functions

Firestore Security Rules puede comprobar identidad, membresía, campos y estados de documentos, y `getAfter()` puede validar escrituras atómicas. No es un backend de ejecución general y no puede verificar el resultado de una agregación arbitraria del navegador. La decisión aprobada para permanecer en Spark es permitir al administrador consultar las papeletas solo durante `closed`, agregarlas en el cliente y, al pulsar «Ver resultados», publicar el documento agregado y cambiar el concurso a `results`. El recuento depende de que el cliente administrador actúe correctamente; una regla puede limitar quién lo publica, pero no demostrar que el ranking publicado sea correcto. Esta es una concesión explícita frente al requisito inicial de no confiar en el cliente.

Flujo aprobado:

1. Durante `voting`, cada miembro activo puede leer y sustituir únicamente su papeleta. Otros miembros no pueden leerla.
2. Al pasar a `closed`, se congelan las papeletas. Solo el administrador puede consultar todas para el cálculo; la interfaz no debe mostrar papeletas individuales.
3. Mientras no se haya publicado, el administrador puede reabrir `voting`; las papeletas se conservan y pueden editarse.
4. «Ver resultados» calcula en el cliente administrador y publica solo agregados; la transacción comprueba que el concurso sigue `closed` y cambia el estado a `results`. Los agregados pasan a ser visibles para todos y `results` no puede reabrirse.

Las reglas de Firestore en producción siguen denegando todo y deben permanecer así hasta validar y aprobar el archivo local. No desplegar Functions ni habilitar Blaze. Los votos y cambios de fase deben operar de forma atómica; no aceptar rol, UID del actor, puntuaciones finales ni fecha de cierre proporcionados como autoridad por el cliente. La identidad procede de Auth y los roles de documentos de membresía que los clientes no pueden modificar.

Diseño de fotos aplazado: no implementar subida ni almacenamiento. La interfaz mostrará placeholders. El posible uso de URL manuales aún no está aprobado; antes de implementarlo habrá que decidir privacidad, validación y origen de las imágenes.

Firestore: denegar por defecto, comprobar usuario activo y membresía, y permitir solo lecturas explícitamente autorizadas. Las reglas deberán validar papeletas, fase y transiciones, pero no podrán garantizar que la suma del navegador admin sea correcta. El resultado publicado es visible para todos y no es reabrible.

## 8. Pantallas

- `/login`: email y contraseña, error genérico, estado de carga; sin registro público.
- `/`: estado actual, mi candidatura y acción principal.
- `/gallery`: tarjetas de participantes con una o dos fotos, ampliación accesible.
- `/vote`: tres selecciones de 5/3/1, revisión, confirmación y edición.
- `/results`: podio adaptable a empates, ranking completo y fotos ganadoras.
- `/admin`: fases, progreso, moderación previa, recuento y publicación.

Tema navideño, diseño mobile-first, navegación simple, etiquetas accesibles, contraste y reducción de animaciones. Confeti opcional.

## 9. Pruebas y definición de terminado

El propietario hará las pruebas manualmente; no iniciar emuladores ni escribir datos ficticios o hacer pruebas destructivas en el único proyecto de producción. Las reglas de voto, cierre y publicación deberán revisarse antes de habilitar esas funciones.

MVP listo cuando pasan tests/lint/typecheck/build, la propietaria ha revisado y validado manualmente el flujo completo con las reglas desplegadas, y el recuento coincide con las papeletas. No introducir datos ficticios ni ejecutar pruebas destructivas en producción.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario crea manualmente las siete cuentas; no hay autorregistro.
- Plan y alcance: un único proyecto de producción `concursonavidad`, Spark y nunca Blaze. Fotos aplazadas; placeholders por ahora. Las URL manuales son una propuesta pendiente.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- El administrador puede cerrar y reabrir la votación antes de publicar resultados. Solo durante `closed` puede leer todas las papeletas; otros miembros no pueden leer votos ajenos.
- Al pulsar «Ver resultados», el cliente administrador suma las papeletas y publica inmediatamente solo agregados para todos. Se acepta que Firestore Rules no pueden verificar ese cálculo; después de publicar, `results` es final y no se puede reabrir.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
