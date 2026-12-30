# Decisiones de arquitectura

| ID | Decisión | Consecuencia y revisión |
|---|---|---|
| 01 | Monorepo con tres workspaces | Compartir tipos sin publicar paquetes. Revisar si los despliegues se independizan |
| 02 | Un proceso y salas efímeras | Operación sencilla. Al reiniciar se pierden salas. Medir capacidad antes de escalar |
| 03 | Rapier autoritativo en RaceRoom | Evita aceptar posiciones arbitrarias. Medir CPU y respuesta con latencia |
| 04 | Una carrera sin choques entre jugadores | Reduce bloqueos en salida. Revisar al diseñar habilidades |
| 05 | RaceRoom por código sin cuentas | Un código filtrado permite entrar. Limitar intentos y no prometer identidad |
| 06 | Modelos originales independientes del collider | Todas las skins compiten con la misma geometría |
| 07 | Prueba de transporte antes del 3D | Detecta pronto fallos de proxy y SDK. Probe retirado en 05 |

Los valores de cupo, tiempos, velocidades y presupuestos son hipótesis de diseño. Registrar aquí cambios con motivo, medición y fases afectadas.

## 2026-12-18 · Práctica

- Colyseus 0.16 con core y transporte WebSocket, SDK colyseus.js y Schema 3. El ticket aleatorio de creación se consume con la primera admisión. Los invitados usan el código.
- El esquema vive en packages/shared/src/protocol.ts. Registro y simulación se liberan al cerrar la sala. En fase 05 se replican código, tick y jugadores con indicador de meta. Rondas y resultados quedan para la 07.
- Para mantener pocos archivos, world.ts integra el circuito previsto en course.ts y App.tsx el ingreso previsto en ui/Join.tsx. El esquema sustituye game/state.ts. Las pruebas .mjs ejecutan el TypeScript ya compilado con node --test.
- Avatar geométrico original. Se reserva GLB para fase 06. Vite sirve el desarrollo sin Docker a petición del usuario.

## 2026-12-18 · Partidas y MB WAR

- El usuario autorizó programación hasta 10 con validación posterior. Los cierres siguen el orden de dependencias. MB WAR sustituye la propuesta Islas.
- [Round](../apps/server/src/game/round.ts) comparte simulación de sala y controla bots sin clientes ficticios. [MatchHUD](../apps/client/src/ui/MatchHUD.tsx) agrupa sala de espera, reloj y resultados. Se preserva práctica libre.
- El segundo toque habilita zambullida. Los rojos fuerzan caída cinemática para evitar apoyo en el borde verde. Todos los modelos conservan cápsula común.
