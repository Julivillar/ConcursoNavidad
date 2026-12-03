# ToDo y plan de desarrollo

Las decisiones completadas se marcan a continuación; la implementación sigue pendiente. Ejecutar por orden, validar cada fase y actualizar los checkboxes únicamente tras comprobar su cumplimiento. P0 = necesario para MVP; P1 = mejora posterior. Los identificadores de requisitos se encuentran en REQUIREMENTS.md.

## Fase 0 — Definición (P0)

- [x] D01a Confirmar participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas.
- [x] D01b Confirmar identidad del administrador: Juli (también participante).
- [x] D02 Confirmar autenticación Email/Password de Firebase, creación manual de cuentas, desempate, elegibilidad y cierre incompleto.
- [x] D03 Definir nombre del sitio: Concursazo navideño; tema navideño.
- [x] D04a Elegir región preferida: Madrid (europe-southwest1).

**Salida:** decisiones registradas; ningún bloqueo funcional sin resolver.

## Fase 1 — Base del proyecto (P0)

- [x] D04b Confirmar un único proyecto de producción (`concursonavidad`) y plan Spark, sin Blaze.

- [x] I01 Inicializar Git, React, TypeScript, Vite y npm; fijar versiones y lockfile.
- [x] I02 Configurar Tailwind, React Router, ESLint, Prettier, Zod y Vitest/RTL.
- [x] I03 Crear layout responsive, navegación, componentes de carga/error y rutas.
- [x] I04 Inicializar Firebase CLI, Functions TypeScript, Firestore, Auth y Storage.
- [ ] I05 Revisar y validar manualmente `firestore.rules`; no desplegar hasta entonces y mantener las reglas de producción deny-by-default.
- [x] I06 Crear .env.example, .gitignore y scripts dev, emulators, lint, typecheck, test, test:rules, build.
- [ ] I07 Configurar CI para lint, tipos, tests y build.

**Salida:** aplicación vacía navegable y entorno local reproducible.

La propietaria realizará las pruebas manualmente más adelante. No ejecutar pruebas destructivas ni escribir datos ficticios en el proyecto de producción.

## Fase 2 — Autenticación (P0)

- [x] A00 Decidir arquitectura para Spark: el cliente admin calcula resultados tras el cierre; puede leer papeletas solo durante `closed`, y el resultado publicado no se verifica en servidor.
- [ ] A01 Definir tipos y schemas de usuario y miembro.
- [ ] A02 Habilitar Email/Password en Firebase Auth y crear manualmente las siete cuentas, incluida la de Juli.
- [ ] A03 Configurar acceso sin autorregistro y evitar almacenar o registrar contraseñas fuera de Firebase Auth.
- [ ] A04 Integrar el inicio y cierre de sesión con Firebase Auth; no crear funciones de autenticación propias.
- [ ] A05 Implementar formulario de email y contraseña, AuthContext, sesión y logout.
- [ ] A06 Proteger rutas y verificar membresía y roles con Firestore Security Rules; no hay backend de servidor.
- [ ] A07 Probar credenciales inválidas, cuenta inactiva, acceso ajeno y escalada de privilegios.
- [x] A08 Confirmar cálculo client-side por admin, lectura de todas las papeletas solo durante `closed`, publicación inmediata y fase `results` final; aceptar que Rules no verifican la suma.

**Salida:** solo las cuentas autorizadas acceden; AUTH-01 a AUTH-03 verificados.

## Fase 3 — Concurso y fotos (P0)

**Aplazada por decisión del propietario:** no implementar carga de fotos; mostrar placeholders. Las URL manuales son una propuesta no aprobada. Cloud Storage for Firebase requiere Blaze.

- [ ] P01 Definir schemas de concurso y candidatura, crear edición semilla y estados.
- [ ] P02 Crear Home con estado y participación propia.
- [ ] P03 (aplazado) Implementar compresión cliente, vista previa, selector y validación de archivo.
- [ ] P04 (aplazado) Confirmar si se usarán URL manuales y definir cómo proteger su privacidad; no implementar hasta aprobación.
- [ ] P05 (aplazado) Implementar almacenamiento de fotos; requiere resolver plan/proveedor y validación segura.
- [ ] P06 (aplazado) Implementar sustitución, borrado y confirmación de candidatura cuando se apruebe una fuente de fotos.
- [ ] P07 (aplazado) Crear galería con fotos cuando se apruebe una fuente de imágenes.
- [ ] P08 Implementar apertura de votación con candidaturas congeladas y elegibilidad validada.
- [ ] P09 (aplazado) Probar slots, imágenes, acceso ajeno y carrera con apertura cuando se implemente el manejo de fotos.

**Salida:** concurso y candidaturas listos para una fuente de fotos aprobada. No se habilita participación con imágenes hasta resolver esa decisión.

## Fase 4 — Votos (P0)

**Arquitectura aprobada:** acceso a papeletas de terceros limitado al administrador y al estado `closed`; el cálculo no tiene verificación de servidor.

