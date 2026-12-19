@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Pasang Node.js 22.20 atau lebih baru. & pause & exit /b 1)
node buka.mjs
if errorlevel 1 pause
