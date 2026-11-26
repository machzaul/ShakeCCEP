@echo off
title COCA-COLA SHAKE - ONE CLICK INSTALLER & SETUP
color 0A
cd /d "%~dp0"

echo =========================================================
echo   COCA-COLA SHAKE KIOSK - AUTO INSTALLER & DEPENDENCIES
echo =========================================================
echo.

:: 1. Check Python
echo [1/4] Memeriksa Python...
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python tidak terdeteksi di PATH!
    echo Silakan install Python 3.10+ dan centang 'Add Python to PATH'.
    pause
    exit /b 1
)
echo Python OK. Menginstall dependensi BLE & WebSocket...
pip install -r python\requirements.txt
if %ERRORLEVEL% NEQ 0 (
    echo [PERINGATAN] Gagal install pip packages. Pastikan ada koneksi internet.
)

:: 2. Check Node.js & pnpm / npm
echo.
echo [2/4] Memeriksa Node.js & Package Manager...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js tidak terdeteksi di PATH!
    echo Silakan install Node.js (v18 atau v20 LTS).
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Menggunakan pnpm install...
    call pnpm install
) else (
    echo pnpm tidak ditemukan, menggunakan npm install...
    call npm install
)

:: 3. Build Next.js Production
echo.
echo [3/4] Melakukan build Next.js Production...
where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    call pnpm build
) else (
    call npm run build
)

:: 4. Windows Firewall Setup Prompt
echo.
echo [4/4] Konfigurasi Windows Firewall untuk Operator Mobile...
echo Membuka port 3000 (Next.js) dan 8765 (BLE WebSocket)...
call scripts\setup_firewall.bat

echo.
echo =========================================================
echo   INSTALASI & SETUP SELESAI DENGAN SUKSES!
echo   Untuk menjalankan game kiosk, cukup klik dua kali:
echo   --^> START_KIOSK.bat
echo =========================================================
pause
