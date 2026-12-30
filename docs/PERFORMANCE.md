# Rendimiento · 08

## Vuelo · 2026-12-19

Chrome sin ventana, 844 × 390 emulado, 32 plazas. Dos muestras de ~5,5 s con giro y fuego dieron 56,8 y 60,1 FPS medios. Sin medición física. [Escena](../apps/client/src/airScene.ts) limita predicción a 160 ms, adapta resolución y reduce efectos distantes. No confundir FPS con [frecuencia de red](NETWORKING.md).

## Tierra · 2026-12-18

macOS, Node 26.15.1, Vite 7.3.8. El paquete inicial JS gzip pasó de 1.210,71 kB a 377,97 kB al separar shared/catalog y cargar Rapier bajo demanda en práctica. Física diferida 833,04 kB gzip. El aviso de tamaño de Vite continúa. La arena usa instancias, las pistas evitan reenviar matrices sin cambios y GameScene ajusta densidad de píxel cada 3 s con suelo 0,8.

Tras npm run build, ejecutar node apps/server/tools/benchmark.mjs. Tres carreras locales Pasarela, ocho cuerpos automáticos, ocho llegadas por carrera. P95 del paso de Round en ms, 0,581 / 0,266 / 0,209. Excluye serialización, red, navegador y sockets. No extrapolar a móviles.

Pendiente repetir tres veces con ocho sesiones reales a 0 y 150 ms RTT, medir tráfico WebSocket, paso completo y p95 de fotograma en Safari y Android. Objetivos 16,7 ms servidor y 33 ms móvil. Repetir con 32. Evaluar predicción solo con mejora demostrada y sin divergencia de saltos, barreras ni resultados.
