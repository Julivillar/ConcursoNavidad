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

- [ ] D04b Confirmar disponibilidad de Storage para `concursonavidad`, decidir si habrá proyectos dev/prod separados y autorizar Blaze solo si se requiere.

- [x] I01 Inicializar Git, React, TypeScript, Vite y npm; fijar versiones y lockfile.
- [x] I02 Configurar Tailwind, React Router, ESLint, Prettier, Zod y Vitest/RTL.
- [x] I03 Crear layout responsive, navegación, componentes de carga/error y rutas.
- [x] I04 Inicializar Firebase CLI, Functions TypeScript, Firestore, Auth y Storage.
- [ ] I05 Validar manualmente las reglas restrictivas de Firestore y Storage con datos ficticios; las pruebas de Emulator Suite quedan aplazadas.
- [x] I06 Crear .env.example, .gitignore y scripts dev, emulators, lint, typecheck, test, test:rules, build.
- [ ] I07 Configurar CI para lint, tipos, tests y build.

**Salida:** aplicación vacía navegable y entorno local reproducible.

Las pruebas con Emulator Suite no se ejecutarán automáticamente. I05 seguirá pendiente hasta que la propietaria complete la validación manual.

## Fase 2 — Autenticación (P0)

- [ ] A01 Definir tipos y schemas de usuario y miembro.
- [ ] A02 Habilitar Email/Password en Firebase Auth y crear manualmente las siete cuentas, incluida la de Juli.
- [ ] A03 Configurar acceso sin autorregistro y evitar almacenar o registrar contraseñas fuera de Firebase Auth.
- [ ] A04 Integrar el inicio y cierre de sesión con Firebase Auth; no crear funciones de autenticación propias.
- [ ] A05 Implementar formulario de email y contraseña, AuthContext, sesión y logout.
- [ ] A06 Proteger rutas y verificar membresía y roles en servidor y reglas.
- [ ] A07 Probar credenciales inválidas, cuenta inactiva, acceso ajeno y escalada de privilegios.

**Salida:** solo las cuentas autorizadas acceden; AUTH-01 a AUTH-03 verificados.

## Fase 3 — Concurso y fotos (P0)

- [ ] P01 Definir schemas de concurso y candidatura, crear edición semilla y estados.
- [ ] P02 Crear Home con estado y participación propia.
- [ ] P03 Implementar compresión cliente, vista previa, selector y validación de archivo.
- [ ] P04 Configurar área temporal de Storage y reglas de acceso privado.
- [ ] P05 Implementar setPhoto con verificación real de imagen, versiones inmutables y transacción de finalización.
- [ ] P06 Implementar sustitución, borrado, confirmEntry y limpieza de huérfanos.
- [ ] P07 Crear galería y ampliación mediante lectura autenticada; liberar URLs de objeto.
- [ ] P08 Implementar apertura de votación con candidaturas congeladas y elegibilidad validada.
- [ ] P09 Probar dos slots, imágenes inválidas, tercera foto, acceso ajeno y carrera con apertura.

**Salida:** cada usuario puede confirmar hasta dos fotos privadas; PHOTO-01 a PHOTO-05 verificados.

## Fase 4 — Votos (P0)

- [ ] V01 Definir Ballot, VotingStrategy y schema de ranking.
- [ ] V02 Implementar validación de 5/3/1 exactos, destinos distintos y elegibles, sin autovoto.
- [ ] V03 Crear formulario, revisión, confirmación y edición de papeleta propia.
- [ ] V04 Implementar submitBallot transaccional con UID autenticado y progreso separado.
- [ ] V05 Restringir lecturas de votos al propietario y progreso al administrador/propietario.
- [ ] V06 Probar voto duplicado, modificación concurrente, destinatario inválido, voto ajeno y cierre simultáneo.

**Salida:** VOTE-01 a VOTE-04 verificados; papeletas privadas.

## Fase 5 — Administración (P0)

- [ ] M01 Crear panel protegido; mostrar inscritos y votantes sin revelar votos.
- [ ] M02 Implementar transiciones válidas en advanceContest y avisos de votos pendientes.
- [ ] M03 Implementar moderación de fotos únicamente antes de la votación.
- [ ] M04 Implementar cierre idempotente y comprobar carreras con submitBallot.
- [ ] M05 Implementar createContest y membresía independiente de cada edición.
- [ ] M06 Probar rol, transiciones inválidas y aislamiento entre ediciones.

**Salida:** ADMIN-01, ADMIN-02 y EDITION-01 verificados.

## Fase 6 — Resultados (P0)

- [ ] R01 Implementar agregación pura, desempate y ranking compartido.
- [ ] R02 Probar 63 puntos con siete votantes, 30 máximo individual, cero votos, empates y papeletas incompletas.
- [ ] R03 Implementar computeResults privado e idempotente solo en closed.
- [ ] R04 Implementar publishResults transaccional y reglas de lectura tras results.
- [ ] R05 Crear clasificación, podio adaptable a empates y fotos ganadoras.
- [ ] R06 Probar ocultación previa y recuento esperado con datos ficticios.

**Salida:** RESULT-01 a RESULT-03 verificados.

## Fase 7 — Revisión y despliegue (P0)

- [ ] S01 Revisar reglas deny-by-default, funciones privilegiadas y secretos; la propietaria realizará las pruebas manualmente.
- [ ] S02 Probar las siete cuentas de principio a fin, móvil, errores de red y accesibilidad.
- [ ] S03 Revisar abuso de login, archivos temporales, costes, cuotas y alertas.
- [ ] S04 Crear configuración producción y desplegar reglas, índices y Functions.
- [ ] S05 Configurar Vercel, variables públicas, rutas SPA y dominios; desactivar emuladores.
- [ ] S06 Ejecutar prueba completa en producción con datos ficticios; no usar fotos personales todavía.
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
- Firebase: ID de proyecto `concursonavidad`. Firestore Standard, base `(default)`, región Madrid (`europe-southwest1`), inicializada en modo Production con reglas deny-by-default.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
