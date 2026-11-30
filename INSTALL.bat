@echo off
setlocal EnableDelayedExpansion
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
    echo [ERROR] Python tidak terdeteksi di PATH sistem!
    echo Silakan install Python 3.10+ dari python.org dan pastikan centang 'Add Python to PATH'.
    echo.
    pause
    exit /b 1
)

echo Python terdeteksi. Menginstall dependensi BLE & WebSocket...
call python -m pip install --upgrade pip >nul 2>&1
call python -m pip install -r python\requirements.txt
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [PERINGATAN] Gagal atau ada kendala saat menginstall library Python.
    echo Pastikan komputer terhubung ke internet.
    echo.
) else (
    echo [OK] Library Python berhasil terpasang.
)
echo.

:: 2. Check Node.js & Package Manager
echo [2/4] Memeriksa Node.js & Package Manager...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js tidak terdeteksi di PATH sistem!
    echo Silakan install Node.js LTS (v18 atau v20+) dari https://nodejs.org/
    echo.
    pause
    exit /b 1
)

where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Menggunakan pnpm install...
    call cmd.exe /c "pnpm install"
) else (
    echo pnpm tidak ditemukan, menggunakan npm install...
    call cmd.exe /c "npm install"
)

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [PERINGATAN] Ada kendala saat install paket npm/pnpm.
    echo.
) else (
    echo [OK] Dependensi Node.js berhasil terpasang.
)
echo.

:: 3. Build Next.js Production
echo [3/4] Melakukan build Next.js Production...
where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    call cmd.exe /c "pnpm build"
) else (
    call cmd.exe /c "npm run build"
)

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [PERINGATAN] Build Next.js mengalami kendala atau gagal.
    echo.
) else (
    echo [OK] Build Next.js Production selesai.
)
echo.

:: 4. Windows Firewall Setup Prompt
echo [4/4] Konfigurasi Windows Firewall untuk Operator Mobile...
echo Membuka port 3000 (Next.js) dan 8765 (BLE WebSocket)...
if exist "scripts\setup_firewall.bat" (
    call scripts\setup_firewall.bat
)

echo.
echo =========================================================
echo   INSTALASI & SETUP SELESAI!
echo   Untuk menjalankan game kiosk, cukup klik dua kali:
echo   --^> START_KIOSK.bat
echo =========================================================
echo.
pause
