# MB AIR WAR · 10

**Hangar → Despegar** en Bahía Coral. Falco 15 prioriza velocidad, Vega 35 giro. Arrastra el modelo para verlo en 360°. Elige entre 8 colores (se recuerda en el dispositivo y lo ven los demás; aliado/rival sigue en marcadores y radar). Equipos o individual, 10/20/32 plazas. [Sala automática](NETWORKING.md) con bots, sin código privado.

## Invitar a un amigo

Pulsa **Invitar** en el hangar (despega y abre la lista) o en vuelo. Elige a alguien en línea o **Compartir enlace**. Quien tenga el juego abierto, donde sea, ve **MB: nombre te invitó** con sonido y vibración (si el navegador lo permite); al **Aceptar** sale de donde esté y entra. Con enlace, el invitado elige avión y pulsa **Unirme**. El número junto a Invitar cuenta pilotos humanos. En equipos, el enlace lleva tu equipo y el invitado entra contigo si queda hueco; sin invitación, va al equipo con menos humanos. La sala sigue siendo pública. El enlace dura mientras quede alguien en la sala y requiere acceso al mismo servidor.

## Pilotar

Ajusta la sensibilidad en el hangar entre 55 % y 145 %. Al soltar la palanca, el avión recupera el nivel progresivamente. El giro y el ascenso reducen la velocidad de crucero. Cerca del límite de la bahía el avión gira hacia el centro.

El radar gira con el avión y cubre 1450 m de radio. La flecha blanca eres tú, los puntos celestes son aliados, los rojos son rivales y el verde indica el blanco fijado. Las personas se ven siempre, con nombre y metros (verde aliado, rosa rival), con flecha en el borde si quedan fuera de pantalla y punto grande en el radar. El invitado aparece detrás de un amigo y el panel de invitar se cierra al entrar alguien. El panel superior muestra vida, altura y velocidad.

El botón de lista bajo el radar (o **Tab**) abre el [marcador en vivo](../apps/client/src/airBoard.tsx) sin pausar: puesto, piloto, equipo, bajas y total por equipo, con las personas marcadas con ★. Se cierra con ✕, el mismo botón, Tab o Esc.

[Relieve, océano y nubes](../apps/client/src/airBay.ts) · [Partículas](../apps/client/src/airEffects.ts)

| Acción | Móvil | PC |
|---|---|---|
| Virar y subir/bajar | Palanca izquierda | WASD o flechas |
| Mirar alrededor | Arrastrar y soltar para centrar | Arrastrar con ratón |
| Ametralladora con ayuda frontal | Mantener Fuego | Espacio |
| Cohete recto / misil guiado | Cohete / Guiado | Q / E |
| Escapar | Turbo | Mayús izquierdo |
| Desviar misiles | Bengalas | F |
| Frenar y cerrar el giro | Mantener Flaps | C |
| Vuelta vertical completa | Loop | R |
| Girar sobre el eje y esquivar | Tonel | T |

El cuadro verde señala el objetivo. Guiado sin blanco sale recto. Ambos misiles comparten recarga, 1,6 s tras cohete o 2,6 s tras guiado. Al aviso rojo y doble pitido, pulsa Bengalas. Desvía misiles fijados durante 1,6 s, reutilizable a los 5 s. Turbo duplica aproximadamente la velocidad durante 2 s, rompe la persecución de bots y vuelve a los 5 s. No desvía misiles ya lanzados.

Flaps reduce el crucero a 2/3 y gira un 45 % más rápido; no actúa con turbo ni en loop. Loop dura 2,8 s, sale nivelado y se repite a los 8 s; no se puede virar ni fijar blanco, y la cámara mantiene el horizonte. Tonel dura 0,9 s y se repite a los 5 s: desplaza unos 30 m hacia el lado de la palanca (derecha si está centrada), rompe misiles guiados y los proyectiles atraviesan el avión. Los bots no usan flaps ni maniobras. Alerones, flaps y timones se mueven en todos los aviones cercanos ([superficies](../apps/client/src/airSurfaces.ts), dos llamadas de dibujo).

La inclinación es opcional ([giroscopio](../apps/client/src/input/gyro.ts)). En vuelo, el botón del teléfono alterna **Apagado → Mirar → Pilotar** y se recuerda. Requiere móvil con sensores, HTTPS y, en iOS, permiso. Al pilotar, girar como un volante vira y atraer el borde superior sube; la palanca o el teclado mandan si se usan. La primera lectura, **Centrar** y girar la pantalla fijan la posición actual como centro. Zona muerta de 2,5° y la sensibilidad del hangar. Arrastrar funciona sin sensores.

## Reglas y mantenimiento

- Al acabar la ronda hay 8 s de resultados y empieza la revancha en la misma sala, con los mismos pilotos y marcador a cero. **Menú** sale.
- Si se corta la red o la app queda en segundo plano, la plaza se guarda 30 s (**Reconectando…**); **Salir** la libera. El botón 😀 envía 👍 😂 🔥 👋 y hay avisos de entradas, salidas y derribos. Emotes y reconexión valen también en carrera y MB WAR.
- [Rachas y medallas](../apps/client/src/airStats.ts), solo en el cliente: avisos de doble/triple derribo (8 s) y de racha sin morir (3, 5, 8), animados, con fanfarria (sigue el interruptor de efectos) y vibración por nivel; medallas en los resultados y récord de bajas y racha en el dispositivo (`mbair.record`).
- Al recargar (o pulsar **Actualizar**) vuelves a tu plaza. Si el servidor se reinició, los del mismo grupo se juntan en una sala nueva con igual configuración (marcador a cero); en carrera y MB WAR se conserva el código. La plaza se recuerda 5 min por pestaña y **Salir** la olvida.
- 180 s, 100 PV, reaparición en 3 s. Puntúan derribos. Sin fuego amigo. Chocar con terreno destruye el avión.
- [Poderes en el aire](../apps/server/src/game/pickups.ts) ([cliente](../apps/client/src/airPickups.ts)): 12 flotando, se recogen al atravesarlos y reaparecen a los 15 s. Vida +50 (rosa, no se gasta con 100 PV), escudo 6 s (celeste), turbo inmediato y recarga (amarillo). Solo personas. Se ven de lejos y en el radar (cuadrados).
- Protección general 2 s y contra bots 8 s desde aparición. Un bot puede perseguir directamente a cada humano. Otros proyectiles aún pueden cruzarse.
- [Servidor](../apps/server/src/rooms/AirRoom.ts) controla vuelo, daño, bots y señuelos. [Contrato e islas](../packages/shared/src/air.ts) · [Hangar y controles](../apps/client/src/Air.tsx) · [Escena](../apps/client/src/airScene.ts) · [Audio](../apps/client/src/sound.ts).
- [Pruebas](../apps/server/tests/air.test.mjs) cubren formatos, dos clientes, alerta, desvío, recarga, turbo, equipo del invitado y revancha. Para desactivar, retirar el acceso de App.tsx y el registro air en apps/server/src/index.ts. Repetir Carrera y MB WAR.
