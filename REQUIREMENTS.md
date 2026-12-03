# Requisitos y diseño técnico

## 1. Alcance y decisiones

Base: siete usuarios fijos, máximo dos fotos por persona, Firebase, concurso de jerséis feos. Decisiones: acceso con email y contraseña mediante Firebase Auth; el propietario crea manualmente las cuentas, sin registro público; ranking 5/3/1; voto al participante; sin autovoto; resultados ocultos hasta el final; edición de votos hasta cierre; anonimato ante participantes; ediciones anuales; Firebase Storage (Blaze). Confirmado el 03/12/2026.

Reglas adoptadas: voto completo obligatorio, desempate por cantidad de votos de 5 y después de 3, empate compartido, galería visible a usuarios autenticados, estados manuales y cierre con menos de siete votantes permitido tras confirmación explícita. Juli es el administrador y también participa con los mismos derechos de voto. No se requieren fechas automáticas. No se implementan estrellas/likes en MVP.

## 2. Roles y permisos

| Acción                                      | Participante | Administrador               |
| ------------------------------------------- | ------------ | --------------------------- |
| Leer galería privada                        | Sí           | Sí                          |
| Gestionar fotos propias en participación    | Sí           | Sí                          |
| Votar y editar voto propio durante votación | Sí           | Sí                          |
| Leer votos ajenos                           | No           | No                          |
| Consultar progreso global de votación       | No           | Sí, solo quién ha votado    |
| Moderar fotos                               | No           | Sí, antes de abrir votación |
| Cambiar fases y publicar resultados         | No           | Sí                          |
| Crear edición                               | No           | Sí                          |

Los operadores con acceso privilegiado al proyecto Firebase podrían acceder a datos internos. El anonimato se define frente a usuarios de la aplicación, no como anonimato criptográfico ante el operador.

## 3. Estados

`draft -> submission -> voting -> closed -> results`.

- draft: configuración y alta de miembros.
- submission: cada usuario puede mantener 0–2 fotos, confirmar participación con al menos una y retirar la confirmación al editar.
- voting: galería congelada; solo los miembros activos pueden votar; solo candidaturas confirmadas con fotos válidas reciben votos.
- closed: votos congelados; cálculo privado de resultados.
- results: publicación de clasificación definitiva.

No se permiten retrocesos ni cambiar las reglas después de abrir la votación en el MVP. Crear otra edición para repetir el concurso. Para abrir votación se exige que cada votante elegible tenga al menos tres candidaturas distintas de sí mismo disponibles. Los miembros activos pueden votar aunque no hayan presentado candidatura. Para cerrar con votos pendientes, mostrar aviso y requerir confirmación. Si no existen votos, no declarar ganador.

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
| VOTE-03    | Cierre           | El servidor rechaza escrituras tras cierre incluso con peticiones concurrentes.                                                               |
| VOTE-04    | Secreto          | Solo se puede leer el voto propio; la UI de administración no muestra votos individuales.                                                     |
| ADMIN-01   | Fases            | Solo administrador autorizado puede ejecutar transiciones válidas.                                                                            |
| ADMIN-02   | Progreso         | Lista de candidaturas confirmadas y votantes que han completado la papeleta, sin puntuaciones.                                                |
| RESULT-01  | Recuento         | Cálculo determinista en servidor sobre votos válidos congelados; no confiar en el cliente.                                                    |
| RESULT-02  | Publicación      | Nadie obtiene el ranking antes de results; publicar solo agregados.                                                                           |
| RESULT-03  | Empates          | Orden por puntos, cantidad de 5, cantidad de 3; empate restante comparte puesto.                                                              |
| EDITION-01 | Ediciones        | Datos separados por contestId; acceso solo a miembros de esa edición.                                                                         |
| UI-01      | Móvil            | Flujo completo utilizable desde móvil; botones accesibles, estados de carga y error.                                                          |

## 5. Votación y cálculo

Una papeleta completa distribuye 9 puntos. Con siete votantes: 21 asignaciones y 63 puntos. Máximo individual: 30 puntos (seis votos de cinco). Si votan N personas, la suma debe ser 9 × N. Los participantes inscritos sin votos aparecen con cero. Usar ranking de competición (1, 1, 3) cuando se comparte puesto; adaptar podio a empates. No usar orden alfabético para declarar un vencedor.

Definir interfaz de estrategia con `validateBallot`, `aggregate` y `compareResults`. Implementar únicamente `ranking`; rechazar modos no implementados. Estrellas y likes requerirán reglas y pruebas propias antes de habilitarse.

## 6. Modelo Firestore

Todos los IDs de usuario son UID estables de Firebase Auth. Los nombres no se usan como claves de autorización.

