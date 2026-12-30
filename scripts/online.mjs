import { spawn, spawnSync } from "node:child_process";
import { networkInterfaces } from "node:os";
import { existsSync } from "node:fs";
import { bin, install } from "cloudflared";
import qr from "qrcode-terminal";
import { preview } from "vite";

const local = process.argv.includes("--local");
const host = "127.0.0.1";
const url = "http://127.0.0.1:4187";
process.env.PORT = "26583";
process.env.GAME_BIND = host;
process.env.GAME_SERVER = "http://127.0.0.1:26583";

// ngrok si está instalado; si no, cloudflared.
const ngrok = !local && spawnSync("ngrok", ["version"]).status === 0;
if (!local && !ngrok && !existsSync(bin)) await install(bin, {});
await import("../apps/server/dist/index.js");
await preview({
  root: "apps/client",
  preview: { host: local ? host : "0.0.0.0", port: 4187, strictPort: true },
});
console.log("MB Guy local", url);

function show(title, link) {
  qr.generate(link, { small: true }, (code) =>
    console.log(`\n${title}\n${code}\n👉 ${link}`),
  );
}

if (!local) {
  const ip = Object.values(networkInterfaces())
    .flat()
    .find((n) => n.family === "IPv4" && !n.internal)?.address;
  if (ip) show("📶 MISMO WIFI", `http://${ip}:4187`);
  console.log("\nCreando link público...");
  const tunnel = ngrok
    ? spawn("ngrok", ["http", "4187", "--host-header=localhost", "--log=stdout"], {
        stdio: ["ignore", "pipe", "pipe"],
      })
    : spawn(bin, ["tunnel", "--url", url, "--http-host-header", "localhost"], {
        stdio: ["ignore", "pipe", "pipe"],
      });
  let shown = false;
  let log = "";
  const read = (data) => {
    if (shown) return;
    log = (log + data).slice(-4000);
    const link = log.match(
      ngrok
        ? /url=(https:\/\/\S+)/
        : /(https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com)/,
    )?.[1];
    if (!link) return;
    shown = true;
    show("🌍 DESDE CUALQUIER LUGAR", link);
    console.log("\nCtrl+C para cerrar.");
  };
  tunnel.stdout.on("data", read);
  tunnel.stderr.on("data", read);
  const stop = () => tunnel.kill("SIGTERM");
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  process.once("exit", stop);
  tunnel.once("error", (error) => {
    console.error(error);
    process.exit(1);
  });
  tunnel.once("exit", (code) => {
    if (code) console.error(log);
    process.exit(code ?? 0);
  });
}
