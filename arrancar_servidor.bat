@echo off
title Servidor D^&D - Fichas, Tienda y Cloudflare Tunnel
color 0B

echo ================================================================
echo     INICIANDO SERVIDORES DE D^&D (FICHAS + TIENDA) Y TUNEL
echo ================================================================
echo.

echo [1/2] Iniciando Servidor de Fichas y Tienda (Backend: 3002 + Frontend: 5174)...
cd /d "%~dp0Fichas de personajes\app"
start "Servidor D&D (Node + Vite)" cmd /k "npm run dev"

timeout /t 3 /nobreak > nul

echo [2/2] Iniciando Tunel de Cloudflare...
cd /d "%~dp0"
if exist "%~dp0cloudflared.exe" (
    start "Tunel Cloudflare" cmd /k ""%~dp0cloudflared.exe" tunnel --url http://localhost:5174"
) else (
    start "Tunel Cloudflare" cmd /k "cloudflared tunnel --url http://localhost:5174"
)

echo.
echo ================================================================
echo   TODO LISTO PARA JUGAR!
echo.
echo   - Acceso Local (Master - Fichas):
echo     http://localhost:5174
echo.
echo   - Acceso Local (Master - Tienda):
echo     http://localhost:5174/tienda/
echo.
echo   - Enlace Publico para Jugadores:
echo     Mira la ventana abierta de "Tunel Cloudflare" y copia el enlace
echo     generado (termina en https://xxxx.trycloudflare.com).
echo     (La tienda publica estara en https://xxxx.trycloudflare.com/tienda/)
echo ================================================================
echo.
echo Abriendo Fichas y Tienda en tu navegador...
start "" "http://localhost:5174"
timeout /t 1 /nobreak > nul
start "" "http://localhost:5174/tienda/"
echo.
echo Puedes cerrar esta ventana. Los servidores seguiran corriendo.
pause > nul
