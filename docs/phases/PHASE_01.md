# Fase 01 · Conexión mínima

## Objetivo
Validar el transporte con dos pestañas antes de construir el mundo.

## Funciones
- Crear workspaces y scripts de desarrollo, build y comprobación de tipos
- Montar /health y sala probe con contador de sesiones
- Mostrar estado, contador y botón de salida en React
- Levantar ambos servicios con Compose

## Archivos creados
package.json, package-lock.json, tsconfig.base.json, .gitignore, .dockerignore, compose.yaml, Dockerfile, package.json y tsconfig.json en cada workspace, packages/shared/src/index.ts, apps/client/{index.html,vite.config.ts,src/main.tsx,src/App.tsx}, apps/server/src/{index.ts,rooms/ProbeRoom.ts}.

## Archivos modificados
README.md y docs/DEPLOYMENT.md con comandos de arranque. Evidencia de Compose en [estado](../PROJECT_STATUS.md).

## Dependencias
Requiere [fase 00](PHASE_00.md) verificada. Node LTS, npm, React, TypeScript, Vite, Colyseus, SDK, esquema, Docker Compose.

[TECH_STACK](../TECH_STACK.md), [NETWORKING](../NETWORKING.md), [DEPLOYMENT](../DEPLOYMENT.md).

## Implementación
Usar un Dockerfile con destinos client y server. Definir en shared el nombre de sala. Conectar mediante joinOrCreate al pulsar Entrar, mantener una conexión por pestaña y cancelar suscripciones al salir. Actualizar el contador desde altas y bajas del servidor. Mostrar errores y permitir reintentar.

Histórico. ProbeRoom.ts se retiró en 05. Repetir las pruebas de transporte con dos clientes en race utilizando el mismo código.

## Criterios de aceptación
Build y tipos pasan. Ambas pestañas ven 2 y la restante vuelve a 1 al salir la otra.

## Pruebas
1. Arrancar Compose y consultar /game/health. 2. Entrar desde A y después B. 3. Cerrar B y esperar detección. 4. Parar servidor y comprobar aviso en A. 5. Reiniciar y reconectar.

## Resultado
Prueba repetible de conexión sin mapa ni personajes.

## Checklist
- [x] Workspaces, salud y probe implementados.
- [x] Levantar ambos servicios con Compose.
- [x] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
