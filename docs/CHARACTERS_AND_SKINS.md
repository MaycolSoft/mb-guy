# Personajes y skins · 06

El [catálogo](../packages/shared/src/skins.ts) conserva los identificadores existentes y ofrece 64 [modelos GLB](../apps/client/public/models/README.md). [Personajes](../apps/client/src/ui/SkinPicker.tsx) presenta una galería continua con miniaturas WebP, giro táctil de 360°, botón Frente y ocho animaciones. Las rarezas son visuales. Al cargar se sortea un personaje excluyendo el último ID si hay `localStorage`. `mb.skin` guarda la selección actual y `mb.name` el nombre. El dado excluye al personaje visible.

[Character](../apps/client/src/scene/Character.tsx) carga solo los GLB visibles, comparte geometrías y materiales, clona el rig y crea un AnimationMixer por instancia. Al desmontar libera el mezclador y descarta recursos inactivos cuando supera el límite de caché. Usa mapas procedurales de normales, oclusión y rugosidad. El estudio añade entorno, luz de recorte y sombra. Si falla la descarga se muestra una figura de reserva.

[Avatar](../apps/client/src/scene/Avatar.tsx) deriva la animación del movimiento y llegada. El servidor valida skinId al entrar y replica el ID. La cápsula Rapier es común. Verificar nombres, cargas lentas, cambio al recargar y 32 participantes en teléfonos reales.
