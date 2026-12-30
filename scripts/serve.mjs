// Producción en un solo servicio (Render): la web en PORT y el juego detrás, en /game.
import { preview } from "vite";

const port = Number(process.env.PORT || 10000);
const inner = process.env.GAME_PORT || "26583";
process.env.PORT = inner;
process.env.GAME_BIND = "127.0.0.1";
process.env.GAME_SERVER = `http://127.0.0.1:${inner}`;

await import("../apps/server/dist/index.js");
await preview({
  root: "apps/client",
  preview: {
    host: "0.0.0.0",
    port,
    strictPort: true,
    // Render pone el dominio público en RENDER_EXTERNAL_HOSTNAME.
    allowedHosts: [".onrender.com", process.env.RENDER_EXTERNAL_HOSTNAME].filter(Boolean),
  },
});
console.log("MB Guy en el puerto", port);
