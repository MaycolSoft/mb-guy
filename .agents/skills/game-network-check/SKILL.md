---
name: game-network-check
description: Diagnosticar reservas, sincronización o desconexiones de salas Colyseus en MB Guy.
---

# Diagnóstico de sala

1. Aísla la capa según el [contrato](../../../docs/NETWORKING.md). Si falla HTTP revisa /game/health, proxy y registro. Si falla WebSocket revisa reserva, admisión y código de cierre. Omite nombres, tickets y códigos en informes.
2. En vuelo sigue fly → AirRoom → frame → airScene y [prueba aérea](../../../apps/server/tests/air.test.mjs). En tierra sigue seq → validación → paso → ack → render. Busca el primer desacuerdo entre RaceRoom, Simulation y Online. Consulta [física](../../../docs/PHYSICS.md) solo ante errores de contacto o reaparición.
3. Para reproducir usa la [prueba de salas](../../../apps/server/tests/rooms.test.mjs) mediante npm test y las [dos pestañas](../../../README.md) cuando corresponda. Separa fallo de transporte, estado y presentación. Registra el resultado sin inferir validación visual del SDK.