```text
users/{uid}                         # nombre, active; escritura solo servidor
contests/{contestId}                # name, year, status, votingMode, config
  members/{uid}                     # role, active, displayNameSnapshot
  entries/{uid}                     # photos (slots), submitted, updatedAt
  votes/{uid}                       # mode, selections, updatedAt
  votingProgress/{uid}              # submitted, updatedAt (solo admin/propio)
  privateResults/final              # resultado calculado, solo servidor
  results/final                     # agregados publicados, solo lectura autorizada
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

Usar timestamps del servidor. Resultados: `totalBallots`, `computedAt`, `publishedAt`, `votingMode`, `ranking` con `userId`, `points`, `count5`, `count3`, `count1`, `position`; no publicar papeletas. Los recuentos por tipo pueden omitirse de la UI si se desea reducir inferencias sobre votos en un grupo pequeño.

## 7. Arquitectura y seguridad

Proyecto Firebase `concursonavidad`, confirmado por el propietario. Firestore está inicializado en Standard, base `(default)`, región Madrid (`europe-southwest1`) y modo Production; las reglas iniciales deniegan todo. Frontend Vercel; Firebase Auth, Firestore, Storage y Functions. Firestore y Functions de segunda generación en Madrid (europe-southwest1); comprobar disponibilidad de Storage antes de crear el bucket. No se presupone residencia exclusiva en España para Auth ni Vercel. Usar Email/Password de Firebase Auth, sin registro público. El propietario crea manualmente las siete cuentas. No guardar contraseñas en Firestore, logs o Git. App Check como capa adicional tras probarlo; no sustituye autenticación ni autorización.

Funciones propuestas:

| Función                | Responsabilidad                                                              |
| ---------------------- | ---------------------------------------------------------------------------- |
| setPhoto / deletePhoto | Autorizar propietario, validar contenido y fase, gestionar slots y limpieza. |
| confirmEntry           | Confirmar candidatura con fotos válidas.                                     |
| submitBallot           | Validar papeleta y escribir voto + progreso en transacción.                  |
| advanceContest         | Verificar rol y transición; congelar candidaturas al abrir votación.         |
| computeResults         | Solo admin, estado closed; cálculo privado e idempotente.                    |
| publishResults         | Publicar agregados y cambiar estado en transacción.                          |
| createContest          | Crear edición y miembros con máximo siete.                                   |

Diseño de fotos: subir archivo a zona temporal privada con nombre único y tamaño acotado, llamar a Function para decodificar/validar/normalizar, registrar referencia de versión inmutable en uno de dos slots y limpiar archivos no referenciados. Las rutas canónicas del ejemplo son ilustrativas; usar sufijo de versión en producción para evitar sobrescribir imágenes ya congeladas. La transacción de finalización debe releer estado y candidatura; si coincide con apertura de votación, o se confirma antes o se rechaza. Los blobs temporales no cuentan como fotos oficiales y requieren limpieza y límites de abuso. No permitir escritura cliente en rutas oficiales. Leer imágenes mediante SDK autenticado (getBlob/getBytes, CORS configurado si procede) y URL de objeto local revocable, no getDownloadURL para material privado.

Firestore: denegar por defecto, comprobar usuario activo y membresía; permitir solo lecturas explícitas; todas las mutaciones de negocio por Functions. Storage: lectura oficial limitada a miembros activos, escritura cliente únicamente temporal bajo UID propio y fase submission; verificar estado/membresía mediante reglas y probar integración. No permitir lectura pública de credenciales, intentos, papeletas de terceros, resultados privados ni blobs temporales ajenos. El Admin SDK omite reglas: cada Function debe aplicar autorización y validación propias.

Las transacciones de voto y cambio de fase deben leer el mismo documento de concurso para resolver carreras. Cálculo solo tras cierre; publicación atómica, repetición segura. No aceptar rol, UID del actor, puntuaciones finales ni fecha de cierre proporcionados como autoridad por el cliente.

## 8. Pantallas

- `/login`: email y contraseña, error genérico, estado de carga; sin registro público.
- `/`: estado actual, mi candidatura y acción principal.
- `/gallery`: tarjetas de participantes con una o dos fotos, ampliación accesible.
- `/vote`: tres selecciones de 5/3/1, revisión, confirmación y edición.
- `/results`: podio adaptable a empates, ranking completo y fotos ganadoras.
- `/admin`: fases, progreso, moderación previa, recuento y publicación.

Tema navideño, diseño mobile-first, navegación simple, etiquetas accesibles, contraste y reducción de animaciones. Confeti opcional.

## 9. Pruebas y definición de terminado

Unitarias: papeletas inválidas, desempates, cero votos, suma de puntos, transiciones. Integración con emuladores: credenciales incorrectas, acceso ajeno, usuario inactivo, autovoto, puntos repetidos, tercera foto, carrera foto/apertura, carrera voto/cierre, publicación anticipada, aislamiento entre ediciones. E2E manual o automatizado: siete usuarios, edición completa, cambios de voto, móvil y errores de red. Verificar que archivos privados no se obtienen sin sesión y que no hay secretos en el bundle.

MVP terminado cuando se completa una edición de prueba con siete cuentas, pasan tests/lint/typecheck/build, se despliegan reglas restrictivas y el recuento coincide con las papeletas esperadas.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario crea manualmente las siete cuentas; no hay autorregistro.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
