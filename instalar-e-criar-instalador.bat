@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo  Clareza - criando o instalador (.exe)
echo ============================================
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em https://nodejs.org e rode de novo. & pause & exit /b 1)
call npm install || (echo Falha no npm install & pause & exit /b 1)
call npm run dist || (echo Falha ao gerar o instalador & pause & exit /b 1)
echo.
echo Pronto! O instalador esta na pasta "release".
start "" "%~dp0release"
pause
