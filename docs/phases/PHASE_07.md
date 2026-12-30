# Fase 07 · Partidas

## Objetivo
Completar y repetir una carrera.

## Funciones
Crear lobby con anfitrión y cuenta · Registrar llegadas, abandonos y eliminaciones · Mostrar resultados y reiniciar

## Crear
apps/server/src/game/round.ts, apps/server/tests/round.test.mjs, apps/client/src/ui/MatchHUD.tsx.

## Modificar
apps/server/src/rooms/RaceRoom.ts, packages/shared/src/protocol.ts, apps/client/src/{App.tsx,network/session.ts}.

## Dependencias
Requiere [fase 06](PHASE_06.md) verificada. Sesiones y skins verificadas.

[GAME_RULES](../GAME_RULES.md), [NETWORKING](../NETWORKING.md).

## Implementación
Implementar transiciones mediante una función de reglas con reloj por ticks. Consumir eventos de meta una vez por sesión. Replicar resultados independientes de jugadores conectados y limpiar al reiniciar.

## Criterios de aceptación
Solo el anfitrión inicia. Sin salidas anticipadas, puestos duplicados ni datos de la ronda anterior.

## Pruebas
Simular empate, salida del anfitrión, cuenta cancelada, llegada doble, tiempo agotado y dos rondas consecutivas.

## Resultado
Prototipo de carrera completo.

## Checklist
- [x] Implementar las funciones indicadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
