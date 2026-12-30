@echo off
cd /d "%~dp0"
if not exist node_modules\three\build\three.module.js call npm.cmd ci
start "" http://127.0.0.1:3077
node server.js
pause
