# Fase 06 · Personajes y skins

## Objetivo
Elegir apariencia antes de entrar.

## Funciones
Registrar modelos y paletas · Montar selector con vista previa · Sincronizar skin y animaciones

## Crear
packages/shared/src/skins.ts, apps/client/public/models/{brisa.glb,roca.glb,README.md}, apps/client/src/ui/SkinPicker.tsx, apps/client/src/scene/Character.tsx.

## Modificar
packages/shared/src/index.ts, apps/server/src/rooms/RaceRoom.ts, apps/client/src/{App,scene/Avatar}.tsx. Actualizar packages/shared/src/protocol.ts para skinId.

## Dependencias
Requiere [fase 05](PHASE_05.md) verificada. Dos GLB originales con clips y utilidades de Three.js.

[CHARACTERS_AND_SKINS](../CHARACTERS_AND_SKINS.md), [NETWORKING](../NETWORKING.md).

## Implementación
Resolver catálogo antes de reservar. Validar identificador en servidor. Clonar instancias y elegir clip a partir de velocidad y contacto, con alternativa de primitivas.

## Criterios de aceptación
Cuatro combinaciones visibles en ambos clientes sin alterar física.

## Pruebas
Probar dos paletas simultáneas, ID desconocido, GLB ausente y salidas repetidas.

## Resultado
Selección visual consistente para todo el grupo.

## Checklist
- [x] Implementar las funciones indicadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
