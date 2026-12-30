# Fase 04 · Primera pista

## Objetivo
Completar Pasarela en práctica.

## Funciones
- Describir tramos y plazas
- Generar mallas y cuerpos
- Añadir barrera, caída y sensor final

## Archivos creados
packages/shared/src/maps/pasarela.ts, packages/shared/tests/course.test.mjs, apps/client/src/scene/Course.tsx.

## Archivos modificados
packages/shared/src/{index,simulation/world}.ts y apps/client/src/scene/Practice.tsx.

## Dependencias
Requiere [fase 03](PHASE_03.md) verificada. Simulación local y geometría de Pasarela.

[MAPS_AND_LEVELS](../MAPS_AND_LEVELS.md), [PHYSICS](../PHYSICS.md).

## Implementación
Sustituir el suelo de prueba por la pista. Calcular barrera con tick fijo y compartir su función de posición. Emitir evento de cruce al entrar en sensor y mostrarlo en práctica.

## Criterios de aceptación
Pista transitable, hueco real y contactos alineados con las mallas.

## Pruebas
Recorrer ocho plazas, caer, rozar barrera y cruzar meta saltando. Comparar posición de barrera en t = 0 y 4 s.

## Resultado
Circuito completo reutilizable por el servidor.

## Checklist
- [x] Funciones implementadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
