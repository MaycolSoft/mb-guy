# Fase 02 · Escena 3D

## Objetivo
Validar cámara y render en escritorio y móvil.

## Funciones
- Crear Canvas y luces ambiental y direccional
- Dibujar suelo y referencia de escala
- Seguir un objetivo desplazable

## Archivos creados
apps/client/src/scene/{GameScene,FollowCamera}.tsx.

## Archivos modificados
apps/client/src/App.tsx y apps/client/package.json, package-lock.json.

## Dependencias
Requiere [fase 01](PHASE_01.md) verificada. Three.js y React Three Fiber compatibles con React.

[GAME_DESIGN](../GAME_DESIGN.md), [TECH_STACK](../TECH_STACK.md).

## Implementación
Montar una vista de práctica separada de probe. Situar cámara a 4 m sobre el objetivo y 7 m detrás en +Z. Mirar hacia −Z, suavizar seguimiento según delta y limitar densidad de píxeles a 1,5.

## Criterios de aceptación
La referencia permanece visible al moverse y al rotar el dispositivo.

## Pruebas
Desplazar objetivo, redimensionar ventana, girar móvil y desmontar la vista varias veces. Comprobar aviso sin WebGL.

## Resultado
Escena reutilizable con cámara en tercera persona.

## Checklist
- [x] Funciones implementadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
