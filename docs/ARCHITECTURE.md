# Arquitectura

Una URL. Reserva HTTP y conexión WebSocket con Colyseus. En producción el proxy termina TLS en el mismo origen.

| Responsable | Alcance |
|---|---|
| Cliente | React gestiona pantallas, controles y avisos. React Three Fiber en tierra, Three.js directo en [vuelo](AIR_WAR.md). Cámara y audio locales, GLB por HTTP. |
| Servidor | Un proceso Node.js, salas en memoria, Rapier en RaceRoom y simulación propia en AirRoom. Decide posiciones, contactos, caídas, reloj, reglas y puestos. |
| Compartido | Contratos TypeScript, geometría, constantes, simulación y catálogo. Sin DOM, React, sockets ni estado global mutable. |

03–04 ejecutan [simulación](PHYSICS.md) local. En 05 la práctica individual sigue disponible. En sala, el servidor simula y el cliente recibe [instantáneas](NETWORKING.md).

Al vaciarse la sala, cancelar temporizadores, liberar cuerpos y mundo, retirar código y destruir sala. Reiniciar Node pierde las partidas. En 07 se añade el [ciclo competitivo](GAME_RULES.md).
