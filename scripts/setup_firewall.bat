@echo off
TITLE Coca-Cola Shake Shake - Windows Firewall Setup
color 0A

echo =======================================================
echo    COCA-COLA SHAKE - FIREWALL CONFIGURATION FOR MOBILE
echo =======================================================
echo.
echo Membuka Port 3000 (Web Kiosk /operator) dan Port 8765 (BLE WebSocket)...
echo.

:: Check for Administrative Rights
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Memerlukan hak Administrator. Membuka jendela konfirmasi (UAC)...
    powershell -Command "Start-Process cmd.exe -ArgumentList '/c \"\"%~f0\"\"' -Verb RunAs"
    exit /b
)

:: Add Inbound Firewall Rules for Port 3000 & 8765 across all network profiles (Domain, Private, Public)
netsh advfirewall firewall delete rule name="CocaCola Kiosk Web (Port 3000)" >nul 2>&1
netsh advfirewall firewall add rule name="CocaCola Kiosk Web (Port 3000)" dir=in action=allow protocol=TCP localport=3000 profile=any

netsh advfirewall firewall delete rule name="CocaCola Kiosk BLE WS (Port 8765)" >nul 2>&1
netsh advfirewall firewall add rule name="CocaCola Kiosk BLE WS (Port 8765)" dir=in action=allow protocol=TCP localport=8765 profile=any

echo.
echo =======================================================
echo [SUKSES] Port 3000 dan Port 8765 berhasil dibuka di Windows Firewall!
echo Perangkat HP / Laptop lain sekarang dapat mengakses:
echo http://[IP-KOMPUTER]:3000/operator
echo melalui jaringan WiFi atau Mobile Hotspot.
echo =======================================================
echo.
pause
