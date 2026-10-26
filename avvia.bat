@echo off
title CruciMati
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js non e' installato. Scaricalo da https://nodejs.org e riprova.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Prima installazione delle librerie, attendi...
  call npm install
  if errorlevel 1 goto errore
)

echo Preparazione dell'interfaccia...
call npm run build --silent
if errorlevel 1 goto errore

echo.
echo CruciMati si apre nel browser. Chiudi questa finestra per spegnerlo.
node server/index.ts --apri
goto :eof

:errore
echo.
echo Qualcosa e' andato storto: leggi i messaggi qui sopra.
pause
exit /b 1
