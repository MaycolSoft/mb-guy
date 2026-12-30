# Simulación

Metros, segundos, Y vertical y avance hacia −Z. Las posiciones representan el centro de la cápsula. Valores iniciales ajustables tras pruebas.

- Inicializar Rapier una vez por entorno antes de crear mundos. Gravedad −20 m/s². Paso fijo de 1/60 s con acumulador y máximo cinco pasos por actualización. Medir retrasos.
- Cápsula dinámica de radio 0,35 m y semialtura del segmento 0,45 m. Bloquear rotaciones. Separar grupos para que jugadores atraviesen a otros jugadores y choquen con el escenario.
- Normalizar dirección y aplicar velocidad horizontal de hasta 6 m/s conservando velocidad vertical. Detectar suelo con rayo descendente de 0,87 m desde el centro de la cápsula, excluir cuerpo propio y sensores, aceptar normales con Y ≥ 0,7. Salto de 8 m/s al pulsar en suelo. Una segunda pulsación durante ese salto fija la dirección, impulsa a 8 m/s horizontales y ajusta la velocidad vertical al intervalo de 3,5 a 4,5 m/s. Los lanzadores conservan su trayectoria.
- En carreras y práctica, la zambullida termina en un deslizamiento de panza. Durante 36 pasos (0,6 s) se consume la entrada sin saltar ni cambiar de dirección. Al pulsar durante los primeros 24 pasos, la voltereta sustituye el resto de la recuperación por 12 pasos (0,2 s). El salto simple permite volver a saltar al tocar el suelo. En MB WAR se mantiene el deslizamiento de combate.
- Cada paso actualiza obstáculos cinemáticos, consume entradas, avanza Rapier, consulta contactos y sensores, procesa caídas y meta, y publica el estado. En 05 marcar finish hasta reaparecer. En 07 computar llegada solo durante carrera activa.
- Tras caer por debajo de Y = −5, restaurar plaza inicial con velocidad cero y limpiar salto. Señalar una discontinuidad incrementando un contador respawn en el jugador para reiniciar interpolación.

Pruebas de [avatar](phases/PHASE_03.md) y [pista](phases/PHASE_04.md), incluidos bordes y golpe lateral. Registrar penetraciones y pasos perdidos. El modelo visual se ajusta al cuerpo independientemente de su escala.
