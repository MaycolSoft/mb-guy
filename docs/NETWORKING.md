# Contrato multijugador

## 10 · Vuelo

[MB AIR WAR](AIR_WAR.md) usa `joinOrCreate("air")` por size y teams. Los enlaces de vuelo usan joinById para entrar en la sala indicada. El servidor informa del formato y de los pilotos humanos en cada frame. El humano sustituye a un bot y al salir devuelve la plaza. `pilot` asigna ID. Cliente envía `fly` cada 40 ms, servidor simula a 30 Hz y emite `frame` a 15 Hz. Sin ticket, código ni ack terrestre. [Contrato](../packages/shared/src/air.ts).

## 05 · Reserva privada terrestre

`#sala=CODIGO` abre el ingreso automático. App elimina el fragmento e intenta unirse una vez. [Invitar](../apps/client/src/ui/MatchHUD.tsx) usa compartir nativo, portapapeles o copia manual. El resto de esta guía describe RaceRoom.

Vite quita /game en HTTP y WebSocket del mismo origen. El SDK crea race con ticket aleatorio de un uso. Node genera seis caracteres A–Z y 2–9 mediante crypto, evita colisiones y registra código → roomId en memoria. Sin listado público.

Invitado → POST /game/resolve con código normalizado → joinById con código → revalidación y cupo de 32. Error genérico. Registro y admisión limitan intentos por IP (120 por ventana de un minuto). El código permite entrar sin acreditar identidad. Un proxy puede agrupar IP.

## Mensajes y autoridad

| Origen | Campos | Validación o efecto |
|---|---|---|
| Ingreso | name, skinId,  ticket de creación o code de invitado | Recortar nombre, 1–16 caracteres visibles sin controles. Sufijo para homónimos |
| Cliente | input {seq, x, z, jump} | Secuencia creciente por sesión, ejes finitos normalizados y salto por pulsación |
| Sala | code, tick, players por sessionId | [Esquema](../packages/shared/src/protocol.ts) con name, skinId, jumps, x, y, z, yaw, grounded, diving, respawn, finish, ack |

Enviar a 20 Hz y al soltar controles o saltar. Servidor limita a 40 mensajes/s por sesión, ignora duplicados y neutraliza tras 250 ms de silencio. Conservar último vector y acumular salto hasta el siguiente paso. Simular a 60 Hz, publicar a 20 Hz. ack confirma la última entrada procesada. Rechazar posiciones y tiempos del cliente.

[Online](../apps/client/src/scene/Online.tsx) interpola muestras con 100 ms de retraso remoto y 50 ms local. Vaciar historial al reaparecer. Al cerrar o expirar, retirar cuerpo y sesión, avisar y volver al ingreso. Reingresar crea otra sesión. Probar dos navegadores, cierre abrupto y tráfico retrasado.

## Partidas

El creador elige mode, target y difficulty. El servidor valida y admite invitados en cualquier fase: con la partida empezada el humano ocupa el puesto de un bot (en «suelo mortal», pasados 15 s, solo mira hasta la revancha). En partidas, host controla start y restart. Se replican phase, roundId, seconds y outcome con resultados independientes de bajas. Reiniciar borra historia y bots. Ver [reglas](GAME_RULES.md).

cast recibe una clave del catálogo. Solo Round valida alcance, recargas, escudo, equipos y efectos. Runner replica team, bot, out, flag, shield, ice, cooldown, cast, power y dirección visual. [MB WAR](EXTENSIONS.md) · [Mediciones](PERFORMANCE.md).

## Salida sincronizada
Al iniciar, phase pasa por loading, countdown (5 s) y racing. Cada cliente envía ready con el roundId cuando ya pinta pista y corredores; la sala espera a todos los humanos, con tope de 25 s. botSkins lista un aspecto por bot previsto (sin repetir ni copiar a humanos mientras el catálogo alcance) y permite precargar en el lobby sus modelos; se actualiza al entrar o salir alguien en el lobby y se resortea en cada revancha.

## Pistas y salto
El creador propone mapId. El servidor valida contra maps y fija la pista de la sala. El código de entrada hereda esa elección. Race.drops replica el tick de activación por baldosa hasta su restauración. Runner.jumps cuenta saltos, zambullidas y lanzamientos aceptados para reproducir audio local una sola vez por salto. Runner.landing replica el paso de recuperación tras la zambullida. El valor positivo indica deslizamiento, el negativo indica voltereta y cero indica que no hay recuperación.

En Senda secreta y Estampida el servidor genera la ruta al crear la sala. Solo publica casillas descubiertas. En drops, 0 identifica suelo seguro y un tick positivo indica rotura. El catálogo limita skinId y se conserva la misma cápsula física.

## Clasificación de carrera

El servidor asigna place desde 1 y finishTick a 60 Hz. Cero indica que aún no hay llegada. Al salir durante la carrera o los resultados, departed conserva una copia para la clasificación hasta reiniciar. Publicar juntos cliente y servidor por el cambio de esquema.
