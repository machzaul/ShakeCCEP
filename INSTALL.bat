@echo off
title COCA-COLA SHAKE - ONE CLICK INSTALLER AND SETUP
color 0A
cd /d "%~dp0"

echo =========================================================
echo   COCA-COLA SHAKE KIOSK - AUTO INSTALLER
echo =========================================================
echo.

:: 1. Check Python
echo [1/4] Memeriksa Python...
where python >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python tidak terdeteksi di PATH sistem!
    echo Silakan install Python 3.10+ dari python.org
    echo.
    pause
    exit /b 1
)

echo Python terdeteksi. Menginstall dependensi BLE dan WebSocket...
call python -m pip install -r python\requirements.txt
if %ERRORLEVEL% NEQ 0 (
    echo [PERINGATAN] Ada kendala saat menginstall library Python.
) else (
    echo [OK] Library Python berhasil terpasang.
)
echo.

:: 2. Check Node.js dan Package Manager
echo [2/4] Memeriksa Node.js dan Package Manager...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js tidak terdeteksi di PATH sistem!
    echo Silakan install Node.js LTS dari https://nodejs.org/
    echo.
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

if %ERRORLEVEL% NEQ 0 (
    echo [PERINGATAN] Ada kendala saat install paket npm atau pnpm.
) else (
    echo [OK] Dependensi Node.js berhasil terpasang.
)
echo.

:: 3. Build Next.js Production
echo [3/4] Melakukan build Next.js Production...
where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    call pnpm build
) else (
    call npm run build
)

if %ERRORLEVEL% NEQ 0 (
    echo [PERINGATAN] Build Next.js mengalami kendala.
) else (
    echo [OK] Build Next.js Production selesai.
)
echo.

:: 4. Windows Firewall Setup
echo [4/4] Konfigurasi Windows Firewall untuk Operator Mobile...
echo Membuka port 3000 dan port 8765 di Windows Firewall...
netsh advfirewall firewall delete rule name="CocaCola Kiosk Web (Port 3000)" >nul 2>&1
netsh advfirewall firewall add rule name="CocaCola Kiosk Web (Port 3000)" dir=in action=allow protocol=TCP localport=3000 profile=any >nul 2>&1
netsh advfirewall firewall delete rule name="CocaCola Kiosk BLE WS (Port 8765)" >nul 2>&1
netsh advfirewall firewall add rule name="CocaCola Kiosk BLE WS (Port 8765)" dir=in action=allow protocol=TCP localport=8765 profile=any >nul 2>&1

echo.
echo =========================================================
echo   INSTALASI DAN SETUP SELESAI DENGAN SUKSES!
echo   Untuk menjalankan game kiosk, cukup klik dua kali:
echo   --^> START_KIOSK.bat
echo =========================================================
echo.
pause
