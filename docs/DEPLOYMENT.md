# Entornos

## Docker local

Desde la raíz con Docker Compose, ejecutar `docker compose up --build`. Evitar ejecutar simultáneamente el [modo npm](../README.md). Vite escucha en todas las interfaces del contenedor y usa GAME_SERVER=http://server:2567. Abrir http://localhost:5173 en dos pestañas y comprobar /game/health. Para móvil usar la IP LAN en red de confianza. Revisar `docker compose logs server`. Detener con `docker compose down`.

## Producción · fase 09

VPS autorizado con Docker Compose. Apuntar DNS A al VPS y publicar solo 80 y 443 TCP para el juego. Copiar [.env.example](../.env.example) a .env. Usar DOMAIN sin esquema, ALLOWED_ORIGIN exacto con https y sin barra final, RELEASE único por revisión. Sin secretos en el cliente.

```sh
docker compose -f compose.prod.yaml config -q
docker compose -f compose.prod.yaml build
docker compose -f compose.prod.yaml run --rm --no-deps web caddy validate --config /etc/caddy/Caddyfile
docker compose -f compose.prod.yaml up -d --no-build --wait
docker compose -f compose.prod.yaml ps
```

Caddy sirve el cliente estático, mantiene certificados en volumen y quita /game al reenviar HTTP y WSS a server:2567 interno. Exige Origin para reservas, resolución y WebSocket. GET /game/health sin upgrade admite sondeos sin Origin. El filtro limita navegadores, cualquier cliente externo puede enviar esa cabecera. Express ve la IP del proxy, así que el límite de /resolve se comparte entre jugadores.

## Ensayo y reversión

En archivo .env.qa separado usar DOMAIN=localhost, ALLOWED_ORIGIN=https://localhost:39443, RELEASE=qa1, BIND_IP=127.0.0.1, HTTP_PORT=39080 y HTTPS_PORT=39443. Sustituir en los comandos anteriores `docker compose` por `docker compose -p mbqa --env-file .env.qa`. Para confiar solo durante la prueba, copiar el certificado raíz local de Caddy y usarlo con curl.

```sh
docker compose -p mbqa --env-file .env.qa -f compose.prod.yaml cp web:/data/caddy/pki/authorities/local/root.crt /tmp/mbqa.crt
curl --cacert /tmp/mbqa.crt https://localhost:39443/game/health
```

Probar dos versiones en ensayo. Guardar ambas imágenes de la versión anterior. Esperar a que no haya salas activas antes de cambiar versión o reiniciar. Para revertir, recuperar RELEASE anterior y repetir `up -d --no-build --wait` con los mismos parámetros. Conservar volúmenes. Tras cada cambio probar HTTPS, modelos GLB, reservas, WSS y carrera desde móvil y escritorio en dos redes. Confirmar 403 con origen ajeno.

## Aviso de versión nueva

Cada compilación del cliente emite /version.json. Las pestañas abiertas lo consultan cada 15 s, al volver a primer plano y al recuperar la red, y muestran un botón flotante «Actualizar». Nunca recargan solas. También aparece si falla la carga de un chunk antiguo. Recargar durante una partida saca al jugador de la sala.

Caddy envía `immutable` solo a /assets/*, `no-store` a /version.json y `no-cache` al resto. No colocar delante una CDN que ignore esas cabeceras. Comprobar con `curl -I https://DOMINIO/version.json`. En el ensayo, desplegar qa2 con una pestaña de qa1 abierta y confirmar que aparece el botón.

Vigilar memoria, CPU, retraso del tick, conexiones y cierres inesperados. Evitar registrar nombres y códigos. Mantener una réplica mientras el registro viva en memoria.
