@echo off
title Iniciar Servidores D^&D
color 0A

echo =======================================================
echo     Iniciando Servidores de D^&D (Tiendas y Fichas)
echo =======================================================
echo.

echo [1/2] Iniciando servidor de Fichas de Personajes (Frontend + Backend)...
cd /d "%~dp0Fichas de personajes\app"
start "Fichas y Backend" cmd /k "npm run dev"

echo [2/2] Iniciando servidor estatico para Tiendas...
cd /d "%~dp0Tiendas"
start "Tiendas" cmd /k "npx -y http-server -p 3001 -c-1 -o"

echo.
echo =======================================================
echo Los servidores se estan ejecutando en ventanas separadas.
echo.
echo - Fichas de personajes se abrira mediante Vite (http://localhost:5174).
echo - El backend esta corriendo en http://localhost:3002.
echo - Tiendas se abrira automaticamente en http://localhost:3001.
echo =======================================================
echo.
echo Presiona cualquier tecla para salir de este lanzador.
pause > nul
