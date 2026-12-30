# MB Guy · 2026-12-20

**[MB Guy 2.0](REDISENO_MB_GUY.md)** · Chrome emulado con 31 bots y un anfitrión. Podio y lista de 32 en ambas orientaciones, revancha comprobada. Prueba de desconexión tras meta incluida en npm test. Pendientes audio táctil y FPS reales.

**04 y carreras · Estampida** · 20 revanchas sin repetir la franja inicial consecutivamente. Balizas 3D en los cuatro retornos. Zigzag variable, tres casillas seguras y retorno cada diez filas verdes. Chrome 390×844 y 844×390 en dos pestañas con enlace simulado, 2 humanos y 6 bots, mismo reloj al arrancar.

**10 · AIR WAR** · Invitación por enlace en dos pestañas Chrome con función de compartir simulada, marcador sincronizado y recuento 1→2→1. Vuelo progresivo, sensibilidad, cámara, radar y Bahía Coral renovados. Chrome emulado 390×844 y 844×390 con giro y fuego simultáneos, turbo y bengalas por teclado.

**Siguiente prueba** · Medir una ronda de Estampida de 32 plazas en Safari iPhone y Chrome Android. Revisar el paso del rodillo y el martillo y el encuadre de meta en vertical y horizontal.

**Pruebas de sala** · Compartir Estampida entre dos móviles, iniciar con seis bots y comprobar visibilidad de las balizas y retornos en ambas orientaciones. Compartir el enlace desde Safari iPhone por HTTPS a otro teléfono. Probar Safari iPhone por HTTPS y Chrome Android, ambas orientaciones. [Comodidad](GAME_DESIGN.md) y [rendimiento](PERFORMANCE.md) con 32 plazas. En vuelo comprobar inclinación, giro, turbo, fuego y bengalas simultáneos. Validar antes de ampliar aeronaves.

**Última evidencia** · macOS, Node 26.15.1, npm 11.21.3. `npm run build` y `node --test packages/shared/tests/*.mjs apps/server/tests/*.mjs` 42/42. Avisos de Rapier y Vite. [Historial](HISTORY.md) · [Cierre en orden 00–10](DEVELOPMENT_ROADMAP.md), implementación autorizada hasta 10.

| Fase | Estado | Evidencia | Falta |
|---|---|---|---|
| [00 Docs](phases/PHASE_00.md) | COMPLETED | 13 guías originales, 11 planes, enlaces verificados | — |
| [01 Red](phases/PHASE_01.md) | COMPLETED | Workspaces, salud, proxy, Compose, reconexión y probe 1→2→1 | — |
| [02 Escena](phases/PHASE_02.md) | IN_PROGRESS | Canvas, luces, cámara en Chrome | Seguimiento y giro físicos |
| [03 Avatar](phases/PHASE_03.md) | IN_PROGRESS | `npm test` 76/76. Zambullida, recuperación de 0,6 s y voltereta con toque al aterrizar. Chrome emulado 390×844 y 844×390, botón 98×98, secuencia En vuelo → Rodar → Rueda → Saltar | Distancia en 2 s, teclado, salto mantenido, foco, multitáctil |
| [04 Pistas](phases/PHASE_04.md) | IN_PROGRESS | course.test.mjs, seis recorridos, bordes rojos, [13 capturas de Estampida y 4 semillas de 32 plazas](REDISENO_MB_GUY.md) | Mallas, contactos y meta en móvil |
| [05 Salas](phases/PHASE_05.md) | IN_PROGRESS | rooms.test.mjs, 32 plazas, invitación por enlace 1→2 en Chrome | Interpolación, nombres y animación en dos dispositivos |
| [06 Skins](phases/PHASE_06.md) | IN_PROGRESS | 64 GLB, 512 clips, giro, inicio aleatorio | Memoria, accesorios y animación en dos teléfonos |
| [07 Rondas](phases/PHASE_07.md) | IN_PROGRESS | round.test.mjs, anfitrión, clasificación y reinicio | Dos rondas móviles |
| [08 Rendimiento](phases/PHASE_08.md) | IN_PROGRESS | Instancias, carga diferida y resolución adaptativa | FPS, tráfico, latencia y calor reales |
| [09 Publicación](phases/PHASE_09.md) | BLOCKED | [Compose y Caddy](DEPLOYMENT.md) locales. Colyseus 0.18, nanoid 3.3.20 y semver 7.8.6. `npm ci` con 0 vulnerabilidades y `npm test` 75/75. Sala privada compartida por código en Chrome emulado 390×844 y 844×390, 2/32 | Autorización, VPS, DNS, TLS, dos redes y reversión |
| [10 Extensiones](phases/PHASE_10.md) | IN_PROGRESS | [MB WAR](EXTENSIONS.md) y [MB AIR WAR](AIR_WAR.md), Chrome emulado y air.test.mjs | Equilibrio móvil, 08 y cierre 09 |

Siguiente paso: en iPhone 13 Pro y Chrome Android, probar en vertical y horizontal dos zambullidas, una sin tercer toque y otra pulsando Rodar al aterrizar. Comparar el tiempo de recuperación y comprobar que se ve el aterrizaje al mover el joystick. Medir en iPhone 13 Pro fluidez, carga, memoria y Project X con 32 corredores.

Siguiente paso (despliegue): subir el repo local (rama main) a un repo privado de GitHub y crear en Render un Web Service Free (render.yaml, `npm run serve`); luego probar en iPhone con la URL de Render.
