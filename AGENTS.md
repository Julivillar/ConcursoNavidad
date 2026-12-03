# AGENTS.md — Instrucciones para agentes de programación

## Objetivo y fuentes de verdad

Construir una web privada de concurso de jerséis feos para siete usuarios fijos con Firebase. Leer README.md, REQUIREMENTS.md y TODO.md antes de modificar código. Las decisiones explícitas más recientes del usuario prevalecen. Si hay contradicciones o requisitos pendientes que afectan a seguridad o comportamiento, señalarlo y solicitar decisión antes de implementar esa parte; avanzar en lo independiente. No convertir una propuesta en requisito aprobado sin indicarlo.

## Método de trabajo

1. Identificar fase y tareas pendientes. Revisar código existente y git status.
2. Proponer un plan pequeño, archivos afectados y criterios de aceptación; implementar solo la fase o tarea autorizada.
3. Mantener cambios acotados, sin refactorizaciones no relacionadas ni dependencias innecesarias.
4. Ejecutar pruebas pertinentes, lint, typecheck y build. Informar de comandos, resultados reales, fallos y limitaciones.
5. Actualizar TODO.md solo para tareas efectivamente verificadas; actualizar README/REQUIREMENTS si hay decisiones aprobadas.
6. Resumir cambios y siguiente paso. No declarar que algo funciona si no se ha probado. No desplegar, crear recursos de pago ni publicar credenciales sin permiso explícito.

## Arquitectura

React + TypeScript + Vite + Tailwind, React Router, Firebase SDK modular, Zod, React Context para autenticación y estado local para UI. Cloud Functions requiere Blaze; el proyecto permanecerá en Spark y no se desplegarán Functions. El recuento de resultados se hará en el cliente administrador tras cerrar la encuesta, aceptando que Security Rules no pueden verificar su exactitud. Vitest y RTL. Usar npm y lockfile.

```text
src/
  components/{common,layout,photos,voting,results}/
  pages/
  features/{auth,contest,entries,voting,results,admin}/
  services/
  hooks/
  schemas/
  types/
  utils/
  App.tsx
  main.tsx
functions/
  src/{auth,contest,photos,voting,results,shared}/
tests/
firestore.rules
storage.rules
firebase.json
.env.example
```

Separar UI, acceso a Firebase y lógica de dominio. Compartir schemas/tipos solo mediante un módulo compatible con ambos entornos si aporta valor; no importar Admin SDK desde frontend. Preferir funciones puras para validación y ranking, TypeScript strict, sin any injustificado. Código y nombres técnicos en inglés; interfaz y documentación en español. Evitar abstracciones prematuras.

## Invariantes de negocio

- Máximo siete miembros por edición y dos fotos oficiales por miembro. Voto al participante, no a la foto. La carga de fotos está aplazada; mostrar placeholders. Las URL manuales son una propuesta sin aprobar.
- Estados draft, submission, voting, closed, results. El administrador puede alternar voting/closed antes de publicar; results es final. Configuración de voto y candidaturas congeladas al abrir voting.
- Ranking MVP: papeleta completa 5/3/1, tres destinos diferentes, elegibles, sin autovoto. Un documento por UID/edición. Sustituir papeleta durante voting; rechazar fuera de fase.
- 9 puntos por votante; 63 si votan siete; máximo individual 30. Empates por count5, count3, después posición compartida. No inventar ganadores.
- Solo el administrador puede leer todas las papeletas mientras el concurso está closed, para calcular resultados en su cliente; no mostrarlas individualmente en la UI. Los demás usuarios nunca leen papeletas ajenas. Al pulsar «Ver resultados», publicar los agregados para todos; desde entonces el estado results es final.
- No habilitar stars/likes hasta implementar y probar sus estrategias.

## Seguridad obligatoria

