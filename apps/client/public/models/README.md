# Modelos de MB Guy

64 diseños originales. Cada identificador del [catálogo](../../../../packages/shared/src/skins.ts) corresponde a un GLB y una miniatura WebP. Frente +Z, pies en el origen, altura aproximada de 1,6 a 2 m. Esqueleto de seis huesos con pesos rígidos (Chest, Face, ArmL, ArmR, LegL y LegR): un draw call más su sombra. Clips Idle, Walk, Run, Jump, Fall, Land, Victory y Emote.

- `projectx` (secreta) es aparte: el [Soldier.glb de three.js](https://threejs.org/examples/models/gltf/Soldier.glb) sin modificar, con esqueleto; ver [Soldier.tsx](../../src/scene/Soldier.tsx). No sale en el catálogo ni en los bots; se equipa tocando cinco veces el contador de Personajes.
- Regenerar con Node 26 desde la raíz mediante `node apps/client/tools/models.mjs`. Añadir el ID como argumento para exportar solo uno.
- El [generador](../../tools/models.mjs) interpola secciones y perfiles por personaje y hornea oclusión aproximada sobre colores de vértice. Las familias comparten patrones de ropa y animación. Los 20 más recientes son recetas en [recipes/](../../tools/recipes/), con formas reutilizables en [parts.mjs](../../tools/recipes/parts.mjs).
- El [empaquetado](../../tools/rig.mjs) une las piezas, crea los niveles `LOD0` (completo), `LOD1` (~3500 triángulos) y `LOD2` (~1200) sobre los mismos vértices, cuantiza y comprime con `EXT_meshopt_compression`. Quien cargue un GLB necesita `MeshoptDecoder` y debe mostrar un solo nivel.
- [Character.tsx](../../src/scene/Character.tsx) usa un material compartido (Face, el hueso 1, lleva el barniz), cambia de nivel a 15 y 26 m con 1,5 m de histéresis y no anima fuera de cámara.

## Añadir un personaje

1. Añadir el identificador en el [catálogo](../../../../packages/shared/src/skins.ts) (`model` igual al identificador).
2. Añadir su receta en uno de los archivos de [recipes/](../../tools/recipes/) (ejemplo comentado en [recipes.mjs](../../tools/recipes.mjs)). Presupuesto de LOD0: hasta ~16 000 triángulos. Altura 1,55–2,1 m, pies en 0, frente +Z.
3. `node apps/client/tools/models.mjs <id>`; LOD, huesos, compresión y los ocho clips son automáticos.
4. Guardar la miniatura desde /tools/portraits.html y ejecutar `npm run build -w shared` y la prueba de modelos.

- Con `npm run dev`, abrir /tools/portraits.html. Pulsar la miniatura para descargarla y guardarla junto al GLB.
- Ejecutar `node --test packages/shared/tests/models.test.mjs` después de compilar shared. Revisar también el giro completo, accesorios y contacto con el suelo en el juego.
