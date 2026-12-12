# BALELECT — PWA y Backend Python (REBT · Abegondo 220 m²)

Proyecto de aplicación web progresiva (PWA) y API en Python (FastAPI) para el cálculo eléctrico orientativo de una vivienda unifamiliar de **220 m²** (vivienda + sótano) en **Abegondo (A Coruña)**, con suministro monofásico **230 V**, acometida subterránea y tramo de referencia de **10 m**.

## Estructura del paquete

* `frontend/index.html`: Interfaz PWA completa con cálculo en tiempo real, selector de coeficientes de simultaneidad (`0.2`, `0.5`, `0.8`, `1`), conmutador de balanceo SPL para 2 cargadores VE, cuadro CGMP, red Ethernet Cat 6 y **6 entornos de color** (`Claro`, `Sistema`, `Gris claro`, `Gris medio`, `Gris oscuro` y `Oscuro`).
* `manifest.json`: Manifiesto de aplicación web progresiva.
* `sw.js`: Service Worker básico para caché local.
* `backend/main.py`: Servicio FastAPI (`POST /api/calcular`) con validación de datos y lógica de cálculo.
* `backend/requirements.txt`: Dependencias de Python.

## Ejecución rápida

### Backend (Python)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend (servidor estático)
```bash
python -m http.server 5500
```
Abre `http://localhost:5500/frontend/index.html` en tu navegador.

## Subir a GitHub
```bash
git init
git add .
git commit -m "feat: proyecto PWA y API Python BALELECT Abegondo"
git branch -M main
git remote add origin https://github.com/<TU-USUARIO>/balelect-abegondo.git
git push -u origin main
```
