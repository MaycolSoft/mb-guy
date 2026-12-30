# Evidencias anteriores · solo para auditoría

Cifras, rutas y pendientes de cada revisión. Para el estado vigente usa la [tabla](PROJECT_STATUS.md).

## 2026-12-18 · Verificación local

- Build de los tres workspaces. Suite final node --test packages/shared/tests/*.mjs apps/server/tests/*.mjs 33/33. Benchmark separado de la suite tras un timeout de arranque bajo carga. Rapier avisa sobre inicialización y Vite sobre tamaño de paquetes.
- 01–06. Chrome, dos pestañas 1 → 2 → 1, cierre abrupto de pestaña, aviso al parar Node, nueva sala tras reiniciar. Chrome táctil emulado 320×568, 390×680 y 844×390, menú visible, modelo bloqueado con figura de reserva, dos salidas de práctica y aviso al simular falta de WebGL. Pruebas de bordes rojos en ambas pistas.
- 07–10. Simulación de llegada simultánea, salida del anfitrión, cancelación, reinicio, timeout, poderes, bandera y anillos. SDK 1 humano + 31 bots. Chrome emulado 390×680 y 740×320 mostró combate de 32. Docker en ensayo local con CA de prueba antes de separar el paquete de física, salud y GLB 200, reserva y WSS aceptados, origen ajeno 403. No publicado.

## Evidencia histórica

- 2026-12-18 · 01–02. `npm run typecheck` pasó. GameScene y FollowCamera incorporados.
- 03–04. Pasaron `node --test packages/shared/tests/player.test.mjs` y `node --test packages/shared/tests/*.mjs` tras compilar shared.
- 05. RaceRoom sustituyó probe. `npm run build` correcto. `npm test` pasó 4/4. Sin inspección visual. Avisos de inicialización de Rapier y paquete Vite de 1,19 MB gzip. Evaluar carga diferida en 08.
- Auditoría documental. Se separó implementación de aceptación. Solo se verificó documentación en esta revisión. [Decisiones y rutas](DECISIONS.md).
- Móvil · 02–04. Chrome emulado mostró formularios dentro de 320×568 y 812×375, juego y controles dentro de 390×844 y 844×390. Palanca activa con segundo toque y centrada al soltar. Cámara vertical, áreas seguras, límite de resolución táctil y meta instanciada. Compilación y tres pruebas locales correctas. Salas pasó al repetir fuera del sandbox tras EPERM en 26571. Pendientes teléfonos físicos, comodidad y FPS.
- Docker · 01. OrbStack, Docker 25.0.5 y Compose 2.24.5. Ambas imágenes construidas, HTML en /, salud correcta en /game/health y prueba de salas por proxy 1/1. Contenedores de prueba retirados. La última revisión táctil se probó con Vite local.
- Antes de publicar, revisar nanoid y semver transitivos. `npm audit --omit=dev` informó 1 alerta alta y 4 moderadas. La corrección forzada implica migrar Colyseus.
- 04–05 · [Tres pistas](MAPS_AND_LEVELS.md) en práctica y salas. Hielo con inercia, baldosas temporales, texturas procedurales, sonido de salto silenciable y ajustes de texto móvil. Typecheck y npm test 8/8, rutas completas y mapa de anfitrión verificados. Chrome táctil emulado, inspección de Curva polar en 844×390. Pendiente Safari iPhone con teclado, zoom, audio y sincronía visual de caídas en dos clientes.
- 04–05 · Órbita tropical seleccionada por defecto. npm test 9/9, incluidos tres vuelos, meta y retorno al último muelle. Chrome táctil simuló entrada y salto con dos fuentes de audio activas. Falta confirmar sonido audible en Safari iPhone.
- 04–06 · Seis pistas con panel de objetivo. Senda secreta y Estampida tienen 112 casillas instanciadas. npm test 11/11 con 32 conexiones SDK, rechazo de la 33 y skin inválida, ruta continua y carrera. Typecheck cliente posterior correcto. Chrome mostró 2/32 en dos pestañas con zorro y dragón simultáneos. Falta medir 32 jugadores en dispositivos reales.
- MB Guy · Doble toque con zambullida sincronizada. npm test 12/12 con dirección, límite de dos pulsaciones, recarga al aterrizar y réplica en sala.
- Estampida 164 m, 336 baldosas. En ambas rutas ocultas caída inmediata y verdes permanentes. Build correcto. Tras corregir el piloto de prueba para girar en la plaza, 13/13 pruebas, incluidos 32 corredores simulados con conocimiento del camino. Chrome emulado verificó giro manual 390×680, palanca y horizontal automático 740×320. Pendiente iPhone físico.

## Revisión de circuitos y cámara · 2026-12-18

- 02–04 · Seis [recorridos](MAPS_AND_LEVELS.md) con giros, obstáculos móviles y reaparición por tramo. Pilotos y bots alcanzaron las metas. Pruebas de retorno en Pasarela y Órbita tropical correctas.
- 08 · Chrome emulado confirmó movimiento y giro simultáneos. Pendiente validar visibilidad, comodidad y rendimiento en iPhone vertical y horizontal tras los cambios de iluminación. Vite compiló con aviso de tamaño de paquetes.

## Personajes · 2026-12-19

- 06 · npm test 36/36. GLTFLoader verificó 44 GLB y AnimationMixer ejercitó 352 clips. Colyseus replicó los 44 ID en dos salas locales de 22. Chrome emulado mostró Chispa de frente, giro y retorno, Cosmo equipado en práctica, 390×760 y 844×390.
- Siguiente paso · medir FPS y memoria con 32 personajes en dos teléfonos físicos. Revisar los gestos y el cruce de accesorios durante salto, zambullida y celebración.

- MB WAR · 34/34 pruebas. Chrome táctil emulado 844×390 y 390×760, sala de 8 con recogida, golpe, recarga y lanzamiento. SDK con 31 bots. Siguiente paso en iPhone horizontal, comprobar audio, FPS y manejo simultáneo de palanca y ataque.

- Inicio 3D y catálogo continuo. Chrome emulado 844×390, 390×760, 390×680 y escritorio 1280×720. Verificados giro, dado, equipamiento persistido y acceso a MB WAR. Pendiente Safari físico.
