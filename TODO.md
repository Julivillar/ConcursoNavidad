# ToDo y plan de desarrollo

Las decisiones completadas se marcan a continuación; la implementación sigue pendiente. Ejecutar por orden, validar cada fase y actualizar los checkboxes únicamente tras comprobar su cumplimiento. P0 = necesario para MVP; P1 = mejora posterior. Los identificadores de requisitos se encuentran en REQUIREMENTS.md.

## Fase 0 — Definición (P0)

- [x] D01a Confirmar participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas.
- [x] D01b Confirmar identidad del administrador: Juli (también participante).
- [x] D02 Confirmar autenticación Email/Password de Firebase, creación manual de cuentas, desempate, elegibilidad por membresía activa y foto configurada localmente, y cierre incompleto.
- [x] D03 Definir nombre del sitio: Concursazo navideño; tema navideño.
- [x] D04a Elegir región preferida: Madrid (europe-southwest1).

**Salida:** decisiones registradas; ningún bloqueo funcional sin resolver.

## Fase 1 — Base del proyecto (P0)

- [x] D04b Confirmar un único proyecto de producción (`concursonavidad`) y plan Spark, sin Blaze.

- [x] I01 Inicializar Git, React, TypeScript, Vite y npm; fijar versiones y lockfile.
- [x] I02 Configurar Tailwind, React Router, ESLint, Prettier, Zod y Vitest/RTL.
- [x] I03 Crear layout responsive, navegación, componentes de carga/error y rutas.
- [x] I04 Inicializar Firebase CLI, Functions TypeScript, Firestore, Auth y Storage.
- [ ] I05 Validar manualmente los permisos de `firestore.rules` como parte de S06. Las reglas desplegadas coinciden con las locales y el acceso autorizado ya se probó. Revisión estática completada en S01.
- [x] I06 Crear .env.example, .gitignore y scripts dev, emulators, lint, typecheck, test, test:rules, build.
- [x] I07 Configurar CI para lint, tipos, tests y build; la propietaria confirmó que el workflow pasa tras actualizar Node.

**Salida:** aplicación vacía navegable y entorno local reproducible.

La propietaria realizará las pruebas manualmente más adelante. No ejecutar pruebas destructivas ni escribir datos ficticios en el proyecto de producción.

## Fase 2 — Autenticación (P0)

- [x] A00 Decidir arquitectura para Spark: el cliente admin calcula resultados tras el cierre; puede leer papeletas solo durante `closed`, y el resultado publicado no se verifica en servidor.
- [x] A01 Definir tipos y schemas de usuario y miembro.
- [x] A02 Habilitar Email/Password en Firebase Auth y crear manualmente las siete cuentas; la propietaria confirmó que todas están creadas y funcionan.
- [ ] A03 Verificar en Firebase Console la configuración de altas públicas; la aplicación no ofrece registro y no persiste credenciales fuera de Auth.
- [x] A04 Integrar inicio/cierre de sesión con Firebase Auth; no crear funciones de autenticación propias.
- [x] A05 Implementar formulario email/contraseña, AuthContext, sesión persistente y logout.
- [x] A06 Verificar perfil activo y membresía Firestore antes de permitir rutas; restringir `/admin` al rol `admin`. La propietaria confirmó que su cuenta inicia sesión con los documentos de Firestore configurados.
- [ ] A07 Probar credenciales inválidas, cuenta inactiva, acceso ajeno y escalada de privilegios. Las cuentas reales ya están creadas; no crear usuarios ni datos ficticios en producción para probar.
- [x] A08 Confirmar cálculo client-side por admin, lectura de todas las papeletas solo durante `closed` y publicación de agregados; aceptar que Rules no verifican la suma. La administradora puede retirar la publicación para volver a `closed`.

**Salida:** solo las cuentas autorizadas acceden; AUTH-01 a AUTH-03 verificados.

## Fase 3 — Concurso y fotos (P0)

**Decisión aprobada:** los usuarios no suben fotos ni confirman candidaturas. La propietaria añadirá manualmente archivos estáticos o URLs al contenido/configuración web (máximo dos por participante). No habrá compresión ni almacenamiento Firebase; se acepta acceso directo público por URL. Mostrar placeholders hasta que las imágenes estén disponibles.

