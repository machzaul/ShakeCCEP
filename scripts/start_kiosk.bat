@echo off
title Coca-Cola Shake Shake - Kiosk Launcher
color 0C
cd /d "%~dp0\.."

if exist ".next\BUILD_ID" goto BUILD_READY

echo [INFO] Build produksi belum ditemukan. Menjalankan npm run build...
call npm run build
if errorlevel 1 goto BUILD_FAILED

:BUILD_READY
echo =======================================================
echo     COCA-COLA SHAKE SHAKE - OFFLINE KIOSK LAUNCHER
echo =======================================================
echo.

echo [1/3] Menjalankan Python BLE Receiver (port 8765)...
start "BLE Receiver" cmd /k python -u python\ble_receiver.py

echo [2/3] Menjalankan Next.js Web Server (port 3000)...
start "Next.js Server" cmd /k npm run start

echo Menunggu web server mulai...
timeout /t 10 /nobreak >nul

echo [3/3] Membuka browser kiosk...
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" goto CHROME
if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" goto CHROME_X86
if exist "C:\Program Files\Microsoft\Edge\Application\msedge.exe" goto EDGE
if exist "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" goto EDGE_X86
start "" http://localhost:3000
goto DONE

:CHROME
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --user-data-dir="%TEMP%\coca_cola_kiosk_data" --kiosk --disable-pinch --overscroll-history-navigation=0 --no-first-run --autoplay-policy=no-user-gesture-required http://localhost:3000
goto DONE

:CHROME_X86
start "" "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" --user-data-dir="%TEMP%\coca_cola_kiosk_data" --kiosk --disable-pinch --overscroll-history-navigation=0 --no-first-run --autoplay-policy=no-user-gesture-required http://localhost:3000
goto DONE

:EDGE
start "" "C:\Program Files\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%TEMP%\coca_cola_kiosk_data" --kiosk --edge-kiosk-type=fullscreen --no-first-run --autoplay-policy=no-user-gesture-required http://localhost:3000
goto DONE

:EDGE_X86
start "" "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --user-data-dir="%TEMP%\coca_cola_kiosk_data" --kiosk --edge-kiosk-type=fullscreen --no-first-run --autoplay-policy=no-user-gesture-required http://localhost:3000
goto DONE

:BUILD_FAILED
echo [ERROR] Build gagal. Periksa pesan error di atas.
goto DONE

:DONE
echo.
echo Launcher selesai. Jendela server BLE dan Next.js harus tetap terbuka.
echo Jika browser belum terbuka, akses http://localhost:3000
exit /b
