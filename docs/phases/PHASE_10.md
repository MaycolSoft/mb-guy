# Fase 10 · Extensiones

## Objetivo
Elegir una mejora tras validar el prototipo.

## Funciones
Priorizar mapas, obstáculos, puñetazos, cohetes o progresión · Definir una prueba aislada · Medir impacto antes de habilitar

## Crear
docs/EXTENSIONS.md, packages/shared/src/arena.ts, apps/client/src/scene/Arena.tsx. MB WAR elegido en lugar de la propuesta Islas.

## Modificar
docs/DECISIONS.md, docs/MAPS_AND_LEVELS.md y packages/shared/src/index.ts si se aprueba el mapa.

## Dependencias
Requiere [fase 09](PHASE_09.md) verificada. Despliegue validado y comentarios de jugadores.

[DECISIONS](../DECISIONS.md), [MAPS_AND_LEVELS](../MAPS_AND_LEVELS.md), [GAME_RULES](../GAME_RULES.md).

## Implementación
Registrar [MB WAR](../EXTENSIONS.md) por mode y compartir geometría de arena. Mantener [MB AIR WAR](../AIR_WAR.md) en sala independiente. Para habilidades futuras diseñar intención, alcance, enfriamiento e impacto en servidor. Evaluar persistencia por separado antes de añadir infraestructura.

## Criterios de aceptación
Cada extensión seleccionada tiene alcance, prueba y forma de desactivarla. Pasarela sigue disponible.

## Pruebas
Repetir carrera base y alternativa, validar colisiones, sincronía y presupuesto de fase 08.

## Resultado
Una extensión evaluada y resto en lista de ideas.

## Checklist
- [x] Implementar las funciones indicadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
