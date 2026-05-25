@echo off
setlocal
cd /d "%~dp0"

if not exist .env (
  echo No .env file was found.
  echo Create .env from .env.example and add your Stripe keys before starting the site.
  exit /b 1
)

if not exist "C:\Program Files\nodejs\node.exe" (
  echo Node.js was not found on this machine.
  echo Install Node.js from https://nodejs.org and then rerun this script.
  exit /b 1
)

start "Crazy Amazing Shirts" "C:\Program Files\nodejs\node.exe" server.js

echo Server started.
echo Open http://localhost:3000 in your browser.
endlocal
