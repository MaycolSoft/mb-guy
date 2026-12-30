# Fase 05 · Práctica multijugador

## Objetivo
Compartir pista privada por código.

## Funciones
- Crear registro y admisión privada
- Ejecutar mundo por sala y validar entradas
- Interpolar jugadores con nombres y limpiar bajas

## Archivos creados
apps/server/src/rooms/{RaceRoom,registry}.ts, apps/server/tests/rooms.test.mjs, packages/shared/src/protocol.ts, apps/client/src/network/session.ts, apps/client/src/scene/Online.tsx.

## Archivos modificados
apps/server/src/index.ts, packages/shared/src/index.ts, apps/client/src/{App,scene/Avatar}.tsx. Retirar rooms/ProbeRoom.ts del servidor.

## Dependencias
Requiere [fase 04](PHASE_04.md) verificada. SDK, esquemas de Colyseus, Rapier en Node y pista validada.

[NETWORKING](../NETWORKING.md), [PHYSICS](../PHYSICS.md), [GAME_RULES](../GAME_RULES.md).

## Implementación
Aplicar contrato de red. Asignar cuerpo por sesión, consumir input y replicar transformaciones con respawn. Dibujar etiquetas mediante sprites de texto y usar cámara local. Desactivar simulación local en Online.

## Criterios de aceptación
Dos clientes ven movimientos y nombres. Otra sala permanece aislada. La última salida libera recursos.

## Pruebas
Probar código erróneo, jugador 33, nombres iguales, entrada inválida, cierre abrupto, dos salas y borrado del registro.

## Resultado
Primera práctica con amigos por URL y código.

## Checklist
- [x] Funciones implementadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
