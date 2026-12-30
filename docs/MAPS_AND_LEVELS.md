# Guía de mapas para agentes

## Catálogo jugable

Las seis pistas terrestres son independientes de [MB WAR](EXTENSIONS.md) y [Bahía Coral](AIR_WAR.md).

Elige pista al practicar o crear sala. Al entrar por código manda el mapa de la sala.

| Id | Pista | Tramo especial |
|---|---|---|
| senda | Senda secreta | 8 × 14 casillas. Dos seguras contiguas por fila, al menos una conecta con la siguiente. Al tocar, verde permanente o caída roja inmediata |
| fuga | Estampida | 16 × 42 casillas (48 m). Tres seguras contiguas por fila, ruta aleatoria con paradas cortas y retorno en las filas 10, 20, 30 y 40 al pisar verde. Verde fijo o caída roja inmediata para todos los ocupantes |
| vuelo | Órbita tropical | Tres lanzadores automáticos, hielo, baldosas y muelles de reaparición |
| pasarela | Pasarela | Puente recto, obstáculo y salto |
| hielo | Curva polar | Tres placas desplazadas, puertas y salto. Conserva 96 % de velocidad horizontal por tick y apunta a 8 m/s hasta aterrizar en suelo normal |
| coral | Arrecife fugaz | 20 baldosas con huecos. Primer contacto activa aviso rojo, caída a los 39 ticks y retorno a los 210 ticks |

En Estampida cada ronda sortea la franja de salida y los extremos de las curvas. Las revanchas de una sala y las prácticas consecutivas en la misma sesión excluyen la franja inicial anterior. Las balizas laterales con una a cuatro luces indican las filas de retorno sin revelar las casillas seguras.

Estampida tiene dos trampas que aturden 75 ticks (1,25 s), definidas en [estampida.ts](../packages/shared/src/maps/estampida.ts). Tres portones de prensas (tras la barrera y al final de las dos primeras rectas): cada columna está abierta 100 de cada 180 ticks, parpadea los últimos 35 y expulsa hacia atrás al golpeado. En la recta final, tres bolas barren la pista. Se saltan o se esquivan, con 90 ticks de inmunidad tras el golpe.

En Órbita tropical cada plataforma naranja impulsa a 16 m/s hacia arriba y 15 m/s hacia delante. Se permite corregir lateralmente. Tocar un muelle guarda el punto de retorno. Los aros, hélices, globos y palmeras son decorativos.

Distancias aproximadas en planta por el centro del trazado desde z=0 hasta la meta, sin contar saltos ni desvíos.

- Pasarela 240 m · Senda secreta 274 m · Arrecife fugaz 302 m
- Curva polar 306 m · Órbita tropical 308 m · Estampida 374 m

Cada tramo especial desemboca en cruces laterales y rectas. Al pisar un cruce se guarda su entrada para reaparecer. En circuits se definen los giros y la meta. hazards y pose comparten la posición de los obstáculos móviles entre Rapier y [Festival](../apps/client/src/scene/Festival.tsx). Revisar steer y las pruebas de recorrido al cambiar la ruta.
 [layouts](../packages/shared/src/maps/pasarela.ts) define las variantes. [RaceRoom](../apps/server/src/rooms/RaceRoom.ts) valida mapId y replica drops con el tick inicial por baldosa. [Course](../apps/client/src/scene/Course.tsx) deriva el aviso y la caída del tick compartido. [Texturas](../apps/client/src/scene/Surfaces.ts) procedurales reutilizables.

## Crear otra pista

1. Define identificador, nombre, dificultad, tramo de aprendizaje y reto final. Dibuja una tabla como la de Pasarela. Usa metros, Y arriba, avance hacia −Z, centros y tamaños completos. Reserva 32 salidas y una trayectoria practicable con dos pulgares.
2. Crea el módulo junto a [pasarela.ts](../packages/shared/src/maps/pasarela.ts). Usa identificadores únicos. Exporta desde [shared](../packages/shared/src/index.ts). Conserva Pasarela como referencia. App inicia con Estampida (`fuga`).
3. Si cambias el trazado base, ajusta [spawn](../packages/shared/src/simulation/player.ts), [mundo](../packages/shared/src/simulation/world.ts) y [vista](../apps/client/src/scene/Course.tsx) con la misma definición. Extrae posiciones fijas de franjas, arco, flechas y bordes. Hoy se espera exactamente un bloque `moving` y un sensor `goal`. La barrera fija Y y Z en el mundo. Generaliza antes de cambiar su cantidad, recorrido o rotación.
4. Usa tick compartido a 60 Hz para obstáculos. Nunca uses reloj local para colisiones. En práctica y sala, comprueba caída bajo Y = −5, reaparición limpia y llegada aérea. Solo el servidor decide la meta en red.
5. Al añadir pistas, comprueba que [RaceRoom](../apps/server/src/rooms/RaceRoom.ts) valide y fije el mapa por sala. Sincroniza su id en el [protocolo](../packages/shared/src/protocol.ts). Resuelve ese id antes de dibujar. Actualiza también práctica y título del menú.
6. Añade casos de física por pista y ejecuta `npm test`. Prueba cada salto sin acelerar artificialmente, desde ambos extremos de salida. Verifica que mallas y contactos coinciden, que dos clientes ven el mismo obstáculo y que se distingue la zona de aterrizaje en [móvil](GAME_DESIGN.md). Agrupa adornos repetidos. Registra resultados y pendientes en [estado](PROJECT_STATUS.md).

## Pasarela · tramo inicial de referencia

[pasarela.ts](../packages/shared/src/maps/pasarela.ts) define id, dimensiones completas, centro, giro en radianes, color y barrierX. El id determina el comportamiento. Generar mallas y colisionadores a partir de los mismos datos. Convertir dimensiones en semiejes para los cuboides de Rapier.

| Tramo | Geometría en metros |
|---|---|
| Salida | Ancho 10, Z de 5 a −10, superficie Y = 0. Línea en Z = −3 |
| Rampa | Ancho 10, Z de −10 a −18, sube de Y = 0 a 2. Giro X positivo de atan(2/8) |
| Pasarela | Ancho 10, Z de −18 a −30, superficie Y = 2 |
| Salto | Hueco de 2 m hasta Z = −32 |
| Final | Ancho 10, Z de −32 a −50, superficie Y = 2. Meta en Z = −46 |

Losas de 1 m de espesor. Centrar todas en X = 0 y desplazar el centro de la rampa media unidad bajo su normal superior. 32 salidas en cuatro filas de ocho según [spawn](../packages/shared/src/simulation/player.ts).

Bloque fijo de 3 × 1 × 1 en (−2, 2,5, −23). Barrera móvil de 2 × 1 × 1 en Z = −38, Y = 2,5 y X = 3 × sen(2πt/4), con t en segundos de simulación. Renderizar según tick del servidor. Sensor de meta de 10 × 6 × 0,5 centrado en (0, 5, −46). Pintar franjas visibles en salida y meta.

[Pruebas de recorrido](phases/PHASE_04.md) y [casos ejecutables](../packages/shared/tests/course.test.mjs).

## Superficies de carrera

Mantener alineadas las zonas de impulso, rebote y giro de la simulación compartida con Strips. Al revisar una pista, probar el borde y el centro de cada zona, el sentido de las flechas y la recuperación tras caer. Comprobar las marcas de las casillas desde la cámara de juego en ambas orientaciones.
