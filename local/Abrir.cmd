@echo off
cd /d "%~dp0"
if not exist node_modules\express call npm.cmd ci
start "" "http://127.0.0.1:4317"
node server.js
pause
