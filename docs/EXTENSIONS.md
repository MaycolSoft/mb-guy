# MB WAR y bots

Crear desde **Carrera** o **MB WAR**, compartir el código antes de iniciar. El anfitrión completa plazas hasta 8, 16 o 32 con bots o elige No. Sin bots se requieren dos personas. Difícil reduce el retraso de salida y aumenta avance y frecuencia de ataque. Los bots usan los mismos cuerpos y controles. En pistas ocultas, seis perfiles infieren rutas de las casillas públicas, se separan y exploran sin consultar los cruces secretos. El cliente nunca recibe la ruta.

[Reglas y bots](../apps/server/src/game/round.ts) · [Geometría y constantes](../packages/shared/src/arena.ts) · [Vista](../apps/client/src/scene/Arena.tsx) · [Pruebas](../apps/server/tests/round.test.mjs)

Una arena de dos fortalezas, tres pasos, plataformas elevadas y dos barras giratorias. Torres y cañones decorativos. Cámara trasera orientada hacia el campo al iniciar. Cada partida dura hasta 120 s. Sin vencedor al expirar, empate.

- Batalla real. Último en pie.
- Equipos. Azul contra rojo, sin fuego amigo directo. Gana el único equipo superviviente.
- Bandera. Roba la bandera contraria y vuelve a tu base. Caer la devuelve y te permite reaparecer.
- Suelo mortal. Cada 15 s cae el anillo naranja. Último en pie.

Recoge una caja de color y pulsa el botón del arma o E. Guante rojo contra un rival frontal, bate turquesa en arco y mazo dorado en área. Las cajas reaparecen a los 6 s si queda suelo. Cambiar de arma conserva la recarga. Los bots también recogen cajas. Segundo toque de salto en el aire para lanzarse hacia delante. Arrastra a la derecha para girar la cámara y pulsa C para centrarla.

Para jugar sin combate, elegir Carrera o práctica. Para retirar MB WAR de toda la instalación, ocultar su botón y rechazar war(mode) en RaceRoom.onCreate. Los clientes de práctica siguen usando free.
