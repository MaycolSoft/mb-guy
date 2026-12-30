# Fase 08 · Optimización

## Objetivo
Medir y mejorar fluidez y respuesta.

## Funciones
Registrar línea base de FPS, tick y tráfico · Ajustar interpolación y carga gráfica · Evaluar predicción y reconciliación local

## Crear
apps/client/src/network/interpolation.ts, docs/PERFORMANCE.md y, si mejora las mediciones, apps/client/src/network/prediction.ts.

## Modificar
apps/client/src/{network/session.ts,scene/Online.tsx,scene/GameScene.tsx}, apps/server/src/rooms/RaceRoom.ts.

## Dependencias
Requiere [fase 07](PHASE_07.md) verificada. Perfilador de navegador, móvil real y simulación de latencia.

[NETWORKING](../NETWORKING.md), [PHYSICS](../PHYSICS.md).

## Implementación
Medir tres carreras con ocho sesiones. Comparar percentil 95 del tiempo de fotograma y paso. Reducir sombras y resolución primero. Para predicción guardar entradas por tick y reproducir pendientes desde ack, reiniciando al caer.

## Criterios de aceptación
Objetivos provisionales de 33 ms por fotograma móvil y 16,7 ms por paso de servidor en equipos registrados. Sin cambios en resultados.

## Pruebas
Comparar antes y después con 0 y 150 ms de ida y vuelta, saltos y barrera. Documentar desviaciones y repetir si se incumple el presupuesto.

## Resultado
Presupuesto medido y ajustes reproducibles.

## Checklist
- [ ] Implementar las funciones indicadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
