# Concursazo navideño

Aplicación privada para un concurso anual de jerséis navideños feos. MVP para siete participantes con Firebase, React, TypeScript y Vite.

## Estado

Base técnica de la Fase 1 implementada. Autenticación, votación y resultados aún no están implementados; las pruebas de Firebase quedan a cargo de la propietaria.

## Requisitos

- Node.js 20 para compatibilidad con Functions y CI.
- npm.

## Desarrollo

```powershell
npm install
npm run dev
```

Copiar `.env.example` a `.env.local` y completar únicamente valores públicos de Firebase antes de conectar la aplicación al proyecto autorizado.

## Comandos

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run functions:build
npm run format:check
```

No se ejecutarán emuladores; la propietaria realizará las pruebas manualmente.

## Firebase

El único proyecto de producción es `concursonavidad`, con plan Spark. Firestore está inicializado en `(default)`, Standard, Madrid (`europe-southwest1`) y modo Production. Este repositorio aún no está vinculado al proyecto ni se ha desplegado. No se activará Blaze.

Cloud Storage for Firebase y Cloud Functions requieren Blaze. No se habilitará Blaze ni se desplegarán Functions. La subida de fotos está aplazada y se mostrarán placeholders; las URL manuales son una propuesta no confirmada. No se escribirán datos de prueba ni se ejecutarán pruebas destructivas contra producción.

Decisión aprobada para votos y resultados en Spark: durante `voting`, cada participante solo accede a su papeleta; cuando el concurso está `closed`, el cliente del administrador puede leerlas para calcular los resultados. Al pulsar «Ver resultados», publica agregados visibles para todos y la fase queda en `results`, sin posibilidad de reabrir. Firestore Rules puede restringir quién lee y publica, pero no verificar que el cálculo del cliente sea correcto; se acepta esta limitación.

`firestore.rules` contiene reglas locales para miembros, papeletas, progreso, cierre/reapertura y publicación. No están validadas ni desplegadas: las reglas de Firestore en producción siguen denegando todo. Storage también permanece denegado y sin uso.

La autenticación prevista usa Email/Password de Firebase Auth. El propietario creará manualmente las cuentas; la aplicación no tendrá registro público.

## Estructura

- `src/components`: componentes compartidos y layout.
- `src/pages`: rutas públicas y privadas preparadas.
- `src/features`: módulos funcionales por fase.
- `src/services`: integración con Firebase.
- `src/schemas`, `src/types`, `src/utils`: dominio y validaciones.
- `functions/src`: scaffold sin operaciones implementadas ni desplegadas; Cloud Functions requiere Blaze.
- `tests`: pruebas unitarias y de reglas.
- `skills/unslop-ui.md`: guía para pulir el texto y la decoración de la interfaz.
