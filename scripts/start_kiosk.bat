@echo off
TITLE Coca-Cola Shake Shake - Kiosk Launcher
color 0C

echo =======================================================
echo     COCA-COLA SHAKE SHAKE - OFFLINE KIOSK LAUNCHER
echo =======================================================
echo.

cd /d "%~dp0\.."

:: 1. Launch Python BLE Receiver & Local WebSocket Bridge
echo [1/3] Starting Python BLE Receiver and WebSocket Bridge (port 8765)...
start "BLE Receiver" cmd /c "python -u python\ble_receiver.py"

:: 2. Launch Local Next.js Application Server
echo [2/3] Starting Next.js Production Server (port 3000)...
start "Next.js Server" cmd /c "pnpm start"

:: Wait 4 seconds for services to initialize
ping 127.0.0.1 -n 5 >nul

:: 3. Launch Chrome / Edge in Fullscreen Kiosk Mode
echo [3/3] Launching Fullscreen Kiosk Browser...
set CHROME="C:\Program Files\Google\Chrome\Application\chrome.exe"
set CHROME_X86="C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
set EDGE="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
set KIOSK_DATA="%TEMP%\coca_cola_kiosk_data"

if exist %CHROME% (
    start "" %CHROME% --user-data-dir=%KIOSK_DATA% --kiosk --disable-pinch --overscroll-history-navigation=0 --no-first-run --autoplay-policy=no-user-gesture-required "http://localhost:3000"
) else if exist %CHROME_X86% (
    start "" %CHROME_X86% --user-data-dir=%KIOSK_DATA% --kiosk --disable-pinch --overscroll-history-navigation=0 --no-first-run --autoplay-policy=no-user-gesture-required "http://localhost:3000"
) else if exist %EDGE% (
    start "" %EDGE% --user-data-dir=%KIOSK_DATA% --kiosk --edge-kiosk-type=fullscreen --no-first-run --autoplay-policy=no-user-gesture-required "http://localhost:3000"
) else (
    start http://localhost:3000
)

echo.
echo =======================================================
echo Activation is now running!
echo - Layar Kiosk Game: http://localhost:3000
echo - Operator Console: Tekan tombol [O] pada keyboard game
echo   (Akan menampilkan QR Code untuk scan dari HP)
echo - Setup Firewall: Jalankan scripts\setup_firewall.bat jika HP belum bisa konek
echo =======================================================

