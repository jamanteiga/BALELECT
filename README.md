# BALELECT — Cálculo Eléctrico REBT (100 % Web / PWA)

Aplicación web progresiva (PWA) autónoma —sin necesidad de servidor backend— para el cálculo eléctrico orientativo de una vivienda unifamiliar de **220 m²** (vivienda + sótano) en **Abegondo (A Coruña)**, suministro monofásico **230 V**, acometida subterránea y tramo de **10 m**.

## Archivos incluidos en la raíz (listo para GitHub Pages)

* `index.html`: Aplicación completa ejecutable directamente desde navegador o web. Incluye:
  * Cálculo en tiempo real de potencia instalada, simultánea y previsión de carga.
  * Desplegable de coeficiente de simultaneidad (`0.2`, `0.5`, `0.8`, `1`) por receptor.
  * Balanceo dinámico SPL entre los 2 cargadores de vehículo eléctrico y control del límite monofásico UFD (`14,49 kW` / `63 A`).
  * Dimensionamiento orientativo de Derivación Individual (`10 m`, caída $\le 1\%$) y circuitos `C1..C13`.
  * Inventario de red Ethernet **Cat 6 / RJ45** hasta el RTR.
  * **6 entornos de color** (`Claro`, `Sistema`, `Gris claro`, `Gris medio`, `Gris oscuro` y `Oscuro`) y guardado automático en `localStorage`.
* `manifest.json` y `sw.js`: Soporte PWA e instalación offline.
* `subir_balelect.bat`: Script automático para Windows que inicializa Git, crea el repositorio `BALELECT`, sube todos los archivos y activa GitHub Pages.

## Despliegue en 1 clic (Windows)

1. Descomprime todos los archivos en una carpeta (por ejemplo `C:\BALELECT`).
2. Haz doble clic en **`subir_balelect.bat`**.
3. Abre `https://<tu-usuario>.github.io/BALELECT/`.
