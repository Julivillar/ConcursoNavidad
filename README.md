# Concursazo navideño

Aplicación privada para un concurso anual de jerséis navideños feos. MVP para siete participantes con Firebase, React, TypeScript y Vite.

## Estado

Fase 1 completándose: base del proyecto, entorno local y estructura inicial.

## Requisitos

- Node.js 20 para compatibilidad con Functions y CI.
- npm.
- Java 21 para ejecutar los emuladores Firebase en pruebas de reglas.

## Desarrollo

```powershell
npm install
npm run dev
```

Copiar `.env.example` a `.env.local` y completar únicamente valores públicos de Firebase antes de conectar emuladores o proyectos reales.

## Comandos

```powershell
npm run lint
npm run typecheck
npm test
npm run test:rules
npm run build
npm run functions:build
npm run emulators
npm run format:check
```

Los emuladores usan puerto 9099 para Auth, 5002 para Functions, 8080 para Firestore, 9199 para Storage y 4000 para UI. Firestore y Functions están configurados para `europe-southwest1`.

## Firebase

El proyecto Firebase comunicado por el propietario es `concursonavidad`. Firestore está inicializado en `(default)`, Standard, Madrid (`europe-southwest1`) y modo Production. Este repositorio aún no está vinculado al proyecto ni se ha desplegado. No se activará facturación ni se crearán otros recursos sin autorización expresa.

Las reglas de Firestore y Storage actuales deniegan lecturas y escrituras por defecto. Las mutaciones de negocio se implementarán mediante Functions en fases posteriores.

La autenticación prevista usa Email/Password de Firebase Auth. El propietario creará manualmente las cuentas; la aplicación no tendrá registro público.

## Estructura

- `src/components`: componentes compartidos y layout.
- `src/pages`: rutas públicas y privadas preparadas.
- `src/features`: módulos funcionales por fase.
- `src/services`: integración con Firebase.
- `src/schemas`, `src/types`, `src/utils`: dominio y validaciones.
- `functions/src`: operaciones privilegiadas por módulo.
- `tests`: pruebas unitarias y de reglas.
- `skills/unslop-ui.md`: guía para pulir el texto y la decoración de la interfaz.
