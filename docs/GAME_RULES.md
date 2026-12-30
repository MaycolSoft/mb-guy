# Reglas de RaceRoom

Para vuelo ver [MB AIR WAR](AIR_WAR.md).

**05 · Práctica.** 1–32 jugadores, entrada libre por código sin reloj ni mínimo competitivo.

## 07 · Carrera

Partidas para 2–32 jugadores, ajustable tras probar con amigos. El creador es anfitrión. Si sale, hereda el participante conectado de ingreso más antiguo.

| Estado | Transición autorizada |
|---|---|
| lobby | Admitir hasta 32. start del anfitrión con al menos dos fija plazas y bloquea entradas |
| countdown | Congelar tres segundos. Si quedan menos de dos, volver al lobby y desbloquear |
| racing | Permitir movimiento durante 120 s o hasta que nadie siga corriendo |
| results | Congelar clasificación. restart del anfitrión limpia ronda y devuelve al lobby |

Incrementar roundId al iniciar cuenta. Reiniciar reloj de carrera, obstáculos y cuerpos al dar salida. Caer implica reaparecer sin eliminación. Registrar una sola llegada por participante, ordenar por tick de cruce y desempatar por plaza inicial. El primer clasificado gana. Si nadie termina, mostrar «Sin ganador».

Al agotar tiempo, marcar eliminados a quienes siguen en pista. Si alguien abandona en carrera antes de llegar, marcar abandono sin puesto. Conservar tiempos de quienes llegaron. Si queda uno, puede terminar. Destruir cualquier sala sin humanos. Ver [bots y MB WAR](EXTENSIONS.md). Ignorar comandos fuera de estado y duplicados.
