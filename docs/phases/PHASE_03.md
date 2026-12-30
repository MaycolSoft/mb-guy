# Fase 03 · Personaje y física

## Objetivo
Controlar un avatar de práctica.

## Funciones
- Inicializar Rapier y crear suelo y cápsula
- Unificar teclado y controles táctiles
- Animar figura y seguir su cuerpo

## Archivos creados
packages/shared/src/simulation/{world,player}.ts, packages/shared/tests/player.test.mjs, apps/client/src/input/useControls.ts, apps/client/src/ui/TouchControls.tsx, apps/client/src/scene/{Avatar,Practice}.tsx.

## Archivos modificados
packages/shared/{package.json,src/index.ts}, package-lock.json y apps/client/src/scene/GameScene.tsx.

## Dependencias
Requiere [fase 02](PHASE_02.md) verificada. Rapier 3D compatible con WASM y escena de fase 02.

[PHYSICS](../PHYSICS.md), [GAME_DESIGN](../GAME_DESIGN.md).

## Implementación
Aplicar el paso fijo compartido. Practice traduce controles a intención y mueve el grupo visual desde el cuerpo. Usar grounded y velocidad para alternar reposo, carrera y salto. Liberar mundo y eventos al desmontar.

## Criterios de aceptación
Un salto y una zambullida aérea autorizada por el usuario. Sin ventaja diagonal. La figura aterriza y reaparece tras caer.

## Pruebas
Comparar distancia en 2 s a 30 y 60 FPS, mantener salto, perder foco y usar palanca y salto a la vez.

## Resultado
Avatar local controlable en suelo de prueba.

## Checklist
- [x] Funciones implementadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
