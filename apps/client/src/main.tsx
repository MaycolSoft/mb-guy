import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import { InviteNotice } from "./ui/Invites.js";
import { Fullscreen } from "./ui/Fullscreen.js";
import { startSocial } from "./network/social.js";
import { watchVersion } from "./update.js";
import "./style.css";
startSocial();
watchVersion();
createRoot(document.getElementById("root")!).render(
  <>
    <App />
    <InviteNotice />
    <Fullscreen />
  </>,
);
import "@fontsource/lilita-one/latin-400.css";
import "./hub.css";
// iPhone hace zoom con toques repetidos aunque el CSS lo prohíba, y dentro de la
// partida no se puede deshacer. Se anulan el doble toque y el pellizco.
let lastTap = -1000;
document.addEventListener(
  "touchend",
  (e) => {
    const el = e.target as Element;
    const quick = e.timeStamp - lastTap < 400;
    lastTap = e.timeStamp;
    if (el.closest("input, textarea, select")) return;
    // Los controles de juego usan pointer: nunca necesitan el click.
    const control =
      el.closest(".touch, .look") && !el.closest(".look button");
    if (!control && !quick) return;
    e.preventDefault();
    // Anular el toque anula también su click: se repone en los botones.
    if (!control)
      el.closest<HTMLElement>("button, a, label, summary")?.click();
  },
  { passive: false },
);
document.addEventListener("dblclick", (e) => e.preventDefault());
// Dos pulgares a la vez parecen un pellizco. Si ya hay zoom, se deja salir.
document.addEventListener("gesturestart", (e) => {
  if ((window.visualViewport?.scale ?? 1) < 1.01) e.preventDefault();
});
