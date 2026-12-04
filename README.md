# Concursazo navideño

Aplicación privada para un concurso anual de jerséis navideños feos. MVP para siete participantes con Firebase, React, TypeScript y Vite.

## Estado

Autenticación y autorización básica están implementadas. Inicio muestra el estado del concurso y un carrusel de participantes con sus fotos. Durante `voting`, los botones de 5/3/1 asignan puntos a tres participantes distintos; la papeleta solo se guarda tras revisarla y confirmarla, y puede editarse mientras la votación siga abierta. El administrador abre y cierra la votación desde `/admin`. Los resultados aún no están implementados; las pruebas de Firebase quedan a cargo de la propietaria.

## Requisitos

- Node.js 20 para compatibilidad con Functions y CI.
- npm.

## Desarrollo

```powershell
npm install
npm run dev
```

Copiar `.env.example` a `.env.local` y completar `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN` y `VITE_FIREBASE_APP_ID` con la configuración web del proyecto `concursonavidad`. `VITE_FIREBASE_CONTEST_ID` identifica la edición (actualmente `2026`). El ID de proyecto está fijado para evitar conectar otro proyecto. Son valores de configuración públicos; no añadir claves de servicio ni contraseñas. La aplicación no usa emuladores.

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

El único proyecto de producción es `concursonavidad`, con plan Spark. Firestore está inicializado en `(default)`, Standard, Madrid (`europe-southwest1`) y modo Production. La propietaria indica que desplegó las reglas manualmente; la aplicación web aún no se ha desplegado desde este repositorio. No se activará Blaze.

No se habilitará Blaze ni se desplegarán Functions. Los usuarios no suben fotos: Vite descubre automáticamente archivos de imagen compatibles dentro de `src/assets/participants/{name}/` al compilar (máximo dos por participante). Las URLs remotas se añaden como cadenas en la configuración de fotos. Los archivos o URLs pueden abrirse directamente si alguien conoce el enlace; la autenticación de la aplicación no los hace privados. No hay documentos de candidatura en Firestore: la interfaz muestra miembros activos y filtra como destinatarios de votos a quienes no tengan fotos configuradas. Rules comprueba la cuenta y membresía activas, pero no puede conocer los assets locales; un cliente modificado podría votar por otro miembro activo sin fotos. No se escribirán datos de prueba ni se ejecutarán pruebas destructivas contra producción.

Decisión aprobada para votos y resultados en Spark: durante `voting`, cada participante solo accede a su papeleta; cuando el concurso está `closed`, el cliente del administrador puede leerlas para calcular los resultados. Al pulsar «Ver resultados», publica agregados visibles para todos y la fase queda en `results`, sin posibilidad de reabrir. Firestore Rules puede restringir quién lee y publica, pero no verificar que el cálculo del cliente sea correcto; se acepta esta limitación.

`firestore.rules` contiene reglas para miembros, papeletas, progreso, cierre/reapertura y publicación. La propietaria indica que las ha desplegado en producción y confirmó el inicio de sesión de su cuenta con sus documentos de autorización; no se han probado los demás casos de reglas desde el repositorio. Firebase Storage no se usa para las fotos.

La autenticación usa Email/Password de Firebase Auth. La aplicación no ofrece formulario de registro y el propietario crea manualmente las cuentas. Sigue pendiente verificar en Firebase Auth si se permiten altas públicas directas. Antes de mostrar las rutas privadas, la aplicación comprueba el perfil activo `users/{uid}` y la membresía activa `contests/{contestId}/members/{uid}`; solo la membresía con rol `admin` puede abrir la ruta de administración.

Para autorizar una cuenta, crear manualmente en Firestore (usando como ID el UID de Firebase Auth) `users/{uid}` con `name` y `active: true`, y `contests/{contestId}/members/{uid}` con `role` (`admin` o `participant`), `active: true` y `displayNameSnapshot`. El ID de edición configurado ahora es `2026`. No se autoriza por correo electrónico y la app no crea perfiles ni membresías. No hay que crear manualmente documentos para las papeletas: se crean o sustituyen al confirmar un voto.

## Estructura

- `src/components`: componentes compartidos y layout.
- `src/pages`: rutas públicas y privadas preparadas.
- `src/features`: módulos funcionales por fase.
- `src/services`: integración con Firebase.
- `src/schemas`, `src/types`, `src/utils`: dominio y validaciones.
- `functions/src`: scaffold sin operaciones implementadas ni desplegadas; Cloud Functions requiere Blaze.
- `tests`: pruebas unitarias y de reglas.
- `skills/unslop-ui.md`: guía para pulir el texto y la decoración de la interfaz.
