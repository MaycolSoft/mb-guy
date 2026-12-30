import { useEffect, useState } from "react";
import { Maximize, Minimize, X } from "lucide-react";
import "./fullscreen.css";

// Safari de iPad todavía usa las variantes con prefijo.
type Doc = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};
type Root = HTMLElement & { webkitRequestFullscreen?: () => void };

const doc = document as Doc;
const installed =
  (navigator as Navigator & { standalone?: boolean }).standalone === true ||
  matchMedia("(display-mode: standalone)").matches;
const supported =
  !installed && Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
const full = () =>
  Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
const KEY = "mb.a2hs";

function toggle() {
  const root = document.documentElement as Root;
  if (full()) {
    if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {});
    else doc.webkitExitFullscreen?.();
  } else if (root.requestFullscreen)
    void root.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  else root.webkitRequestFullscreen?.();
}

/** Botón de pantalla completa o, en iPhone, aviso único para instalar. */
export function Fullscreen() {
  const [active, setActive] = useState(full);
  const [hint, setHint] = useState(() => {
    if (installed || supported || !/iPhone|iPod/.test(navigator.userAgent))
      return false;
    try {
      return !localStorage.getItem(KEY);
    } catch {
      return true;
    }
  });
  useEffect(() => {
    const change = () => setActive(full());
    const events = ["fullscreenchange", "webkitfullscreenchange"];
    events.forEach((e) => document.addEventListener(e, change));
    return () => events.forEach((e) => document.removeEventListener(e, change));
  }, []);
  function dismiss() {
    setHint(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  }
  const label = active ? "Salir de pantalla completa" : "Pantalla completa";
  return (
    <>
      {supported && (
        <button
          type="button"
          className="fsButton"
          aria-label={label}
          title={label}
          onClick={(e) => {
            // Sin foco: la barra espaciadora (saltar) no debe activarlo.
            e.currentTarget.blur();
            toggle();
          }}
        >
          {active ? <Minimize size={22} /> : <Maximize size={22} />}
        </button>
      )}
      {hint && (
        <div className="fsHint" role="note">
          <span>
            Para jugar sin barras: toca <b>Compartir</b> y luego{" "}
            <b>«Añadir a pantalla de inicio»</b>.
          </span>
          <button type="button" aria-label="Cerrar aviso" onClick={dismiss}>
            <X size={22} />
          </button>
        </div>
      )}
    </>
  );
}
