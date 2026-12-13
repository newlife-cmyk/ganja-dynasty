@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo   GANJA DYNASTY - LANCEMENT
echo ============================================
where npm >nul 2>nul
if errorlevel 1 (
  echo npm est introuvable. Reinstalle Node.js avec npm inclus.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js est introuvable. Installe Node.js 20.19+ ou 22.12+.
  echo https://nodejs.org/
  pause
  exit /b 1
)
node tools\check-environment.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
if not exist node_modules\.bin\vite.cmd (
  echo Premiere utilisation : installation des dependances...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Installation impossible. Verifie la connexion Internet puis relance.
    pause
    exit /b 1
  )
)
echo Le jeu demarre sur http://localhost:5173
call npm run dev -- --open
pause