- [ ] V01 Definir Ballot, VotingStrategy y schema de ranking.
- [ ] V02 Implementar validación de 5/3/1 exactos, destinos distintos y elegibles, sin autovoto.
- [ ] V03 Crear formulario, revisión, confirmación y edición de papeleta propia.
- [ ] V04 Crear o sobrescribir la papeleta propia mientras `voting` esté abierto; cada envío sustituye el documento anterior y actualiza el progreso de forma atómica.
- [ ] V05 Restringir lecturas: propia durante `voting`; todas solo para admin en `closed`; denegar votos ajenos a otros miembros.
- [ ] V06 Probar voto duplicado, modificación concurrente, destinatario inválido, voto ajeno y cierre simultáneo.

**Salida:** VOTE-01 a VOTE-04 verificados; las papeletas no se muestran individualmente, aunque el cliente admin puede leerlas durante `closed`.

## Fase 5 — Administración (P0)

Las transiciones y publicación se harán desde el cliente autenticado y se limitarán mediante Security Rules. La propietaria revisará manualmente las reglas; no habilitar Blaze.

- [ ] M01 Crear panel protegido; mostrar inscritos y votantes sin revelar votos.
- [ ] M02 Implementar transiciones válidas con transacciones Firestore: `voting` ↔ `closed` antes de publicar; `results` es final. Mostrar aviso de votos pendientes.
- [ ] M03 (aplazado) Moderación de fotos; no implementar mientras la carga de fotos siga aplazada.
- [ ] M04 Implementar cierre idempotente y comprobar carreras con escrituras de papeletas.
- [ ] M05 Implementar createContest y membresía independiente de cada edición.
- [ ] M06 Probar rol, transiciones inválidas y aislamiento entre ediciones.

**Salida:** ADMIN-01, ADMIN-02 y EDITION-01 verificados.

## Fase 6 — Resultados (P0)

El administrador agregará papeletas desde el cliente tras cerrar. Se acepta que las reglas no pueden verificar la exactitud del cálculo.

- [ ] R01 Implementar agregación pura, desempate y ranking compartido.
- [ ] R02 Probar 63 puntos con siete votantes, 30 máximo individual, cero votos, empates y papeletas incompletas.
- [ ] R03 Leer papeletas en el cliente admin solo en `closed` y ejecutar la agregación en memoria.
- [ ] R04 Publicar agregados y cambiar a `results` en una transacción que confirme que la fase sigue en `closed`; autorizar lectura de agregados a todos solo en `results`.
- [ ] R05 Crear clasificación, podio adaptable a empates y fotos ganadoras.
- [ ] R06 Probar con fixtures locales la ocultación previa, publicación y recuento esperado; no introducir datos de prueba en producción.

**Salida:** RESULT-01 a RESULT-03 verificados.

## Fase 7 — Revisión y despliegue (P0)

- [ ] S01 Revisar reglas deny-by-default, permisos del cliente admin y secretos; la propietaria realizará las pruebas manualmente.
- [ ] S02 Probar las siete cuentas de principio a fin, móvil, errores de red y accesibilidad.
- [ ] S03 Revisar abuso de login, archivos temporales, costes, cuotas y alertas.
- [ ] S04 Desplegar Rules e índices solo tras la revisión manual; no desplegar Functions ni habilitar Blaze.
- [ ] S05 Configurar Vercel, variables públicas, rutas SPA y dominios; no depender de emuladores.
- [ ] S06 Completar la validación manual bajo control de la propietaria; no introducir datos ficticios ni ejecutar pruebas destructivas en producción.
- [ ] S07 Crear cuentas reales en Firebase Auth, comunicar accesos por canal privado, crear edición real y actualizar README.

**Salida:** edición de prueba exitosa, checks verdes y aplicación preparada para concurso real.

## Fase 8 — Mejoras opcionales (P1)

- [ ] O01 Modalidad estrellas y sus propias reglas y pruebas.
- [ ] O02 Modalidad likes y sus propias reglas y pruebas.
- [ ] O03 Historial de ediciones y modo televisión.
- [ ] O04 Confeti con reducción de movimiento, cuenta atrás y exportar clasificación.

## Estimación orientativa, no verificada

| Fase                    | Horas estimadas |
| ----------------------- | --------------: |
| 0 Definición            |             1–2 |
| 1 Base                  |             2–4 |
| 2 Autenticación Firebase |             4–7 |
| 3 Fotos                 |             5–9 |
| 4 Votos                 |             3–5 |
| 5 Administración        |             3–5 |
| 6 Resultados            |             3–5 |
| 7 Revisión y despliegue |             4–7 |
| Total MVP               |           25–44 |

La estimación contempla autenticación Firebase, tratamiento privado de imágenes y validaciones de servidor. No incluye mejoras P1 ni incidencias imprevistas.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario crea manualmente las siete cuentas; no hay autorregistro.
- Firebase: proyecto único de producción `concursonavidad`, plan Spark; no se autoriza Blaze. Firestore Standard, `(default)`, Madrid (`europe-southwest1`), modo Production y reglas iniciales deny-by-default. Las fotos quedan pendientes de proveedor de almacenamiento.
- Firebase: ID de proyecto `concursonavidad`. Firestore Standard, base `(default)`, región Madrid (`europe-southwest1`), inicializada en modo Production con reglas deny-by-default.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