- Autenticación con email y contraseña mediante Firebase Auth. El propietario crea manualmente las cuentas; no hay autorregistro. No guardar contraseñas en la aplicación, Firestore, logs ni Git. La identidad procede del contexto autenticado; validar cuenta activa, membresía, rol, fase y payload en cada operación privilegiada.
- No confiar en controles visuales ni datos de rol enviados por cliente. Comprobar usuario activo, membresía, rol, fase y payload mediante Security Rules en cada operación. El cálculo del cliente administrador es una excepción aprobada y no tiene verificación independiente del servidor.
- Reglas Firestore restrictivas por defecto. Solo lecturas explícitamente autorizadas. Permitir al administrador leer papeletas solo durante closed; permitir lectura pública de agregados solo tras results. Las reglas pueden autorizar quién publica, pero no validar que los agregados coincidan con las papeletas.
- Usar transacciones para voto/progreso y cambios de fase, leyendo el documento de concurso; al publicar, comprobar que sigue closed y escribir agregados y estado results atómicamente. Operaciones repetibles sin duplicar efectos.
- Fotos temporales privadas, validación de contenido real en servidor, límite de tamaño, versiones oficiales inmutables y limpieza de huérfanos. Verificar fase y dos slots al confirmar. No publicar URL permanente con token de descarga; usar lectura autenticada y URL de objeto local.
- El propietario usa únicamente el proyecto de producción `concursonavidad` y ha elegido el plan Spark; no crear proyectos de desarrollo ni habilitar Blaze. No desplegar Functions ni escribir datos de prueba en producción. El propietario realizará las pruebas manualmente; no iniciar emuladores salvo petición expresa. No subir secretos ni claves de servicio. No usar datos personales reales en fixtures.

## UX y calidad

Mobile-first, formularios accesibles, estados loading/error/empty/success, confirmación para acciones irreversibles, feedback de subida y votación, navegación clara. No depender solo del color. Respetar prefers-reduced-motion. No mostrar resultados anticipados ni datos ficticios como reales.
Para pulir el texto visible y los elementos decorativos, consultar `skills/unslop-ui.md`. No usar esa guía para rediseñar layouts ni añadir funciones.

## Pruebas mínimas y comandos previstos

`npm run lint`, `npm run typecheck`, `npm test` y `npm run build`. El propietario realizará pruebas manuales de Firebase; no usar el proyecto de producción para pruebas destructivas o datos ficticios. No eliminar tests para obtener verde.

## Criterio de entrega

Código coherente con requisitos, criterios de aceptación verificados, sin secretos, sin regresiones conocidas y documentación actualizada. Al terminar cada fase informar: tareas hechas, archivos, comprobaciones ejecutadas, pendientes y decisiones nuevas. No iniciar automáticamente la siguiente fase si el usuario ha pedido avanzar por etapas.

## Decisiones confirmadas — 03/12/2026

- Nombre: Concursazo navideño. Tema navideño; interfaz en español (propuesta de trabajo).
- Participantes: Malu, Juli, Marco, Andrea, Elias, Mari, Tomas. UID de Firebase estable; no usar nombres como autorización. Juli es administrador y participante; los demás son participantes.
- Acceso: email y contraseña con Firebase Auth. El propietario creará manualmente las siete cuentas y no habrá autorregistro.
- Firebase: un único proyecto de producción, `concursonavidad`; plan Spark, sin Blaze. Cloud Storage for Firebase y Cloud Functions requieren Blaze. La carga de fotos está aplazada. El administrador calculará y publicará resultados desde su cliente tras cerrar; no existe validación confiable del recuento en servidor.
- Pueden votar miembros activos sin fotos; solo reciben votos candidaturas confirmadas con al menos una foto. Cierre con votos pendientes permitido, con aviso y confirmación; sin votos no hay ganador.
- Madrid (`europe-southwest1`) para Firestore y Functions de segunda generación. Verificar Storage antes de aprovisionar. Referencias: https://firebase.google.com/docs/firestore/locations y https://firebase.google.com/docs/functions/locations.
