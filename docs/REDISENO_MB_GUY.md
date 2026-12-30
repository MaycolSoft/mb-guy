# MB Guy 2.0 · Referencias visuales

Las imágenes orientan una identidad propia de MB Guy, con un tono divertido y competitivo.

## Lectura de las referencias

- Plataformas interactivas con estados visibles por color y símbolo.
- Obstáculos giratorios con franjas de contraste que permiten anticipar su movimiento.
- Escenarios con profundidad, arcos de llegada y líneas de meta a cuadros visibles desde lejos.
- Menús con tarjetas ilustradas, selección destacada y datos de cada modo.
- Resultados con protagonismo de los jugadores, celebraciones y nombres legibles.
- Materiales 3D de bordes redondeados, brillos suaves y sombras de contacto.

## Paleta propuesta para Estampida

| Uso | Hex |
|---|---|
| Azul arena | `#2479ED` |
| Amarillo | `#FFD239` |
| Rosa | `#FF3981` |
| Morado | `#7046E8` |
| Correcto | `#21D879` |
| Incorrecto | `#F43D48` |
| Celeste | `#46CDE9` |
| Blanco | `#F5FAFF` |

## Auditoría y cambios del 20 de diciembre

1. La salida concentraba a los corredores y los bots podían consultar los cruces seguros. Ahora salen repartidos. Scout calcula opciones con las casillas reveladas y seis perfiles de comportamiento. La prueba bloquea el acceso a crossing durante la carrera.
2. Las casillas se dibujan por instancias. El signo de interrogación, el visto y la cruz distinguen los estados incluso sin color. El servidor determina cuándo se pierde el apoyo. El cliente anima el temblor y la caída.
3. Foam, Festival y Strips reúnen piezas redondeadas, gradas, obstáculos, superficies de impulso y arcos. Las zonas de efecto aplican fuerzas y los obstáculos usan colisiones simplificadas. Los adornos carecen de colisión.
4. La selección tiene tarjetas ilustradas. La carrera muestra tiempo y posición. El podio usa los personajes de la partida y el registro del servidor. Se reutilizan partículas y se adapta la calidad de sombras.

## Prueba reproducible de Estampida

Crear una carrera de 32 plazas, completar con bots y dejar al anfitrión quieto hasta agotar 120 s. Comprobar los tres primeros, desplazarse hasta la última fila y pulsar Volver a jugar.

En Chrome con pantalla emulada se registraron 31 llegadas entre 81,35 y 92,63 s, una eliminación por tiempo y el retorno a la sala. Ver [vertical](mb2/vertical.png) y [horizontal](mb2/horizontal.png). Las 37 muestras válidas de requestAnimationFrame dieron 60 callbacks/s redondeados en ventanas de 40 marcas. Falta medir los fotogramas presentados y la temperatura en teléfonos reales. Chrome bloqueó el inicio automático de audio durante la prueba con clics programáticos.

## Estampida · revisión de arena y rivales

La primera pasada mostraba gradas sin base, un vacío detrás del arco y dos cabezas de péndulo iguales. Las siguientes pasadas añadieron islas con perfiles irregulares y palmeras, espectadores, guías curvas, apoyos, una llegada con fondo propio y mecanismos diferenciados. El péndulo y el martillo conservan los volúmenes simplificados de Rapier. Las barandillas son señales de borde, se puede caer.

Capturas de Chrome de una sala real con un anfitrión y 31 bots. Se ocultó el código y se usó una cámara de inspección temporal después de la salida. El recorrido se fotografió por secciones, sin teletransportar al jugador.

- [Salida](mb2/arena/salida.png) · [Rampa](mb2/arena/rampa.png) · [Tablero](mb2/arena/tablero.png) · [Balizas](mb2/arena/baliza.png) · [Transición](mb2/arena/salidaTablero.png)
- [Curva](mb2/arena/curva.png) · [Rotor](mb2/arena/rotor.png) · [Rodillo](mb2/arena/rodillo.png) · [Péndulo](mb2/arena/pendulo.png) · [Martillo](mb2/arena/martillo.png) · [Meta](mb2/arena/meta.png)
- [Tablero vertical](mb2/arena/tableroMovil.png) · [Meta vertical](mb2/arena/metaMovil.png)

Repetir con `npm run build && node apps/server/stampede-benchmark.mjs`. La prueba reserva una plaza para un anfitrión inmóvil. Bloquea la consulta de cruces privados desde la salida. El reloj sigue en 120 segundos. Los tiempos son primero, mediana y último. La ganancia de posición compara el paso por los 20 m con la meta.

| Semilla | Llegadas | Tiempos (s) | Caídas antes → después | Mejoraron puesto |
|---|---|---|---|---|
| 17 | 31 | 78,9 / 83,3 / 93,9 | 39 → 55 | 15 |
| 391 | 31 | 80,8 / 83,6 / 98,1 | 38 → 57 | 14 |
| 8021 | 31 | 78,9 / 81,9 / 98,0 | 39 → 54 | 15 |
| 90013 | 31 | 78,2 / 83,1 / 97,1 | 42 → 54 | 15 |

En las cuatro semillas el intervalo entre el primer y el último paso por los 3 m era de 62 ticks. Ahora es de 105 a 122 ticks. Las posiciones laterales redondeadas al metro ocupan de 8 a 9 valores al pasar los 3 m y de 4 a 6 a los 65 m. En la semilla 391 un bot quedó oscilando ante el martillo. Ahora corrige en diagonal tras el giro y estima el salto desde el cuerpo. Estas muestras permiten detectar bloqueos, pero no miden por sí solas si el comportamiento parece humano.
