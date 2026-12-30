import type { Theme } from "./types.js";
export const skyCircuit: Theme = {
  colors: {
    structure: "#243650",
    platform: "#5278B8",
    surface: "#E4EDF5",
    energy: "#26D9D1",
    safe: "#22C98A",
    obstacle: "#FF8A42",
    warning: "#FFD447",
    danger: "#F0485A",
  },
  sky: { top: "#3F6FB5", middle: "#BFDDF2", bottom: "#8FB9DD" },
  abyss: "#4A74AC",
  clouds: { top: "#EAF4FC", shade: "#A9C8E6" },
  distant: { body: "#3D5785", trim: "#DCE6F2", glow: "#3FE3DC" },
  fog: { color: "#BFDDF2", near: 55, far: 176 },
  light: {
    sun: "#FFF3E0",
    sunIntensity: 2.1,
    ambient: "#DCEBFF",
    ground: "#5A6C94",
    ambientIntensity: 1.6,
  },
};
