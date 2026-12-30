# Tecnologías y dependencias

| Incorporación | Elección | Uso |
|---|---|---|
| 01 | Node.js LTS, npm workspaces, TypeScript estricto, Vite, React y React DOM | Un repositorio, compilación y formularios |
| 01 | Colyseus, SDK de navegador compatible y esquema de estado | Reserva HTTP, salas y parches por WebSockets |
| 01 | Docker y Docker Compose | Entorno reproducible |
| 02 | Three.js y @react-three/fiber | WebGL, escena y cámara |
| 03 | @dimforge/rapier3d-compat | Física WASM en navegador de práctica y Node |
| 06 | GLTFLoader y SkeletonUtils de Three.js | Carga GLB e instancias animadas |
| Pruebas externas | cloudflared | Túnel temporal con `npm run online` |
| 09 | Caddy | HTTPS y proxy |

Al actualizar, comprobar compatibilidad Node/Vite, React/Fiber y servidor/SDK. Fijar Node en Docker y mantener un único package-lock.json. Verificar instalación limpia, compilación, importación de shared desde Node, conexión y pruebas de navegador. Node ejecuta las pruebas de lógica compilada.

Sin Django, Laravel, PostgreSQL, Redis, bases de datos innecesarias, WebRTC, STUN, TURN, autenticación ni microservicios innecesarios. Juego local sin servicios externos.
