@echo off
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=4175"
node server.mjs --open
if errorlevel 1 pause
