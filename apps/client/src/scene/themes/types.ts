/** Apariencia de un mapa. Solo visual: nunca cambia medidas ni colisiones. */
export interface Theme {
  colors: {
    structure: string;
    platform: string;
    surface: string;
    energy: string;
    /** Casilla comprobada: se puede pisar. */
    safe: string;
    obstacle: string;
    warning: string;
    /** Caída inminente o peligro letal. */
    danger: string;
  };
  sky: { top: string; middle: string; bottom: string };
  /** Color del vacío al mirar recto hacia abajo. */
  abyss: string;
  clouds: { top: string; shade: string };
  /** Estructuras flotantes lejanas; nunca se pisan. */
  distant: { body: string; trim: string; glow: string };
  fog: { color: string; near: number; far: number };
  light: {
    sun: string;
    sunIntensity: number;
    ambient: string;
    ground: string;
    ambientIntensity: number;
  };
}
