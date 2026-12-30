# MB Guy

[Estado](docs/PROJECT_STATUS.md) · [Índice](docs/README.md) · [Agentes](AGENTS.md)

Desde la raíz, Node 24 LTS recomendado. Primera instalación con `npm ci`. Docker opcional.

| Para | Ejecuta | Abre |
|---|---|---|
| Desarrollo y Wi-Fi de confianza | `npm run dev` | [Juego](http://localhost:5173) · [Salud](http://localhost:5173/game/health) debe devolver `{"ok":true}`. En móvil sustituye localhost por la IP del ordenador |
| Probar el build en local | `npm run online -- --local` | [Vista previa](http://127.0.0.1:4187) |
| Jugar desde redes distintas | `npm run online` | HTTPS temporal de trycloudflare.com. Primera ejecución descarga cloudflared |

Mantén la terminal abierta. Ctrl+C detiene servicios. Cualquiera con la URL pública puede abrir el juego. Comparte desde esa URL, evita exponer Vite. [Despliegue](docs/DEPLOYMENT.md).

## Entrar

- Perfil cambia el nombre. [Personajes](docs/CHARACTERS_AND_SKINS.md) permite girar y equipar. El dado cambia al azar.
- **Practicar a solas** usa Rapier local. **Salas** crea práctica privada. **JUGAR** abre Carrera y [MB WAR](docs/EXTENSIONS.md) con bots opcionales.
- En sala comparte el enlace o los seis caracteres antes de iniciar. Prueba dos pestañas, 2/32 al entrar y 1/32 al salir. La sala desaparece al salir el último humano.
- **MB AIR WAR** abre el [hangar y combate aéreo](docs/AIR_WAR.md). Emparejamiento automático sin código.

## Desarrollo

`npm run typecheck` revisa tipos. `npm run build` compila shared → server → client. `npm test` compila y ejecuta pruebas con puertos locales 26571, 26573 y 26579. Reinicia dev tras editar shared o server. Vite recarga el cliente. Reinicia online tras cualquier cambio.

[Controles terrestres](docs/GAME_DESIGN.md) · [Seis pistas](docs/MAPS_AND_LEVELS.md) · [Reglas](docs/GAME_RULES.md)