- [x] P01 Definir y probar schemas de concurso y sus estados; la propietaria creó manualmente el documento semilla de la edición 2026. No existe documento de candidatura.
- [x] P02 Crear Home con estado del concurso, incluidos estados de carga, error y ausencia de edición.
- [x] P03 Decidir que no habrá carga de fotos por usuarios, compresión ni procesamiento de imágenes.
- [x] P04 Aprobar archivos estáticos o URLs añadidos manualmente y aceptar que las imágenes puedan ser accesibles públicamente por URL.
- [x] P05 Decidir que no se usará almacenamiento Firebase para las fotos.
- [x] P06 Descubrir automáticamente hasta dos imágenes por participante desde sus carpetas al compilar; mantener URLs remotas en configuración explícita.
- [x] P07 Integrar en Inicio un carrusel responsive con imágenes configuradas y placeholders para imágenes ausentes o que no cargan; cubierto por tests de UI.
- [x] P08 Implementar apertura transaccional desde administración si cada miembro puede elegir al menos tres miembros activos distintos con fotos configuradas; probar la condición de elegibilidad. Rules no puede comprobar assets locales.
- [x] P09a Probar descubrimiento de imágenes, placeholders, máximo de dos fuentes y filtrado de miembros sin foto durante `voting` y `closed`.
- [ ] P09b Verificar junto con P08 que las imágenes oficiales no cambian al abrir `voting`.

**Salida:** imágenes añadidas manualmente y carrusel de Inicio listo. La congelación de la selección de participantes al abrir se mantiene pendiente.

## Fase 4 — Votos (P0)

**Arquitectura aprobada:** acceso a papeletas de terceros limitado al administrador y al estado `closed`; el cálculo no tiene verificación de servidor.

- [x] V01 Definir Ballot, VotingStrategy y schema de ranking.
- [x] V02 Implementar validación de 5/3/1 exactos, destinos distintos y elegibles, sin autovoto.
- [x] V03 Mostrar en Inicio los botones 5/3/1 por participante y la papeleta durante toda la selección. «Votar» guarda la primera papeleta. Si ya hay un voto, el botón cambia a «Confirmar reemplazo» dentro de la página. Los tests cubren el primer envío, el reinicio de la confirmación al editar y el reemplazo.
- [x] V04 Crear o sobrescribir la papeleta propia mientras `voting` esté abierto; cada envío sustituye el documento anterior y actualiza el progreso de forma atómica.
- [ ] V05 Restringir lecturas: propia durante `voting`; todas solo para admin en `closed`; denegar votos ajenos a otros miembros.
- [ ] V06 Probar voto duplicado, modificación concurrente, destinatario inválido, voto ajeno y cierre simultáneo.

**Salida:** VOTE-01 a VOTE-04 verificados; las papeletas no se muestran individualmente, aunque el cliente admin puede leerlas durante `closed`.

## Fase 5 — Administración (P0)

Las transiciones y publicación se harán desde el cliente autenticado y se limitarán mediante Security Rules. La propietaria revisará manualmente las reglas; no habilitar Blaze.

- [x] M01 Mostrar los miembros activos y, durante `voting`/`closed`, quién ha votado sin revelar las papeletas.
- [x] M02 Implementar inicio de preparativos, apertura/cierre/reapertura de votación con transacciones Firestore. Mostrar aviso y pedir confirmación si hay votos pendientes.
- [x] M03 No se requiere moderación de fotos subidas por usuarios; la propietaria mantiene las imágenes manualmente.
- [x] M04 Cierre idempotente y transacciones de voto/cierre con lectura del estado; pruebas locales y validación manual de concurrencia completadas.

**Salida:** ADMIN-01 y ADMIN-02 verificados.

## Fase 6 — Resultados (P0)

El administrador agregará papeletas desde el cliente tras cerrar. Se acepta que las reglas no pueden verificar la exactitud del cálculo.

- [x] R01 Implementar estrategia de ranking con agregación pura, desempate por puntos/count5/count3, posición compartida y miembros con cero puntos; rechazar papeletas inválidas.
- [x] R02 Probar 63 puntos con siete votantes, máximo individual de 30, cero votos, desempates, posiciones compartidas y rechazo de papeletas incompletas.
- [x] R03 Leer miembros y papeletas solo durante `closed`, validar autores/documentos y agregar en memoria; Firestore Rules restringe las papeletas al admin en `closed`.
- [x] R04 Confirmar fase y versión de cierre; publicar agregados y cambiar a `results` atómicamente. Firestore Rules restringe la lectura de resultados a miembros activos en `results`; se añadió prueba de reglas, no ejecutada porque no se iniciaron emuladores.
- [x] R07 Permitir al administrador retirar la publicación con una transacción que borra `results/final` y vuelve a `closed`; después puede reabrir la votación. Informar que no se revoca información ya vista o guardada. Servicio y UI verificados; la prueba de Rules está añadida, pero queda pendiente ejecutarla con emulador autorizado.
- [x] R05 Crear clasificación, podio adaptable a empates y fotos ganadoras. La interfaz se verificó con pruebas locales de empate, cero votos y ausencia de publicación.
- [x] R06 Verificar con fixtures locales que el cliente no consulta agregados antes de `results`, publica en una transacción y lee la clasificación esperada tras publicar. Prueba de servicios con Firestore simulado.

