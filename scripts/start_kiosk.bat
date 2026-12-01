@echo off
TITLE Coca-Cola Shake Shake - Kiosk Launcher
color 0C

echo =======================================================
echo     COCA-COLA SHAKE SHAKE - OFFLINE KIOSK LAUNCHER
echo =======================================================
echo.

cd /d "%~dp0\.."

:: 0. Validasi Build Produksi
if not exist ".next\BUILD_ID" (
    echo [INFO] Build produksi belum siap. Membangun aplikasi terlebih dahulu...
    where pnpm >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        call pnpm build
    ) else (
        call npm run build
    )
)

:: 1. Launch Python BLE Receiver & Local WebSocket Bridge
echo [1/3] Menjalankan Python BLE Receiver (port 8765)...
start "BLE Receiver" cmd /k "python -u python\ble_receiver.py"

:: 2. Launch Local Next.js Application Server
echo [2/3] Menjalankan Next.js Web Server (port 3000)...
where pnpm >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    start "Next.js Server" cmd /k "pnpm start"
) else (
    start "Next.js Server" cmd /k "npm run start"
)

:: Tunggu sampai port 3000 benar-benar merespons
echo Menunggu web server aktif di http://localhost:3000...
set MAX_RETRIES=20
set COUNT=0

:WAIT_LOOP
ping 127.0.0.1 -n 2 >nul
powershell -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 1; if ($r.StatusCode -eq 200 -or $r.StatusCode -eq 307) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Web server siap!
    goto LAUNCH_BROWSER
)
set /a COUNT+=1
if %COUNT% GEQ %MAX_RETRIES% (
    echo [PERINGATAN] Server membutuhkan waktu lebih lama. Melanjutkan pembukaan browser...
    goto LAUNCH_BROWSER
)
goto WAIT_LOOP

:LAUNCH_BROWSER
:: 3. Launch Chrome / Edge in Fullscreen Kiosk Mode
echo.
echo [3/3] Membuka Browser Kiosk Fullscreen...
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
echo Kiosk Berhasil Dijalankan!
echo - Layar Kiosk Game: http://localhost:3000
echo - Operator Console: Tekan tombol [O] atau [P] pada game
echo - Menutup Kiosk: Jalankan STOP_KIOSK.bat
echo =======================================================
