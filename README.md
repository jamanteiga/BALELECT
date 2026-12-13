# BALELECT — Paquete completo (Electricidad, Domótica, Telecomunicaciones/ICT y Documentación)

Este archivo `.zip` contiene **BALELECT v7** con mejoras de limpieza, saneamiento y seguridad en el lado cliente aplicadas sobre el paquete de cálculo eléctrico, **domótica y automatización**, **telecomunicaciones / ICT** y generación de memoria técnica:

- `index.html`: aplicación web unificada con:
  - **Seguridad y limpieza en cliente:** escapado HTML (`escapeHtml`) al generar informes/impresión, cabecera `Content-Security-Policy` restrictiva, apertura segura de ventanas (`noopener,noreferrer`), límite de tamaño (5 MB) y profundidad al importar JSON, y mensajes de error genéricos sin exponer detalles internos.
  - **Gestión de proyectos:** `+ Nuevo proyecto`, `Duplicar proyecto`, `Renombrar`, `Eliminar proyecto`, `Exportar JSON`, `Exportar todos`, `Cargar JSON` y `Restaurar ejemplo`.
  - **Domótica y automatización:** protocolos/buses (`KNX`, `DALI`, `Zigbee/Thread/Matter`, `Wi-Fi/MQTT`, `Bus propietario`), actuadores (relés, dimmers, persianas, termostatos, sensores, pasarelas), direcciones/grupos de bus y tabla resumen específica.
  - **Telecomunicaciones e ICT:** gestión de `RTR` / `PAU`, fibra óptica (`FO`), `RTV` coaxial, red `TBA` (`RJ45 Cat 6 / 6A`), videoportero `IP`, `CCTV` y puntos de acceso `Wi-Fi PoE`, con cómputo de tomas y longitud al `RTR`.
  - **Límites, avisos preventivos/exceso, `SPL` para cargadores VE** y botón **Generar toda la documentación** (`.md`, `.html` e impresión/PDF).
- `ejemplos/garaje-trifasico.json`: ejemplo de garaje trifásico (`400 V / 230 V`).
- `ejemplos/edificio-residencial-abegondo.json`: ejemplo de edificio residencial con servicios comunes, garaje trifásico y viviendas.
- `README.md`: guía y aviso de seguridad y normativa.

## Aviso de seguridad y normativa
Corta y bloquea la alimentación general antes de intervenir en cuadros, derivaciones, centralizaciones, puesta a tierra, tomas o maquinaria, verifica ausencia de tensión con instrumento homologado y contrasta siempre potencias, simultaneidad, equilibrado de fases (L1/L2/L3), calibres, diferenciales de 30 mA, selectividad, secciones, caídas de tensión, balanceo SPL, recarga de vehículo eléctrico, seguridad de máquinas/aperos, separación de Ethernet Cat 6 y pruebas en obra con el REBT, ICT, las normas de UFD y las fichas técnicas de cada equipo.