**Salida:** RESULT-01 a RESULT-03 verificados.

## Fase 7 — Revisión y despliegue (P0)

- [x] S01 Completar la revisión estática de reglas, permisos de administración y credenciales. Las reglas deniegan por defecto, limitan las papeletas por identidad y fase y protegen la publicación y retirada por rol. `firestore.rules` está versionado y `.env.local` está excluido de Git. La búsqueda de claves privadas y claves de servicio en los archivos versionados no encontró coincidencias. La validación manual corresponde a S06.
- [x] S02 La propietaria confirma la comprobación con las siete cuentas, en móvil, con errores de red y de accesibilidad. Repetir las pruebas de cuentas si cambian las reglas de Firestore. Las pruebas locales cubren el reintento en Inicio y Resultados, incluido el acceso por teclado en Resultados.
- [ ] S03 La app gestiona el error de demasiados intentos de inicio de sesión y Git excluye logs y archivos locales de entorno. En Firebase Console, confirmar el plan Spark y revisar lecturas y escrituras en Firestore → Uso. Comprobar si el proyecto tiene alertas de uso o cuota configuradas.
- [x] S04 La propietaria confirma que las reglas locales coinciden con las desplegadas. El archivo de índices no define índices personalizados.
- [ ] S05 Configuración de Vite y rutas SPA preparada en `vercel.json`. Importar el repositorio en Vercel, configurar las variables públicas de Firebase para producción y comprobar inicio de sesión y recarga directa de `/login`, `/admin` y `/results` con el dominio asignado.
- [ ] S06 Completar la validación manual con las cuentas existentes. Confirmar que un miembro no puede leer papeletas ajenas ni administrar la edición y que la clasificación solo se puede consultar tras su publicación. No introducir datos ficticios ni ejecutar pruebas destructivas en producción.
- [ ] S07 Las cuentas reales y la edición 2026 ya están creadas. Queda por confirmar que los accesos se hayan comunicado por canal privado.
- [x] S08 Retocar el README para describir únicamente lo que hace la aplicación, sin información personal.

**Salida:** edición de prueba exitosa, checks verdes y aplicación preparada para concurso real.

## Fase 8 — Mejoras opcionales (P1)

- [ ] O01 Modalidad estrellas y sus propias reglas y pruebas.
- [ ] O02 Modalidad likes y sus propias reglas y pruebas.
- [ ] O03 Historial de ediciones y modo televisión.
- [ ] O04 Confeti con reducción de movimiento, cuenta atrás y exportar clasificación.

## Estimación orientativa, no verificada

| Fase                     | Horas estimadas |
| ------------------------ | --------------: |
| 0 Definición             |             1–2 |
| 1 Base                   |             2–4 |
| 2 Autenticación Firebase |             4–7 |
| 3 Fotos                  |             5–9 |
| 4 Votos                  |             3–5 |
| 5 Administración         |             3–5 |
| 6 Resultados             |             3–5 |
| 7 Revisión y despliegue  |             4–7 |
| Total MVP                |           25–44 |

La estimación original contemplaba tratamiento privado de imágenes; el alcance cambió a mantenimiento manual y no se han recalculado las horas. No incluye mejoras P1 ni incidencias imprevistas.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario crea manualmente las siete cuentas; no hay autorregistro.
- Firebase: proyecto único de producción `concursonavidad`, plan Spark; no se autoriza Blaze. Firestore Standard, `(default)`, Madrid (`europe-southwest1`), modo Production y reglas iniciales deny-by-default. Las fotos se añadirán manualmente como archivos estáticos o URLs; no se usará almacenamiento Firebase y se acepta su acceso público por URL.
- Firebase: ID de proyecto `concursonavidad`. Firestore Standard, base `(default)`, región Madrid (`europe-southwest1`), inicializada en modo Production con reglas deny-by-default.
- Pueden votar miembros activos sin fotos; la interfaz ofrece como destinatarios miembros activos con fotos configuradas. Rules no puede comprobar los assets locales. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.

## Decisiones confirmadas — 04/12/2026

- La votación no tiene duración automática; solo Juli puede cerrarla desde `/admin`, con aviso y confirmación si quedan miembros sin votar.
- El alcance se limita a la edición 2026; no se crearán ni gestionarán otras ediciones.
