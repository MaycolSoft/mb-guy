/// <reference types="vite/client" />
declare const __VERSION__: string;

/**
 * Avisa con un botón flotante si hay una compilación nueva o si falla la carga
 * de un archivo antiguo. Nunca recarga solo: decide el usuario.
 */
export function watchVersion() {
  // En desarrollo no existe version.json.
  if (import.meta.env.DEV) return;
  let button: HTMLButtonElement | undefined;
  function offer(title: string) {
    if (!button) {
      button = document.createElement("button");
      button.className = "updateButton";
      button.onclick = () => location.reload();
      document.body.append(button);
    }
    button.innerHTML = `<small>${title}</small>🔄 Actualizar`;
  }
  async function check() {
    if (button || document.hidden) return;
    try {
      const response = await fetch("/version.json", { cache: "no-store" });
      if (!response.ok) return;
      const { version } = await response.json();
      if (typeof version === "string" && version !== __VERSION__)
        offer("Versión nueva");
    } catch {
      /* Sin conexión: se reintenta. */
    }
  }
  // Un despliegue borra los chunks antiguos: la carga diferida falla.
  window.addEventListener("vite:preloadError", () => {
    offer("Error al cargar");
    button!.classList.add("failed");
  });
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
  setInterval(check, 15000);
  void check();
}
