@echo off
cd /d "%~dp0"
if not exist node_modules\qrcode call npm.cmd ci
node wifi.js
pause
