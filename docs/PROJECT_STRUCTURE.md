# Rutas desde la raíz

| Área | Archivos o directorios |
|---|---|
| npm y Docker | package.json, package-lock.json, tsconfig.base.json, Dockerfile, compose.yaml |
| Cliente | [apps/client/src](../apps/client/src) · App.tsx incluye ingreso, input, network, scene, ui. Vite en apps/client/vite.config.ts |
| Servidor | [apps/server/src](../apps/server/src) · index.ts, rooms/RaceRoom.ts y rooms/registry.ts |
| Compartido | [packages/shared/src](../packages/shared/src) · index.ts, protocol.ts, maps/pasarela.ts, simulation/{player,world}.ts |
| Pruebas Node | [Servidor](../apps/server/tests) y [simulación](../packages/shared/tests) con .mjs sobre JS compilado |
| Recursos y rondas | apps/client/public/models/, apps/server/src/game/, deploy/, scripts/online.mjs |
| Vuelo | [Módulos por responsabilidad](AIR_WAR.md) |

Cada workspace mantiene package.json y tsconfig.json. Compilar shared primero e importar su índice público. Las aplicaciones no se importan entre sí. Mantener recursos gráficos fuera de Node. Al cambiar dependencias actualizar manifiesto y bloqueo raíz. Al mover rutas actualizar planes consumidores.
