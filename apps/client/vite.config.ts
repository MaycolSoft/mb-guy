import { existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { defineConfig, type Plugin } from "vite";

// Vite preview no comprime los .glb (bajan menos de la mitad con gzip) y sus
// assets con hash se pueden guardar en caché para siempre.
function delivery(): Plugin {
  const zipped = new Map<string, Buffer>();
  return {
    name: "delivery",
    configurePreviewServer(server) {
      const { root, build } = server.config;
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0] ?? "";
        const dist = resolve(root, build.outDir);
        // Solo si existe: un chunk antiguo devuelve index.html y no debe quedarse.
        if (
          /^\/assets\/[\w-]+\.(js|css|woff2?)$/.test(path) &&
          existsSync(dist + path)
        )
          res.setHeader("Cache-Control", "public,max-age=31536000,immutable");
        if (
          !/^\/models\/[\w-]+\.glb$/.test(path) ||
          !String(req.headers["accept-encoding"]).includes("gzip")
        )
          return next();
        try {
          const file = dist + path;
          const info = await stat(file);
          const tag = `W/"${info.size}-${info.mtimeMs}"`;
          res.setHeader("ETag", tag);
          res.setHeader("Cache-Control", "no-cache");
          res.setHeader("Vary", "Accept-Encoding");
          if (req.headers["if-none-match"] === tag)
            return void res.writeHead(304).end();
          let body = zipped.get(file + tag);
          if (!body)
            zipped.set(file + tag, (body = gzipSync(await readFile(file))));
          res.writeHead(200, {
            "Content-Type": "model/gltf-binary",
            "Content-Encoding": "gzip",
            "Content-Length": body.length,
          });
          res.end(body);
        } catch {
          next();
        }
      });
    },
  };
}
const version = Date.now().toString(36);
export default defineConfig({
  define: { __VERSION__: JSON.stringify(version) },
  plugins: [
    delivery(),
    {
      name: "version",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ version }),
        });
      },
    },
  ],
  server: {
    strictPort: true,
    proxy: {
      "/game": {
        target: process.env.GAME_SERVER || "http://127.0.0.1:2567",
        ws: true,
        rewrite: (path) => path.replace(/^\/game/, ""),
      },
    },
  },
});
