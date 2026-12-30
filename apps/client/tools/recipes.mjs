// Personajes nuevos: una receta por identificador, sin tocar las listas de
// models.mjs. El mismo identificador debe existir en el catálogo (skins.ts);
// su `color` llega como `coat`. Guía en ../public/models/README.md.
//
// export const recipes = {
//   medusa: {
//     trim: "5a2a82", // Color de los ojos en `face` y acento propio.
//     draw(kit) {
//       const { on, coat, eyes, smile } = kit;
//       on("head"); // Coordenadas de modelo: pies en 0, frente +Z, altura 1,6–2.
//       ball(kit, coat, 0, 1.3, 0, 0.42, 0.38, 0.36); // recipes/parts.mjs
//       eyes(0.16, 1.27, 0.34);
//       smile();
//       body(kit, coat); // Torso en su hueso.
//       arms(kit, { sleeve: coat }); // Los seis huesos son obligatorios:
//       legs(kit, { leg: coat }); // `outfit(c, a, b, style)` también los crea.
//     },
//   },
// };
import { animals } from "./recipes/animals.mjs";
import { foods } from "./recipes/foods.mjs";
import { machines } from "./recipes/machines.mjs";
import { wonders } from "./recipes/wonders.mjs";

export const recipes = { ...foods, ...machines, ...animals, ...wonders };
