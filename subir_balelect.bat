@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul

echo ============================================================
echo   BALELECT - Subida automatica a GitHub (sin pedir usuario)
echo ============================================================
echo.

cd /d "%~dp0"

where git >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Git no esta instalado. Descargalo en: https://git-scm.com/download/win
    pause
    exit /b 1
)

if not exist ".git" (
    git init
)
git branch -M main

git add index.html manifest.json sw.js README.md subir_balelect.bat
git diff --cached --quiet
if errorlevel 1 (
    git commit -m "feat: app web PWA BALELECT lista para ejecucion directa"
)

REM 1) Intentar detectar usuario automaticamente desde la URL de origin existente
set GH_USER=
for /f "tokens=*" %%r in ('git remote get-url origin 2^>nul') do set REMOTE_URL=%%r
if not "!REMOTE_URL!"=="" (
    for /f "tokens=3,4 delims=/" %%a in ("!REMOTE_URL!") do (
        if /i "%%a"=="github.com" set GH_USER=%%b
    )
    if "!GH_USER!"=="" (
        for /f "tokens=2 delims=:" %%a in ("!REMOTE_URL!") do (
            for /f "tokens=1 delims=/" %%b in ("%%a") do set GH_USER=%%b
        )
    )
)

REM 2) Si no habia remote, intentar leer el usuario guardado en el Administrador de Credenciales de Windows
if "!GH_USER!"=="" (
    for /f "tokens=2 delims==" %%u in ('printf "protocol=https\nhost=github.com\n\n" ^| git credential fill 2^>nul ^| findstr /b "username="') do (
        set GH_USER=%%u
    )
)

REM 3) Si sigue vacio, intentar con GitHub CLI si estuviera instalado en ruta estandar o PATH
if "!GH_USER!"=="" (
    where gh >nul 2>&1
    if not errorlevel 1 (
        for /f "tokens=*" %%u in ('gh api user --jq ".login" 2^>nul') do set GH_USER=%%u
    )
)

REM 4) Ultimo respaldo: leer git config user.name (sin espacios)
if "!GH_USER!"=="" (
    for /f "tokens=*" %%u in ('git config user.name 2^>nul') do set GH_USER=%%u
    set GH_USER=!GH_USER: =!
)

if "!GH_USER!"=="" (
    echo [ERROR] No se pudo detectar tu usuario de GitHub automaticamente.
    echo Abre una terminal una sola vez y ejecuta:
    echo   git remote add origin https://github.com/TU_USUARIO/BALELECT.git
    pause
    exit /b 1
)

echo [OK] Usuario detectado automaticamente: !GH_USER!

git remote remove origin >nul 2>&1
git remote add origin "https://github.com/!GH_USER!/BALELECT.git"

echo [1/2] Subiendo archivos a https://github.com/!GH_USER!/BALELECT.git ...
git push -u origin main --force
if errorlevel 1 (
    echo.
    echo [AVISO] Si el repositorio BALELECT aun no existe en tu GitHub, crealo en:
    echo https://github.com/new (nombre: BALELECT) y vuelve a ejecutar este .bat.
    pause
    exit /b 1
)

where gh >nul 2>&1
if not errorlevel 1 (
    gh api --method POST "repos/!GH_USER!/BALELECT/pages" -f "source[branch]=main" -f "source[path]=/" >nul 2>&1
    gh api --method PUT "repos/!GH_USER!/BALELECT/pages" -f "source[branch]=main" -f "source[path]=/" >nul 2>&1
)

echo.
echo ============================================================
echo   COMPLETADO. Tu app web estara activa en:
echo   https://!GH_USER!.github.io/BALELECT/
echo ============================================================
pause
