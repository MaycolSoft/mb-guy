# Fase 09 · Despliegue

## Objetivo
Jugar desde dos redes por HTTPS.

## Funciones
Preparar imágenes de producción · Configurar DNS, TLS y proxy · Ensayar despliegue y reversión

## Crear
compose.prod.yaml, deploy/Caddyfile, .env.example.

## Modificar
Dockerfile, docs/DEPLOYMENT.md y README.md.

## Dependencias
Requiere [fase 08](PHASE_08.md) verificada. VPS, dominio, Docker Compose, Caddy y acceso autorizado al entorno.

[DEPLOYMENT](../DEPLOYMENT.md), [ARCHITECTURE](../ARCHITECTURE.md).

## Implementación
Compilar cliente estático y servidor con shared. Usar rutas y controles de origen de la guía. Configurar salud, reinicio y persistencia TLS. Etiquetar versión previa y nueva.

## Criterios de aceptación
URL válida desde móvil y escritorio, reservas y WSS operativos y puerto interno sin publicar.

## Pruebas
Validar configuración, jugar desde dos redes, reiniciar sin salas y restaurar versión previa en ensayo.

## Resultado
Versión accesible y recuperable.

## Checklist
- [ ] Implementar las funciones indicadas.
- [ ] Verificar criterios y pruebas. Registrar evidencia en [estado](../PROJECT_STATUS.md).
