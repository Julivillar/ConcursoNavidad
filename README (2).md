# Concursazo navideño

Aplicación web privada para siete participantes fijos. Cada uno presenta hasta dos fotografías de su jersey, vota por sus favoritos y consulta el resultado cuando se publique. Diseñada para móvil y reutilizable en futuras ediciones.

## Documentación

- [REQUIREMENTS.md](REQUIREMENTS.md): requisitos, arquitectura, reglas y criterios de aceptación.
- [TODO.md](TODO.md): plan de implementación por fases y checklist.
- [AGENTS.md](AGENTS.md): instrucciones para agentes de programación.

## Estado

Proyecto en fase de planificación. No contiene implementación ni recursos Firebase desplegados. Las instrucciones de instalación son objetivos para el futuro repositorio, no comandos comprobados.

## Stack propuesto

React, TypeScript, Vite, Tailwind CSS, React Router, Zod, Firebase Authentication, Cloud Firestore, Cloud Storage, Cloud Functions con TypeScript y Firebase Admin SDK. Vitest, React Testing Library, Firebase Emulator Suite y Vercel para el frontend. React Context y estado local; sin Redux ni Zustand inicialmente.

## Funcionamiento

1. Seleccionar nombre e introducir PIN personal. No hay registro público.
2. Durante la fase de participación, subir, sustituir o borrar una o dos fotografías.
3. Durante la votación, asignar 5, 3 y 1 puntos a tres participantes diferentes, sin votarse a uno mismo. Se permite editar hasta el cierre.
4. El administrador cierra la votación, calcula los resultados en servidor y los publica.
5. Consultar el podio y la clasificación, sin revelar quién votó a quién.

Se vota al participante, no a cada foto. La primera edición usa el sistema de puntos; estrellas y likes quedan como extensiones futuras.

## Puesta en marcha prevista

Requisitos: Node.js en una versión LTS compatible con Vite y Functions, npm, Firebase CLI y un proyecto Firebase de desarrollo. Fijar versiones al inicializar el repositorio.

```bash
npm ci
npm --prefix functions ci
npm run emulators
# En otra terminal:
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:rules
npm run build
```

Estos scripts deberán crearse durante las fases iniciales. El emulador debe incluir Auth, Firestore, Storage y Functions. Usar proyectos de desarrollo y producción separados.

### Variables públicas del frontend (ejemplo)

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_FUNCTIONS_REGION=europe-southwest1
VITE_USE_EMULATORS=true
```

Las variables VITE_ son visibles en el navegador. Los PIN, hashes, secretos y credenciales Admin son exclusivamente de servidor; no deben incluirse en el repositorio. Usar Secret Manager para secretos de Functions y credenciales administradas en producción.

## Despliegue previsto

1. Crear proyectos Firebase, elegir Madrid (europe-southwest1) para Firestore y Functions de segunda generación; verificar disponibilidad de Storage y configurar facturación Blaze.
2. Desplegar reglas, índices y Functions tras pasar las pruebas de emulador.
3. Crear los siete usuarios mediante un script administrativo y entregar los PIN de manera privada.
4. Configurar Vercel con las variables de producción y fallback SPA; desactivar emuladores.
5. Realizar una edición de prueba antes del concurso real.

El plan Blaze es de pago por uso: revisar cuotas, región, alertas presupuestarias y consumo. Las alertas no constituyen un límite de gasto. No se presupone coste cero.

## Referencias oficiales

- [Autenticación personalizada](https://firebase.google.com/docs/auth/web/custom-auth)
- [Tokens personalizados](https://firebase.google.com/docs/auth/admin/create-custom-tokens)
- [Planes Firebase](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
- [Reglas de seguridad](https://firebase.google.com/docs/rules)
- [Emulator Suite](https://firebase.google.com/docs/emulator-suite)

## Pendiente de confirmar

Configuración de infraestructura, proyectos dev/prod y autorización de activación de facturación Blaze. No se han creado recursos.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- PIN: exactamente cuatro dígitos, validar como cadena con `^[0-9]{4}$`, admitir ceros iniciales. Espacio de solo 10.000 combinaciones: aplicar límites persistentes por cuenta y origen, bloqueo temporal, hash con sal y pepper privado; probar abuso y concurrencia antes de producción.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
